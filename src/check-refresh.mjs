/* Refresh integrity gates (2026-07-14, from the external security audit; tightened the
   same day by the follow-up re-audit).

   The nightly prompt alone proved not to be a completeness gate: the 2026-07-12 run
   quietly skipped SimC, Archon encounter/survivability pages, and left every WCL cut
   at 2026-07-09 — and still went green. These checks turn that drift into visible,
   machine-checked state:

   - data/required-sources.json  — the contract: every source the nightly must account
     for, with freshness thresholds, row-count floors, and anomaly limits.
   - data/run-manifest.json      — written by the refresh agent EVERY run: one row per
     required source with an honest result. Doubles as the public status file.
   - wcl-fetch/evidence.json     — written by the deterministic WCL fetch step (which,
     since the re-audit, is the only process holding the WCL credentials) and uploaded
     as its own artifact BEFORE the agent runs; WCL manifest rows are cross-checked
     against it, so the agent can neither fabricate a WCL "success" nor tamper with
     the evidence the gate reads.
   - published-evidence/evidence.json — written by the deterministic published-date
     step (src/fetch-published.mjs, docs/published-gate-scope.md) BEFORE the agent
     runs: what each published-bearing registry page says about its own update date.
     Stored `published` values are cross-checked against it, so a stale re-read can
     no longer claim success unchallenged (the 08-02 icyveins-ptr incident).

   Modes (CLI):
     node src/check-refresh.mjs --manifest [--now=ISO] [--ack=REASON] [--value-ack=REASON]
                                [--churn-ack="SOURCE:BRACKET … REASON"] [--wcl-evidence=PATH]
                                [--published-evidence=PATH] [--publication]
         Publication requires the committed baselines and both collector receipts.
         A local check without --publication may lack Git history or receipts.
         Nightly publish gate. Fails (exit 1) on: missing/duplicate manifest rows,
         missing/implausible startedAt, unexplained skips, "success" claims the stored
         data dates or the WCL fetch evidence contradict, a stored `published` that
         contradicts the published-date evidence or regresses vs HEAD,
         row-count floor breaches, a
         >maxRowDropPct row loss vs the last committed state (HEAD), a metric value
         move past the value limits vs HEAD, one tier-list source rewriting its own
         letters past the sourceChurn limits vs HEAD, a page's seasonVerified going
         back or disappearing vs HEAD, or advancing while few of that page's letters
         changed (no ack: corrected by a reviewed commit), a saved opinion, meta note
         or known bug that is gone, a changed playstyle, tier-set text changed with no
         new live feed entry for the spec (no ack either), any
         data or registry page owned by a source whose row is unreachable/blocked/
         parse_error/skipped differing from HEAD (no ack: restore it, or record what
         the run read), or mass tier movement without a TRUSTED ack. The trusted ack comes ONLY from
         --ack= or the ANOMALY_ACK env var (in CI: a human-supplied workflow_dispatch
         input) — manifest.anomalyAckProposal is surfaced as the agent's evidence for
         that human but never satisfies the gate (re-audit: the AI being gated must
         not hold the gate's override). The value-move and source-churn guards take
         their OWN human acks the same way (--value-ack= / VALUE_MOVE_ACK and
         --churn-ack= / SOURCE_CHURN_ACK), with no fallback between the three.
         Expected unavailability (unreachable/blocked/
         partial/parse_error WITH a reason) degrades the run but does not fail it,
         as long as a source that was not read keeps what it owns (see above).
     node src/check-refresh.mjs --age [--now=ISO]
         Heartbeat. Fails if either the last nightly manifest or the last desktop
         source commit exceeds maxRunAgeHours, or any required source's data exceeds its
         maxAgeDays — regardless of whether the staleness was explained (an alert,
         not blame) — or a page's own published date exceeds its published.maxAgeDays
         (lag-class half of the published gate; the dishonesty-class half lives in
         --manifest), or, while a PTR is open, if the local run has not read PTR testing
         for more than ptrTesting.maxAgeDays, or the registered next-season list for more
         than nextSeasonList.maxAgeDays. Prints a stable `fingerprint=` line (sorted
         violation keys) so the heartbeat workflow can comment only on state transitions. A stale key
         whose requirement carries an in-force acceptedStale entry is still a
         violation but is fingerprinted as `<key>.accepted`, which the workflow
         leaves out of its Monday reminder (see PIPELINE_KEYS below). */

import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadData, newestSetLineDate, tierSetUpkeepBuilds, validateData } from "./validate.mjs";
import { evidenceTargets } from "./fetch-published.mjs";
import { buildPayload, ptrMetricNamesFor, snapshotStateOf, specBuildChanges, SNAPSHOT_PHASE, PHASE_FLIP_DUE } from "./render.mjs";
import { PHASES, LABEL_FLIP_DUE, LABEL_FLIP_EXPECTED, displayedLivePatch, seasonRank } from "./normalize.mjs";
import { refreshClocks } from "./refresh-history.mjs";
import { LIVE_LEADERBOARDS, leaderboardMinRows, leaderboardNamePattern } from "./wcl-live.mjs";
import { RECIPE } from "./wcl-ptr-capture.mjs";

