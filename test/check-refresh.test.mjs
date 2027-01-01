import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkManifest, checkFreshness, checkAnomaly, checkRowDrop, checkValueMove, checkPublished, checkSourceChurn, checkSeasonRatchet, checkSeasonAdvance, checkKeptRecords, parseChurnAck, seasonAdvanceFor, probeDate, probeRows, ageDays, FLOOR_RESTORE_DUE, labelFlipViolation } from "../src/check-refresh.mjs";
import { LABEL_FLIP_DUE, LABEL_FLIP_EXPECTED, NEXT_PATCH } from "../src/normalize.mjs";
import { PIPELINE_KEYS, ACCEPTED_SUFFIX, acceptanceProblem, misplacedAcceptances } from "../src/check-refresh.mjs";
import { phaseFlipViolation } from "../src/check-refresh.mjs";
import { checkDegradedHold, heldData, STRICTLY_DEGRADED } from "../src/check-refresh.mjs";
import { LIVE_LEADERBOARDS } from "../src/wcl-live.mjs";

/* Small synthetic world: one tier-list source (two pages), one metrics source, one
   probe-less feed requirement — enough to exercise every gate rule without the repo's
   real data (which test/validate.test.mjs already covers end to end). */
const config = {
  maxRunAgeHours: 36,
  anomaly: { maxTwoBandMoves: 1, maxTotalMoves: 3 },
  requirements: [
    { key: "alpha", label: "Alpha tiers", maxAgeDays: 4,
      date: { type: "pages", sourceId: "alpha" },
      rows: { type: "ratings", sourceId: "alpha", min: 2 } },
    { key: "beta", label: "Beta metrics", maxAgeDays: 5,
      date: { type: "metrics", source: "beta", namePattern: "^Beta" },
      rows: { type: "metrics", source: "beta", namePattern: "^Beta", min: 1 } },
    { key: "feed", label: "Feed check", maxAgeDays: null, date: null, rows: null }
  ]
};

const freshData = (pageDates = ["2026-07-14", "2026-07-14"]) => ({
  sources: [{ id: "alpha", pages: [
    { bracket: "raid", snapshot: pageDates[0] },
    { bracket: "mplus", snapshot: pageDates[1] }
  ] }],
  specs: [
    { class: "X", spec: "One", ratings: { raid: { alpha: "A" }, mplus: { alpha: "B" } },
      metrics: [{ source: "beta", bracket: "raid", name: "Beta score", asOf: "2026-07-14" }] },
    { class: "X", spec: "Two", ratings: { raid: { alpha: null } }, metrics: [] }
  ]
});

const goodManifest = () => ({
  run: "2026-07-14",
  startedAt: "2026-07-14T10:41:00Z",
  summary: "test run",
  sources: [
    { source: "alpha", result: "success", previousAsOf: "2026-07-10", newAsOf: "2026-07-14" },
    { source: "beta", result: "success", previousAsOf: "2026-07-10", newAsOf: "2026-07-14" },
    { source: "feed", result: "success", previousAsOf: null, newAsOf: null }
  ]
});

test("probes: pages take the OLDEST date (lagging page is the finding), metrics the newest when the floor is 1", () => {
  const data = freshData(["2026-07-14", "2026-07-10"]);
  assert.equal(probeDate(config.requirements[0], data), "2026-07-10");
  assert.equal(probeDate(config.requirements[1], data), "2026-07-14");
  assert.equal(probeRows(config.requirements[0], data), 2); // null rating doesn't count
  assert.equal(probeRows(config.requirements[1], data), 1);
  assert.equal(ageDays("2026-07-14", "2026-07-09"), 5);
});

test("metric probes take a COVERAGE date — one fresh row cannot vouch for a mostly-stale cut", () => {
  // Same source, floor of 2: freshness is the 2nd-freshest row's date.
  const req = { key: "gamma", label: "Gamma metrics", maxAgeDays: 5,
    date: { type: "metrics", source: "gamma", namePattern: "^Gamma" },
    rows: { type: "metrics", source: "gamma", namePattern: "^Gamma", min: 2 } };
  const data = freshData();
  data.specs[0].metrics.push({ source: "gamma", bracket: "raid", name: "Gamma a", asOf: "2026-07-14" });
  data.specs[1].metrics.push({ source: "gamma", bracket: "raid", name: "Gamma b", asOf: "2026-07-10" });
  assert.equal(probeDate(req, data), "2026-07-10"); // masked staleness now visible

  const cfg = { ...config, requirements: [req] };
  const m = { ...goodManifest(), sources: [{ source: "gamma", result: "success", previousAsOf: "2026-07-10", newAsOf: "2026-07-14" }] };
  const masked = checkManifest(cfg, m, data, "2026-07-14");
  assert.ok(masked.errors.some(e => e.includes('"gamma" claims success but stored data is dated 2026-07-10')));

  data.specs[1].metrics.find(x => x.source === "gamma").asOf = "2026-07-14";
  assert.equal(probeDate(req, data), "2026-07-14");
  assert.deepEqual(checkManifest(cfg, m, data, "2026-07-14").errors, []);

  // Fewer rows than the floor: conservative (oldest) — the row floor complains separately.
  data.specs[1].metrics = [];
  assert.equal(probeDate(req, data), "2026-07-14");
});

test("a page read on an earlier day cannot vouch for a success row, across the UTC boundary too (audit 2026-12-21, A4)", () => {
  const claims = (pageDates, startedAt, run = "2026-07-14", over = {}) => {
    const m = { ...goodManifest(), run, startedAt };
    Object.assign(m.sources[0], over);
    return checkManifest(config, m, freshData(pageDates), run).errors.filter(e => e.includes('"alpha"'));
  };
  const yesterday = "2026-07-13", today = "2026-07-14";
  assert.deepEqual(claims([today, today], "2026-07-14T10:41:00Z"), []);
  // One page left at yesterday is enough, and it passed until this rule.
  const [error, ...rest] = claims([today, yesterday], "2026-07-14T10:41:00Z");
  assert.match(error, /last read 2026-07-13, before this run started \(2026-07-14T10:41:00Z\)/);
  assert.deepEqual(rest, []);
  // An honest row may hold an old page.
  assert.deepEqual(claims([today, yesterday], "2026-07-14T10:41:00Z", today, { result: "partial", detail: "one page refused" }), []);
  // A run that started before midnight UTC has pages from both days.
  assert.deepEqual(claims([yesterday, today], "2026-07-13T23:55:00Z"), []);
  assert.deepEqual(claims([yesterday, today], "2026-07-14T01:55:00+02:00"), [], "the instant's own UTC day counts, not its written date");
  // Publisher dates keep the day's margin: the metric row is dated by its source.
  const data = freshData([today, today]);
  data.specs[0].metrics[0].asOf = yesterday;
  assert.deepEqual(checkManifest(config, goodManifest(), data, today).errors, []);
});

test("probes: fightProfiles reads spec.fightProfile coverage, not the page snapshot (audit 2026-07-24, D3)", () => {
  // Sims live outside spec.metrics, so bloodmallet's date probe used to read the page
  // snapshot an agent writes by hand — 106 rows aged 53 days passed both gates green.
  const req = { key: "sims", label: "Sims", maxAgeDays: 5,
    date: { type: "fightProfiles", source: "bloodmallet" },
    rows: { type: "fightProfiles", source: "bloodmallet", min: 2 } };
  const data = freshData();
  data.specs[0].fightProfile = { source: "bloodmallet", asOf: "2026-07-14" };
  data.specs[1].fightProfile = { source: "bloodmallet", asOf: "2026-07-10" };
  assert.equal(probeDate(req, data), "2026-07-10"); // coverage, not the freshest row
  assert.equal(probeRows(req, data), 2);

  // a fresh page snapshot cannot vouch for stale sims any more
  const stale = checkFreshness({ ...config, requirements: [req] }, goodManifest(), data, "2026-07-20");
  assert.ok(stale.violations.some(v => v.includes("sims") && v.includes("10 days stale")),
    JSON.stringify(stale.violations));

  // another source's profiles don't count toward this requirement
  data.specs[1].fightProfile = { source: "other", asOf: "2026-07-14" };
  assert.equal(probeRows(req, data), 1);
});

test("probes: ptrDummy type reads spec.ptrDummy coverage date + count", () => {
  // min above the row count → coverage returns the OLDEST present date, like the real
  // wcl-dummy-dome requirement (min 15): one fresh spec can't vouch for a stale cut.
  const req = { key: "dome", label: "Dummy Dome", maxAgeDays: 10,
    date: { type: "ptrDummy" }, rows: { type: "ptrDummy", min: 15 } };
  const data = freshData();
  data.specs[0].ptrDummy = { asOf: "2026-07-14", targets: { "1": 100 } };
  data.specs[1].ptrDummy = { asOf: "2026-07-10", targets: { "1": 90 } };
  assert.equal(probeDate(req, data), "2026-07-10");
  assert.equal(probeRows(req, data), 2);
  // a spec without ptrDummy neither dates nor counts
  data.specs[1].ptrDummy = undefined;
  assert.equal(probeDate(req, data), "2026-07-14");
  assert.equal(probeRows(req, data), 1);
});

test("a run where essentially nothing arrived cannot publish as a quiet night (audit 2026-07-24, A4)", () => {
  const cfg = { ...config, minSuccessfulSources: 2 };
  const allDead = { ...goodManifest(), sources: goodManifest().sources.map(r =>
    ({ ...r, result: "unreachable", detail: "upstream down", newAsOf: r.previousAsOf })) };
  const r = checkManifest(cfg, allDead, freshData(), "2026-07-14");
  assert.ok(r.errors.some(e => e.includes("below the 2 floor")), JSON.stringify(r.errors));

  // …and an ordinary partially-degraded night still passes
  const ok = checkManifest(cfg, goodManifest(), freshData(), "2026-07-14");
  assert.deepEqual(ok.errors, []);

  // absent config key = no floor (back-compat with an un-migrated contract)
  assert.deepEqual(checkManifest(config, allDead, freshData(), "2026-07-14").errors
    .filter(e => e.includes("floor —")), []);

  // The floor must not be satisfiable by INVENTED rows. A row keyed to no requirement is
  // never probed against a stored date, so padding was a free pass for the one actor this
  // gate constrains — the process that writes the manifest (audit 2026-07-25).
  const padded = { ...allDead, sources: [...allDead.sources,
    ...Array.from({ length: 5 }, (_, i) => ({ source: `padding-${i}`, result: "success", detail: null, previousAsOf: null, newAsOf: null })) ] };
  const p = checkManifest(cfg, padded, freshData(), "2026-07-14");
  assert.ok(p.errors.some(e => e.includes("below the 2 floor")),
    "invented success rows must not count toward the floor: " + JSON.stringify(p.errors));
});

test("a complete, honest manifest passes with no errors", () => {
  const r = checkManifest(config, goodManifest(), freshData(), "2026-07-14");
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.degraded, []);
});

test("a required source with no manifest row fails the gate", () => {
  const m = goodManifest();
  m.sources = m.sources.filter(s => s.source !== "feed");
  const r = checkManifest(config, m, freshData(), "2026-07-14");
  assert.ok(r.errors.some(e => e.includes('"feed"') && e.includes("no row")));
});

test("an unexplained skip fails; an explained skip only degrades", () => {
  const m = goodManifest();
  m.sources.find(s => s.source === "beta").result = "skipped";
  const bare = checkManifest(config, m, freshData(), "2026-07-14");
  assert.ok(bare.errors.some(e => e.includes("unexplained skipped")));

  m.sources.find(s => s.source === "beta").detail = "upstream page 404s since the site redesign";
  const explained = checkManifest(config, m, freshData(), "2026-07-14");
  assert.deepEqual(explained.errors, []);
  assert.ok(explained.degraded.some(d => d.startsWith("beta: skipped")));
});

test("claiming success while the stored data stayed old fails (anti-drift teeth)", () => {
  // Both alpha pages left at 07-10 but the manifest says success on a 07-14 run.
  const r = checkManifest(config, goodManifest(), freshData(["2026-07-10", "2026-07-10"]), "2026-07-14");
  assert.ok(r.errors.some(e => e.includes('"alpha" claims success but stored data is dated 2026-07-10')));
  // ...and ONE lagging page is enough: pages probe takes the oldest.
  const partial = checkManifest(config, goodManifest(), freshData(["2026-07-14", "2026-07-10"]), "2026-07-14");
  assert.ok(partial.errors.some(e => e.includes('"alpha" claims success')));
});

test("a row-count floor breach fails regardless of the claimed result", () => {
  const data = freshData();
  data.specs[0].ratings.mplus.alpha = null; // 2 → 1 rating, floor is 2
  const r = checkManifest(config, goodManifest(), data, "2026-07-14");
  assert.ok(r.errors.some(e => e.includes("data floor") && e.includes('"alpha"')));
});

test("stale run dates, duplicate rows, and missing summaries fail", () => {
  const m = goodManifest();
  m.run = "2026-07-10";
  m.summary = "";
  m.sources.push({ source: "alpha", result: "success" });
  const r = checkManifest(config, m, freshData(["2026-07-10", "2026-07-10"]), "2026-07-14");
  assert.ok(r.errors.some(e => e.includes("run date 2026-07-10 is not this run")));
  assert.ok(r.errors.some(e => e.includes("summary")));
  assert.ok(r.errors.some(e => e.includes('duplicate row for "alpha"')));
});

test("provenance fields: previousAsOf/newAsOf are required per row and may never regress; anomalyAck is rejected outright", () => {
  const bare = goodManifest();
  delete bare.sources[0].previousAsOf;
  delete bare.sources[1].newAsOf;
  const r = checkManifest(config, bare, freshData(), "2026-07-14");
  assert.ok(r.errors.some(e => e.includes('"alpha" must include previousAsOf')));
  assert.ok(r.errors.some(e => e.includes('"beta" must include newAsOf')));

  const regressed = goodManifest();
  regressed.sources[0].newAsOf = "2026-07-01"; // below previousAsOf 2026-07-10
  assert.ok(checkManifest(config, regressed, freshData(["2026-07-14", "2026-07-14"]), "2026-07-14")
    .errors.some(e => e.includes('"alpha" newAsOf 2026-07-01 regressed')));

  // The gate never accepts its own override from the agent-written file — only the
  // human anomaly_ack workflow input (wired in the CLI) can acknowledge an anomaly.
  const acked = { ...goodManifest(), anomalyAck: "totally a real retune, trust me" };
  assert.ok(checkManifest(config, acked, freshData(), "2026-07-14")
    .errors.some(e => e.includes('"anomalyAck" is not accepted')));
  const proposed = { ...goodManifest(), anomalyAckProposal: "Blizzard post #19" };
  assert.deepEqual(checkManifest(config, proposed, freshData(), "2026-07-14").errors, []);
});

test("startedAt must be a FRESH write: a copied old instant or a future one fails when the gate knows the real time", () => {
  const old = goodManifest(); // startedAt 2026-07-14T10:41:00Z
  const r = checkManifest(config, old, freshData(), "2026-07-14T23:30:00Z"); // ~12.8h later
  assert.ok(r.errors.some(e => e.includes("not a fresh write")));
  assert.deepEqual(checkManifest(config, old, freshData(), "2026-07-14T18:00:00Z").errors, []); // 7.3h — fine

  const future = { ...goodManifest(), startedAt: "2026-07-14T12:00:00Z" };
  assert.ok(checkManifest(config, future, freshData(), "2026-07-14T10:00:00Z")
    .errors.some(e => e.includes("is in the future")));
});

test("startedAt is required, must be a real instant, and must belong to the run", () => {
  const missing = goodManifest();
  delete missing.startedAt;
  assert.ok(checkManifest(config, missing, freshData(), "2026-07-14")
    .errors.some(e => e.includes("startedAt must be a full ISO 8601 instant")));

  const dateOnly = { ...goodManifest(), startedAt: "2026-07-14" };
  assert.ok(checkManifest(config, dateOnly, freshData(), "2026-07-14")
    .errors.some(e => e.includes("startedAt must be a full ISO 8601 instant")));

  const wrongDay = { ...goodManifest(), startedAt: "2026-07-10T09:00:00Z" };
  assert.ok(checkManifest(config, wrongDay, freshData(), "2026-07-14")
    .errors.some(e => e.includes("does not belong to run")));

  const future = { ...goodManifest(), run: "2026-07-20", startedAt: "2026-07-20T01:00:00Z" };
  assert.ok(checkManifest(config, future, freshData(), "2026-07-14")
    .errors.some(e => e.includes("run date 2026-07-20 is in the future")));
});

/* --- WCL fetch evidence (deterministic step vouches; the agent's word never does) --- */

const evConfig = {
  maxRunAgeHours: 36,
  anomaly: { maxTwoBandMoves: 1, maxTotalMoves: 3 },
  requirements: [
    { key: "wclx", label: "WCL X", maxAgeDays: 10, evidence: "wcl",
      date: { type: "metrics", source: "beta", namePattern: "^Beta" },
      rows: { type: "metrics", source: "beta", namePattern: "^Beta", min: 1 } }
  ]
};
const evManifest = rows => ({ run: "2026-07-14", startedAt: "2026-07-14T10:41:00Z", summary: "t",
  sources: rows.map(r => ({ previousAsOf: "2026-07-09", newAsOf: "2026-07-14", ...r })) });
const evidenceOf = extra => ({ attemptedAt: "2026-07-14T10:39:00Z", verdict: "partial", detail: "No verified aggregate endpoint", landed: {}, ...extra });

test("leaderboard collection coverage cannot be vouched for by one fresh cut or legacy asOf dates", () => {
  const req = { key: "leaderboards", date: { type: "leaderboardChecks", source: "warcraftlogs", namePattern: ".*" }, rows: { min: 2 } };
  const data = { specs: [{ metrics: [
    { source: "warcraftlogs", name: "legacy", asOf: "2026-09-05" },
    { source: "warcraftlogs", name: "cut1", asOf: "2026-08-20", sample: { kind: "leaderboard-entries", observedAt: "2026-09-05T18:00:00.000Z" } },
    { source: "warcraftlogs", name: "cut2", asOf: "2026-09-04", sample: { kind: "leaderboard-entries", observedAt: "2026-09-02T18:00:00.000Z" } },
  ] }] };
  assert.equal(probeDate(req, data), "2026-09-02");
  data.specs[0].metrics[2].sample.observedAt = "2026-09-05T18:00:00.000Z";
  assert.equal(probeDate(req, data), "2026-09-05");
  assert.equal(data.specs[0].metrics[1].asOf, "2026-08-20", "collection does not relabel the included log date");
});

test("the row floor follows the season's first-weeks minimum, then the normal one with no edit", () => {
  const raid = LIVE_LEADERBOARDS.brackets.find(c => c.bracket === "raid"), saved = LIVE_LEADERBOARDS.firstWeeks;
  const cfg = { requirements: [{ key: raid.key, label: "Boards", maxAgeDays: 2, evidence: "wcl",
    date: { type: "leaderboardChecks", source: "warcraftlogs", leaderboard: "raid" },
    rows: { type: "metrics", source: "warcraftlogs", leaderboard: "raid" } }] };
  const at = days => new Date(Date.parse(LIVE_LEADERBOARDS.liveSince) + days * 86_400_000).toISOString().slice(0, 10);
  const night = (day, result) => checkManifest(cfg, { run: day, startedAt: `${day}T10:41:00Z`, summary: "test", sources: [
    { source: raid.key, result, previousAsOf: null, newAsOf: null, ...(result === "success" ? {} : { detail: "no board has 10 entries yet" }) }] },
    { specs: [{ class: "X", spec: "One", metrics: [] }], sources: [] }, day);
  try {
    LIVE_LEADERBOARDS.firstWeeks = null;
    assert.ok(night(at(3), "partial").errors.some(e => e.includes(`below the ${raid.minRows} floor`) && e.includes("src/wcl-live.mjs")),
      "without the allowance an empty first night cannot publish");
    LIVE_LEADERBOARDS.firstWeeks = { until: at(21), reason: "test", minRows: { raid: 0, mplus: 0 } };
    const early = night(at(21), "partial");
    assert.deepEqual(early.errors, []);
    assert.ok(early.notes.some(n => n.includes("0 rows") && n.includes(at(21)) && n.includes(String(raid.minRows))), "the allowance is said out loud every night");
    assert.ok(night(at(3), "success").errors.some(e => /claims success but stored data is dated never/.test(e)), "no rows is still no success");
    assert.ok(night(at(22), "partial").errors.some(e => e.includes(`below the ${raid.minRows} floor`)), "it ends by itself");
  } finally { LIVE_LEADERBOARDS.firstWeeks = saved; }
});

test("evidence-gated success needs the deterministic fetch to have landed rows", () => {
  const m = evManifest([{ source: "wclx", result: "success" }]);
  const blocked = checkManifest(evConfig, m, freshData(), "2026-07-14", evidenceOf({}));
  assert.ok(blocked.errors.some(e => e.includes('"wclx" claims success') && e.includes("landed no data")));

  const landed = checkManifest(evConfig, m, freshData(), "2026-07-14",
    evidenceOf({ verdict: "success", landed: { wclx: { rows: 12 } } }));
  assert.deepEqual(landed.errors, []);
  assert.ok(!landed.notes.some(n => /rDPS.*works again/.test(n)));
});

test("an honest unreachable row is consistent with unavailable aggregate evidence; local runs without evidence keep the date teeth only", () => {
  const honest = evManifest([{ source: "wclx", result: "unreachable", detail: "No verified aggregate endpoint" }]);
  const r = checkManifest(evConfig, honest, freshData(), "2026-07-14", evidenceOf({}));
  assert.deepEqual(r.errors, []);
  assert.ok(r.degraded.some(d => d.startsWith("wclx: unreachable")));

  // No evidence file (local run): success is still policed by the stored-date teeth.
  const local = checkManifest(evConfig, evManifest([{ source: "wclx", result: "success" }]), freshData(), "2026-07-14", null);
  assert.deepEqual(local.errors, []);
});

test("stale or credential-degraded evidence is surfaced, and stale evidence cannot vouch", () => {
  const m = evManifest([{ source: "wclx", result: "unreachable", detail: "per evidence" }]);
  const stale = checkManifest(evConfig, m, freshData(), "2026-07-14", evidenceOf({ attemptedAt: "2026-07-10T00:00:00Z" }));
  assert.ok(stale.errors.some(e => e.includes("wcl evidence") && e.includes("not from this run")));

  const noCreds = checkManifest(evConfig, m, freshData(), "2026-07-14", evidenceOf({ verdict: "no-credentials", detail: "env unset" }));
  assert.ok(noCreds.degraded.some(d => d.includes("no-credentials")));
});

/* --- row-drop guard ---------------------------------------------------------------- */

test("row-drop guard: a >25% shrink vs the last committed state fails even above the absolute floor", () => {
  const cfg = { maxRowDropPct: 0.25, requirements: [
    { key: "alpha", label: "Alpha tiers", rows: { type: "ratings", sourceId: "alpha", min: 2 } }
  ] };
  const world = n => ({
    specs: Array.from({ length: 4 }, (_, i) => ({
      class: "X", spec: `S${i}`,
      ratings: { raid: { alpha: i * 2 < n ? "A" : null }, mplus: { alpha: i * 2 + 1 < n ? "B" : null } }
    }))
  });
  const prev = world(8); // 8 rated cells committed at HEAD
  assert.equal(probeRows(cfg.requirements[0], prev), 8);
  const dropped = checkRowDrop(cfg, world(5), prev); // -37.5%, still above the min floor of 2
  assert.ok(dropped.errors.some(e => e.includes('"alpha" fell 8 → 5 rows')));
  assert.deepEqual(checkRowDrop(cfg, world(7), prev).errors, []); // -12.5% is ordinary drift
  assert.deepEqual(checkRowDrop(cfg, world(5), null).errors, []); // no baseline → skip
  // A HEAD state already below the floor is no baseline (new requirement bootstrap).
  assert.deepEqual(checkRowDrop(cfg, world(0), world(1)).errors, []);
});

/* --- heartbeat --------------------------------------------------------------------- */

test("freshness heartbeat flags an old manifest run and per-source staleness (date-grain legacy fallback)", () => {
  const legacy = goodManifest();
  delete legacy.startedAt; // pre-startedAt manifests fall back to date-grain run math
  const r = checkFreshness(config, legacy, freshData(["2026-07-14", "2026-07-12"]), "2026-07-20");
  assert.ok(r.violations.some(v => v.includes("144h old")));
  assert.ok(r.violations.some(v => v.includes("alpha") && v.includes("8 days stale")));
  assert.ok(r.violations.some(v => v.includes("beta") && v.includes("6 days stale")));
  assert.ok(r.report.length >= 3);
  assert.equal(r.fingerprint, "alpha,beta,run-age");

  const fresh = checkFreshness(config, goodManifest(), freshData(), "2026-07-14");
  assert.deepEqual(fresh.violations, []);
  assert.equal(fresh.fingerprint, "");
});

test("freshness heartbeat uses startedAt at full-timestamp precision — 36h means 36h, not whole days", () => {
  const m = { ...goodManifest(), startedAt: "2026-07-14T02:00:00Z" };
  const stale = checkFreshness(config, m, freshData(), "2026-07-15T20:00:00Z"); // 42h after startedAt
  assert.ok(stale.violations.some(v => v.includes("42h old")), JSON.stringify(stale.violations));
  assert.ok(stale.fingerprint.includes("run-age"));

  const ok = checkFreshness(config, m, freshData(), "2026-07-15T10:00:00Z"); // 32h
  assert.deepEqual(ok.violations, []);
});

test("desktop and nightly ages are independent, even with a newer timeline snapshot", () => {
  const data = { ...freshData(), historySnapshots: [{ date: "2026-07-15" }] };
  const now = "2026-07-15T23:00:00Z";
  const check = (startedAt, desktopAt) => checkFreshness(config,
    startedAt ? { ...goodManifest(), startedAt } : null, data, now, { desktopAt });
  const old = "2026-07-13T02:00:00Z", current = "2026-07-15T08:00:00-07:00";
  assert.equal(check(old, current).fingerprint, "run-age");
  assert.equal(check(null, current).fingerprint, "run-age");
  assert.equal(check(current, old).fingerprint, "desktop-age");
  assert.equal(check(current, null).fingerprint, "desktop-age");
  assert.equal(check(old, old).fingerprint, "desktop-age,run-age");
  assert.equal(check(null, null).fingerprint, "desktop-age,run-age");
  const healthy = check(current, current);
  assert.deepEqual(healthy.violations, []);
  assert.ok(healthy.report.some(l => l.includes("desktop sources commit") && l.includes("8h ago")));
});

test("a same-dated history snapshot cannot mask a missed nightly (audit 2026-07-24, A1)", () => {
  // The real shape: the nightly starts ~12:47Z and snapshots the same day; the heartbeat
  // runs at 17:23Z. If the next night never fires, the last signal is ~28.6h old at the
  // following heartbeat — but a date-only snapshot dated the SAME day scores exactly 24h
  // and, pushed unconditionally, capped the measured age at 24h forever.
  const m = { ...goodManifest(), run: "2026-07-14", startedAt: "2026-07-14T12:47:00Z" };
  const data = { ...freshData(), historySnapshots: [{ date: "2026-07-14" }] };

  const missed = checkFreshness({ ...config, maxRunAgeHours: 28 }, m, data, "2026-07-15T17:23:00Z");
  assert.ok(missed.violations.some(v => v.includes("run-age") || v.includes("h old")),
    `a missed night must alert, got ${JSON.stringify(missed.violations)}`);
  assert.ok(missed.report.some(l => l.includes("manifest startedAt")),
    "the precise signal must be the one reported, not the midnight-grain snapshot");

  // the same night, landed: ~4.6h old, no alert — the threshold must not cry wolf
  const healthy = checkFreshness({ ...config, maxRunAgeHours: 28 }, m, data, "2026-07-14T17:23:00Z");
  assert.deepEqual(healthy.violations, []);
});

/* --- anomaly gate ------------------------------------------------------------------ */

const BANDS = [{ tier: "S", min: 88 }, { tier: "A", min: 58 }, { tier: "B", min: 40 }, { tier: "C", min: 0 }];
const state = tiers => Object.fromEntries(Object.entries(tiers).map(([k, [raid, mplus]]) => [k, { consensus: { raid, mplus } }]));

test("anomaly gate: mass multi-band movement fails without a TRUSTED ack, passes with one", () => {
  const before = state({ "X|One": ["S", "S"], "X|Two": ["S", "A"], "X|Three": ["A", "A"] });
  const after = state({ "X|One": ["B", "C"], "X|Two": ["C", "A"], "X|Three": ["A", "A"] }); // 3 moves of ≥2 bands
  const bare = checkAnomaly(after, before, BANDS, config.anomaly, null);
  assert.equal(bare.twoBand, 3);
  assert.ok(bare.errors.some(e => e.includes("anomaly") && e.includes("anomaly_ack workflow input")));

  // The ack parameter is fed ONLY from the human-supplied workflow input / --ack /
  // ANOMALY_ACK env (see the CLI) — the agent-written manifest can merely propose.
  const acked = checkAnomaly(after, before, BANDS, config.anomaly, "Blizzard 2026-07-20 mass retune, forum post #19");
  assert.deepEqual(acked.errors, []);
  assert.ok(acked.notes.some(n => n.includes("acknowledged by trusted input")));
});

test("anomaly gate: ordinary single-band drift passes untouched", () => {
  const before = state({ "X|One": ["S", "A"], "X|Two": ["A", "A"] });
  const after = state({ "X|One": ["A", "A"], "X|Two": ["A", "B"] });
  const r = checkAnomaly(after, before, BANDS, config.anomaly, null);
  assert.deepEqual(r.errors, []);
  assert.equal(r.twoBand, 0);
  assert.equal(r.total, 2);
});

test("anomaly gate: a consensus BLACKOUT is movement, not silence (2026-08-08)", () => {
  // The Season-2 flip shape: liveSeason moves to "s2" while every live list still verifies
  // as "s1", so consensusFor returns null for every cell. Before this guard, letter↔null
  // pairs were skipped, so total loss of coverage counted as ZERO moves and passed green —
  // the one event the gate most needs to see was the one it structurally could not.
  const before = state({ "X|One": ["S", "A"], "X|Two": ["A", "B"] });
  const after = state({ "X|One": [null, null], "X|Two": [null, null] });
  const bare = checkAnomaly(after, before, BANDS, config.anomaly, null);
  assert.equal(bare.total, 0, "no letter→letter move happened, and the gate should not invent one");
  assert.equal(bare.vanished, 4, "every cell lost its letter entirely");
  assert.ok(bare.errors.some(e => e.includes("COVERAGE LOSS")), "a blackout must fail red");

  // The deliberate case is acknowledged out loud, through the same human-only token.
  const acked = checkAnomaly(after, before, BANDS, config.anomaly, "S2 transition: liveSeason flipped 2026-08-18");
  assert.deepEqual(acked.errors, []);
  assert.ok(acked.notes.some(n => n.includes("acknowledged by trusted input")));

  // A cell ARRIVING (null → letter) is coverage recovering and must not be penalised.
  const recovering = checkAnomaly(before, after, BANDS, config.anomaly, null);
  assert.equal(recovering.vanished, 0);
  assert.deepEqual(recovering.errors, []);
});

test("checkValueMove catches units/column-parse shapes, not normal churn (audit 2026-07-24, A3)", () => {
  const cfg = { ...config, maxValueMovePct: 0.60, maxFamilyMedianMovePct: 0.35, minValueMagnitude: 100 };
  const mk = vals => ({ specs: vals.map((v, i) => ({
    class: "C", spec: `S${i}`, role: "DPS",
    metrics: [{ source: "wcl", bracket: "raid", name: "Median rDPS", value: v, asOf: "2026-07-14" }],
  })) });
  const base = mk([100, 110, 120, 130, 140, 150]);

  // no baseline, or no configured limit: the guard is inert
  assert.deepEqual(checkValueMove(cfg, base, null).errors, []);
  assert.deepEqual(checkValueMove(config, mk([1, 1, 1, 1, 1, 1]), base).errors, []);

  // realistic night-to-night churn on small PTR samples must not trip
  assert.deepEqual(checkValueMove(cfg, mk([115, 96, 138, 118, 122, 168]), base).errors, []);

  // a units error moves the whole family together — the shape this exists for
  const unitsError = checkValueMove(cfg, mk(base.specs.map(s => s.metrics[0].value / 1000)), base);
  assert.ok(unitsError.errors.length >= 6, "every row of a rescaled family must be flagged");
  assert.ok(unitsError.errors.some(e => /family median move/.test(e)),
    "…and the family median move must be called out as its own finding");

  // one row moving alone is still caught above the row limit
  const oneRow = checkValueMove(cfg, mk([100, 110, 120, 130, 140, 400]), base);
  assert.equal(oneRow.errors.filter(e => /^value move/.test(e)).length, 1);
  assert.match(oneRow.errors[0], /C\|S5\|wcl\|raid\|Median rDPS/);

  // new and removed rows are the row floors' business, not this guard's
  assert.deepEqual(checkValueMove(cfg, mk([100, 110, 120, 130, 140, 150, 999]), base).errors, []);

  // NEAR-ZERO SERIES ARE EXEMPT. Replaying this guard over the real nightly history showed
  // percentage metrics reddening healthy nights on their own: "Top-2000 keys
  // representation" legitimately swings 0.1 -> 0.9, an 800% "move" that is numerically
  // nothing. Relative movement is only meaningful above some magnitude, and units errors
  // — the shape this exists for — happen on large-magnitude series.
  const pct = vals => ({ specs: vals.map((v, i) => ({
    class: "C", spec: `P${i}`, role: "DPS",
    metrics: [{ source: "mythicstats", bracket: "mplus", name: "Top-2000 keys representation", value: v, asOf: "2026-07-14" }],
  })) });
  const pctBase = pct([0.1, 0.4, 0.9, 1.1, 2.0, 4.4]);
  assert.deepEqual(checkValueMove(cfg, pct([0.9, 0.1, 0.3, 0.2, 1.5, 3.0]), pctBase).errors, [],
    "a percentage series must not trip a relative-movement guard");

  // A REVIEWED rescale (e.g. the 2026-07-23 Archon recipe fix, which legitimately moved
  // two whole families the next night) must be approvable, not unpublishable.
  const rescaled = mk(base.specs.map(s => s.metrics[0].value * 30));
  assert.ok(checkValueMove(cfg, rescaled, base).errors.length > 0, "a family rescale is flagged");
  const acked = checkValueMove(cfg, rescaled, base, "Archon recipe fix, audit M1");
  assert.deepEqual(acked.errors, [], "…and clears with the human ack");
  assert.match(acked.notes[0], /approved by human ack — Archon recipe fix/);
  assert.ok(acked.acked.length > 0, "the acked findings are still reported for the record");
});