export const RESULTS = new Set(["success", "partial", "unreachable", "blocked", "parse_error", "skipped"]);
// Results that mean "didn't fully land" — allowed with a reason, never silently.
const DEGRADED = new Set(["partial", "unreachable", "blocked", "parse_error", "skipped"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/;

const dayMs = 86400000;
const utc = d => { const [y, m, dd] = d.split("-").map(Number); return Date.UTC(y, m - 1, dd); };
const dateOf = v => String(v ?? "").slice(0, 10);
export const ageDays = (now, then) => (utc(dateOf(now)) - utc(dateOf(then))) / dayMs;

/* --- probes: what the repo's committed state says about a source ------------------- */

export const matchPages = (probe, sources) => (sources.find(s => s.id === probe.sourceId)?.pages ?? [])
  .filter(p => probe.bracket == null || p.bracket === probe.bracket)
  .filter(p => probe.labelIncludes == null || (p.label ?? "").includes(probe.labelIncludes))
  .filter(p => !probe.unlabeledOnly || p.label == null);

/* A probe names its rows by a `namePattern`, or, for the two Warcraft Logs leaderboard
   requirements, by `leaderboard: "raid" | "mplus"`, whose pattern and row minimum come from
   the reviewed live recipe (src/wcl-live.mjs). Until 2026-12-21 the contract restated both,
   so a season switch had to edit them in step with the recipe (audit B3). */
const nameTest = probe => new RegExp(probe.leaderboard ? leaderboardNamePattern(probe.leaderboard) : probe.namePattern);
/* The row minimum of a requirement. Pass `now` only where the first weeks of a season may
   lower it, which is the row floor alone. The coverage date and the row-drop baseline take
   the normal minimum: too few rows then read as their oldest date and as no baseline. */
export const minRowsOf = (req, now = null) => req.rows?.leaderboard ? leaderboardMinRows(req.rows.leaderboard, now) : req.rows?.min;
const matchMetrics = (probe, specs) => {
  const name = nameTest(probe);
  return specs.flatMap(s => (s.metrics ?? []).filter(m => m.source === probe.source && name.test(m.name ?? "")));
};

/* Oldest date for page probes (a lagging page IS the finding — see wowhead mplus/Tank,
   left at 07-09 by a run that refreshed the other five pages). Metric-family probes
   take a COVERAGE date — the min-th-freshest row's date, min = date.minFresh, else
   rows.min, else 1 — i.e. "how fresh is the cut once at least a floor's worth of rows
   count". One freshly-landed row can no longer vouch for a source whose other role
   cuts/specs stayed old (re-audit 2026-07-14); rows beyond the floor legitimately
   persist from older fetches. Fewer rows than the floor ⇒ the oldest row's date
   (conservative; the row-count floor complains separately). */
export function probeDate(req, data) {
  const p = req.date;
  if (!p) return null;
  const coverage = dates => {
    if (!dates.length) return null;
    // Clamp ≥1: a bootstrap requirement may carry rows.min 0 (see required-sources
    // comment), which must mean "no floor", never dates[length] === undefined.
    const min = Math.max(1, p.minFresh ?? minRowsOf(req) ?? 1);
    return dates[Math.max(0, dates.length - min)];
  };
  if (p.type === "pages") {
    const dates = matchPages(p, data.sources).map(x => x.snapshot).filter(Boolean).sort();
    return dates[0] ?? null;
  }
  if (p.type === "metrics") return coverage(matchMetrics(p, data.specs).map(m => m.asOf).filter(Boolean).sort());
  // A partition leaderboard can be rechecked without its included log dates moving.
  // Its trusted sample receipt dates collection separately; never apply this probe
  // to historical aggregates or silently restamp their source-owned asOf values.
  if (p.type === "leaderboardChecks") return coverage(matchMetrics(p, data.specs)
    .filter(m => m.sample?.kind === "leaderboard-entries")
    .map(m => m.sample.observedAt?.slice(0, 10)).filter(Boolean).sort());
  if (p.type === "ptrDummy") return coverage(data.specs.map(s => s.ptrDummy?.asOf).filter(Boolean).sort());
  // Sims live on spec.fightProfile, not spec.metrics, so a "metrics" probe can't see
  // them and bloodmallet was left reading its own page snapshot (audit 2026-07-24, D3).
  if (p.type === "fightProfiles") {
    return coverage(data.specs
      .filter(s => p.source == null || s.fightProfile?.source === p.source)
      .map(s => s.fightProfile?.asOf).filter(Boolean).sort());
  }
  throw new Error(`unknown date probe type "${p.type}" (${req.key})`);
}

export function probeRows(req, data) {
  const p = req.rows;
  if (!p) return null;
  if (p.type === "ratings") {
    let n = 0;
    for (const s of data.specs) for (const br of Object.values(s.ratings ?? {}))
      if (br[p.sourceId] != null) n++;
    return n;
  }
  if (p.type === "metrics") return matchMetrics(p, data.specs).length;
  if (p.type === "fightProfiles") return data.specs.filter(s => s.fightProfile?.source === p.source).length;
  if (p.type === "ptrDummy") return data.specs.filter(s => s.ptrDummy != null).length;
  if (p.type === "survivability") return data.specs.filter(s => s.survivability != null).length;
  throw new Error(`unknown rows probe type "${p.type}" (${req.key})`);
}

/* --- the nightly publish gate ------------------------------------------------------ */

export function checkManifest(config, manifest, data, now, evidence = null) {
  const errors = [], degraded = [], notes = [];
  if (!manifest || typeof manifest !== "object") return { errors: ["run-manifest: missing or unreadable"], degraded, notes };
  const nowDate = dateOf(now);
  const nowIsInstant = ISO_INSTANT.test(String(now));
  const nowMs = nowIsInstant ? Date.parse(now) : utc(nowDate);
  if (!ISO_DATE.test(manifest.run ?? "")) errors.push(`run-manifest: run must be YYYY-MM-DD (got ${JSON.stringify(manifest.run)})`);
  else if (ageDays(nowDate, manifest.run) > 1) errors.push(`run-manifest: run date ${manifest.run} is not this run (now ${nowDate}) — the agent must write the manifest every run`);
  else if (ageDays(nowDate, manifest.run) < -1) errors.push(`run-manifest: run date ${manifest.run} is in the future (now ${nowDate})`);
  // The gate must never accept the override field it exists to guard (folded from the
  // 2026-07-16 provenance gate): the ONLY ack path is the human anomaly_ack workflow
  // input. Agents write anomalyAckProposal, which the CLI merely prints for the human.
  if (Object.prototype.hasOwnProperty.call(manifest, "anomalyAck")) {
    errors.push('run-manifest: "anomalyAck" is not accepted from the agent-written manifest — a human supplies the anomaly_ack workflow input; write anomalyAckProposal (reason + citation) instead');
  }
  // startedAt proves a fresh write at full-timestamp precision (the heartbeat consumes
  // it); a date-only or missing value defeats both, and a copied old instant defeats
  // the "fresh" part — when the gate itself knows the real time (full-ISO now, as the
  // CLI always passes), the write must be recent and not from the future.
  const started = manifest.startedAt;
  if (typeof started !== "string" || !ISO_INSTANT.test(started) || Number.isNaN(Date.parse(started))) {
    errors.push(`run-manifest: startedAt must be a full ISO 8601 instant proving a fresh write (got ${JSON.stringify(started ?? null)})`);
  } else if (ISO_DATE.test(manifest.run ?? "") && Math.abs(ageDays(dateOf(started), manifest.run)) > 1) {
    errors.push(`run-manifest: startedAt ${started} does not belong to run ${manifest.run}`);
  } else if (nowIsInstant && Date.parse(started) - nowMs > 30 * 60000) {
    errors.push(`run-manifest: startedAt ${started} is in the future`);
  } else if (nowIsInstant && nowMs - Date.parse(started) > 12 * 3600000) {
    errors.push(`run-manifest: startedAt ${started} is ${Math.round((nowMs - Date.parse(started)) / 3600000)}h old — not a fresh write from this run`);
  }
  if (typeof manifest.summary !== "string" || !manifest.summary.trim()) errors.push("run-manifest: summary (one line, becomes the commit message) is required");
  else if (manifest.summary.length > 200) errors.push(`run-manifest: summary too long (${manifest.summary.length} > 200 chars)`);

  // WCL fetch evidence (when present): it must be from THIS run to vouch for anything,
  // and its verdict is surfaced where a human will read the gate output.
  if (evidence) {
    const eDate = dateOf(evidence.attemptedAt);
    if (!ISO_DATE.test(eDate) || Math.abs(ageDays(nowDate, eDate)) > 1) {
      errors.push(`wcl evidence: attemptedAt ${JSON.stringify(evidence.attemptedAt ?? null)} is not from this run — a stale or malformed wcl-fetch/evidence.json must not vouch for anything`);
    }
    if (["no-credentials", "oauth-failed", "network-failed", "merge-failed"].includes(evidence.verdict)) {
      degraded.push(`wcl evidence: ${evidence.verdict} — ${evidence.detail ?? "the deterministic WCL fetch step failed before reaching a metric conclusion"}`);
    }
  }

  const startedDay = typeof started === "string" && ISO_INSTANT.test(started) && !Number.isNaN(Date.parse(started))
    ? new Date(started).toISOString().slice(0, 10) : null;
  const rows = new Map();
  for (const row of manifest.sources ?? []) {
    if (rows.has(row.source)) errors.push(`run-manifest: duplicate row for "${row.source}"`);
    rows.set(row.source, row);
  }

  for (const req of config.requirements) {
    const row = rows.get(req.key);
    rows.delete(req.key);
    if (!row) { errors.push(`run-manifest: required source "${req.key}" has no row — every required source must be accounted for`); continue; }
    if (!RESULTS.has(row.result)) { errors.push(`run-manifest: "${req.key}" result "${row.result}" invalid (${[...RESULTS].join("|")})`); continue; }
    const detail = typeof row.detail === "string" && row.detail.trim() ? row.detail.trim() : null;
    if (DEGRADED.has(row.result)) {
      if (!detail) { errors.push(`run-manifest: "${req.key}" is ${row.result} with no detail — unexplained ${row.result} fails the run`); continue; }
      degraded.push(`${req.key}: ${row.result} — ${detail}`);
    }
    // previousAsOf/newAsOf are required descriptive provenance on every row (folded
    // from the 2026-07-16 provenance gate). Exact equality against recomputed probe
    // dates proved brittle — six agent runs never satisfied it; the substantive teeth
    // are the success/coverage cross-checks below — but the fields must exist (null
    // for undated feeds) and may never regress.
    for (const field of ["previousAsOf", "newAsOf"]) {
      if (!Object.prototype.hasOwnProperty.call(row, field)) {
        errors.push(`run-manifest: "${req.key}" must include ${field} (null when the source has no dated state)`);
      }
    }
    if (ISO_DATE.test(row.previousAsOf ?? "") && ISO_DATE.test(row.newAsOf ?? "") && row.newAsOf < row.previousAsOf) {
      errors.push(`run-manifest: "${req.key}" newAsOf ${row.newAsOf} regressed below previousAsOf ${row.previousAsOf}`);
    }
    // Anti-drift teeth: a "success" claim must be visible in the stored data. This is
    // what makes the manifest more than prose — the agent can't mark a source fresh
    // while its snapshot/asOf dates stayed old (and, for metric families, "fresh"
    // means a floor's worth of rows landed, not one lucky row — see probeDate).
    const date = probeDate(req, data);
    if (row.result === "success" && req.date && (date == null || ageDays(manifest.run ?? nowDate, date) > 1)) {
      errors.push(`run-manifest: "${req.key}" claims success but stored data is dated ${date ?? "never"} (run ${manifest.run}) — mark it partial/unreachable with a reason instead`);
    } else if (row.result === "success" && req.date?.type === "pages" && startedDay && date < startedDay) {
      // A page's `snapshot` is the day WE opened it, so a run that opened it stamped its own
      // UTC day or later. The one-day margin above let a page last read yesterday stand as
      // read today (audit 2026-12-21, A4). It stays for the other probes: their dates are the
      // publisher's, which may honestly trail. The floor is startedAt's day, not `run` or now,
      // so a run that crosses midnight UTC passes with pages from either side of it.
      errors.push(`run-manifest: "${req.key}" claims success but a page of it was last read ${date}, before this run started (${manifest.startedAt}) — read every page again and stamp its snapshot with the UTC date, or mark the row partial/unreachable with a reason`);
    }
    // Evidence teeth (re-audit): for evidence-gated requirements the agent's word is
    // not enough — "success" needs the deterministic fetch step to have actually
    // landed rows this run. The evidence artifact uploads before the agent runs.
    if (req.evidence && evidence && row.result === "success") {
      const landed = evidence.landed?.[req.key];
      if (!landed || !((landed.rows ?? 0) > 0)) {
        errors.push(`run-manifest: "${req.key}" claims success but the deterministic WCL fetch evidence (verdict ${JSON.stringify(evidence.verdict ?? null)}) landed no data for it this run`);
      }
    }
    const rowCount = probeRows(req, data), floor = minRowsOf(req, nowDate);
    if (floor != null && rowCount != null && rowCount < floor) {
      errors.push(`data floor: "${req.key}" has ${rowCount} rows, below the ${floor} floor — catastrophic-shrink guard (${req.rows.leaderboard ? "its minimum is in src/wcl-live.mjs" : "raise the floor in required-sources.json only with a reviewed reason"})`);
    } else if (rowCount != null && rowCount < minRowsOf(req)) {
      // Only a leaderboard inside its season's first weeks gets here (wcl-live.mjs firstWeeks).
      notes.push(`first weeks of the season: "${req.key}" has ${rowCount} rows, allowed through ${LIVE_LEADERBOARDS.firstWeeks.until}; from the day after, its normal minimum of ${minRowsOf(req)} fails the run`);
    }
  }
  for (const key of rows.keys()) notes.push(`run-manifest: row "${key}" matches no requirement (stale key after a config change?)`);
  // A night where nothing at all arrived is currently indistinguishable from a healthy
  // quiet night: every row can be an honest "unreachable" and the gate passes, because
  // no rule says any source must actually have advanced (audit 2026-07-24, A4). Healthy
  // runs sit around 17-19 of 25, so the floor is a catastrophe detector, not a quality
  // bar — it fires only when the run brought back essentially nothing.
  if (config.minSuccessfulSources != null) {
    // Count only rows that ANSWER a requirement. Counting every row let the floor be met
    // with invented keys: rows matching no requirement are never probed against stored
    // dates, so ten `padding-N` successes satisfied the floor while all 25 real sources
    // said "unreachable". The one actor this gate exists to constrain is the one that
    // writes this file (audit 2026-07-25).
    const reqKeys = new Set(config.requirements.map(r => r.key));
    const ok = (manifest.sources ?? []).filter(r => r.result === "success" && reqKeys.has(r.source)).length;
    if (ok < config.minSuccessfulSources) {
      errors.push(`run-manifest: only ${ok} source${ok === 1 ? "" : "s"} succeeded, below the ${config.minSuccessfulSources} floor — this run brought back almost nothing; publishing it would present a failed night as a quiet one`);
    }
  }
  return { errors, degraded, notes };
}

/* --- page self-date integrity gate (docs/published-gate-scope.md, 2026-08-04) ------
   `snapshot` (when WE fetched) is cross-checked by checkManifest; `published` (what the
   PAGE states about itself) was gated by nothing — which is how the 08-02 icyveins-ptr
   rebuild went unseen for two days while the manifest claimed success and repeated a
   stale published date. Severity split by class (owner decision, in the scope doc):
     · MISMATCH — stored published ≠ what the deterministic pre-agent fetch saw on the
       page — is dishonesty-class RED, both directions: stored-older is the incident,
       stored-newer is an overclaim or the practically empty mid-run race (upstream
       rebuilds Sundays ~12:00 UTC, the nightly runs 10:37), which self-heals next night.
     · REGRESSION — a published date moving backwards vs the last committed state — is
       dishonesty-class RED needing no evidence (a page cannot un-publish).
     · STALENESS past published.maxAgeDays is lag-class and lives in checkFreshness (the
       heartbeat), not here.
   Our own fetch failing is never red: an unresolved evidence entry degrades the
   cross-check to ratchet + threshold, stated aloud — the same rule the WCL evidence
   follows. Missing evidence entirely (local runs) is a printed note. */
export function checkPublished(config, data, prevSources = null, evidence = null, now = null) {
  const errors = [], degraded = [], notes = [];
  const reqs = (config.requirements ?? []).filter(r => r.published);
  if (!reqs.length) return { errors, degraded, notes };
  let evidenceOk = false;
  if (evidence) {
    const eDate = dateOf(evidence.attemptedAt);
    if (!ISO_DATE.test(eDate) || (now != null && Math.abs(ageDays(dateOf(now), eDate)) > 1)) {
      errors.push(`published evidence: attemptedAt ${JSON.stringify(evidence.attemptedAt ?? null)} is not from this run — stale or malformed evidence must not vouch for anything`);
    } else evidenceOk = true;
    for (const p of evidence.problems ?? []) errors.push(`published evidence: config problem recorded by the fetch step — ${p}`);
  } else {
    notes.push("no published-date evidence — cross-check skipped (expected for local runs); the regression ratchet and staleness threshold still apply");
  }
  for (const req of reqs) {
    if (req.date?.type !== "pages") {
      errors.push(`published gate: "${req.key}" has a published block but its date probe is not pages-typed — the gate has no pages to read (config bug)`);
      continue;
    }
    const pages = matchPages(req.date, data.sources);
    if (!pages.some(p => p.published)) {
      errors.push(`published gate: "${req.key}" has a published block but none of its ${pages.length} registry pages carries a published field — a gate pointed at nothing is a config bug`);
      continue;
    }
    const prevPages = prevSources ? matchPages(req.date, prevSources) : null;
    // Check every current URL. A retired page has no obligation, and a new URL
    // inherits no prior date, but a resolved receipt still applies on its first run.
    for (const page of pages) {
      const label = `"${req.key}" page ${page.url ?? `${page.bracket ?? "?"}/${page.role ?? "?"}`}`;
      const prev = prevPages?.find(q => q.url === page.url);
      if (prev?.published && !page.published) {
        errors.push(`published gate: ${label} lost its published date ${prev.published} — restore it or record the newly verified date`);
        continue;
      }
      if (prev?.published && page.published < prev.published) {
        errors.push(`published gate: ${label} regressed ${prev.published} → ${page.published} — a page cannot un-publish; a stale re-read must not overwrite a newer stored date`);
      }
      if (!evidenceOk) continue;
      const e = (evidence.pages ?? []).find(x => x.key === req.key && x.url === page.url);
      if (!e) { notes.push(`published evidence: no entry for ${label} — cross-check skipped for this page`); continue; }
      if (e.resolved == null) {
        degraded.push(`published evidence: ${label} unresolved (${e.note ?? `http ${e.httpStatus ?? "?"}`}) — cross-check degraded to the regression ratchet + staleness threshold`);
      } else if (page.published !== e.resolved) {
        errors.push(`published gate: ${label} stores published ${page.published ?? "no date"} but the page itself says ${e.resolved} (deterministic pre-agent fetch) — re-read the page and store what it states`);
      } else if (e.note) {
        notes.push(`published evidence: ${label} — ${e.note}`);
      }
    }
  }
  return { errors, degraded, notes };
}

/* Baseline-relative shrink guard (re-audit 2026-07-14): the absolute floors (rows.min,
   ~60-65% of real counts) catch catastrophic collapse but tolerate a ~35-40% silent
   loss. Comparing against the last COMMITTED state (HEAD — by construction a state
   that passed these gates) catches partial parse losses long before the floor.
   Sources legitimately shed a row or two (an upstream list omitting a spec);
   maxRowDropPct (default 25%) sits far above that. A requirement whose HEAD state was
   already below its floor is skipped — no baseline to shrink from. */
export function checkRowDrop(config, data, prevData) {
  const errors = [];
  if (!prevData) return { errors };
  const maxPct = config.maxRowDropPct ?? 0.25;
  for (const req of config.requirements) {
    if (!req.rows) continue;
    let prev, cur;
    try { prev = probeRows(req, prevData); cur = probeRows(req, data); } catch { continue; }
    if (prev == null || cur == null || prev < (minRowsOf(req) ?? 1)) continue;
    const floor = Math.floor(prev * (1 - maxPct));
    if (cur < floor) {
      errors.push(`row drop: "${req.key}" fell ${prev} → ${cur} rows (>${Math.round(maxPct * 100)}% loss vs the last committed state) — parse-loss shape; a real upstream shrink needs a reviewed floor/limit change in required-sources.json`);
    }
  }
  return { errors };
}

/* Value-movement guard (audit 2026-07-24, A3). Row floors, drop limits and coverage dates
   all constrain how MANY rows arrive and how fresh they are — nothing constrained the
   numbers themselves. A units error or a parse that reads the wrong column publishes green
   and silently rewrites the throughput ranks the whole "how do specs stack up" job rests
   on. Compares every stored number against the last COMMITTED state, which by construction
   already passed every gate: spec.metrics rows, spec.fightProfile.targets (sims) and
   spec.ptrDummy.targets. Coverage is the point — it read only spec.metrics at first, which
   left every sim and Dummy Dome number free to be rescaled 1000x and publish green.

   Two limits, both deliberately generous: the raw-DPS PTR series legitimately churns
   10-20% night to night on small samples, so a single row must move a LOT to trip, and a
   family median moving is the shape of a units/column error rather than tuning. Rows that
   are new, removed, zero-based, or whose family is tiny are skipped — the row floors cover
   those. Limits live in required-sources.json so tuning them stays a reviewed edit. */
export function checkValueMove(config, data, prevData, ack = null) {
  const errors = [];
  if (!prevData || config.maxValueMovePct == null) return { errors };
  const maxRow = config.maxValueMovePct;
  const maxMedian = config.maxFamilyMedianMovePct ?? maxRow * 0.6;
  // Relative movement is meaningless near zero. "Top-2000 keys representation" is a
  // percentage that legitimately swings 0.1 -> 0.9 (an 800% "move" that is numerically
  // nothing), and replaying this guard over the real nightly history showed those rows
  // alone reddening otherwise-healthy nights. Units errors — the shape this exists for —
  // happen on large-magnitude series, so gate on absolute size first.
  const minMag = config.minValueMagnitude ?? 100;
  /* Thin leaderboards (2026-11-11). A WCL leaderboard row is the median of the entries on
     page 1. While a board is still under one full page (`hasMorePages: false`) that median
     is a handful of entries, and it steps hard as kills land: Fury Warrior's Mythic Ula'tek
     row was committed at 12941 on 14 entries while 22 other DPS specs sat at 225k-465k,
     then read 91817, 125134 and 152026 as the board filled, and each step failed the row
     limit and blocked six whole nights (11-05 to 11-10). The row limit exists to catch a
     units or column-parse error, and these rows are not parsed by an agent: the collector
     seals them and check-wcl-metrics holds them to its artifact exactly. So a row whose
     COMMITTED value came from a board under one full page is reported as a note, not an
     error. A full board still answers to the row limit, and every leaderboard family still
     answers to the family-median limit, which is where a collector units error shows. */
  const leaderboard = m => m.sample?.kind === "leaderboard-entries";
  const index = specs => {
    const byKey = new Map(), byFamily = new Map(), thin = new Set(), boards = new Set();
    const add = (key, fam, value) => {
      if (typeof value !== "number") return;
      byKey.set(key, value);
      if (!byFamily.has(fam)) byFamily.set(fam, []);
      byFamily.get(fam).push(value);
    };
    for (const s of specs ?? []) {
      for (const m of s.metrics ?? []) {
        const key = `${s.class}|${s.spec}|${m.source}|${m.bracket}|${m.name}`;
        add(key, `${m.source}|${m.bracket}|${m.name}`, m.value);
        if (leaderboard(m)) { boards.add(key); if (m.sample.hasMorePages === false) thin.add(key); }
      }
      // Sim and Dummy Dome numbers live OUTSIDE spec.metrics, and reading only
      // spec.metrics left 244 large-magnitude values completely unguarded — a 1000x
      // Bloodmallet parse published green (audit 2026-07-25). Bloodmallet is re-fetched
      // and re-merged by an agent parse every night, which is exactly the exposure this
      // guard exists for; a partial mis-parse also corrupts the Dummy Dome composite,
      // the fight-profile labels and the projection's PTR term, not just the printed number.
      for (const [count, value] of Object.entries(s.fightProfile?.targets ?? {})) {
        add(`${s.class}|${s.spec}|${s.fightProfile.source}|sim|targets.${count}`, `${s.fightProfile.source}|sim|targets.${count}`, value);
      }
      for (const [count, value] of Object.entries(s.ptrDummy?.targets ?? {})) {
        add(`${s.class}|${s.spec}|${s.ptrDummy.source}|dummy|targets.${count}`, `${s.ptrDummy.source}|dummy|targets.${count}`, value);
      }
    }
    return { byKey, byFamily, thin, boards };
  };
  const notes = [];
  const median = arr => {
    if (!arr.length) return null;
    const a = [...arr].sort((x, y) => x - y);
    return a[Math.floor(a.length / 2)];
  };
  const prev = index(prevData.specs), cur = index(data.specs);

  for (const [key, was] of prev.byKey) {
    const now = cur.byKey.get(key);
    if (now == null || was === 0) continue; // new/removed rows are the row floors' job
    if (Math.abs(was) < minMag) continue;   // percentages and other near-zero series
    const move = Math.abs(now - was) / Math.abs(was);
    if (move > maxRow && prev.thin.has(key) && cur.boards.has(key)) {
      notes.push(`thin leaderboard: "${key}" went ${was} → ${now} (${Math.round(move * 100)}%) — the committed board was under one full page, so the row limit does not apply`);
    } else if (move > maxRow) {
      errors.push(`value move: "${key}" went ${was} → ${now} (${Math.round(move * 100)}% vs the last committed state, max ${Math.round(maxRow * 100)}%) — units/column-parse shape; a real upstream jump needs a reviewed limit change in required-sources.json`);
    }
  }
  for (const [fam, wasArr] of prev.byFamily) {
    const nowArr = cur.byFamily.get(fam);
    if (!nowArr || wasArr.length < 5 || nowArr.length < 5) continue;
    const w = median(wasArr), n = median(nowArr);
    if (!w || Math.abs(w) < minMag) continue;
    const move = Math.abs(n - w) / Math.abs(w);
    if (move > maxMedian) {
      errors.push(`family median move: "${fam}" median went ${w} → ${n} (${Math.round(move * 100)}%, max ${Math.round(maxMedian * 100)}%) — a whole family shifting together is a units/parse change, not tuning`);
    }
  }
  if (errors.length && ack) {
    return { errors: [], notes: [`value-move guard: ${errors.length} finding(s) approved by human ack — ${ack}`, ...notes], acked: errors };
  }
  return notes.length ? { errors, notes } : { errors };
}

/* --- the heartbeat ----------------------------------------------------------------- */

export const FLOOR_RESTORE_DUE = "2026-11-01", FULL_FLOOR = 5;

/* OWNER-ACCEPTED STANDING STALENESS (owner decision 2026-10-06). Until then the heartbeat's
   Monday reminder skipped every key matching one regex in freshness.yml (ACCEPTED_KEYS,
   2026-09-25). It accepted whole families with no end date: on 2026-10-06 it covered 11 of
   24 stale keys, and nothing would ever have brought one back up for review. Acceptance now
   sits on the check it accepts, in data/required-sources.json:
     requirements[].acceptedStale            accepts the age key `<key>`
     requirements[].published.acceptedStale  accepts the self-date key `<key>-published`
   each { since, reason, reviewBy }: real YYYY-MM-DD dates, reviewBy on or after since, and
   a non-empty reason. An acceptance is in force while since <= today <= reviewBy (UTC
   dates), and it changes one thing: a STALE key is fingerprinted as `<key>.accepted`, which
   freshness.yml leaves out of the Monday reminder. The violation is still printed and still
   listed in the alert issue. It accepts staleness only, never absence: a requirement with no
   dated state at all keeps its plain key. After reviewBy the key reverts to its plain form.
   The workflow never lets an accepted token cover the plain key, so a lapse is a NEW key
   and reds the run on the first heartbeat after it.
   Pipeline keys can never be accepted: none goes through the acceptance path, an entry
   whose key is one is rejected, and freshness.yml matches them with or without the suffix.
   A malformed entry, or one placed anywhere but those two positions, accepts nothing and
   adds the pipeline key `accepted-stale-invalid`, red every day until it is fixed. */
export const PIPELINE_KEYS = Object.freeze(["run-age", "desktop-age", "snapshot-phase", "min-sources-floor", "live-patch-label", "accepted-stale-invalid"]);
export const ACCEPTED_SUFFIX = ".accepted";
const ACCEPTANCE_FIELDS = ["since", "reason", "reviewBy"];
// Round-trips through Date.UTC, which rolls 2026-02-30 into March, so only real dates pass.
const realDate = v => typeof v === "string" && ISO_DATE.test(v) && new Date(utc(v)).toISOString().slice(0, 10) === v;

/* Why the acceptedStale entry for fingerprint key `key` cannot be honoured, or null when it
   can. Absent (undefined) and null both mean "not accepted" and are never a problem. */
export function acceptanceProblem(entry, key) {
  if (entry === undefined || entry === null) return null;
  const where = `acceptedStale for "${key}"`;
  if (PIPELINE_KEYS.includes(key)) return `${where}: "${key}" is a pipeline key, which can never be accepted`;
  if (typeof entry !== "object" || Array.isArray(entry)) return `${where} must be an object { since, reason, reviewBy }, got ${JSON.stringify(entry)}`;
  const unknown = Object.keys(entry).filter(field => !ACCEPTANCE_FIELDS.includes(field));
  if (unknown.length) return `${where} has unknown field(s) ${unknown.join(", ")}; only since, reason and reviewBy are read`;
  for (const field of ["since", "reviewBy"]) {
    if (!realDate(entry[field])) return `${where}: ${field} must be a real YYYY-MM-DD date, got ${JSON.stringify(entry[field] ?? null)}`;
  }
  if (entry.reviewBy < entry.since) return `${where}: reviewBy ${entry.reviewBy} is before since ${entry.since}`;
  if (typeof entry.reason !== "string" || !entry.reason.trim()) return `${where}: reason must be a non-empty string`;
  return null;
}

/* The JSON path of every acceptedStale in the contract that sits anywhere other than the two
   places checkFreshness reads (at the top level, say, or in a nested block). Such an
   entry accepts nothing while looking as if it does, so the heartbeat reports it as invalid. */
const ACCEPTANCE_PATH = /^requirements\[\d+\](\.published)?\.acceptedStale$/;
export function misplacedAcceptances(config) {
  const found = [];
  const walk = (value, at) => {
    if (value === null || typeof value !== "object") return;
    for (const [field, child] of Object.entries(value)) {
      const here = Array.isArray(value) ? `${at}[${field}]` : at ? `${at}.${field}` : field;
      if (!Array.isArray(value) && field === "acceptedStale" && !ACCEPTANCE_PATH.test(here)) found.push(here);
      walk(child, here);
    }
  };
  walk(config, "");
  return found;
}

/* The in-season label flip (12.1.5 owner decision 6; constants beside PHASES in
   normalize.mjs). Returns the violation text, or null. One question: from LABEL_FLIP_DUE
   on, is the live patch the chip names (displayedLivePatch) still OLDER than
   LABEL_FLIP_EXPECTED? Until 2026-12-21 it read livePatch and liveLabel alone, so with
   12.2 expected the launch label (PHASES.ptr.label "12.2", the week or two before the
   season switch) showed the right patch and still raised this every day (audit B6).
   · due null                                   → inert (no release date recorded yet)
   · today >= due, live patch older than expected → violation, fingerprint key `live-patch-label`
   · live patch is the expected one or LATER      → silent.
   "Older", not "different", is what makes it one-shot, like the SNAPSHOT_PHASE gate that
   tests for the old value: patches only move forward, so once the chip reaches 12.1.5 the
   condition never returns, whether at a later in-season patch or at the next season's
   flip (which resets livePatch to null and moves liveLabel on). Dotted numeric labels
   compare segment by segment ("12.1" < "12.1.5" < "12.2"); a label that is not purely
   dotted numbers falls back to exact equality with the expected one.
   A malformed due date is reported rather than string-compared, because a typo there
   would otherwise make the gate fire never, or always. The defaults read the real
   constants; tests pass fixtures. */
const DOTTED_PATCH = /^\d+(\.\d+)*$/;
function patchReached(label, expected) {
  if (!DOTTED_PATCH.test(String(label)) || !DOTTED_PATCH.test(String(expected))) return label === expected;
  const a = label.split(".").map(Number), b = expected.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return true;
}

export function labelFlipViolation(now, { due = LABEL_FLIP_DUE, expected = LABEL_FLIP_EXPECTED,
  livePatch = PHASES.livePatch, liveLabel = PHASES.liveLabel, ptr = PHASES.ptr } = {}) {
  if (due == null) return null;
  if (!ISO_DATE.test(String(due))) {
    return `LABEL_FLIP_DUE is ${JSON.stringify(due)}, not an ISO date — fix it in src/normalize.mjs (null keeps the gate inert)`;
  }
  const shown = displayedLivePatch({ ptr, livePatch, liveLabel });
  if (dateOf(now) < due || patchReached(shown, expected)) return null;
  // The patch of the open cycle launches by dropping " PTR" from its label; any other is livePatch.
  const cycle = ptr != null && String(ptr.label ?? ptr.marker ?? "").replace(/ PTR$/, "") === expected;
  const current = livePatch?.label ? `"${livePatch.label}"` : "unset";
  return `${cycle ? `PHASES.ptr.label is "${ptr.label ?? ptr.marker}"` : `PHASES.livePatch.label is ${current}`} on or after ${due} (LABEL_FLIP_DUE, the recorded ${expected} release date), ` +
    `so the page still names ${shown} as the live patch — ` +
    `set ${cycle ? `PHASES.ptr.label = "${expected}"` : `PHASES.livePatch = { label: "${expected}", since: "<launch date>" }`} in src/normalize.mjs (the owner launch commit). ` +
    `If the release slipped, move that date (NEXT_PATCH.release) instead.`;
}

/* The season flip (the SNAPSHOT_PHASE gate; constants in render.mjs). Returns the
   violation text, or null. One question: is the snapshot phase still a PTR phase after
   PHASE_FLIP_DUE?
   · due null                         → inert (no season date recorded, or no cycle open)
   · phase does not end "-ptr"        → silent at any date. Flipping the phase is the one
                                        action that silences it, and it stays silent.
   · phase ends "-ptr", today > due   → violation, fingerprint key `snapshot-phase`
   Until 2026-12-01 the test was `SNAPSHOT_PHASE === "12.1-ptr"`, which is one cycle's
   value: a 12.2 cycle running on "12.2-ptr" past its Season 3 flip would never have been
   reported. Any phase ending "-ptr" now answers to the date. The date is strictly after
   `due` (the flip day itself is not late), as it was for 12.1.
   A malformed due date is reported rather than compared, as in labelFlipViolation: a typo
   there would otherwise make the gate fire never, or always. The defaults read the real
   constants; tests pass fixtures. */
export function phaseFlipViolation(now, { phase = SNAPSHOT_PHASE, due = PHASE_FLIP_DUE } = {}) {
  if (due == null) return null;
  if (!ISO_DATE.test(String(due))) {
    return `PHASE_FLIP_DUE is ${JSON.stringify(due)}, not an ISO date — fix it in src/render.mjs (null keeps the gate inert)`;
  }
  if (!/-ptr$/.test(String(phase)) || dateOf(now) <= due) return null;
  return `SNAPSHOT_PHASE is still "${phase}" past ${due} — flip it in src/render.mjs to the live phase of that patch. ` +
    `Until then every snapshot is tagged pre-launch and the forecast report card cannot find the boundary it grades the frozen projection against. ` +
    `If the season slipped, move PHASE_FLIP_DUE instead.`;
}

/* PTR testing on Warcraft Logs (2026-12-22). Only the local run reads it, so it is not in
   requirements[], where the nightly would owe it a manifest row every night. Its age limit is
   ptrTesting.maxAgeDays in the same contract file.
   Two dates tell a missed read from a held one:
   · each page's `snapshot` in data/sources.json is its last READ. The local run moves it
     whether the numbers landed or were held for too few logs, so only this date can go stale.
   · the newest stored row's `asOf` is the last read that LANDED. Older than the read means the
     read was held. That is a normal week, so the report line says it and nothing is raised.
   Every page is read or none, so the older of the two pages decides.
   Returns null when there is no testing to read: the cycle closed (`ptr` null), another cycle
   opened (the recipe is one cycle's), or the patch is live, which is when the launch label
   drops "PTR" (the test displayedLivePatch makes). */
export const PTR_TESTING_KEY = "wcl-ptr-testing"; // also a local run's --read key (check-local-push.mjs)
const PTR_TESTING_PAGES = [
  { label: "raid", zone: RECIPE.zone, family: "raidTestingScore" },
  { label: "M+", zone: RECIPE.mplusZone, family: "mplusTesting" },
];
export function ptrTestingFreshness(config, data, now, phases = PHASES) {
  const max = config.ptrTesting?.maxAgeDays, { ptr } = phases;
  if (max == null || ptr?.marker !== RECIPE.marker || !String(ptr.label ?? ptr.marker).includes("PTR")) return null;
  const pages = data.sources.find(s => s.id === "warcraftlogs")?.pages ?? [];
  const names = ptrMetricNamesFor(RECIPE.marker);
  const reads = PTR_TESTING_PAGES.map(({ label, zone, family }) => ({
    label,
    read: pages.find(p => p.url === `https://www.warcraftlogs.com/zone/statistics/${zone}`)?.snapshot ?? null,
    landed: data.specs.flatMap(s => s.metrics ?? [])
      .filter(m => m.source === "warcraftlogs" && m.name === names[family].DPS)
      .map(m => m.asOf).filter(Boolean).sort().at(-1) ?? null,
  }));
  const undated = reads.filter(r => r.read == null).map(r => r.label).join(" and ");
  if (undated) return { report: `${PTR_TESTING_KEY}: no dated read (${undated})`,
    violation: `${PTR_TESTING_KEY}: the ${RECIPE.marker} ${undated} testing page has no dated read in data/sources.json` };
  const last = reads.map(r => r.read).sort()[0], age = ageDays(now, last);
  const outcome = r => r.landed == null ? "held, no rows yet" : r.landed < r.read ? `held, rows from ${r.landed} stand` : "landed";
  return {
    report: `${PTR_TESTING_KEY}: read ${last} (${age}d, max ${max}d); ${reads.map(r => `${r.label} ${outcome(r)}`).join("; ")}`,
    violation: age <= max ? null
      : `${PTR_TESTING_KEY}: the local run has not read ${RECIPE.marker} testing on Warcraft Logs for ${age} days (max ${max}d; last read: ${reads.map(r => `${r.label} ${r.read}`).join(", ")}). ` +
        `This is a missed read, not a held one: a read held for too few logs moves these dates too. ` +
        `Run browser-lane step 9 of the local-run skill, or see in the last local runs' reports what stopped it.`,
  };
}

/* The written list for the coming season (2026-12-25), modelled on the PTR testing read above and
   for the same reason: only the local run can read it. The limit is nextSeasonList.maxAgeDays.
   A page's `snapshot` moves only on a read that passed src/tier-pages.mjs, so a refused page, or
   one nobody opened, grows old. A page without a date still ranked the old season when the list
   was registered: the report line says so and nothing is raised.
   Returns null while the list is not registered, and from the launch label on, because the
   forecast that reads it has been saved by then (docs/s3-flip-runbook.md, steps 7 and 8). */
export function nextSeasonListFreshness(config, data, now, phases = PHASES) {
  const { sourceId: key, maxAgeDays: max } = config.nextSeasonList ?? {}, { ptr } = phases;
  if (max == null || !String(ptr?.label ?? ptr?.marker ?? "").includes("PTR")) return null;
  const pages = data.sources.find(s => s.id === key)?.pages;
  if (!pages) return null;
  const last = pages.map(p => p.snapshot).filter(Boolean).sort()[0] ?? null, age = last && ageDays(now, last);
  const waiting = pages.filter(p => !p.snapshot).map(p => p.role).join(", ");
  return {
    key, report: `${key}: ${last ? `read ${last} (${age}d, max ${max}d)` : "no dated read"}${waiting ? `; not loaded yet: ${waiting}` : ""}`,
    violation: last && age <= max ? null
      : `${key}: the local run has not read the next-season list ${last ? `for ${age} days (max ${max}d; last read ${last})` : "at all"}, and the forecast reads its letters. ` +
        "Run `node src/tier-pages.mjs look <dir>` (local-run skill, beside the Icy Veins read), or see in the last local runs' reports what stopped it.",
  };
}

export function checkFreshness(config, manifest, data, now, { labelFlip = {}, phaseFlip = {}, desktopAt, phases = PHASES } = {}) {
  const violations = [], report = [], keys = [];
  const nowDate = dateOf(now);
  const nowMs = ISO_INSTANT.test(String(now)) ? Date.parse(now) : utc(nowDate);
  // Timeline snapshots can be written by either lane or by a spot fix.
  // Only a full nightly manifest advances the nightly clock.
  function checkClock(key, label, stamp, allowDate = false) {
    const precise = ISO_INSTANT.test(String(stamp));
    const instant = precise ? Date.parse(stamp) : allowDate && ISO_DATE.test(stamp ?? "") ? utc(stamp) : NaN;
    const hours = ((precise ? nowMs : utc(nowDate)) - instant) / 3600000;
    if (!Number.isFinite(hours) || (hours < -0.5 && (ISO_INSTANT.test(now) || dateOf(stamp) > nowDate))) {
      violations.push(`${key}: no valid ${label} — check the published history`);
      keys.push(key);
      return;
    }
    const age = Math.max(0, Math.round(hours));
    report.push(`${label} ${stamp} (${age}h ago)`);
    if (hours > config.maxRunAgeHours) {
      violations.push(`${key}: ${label} ${stamp} is ${age}h old (max ${config.maxRunAgeHours}h)`);
      keys.push(key);
    }
  }
  const legacy = manifest?.startedAt == null;
  checkClock("run-age", legacy ? "nightly manifest run" : "nightly manifest startedAt",
    legacy ? manifest?.run : manifest.startedAt, legacy);
  // The CLI always supplies this field, including null when no desktop
  // publication exists. In-memory source-only checks can omit Git history.
  if (desktopAt !== undefined) checkClock("desktop-age", "desktop sources commit", desktopAt);
  /* The one-shot launch flip. SNAPSHOT_PHASE is an owner action with no other detector:
     if it is missed, post-launch snapshots keep the pre-launch tag, the report card can
     never locate the boundary it grades against, and nothing downstream can infer it
     later. Checked here because the heartbeat runs daily and already knows how to shout.
     Any PTR phase answers to the date, not one cycle's literal (phaseFlipViolation above). */
  const phaseFlipFinding = phaseFlipViolation(nowDate, phaseFlip);
  if (phaseFlipFinding) {
    violations.push(phaseFlipFinding);
    keys.push("snapshot-phase");
  }
  // The in-season patch label: the same one-shot shape, keyed on the live patch still
  // being OLDER than the expected one (labelFlipViolation above).
  const labelFlipFinding = labelFlipViolation(nowDate, labelFlip);
  if (labelFlipFinding) {
    violations.push(labelFlipFinding);
    keys.push("live-patch-label");
  }
  /* The one-shot transition restore (2026-08-19 audit, D1) — same shape as the flip gate
     above: a dated owner action whose omission nothing else can detect. 152dcc6 lowered
     the catastrophe floor 7 -> 5 for the S2 transition window with "restore ~09-01"
     recorded only in a comment and a commit message; if the date passed unremembered the
     floor stayed silently weakened. Restoring the value silences this permanently — it
     cannot become a standing nag; if the window legitimately needs extending, move the
     date here in the same reviewed edit that decides so.
     EXTENDED 2026-09-01 -> 2026-10-01 (Riley, 2026-09-03, that reviewed edit): the nine
     nightlies 2026-08-26..09-03 landed 5-7 successes of 21 (two at exactly 5), because 13
     requirements were structurally unable to succeed — the nine archon-* rows behind the
     human-verification wall, wcl-live x2 on the upstream rDPS 500, and both sim rows held
     pre-adoption. Restoring 7 would have redded six of those nine nights for no new fact.
     The same-day wholesale MID2 adoption lifts the reachable ceiling by two; restore to 7
     when Archon returns or by the new date, whichever first.
     EXTENDED AGAIN 2026-10-01 -> 2026-11-01 (Riley, 2026-09-25, reviewed edit): Archon did
     not return — all nine archon-* rows have failed behind its human-verification wall in
     every committed run manifest since 2026-08-26 (recorded unreachable, then blocked from
     09-11) — and Icy Veins joined it, Cloudflare-blocked from the runners on every nightly
     since 2026-09-23. With both wcl-live rows unreachable (no sanctioned aggregate
     endpoint), 12 of 23 requirements cannot succeed from a runner. The
     nightlies 2026-09-19..09-25 landed 7, 7, 6, 7, 5, 8, 6 successes of 23 (09-23 at exactly
     5; counted from each nightly commit's data/run-manifest.json), so restoring 7 on 10-01
     would have redded three of those seven nights for a wall no run can fix.
     SETTLED AT 5 (owner decision 2026-10-27, reviewed edit): FULL_FLOOR 7 -> 5, so 5 is the standing
     floor and this gate is quiet at today's value. The walls did not lift, and the sources
     behind them moved to local runs for good: Icy Veins by home curl, Wowhead and Archon
     through the browser lane (owner decision 2026-10-27). The 19 run manifests committed
     2026-10-12..10-27 landed 5-8 successes of 23, every one from 10-25 on at 6, so a floor
     of 7 would have refused 12 of them. The gate stays the guard it was written to be: a
     lowering below 5 reds the heartbeat past FLOOR_RESTORE_DUE unless the same reviewed
     edit moves the date. */
  if ((config.minSuccessfulSources ?? FULL_FLOOR) < FULL_FLOOR && dateOf(nowDate) > FLOOR_RESTORE_DUE) {
    violations.push(`minSuccessfulSources is ${config.minSuccessfulSources}, below the standing floor of ${FULL_FLOOR} (settled 2026-10-27), past ${FLOOR_RESTORE_DUE}. Put it back to ${FULL_FLOOR} in data/required-sources.json, or move FLOOR_RESTORE_DUE in src/check-refresh.mjs in the same reviewed edit if a temporary lowering must run longer.`);
    keys.push("min-sources-floor");
  }
  /* Owner acceptances (PIPELINE_KEYS above). Every entry is validated before any age is
     measured, so a malformed one reds the heartbeat even on a day its key is fresh. */
  const acceptances = new Map(), acceptedTokens = new Set();
  for (const req of config.requirements) {
    for (const [key, entry] of [[req.key, req.acceptedStale], [`${req.key}-published`, req.published?.acceptedStale]]) {
      const problem = acceptanceProblem(entry, key);
      if (problem) {
        violations.push(`accepted-stale-invalid: ${problem}. It accepts nothing until it is fixed in data/required-sources.json`);
        keys.push("accepted-stale-invalid");
      } else if (entry != null) acceptances.set(key, entry);
    }
  }
  for (const at of misplacedAcceptances(config)) {
    violations.push(`accepted-stale-invalid: ${at} is not read by the heartbeat, which reads acceptedStale only on requirements[] and requirements[].published, so it accepts nothing; move or remove it in data/required-sources.json`);
    keys.push("accepted-stale-invalid");
  }
  const acceptanceOf = key => {
    const entry = acceptances.get(key);
    if (!entry) return null;
    return { ...entry, state: nowDate < entry.since ? "pending" : nowDate <= entry.reviewBy ? "in force" : "lapsed" };
  };
  const acceptNote = (key, status) => {
    const a = acceptanceOf(key);
    if (!a) return "";
    if (status === "fresh") return ` — acceptedStale on file until ${a.reviewBy}, unused today`;
    if (status === "absent") return " — acceptedStale covers staleness, not missing data";
    return a.state === "in force" ? ` — ACCEPTED until ${a.reviewBy}`
      : a.state === "lapsed" ? ` — acceptance LAPSED after ${a.reviewBy}` : ` — acceptance starts ${a.since}`;
  };
  // A stale source key: its accepted token while an acceptance is in force, else plain.
  const stale = (key, text) => {
    const a = acceptanceOf(key);
    if (a?.state === "in force") {
      violations.push(`${text} [ACCEPTED until ${a.reviewBy}, since ${a.since}: ${a.reason}]`);
      keys.push(key + ACCEPTED_SUFFIX);
      acceptedTokens.add(key + ACCEPTED_SUFFIX);
      return;
    }
    violations.push(!a ? text : a.state === "lapsed"
      ? `${text} [its acceptance LAPSED after ${a.reviewBy}: fix the source, or renew acceptedStale with a new reviewBy and reason, or remove it]`
      : `${text} [its acceptedStale takes effect ${a.since}]`);
    keys.push(key);
  };
  for (const req of config.requirements) {
    if (req.maxAgeDays == null || !req.date) continue;
    const date = probeDate(req, data);
    const age = date ? ageDays(nowDate, date) : null;
    const status = date == null ? "absent" : age > req.maxAgeDays ? "stale" : "fresh";
    report.push(`${req.key}: ${date ?? "no dated state"}${age != null ? ` (${age}d, max ${req.maxAgeDays}d)` : ""}${acceptNote(req.key, status)}`);
    if (date == null) { violations.push(`${req.key}: no dated state at all`); keys.push(req.key); }
    else if (age > req.maxAgeDays) stale(req.key, `${req.key} (${req.label}) is ${age} days stale — max ${req.maxAgeDays}d`);
  }
  /* Page self-date staleness (docs/published-gate-scope.md): lag-class — the page's own
     published date exceeding its threshold means an upstream cycle was likely missed
     unseen (the incident shape) or upstream has genuinely gone quiet; either way a
     human look is due. The maxAgeDays sweep above measures OUR fetch cadence via
     snapshot; this one measures the PAGE's claim about itself. Distinct fingerprint
     key so the alert issue reads which of the two it is. Oldest page, matching
     probeDate's pages rule: a lagging page is the finding. */
  for (const req of config.requirements) {
    if (req.published?.maxAgeDays == null || req.date?.type !== "pages") continue;
    const key = `${req.key}-published`;
    const pubs = matchPages(req.date, data.sources).map(p => p.published).filter(Boolean).sort();
    const oldest = pubs[0] ?? null;
    const age = oldest ? ageDays(nowDate, oldest) : null;
    const status = oldest == null ? "absent" : age > req.published.maxAgeDays ? "stale" : "fresh";
    report.push(`${req.key} published: ${oldest ?? "no published state"}${age != null ? ` (${age}d, max ${req.published.maxAgeDays}d)` : ""}${acceptNote(key, status)}`);
    if (oldest == null) { violations.push(`${req.key}: a published gate is configured but no page carries a published date`); keys.push(key); }
    else if (age > req.published.maxAgeDays) {
      stale(key, `${req.key} (${req.label}) page self-date ${oldest} is ${age} days old (max ${req.published.maxAgeDays}d) — the page has likely rebuilt unseen, or upstream went quiet; check it`);
    }
  }
  // A successful night elsewhere must not hide a stalled official-note collector.
  // These instants verify intake coverage; they never advance a tuning fact's date.
  for (const id of config.officialNotes?.sources ?? []) {
    const key = `official-notes-${id}`;
    const source = data.officialNotes?.sources?.[id];
    const checkedAt = source?.checkedAt;
    const checkedMs = typeof checkedAt === "string" && ISO_INSTANT.test(checkedAt) ? Date.parse(checkedAt) : NaN;
    const hours = (nowMs - checkedMs) / 3600000;
    report.push(`${key}: ${checkedAt ?? "no verification receipt"}${Number.isFinite(hours) ? ` (${Math.round(hours)}h, max ${config.officialNotes.maxAgeHours}h)` : ""}`);
    if (!Number.isFinite(hours)) {
      violations.push(`${key}: no valid official-note verification receipt`); keys.push(key);
    } else if (hours < -5 / 60) {
      violations.push(`${key}: verification receipt is in the future`); keys.push(key);
    } else if (hours > config.officialNotes.maxAgeHours) {
      violations.push(`${key}: official-note intake has not been verified for ${Math.round(hours)}h (max ${config.officialNotes.maxAgeHours}h)`); keys.push(key);
    }
    const pending = [...(source?.posts ?? []).flatMap(post => post.sections ?? []), ...(source?.removedSections ?? [])]
      .filter(section => section.resolution?.disposition === "unresolved").length;
    if (pending) {
      violations.push(`${key}: ${pending} official-note class section(s) still need review`); keys.push(`${key}-unresolved`);
    }
  }
  const testing = ptrTestingFreshness(config, data, nowDate, phases);
  if (testing) report.push(testing.report);
  if (testing?.violation) { violations.push(testing.violation); keys.push(PTR_TESTING_KEY); }
  const nextList = nextSeasonListFreshness(config, data, nowDate, phases);
  if (nextList) report.push(nextList.report);
  if (nextList?.violation) { violations.push(nextList.violation); keys.push(nextList.key); }
  // A configured key that itself ends in the suffix would read as accepted downstream.
  for (const key of new Set(keys)) {
    if (key.endsWith(ACCEPTED_SUFFIX) && !acceptedTokens.has(key)) {
      violations.push(`accepted-stale-invalid: the key "${key}" ends in "${ACCEPTED_SUFFIX}" without an acceptance, so the heartbeat would read it as accepted; rename it in data/required-sources.json`);
      keys.push("accepted-stale-invalid");
    }
  }
  return { violations, report, fingerprint: [...new Set(keys)].sort().join(",") };
}

/* --- mass-movement anomaly gate ----------------------------------------------------
   A one-night, many-spec, multi-band shift of the CONSENSUS is not the shape of normal
   tuning: it is a mass retune, a recomposition of the source set, or a loss of coverage.
   Blizzard DOES ship mass retunes, so a HUMAN can acknowledge a real one — `ack` reaches
   this gate only from the workflow_dispatch input / --ack / ANOMALY_ACK env, never from
   the agent-written manifest (re-audit 2026-07-14: the AI being gated must not hold the
   override). The agent may still write manifest.anomalyAckProposal — the CLI surfaces it
   as the agent's evidence for the human, and nothing more.

   CORRECTION 2026-10-06 (audit 2026-10-04, F2). This block used to say the gate catches
   the parse-bug shape of the 2026-07-09 Method incident. It cannot. The consensus averages
   four lists, so one outlet's bad parse arrives at about a quarter of its size: replayed on
   that day's data (eb71ea8^) with that day's code, the incident's uniform one-tier shift on
   35 of Method's 40 M+ letters makes 9 consensus moves and no two-band move, and passes. An
   all-S rewrite of Method's raid list on current data (34 letters, 23 of them two or more
   steps) makes 23 moves, none of two bands, and passes too. The July 9 bug was caught by
   the agent, never by this gate. One outlet rewriting its own list is checkSourceChurn's
   job (below); this gate still watches the consensus as a whole. */

export function checkAnomaly(nowState, baselineSpecs, bands, limits, ack) {
  const idx = new Map(bands.map((b, i) => [b.tier, i]));
  let twoBand = 0, total = 0, vanished = 0;
  for (const [key, cur] of Object.entries(nowState)) {
    const prev = baselineSpecs?.[key];
    if (!prev) continue;
    for (const bracket of ["raid", "mplus"]) {
      const a = cur.consensus?.[bracket], b = prev.consensus?.[bracket];
      /* COVERAGE LOSS (2026-08-08). The null skip below used to swallow the single largest
         movement this gate can face: a cell that HAD a letter and now has none. That is not a
         quiet non-event, it is total loss of consensus coverage for that cell — and it is the
         exact shape of the Season-2 flip, where setting PHASES.liveSeason to "s2" while all four
         live lists still read seasonVerified "s1" blanks 80 of 80 cells. Measured on the
         committed data: every cell goes null, and because letter↔null pairs were skipped the
         gate reported ZERO movement and passed green. A total blackout must never be the one
         thing this gate cannot see. Counted separately from `total` because it is a different
         event with a different cause — coverage, not retuning — and the message must say so,
         otherwise a human reads "80 tier moves" and goes looking for a parse bug. */
      if (b != null && a == null && idx.has(b)) { vanished++; continue; }
      if (a == null || b == null || a === b || !idx.has(a) || !idx.has(b)) continue;
      total++;
      if (Math.abs(idx.get(a) - idx.get(b)) >= 2) twoBand++;
    }
  }
  const errors = [], notes = [];
  const breach = twoBand > limits.maxTwoBandMoves || total > limits.maxTotalMoves;
  if (breach) {
    const what = `tier movement anomaly vs last snapshot: ${twoBand} moves of ≥2 bands (max ${limits.maxTwoBandMoves}), ${total} total (max ${limits.maxTotalMoves})`;
    if (typeof ack === "string" && ack.trim()) notes.push(`${what} — acknowledged by trusted input: ${ack.trim()}`);
    else errors.push(`${what} — parse-bug shape; if this is a real mass retune, a human re-runs the nightly with the anomaly_ack workflow input (reason + citation)`);
  }
  /* Any vanished cell breaches, with no numeric budget: losing every source for a bracket is
     rare and always worth a human look, and the deliberate case (the S2 flip) is precisely the
     one that should be acknowledged out loud rather than shipped silently. */
  if (vanished > 0) {
    const what = `consensus COVERAGE LOSS vs last snapshot: ${vanished} cell${vanished === 1 ? "" : "s"} went from a letter to no letter at all (every rating source for that spec+bracket dropped out)`;
    if (typeof ack === "string" && ack.trim()) notes.push(`${what} — acknowledged by trusted input: ${ack.trim()}`);
    else errors.push(`${what} — if this is a season switch (liveSeason flipped while the live lists still verify as the old season), re-run with the anomaly_ack workflow input naming the flip; otherwise a source parse has failed silently`);
  }
  return { errors, notes, twoBand, total, vanished };
}

/* --- per-source churn gate (audit 2026-10-04, F2) ----------------------------------
   One outlet rewriting its own list is the shape of a parse bug, and the consensus gate
   above cannot see it: the consensus is the mean of four lists, so one list's change
   arrives diluted to about a quarter. Replayed, the 2026-07-09 Method incident (a uniform
   one-tier shift on 35 of Method's 40 M+ letters) made 9 consensus moves, and an all-S
   rewrite of Method's raid list (34 letters, 23 of them two or more steps) made 23 with no
   two-band move. Both pass checkAnomaly. So this compares each tier-list source's OWN
   letters, bracket by bracket, against the last committed state (HEAD; in the publish job
   that is the tree from before the agent's output was overlaid):
     · only a letter→letter change counts. A letter arriving or leaving, and a spec added
       or removed, are coverage events the row floors, the row-drop guard and the anomaly
       gate's coverage-loss check already own;
     · a change is TWO-STEP when it crosses two or more places of the source's own `tiers`
       list in scales.json (Icy Veins A+→A is one step; Method S→B is two). A letter the
       scale does not hold has no measurable distance, so it counts as two-step;
     · a source+bracket breaches above sourceChurn.maxChangedLetters changed letters OR
       above sourceChurn.maxTwoStepChanges two-step ones (required-sources.json, so tuning
       them is a reviewed edit).
   Calibration, replayed with this function over every commit that changed specs.json.
   From 2026-08-20 to 2026-10-06 (64 commits) 25/10 fires on none, including the
   early-Season-2 churn of 08-22..25, the 09-27 Icy Veins catch-up and the 10-06 Method M+
   rebuild (12 letters), and it still catches both shapes above. The margin is thin, and
   that is the measured trade: the 08-22 Archon M+ recut and the 08-25 Archon Heroic
   re-harvest each changed exactly 25 letters, and two Icy Veins recuts (08-25, 09-27)
   reached 9 two-step changes. The first proposal, 20/8, fires on four of those commits.
   Before 2026-08-20 it would have fired six times: four July nightly runs of WoWMeta M+
   churn (07-17 twice, 07-19, 07-24; 26-28 letters, before WoWMeta was retyped to
   metrics), Archon's collapsed post-S1 raid sample on 08-14 (26/12), and the 08-15 Icy
   Veins M+ re-merge (33/17).

   A SEASON ADVANCE IS EXEMPT for the night it happens. When a page of the source+bracket
   records a LATER seasonVerified than it did at HEAD (ranked by PHASES.seasonOrder, never a
   string compare), the outlet has published a new season's list and a wholesale rewrite is
   the expected result; without this every outlet's flip at Season 3 fires. Replayed, it
   is what kept the S2 flips quiet: Wowhead raid and M+ on 08-09, Icy Veins raid on 08-11
   and Method raid on 08-14 changed 20-29 letters each, 10-11 of them two-step. Two limits,
   both deliberate. (1) The exemption covers that night only, so a re-merge landing on a
   LATER night than its flip needs the human ack: that is the 08-15 Icy Veins M+ re-merge
   above, blocked four nights on a scale edit. (2) seasonVerified is agent-writable, so a
   false advance could buy an exemption; but it also takes that outlet out of the live
   consensus (sourceSeasonOk) and into the frozen lane, so letters smuggled that way reach
   only the forecast term, and checkSeasonRatchet below stops the label going back to
   return them (since 2026-12-01; before that the return passed). A backward or deleted
   label earns nothing here.

   The ack is HUMAN-ONLY and separate from the other two: approving a consensus retune or a
   value rescale must not also waive a corrupted list, and the reverse. It reaches this
   function only from the source_churn_ack workflow input, --churn-ack= or SOURCE_CHURN_ACK,
   never from an agent-written file, and it waives EXACTLY the source:bracket pairs it names
   ("method:mplus — <reason + citation>"); a breach it does not name still fails. */

const CHURN_BRACKETS = ["raid", "mplus"];
// url alone is not unique in the registry, so a page is matched on its full identity.
const pageIdentity = p => [p.bracket, p.role ?? "", p.label ?? "", p.url ?? ""].join("|");

/* The season advance this source+bracket recorded since HEAD, or null. Reads the page set
   sourceSeasonOk and aheadSeasonFor read (ancillary pages feed no letters, so they cannot
   explain a letter rewrite) and matches each page to its HEAD self. An absent or unknown
   season on either side is no evidence of an advance. */
export function seasonAdvanceFor(prevSource, source, bracket, order = PHASES.seasonOrder) {
  const before = new Map((prevSource?.pages ?? [])
    .filter(p => !p.ancillary && p.bracket === bracket)
    .map(p => [pageIdentity(p), p.seasonVerified]));
  for (const p of source?.pages ?? []) {
    if (p.ancillary || p.bracket !== bracket || !before.has(pageIdentity(p))) continue;
    const from = before.get(pageIdentity(p));
    const was = seasonRank(from, order), now = seasonRank(p.seasonVerified, order);
    if (was != null && now != null && now > was) return { from, to: p.seasonVerified };
  }
  return null;
}

/* "method:mplus wowhead:raid — <reason + citation>". Pairs are sourceId:bracket tokens,
   case-insensitive; the whole string is kept as the reason. Null for an empty ack. */
export function parseChurnAck(ack) {
  if (typeof ack !== "string" || !ack.trim()) return null;
  const pairs = new Set();
  for (const m of ack.matchAll(/(?<![\w./-])([a-z0-9][a-z0-9-]*):(raid|mplus)(?![\w-])/gi)) {
    pairs.add(`${m[1].toLowerCase()}:${m[2].toLowerCase()}`);
  }
  return { pairs, reason: ack.trim() };
}

export function checkSourceChurn(config, data, prevData, prevSources, ack = null, order = PHASES.seasonOrder) {
  const errors = [], notes = [], acked = [], pairs = [];
  if (!prevData?.specs) return { errors, notes, acked, pairs };
  const maxChanged = config.sourceChurn?.maxChangedLetters, maxTwoStep = config.sourceChurn?.maxTwoStepChanges;
  if (!Number.isFinite(maxChanged) || !Number.isFinite(maxTwoStep)) {
    errors.push("source churn: data/required-sources.json has no usable sourceChurn limits (maxChangedLetters, maxTwoStepChanges) — a gate that cannot run must not pass");
    return { errors, notes, acked, pairs };
  }
  const granted = parseChurnAck(ack);
  const letter = v => (typeof v === "string" && v.trim()) ? v : null;
  const prevSpecs = new Map(prevData.specs.map(s => [`${s.class}|${s.spec}`, s]));
  const breached = new Set(), exempt = new Set();
  for (const source of (data.sources ?? []).filter(s => s.kind === "tier-list")) {
    const pos = new Map((data.scales?.scales?.[source.scale]?.tiers ?? []).map((t, i) => [t, i]));
    const prevSource = (prevSources ?? []).find(s => s.id === source.id) ?? null;
    for (const bracket of CHURN_BRACKETS) {
      let changed = 0, twoStep = 0;
      for (const spec of data.specs ?? []) {
        const was = letter(prevSpecs.get(`${spec.class}|${spec.spec}`)?.ratings?.[bracket]?.[source.id]);
        const now = letter(spec.ratings?.[bracket]?.[source.id]);
        if (was == null || now == null || was === now) continue; // arrivals, departures, no change
        changed++;
        if (!pos.has(was) || !pos.has(now) || Math.abs(pos.get(was) - pos.get(now)) >= 2) twoStep++;
      }
      if (!changed) continue;
      const pair = `${source.id}:${bracket}`;
      const advance = seasonAdvanceFor(prevSource, source, bracket, order);
      pairs.push({ pair, changed, twoStep, advance });
      if (changed <= maxChanged && twoStep <= maxTwoStep) continue;
      const what = `${pair} changed ${changed} of its letters vs the last committed state, ${twoStep} of them by two or more steps on its own scale (max ${maxChanged} changed, ${maxTwoStep} two-step)`;
      if (advance) {
        exempt.add(pair);
        notes.push(`source churn: ${what} — exempt: its seasonVerified advanced ${advance.from} → ${advance.to} tonight, so a new season's list replaced the old one`);
        continue;
      }
      breached.add(pair);
      if (granted?.pairs.has(pair)) { acked.push(what); continue; }
      errors.push(`mass-movement anomaly (one source's own list): ${what} — the whole-list parse-bug shape the consensus gate cannot see (the 2026-07-09 Method incident). If the outlet really rebuilt its list, leave the letters as verified and a human re-runs the nightly with the source_churn_ack input naming ${pair} (plus reason + citation); otherwise re-parse, or revert that source's letters and record parse_error`);
    }
  }
  if (acked.length) notes.push(`source churn: ${acked.length} finding(s) approved by human ack — ${granted.reason}`);
  if (granted && !granted.pairs.size) {
    notes.push(`source churn ack names no source:bracket pair, so it waived nothing — write e.g. "method:mplus — <reason + citation>"`);
  }
  for (const p of granted?.pairs ?? []) {
    if (breached.has(p)) continue;
    notes.push(`source churn ack names ${p}, which ${exempt.has(p) ? "its season advance already exempted" : "did not breach"} — nothing to waive there`);
  }
  return { errors, notes, acked, pairs };
}

/* --- season-label ratchet (audit 2026-10-04, F27; delta audit 2026-12-01, N2) --------
   `seasonVerified` is agent-writable (Gate 0 allows it), and the label alone decides
   whether a whole list is in a bracket's consensus. So within a refresh it may only move
   FORWARD along PHASES.seasonOrder. Against the last committed registry (HEAD), a page
   whose label went back to an earlier season, or lost a label it had, is an error. What
   each direction did before this check, with no letter changing:
     · BACK (s2 → s1) drops the outlet from the live consensus. Replayed in the October
       audit, Method made 12 consensus moves that way, Wowhead 18 and Archon 24, all under
       the anomaly limits.
     · DELETED reads as "never checked", which sourceSeasonOk treats as current: nothing
       changes that night, and a lagging outlet is re-admitted at the next season flip.
     · BACK is also how an exemption is returned. The churn gate above exempts a
       source+bracket on the night its label advances, so a rewritten list plus one page
       marked s3 passes; setting the label back the next night would put that list in the
       live consensus. Replayed 2026-12-01 with "s3" in the order, on Method raid, Icy
       Veins raid and Wowhead M+: 0 errors on both nights. With this check the second
       night fails, so a list that rode an advance stays out of the live consensus.
   It covers every page, ancillary ones included: no page's season goes backwards in a
   refresh, and one rule is easier to hold than two. A page with no label or an unknown
   season at HEAD has nothing to regress from, and a page new tonight has no HEAD self.

   There is no ack, on purpose. A backward label is a correction to the registry, and the
   honest case (an era-verify that read a page as the next season one night and reads it
   correctly the next) is exactly the one a person should look at, because the wrong night
   also froze that outlet's letters into the append-only data/season-final.json. The agent
   restores the committed label and reports what the page shows; the label is corrected by
   hand in a reviewed commit, after which HEAD carries it and this check is quiet.

   Not covered here: a FALSE ADVANCE. checkSeasonAdvance below catches the one that changes
   few letters. */
export function checkSeasonRatchet(data, prevSources, order = PHASES.seasonOrder) {
  const errors = [];
  if (!Array.isArray(prevSources)) return { errors };
  for (const source of data.sources ?? []) {
    const prevSource = prevSources.find(s => s.id === source.id);
    if (!prevSource) continue;
    const before = new Map((prevSource.pages ?? []).map(p => [pageIdentity(p), p.seasonVerified]));
    for (const p of source.pages ?? []) {
      if (!before.has(pageIdentity(p))) continue;
      const from = before.get(pageIdentity(p));
      const was = seasonRank(from, order);
      if (was == null) continue; // unlabelled or unknown at HEAD: nothing to regress from
      const now = seasonRank(p.seasonVerified, order);
      if (now != null && now >= was) continue;
      const page = [p.bracket, p.role, p.label].filter(Boolean).join(" / ");
      const what = p.seasonVerified == null
        ? `lost its seasonVerified label (it was "${from}" in the last committed registry)`
        : `went back from "${from}" to "${p.seasonVerified}" against the last committed registry`;
      errors.push(`season label regression: ${source.id} page ${page} (${p.url ?? "no url"}) ${what}. A refresh may only move a page's season forward: a backward or deleted label moves a whole list in or out of the consensus with no letter changing. Restore the committed seasonVerified for that page, leave the letters as verified, and record the source's row as partial with the season the page shows. If the committed label is the wrong one, a person corrects data/sources.json by hand in a reviewed commit, checking that source's letters against the page first`);
    }
  }
  return { errors };
}

/* --- false season advance (audit 2026-12-25) ------------------------------------------
   One page wrongly marked with the next season takes that list out of the consensus and into
   the forecast. Planted, Method raid marked s3 changed 28 forecast letters and Icy Veins raid
   29, with no letter of the list changed and both gate commands green. A list for a new season
   is a new list, so a label may advance only when enough of that page's own letters changed
   with it.

   THE SHARE IS PER PAGE, because an outlet can move its tank page alone. Every advance in git
   was replayed: 20 pages from s1 to s2 in August 2026. Sixteen changed between 33% (a tank
   page, 2 of 6) and 100% of their letters. The other four, Icy Veins on 08-11, changed none,
   and the label was ahead of the data on three of them: the Mythic+ letters of the new season
   landed only on 08-15. Its raid healer list had been rewritten on 08-04, a week before it;
   such a page also waits for a person. So the limit is a quarter: 2 of 6 or 2 of 7 passes, and
   on the 27 damage specs it takes 7.
   WHAT IT CANNOT SEE: a wrong label on a day when the list really moved. From one commit to
   the next that is rare, 145 of 8,503 ordinary page readings since July (94 of them Archon's).
   Over an ordinary week it is 14% of page-weeks, so a label is judged on its own day.

   Ancillary pages feed no letters, and a page with no letter on either day has nothing to
   judge. A letter that arrives or goes counts as changed. There is no ack here, as for the
   ratchet: the agent keeps the committed label. A local push can be approved by a person. */
export const MIN_ADVANCE_SHARE = 0.25;
export function checkSeasonAdvance(data, prevData, prevSources, order = PHASES.seasonOrder) {
  const errors = [];
  if (!prevData?.specs || !Array.isArray(prevSources)) return { errors };
  const before = new Map(prevData.specs.map(s => [`${s.class}|${s.spec}`, s]));
  for (const source of (data.sources ?? []).filter(s => s.kind === "tier-list")) {
    const prevPages = prevSources.find(s => s.id === source.id)?.pages ?? [];
    for (const p of (source.pages ?? []).filter(p => !p.ancillary)) {
      const prevPage = prevPages.find(q => pageIdentity(q) === pageIdentity(p));
      const was = seasonRank(prevPage?.seasonVerified, order), now = seasonRank(p.seasonVerified, order);
      if (was == null || now == null || now <= was) continue;
      const letters = data.specs.filter(s => (p.role ?? "All") === "All" || s.role === p.role)
        .map(s => [before.get(`${s.class}|${s.spec}`), s].map(x => x?.ratings?.[p.bracket]?.[source.id] ?? null))
        .filter(([a, b]) => a !== null || b !== null);
      const changed = letters.filter(([a, b]) => a !== b).length;
      if (!letters.length || changed >= letters.length * MIN_ADVANCE_SHARE) continue;
      errors.push(`season label advance: ${source.id} page ${[p.bracket, p.role].filter(Boolean).join(" / ")} (${p.url ?? "no url"}) moved from "${prevPage.seasonVerified}" to "${p.seasonVerified}" while ${changed} of its ${letters.length} letters changed. A new season's list changes at least ${Math.round(MIN_ADVANCE_SHARE * 100)}% of them, and this label alone moves the list out of the consensus and into the forecast. Keep "${prevPage.seasonVerified}" on that page, leave its letters as verified, and record the source's row as partial with the season the page shows. If the page really describes the new season, a person corrects data/sources.json by hand in a reviewed commit`);
    }
  }
  return { errors };
}

/* --- records a refresh never rewrites (audit 2026-12-25) --------------------------------
   Planted, each of these passed every gate: 400 opinions deleted (13 forecast letters moved),
   ten known bugs deleted, playstyles swapped, a tier set's text rewritten. No commit since July
   removed an opinion, a note or a bug, playstyles last changed on 2026-07-03, and every refresh
   since August that changed a set's text logged the live entry that explains it.
     · A saved ranking (data/creator-predictions.json) keeps every place it has.
     · An opinion or meta note is marked superseded, never deleted, and a bug is closed. An
       opinion is its author, spec and video, as in the digest, so a corrected claim, bracket or
       sentiment passes; the digest reports a changed sentiment.
     · No refresh skill writes a playstyle. It is a reviewed edit.
     · spec.tierSet is the live season's set as fact, so its text follows a new live line for
       that spec (tierSetUpkeepBuilds says which entries count). Moving only asOf or source is a
       re-check, and passes.
   No ack: the refresh restores what it changed, and a real correction is a reviewed commit. */
export function checkKeptRecords(data, prevData, phases = PHASES) {
  const errors = [];
  if (!prevData?.specs) return { errors };
  const some = list => `${list.slice(0, 3).join("; ")}${list.length > 3 ? `; and ${list.length - 3} more` : ""}`;
  const restore = "Restore them from the committed copy; a real correction goes through a reviewed commit";
  const gone = (now, was, id) => {
    const left = new Map();
    for (const x of now ?? []) left.set(id(x), (left.get(id(x)) ?? 0) + 1);
    return (was ?? []).filter(x => { const n = left.get(id(x)) ?? 0; left.set(id(x), n - 1); return n < 1; });
  };
  const opinion = t => [t.creator, t.class, t.spec, t.url ?? `${t.sourceLabel}|${t.date}`].join("|");
  for (const [lane, name] of [["takes", "creator takes"], ["metaNotes", "meta notes"]]) {
    const lost = gone(data.creatorTakes?.[lane], prevData.creatorTakes?.[lane], opinion);
    if (lost.length) errors.push(`removed records: ${lost.length} saved ${name} are gone: ${some(lost.map(t => `${t.creator} on ${t.spec} ${t.class}, ${t.date}`))}. An older one is marked superseded, never deleted. ${restore}`);
  }
  /* The page's "Ranked by others" reads these, so a lost one would make it say nobody has ranked a role. */
  const places = d => (d.creatorPredictions?.panels ?? []).flatMap(p => p.rows.map(r => ({ panel: p.id, ...r })));
  const ranks = gone(places(data), places(prevData), r => [r.panel, r.key, r.bracket].join("|"));
  if (ranks.length) errors.push(`removed records: ${ranks.length} places in saved rankings are gone: ${some(ranks.map(r => `${r.key.split("|").reverse().join(" ")} in ${r.panel}`))}. A replaced ranking is marked superseded, never deleted. ${restore}`);
  const bugs = gone(data.knownBugs?.bugs, prevData.knownBugs?.bugs, b => b.id);
  if (bugs.length) errors.push(`removed records: ${bugs.length} known bugs are gone: ${some(bugs.map(b => b.id))}. A bug is closed with its fix, never deleted. ${restore}`);

  const before = new Map(prevData.specs.map(s => [`${s.class}|${s.spec}`, s]));
  const pairs = (data.specs ?? []).map(s => [before.get(`${s.class}|${s.spec}`), s]).filter(([was]) => was);
  const styles = pairs.filter(([was, s]) => canonical(was.playstyle) !== canonical(s.playstyle)).map(([, s]) => `${s.spec} ${s.class}`);
  if (styles.length) errors.push(`playstyle changed: ${some(styles)}. No refresh writes these. ${restore}`);

  const line = (b, h) => JSON.stringify([b.date, b.kind, b.forumUrl ?? null, h]);
  const known = new Set((prevData.ptrBuilds?.builds ?? []).flatMap(b => (b.highlights ?? []).map(h => line(b, h))));
  const fresh = tierSetUpkeepBuilds(data.ptrBuilds?.builds, phases).map(b => ({ ...b, highlights: (b.highlights ?? []).filter(h => !known.has(line(b, h))) }));
  const sets = pairs.filter(([was, s]) => ["set2", "set4"].some(k => (was.tierSet?.[k] ?? null) !== (s.tierSet?.[k] ?? null))
    && !newestSetLineDate(s, fresh) && !specBuildChanges(s, { builds: fresh }).length).map(([, s]) => `${s.spec} ${s.class}`);
  if (sets.length) errors.push(`tier set changed: the text of ${some(sets)} differs with no new live feed entry for that spec. Log the official post that changed it in data/ptr-builds.json, or restore the committed text; a real correction goes through a reviewed commit`);
  return { errors };
}

/* --- degraded-source hold (audit 2026-10-04, F3) ------------------------------------
   Hard rule 1 says a source this run could not read keeps its stored data. Until this
   check nothing enforced that for the families an agent collects: checkManifest wants
   only a `detail` on a degraded row and date-checks only success claims, and the HEAD
   comparison fed only the row-drop and value-move guards, which tolerate small edits by
   design. Replayed in the audit, a run that changed Icy Veins letters while its row said
   `blocked` (snapshot left alone, 2 consensus moves) and a +3% edit to an Archon number
   (3057 -> 3148.7) while every Archon row said `blocked` both passed. The collector-fed
   families were already pinned to their receipts (check-stable-metrics, check-wcl-metrics);
   the four letter lists, Archon's numbers and survivability, Bloodmallet,
   SimC and WoWMeta were not.

   So for every requirement whose row is STRICTLY degraded (unreachable, blocked,
   parse_error, skipped) everything it owns must equal the last committed state (HEAD):
   its data and its registry pages. `partial` is left out on purpose: it means some of the
   source landed, and the audit counted 66 of 534 partial pairs changing legitimately.

   What a requirement owns is read off its own probes, the ones the row floors, the
   row-drop guard and the staleness gate already resolve, never a hand-kept field list:
     · a `pages` date probe owns the registry pages it matches (every field: snapshot,
       published, seasonVerified, …);
     · a `ratings` rows probe owns that source's letter in every bracket of every spec, and
       the letter waiting for its second read (`pendingRatings`, the two-read rule);
     · a `metrics` (or `leaderboardChecks`) probe owns every metric row it matches, whole;
     · `fightProfiles` owns spec.fightProfile for its source, `ptrDummy` spec.ptrDummy,
       and `survivability` spec.survivability.
   A source's registry pages that no `pages` probe matches (Archon's three "Heroic rankings"
   pages, every page of a metrics source) belong jointly to that source's requirements
   without a `pages` probe of their own. Anything owned jointly is held only when EVERY
   owner is strictly degraded: one owner that landed may have stamped it. A requirement
   with no probes (the PTR feed, creators) owns nothing here, and data no requirement's
   probe matches (closed-cycle PTR series, Robydoby) is outside the check. Absent and null
   compare equal, and key order is ignored, so a rewrite that changes no value passes.

   There is no ack. The remedy is always one of two honest moves, and the message says
   both: restore what the source owns from HEAD, or, if the run did read it after all,
   record the row as success or partial with what it read. A local catch-up that keeps the
   nightly's manifest (the local-run skill's step 5) prints one of these lines for each
   source it refreshed, and only those. */

export const STRICTLY_DEGRADED = Object.freeze(new Set(["unreachable", "blocked", "parse_error", "skipped"]));

// JSON with sorted object keys and undefined read as null: equal data compares equal
// however a merge tool happened to order or omit the keys.
const canonical = v => JSON.stringify(v ?? null, (_, x) => (x && typeof x === "object" && !Array.isArray(x))
  ? Object.fromEntries(Object.keys(x).sort().map(k => [k, x[k] ?? null])) : x);

const requirementSource = r => r.date?.sourceId ?? r.date?.source ?? r.rows?.sourceId ?? r.rows?.source ?? null;

/* Every datum the contract's requirements own in `data`: id → { what, owners, value }. */
export function heldData(config, data) {
  const held = new Map();
  const own = (id, what, owner, value) => {
    const d = held.get(id) ?? { what, owners: new Set(), value };
    d.owners.add(owner);
    held.set(id, d);
  };
  const reqs = config.requirements ?? [];
  const specs = data.specs ?? [];
  const who = s => `${s.class} ${s.spec}`;

  // Registry pages. Identity, not url: one url can back two entries (Archon's Mythic DPS
  // page is also its survivability page), and a repeated identity is numbered.
  const pageIds = new Map();
  for (const src of data.sources ?? []) {
    const seen = new Map();
    for (const p of src.pages ?? []) {
      const base = `page|${src.id}|${pageIdentity(p)}`;
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      pageIds.set(p, { id: n ? `${base}#${n}` : base, what: `${src.id} page ${[p.bracket ?? "-", p.role ?? "-", p.label].filter(Boolean).join(" / ")}` });
    }
  }
  const claimed = new Set();
  for (const req of reqs) {
    if (req.date?.type !== "pages") continue;
    for (const p of matchPages(req.date, data.sources ?? [])) {
      const { id, what } = pageIds.get(p);
      own(id, what, req.key, p);
      claimed.add(p);
    }
  }
  for (const src of data.sources ?? []) {
    const mine = reqs.filter(r => requirementSource(r) === src.id);
    if (!mine.length) continue;
    const unpaged = mine.filter(r => r.date?.type !== "pages");
    for (const p of src.pages ?? []) {
      if (claimed.has(p)) continue;
      const { id, what } = pageIds.get(p);
      for (const r of unpaged.length ? unpaged : mine) own(id, what, r.key, p);
    }
  }

  for (const req of reqs) {
    for (const probe of [req.date, req.rows]) {
      if (!probe) continue;
      if (probe.type === "ratings") {
        for (const s of specs) {
          for (const [bracket, letters] of Object.entries(s.ratings ?? {})) {
            own(`rating|${s.class}|${s.spec}|${bracket}|${probe.sourceId}`, `${who(s)} ${bracket} letter`, req.key, letters?.[probe.sourceId]);
          }
          for (const [bracket, waiting] of Object.entries(s.pendingRatings ?? {})) {
            own(`waiting|${s.class}|${s.spec}|${bracket}|${probe.sourceId}`, `${who(s)} ${bracket} waiting letter`, req.key, waiting?.[probe.sourceId]);
          }
        }
      } else if (probe.type === "metrics" || probe.type === "leaderboardChecks") {
        const name = nameTest(probe);
        for (const s of specs) {
          const seen = new Map();
          for (const m of s.metrics ?? []) {
            if (m.source !== probe.source || !name.test(m.name ?? "")) continue;
            const base = `metric|${s.class}|${s.spec}|${m.source}|${m.bracket}|${m.name}`;
            const n = seen.get(base) ?? 0;
            seen.set(base, n + 1);
            own(n ? `${base}#${n}` : base, `${who(s)} ${m.bracket} "${m.name}"`, req.key, m);
          }
        }
      } else if (probe.type === "fightProfiles") {
        for (const s of specs) {
          if (s.fightProfile == null || (probe.source != null && s.fightProfile.source !== probe.source)) continue;
          own(`fightProfile|${s.class}|${s.spec}`, `${who(s)} fight profile`, req.key, s.fightProfile);
        }
      } else if (probe.type === "ptrDummy") {
        for (const s of specs) if (s.ptrDummy != null) own(`ptrDummy|${s.class}|${s.spec}`, `${who(s)} Dummy Dome`, req.key, s.ptrDummy);
      } else if (probe.type === "survivability") {
        for (const s of specs) if (s.survivability != null) own(`survivability|${s.class}|${s.spec}`, `${who(s)} survivability`, req.key, s.survivability);
      } else if (probe.type !== "pages") {
        // A probe type the floors and dates learn but this map does not would leave that
        // source's data unheld without a word, so it fails closed as probeDate does.
        throw new Error(`degraded-source hold: unknown probe type "${probe.type}" (${req.key})`);
      }
    }
  }
  return held;
}

// "snapshot \"2026-09-27\" → \"2026-12-05\"", naming at most three changed fields.
function describeChange(before, after) {
  if (before == null) return "added";
  if (after == null) return "removed";
  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  if (!isObj(before) || !isObj(after)) return `${JSON.stringify(before)} → ${JSON.stringify(after)}`;
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()
    .filter(k => canonical(before[k]) !== canonical(after[k]));
  const shown = fields.slice(0, 3).map(k => (isObj(before[k]) || isObj(after[k]))
    ? `${k} changed` : `${k} ${JSON.stringify(before[k] ?? null)} → ${JSON.stringify(after[k] ?? null)}`);
  return shown.join(", ") + (fields.length > 3 ? `, +${fields.length - 3} more field(s)` : "");
}

export function checkDegradedHold(config, manifest, data, prevData, prevSources) {
  const errors = [], held = [];
  if (!prevData?.specs || !Array.isArray(prevSources)) return { errors, held };
  const results = new Map((manifest?.sources ?? []).map(r => [r.source, r.result]));
  const isHeld = key => STRICTLY_DEGRADED.has(results.get(key));
  for (const req of config.requirements ?? []) if (isHeld(req.key)) held.push(req.key);
  if (!held.length) return { errors, held };

  const before = heldData(config, { ...prevData, sources: prevSources });
  const after = heldData(config, data);
  const byOwners = new Map();
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const b = before.get(id), a = after.get(id);
    const owners = [...new Set([...(b?.owners ?? []), ...(a?.owners ?? [])])].sort();
    if (!owners.every(isHeld)) continue;
    if (canonical(b?.value) === canonical(a?.value)) continue;
    const group = owners.join(" ");
    if (!byOwners.has(group)) byOwners.set(group, { owners, changes: [] });
    byOwners.get(group).changes.push(`${(a ?? b).what}: ${describeChange(b?.value ?? null, a?.value ?? null)}`);
  }
  for (const { owners, changes } of byOwners.values()) {
    const rows = owners.map(k => `"${k}" ${results.get(k)}`).join(", ");
    const shown = changes.slice(0, 3).join("; ") + (changes.length > 3 ? `; and ${changes.length - 3} more` : "");
    errors.push(`degraded source changed: ${rows} in the manifest, yet ${changes.length} of the values ${owners.length > 1 ? "they own jointly" : "it owns"} differ from the last committed state — ${shown}. A source this run could not read keeps its stored data (hard rule 1): restore its letters, numbers and registry page fields from the committed copy, or, if this run did read it, record the row as success or partial with what it read`);
  }
  return { errors, held };
}

/* --- CLI --------------------------------------------------------------------------- */

// Publication always has a trusted checkout and the authenticated collector bundle.
// A missing input there is an infrastructure failure. A recorded upstream failure
// (a page with resolved: null or an unsuccessful WCL verdict) is still valid evidence.
async function manifestInputs(root, config, data, publication, evidence, published) {
  const git = (...args) => new Promise(resolve =>
    execFile("git", ["-C", root, ...args], { maxBuffer: 64 * 1024 * 1024 },
      (error, out) => resolve(error ? null : out)));
  const committed = async file => {
    const text = await git("show", `HEAD:${file}`);
    try { return text ? JSON.parse(text) : null; } catch { return null; }
  };
  const [specs, registry, creatorTakes, creatorPredictions, knownBugs, ptrBuilds] = await Promise.all(["specs", "sources", "creator-takes", "creator-predictions", "known-bugs", "ptr-builds"].map(f => committed(`data/${f}.json`)));
  const prevData = Array.isArray(specs) ? { specs, creatorTakes, creatorPredictions, knownBugs, ptrBuilds } : null;
  const sources = registry?.sources ?? registry;
  const prevSources = Array.isArray(sources) ? sources : null;
  const errors = [];
  if (publication) {
    const roster = new Set(prevData?.specs.map(s => `${s?.class}|${s?.spec}`));
    if (!prevData || data.specs.some(s => !roster.has(`${s.class}|${s.spec}`)))
      errors.push("missing or incomplete HEAD:data/specs.json");
    if (!prevSources || data.sources.some(s => !prevSources.some(p => p?.id === s.id && Array.isArray(p.pages))))
      errors.push("missing or incomplete HEAD:data/sources.json");
    if (!creatorTakes || !ptrBuilds) errors.push("missing HEAD:data/creator-takes.json or HEAD:data/ptr-builds.json");

    // A missing newest file can otherwise silently shift the comparison back one day.
    const files = await git("ls-tree", "--name-only", "HEAD:data/history");
    const newest = files?.split("\n").filter(f => f.endsWith(".json")).sort().at(-1);
    const snapshot = newest && await committed(`data/history/${newest}`);
    if (!snapshot || newest !== `${snapshot.date}.json` ||
        JSON.stringify(snapshot) !== JSON.stringify(data.historySnapshots?.[0]) ||
        [...roster].some(key => !snapshot.specs?.[key]?.consensus))
      errors.push("missing, incomplete or changed latest HEAD:data/history snapshot");

    if (evidence?.schemaVersion !== 2 || evidence.liveSeason !== PHASES.liveSeason ||
        !evidence.verdict || !evidence.landed || !ISO_INSTANT.test(evidence.attemptedAt))
      errors.push("missing or malformed wcl-fetch/evidence.json");
    const { targets } = evidenceTargets(config, data.sources);
    if (!Array.isArray(published?.pages) || !ISO_INSTANT.test(published.attemptedAt) ||
        targets.some(t => !published.pages.some(p => p?.key === t.key && p.url === t.url &&
          (p.resolved === null || ISO_DATE.test(p.resolved)))))
      errors.push("missing, malformed or incomplete published-evidence/evidence.json");
  }
  return { prevData, prevSources, errors };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const mode = args.includes("--age") ? "age" : args.includes("--manifest") ? "manifest" : null;
  const now = args.find(a => a.startsWith("--now="))?.slice(6) ?? new Date().toISOString();
  const publication = args.includes("--publication");
  if (!mode || (publication && mode !== "manifest")) { console.error('usage: check-refresh.mjs --manifest [--publication] | --age [--now=ISO] [--ack=REASON] [--value-ack=REASON] [--churn-ack="SOURCE:BRACKET … REASON"] [--wcl-evidence=PATH]'); process.exit(2); }

  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const readJson = async p => JSON.parse(await readFile(path.resolve(root, p), "utf8"));
  const config = await readJson("data/required-sources.json");
  const manifest = await readJson("data/run-manifest.json").catch(() => null);
  const data = await loadData(root);

  let failures = [];
  if (mode === "age") {
    const { nightlyManifest, desktopAt } = refreshClocks();
    const { violations, report, fingerprint } = checkFreshness(config, nightlyManifest, data, now, { desktopAt });
    for (const line of report) console.log("  " + line);
    console.log(`fingerprint=${fingerprint || "clean"}`);
    failures = violations;
  } else {
    // The stored files as read, before buildPayload below adds its computed fields to the
    // same objects (every metric gains rank/of, some rankDelta). The degraded-source hold
    // compares STORED values with HEAD's, so it must not see those additions.
    const stored = structuredClone({ specs: data.specs, sources: data.sources });
    const dataErrors = validateData(data, { fullRoster: true });
    if (dataErrors.length) failures.push(...dataErrors.map(e => "validate: " + e));
    // WCL fetch evidence: written by the deterministic fetch step; in CI the publish
    // job downloads the pre-agent artifact to wcl-fetch/. Absent for local runs.
    const evidencePath = publication ? "wcl-fetch/evidence.json"
      : args.find(a => a.startsWith("--wcl-evidence="))?.slice(15) ?? process.env.WCL_EVIDENCE ?? "wcl-fetch/evidence.json";
    const pubEvidencePath = publication ? "published-evidence/evidence.json"
      : args.find(a => a.startsWith("--published-evidence="))?.slice(21) ?? process.env.PUBLISHED_EVIDENCE ?? "published-evidence/evidence.json";
    const [evidence, pubEvidence] = await Promise.all([evidencePath, pubEvidencePath].map(p => readJson(p).catch(() => null)));
    const { prevData, prevSources, errors } = await manifestInputs(root, config, data, publication, evidence, pubEvidence);
    if (errors.length) {
      for (const error of errors) console.error(`Publication blocked: ${error}`);
      process.exit(1);
    }
    if (!evidence) console.log(`  note: no WCL fetch evidence at ${evidencePath} — evidence cross-check skipped (expected for local runs)`);
    if (!prevData) console.log("  note: no HEAD baseline readable — row-drop, value-move, source-churn, season-advance, kept-records and degraded-source hold guards skipped");
    if (!prevSources) console.log("  note: no HEAD registry readable — season-label ratchet and degraded-source hold skipped");
    const m = checkManifest(config, manifest, data, now, evidence);
    // Anomaly gate compares the CURRENT computed consensus against the newest history
    // snapshot (pre-snapshot ordering in the publish job: gate first, then snapshot).
    // The trusted ack comes from a human (workflow input / env / --ack), NEVER from
    // the agent-written manifest.
    const trustedAck = args.find(a => a.startsWith("--ack="))?.slice(6) ?? process.env.ANOMALY_ACK ?? null;
    // The value-move gate takes its OWN ack. Sharing one token meant a human re-running to
    // approve a mass tier retune silently waived every value-move finding in the same run —
    // two unrelated judgements on one signature (audit 2026-07-25). Falling back to the
    // anomaly ack would recreate exactly that, so there is deliberately no fallback.
    const valueAck = args.find(a => a.startsWith("--value-ack="))?.slice(12) ?? process.env.VALUE_MOVE_ACK ?? null;
    // The per-source churn guard takes a THIRD ack, for the same reason and again with no
    // fallback: approving a consensus retune or a value rescale must not also waive one
    // outlet's rewritten list (audit 2026-10-04, F2). It waives only the source:bracket
    // pairs it names, so it is never read from the manifest either.
    const churnAck = args.find(a => a.startsWith("--churn-ack="))?.slice(12) ?? process.env.SOURCE_CHURN_ACK ?? null;
    const payload = buildPayload(data);
    const baseline = data.historySnapshots?.[0] ?? null;
    const a = baseline
      ? checkAnomaly(snapshotStateOf(payload.specs), baseline.specs, data.scales.consensus.bands, config.anomaly, trustedAck)
      : { errors: [], notes: ["no history snapshot — anomaly gate skipped"], twoBand: 0, total: 0 };
    const pub = checkPublished(config, data, prevSources, pubEvidence, now);
    for (const d of pub.degraded) console.log("  degraded: " + d);
    for (const n of pub.notes) console.log("  note: " + n);
    const drop = checkRowDrop(config, data, prevData);
    // Human-only ack, distinct from the tier one: a reviewed recipe change (e.g. the
    // 2026-07-23 Archon fix, which rescaled two whole families the next night) is exactly
    // the legitimate case, and it must be approvable rather than unpublishable.
    const vals = checkValueMove(config, data, prevData, valueAck); // shares the HEAD baseline, not the ack
    for (const n of vals.notes ?? []) console.log("  note: " + n);
    // Show what was waived. An ack that prints only a count asks a human to approve a set
    // they were never shown — `acked` was computed and then dropped on the floor.
    for (const f of vals.acked ?? []) console.log("    waived by value ack: " + f);
    // One outlet rewriting its own list, against the same HEAD baseline, with its own ack.
    const churn = checkSourceChurn(config, data, prevData, prevSources, churnAck);
    for (const n of churn.notes) console.log("  note: " + n);
    for (const f of churn.acked) console.log("    waived by source-churn ack: " + f);
    // A page's season label may only move forward against that same HEAD registry. No ack:
    // a backward label is corrected by hand in a reviewed commit (see checkSeasonRatchet).
    const ratchet = checkSeasonRatchet(data, prevSources);
    // The two below take no ack either, and for the same reason: restore, or a reviewed commit.
    const advance = checkSeasonAdvance(data, prevData, prevSources);
    const kept = checkKeptRecords(data, prevData);
    // A source the manifest calls unreachable/blocked/parse_error/skipped keeps what it owns,
    // against the same HEAD data and registry. No ack: restore, or record what was read.
    const hold = checkDegradedHold(config, manifest, stored, prevData, prevSources);
    const proposal = manifest?.anomalyAckProposal ?? null;
    if ((a.errors.length || churn.errors.length) && typeof proposal === "string" && proposal.trim()) {
      console.log(`  note: the agent PROPOSED an ack (not trusted — only a human re-run with the anomaly_ack or source_churn_ack input can approve): ${proposal.trim()}`);
    }
    failures.push(...m.errors, ...a.errors, ...pub.errors, ...drop.errors, ...vals.errors, ...ratchet.errors, ...advance.errors, ...kept.errors, ...hold.errors, ...churn.errors);
    for (const d of m.degraded) console.log("  degraded: " + d);
    for (const n of [...m.notes, ...a.notes]) console.log("  note: " + n);
    if (!m.errors.length) console.log(`  movement vs ${baseline?.date ?? "—"}: ${a.total} tier moves (${a.twoBand} of ≥2 bands)`);
    if (prevData) {
      const moved = churn.pairs.map(p => `${p.pair} ${p.changed} (${p.twoStep} two-step)`);
      console.log(`  source churn vs HEAD: ${moved.length ? moved.join(", ") : "no letter changed"}`);
    }
    if (prevData && prevSources) {
      console.log(`  degraded-source hold vs HEAD: ${hold.held.length ? `${hold.held.length} held (${hold.held.join(", ")}), ${hold.errors.length ? `${hold.errors.length} changed` : "all unchanged"}` : "no row unreachable, blocked, parse_error or skipped"}`);
    }
  }

  if (failures.length) {
    console.error(`✗ check-refresh ${mode}: ${failures.length} failure(s):`);
    for (const f of failures) console.error("  - " + f);
    process.exit(1);
  }
  console.log(`✓ check-refresh ${mode} passed (as of ${dateOf(now)})`);
}