test("checkValueMove notes a row committed from a WCL board under one full page instead of failing on it", () => {
  const cfg = { ...config, maxValueMovePct: 0.60, maxFamilyMedianMovePct: 0.35, minValueMagnitude: 100 };
  const name = "Leaderboard median DPS (S2 Mythic: Ula'tek, top 100)";
  const row = (value, hasMorePages, sample = { kind: "leaderboard-entries", hasMorePages }) =>
    ({ source: "warcraftlogs", bracket: "raid", name, value, asOf: "2026-11-03", ...(sample ? { sample } : {}) });
  // Six full boards and one thin one, as committed on 2026-11-03 (Fury Warrior, n=14).
  const mk = (thinRow, others = [400000, 410000, 420000, 430000, 440000, 450000]) => ({ specs: [
    ...others.map((v, i) => ({ class: "C", spec: `S${i}`, role: "DPS", metrics: [row(v, true)] })),
    { class: "Warrior", spec: "Fury", role: "DPS", metrics: [thinRow] },
  ] });
  const base = mk(row(12941, false));

  // The real case: the thin board fills and its median steps 1075%. A note, not an error.
  const filling = checkValueMove(cfg, mk(row(152026, false)), base);
  assert.deepEqual(filling.errors, []);
  assert.equal(filling.notes.length, 1);
  assert.match(filling.notes[0], /^thin leaderboard: "Warrior\|Fury\|warcraftlogs\|raid\|Leaderboard median DPS .*12941 → 152026 \(1075%\)/);
  // The board reaching a full page that night is the same growth.
  assert.deepEqual(checkValueMove(cfg, mk(row(300000, true)), base).errors, []);

  // A FULL committed board still answers to the row limit, whatever the new board says.
  const full = mk(row(300000, true));
  for (const now of [row(12941, false), row(12941, true)]) {
    const moved = checkValueMove(cfg, mk(now), full);
    assert.equal(moved.errors.length, 1);
    assert.match(moved.errors[0], /^value move: "Warrior\|Fury/);
  }
  // The exemption reads the collector's own sample: a row that has lost it, or never had
  // one, is not a leaderboard row and gets no pass.
  assert.equal(checkValueMove(cfg, mk(row(152026, false, null)), base).errors.length, 1);
  assert.equal(checkValueMove(cfg, mk(row(152026, false)), mk(row(12941, false, null))).errors.length, 1);
  assert.equal(checkValueMove(cfg, mk(row(152026, false)), mk(row(12941, false, { kind: "leaderboard-entries" }))).errors.length, 1,
    "an absent hasMorePages is not a thin board");

  // A collector units error still reds: full boards trip the row limit and the family
  // median moves, thin row or not.
  const units = checkValueMove(cfg, mk(row(12.9, false), [400, 410, 420, 430, 440, 450]), base);
  assert.equal(units.errors.filter(e => /^value move/.test(e)).length, 6);
  assert.ok(units.errors.some(e => /^family median move/.test(e)));

  // Ordinary churn on a thin board says nothing at all, and an ack keeps the notes.
  assert.deepEqual(checkValueMove(cfg, mk(row(15000, false)), base), { errors: [] });
  const acked = checkValueMove(cfg, mk(row(152026, false), [400, 410, 420, 430, 440, 450]), base, "reviewed");
  assert.deepEqual(acked.errors, []);
  assert.ok(acked.notes.some(n => /^thin leaderboard/.test(n)) && acked.notes.some(n => /approved by human ack/.test(n)));
});

test("the value-move ack is a separate human token from the anomaly ack, and its waivers are printed", async () => {
  /* Both gates are human-only, but they are unrelated judgements. Feeding one token to
     both meant a human re-running to approve a citable mass TIER retune also, silently,
     approved every VALUE finding in that run — including ones they never saw, because
     `acked` was computed and then discarded (audit 2026-07-25). This pins the wiring: the
     function-level behaviour is covered above, but the defect lived entirely in the CLI. */
  const src = await readFile(new URL("../src/check-refresh.mjs", import.meta.url), "utf8");

  assert.match(src, /VALUE_MOVE_ACK/, "the value gate needs its own env input");
  assert.match(src, /checkValueMove\(config, data, prevData, valueAck\)/,
    "checkValueMove must receive the value ack, never the anomaly ack");
  assert.match(src, /checkAnomaly\(.*config\.anomaly, trustedAck\)/, "the anomaly gate keeps its own token");
  // No silent fallback: `valueAck = … ?? ANOMALY_ACK` would restore the exact defect.
  const valueLine = src.split("\n").find(l => l.includes("const valueAck"));
  assert.ok(valueLine && !valueLine.includes("ANOMALY_ACK") && !valueLine.includes("trustedAck"),
    "the value ack must not fall back to the anomaly ack: " + valueLine);
  assert.match(src, /waived by value ack/, "a human must see WHAT their ack waived, not just how many");

  const wf = await readFile(new URL("../.github/workflows/nightly.yml", import.meta.url), "utf8");
  assert.match(wf, /value_move_ack:/, "the separate input must be dispatchable");
  assert.match(wf, /VALUE_MOVE_ACK: \$\{\{ inputs\.value_move_ack \}\}/,
    "…and wired to the gate step, or the input is decorative");
});

/* --- per-source churn gate (audit 2026-10-04, F2) ---------------------------------- */

/* Two tier-list sources on their real scales, Method's four places and Icy Veins' seven,
   so one pair of letters can be one step on one scale and two on the other; a metrics
   source the gate must ignore; and 40 specs, the size of the real roster. */
const CHURN_LIMITS = { sourceChurn: { maxChangedLetters: 25, maxTwoStepChanges: 10 } };
const METHOD_TIERS = ["S", "A", "B", "C"];
const IV_TIERS = ["S+", "S", "A+", "A", "B+", "B", "C"];
// seasons: { raid, mplus } per page; an explicit null leaves seasonVerified off the page.
const churnPages = (id, seasons = {}) => ["raid", "mplus"].map(bracket => {
  const season = bracket in seasons ? seasons[bracket] : "s2";
  return { bracket, role: "All", url: `https://example.test/${id}/${bracket}`, ...(season == null ? {} : { seasonVerified: season }) };
});
const churnWorld = (seasons = {}) => ({
  sources: [
    { id: "method", kind: "tier-list", scale: "method", pages: churnPages("method", seasons.method) },
    { id: "icyveins", kind: "tier-list", scale: "icyveins", pages: churnPages("icyveins", seasons.icyveins) },
    { id: "murlok", kind: "metrics", pages: [] }
  ],
  scales: { scales: { method: { tiers: METHOD_TIERS }, icyveins: { tiers: IV_TIERS } } },
  specs: Array.from({ length: 40 }, (_, i) => ({ class: "K", spec: `S${i}`, ratings: {
    raid: { method: METHOD_TIERS[i % 4], icyveins: IV_TIERS[i % 7] },
    mplus: { method: METHOD_TIERS[(i + 1) % 4], icyveins: IV_TIERS[(i + 3) % 7] }
  } }))
});
// Rewrite one source+bracket's letter on the first n specs (every spec by default).
const relist = (world, id, bracket, fn, n = world.specs.length) => {
  const w = structuredClone(world);
  w.specs.slice(0, n).forEach((s, i) => { s.ratings[bracket][id] = fn(s.ratings[bracket][id], i); });
  return w;
};
const churnOf = (now, before, ack = null, order) =>
  checkSourceChurn(CHURN_LIMITS, now, { specs: before.specs }, before.sources, ack, order);
const oneUp = tiers => t => tiers[Math.max(0, tiers.indexOf(t) - 1)];

test("source churn: one outlet rewriting its whole list fails red, which the consensus gate cannot see (F2)", () => {
  const before = churnWorld();
  const r = churnOf(relist(before, "method", "raid", () => "S"), before);
  // Method raid holds S/A/B/C ten times each: 30 letters change, the 20 from B and C by two or more places.
  assert.deepEqual(r.pairs, [{ pair: "method:raid", changed: 30, twoStep: 20, advance: null }]);
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /method:raid changed 30 of its letters .*20 of them by two or more steps/);
  assert.match(r.errors[0], /source_churn_ack input naming method:raid/);
  /* Both agent prompts let a run finish when check-refresh fails ONLY on its "mass-movement
     anomaly" check, with the evidence in anomalyAckProposal for the human. A real upstream
     rebuild needs exactly that path, so this wording is load-bearing. */
  assert.match(r.errors[0], /^mass-movement anomaly/);
});

test("source churn: the 2026-07-09 shape, a uniform one-tier shift, fails on the changed count alone", () => {
  // Method M+ on A/B/C only, so every letter can move up one place; 35 of 40 do, as on July 9.
  const before = relist(churnWorld(), "method", "mplus", (_, i) => ["A", "B", "C"][i % 3]);
  const r = churnOf(relist(before, "method", "mplus", oneUp(METHOD_TIERS), 35), before);
  assert.deepEqual(r.pairs, [{ pair: "method:mplus", changed: 35, twoStep: 0, advance: null }]);
  assert.equal(r.errors.length, 1, "no letter moved two places, and the count alone must still fire");
});

test("source churn: recuts within the limits pass; both limits are strict and steps count on the source's own scale", () => {
  const before = relist(churnWorld(), "method", "mplus", (_, i) => ["A", "B", "C"][i % 3]);
  // 25 one-step changes sit exactly on the limit and pass; the 26th fires.
  assert.deepEqual(churnOf(relist(before, "method", "mplus", oneUp(METHOD_TIERS), 25), before).errors, []);
  assert.equal(churnOf(relist(before, "method", "mplus", oneUp(METHOD_TIERS), 26), before).errors.length, 1);

  // Two-step changes: 10 pass, and an 11th fires although only 11 letters changed.
  const twoAway = t => IV_TIERS[IV_TIERS.indexOf(t) + 2] ?? IV_TIERS[IV_TIERS.indexOf(t) - 2];
  const ten = churnOf(relist(before, "icyveins", "raid", twoAway, 10), before);
  assert.deepEqual(ten.pairs, [{ pair: "icyveins:raid", changed: 10, twoStep: 10, advance: null }]);
  assert.deepEqual(ten.errors, []);
  const eleven = churnOf(relist(before, "icyveins", "raid", twoAway, 11), before);
  assert.equal(eleven.errors.length, 1);
  assert.match(eleven.errors[0], /icyveins:raid changed 11 of its letters .*11 of them/);

  // S → A is one place on Method's scale and two on Icy Veins' (S, A+, A).
  const sToA = t => (t === "S" ? "A" : t);
  const steps = churnOf(relist(relist(before, "method", "raid", sToA), "icyveins", "raid", sToA), before);
  assert.deepEqual(steps.pairs.map(p => [p.pair, p.changed, p.twoStep]), [["method:raid", 10, 0], ["icyveins:raid", 6, 6]]);

  // A letter the scale does not hold has no measurable distance, so it counts as two-step.
  const offScale = churnOf(relist(before, "method", "raid", () => "Z", 11), before);
  assert.equal(offScale.pairs[0].twoStep, 11);
  assert.equal(offScale.errors.length, 1);
});

test("source churn: a letter arriving or leaving, or a spec added or removed, is coverage and not churn", () => {
  const world = churnWorld();
  const before = relist(world, "method", "mplus", () => null, 30); // 30 M+ letters absent at HEAD arrive tonight…
  const now = relist(world, "method", "raid", () => null, 30);     // …while 30 raid letters leave
  now.specs.splice(39, 1);                                          // a spec leaves the roster
  now.specs.push({ class: "K", spec: "New", ratings: { raid: { method: "S" }, mplus: { method: "C" } } });
  const r = churnOf(now, before);
  assert.deepEqual(r.pairs, []);
  assert.deepEqual(r.errors, []);
});

test("source churn: a season advance exempts that source+bracket on the night it lands, ranked by seasonOrder", () => {
  // Method's raid page advances s1 → s2 tonight, and both of its lists are rewritten to all S.
  const before = churnWorld({ method: { raid: "s1", mplus: "s2" } });
  const now = relist(relist(churnWorld(), "method", "raid", () => "S"), "method", "mplus", () => "S");
  const r = churnOf(now, before);
  assert.deepEqual(r.pairs.map(p => [p.pair, p.advance]), [["method:raid", { from: "s1", to: "s2" }], ["method:mplus", null]]);
  assert.equal(r.errors.length, 1, "only the bracket whose season advanced is exempt");
  assert.match(r.errors[0], /method:mplus/);
  assert.ok(r.notes.some(n => /method:raid .*exempt: its seasonVerified advanced s1 → s2/.test(n)));
  const named = churnOf(now, before, "method:raid method:mplus — Method's new-season lists, <link>");
  assert.deepEqual(named.errors, []);
  assert.ok(named.notes.some(n => n.includes("method:raid, which its season advance already exempted")));

  // Errors left by an all-S raid rewrite when Method's raid page goes from `from` to `to`.
  const breachOf = (from, to, order) => churnOf(
    relist(churnWorld({ method: { raid: to } }), "method", "raid", () => "S"),
    churnWorld({ method: { raid: from } }), null, order).errors.length;
  assert.equal(breachOf("s1", "s2"), 0);
  assert.equal(breachOf("s2", "s1"), 1, "a backward move is no advance");
  assert.equal(breachOf(null, "s2"), 1, "a label appearing from nothing is no evidence of an advance");
  // "s99" is a fixture id no real order declares ("s3" was the example here until
  // 2026-12-01, when PHASES.seasonOrder gained it for the 12.2 cycle).
  assert.equal(breachOf("s1", "s99"), 1, "a season PHASES.seasonOrder does not know has no rank");
  assert.equal(breachOf("s2", "s99", ["s1", "s2", "s99"]), 0, "…until the order declares it");
  // Ranked by the declared order, never by string: "s10" sorts below "s9" as text.
  const tenSeasons = Array.from({ length: 10 }, (_, i) => `s${i + 1}`);
  assert.equal(breachOf("s9", "s10", tenSeasons), 0);
  assert.equal(breachOf("s10", "s9", tenSeasons), 1);

  // An ancillary page feeds no letters, so its season cannot explain a letter rewrite.
  const withAncillary = season => {
    const w = churnWorld();
    w.sources[0].pages.push({ bracket: "raid", role: "All", label: "per-boss", url: "https://example.test/method/bosses", ancillary: true, seasonVerified: season });
    return w;
  };
  assert.equal(churnOf(relist(withAncillary("s2"), "method", "raid", () => "S"), withAncillary("s1")).errors.length, 1);
  // …nor can a letter page that turned ancillary the same night its label advanced.
  const turned = churnWorld({ method: { raid: "s2" } });
  turned.sources[0].pages[0].ancillary = true;
  assert.equal(churnOf(relist(turned, "method", "raid", () => "S"), churnWorld({ method: { raid: "s1" } })).errors.length, 1);

  // Pages are matched to their HEAD selves by full identity (url alone repeats in the registry).
  const prev = { pages: [{ bracket: "raid", role: "DPS", url: "https://example.test/a", seasonVerified: "s1" }] };
  const advanced = { pages: [{ ...prev.pages[0], seasonVerified: "s2" }] };
  assert.deepEqual(seasonAdvanceFor(prev, advanced, "raid"), { from: "s1", to: "s2" });
  assert.equal(seasonAdvanceFor(prev, advanced, "mplus"), null, "the other bracket did not advance");
  const added = { pages: [...prev.pages, { bracket: "raid", role: "Healer", url: "https://example.test/a", seasonVerified: "s2" }] };
  assert.equal(seasonAdvanceFor(prev, added, "raid"), null, "a page new tonight has no HEAD self to advance from");
  assert.equal(seasonAdvanceFor(null, advanced, "raid"), null, "no HEAD registry, no evidence");
});

test("source churn ack: a human names exactly the source:bracket pairs it waives", () => {
  const before = churnWorld();
  const now = relist(relist(before, "method", "raid", () => "S"), "method", "mplus", () => "S"); // both brackets breach
  assert.equal(churnOf(now, before).errors.length, 2);

  const one = churnOf(now, before, "method:raid — Method rebuilt its raid list, https://example.test/method/raid");
  assert.equal(one.errors.length, 1, "the pair it does not name still fails");
  assert.match(one.errors[0], /method:mplus/);
  assert.equal(one.acked.length, 1);
  assert.match(one.acked[0], /^method:raid changed 30/);
  assert.ok(one.notes.some(n => /1 finding\(s\) approved by human ack — method:raid — Method rebuilt/.test(n)),
    "what was waived, and why, must be printed");

  assert.deepEqual(churnOf(now, before, "METHOD:Raid, method:MPLUS: new-season lists, <link>").errors, [], "pairs are case-insensitive");

  const vague = churnOf(now, before, "Method rebuilt everything, trust me");
  assert.equal(vague.errors.length, 2, "an ack that names no pair waives nothing");
  assert.ok(vague.notes.some(n => n.includes("names no source:bracket pair")));

  // Near-misses are not pairs: a plural, a pair inside a URL. A pair that did not breach waives nothing.
  const nearMiss = "method:raids https://example.test/method:raid wowhead:mplus";
  assert.deepEqual([...parseChurnAck(nearMiss).pairs], ["wowhead:mplus"]);
  const near = churnOf(now, before, nearMiss);
  assert.equal(near.errors.length, 2);
  assert.ok(near.notes.some(n => n.includes("wowhead:mplus, which did not breach")));
  assert.equal(parseChurnAck("   "), null);
  assert.equal(parseChurnAck(null), null);
});

test("source churn: missing limits fail closed; no HEAD baseline skips, as the other HEAD guards do", async () => {
  const before = churnWorld();
  const now = relist(before, "method", "raid", () => "S");
  const unconfigured = checkSourceChurn({}, now, { specs: before.specs }, before.sources);
  assert.equal(unconfigured.errors.length, 1);
  assert.match(unconfigured.errors[0], /no usable sourceChurn limits/);
  assert.deepEqual(checkSourceChurn(CHURN_LIMITS, now, null, null), { errors: [], notes: [], acked: [], pairs: [] });

  // The real contract carries both limits, where Gate 0 keeps them out of the agent's reach.
  const required = JSON.parse(await readFile(new URL("../data/required-sources.json", import.meta.url), "utf8"));
  for (const k of ["maxChangedLetters", "maxTwoStepChanges"]) {
    assert.ok(Number.isInteger(required.sourceChurn?.[k]) && required.sourceChurn[k] > 0, `sourceChurn.${k}`);
  }
});

test("the source-churn ack is a third human-only token, wired through all three gate steps", async () => {
  const src = await readFile(new URL("../src/check-refresh.mjs", import.meta.url), "utf8");
  assert.match(src, /checkSourceChurn\(config, data, prevData, prevSources, churnAck\)/);
  const churnLine = src.split("\n").find(l => l.includes("const churnAck"));
  assert.ok(churnLine && churnLine.includes("SOURCE_CHURN_ACK"), "the churn gate reads its own env input: " + churnLine);
  // No fallback to another token, and never the agent-written manifest.
  for (const other of ["ANOMALY_ACK", "VALUE_MOVE_ACK", "trustedAck", "valueAck", "manifest"]) {
    assert.ok(!churnLine.includes(other), `the churn ack must not read ${other}: ${churnLine}`);
  }
  assert.match(src, /failures\.push\([^)]*\.\.\.churn\.errors\)/, "a churn breach must fail the run");
  assert.match(src, /waived by source-churn ack/, "a human must see WHAT their ack waived");
  // The agents' evidence for a churn breach travels in anomalyAckProposal, so the CLI must
  // print it on a churn-only failure too, not only on a consensus anomaly.
  assert.match(src, /\(a\.errors\.length \|\| churn\.errors\.length\) && typeof proposal === "string"/);

  /* Forwarded to the same three steps as the other two acks (audit 2026-09-04, F8): an ack
     only at publish would leave the primary check failing on the approved change, start a
     recovery agent, and redden the refresh job before publish could run. */
  const wf = await readFile(new URL("../.github/workflows/nightly.yml", import.meta.url), "utf8");
  const inputs = wf.slice(wf.indexOf("workflow_dispatch:"), wf.indexOf("\nconcurrency:"));
  assert.match(inputs, /\n      source_churn_ack:\r?\n/, "the separate input must be dispatchable");
  const envLine = "SOURCE_CHURN_ACK: ${{ inputs.source_churn_ack }}";
  for (const name of ["Check primary agent completion", "Final deterministic completion gate", '"Gate 3: refresh contract']) {
    const start = wf.indexOf(`- name: ${name}`);
    assert.ok(start >= 0, name);
    const next = wf.indexOf("\n      - name:", start + 1);
    assert.ok(wf.slice(start, next < 0 ? undefined : next).includes(envLine), `${name} must receive the churn ack`);
  }
  assert.equal(wf.split(envLine).length - 1, 3, "…and no other step, least of all an agent step, may see it");
});

test("both agent prompts hand a churn breach to the human: the gate's label, anomalyAckProposal, source_churn_ack", async () => {
  /* The agents never hold source_churn_ack (the test above), so a real outlet rebuild fails
     the night until a human re-runs with it. Unless both prompts recognise the gate's own
     error label and send the evidence to the field the CLI prints, that night fails with no
     word on which pairs moved or why. */
  const before = churnWorld();
  const [error] = churnOf(relist(before, "method", "raid", () => "S"), before).errors;
  const label = error.slice(0, error.indexOf(":"));
  const wf = (await readFile(new URL("../.github/workflows/nightly.yml", import.meta.url), "utf8")).replace(/\s+/g, " ");
  for (const name of ["Primary full refresh", "Recovery pass for incomplete refresh"]) {
    const start = wf.indexOf(`- name: ${name}`);
    assert.ok(start >= 0, name);
    const prompt = wf.slice(wf.indexOf("prompt: |", start), wf.indexOf(" - name:", start + 1));
    for (const must of [label, "anomalyAckProposal", "source_churn_ack", "source:bracket"]) {
      assert.ok(prompt.includes(must), `${name}: the prompt must mention ${must}`);
    }
  }
});

/* --- season-label ratchet (audit 2026-10-04, F27; delta audit 2026-12-01, N2) ------- */

const ratchetOf = (now, before, order) => checkSeasonRatchet(now, before.sources, order).errors;

test("season ratchet: a label that goes back or disappears fails; forward, unchanged and new labels pass", () => {
  const head = churnWorld(); // every page s2
  assert.deepEqual(ratchetOf(churnWorld(), head), [], "unchanged");

  const back = ratchetOf(churnWorld({ method: { raid: "s1" } }), head);
  assert.equal(back.length, 1, "only the page that moved is named");
  assert.match(back[0], /^season label regression: method page raid \/ All \(https:\/\/example\.test\/method\/raid\) went back from "s2" to "s1"/);
  // The message is the agent's whole instruction: no prompt or ack covers this failure.
  assert.match(back[0], /Restore the committed seasonVerified/);
  assert.match(back[0], /reviewed commit/);

  const gone = ratchetOf(churnWorld({ icyveins: { mplus: null } }), head);
  assert.equal(gone.length, 1);
  assert.match(gone[0], /icyveins page mplus \/ All .* lost its seasonVerified label \(it was "s2"/);

  // Forward is the season machinery working, and a first label has nothing to regress from.
  assert.deepEqual(ratchetOf(churnWorld(), churnWorld({ method: { raid: "s1" } })), []);
  assert.deepEqual(ratchetOf(churnWorld(), churnWorld({ method: { raid: null } })), []);
  // An unknown season at HEAD has no rank to fall from; validation owns unknown ids tonight.
  assert.deepEqual(ratchetOf(churnWorld(), churnWorld({ method: { raid: "s9" } })), []);
  // …but a known season replaced by an unknown one is a lost label, whatever the string says.
  assert.equal(ratchetOf(churnWorld({ method: { raid: "s9" } }), head).length, 1);

  // Ranked by the declared order, never by string: "s10" sorts below "s9" as text.
  const tenSeasons = Array.from({ length: 10 }, (_, i) => `s${i + 1}`);
  assert.deepEqual(ratchetOf(churnWorld({ method: { raid: "s10" } }), churnWorld({ method: { raid: "s9" } }), tenSeasons), []);
  assert.equal(ratchetOf(churnWorld({ method: { raid: "s9" } }), churnWorld({ method: { raid: "s10" } }), tenSeasons).length, 1);

  // No HEAD registry, no baseline: skipped, as the other HEAD guards are.
  assert.deepEqual(checkSeasonRatchet(churnWorld({ method: { raid: "s1" } }), null).errors, []);
});

test("season ratchet: every page counts, matched to its HEAD self by full identity", () => {
  const perBoss = season => ({ bracket: "raid", role: "All", label: "per-boss", url: "https://example.test/method/raid", ancillary: true, ...(season ? { seasonVerified: season } : {}) });
  const withAncillary = season => { const w = churnWorld(); w.sources[0].pages.push(perBoss(season)); return w; };
  // An ancillary page feeds no letters, but its season does not go backwards in a refresh either.
  const errs = ratchetOf(withAncillary("s1"), withAncillary("s2"));
  assert.equal(errs.length, 1);
  assert.match(errs[0], /method page raid \/ All \/ per-boss /, "the label tells it from the letter page on the same url");
  // A metrics source's pages carry the label too.
  const metricsPage = season => { const w = churnWorld(); w.sources[2].pages = [{ bracket: "mplus", role: "All", url: "https://example.test/murlok", seasonVerified: season }]; return w; };
  assert.equal(ratchetOf(metricsPage("s1"), metricsPage("s2")).length, 1);
  // A page or a source that is new tonight has no HEAD self. Gate 0 owns registry structure.
  assert.deepEqual(ratchetOf(withAncillary("s1"), churnWorld()), []);
  const newSource = churnWorld();
  newSource.sources.push({ id: "fresh", kind: "tier-list", scale: "method", pages: churnPages("fresh", { raid: "s1", mplus: "s1" }) });
  assert.deepEqual(ratchetOf(newSource, churnWorld()), []);
});

test("season ratchet: an exemption bought with a false advance cannot be returned (N2)", () => {
  /* The route, replayed on real data on 2026-12-01 with "s3" in the order (0 errors on both
     nights then): night 1 rewrites a whole list and marks one page s3, which the churn gate
     exempts as a season advance; night 2 sets the label back, and the rewritten list is in
     the live consensus. The ratchet fails night 2. Night 1 still passes: a whole list changed,
     as it does when an outlet really moves. */
  const order = ["s1", "s2", "s3"];
  const head = churnWorld();
  const night1 = relist(churnWorld({ method: { raid: "s3" } }), "method", "raid", () => "S");
  assert.deepEqual(churnOf(night1, head, null, order).errors, [], "the advance exempts the rewrite");
  assert.deepEqual(ratchetOf(night1, head, order), [], "an advance is not a regression");

  const night2 = structuredClone(night1);
  night2.sources[0].pages.find(p => p.bracket === "raid").seasonVerified = "s2";
  assert.deepEqual(churnOf(night2, night1, null, order).errors, [], "no letter changes on the way back, so churn is silent");
  const returned = ratchetOf(night2, night1, order);
  assert.equal(returned.length, 1);
  assert.match(returned[0], /method page raid .* went back from "s3" to "s2"/);
});

/* --- false season advance (audit 2026-12-25) ---------------------------------------- */

test("season advance: a page may move to a later season only with a quarter of its own letters", () => {
  // Real page sizes: 27 damage specs, 7 healers, 6 tanks, each on its own page.
  const roles = [["DPS", 27], ["Healer", 7], ["Tank", 6]];
  const world = (seasons = {}, changed = {}) => ({
    sources: [{ id: "method", kind: "tier-list", pages: [...roles.map(([role]) => ({ bracket: "raid", role, url: "https://example.test/" + role, seasonVerified: seasons[role] ?? "s2" })),
      { bracket: "raid", role: "All", label: "numbers", url: "https://example.test/", ancillary: true, seasonVerified: seasons.ancillary ?? "s2" }] }],
    specs: roles.flatMap(([role, n]) => Array.from({ length: n }, (_, i) => ({ class: role, spec: "S" + i, role,
      ratings: { raid: { method: i < (changed[role] ?? 0) ? "S" : "B" }, mplus: { method: i < (changed.mplus ?? 0) ? "S" : "B" } } })))
  });
  const order = ["s1", "s2", "s3"], head = world();
  const errors = (now, before = head) => checkSeasonAdvance(now, { specs: before.specs }, before.sources, order).errors;

  // The August 11 shape: labels advance, no letter does. Each page is named for itself.
  const false3 = errors(world({ DPS: "s3", Healer: "s3", Tank: "s3" }));
  assert.equal(false3.length, 3);
  assert.match(false3[0], /^season label advance: method page raid \/ DPS .* moved from "s2" to "s3" while 0 of its 27 letters changed/);
  // The message is the agent's whole instruction.
  assert.match(false3[0], /Keep "s2" on that page.*record the source's row as partial.*a person corrects data\/sources\.json/);
  assert.doesNotMatch(false3[0], /mass-movement anomaly/, "the prompts let a run finish on that wording");

  // Either side of a quarter, per page. A tank-only or healer-only move counts its own letters.
  for (const [role, few, enough] of [["DPS", 6, 7], ["Healer", 1, 2], ["Tank", 1, 2]]) {
    assert.equal(errors(world({ [role]: "s3" }, { [role]: few })).length, 1, role + " " + few);
    assert.deepEqual(errors(world({ [role]: "s3" }, { [role]: enough })), [], role + " " + enough);
  }
  assert.equal(errors(world({ Tank: "s3" }, { DPS: 27, Healer: 7, mplus: 6 })).length, 1, "another page's letters and the other bracket's prove nothing");
  assert.equal(errors(world({ DPS: "s2" }), world({ DPS: "s1" })).length, 1, "a list catching up with the live season is judged the same way");

  // Letters that go or arrive are a changed list; a page with no letters has nothing to judge.
  const without = (w, role) => { for (const s of w.specs) if (s.role === role) s.ratings.raid.method = null; return w; };
  assert.deepEqual(errors(without(world({ Tank: "s3" }), "Tank")), []);
  assert.deepEqual(errors(without(world({ Tank: "s3" }), "Tank"), without(world(), "Tank")), []);

  // Only a move forward between known seasons of a page that feeds letters is an advance.
  assert.deepEqual(errors(world()), []);
  assert.deepEqual(errors(world({ DPS: "s1" })), [], "the ratchet owns the way back");
  const unlabelled = world(); delete unlabelled.sources[0].pages[0].seasonVerified;
  assert.deepEqual(errors(world(), unlabelled), [], "a first label is not an advance");
  assert.deepEqual(errors(world({ ancillary: "s3" })), []);
  assert.deepEqual(checkSeasonAdvance(world({ DPS: "s3" }), null, null).errors, [], "no HEAD, no baseline");
});

/* --- records a refresh never rewrites (audit 2026-12-25) ----------------------------- */

test("kept records: a lost opinion, note, bug, playstyle or set text is refused; the normal edits pass", () => {
  const phases = { ptr: { marker: "99.2 PTR", label: "99.2 PTR", since: "2098-01-01" } };
  const take = (n, more = {}) => ({ creator: "Ada", class: "Rogue", spec: "Outlaw", date: "2098-01-0" + n, sentiment: "buff", claim: "claim " + n, url: "https://youtu.be/v" + n, ...more });
  const world = () => ({
    specs: ["Outlaw", "Subtlety"].map(spec => ({ class: "Rogue", spec, playstyle: { range: "Melee", mobility: 2 }, tierSet: { set2: "two", set4: "four", asOf: "2098-01-01", source: "a" } })),
    creatorTakes: { takes: [1, 2, 3, 4, 5].map(n => take(n)), metaNotes: [{ ...take(6), claim: undefined, note: "a note" }] },
    creatorPredictions: { panels: ["first", "second"].map(id => ({ id, rows: ["Outlaw", "Subtlety"].map(spec => ({ key: "Rogue|" + spec, bracket: "mplus", tier: "S", supersededAtFreeze: false })) })) },
    knownBugs: { bugs: [{ id: "one", status: "open" }, { id: "two", status: "open" }] },
    ptrBuilds: { builds: [{ date: "2098-01-02", kind: "hotfix", realm: "live", highlights: ["Outlaw Rogue — Set 2-piece bonus changed."], specsAffected: ["Outlaw Rogue"] }] }
  });
  const errors = change => { const now = world(); change(now); return checkKeptRecords(now, world(), phases).errors; };
  const one = (change, pattern) => { const found = errors(change); assert.equal(found.length, 1, found.join("\n")); assert.match(found[0], pattern); };

  assert.deepEqual(errors(() => {}), []);
  one(w => { w.creatorTakes.takes.length = 1; }, /^removed records: 4 saved creator takes are gone: Ada on Outlaw Rogue, 2098-01-02; .*; and 1 more\. .*marked superseded, never deleted/);
  one(w => { w.creatorTakes.metaNotes = []; }, /^removed records: 1 saved meta notes are gone/);
  one(w => { w.creatorPredictions.panels.shift(); }, /^removed records: 2 places in saved rankings are gone: Outlaw Rogue in first; Subtlety Rogue in first\. .*marked superseded, never deleted/);
  one(w => { w.creatorPredictions.panels[1].rows.pop(); }, /^removed records: 1 places in saved rankings are gone: Subtlety Rogue in second\./);
  one(w => { w.knownBugs.bugs.pop(); }, /^removed records: 1 known bugs are gone: two\./);
  one(w => { w.knownBugs = null; }, /2 known bugs are gone/);
  one(w => { w.specs[1].playstyle.mobility = 3; }, /^playstyle changed: Subtlety Rogue\./);
  // One video can hold two claims about a spec: losing one of them is a loss.
  const twice = world(); twice.creatorTakes.takes.push(take(1, { claim: "a second claim" }));
  assert.equal(checkKeptRecords(world(), twice, phases).errors.length, 1);

  // Replacing an opinion, correcting it, and closing a bug are how these files normally change.
  assert.deepEqual(errors(w => {
    Object.assign(w.creatorTakes.takes[0], { superseded: true });
    Object.assign(w.creatorTakes.takes[1], { sentiment: "nerf", claim: "corrected", bracket: "raid" });
    w.creatorTakes.takes.push(take(7));
    w.creatorPredictions.panels[0].rows[0].supersededAtFreeze = true;
    w.creatorPredictions.panels.push({ id: "third", rows: [] });
    w.knownBugs.bugs[0].status = "fixed";
    w.specs[0].playstyle = { mobility: 2, range: "Melee" };
  }), []);

  // The live set's text follows a new live line for that spec, and nothing else.
  const line = (spec, more = {}) => ({ date: "2098-01-03", kind: "hotfix", realm: "live", highlights: [spec + " — Something changed."], specsAffected: [spec], ...more });
  const newText = (w, ...builds) => { w.specs[0].tierSet.set2 = "other"; w.ptrBuilds.builds.unshift(...builds); };
  one(w => newText(w), /^tier set changed: the text of Outlaw Rogue differs with no new live feed entry/);
  one(w => newText(w, line("Subtlety Rogue")), /Outlaw Rogue differs/);
  one(w => newText(w, line("Outlaw Rogue", { kind: "build", realm: "ptr", patch: "99.2" })), /Outlaw Rogue differs/);
  assert.deepEqual(errors(w => newText(w, line("Outlaw Rogue"))), []);
  assert.deepEqual(errors(w => newText(w, line("Rogue (class-wide)"))), []);
  assert.deepEqual(errors(w => { w.ptrBuilds.builds[0].highlights.push("Outlaw Rogue — a line added to an entry on file."); newText(w); }), []);
  assert.deepEqual(errors(w => { Object.assign(w.specs[0].tierSet, { asOf: "2098-01-03", source: "b" }); }), [], "the same text, checked again");
  assert.deepEqual(checkKeptRecords(world(), null, phases).errors, []);
});

test("the season ratchet runs in the manifest gate against HEAD's registry, with no ack and no agent-facing waiver", async () => {
  const src = await readFile(new URL("../src/check-refresh.mjs", import.meta.url), "utf8");
  assert.match(src, /const ratchet = checkSeasonRatchet\(data, prevSources\);/, "it takes the data and HEAD's registry, and nothing a human or agent could pass in");
  assert.match(src, /failures\.push\([^)]*\.\.\.ratchet\.errors[,)]/, "a regression must fail the run");
  /* Both prompts let a run finish on a "mass-movement anomaly" failure. A label regression
     must not ride that exception: the remedy is to restore the committed label, which makes
     the gate pass, so it is an ordinary failure the agent repairs. */
  const [error] = ratchetOf(churnWorld({ method: { raid: "s1" } }), churnWorld());
  assert.doesNotMatch(error, /mass-movement anomaly/);
  const wf = await readFile(new URL("../.github/workflows/nightly.yml", import.meta.url), "utf8");
  assert.doesNotMatch(wf, /season_ack|SEASON_ACK|season_label_ack/i, "no workflow input waives it");
});

/* --- degraded-source hold (audit 2026-10-04, F3) ----------------------------------- */

/* One world with every kind of owned data: a letter source (iv), an Archon-like source whose
   pages split between letter, survivability and numbers pages, a sims source, and
   a probe-less feed. Each requirement's ownership comes from its probes, as in the contract. */
const holdConfig = { requirements: [
  { key: "iv", date: { type: "pages", sourceId: "iv" }, rows: { type: "ratings", sourceId: "iv", min: 1 } },
  { key: "arch-tiers", date: { type: "pages", sourceId: "arch", unlabeledOnly: true }, rows: { type: "ratings", sourceId: "arch", min: 1 } },
  { key: "arch-surv", date: { type: "pages", sourceId: "arch", labelIncludes: "Survivability" }, rows: { type: "survivability", min: 1 } },
  { key: "arch-dps", date: { type: "metrics", source: "arch", namePattern: "^95th pct DPS" }, rows: { type: "metrics", source: "arch", namePattern: "^95th pct DPS", min: 1 } },
  { key: "arch-hps", date: { type: "metrics", source: "arch", namePattern: "^95th pct HPS" }, rows: { type: "metrics", source: "arch", namePattern: "^95th pct HPS", min: 1 } },
  { key: "sims", date: { type: "fightProfiles", source: "sims" }, rows: { type: "fightProfiles", source: "sims", min: 1 } },
  { key: "feed", date: null, rows: null }
] };
const holdWorld = () => ({
  sources: [
    { id: "iv", kind: "tier-list", pages: [
      { bracket: "raid", role: "DPS", url: "https://example.test/iv/raid", snapshot: "2026-09-27", published: "2026-09-25", seasonVerified: "s2" },
      { bracket: "mplus", role: "DPS", url: "https://example.test/iv/mplus", snapshot: "2026-09-27", published: "2026-09-25", seasonVerified: "s2" }] },
    { id: "arch", kind: "tier-list", pages: [
      { bracket: "raid", role: "DPS", url: "https://example.test/arch/raid", snapshot: "2026-10-01", seasonVerified: "s2" },
      { bracket: "raid", role: "All", label: "Survivability tiers", url: "https://example.test/arch/mythic", snapshot: "2026-10-01", ancillary: true },
      { bracket: "raid", role: "DPS", label: "Mythic rankings — DPS", url: "https://example.test/arch/mythic", snapshot: "2026-10-01", ancillary: true },
      { bracket: "raid", role: "Healer", label: "Mythic rankings — Healer", url: "https://example.test/arch/mythic-heal", snapshot: "2026-10-01", ancillary: true }] },
    { id: "sims", kind: "metrics", pages: [{ bracket: "raid", role: "DPS", url: "https://example.test/sims", snapshot: "2026-09-30" }] },
    { id: "feed", kind: "notes-feed", pages: [] }
  ],
  specs: [
    { class: "Mage", spec: "Fire", role: "DPS",
      ratings: { raid: { iv: "A", arch: "B" }, mplus: { iv: "S", arch: "A" } },
      metrics: [{ source: "arch", bracket: "raid", name: "95th pct DPS (Mythic)", value: 3057, unit: "DPS", n: 900, asOf: "2026-10-01" }],
      survivability: { tier: "A", source: "arch", asOf: "2026-10-01" },
      fightProfile: { source: "sims", asOf: "2026-09-30", tier: "MID2", targets: { "1": 100000, "3": 180000 } } },
    { class: "Priest", spec: "Holy", role: "Healer",
      ratings: { raid: { iv: "B", arch: null }, mplus: { iv: "A" } },
      metrics: [{ source: "arch", bracket: "raid", name: "95th pct HPS (Mythic)", value: 410000, unit: "HPS", n: 300, asOf: "2026-10-01" }],
      survivability: { tier: "S", source: "arch", asOf: "2026-10-01" } }
  ]
});
const holdManifest = (results = {}) => ({ sources: holdConfig.requirements.map(r => ({ source: r.key, result: results[r.key] ?? "success" })) });
const ARCH_KEYS = ["arch-tiers", "arch-surv", "arch-dps", "arch-hps"];
const allOf = (keys, result) => Object.fromEntries(keys.map(k => [k, result]));
const holdOf = (results, now, before = holdWorld()) =>
  checkDegradedHold(holdConfig, holdManifest(results), now, { specs: before.specs }, before.sources);
const edited = fn => { const w = holdWorld(); fn(w); return w; };

test("degraded-source hold: the audit's two replays fail red (F3)", () => {
  // 1. Icy Veins letters changed while its row says blocked, its snapshot left alone.
  const letters = edited(w => { w.specs[0].ratings.mplus.iv = "A"; w.specs[1].ratings.raid.iv = "A"; });
  const iv = holdOf({ iv: "blocked" }, letters);
  assert.equal(iv.errors.length, 1);
  assert.match(iv.errors[0], /^degraded source changed: "iv" blocked in the manifest, yet 2 of the values it owns differ/);
  assert.match(iv.errors[0], /Mage Fire mplus letter: "S" → "A"/);
  assert.match(iv.errors[0], /Priest Holy raid letter: "B" → "A"/);
  // The message is the whole instruction (no ack exists): restore, or record what was read.
  assert.match(iv.errors[0], /restore its letters, numbers and registry page fields from the committed copy/);
  assert.match(iv.errors[0], /record the row as success or partial with what it read/);

  // 2. A +3% Archon edit (3057 -> 3148.7) while every Archon row says blocked. The value-move
  //    guard tolerates it by design (0.6 per row), which is why this check exists.
  const plus3 = edited(w => { w.specs[0].metrics[0].value = 3148.7; });
  const arch = holdOf(allOf(ARCH_KEYS, "blocked"), plus3);
  assert.equal(arch.errors.length, 1);
  assert.match(arch.errors[0], /"arch-dps" blocked .* Mage Fire raid "95th pct DPS \(Mythic\)": value 3057 → 3148\.7/);
  const before = holdWorld();
  assert.deepEqual(checkValueMove({ maxValueMovePct: 0.6 }, plus3, { specs: before.specs }).errors, []);
});

test("degraded-source hold: an unchanged degraded source passes, and a changed partial or success one passes", () => {
  for (const result of STRICTLY_DEGRADED) {
    const r = holdOf(allOf(holdConfig.requirements.map(q => q.key), result), holdWorld());
    assert.deepEqual(r.errors, [], `every row ${result}, nothing changed`);
    assert.equal(r.held.length, holdConfig.requirements.length);
  }
  assert.deepEqual([...STRICTLY_DEGRADED].sort(), ["blocked", "parse_error", "skipped", "unreachable"]);
  // partial means some of the source landed, so its data may move (66 of 534 partial pairs
  // did in the audit's replay); success is the date gate's business.
  const refreshed = edited(w => {
    w.specs[0].ratings.mplus.iv = "A";
    w.sources[0].pages[0].snapshot = "2026-10-05";
    w.specs[0].metrics[0] = { ...w.specs[0].metrics[0], value: 3300, asOf: "2026-10-05" };
  });
  for (const result of ["partial", "success"]) {
    assert.deepEqual(holdOf({ iv: result, "arch-dps": result }, refreshed).errors, [], result);
  }
});

test("degraded-source hold: every strict result holds the source's registry page fields, not only its data", () => {
  for (const result of STRICTLY_DEGRADED) {
    const restamped = edited(w => { w.sources[0].pages[1].snapshot = "2026-10-05"; w.sources[0].pages[1].published = "2026-10-04"; });
    const [error, ...rest] = holdOf({ iv: result }, restamped).errors;
    assert.equal(rest.length, 0);
    assert.match(error, new RegExp(`"iv" ${result} .*iv page mplus / DPS: published "2026-09-25" → "2026-10-04", snapshot "2026-09-27" → "2026-10-05"`));
  }
  // seasonVerified is a page field like any other.
  assert.match(holdOf({ "arch-tiers": "blocked" }, edited(w => { w.sources[1].pages[0].seasonVerified = "s3"; })).errors[0],
    /arch page raid \/ DPS: seasonVerified "s2" → "s3"/);
});

test("degraded-source hold: survivability and fight profiles are held too", () => {
  const surv = holdOf({ "arch-surv": "parse_error" }, edited(w => { w.specs[1].survivability.tier = "A"; }));
  assert.match(surv.errors[0], /"arch-surv" parse_error .*Priest Holy survivability: tier "S" → "A"/);
  const sims = holdOf({ sims: "unreachable" }, edited(w => { w.specs[0].fightProfile.targets["1"] = 101000; }));
  assert.match(sims.errors[0], /"sims" unreachable .*Mage Fire fight profile: targets changed/);
  // Removing or adding owned data is a change as well.
  assert.match(holdOf({ "arch-surv": "blocked" }, edited(w => { delete w.specs[1].survivability; })).errors[0],
    /Priest Holy survivability: removed/);
  assert.match(holdOf({ "arch-hps": "blocked" }, edited(w => { w.specs[0].metrics.push({ source: "arch", bracket: "raid", name: "95th pct HPS (Mythic)", value: 1, asOf: "2026-10-05" }); })).errors[0],
    /Mage Fire raid "95th pct HPS \(Mythic\)": added/);
});

test("degraded-source hold: a letter waiting for its second read is held with its source's letters", () => {
  const waits = { tier: "A", seen: "2026-10-01", cut: "0000000a" };
  const before = edited(w => { w.specs[0].pendingRatings = { raid: { arch: { ...waits } } }; });
  const after = fn => { const w = structuredClone(before); fn(w.specs[0], w); return w; };
  const blocked = now => holdOf({ "arch-tiers": "blocked" }, now, before).errors;
  assert.deepEqual(blocked(after(() => {})), [], "kept exactly");
  for (const [change, said] of [
    [s => { delete s.pendingRatings; }, /"arch-tiers" blocked .*Mage Fire raid waiting letter: removed/],
    [s => { delete s.pendingRatings.raid.arch; }, /Mage Fire raid waiting letter: removed/],
    [s => { s.pendingRatings.raid.arch.tier = "S"; }, /Mage Fire raid waiting letter: tier "A" → "S"/],
    [s => { s.pendingRatings.raid.arch.seen = "2026-09-30"; }, /waiting letter: seen "2026-10-01" → "2026-09-30"/],
    [s => { s.pendingRatings.raid.arch.cut = "0000000b"; }, /waiting letter: cut "0000000a" → "0000000b"/],
    [(s, w) => { w.specs[1].pendingRatings = { raid: { arch: { ...waits } } }; }, /Priest Holy raid waiting letter: added/]
  ]) {
    const errors = blocked(after(change));
    assert.equal(errors.length, 1);
    assert.match(errors[0], said);
  }
  // It belongs to its own source's letters: another blocked source, or a read of this one, leaves it free.
  const dropped = after(s => { delete s.pendingRatings; });
  assert.deepEqual(holdOf({ iv: "blocked", "arch-dps": "blocked" }, dropped, before).errors, []);
  for (const result of ["partial", "success"]) assert.deepEqual(holdOf({ "arch-tiers": result }, dropped, before).errors, [], result);
});

test("degraded-source hold: a page no pages probe names is held only when every owner is degraded", () => {
  /* Archon's "Mythic rankings" pages belong to its number families jointly. One family that
     landed may have stamped its page, so a mixed night passes; a night with every owner
     degraded holds them. The survivability page shares the url but has its own probe. */
  const stamped = edited(w => { w.sources[1].pages[3].snapshot = "2026-10-05"; });
  assert.deepEqual(holdOf({ "arch-hps": "blocked" }, stamped).errors, [], "arch-dps landed");
  const both = holdOf({ "arch-dps": "blocked", "arch-hps": "skipped" }, stamped).errors;
  assert.equal(both.length, 1);
  assert.match(both[0], /^degraded source changed: "arch-dps" blocked, "arch-hps" skipped in the manifest, yet 1 of the values they own jointly differ .*arch page raid \/ Healer \/ Mythic rankings — Healer: snapshot/);
  // The survivability entry on the same url is arch-surv's alone.
  const surv = holdOf({ "arch-surv": "blocked" }, edited(w => { w.sources[1].pages[1].snapshot = "2026-10-05"; })).errors;
  assert.match(surv[0], /"arch-surv" blocked .*Survivability tiers: snapshot/);
  // A metrics source's pages are its own requirement's.
  assert.equal(holdOf({ sims: "blocked" }, edited(w => { w.sources[2].pages[0].snapshot = "2026-10-05"; })).errors.length, 1);
});

test("degraded-source hold: absent and null compare equal, key order is ignored, and a probe-less row owns nothing", () => {
  const rewritten = edited(w => {
    w.specs[1].ratings.raid.arch = undefined;           // explicit null → absent
    w.specs[1].ratings.mplus.arch = null;               // absent → explicit null
    const m = w.specs[0].metrics[0];
    w.specs[0].metrics[0] = Object.fromEntries(Object.entries(m).reverse());
  });
  assert.deepEqual(holdOf(allOf(holdConfig.requirements.map(r => r.key), "blocked"), rewritten).errors, []);
  // The feed has no probe, so it holds nothing here (ptr-watch has its own ledger checks).
  assert.equal([...heldData(holdConfig, holdWorld()).values()].filter(d => d.owners.has("feed")).length, 0);
  // No HEAD baseline: skipped, as the other HEAD guards are.
  assert.deepEqual(checkDegradedHold(holdConfig, holdManifest({ iv: "blocked" }), holdWorld(), null, null), { errors: [], held: [] });
  // A probe type this map does not know fails closed rather than holding nothing.
  assert.throws(() => heldData({ requirements: [{ key: "x", date: null, rows: { type: "mystery" } }] }, holdWorld()), /unknown probe type "mystery"/);
});

test("degraded-source hold: the real contract maps every probed requirement to data it owns", async () => {
  const read = async f => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), "utf8"));
  const [contract, specs, sources] = await Promise.all(
    ["required-sources.json", "specs.json", "sources.json"].map(read));
  const held = [...heldData(contract, { specs, sources }).entries()];
  for (const req of contract.requirements) {
    const owned = held.filter(([, d]) => d.owners.has(req.key)).length;
    if (req.date || req.rows) assert.ok(owned > 0, `${req.key} has a probe but owns nothing the hold can compare`);
    else assert.equal(owned, 0, `${req.key} has no probe, so it owns nothing`);
  }
  // Each audit family is covered: four letter lists, Archon numbers,
  // survivability, Bloodmallet, SimC and WoWMeta.
  const ownsKind = (key, prefix) => held.some(([id, d]) => id.startsWith(prefix) && d.owners.has(key));
  for (const key of ["icyveins", "method", "wowhead", "archon-tiers"]) assert.ok(ownsKind(key, "rating|") && ownsKind(key, "page|"), key);
  for (const key of ["archon-metrics", "archon-popularity", "simulationcraft", "wowmeta"]) assert.ok(ownsKind(key, "metric|"), key);
  assert.ok(ownsKind("archon-survivability", "survivability|"));
  assert.ok(ownsKind("bloodmallet", "fightProfile|"));
});

test("the degraded-source hold runs in the manifest gate on the STORED data, with no ack", async () => {
  const src = await readFile(new URL("../src/check-refresh.mjs", import.meta.url), "utf8");
  assert.match(src, /const hold = checkDegradedHold\(config, manifest, stored, prevData, prevSources\);/);
  assert.match(src, /failures\.push\([^)]*\.\.\.hold\.errors[,)]/, "a changed held source must fail the run");
  /* buildPayload adds rank/of/rankDelta to the loaded metric objects, so the hold must read a
     copy taken before it runs: against HEAD every metric would otherwise look changed. */
  const cli = src.slice(src.indexOf("if (isMain)"));
  const at = s => { const i = cli.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at("const stored = structuredClone(") < at("validateData(data") && at("const stored = structuredClone(") < at("buildPayload(data)"));
  // An ordinary failure the agent repairs: not the prompts' mass-movement exception, no input.
  const [error] = holdOf({ iv: "blocked" }, edited(w => { w.specs[0].ratings.raid.iv = "S"; })).errors;
  assert.doesNotMatch(error, /mass-movement anomaly/);
  const wf = await readFile(new URL("../.github/workflows/nightly.yml", import.meta.url), "utf8");
  assert.doesNotMatch(wf, /hold_ack|HOLD_ACK|degraded_ack/i, "no workflow input waives it");
});

test("checkValueMove covers sims and Dummy Dome, not just spec.metrics", () => {
  /* fightProfile.targets and ptrDummy.targets live OUTSIDE spec.metrics. Indexing only
     spec.metrics left 244 large-magnitude numbers on real data completely unguarded: a
     1000x Bloodmallet parse published green. Bloodmallet is re-fetched and re-merged by an
     agent parse every night, so it is squarely in the threat model this guard exists for
     (audit 2026-07-25). Replayed over 18 real nightly transitions, the added coverage
     produced zero new findings — it is coverage, not noise. */
  const cfg = { ...config, maxValueMovePct: 0.6, maxFamilyMedianMovePct: 0.35, minValueMagnitude: 100 };
  const mk = (sim, dummy) => ({ specs: sim.map((v, i) => ({
    class: "C", spec: `P${i}`, role: "DPS", metrics: [],
    fightProfile: { source: "bloodmallet", asOf: "2026-07-14", targets: { "1": v, "3": v * 2 } },
    ptrDummy: { source: "warcraftlogs", asOf: "2026-07-14", targets: { "1": dummy[i] } },
  })) });
  const base = mk([100000, 110000, 120000, 130000, 140000, 150000],
                  [90000, 95000, 100000, 105000, 110000, 115000]);

  assert.deepEqual(checkValueMove(cfg, base, base).errors, [], "an unchanged night is silent");
  // normal sim churn between Bloodmallet runs
  assert.deepEqual(checkValueMove(cfg, mk([112000, 104000, 131000, 121000, 152000, 141000],
                                          [93000, 91000, 106000, 99000, 117000, 110000]), base).errors, []);

  const rescaled = checkValueMove(cfg, mk(base.specs.map(s => s.fightProfile.targets["1"] * 1000),
                                          base.specs.map(s => s.ptrDummy.targets["1"])), base);
  assert.ok(rescaled.errors.some(e => e.includes("bloodmallet|sim|targets.1")),
    "a rescaled sim column must be caught: " + JSON.stringify(rescaled.errors.slice(0, 2)));
  assert.ok(rescaled.errors.some(e => /family median move/.test(e) && e.includes("sim")),
    "…and the family median move alongside it");

  const dummyBroken = checkValueMove(cfg, mk(base.specs.map(s => s.fightProfile.targets["1"]),
                                             base.specs.map(s => s.ptrDummy.targets["1"] * 1000)), base);
  assert.ok(dummyBroken.errors.some(e => e.includes("warcraftlogs|dummy|targets.1")),
    "a rescaled Dummy Dome column must be caught too");
  // …and the sim family, untouched in that run, stays silent — no blanket reddening.
  assert.ok(!dummyBroken.errors.some(e => e.includes("|sim|")), "an unrelated healthy family must not be dragged in");
});

/* ---- the one-shot launch flip (2026-08-02) ---- */

/* Every fixture names its own phase and due date (the label-flip gate's pattern below), so
   these exercise the same thing whatever SNAPSHOT_PHASE and PHASE_FLIP_DUE read today:
   between cycles, with a cycle open, or after the next flip. The dates and phases are the
   12.1 flip's real ones (Season 2 opened 2026-08-18, due 2026-08-20). */
const PHASE_KEY = "snapshot-phase";
const phaseFlipAt = (now, phaseFlip) => checkFreshness(config, goodManifest(), freshData(), now, { phaseFlip });

test("age gate: a PTR phase past its due date is a violation, for any cycle", () => {
  const due = "2026-08-20";
  // Until 2026-12-01 the gate compared against the literal "12.1-ptr", so the second
  // phase here would never have been reported: a missed 12.2 flip was invisible.
  for (const phase of ["12.1-ptr", "12.2-ptr"]) {
    const r = phaseFlipAt("2026-08-25", { phase, due });
    assert.ok(r.fingerprint.split(",").includes(PHASE_KEY), `fingerprint ${r.fingerprint}`);
    const v = r.violations.find(x => x.includes("SNAPSHOT_PHASE"));
    assert.ok(v.includes(`SNAPSHOT_PHASE is still "${phase}" past 2026-08-20`), v);
    assert.match(v, /src\/render\.mjs/);
  }
});

test("age gate: the flip is NOT nagged before its due date, nor on it", () => {
  // Season 2 opens 08-18 and the due date carries slack for a delayed launch. A gate
  // that fires early trains the owner to ignore it, which is worse than no gate.
  for (const now of ["2026-08-12", "2026-08-20", "2026-08-20T19:23:00Z"]) {
    const before = phaseFlipAt(now, { phase: "12.1-ptr", due: "2026-08-20" });
    assert.ok(!before.violations.some(v => v.includes("SNAPSHOT_PHASE")), before.violations.join("\n"));
    assert.ok(!before.fingerprint.includes(PHASE_KEY));
  }
});

test("age gate: once flipped, the check goes quiet forever", () => {
  // Guards against the gate becoming a permanent nag after a correct flip: the condition
  // is on the phase VALUE, so a live phase passes at any date, with any due date on file.
  for (const phase of ["12.1-live", "12.2-live"]) {
    for (const now of ["2026-08-25", "2027-06-01"]) {
      const r = phaseFlipAt(now, { phase, due: "2026-08-20" });
      assert.ok(!r.violations.some(v => v.includes("SNAPSHOT_PHASE")), r.violations.join("\n"));
      assert.ok(!r.fingerprint.includes(PHASE_KEY));
    }
  }
  assert.equal(phaseFlipViolation("2027-06-01", { phase: "12.1-live", due: "2026-08-20" }), null);
});

test("age gate: inert while no due date is recorded, even on a PTR phase", () => {
  // PHASE_FLIP_DUE is null until Blizzard dates the season (the LABEL_FLIP_DUE pattern).
  // A cycle may run on a PTR phase for weeks before that date exists; that is not lateness.
  for (const now of ["2026-12-05", "2027-06-01"]) {
    const r = phaseFlipAt(now, { phase: "12.2-ptr", due: null });
    assert.ok(!r.fingerprint.includes(PHASE_KEY), r.violations.join("\n"));
  }
  assert.equal(phaseFlipViolation("2027-06-01", { phase: "12.2-ptr", due: null }), null);
});

test("age gate: a malformed due date is reported, never string-compared", () => {
  const r = phaseFlipAt("2026-12-05", { phase: "12.2-ptr", due: "Mar 3" });
  assert.ok(r.fingerprint.split(",").includes(PHASE_KEY));
  assert.ok(r.violations.some(v => /PHASE_FLIP_DUE is "Mar 3", not an ISO date/.test(v)), r.violations.join("\n"));
});

test("age gate: the real constants are a null or ISO due date and a <patch>-<state> phase", async () => {
  /* The two real constants, pinned for shape only. The gate reads the "-ptr" suffix, and
     frozenForecastActive reads the patch before the first "-" (render.mjs phasePatch), so
     a phase string of another shape would silence one and switch the other off. With the
     real constants the heartbeat is clean unless a cycle is open past a recorded date. */
  const { PHASE_FLIP_DUE, SNAPSHOT_PHASE } = await import("../src/render.mjs");
  assert.ok(PHASE_FLIP_DUE === null || /^\d{4}-\d{2}-\d{2}$/.test(PHASE_FLIP_DUE), `PHASE_FLIP_DUE is ${JSON.stringify(PHASE_FLIP_DUE)}`);
  assert.match(SNAPSHOT_PHASE, /^\d+(\.\d+)+-(ptr|live)$/);
  if (!/-ptr$/.test(SNAPSHOT_PHASE) || PHASE_FLIP_DUE === null) {
    const r = checkFreshness(config, goodManifest(), freshData(), "2099-01-01");
    assert.ok(!r.fingerprint.includes(PHASE_KEY), r.violations.join("\n"));
  }
});

/* The dated floor-restore gate (2026-08-19 audit, D1) — same one-shot shape as the
   phase-flip gate: 152dcc6 lowered minSuccessfulSources 7 -> 5 for the S2 transition
   with "restore ~09-01" recorded only in prose, and nothing would have noticed the date
   passing. The gate keys on the VALUE, so restoring it silences the check permanently.
   Settled 2026-10-27: FULL_FLOOR is 5, the standing floor, so the fixture lowers below it. */
test("age gate: a below-full floor is nagged past its restore date, and only then", () => {
  const lowered = { ...config, minSuccessfulSources: 4 };
  // Before the due date: the transition window is legitimate, no nag.
  const before = checkFreshness(lowered, goodManifest(), freshData(), "2026-08-25");
  assert.ok(!before.violations.some(v => v.includes("minSuccessfulSources")), before.violations.join("\n"));
  assert.ok(!before.fingerprint.includes("min-sources-floor"));
  // Past it: red until restored. The date is read off the module so a reviewed extension
  // of the window (2026-09-03: 09-01 -> 10-01; 2026-09-25: 10-01 -> 11-01) moves this pin
  // with it instead of reddening it.
  const dayAfter = new Date(Date.parse(FLOOR_RESTORE_DUE) + 86400000).toISOString().slice(0, 10);
  const after = checkFreshness(lowered, goodManifest(), freshData(), dayAfter);
  assert.ok(after.violations.some(v => v.includes("minSuccessfulSources is 4, below the standing floor of 5")), after.violations.join("\n"));
  assert.ok(after.fingerprint.includes("min-sources-floor"));
  // Restored (or absent — the fixture default): quiet at any date, forever.
  const restored = checkFreshness({ ...config, minSuccessfulSources: 5 }, goodManifest(), freshData(), "2027-01-01");
  assert.ok(!restored.violations.some(v => v.includes("minSuccessfulSources")), restored.violations.join("\n"));
  const absent = checkFreshness(config, goodManifest(), freshData(), "2027-01-01");
  assert.ok(!absent.fingerprint.includes("min-sources-floor"));
});

/* ---- the in-season label flip (12.1.5 owner decision 6) ----
   Same one-shot shape as the two gates above: a dated owner action (set PHASES.livePatch
   when 12.1.5 ships) that nothing else notices being missed. Dormant until the owner
   records the release date in LABEL_FLIP_DUE. Every fixture names its own cycle, liveLabel and
   expected patch, so a later season flip or the next in-season patch (LABEL_FLIP_EXPECTED
   moved to 12.1.7 on 2026-11-29) in the real constants cannot change what these tests
   exercise. */

const LABEL_KEY = "live-patch-label";
const SEASON_OPENING = "12.1"; // fixture: the season's opening label, which a mid-season patch leaves in place
const EXPECTED_PATCH = "12.1.5"; // fixture: the in-season patch the gate waits for
const labelFlipAt = (now, labelFlip) => checkFreshness(config, goodManifest(), freshData(), now,
  { labelFlip: { ptr: null, liveLabel: SEASON_OPENING, expected: EXPECTED_PATCH, ...labelFlip } });

test("label-flip gate: inert while no due date is recorded, at any date", () => {
  for (const now of ["2026-09-25", "2027-06-01"]) {
    const r = labelFlipAt(now, { due: null, livePatch: null });
    assert.ok(!r.fingerprint.includes(LABEL_KEY), r.violations.join("\n"));
  }
  assert.equal(labelFlipViolation("2027-06-01", { due: null, ptr: null, livePatch: null, liveLabel: SEASON_OPENING }), null);
});

test("label-flip gate: due and unflipped is a violation from the due date itself", () => {
  const due = "2026-10-20";
  // The day before: legitimately not live yet, no nag.
  assert.ok(!labelFlipAt("2026-10-19", { due, livePatch: null }).fingerprint.includes(LABEL_KEY));
  // On the due date (inclusive) and after: red, with the owner action in the text.
  for (const now of [due, "2026-10-21T17:23:00Z"]) {
    const r = labelFlipAt(now, { due, livePatch: null });
    assert.ok(r.fingerprint.split(",").includes(LABEL_KEY), `fingerprint ${r.fingerprint}`);
    const v = r.violations.find(x => x.includes("PHASES.livePatch"));
    assert.match(v, /is unset on or after 2026-10-20 \(LABEL_FLIP_DUE, the recorded 12\.1\.5 release date\)/);
    assert.match(v, /still names 12\.1 as the live patch/);
    assert.match(v, /src\/normalize\.mjs/);
    assert.match(v, /set PHASES\.livePatch = \{ label: "12\.1\.5"/);
  }
  // A livePatch naming an OLDER patch is not the flip the gate is waiting for.
  assert.match(labelFlipViolation("2026-10-21", { due, expected: "12.1.5", ptr: null, livePatch: { label: "12.1", since: "2026-08-18" }, liveLabel: SEASON_OPENING }),
    /is "12\.1" on or after/);
});

test("label-flip gate: flipped is clean at every date, so setting livePatch silences it", () => {
  const due = "2026-10-20";
  const livePatch = { label: EXPECTED_PATCH, since: "2026-10-20" };
  for (const now of [due, "2027-06-01"]) {
    const r = labelFlipAt(now, { due, livePatch });
    assert.ok(!r.fingerprint.includes(LABEL_KEY), r.violations.join("\n"));
  }
});

test("label-flip gate: one-shot, so later patches and the next season never re-arm it", () => {
  /* The gate asks whether the live patch is still OLDER than the expected one. A test for
     "different" would fire again the moment livePatch moved on, including the null that the
     field's own contract requires at the next season flip. The labels below are FIXTURES,
     not claims about future patches. */
  const due = "2026-10-20", expected = "12.1.5";
  const quiet = (now, livePatch, liveLabel) => labelFlipViolation(now, { due, expected, ptr: null, livePatch, liveLabel });
  assert.equal(quiet("2027-01-15", { label: "12.1.7", since: "2027-01-12" }, SEASON_OPENING), null,
    "a later in-season patch has passed the expected one");
  assert.equal(quiet("2027-06-01", null, "12.2"), null,
    "next season: livePatch back to null and liveLabel moved on");
  assert.equal(quiet("2027-06-01", { label: "13.0.5", since: "2027-05-01" }, "13.0"), null);
  // Still older is still red, at any distance past the due date.
  assert.match(quiet("2027-06-01", null, SEASON_OPENING), /is unset on or after/);
  // A label that is not purely dotted numbers cannot be ordered: exact equality decides.
  assert.match(quiet("2026-10-21", { label: "12.1.5 hotfix", since: "2026-10-20" }, SEASON_OPENING), /is "12\.1\.5 hotfix"/);
});

test("label-flip gate: a cycle's launch label satisfies it, and until then the message asks for that label (audit B6)", () => {
  // The 12.2 launch as planned: the cycle's own patch is expected, and livePatch still
  // names the patch before it until the season switch clears it. The dates are fixtures.
  const at = ptr => labelFlipViolation("2027-02-16", { due: "2027-02-16", expected: "12.2", ptr,
    livePatch: { label: "12.1.7", since: "2026-12-01" }, liveLabel: SEASON_OPENING });
  const cycle = { marker: "12.2 PTR", since: "2026-12-03" };
  assert.equal(at({ ...cycle, label: "12.2" }), null, "the page reads Live: 12.2");
  for (const ptr of [{ ...cycle, label: "12.2 PTR" }, cycle]) {
    assert.match(at(ptr), /PHASES\.ptr\.label is "12\.2 PTR" on or after 2027-02-16.*still names 12\.1\.7.*set PHASES\.ptr\.label = "12\.2"/);
  }
  // Another patch's cycle being open changes nothing: an in-season patch is still livePatch.
  assert.match(at({ marker: "12.3 PTR", label: "12.3 PTR" }), /PHASES\.livePatch\.label is "12\.1\.7".*set PHASES\.livePatch/);
});

test("label-flip gate: a malformed due date is reported, never string-compared", () => {
  const r = labelFlipAt("2026-09-25", { due: "Oct 20", livePatch: null });
  assert.ok(r.fingerprint.split(",").includes(LABEL_KEY));
  assert.ok(r.violations.some(v => /LABEL_FLIP_DUE is "Oct 20", not an ISO date/.test(v)), r.violations.join("\n"));
});

test("label-flip gate: the real constants are well-formed and today's state is inert", () => {
  // Shape only, NOT a value pin: recording the release date is the owner's one-line
  // edit to LABEL_FLIP_DUE and must not need a test edit alongside it.
  assert.equal(typeof LABEL_FLIP_EXPECTED, "string");
  // Dotted numbers, or the gate can only test equality and stops being one-shot.
  assert.match(LABEL_FLIP_EXPECTED, /^\d+(\.\d+)*$/);
  assert.ok(LABEL_FLIP_DUE === null || /^\d{4}-\d{2}-\d{2}$/.test(LABEL_FLIP_DUE), `LABEL_FLIP_DUE ${LABEL_FLIP_DUE}`);
  if (LABEL_FLIP_DUE === null) {
    // No fixture: the module's own constants and PHASES, as the heartbeat runs them.
    const r = checkFreshness(config, goodManifest(), freshData(), "2027-06-01");
    assert.ok(!r.fingerprint.includes(LABEL_KEY), r.violations.join("\n"));
  }
});

/* Owner order 2026-12-25: the page gives the date the alarm keeps, and the season alarm comes after it. */
test("the launch alarm and the page share one date, and both alarms start on their own day", async () => {
  assert.deepEqual([LABEL_FLIP_EXPECTED, LABEL_FLIP_DUE], [NEXT_PATCH.patch, NEXT_PATCH.release], "one date feeds the page's sentence and the alarm");
  const { PHASE_FLIP_DUE, SNAPSHOT_PHASE } = await import("../src/render.mjs");
  // Once the season has switched, its alarm keeps the past date, and the next patch's release is later than that.
  if (LABEL_FLIP_DUE === null || PHASE_FLIP_DUE === null || SNAPSHOT_PHASE !== `${LABEL_FLIP_EXPECTED}-ptr`) return;
  assert.ok(PHASE_FLIP_DUE > LABEL_FLIP_DUE, "the season never switches before its patch is out");
  const patch = LABEL_FLIP_EXPECTED, day = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
  const alarms = (now, label, phase = `${patch}-ptr`) => [labelFlipViolation(now, { ptr: { marker: `${patch} PTR`, label }, livePatch: null, liveLabel: "0.1" }),
    phaseFlipViolation(now, { phase })].map(Boolean);
  assert.deepEqual(alarms(day(LABEL_FLIP_DUE, -1), `${patch} PTR`), [false, false], "silent the day before the release");
  assert.deepEqual(alarms(LABEL_FLIP_DUE, `${patch} PTR`), [true, false], "release day asks for the launch label");
  assert.deepEqual(alarms(PHASE_FLIP_DUE, patch), [false, false], "with the label set, launch week is quiet");
  assert.deepEqual(alarms(day(PHASE_FLIP_DUE, 1), patch), [false, true], "then the season switch is asked for");
  assert.deepEqual(alarms(day(PHASE_FLIP_DUE, 1), patch, `${patch}-live`), [false, false], "and the switch quiets it");
});

test("heartbeat: every pipeline and owner-deadline key reds the run every day it persists", async () => {
  /* freshness.yml colours the run red on a NEW key, and every day only for keys matching
     PIPELINE_KEYS. A dated owner gate missing from that pattern would red once, then pass
     with a warning while its deadline stayed missed. Nothing tied the two files together
     until 2026-09-26, when live-patch-label arrived after the pattern was written. A new
     one-shot gate in checkFreshness belongs in the exported PIPELINE_KEYS, and this test
     holds the workflow's pattern to exactly that list (since 2026-10-06). */
  const yml = await readFile(new URL("../.github/workflows/freshness.yml", import.meta.url), "utf8");
  const m = yml.match(/^\s*PIPELINE_KEYS:\s*"([^"]+)"/m);
  assert.ok(m, "freshness.yml no longer declares PIPELINE_KEYS as a quoted env value");
  const pipeline = new RegExp(m[1]);
  for (const key of ["run-age", "snapshot-phase", "min-sources-floor", LABEL_KEY, "accepted-stale-invalid"]) {
    assert.ok(PIPELINE_KEYS.includes(key), `check-refresh no longer exports "${key}" as a pipeline key`);
  }
  for (const key of PIPELINE_KEYS) {
    assert.ok(pipeline.test(key), `PIPELINE_KEYS ${m[1]} does not match "${key}"`);
    // An accepted-looking token cannot quiet a pipeline key either.
    assert.ok(pipeline.test(key + ACCEPTED_SUFFIX), `PIPELINE_KEYS ${m[1]} does not match "${key}${ACCEPTED_SUFFIX}"`);
  }
  const listed = m[1].match(/^\^\(([^()]+)\)/);
  assert.ok(listed, `PIPELINE_KEYS ${m[1]} is no longer one ^(a|b|...) alternation`);
  assert.deepEqual(listed[1].split("|").sort(), [...PIPELINE_KEYS].sort(), "freshness.yml and check-refresh.mjs disagree on the pipeline keys");
  // Anchored: a source key that merely contains one of these words stays a news-only key.
  assert.ok(!pipeline.test(`x-${LABEL_KEY}`) && !pipeline.test("run-age-x"), `PIPELINE_KEYS ${m[1]} is not anchored`);
});

test("heartbeat: the Monday reminder reads acceptance from check-refresh, not from a pattern in the workflow", async () => {
  /* Until 2026-10-06 freshness.yml carried ACCEPTED_KEYS, one regex that accepted whole key
     families with no end date. Acceptance is now a dated acceptedStale entry in
     data/required-sources.json, and the only thing the workflow reads is the `.accepted`
     suffix check-refresh writes while an entry is in force. */
  const yml = await readFile(new URL("../.github/workflows/freshness.yml", import.meta.url), "utf8");
  assert.ok(!/ACCEPTED_KEYS:/.test(yml) && !/\$ACCEPTED_KEYS|\$\{ACCEPTED_KEYS/.test(yml),
    "freshness.yml must not declare or read an accepted-key pattern again");
  assert.equal(ACCEPTED_SUFFIX, ".accepted", "the workflow matches this suffix literally");
  const step = yml.slice(yml.indexOf("- name: Decide the run colour"));
  assert.match(step, /unaccepted="\$\(printf '%s\\n' "\$keys" \| match -v '\^\$' \| match -v '\[\.\]accepted\$'/,
    "the Monday rule must count every key that is not an accepted token");
  // GitHub starts this run hours late, so the clock's weekday skipped 6 of 13 Mondays (2026-12-21).
  const [, minute, hour] = /cron: "(\d+) (\d+) \* \* \*"/.exec(yml);
  assert.ok(step.includes(`dow="$(date -u -d '${+hour} hours ${+minute} minutes ago' +%u)"`),
    "the Monday rule must use the weekday of the cron slot, with the cron's own time");
  /* The new-key rule: the previous fingerprint covers its own keys plus the accepted form of
     each plain key, so a key moving INTO acceptance is not news; nothing derives a plain key
     from an accepted token, so a lapse is. */
  assert.match(step, /match -v '\[\.\]accepted\$' \| sed 's\/\$\/\.accepted\/'/,
    "the previous fingerprint's plain keys must also cover their accepted form");
  assert.match(step, /comm -13 <\(printf '%s\\n' "\$covered"\) <\(printf '%s\\n' "\$keys"\)/,
    "new keys are measured against the covered set");
});

/* ---------- the published-date gate (docs/published-gate-scope.md, 2026-08-04) ---------- */

const pubConfig = { requirements: [
  { key: "gated", label: "Gated tiers", maxAgeDays: 4,
    published: { maxAgeDays: 9 },
    date: { type: "pages", sourceId: "gated" } }
] };
const pubData = (published = "2026-08-02", snapshot = "2026-08-04") => ({
  sources: [{ id: "gated", pages: [
    { bracket: "mplus", role: "DPS", url: "https://example.com/dps", snapshot, published }
  ] }],
  specs: []
});
const pubEvidence = (resolved = "2026-08-02", extra = {}) => ({
  attemptedAt: "2026-08-04T10:38:00Z",
  pages: [{ key: "gated", url: "https://example.com/dps", httpStatus: 200,
    dateModified: resolved, lastUpdated: resolved, resolved, ...extra }]
});

test("published gate: a stored date the page contradicts fails red, both directions", () => {
  // The incident direction: stored stale, page moved on.
  const stale = checkPublished(pubConfig, pubData("2026-07-26"), null, pubEvidence("2026-08-02"), "2026-08-04");
  assert.equal(stale.errors.length, 1);
  assert.match(stale.errors[0], /stores published 2026-07-26 but the page itself says 2026-08-02/);
  // The other direction is an overclaim (or the practically-empty mid-run race) — also red.
  const over = checkPublished(pubConfig, pubData("2026-08-03"), null, pubEvidence("2026-08-02"), "2026-08-04");
  assert.equal(over.errors.length, 1);
  // Agreement is clean.
  const ok = checkPublished(pubConfig, pubData("2026-08-02"), null, pubEvidence("2026-08-02"), "2026-08-04");
  assert.deepEqual(ok.errors, []);
});

test("published gate: a date regressing vs the committed state is red with no evidence needed", () => {
  const prevSources = pubData("2026-08-02").sources;
  const r = checkPublished(pubConfig, pubData("2026-07-26"), prevSources, null, "2026-08-04");
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /regressed 2026-08-02 → 2026-07-26/);
  // Advancing (or holding) against the committed state is fine without evidence.
  const fwd = checkPublished(pubConfig, pubData("2026-08-02"), pubData("2026-07-26").sources, null, "2026-08-04");
  assert.deepEqual(fwd.errors, []);
  assert.ok(fwd.notes.some(n => n.includes("no published-date evidence")), "the skipped cross-check is stated");
});

test("published gate: one dated sibling cannot hide a lost page date, including during an outage", () => {
  const data = pubData();
  const [dps] = data.sources[0].pages;
  data.sources[0].pages.push({ ...dps, role: "Tank", url: "https://example.com/tank" });
  const before = structuredClone(data.sources);
  delete dps.published;
  for (const evidence of [null, pubEvidence(null), pubEvidence()]) {
    const result = checkPublished(pubConfig, data, before, evidence, "2026-08-04");
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /example\.com\/dps lost its published date 2026-08-02/);
  }
  dps.published = null;
  assert.match(checkPublished(pubConfig, data, before).errors[0], /lost its published date/);
});

test("published gate: a replacement URL starts without a date until the collector resolves it", () => {
  const data = pubData();
  const [dps] = data.sources[0].pages;
  data.sources[0].pages.push({ ...dps, role: "Tank", url: "https://example.com/tank" });
  const before = structuredClone(data.sources);
  dps.url = "https://example.com/replacement";
  delete dps.published;
  assert.deepEqual(checkPublished(pubConfig, data, before, pubEvidence()).errors, []);
  const receipt = pubEvidence(null, { url: dps.url });
  const pending = checkPublished(pubConfig, data, before, receipt);
  assert.deepEqual(pending.errors, []);
  assert.equal(pending.degraded.length, 1);
  receipt.pages[0].resolved = "2026-08-01";
  assert.match(checkPublished(pubConfig, data, before, receipt).errors[0], /replacement .*page itself says 2026-08-01/);
  dps.published = "2026-08-01";
  assert.deepEqual(checkPublished(pubConfig, data, before, receipt).errors, []);
});

test("published gate: our own fetch failing degrades, never red — and stale evidence vouches for nothing", () => {
  const unresolved = checkPublished(pubConfig, pubData("2026-07-26"), null,
    pubEvidence(null, { resolved: null, note: "http 503" }), "2026-08-04");
  assert.deepEqual(unresolved.errors, [], "an unreachable page must not fail the night");
  assert.equal(unresolved.degraded.length, 1);
  assert.match(unresolved.degraded[0], /degraded to the regression ratchet/);
  // Evidence from another day cannot vouch — that IS an error (mirrors the WCL rule).
  const old = checkPublished(pubConfig, pubData("2026-08-02"), null,
    { ...pubEvidence("2026-08-02"), attemptedAt: "2026-07-30T10:38:00Z" }, "2026-08-04");
  assert.ok(old.errors.some(e => e.includes("not from this run")));
});

test("published gate: a gate pointed at nothing is a config bug, not a silent pass", () => {
  const noPub = { sources: [{ id: "gated", pages: [{ bracket: "mplus", url: "https://example.com/dps", snapshot: "2026-08-04" }] }], specs: [] };
  const r = checkPublished(pubConfig, noPub, null, null, "2026-08-04");
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0], /none of its 1 registry pages carries a published field/);
  const badProbe = { requirements: [{ key: "x", published: { maxAgeDays: 9 }, date: { type: "metrics", source: "x" } }] };
  assert.match(checkPublished(badProbe, noPub, null, null, "2026-08-04").errors[0], /not pages-typed/);
  // Config problems recorded by the fetch step itself surface as errors too.
  const withProblems = checkPublished(pubConfig, pubData(), null,
    { ...pubEvidence(), problems: ["\"x\" page has no url to fetch"] }, "2026-08-04");
  assert.ok(withProblems.errors.some(e => e.includes("config problem recorded by the fetch step")));
});

test("published staleness is the heartbeat's half, with its own fingerprint key", () => {
  const cfg = { ...config, requirements: [...config.requirements, pubConfig.requirements[0]] };
  const data = (published) => ({ ...freshData(), sources: [...freshData().sources, pubData(published).sources[0]] });
  // 2 days old at a 9-day threshold: quiet.
  const quiet = checkFreshness(cfg, goodManifest(), data("2026-07-12"), "2026-07-14");
  assert.ok(!quiet.violations.some(v => v.includes("page self-date")));
  assert.ok(quiet.report.some(r => r.includes("gated published: 2026-07-12 (2d, max 9d)")), "the sweep reports even when quiet");
  // 10 days old: alarm, keyed distinctly from the snapshot-based age.
  const stale = checkFreshness(cfg, goodManifest(), data("2026-07-04"), "2026-07-14");
  assert.ok(stale.violations.some(v => v.includes("page self-date 2026-07-04 is 10 days old")));
  assert.ok(stale.fingerprint.split(",").includes("gated-published"));
  // A configured gate with no published field anywhere is a violation here too.
  const none = checkFreshness(cfg, goodManifest(), data(null), "2026-07-14");
  assert.ok(none.violations.some(v => v.includes("no page carries a published date")));
});

/* ---------- owner-accepted standing staleness (acceptedStale, owner decision 2026-10-06) ----------
   One dated acceptance per check: in force from `since` through `reviewBy` (UTC dates, both
   inclusive). While it is in force a STALE key is fingerprinted as `<key>.accepted`, which
   freshness.yml leaves out of its Monday reminder; the violation itself still prints. */

const ACCEPT = Object.freeze({ since: "2026-07-10", reason: "fixture: upstream wall", reviewBy: "2026-07-20" });
const alphaReq = config.requirements[0]; // pages-typed, max 4 days
const acceptWorld = (acceptedStale, extra = {}) =>
  ({ maxRunAgeHours: 36, requirements: [{ ...alphaReq, acceptedStale, ...extra }] });
const staleAlpha = () => freshData(["2026-07-01", "2026-07-01"]); // stale from 2026-07-06
// The heartbeat at its 19:23 UTC slot on a day whose nightly published, so run-age stays quiet.
const heartbeatOn = (cfg, day, data = staleAlpha()) =>
  checkFreshness(cfg, { run: day, startedAt: `${day}T10:41:00Z` }, data, `${day}T19:23:00Z`);
/* freshness.yml's new-key rule, mirrored: the previous fingerprint covers its own keys plus the
   accepted form of each plain key, and never the plain form of an accepted token. */
const newKeys = (prev, now) => {
  const keysOf = fp => (fp ?? "").split(",").filter(Boolean);
  const covered = new Set(keysOf(prev).flatMap(k => k.endsWith(ACCEPTED_SUFFIX) ? [k] : [k, k + ACCEPTED_SUFFIX]));
  return keysOf(now).filter(k => !covered.has(k));
};

test("acceptedStale: in force from since through reviewBy inclusive, still reported, fingerprinted as <key>.accepted", () => {
  const cfg = acceptWorld(ACCEPT);
  for (const day of [ACCEPT.since, "2026-07-15", ACCEPT.reviewBy]) {
    const r = heartbeatOn(cfg, day);
    assert.equal(r.fingerprint, "alpha.accepted", `${day}: ${r.violations.join("\n")}`);
    assert.ok(r.violations.some(v => /^alpha \(Alpha tiers\) is \d+ days stale — max 4d \[ACCEPTED until 2026-07-20, since 2026-07-10: fixture: upstream wall\]$/.test(v)),
      `${day}: the violation must still print, with its acceptance: ${r.violations.join("\n")}`);
    assert.ok(r.report.some(l => l.startsWith("alpha: 2026-07-01") && l.endsWith("— ACCEPTED until 2026-07-20")), r.report.join("\n"));
  }
  // Moving INTO acceptance is not news to the workflow…
  assert.deepEqual(newKeys("alpha", "alpha.accepted"), []);
  // …and an acceptance on file for a fresh key changes nothing but the report line.
  const fresh = heartbeatOn(cfg, "2026-07-15", freshData(["2026-07-15", "2026-07-15"]));
  assert.equal(fresh.fingerprint, "");
  assert.deepEqual(fresh.violations, []);
  assert.ok(fresh.report.some(l => l.endsWith("acceptedStale on file until 2026-07-20, unused today")), fresh.report.join("\n"));
});

test("acceptedStale: the day after reviewBy the plain key returns, and the workflow reads that as NEW", () => {
  const cfg = acceptWorld(ACCEPT);
  const lastDay = heartbeatOn(cfg, ACCEPT.reviewBy), lapsed = heartbeatOn(cfg, "2026-07-21");
  assert.equal(lastDay.fingerprint, "alpha.accepted");
  assert.equal(lapsed.fingerprint, "alpha");
  assert.ok(lapsed.violations.some(v => v.endsWith("[its acceptance LAPSED after 2026-07-20: fix the source, or renew acceptedStale with a new reviewBy and reason, or remove it]")),
    lapsed.violations.join("\n"));
  assert.ok(lapsed.report.some(l => l.endsWith("— acceptance LAPSED after 2026-07-20")), lapsed.report.join("\n"));
  // The lapse is news, so the new-key rule reds the first heartbeat after reviewBy…
  assert.deepEqual(newKeys(lastDay.fingerprint, lapsed.fingerprint), ["alpha"]);
  // …once. From the next day it is standing staleness again, which Mondays still red.
  assert.deepEqual(newKeys(lapsed.fingerprint, heartbeatOn(cfg, "2026-07-22").fingerprint), []);
  // Before since, nothing is accepted yet.
  const early = heartbeatOn(cfg, "2026-07-09");
  assert.equal(early.fingerprint, "alpha");
  assert.ok(early.violations.some(v => v.endsWith("[its acceptedStale takes effect 2026-07-10]")), early.violations.join("\n"));
  assert.ok(early.report.some(l => l.endsWith("— acceptance starts 2026-07-10")), early.report.join("\n"));
});

test("acceptedStale accepts staleness, never missing data", () => {
  const undated = { ...freshData(), sources: [{ id: "alpha", pages: [{ bracket: "raid" }, { bracket: "mplus" }] }] };
  const r = heartbeatOn(acceptWorld(ACCEPT), "2026-07-15", undated);
  assert.equal(r.fingerprint, "alpha");
  assert.ok(r.violations.includes("alpha: no dated state at all"), r.violations.join("\n"));
  assert.ok(r.report.some(l => l.endsWith("acceptedStale covers staleness, not missing data")), r.report.join("\n"));
  // Likewise a published gate with no self-date to read.
  const pubCfg = { maxRunAgeHours: 36, requirements: [{ ...pubConfig.requirements[0], published: { maxAgeDays: 9, acceptedStale: ACCEPT } }] };
  assert.equal(heartbeatOn(pubCfg, "2026-07-15", pubData(null, "2026-07-15")).fingerprint, "gated-published");
});

test("acceptedStale: the published-level entry accepts only <key>-published, the requirement-level one only <key>", () => {
  const gated = pubConfig.requirements[0];
  const pubLevel = { maxRunAgeHours: 36, requirements: [{ ...gated, published: { maxAgeDays: 9, acceptedStale: ACCEPT } }] };
  const reqLevel = { maxRunAgeHours: 36, requirements: [{ ...gated, acceptedStale: ACCEPT }] };
  const oldPage = pubData("2026-07-01", "2026-07-15"), oldBoth = pubData("2026-07-01", "2026-07-01");
  const r = heartbeatOn(pubLevel, "2026-07-15", oldPage);
  assert.equal(r.fingerprint, "gated-published.accepted");
  assert.ok(r.report.some(l => l.startsWith("gated published: 2026-07-01 (14d, max 9d)") && l.endsWith("— ACCEPTED until 2026-07-20")), r.report.join("\n"));
  assert.equal(heartbeatOn(pubLevel, "2026-07-15", oldBoth).fingerprint, "gated,gated-published.accepted");
  assert.equal(heartbeatOn(reqLevel, "2026-07-15", oldBoth).fingerprint, "gated-published,gated.accepted");
});

test("acceptedStale: pipeline keys can never be accepted", () => {
  // A missed nightly stays plain run-age with every source key accepted.
  const missed = checkFreshness(acceptWorld(ACCEPT), { run: "2026-07-01", startedAt: "2026-07-01T10:41:00Z" },
    staleAlpha(), "2026-07-15T19:23:00Z");
  assert.equal(missed.fingerprint, "alpha.accepted,run-age");
  // An entry whose key IS a pipeline key is malformed: it accepts nothing and reds on its own.
  for (const key of PIPELINE_KEYS) assert.match(acceptanceProblem(ACCEPT, key), /is a pipeline key, which can never be accepted/);
  const named = heartbeatOn({ maxRunAgeHours: 36, requirements: [{ ...alphaReq, key: "run-age", acceptedStale: ACCEPT }] }, "2026-07-15");
  assert.equal(named.fingerprint, "accepted-stale-invalid,run-age");
  // A configured key that merely ENDS in the suffix cannot pose as accepted either.
  const posing = heartbeatOn({ maxRunAgeHours: 36, requirements: [{ ...alphaReq, key: "alpha.accepted" }] }, "2026-07-15");
  assert.equal(posing.fingerprint, "accepted-stale-invalid,alpha.accepted");
  assert.ok(posing.violations.some(v => v.includes('the key "alpha.accepted" ends in ".accepted" without an acceptance')), posing.violations.join("\n"));
});

test("acceptedStale: a malformed entry accepts nothing and reds every day, even while its key is fresh", () => {
  const cases = [
    [[], /must be an object \{ since, reason, reviewBy \}, got \[\]/],
    ["until 2026-07-20", /must be an object/],
    [{ ...ACCEPT, since: "2026-7-10" }, /since must be a real YYYY-MM-DD date, got "2026-7-10"/],
    [{ ...ACCEPT, reviewBy: "2026-02-30" }, /reviewBy must be a real YYYY-MM-DD date, got "2026-02-30"/],
    [{ since: ACCEPT.since, reason: ACCEPT.reason }, /reviewBy must be a real YYYY-MM-DD date, got null/],
    [{ ...ACCEPT, reviewBy: "2026-07-09" }, /reviewBy 2026-07-09 is before since 2026-07-10/],
    [{ ...ACCEPT, reason: "   " }, /reason must be a non-empty string/],
    [{ since: ACCEPT.since, reviewBy: ACCEPT.reviewBy }, /reason must be a non-empty string/],
    [{ ...ACCEPT, until: "2026-08-01" }, /unknown field\(s\) until/],
  ];
  for (const [entry, why] of cases) {
    const label = JSON.stringify(entry);
    assert.match(acceptanceProblem(entry, "alpha") ?? "", why, label);
    assert.equal(heartbeatOn(acceptWorld(entry), "2026-07-15").fingerprint, "accepted-stale-invalid,alpha", `${label}: the stale key stays plain`);
    const fresh = heartbeatOn(acceptWorld(entry), "2026-07-15", freshData(["2026-07-15", "2026-07-15"]));
    assert.equal(fresh.fingerprint, "accepted-stale-invalid", `${label}: red even with nothing stale`);
    assert.ok(fresh.violations.some(v => v.startsWith('accepted-stale-invalid: acceptedStale for "alpha"')
      && v.endsWith("It accepts nothing until it is fixed in data/required-sources.json")), fresh.violations.join("\n"));
  }
  // The published-level entry is validated the same way, under its own key.
  const badPub = { maxRunAgeHours: 36, requirements: [{ ...pubConfig.requirements[0],
    published: { maxAgeDays: 9, acceptedStale: { ...ACCEPT, reviewBy: "soon" } } }] };
  const pub = heartbeatOn(badPub, "2026-07-15", pubData("2026-07-01", "2026-07-15"));
  assert.equal(pub.fingerprint, "accepted-stale-invalid,gated-published");
  assert.ok(pub.violations.some(v => v.includes('acceptedStale for "gated-published": reviewBy must be a real YYYY-MM-DD date, got "soon"')),
    pub.violations.join("\n"));
  // Not malformed: absent, null, and a one-day window.
  for (const entry of [undefined, null, ACCEPT, { ...ACCEPT, reviewBy: ACCEPT.since }]) {
    assert.equal(acceptanceProblem(entry, "alpha"), null, JSON.stringify(entry));
  }
});

test("acceptedStale: an entry anywhere but a requirement or its published block accepts nothing and reds", () => {
  // The two positions the heartbeat reads are not misplaced.
  assert.deepEqual(misplacedAcceptances(acceptWorld(ACCEPT)), []);
  assert.deepEqual(misplacedAcceptances({ requirements: [{ ...pubConfig.requirements[0], published: { maxAgeDays: 9, acceptedStale: ACCEPT } }] }), []);
  // The top level, a nested block and the official-notes section are read by nothing.
  const elsewhere = { maxRunAgeHours: 36, acceptedStale: ACCEPT,
    requirements: [{ ...alphaReq, date: { ...alphaReq.date, acceptedStale: ACCEPT } }],
    officialNotes: { acceptedStale: ACCEPT } };
  assert.deepEqual(misplacedAcceptances(elsewhere),
    ["acceptedStale", "requirements[0].date.acceptedStale", "officialNotes.acceptedStale"]);
  const stale = heartbeatOn(elsewhere, "2026-07-15");
  assert.equal(stale.fingerprint, "accepted-stale-invalid,alpha", "nothing was accepted, so the stale key stays plain");
  assert.equal(stale.violations.filter(v => v.startsWith("accepted-stale-invalid: ")).length, 3, stale.violations.join("\n"));
  assert.ok(stale.violations.includes("accepted-stale-invalid: officialNotes.acceptedStale is not read by the heartbeat, which reads acceptedStale only on requirements[] and requirements[].published, so it accepts nothing; move or remove it in data/required-sources.json"),
    stale.violations.join("\n"));
  assert.equal(heartbeatOn(elsewhere, "2026-07-15", freshData(["2026-07-15", "2026-07-15"])).fingerprint, "accepted-stale-invalid",
    "red even with nothing stale");
});

test("maxAgeDays null: no heartbeat age check, while the publish gate still holds the row to account", () => {
  /* wcl-live-raid and wcl-live-mplus since 2026-10-06: no sanctioned aggregate endpoint exists,
     so the retained values can only age. Null removes the daily age alarm and nothing else. */
  const cfg = { ...evConfig, requirements: [{ ...evConfig.requirements[0], maxAgeDays: null }] };
  const old = freshData(); old.specs[0].metrics[0].asOf = "2026-01-01";
  const hb = heartbeatOn(cfg, "2026-07-14", old);
  assert.equal(hb.fingerprint, "");
  assert.ok(!hb.report.some(l => l.startsWith("wclx")), hb.report.join("\n"));
  // A missing row, a success claim the stored date or the evidence cannot back, and the row floor all still fail.
  assert.ok(checkManifest(cfg, evManifest([]), old, "2026-07-14").errors.some(e => e.includes('required source "wclx" has no row')));
  assert.ok(checkManifest(cfg, evManifest([{ source: "wclx", result: "success" }]), old, "2026-07-14").errors
    .some(e => e.includes('"wclx" claims success but stored data is dated 2026-01-01')));
  assert.ok(checkManifest(cfg, evManifest([{ source: "wclx", result: "success" }]), freshData(), "2026-07-14", evidenceOf({})).errors
    .some(e => e.includes('"wclx" claims success') && e.includes("landed no data")));
  const empty = freshData(); empty.specs[0].metrics = [];
  assert.ok(checkManifest(cfg, evManifest([{ source: "wclx", result: "unreachable", detail: "no endpoint" }]), empty, "2026-07-14").errors
    .some(e => e.includes('data floor: "wclx" has 0 rows, below the 1 floor')));
  // An honest unreachable row over intact data still passes, degraded.
  const honest = checkManifest(cfg, evManifest([{ source: "wclx", result: "unreachable", detail: "no endpoint" }]), old, "2026-07-14", evidenceOf({}));
  assert.deepEqual(honest.errors, []);
  assert.ok(honest.degraded.some(d => d.startsWith("wclx: unreachable")));
});

test("the real contract: every acceptance is well-formed and reachable", async () => {
  /* Structure only. There is deliberately no date assertion: a lapsed acceptance is the
     heartbeat's news to deliver, and a date check here would red every nightly's Gate 1 instead. */
  const contract = JSON.parse(await readFile(new URL("../data/required-sources.json", import.meta.url), "utf8"));
  assert.deepEqual(misplacedAcceptances(contract), [], "acceptedStale is read only on requirements[] and requirements[].published");
  for (const req of contract.requirements) {
    assert.ok(!req.key.endsWith(ACCEPTED_SUFFIX) && !PIPELINE_KEYS.includes(req.key),
      `requirement key "${req.key}" collides with the heartbeat's own tokens`);
    for (const [key, entry, ageChecked] of [
      [req.key, req.acceptedStale, req.maxAgeDays != null && req.date != null],
      [`${req.key}-published`, req.published?.acceptedStale, req.published?.maxAgeDays != null && req.date?.type === "pages"],
    ]) {
      if (entry == null) continue;
      assert.equal(acceptanceProblem(entry, key), null, `${key}: ${acceptanceProblem(entry, key)}`);
      assert.ok(ageChecked, `${key} carries an acceptedStale that no heartbeat age check reads`);
    }
  }
  // Turning the age check off removes nothing else: the success-claim and floor teeth need both.
  for (const req of contract.requirements.filter(r => r.maxAgeDays === null && r.evidence)) {
    assert.ok(req.date && req.rows?.min > 0, `${req.key}: an evidence-gated requirement with no age check must keep its date probe and row floor`);
  }
});
