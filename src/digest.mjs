/* Per-run change digest (owner-requested 2026-07-17): compares two committed data
 * states through the SAME derivation the site uses (render.mjs buildPayload) and
 * emits a compact markdown summary that opens with whether a person has to act, then
 * the tier moves (consensus, our forecast,
 * and each tier-list source), creator-video activity (distilled / skipped /
 * queued, from the pending-transcripts queue diff), new creator takes/meta
 * notes, official-note revisions, new patch-feed entries (each labelled live or PTR by its
 * realm), writeup-verdict changes, saved takes whose sentiment changed, the open cycle's
 * writeup and take coverage, the run's health line from the manifest, any skill log nearing the
 * Read tool's size gate, and the home page once it nears its size limit.
 *
 * The publish job posts this as a comment on the pinned "Nightly digest" issue;
 * GitHub's own notification mail delivers it to the subscribed owner. Deterministic,
 * no AI, no credentials beyond the workflow's GITHUB_TOKEN.
 *
 * Usage: node src/digest.mjs <oldRev> <newRev>     (e.g. HEAD^ HEAD)
 *        node src/digest.mjs --daily <receipts.ndjson>   (publish only)
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildPayload, buildRealmOf, feedEntryLabel, hasForecast } from "./render.mjs";
import { OFFICIAL_NOTE_SOURCES, noteUrl } from "./official-notes.mjs";
import { LOG_WARN_BYTES, READ_GATE_BYTES, oversizedLogsAt, skillOf } from "./check-skill-logs.mjs";
import { homePageKiBAt, pageWeightWarning } from "./page-weight.mjs";
import { cycleCoverage, coverageDelta } from "./coverage.mjs";
import { digestMarker, digestWindow } from "./refresh-history.mjs";

const keyOf = s => `${s.class}|${s.spec}`;
const TIER_LABEL = { raid: "Raid", mplus: "M+" };
/* The forum TOPIC a feed entry cites (host + topic id), for the identity key below.
   Discourse paths are /t/<slug>/<id>[/<post>] or /t/<id>[/<post>]. */
export function forumTopicOf(url) {
  let u;
  try { u = new URL(url); } catch { return ""; }
  const segs = u.pathname.split("/"), t = segs.indexOf("t");
  const id = t < 0 ? null : /^\d+$/.test(segs[t + 1] ?? "") ? segs[t + 1] : segs[t + 2];
  return /^\d+$/.test(id ?? "") ? `${u.host}/t/${id}` : `${u.host}${u.pathname}`;
}

/* ---------- pure diff helpers (unit-tested) ---------- */

/* The patch the forecast column names, derived from the payload exactly as the page's
   FC_PATCH is (tracker-disclosures.js): the frozen record's patch while it is the column, else the
   open cycle's, else the season after the live one. The digest said "our 12.1" as a literal
   until 2026-12-05, so the 12.2 cycle's first moves were mailed as 12.1 forecast moves. */
export function forecastPatchOf(payload) {
  const meta = payload?.meta ?? {};
  if (meta.frozenForecast?.declaredPhase) return String(meta.frozenForecast.declaredPhase).split("-")[0];
  const ph = meta.phases ?? {};
  if (ph.ptr) return String(ph.ptr.label ?? ph.ptr.marker ?? "").replace(/\s+PTR$/i, "");
  const order = ph.seasonOrder ?? [];
  const next = order[order.indexOf(ph.liveSeason) + 1];
  return ph.seasonLabels?.[next] ?? ph.liveLabel ?? null;
}

/* Tier movements across both brackets for consensus, projection, and every
   tier-list source. Old/new are buildPayload outputs. */
export function tierMoves(oldPayload, newPayload) {
  const oldBy = new Map(oldPayload.specs.map(s => [keyOf(s), s]));
  const srcNames = new Map((newPayload.sources ?? []).filter(s => s.kind === "tier-list").map(s => [s.id, s.name]));
  const ours = ["our", forecastPatchOf(newPayload)].filter(Boolean).join(" ");
  const moves = [];
  for (const s of newPayload.specs) {
    const o = oldBy.get(keyOf(s));
    if (!o) continue;
    const parts = [];
    for (const b of ["raid", "mplus"]) {
      const ct = t => t?.tier ?? null;
      if (ct(o.consensus?.[b]) !== ct(s.consensus?.[b]) && (ct(o.consensus?.[b]) || ct(s.consensus?.[b])))
        parts.push(`consensus ${TIER_LABEL[b]} ${ct(o.consensus?.[b]) ?? "—"} → ${ct(s.consensus?.[b]) ?? "—"}`);
      // The page prints no letter where the forecast has nothing to go on, so neither does this.
      const fc = p => hasForecast(p) ? p.tier : null;
      if (fc(o.projection?.[b]) !== fc(s.projection?.[b]))
        parts.push(`${ours} ${TIER_LABEL[b]} ${fc(o.projection?.[b]) ?? "no read"} → ${fc(s.projection?.[b]) ?? "no read"}`);
      for (const [id, name] of srcNames) {
        const ov = o.ratings?.[b]?.[id] ?? null, nv = s.ratings?.[b]?.[id] ?? null;
        if (ov !== nv && (ov || nv)) parts.push(`${name} ${TIER_LABEL[b]} ${ov ?? "—"} → ${nv ?? "—"}`);
      }
    }
    if (parts.length) moves.push({ spec: `${s.spec} ${s.class}`, parts });
  }
  return moves;
}

/* Entries present in `now` but not in `was`, by an identity function. */
export function newEntries(was, now, identity) {
  const seen = new Set((was ?? []).map(identity));
  return (now ?? []).filter(e => !seen.has(identity(e)));
}

export function verdictChanges(oldPayload, newPayload) {
  const oldBy = new Map(oldPayload.specs.map(s => [keyOf(s), s]));
  const out = [];
  for (const s of newPayload.specs) {
    const o = oldBy.get(keyOf(s));
    const ov = o?.ptr?.verdict ?? null, nv = s.ptr?.verdict ?? null;
    if (o && ov !== nv) out.push(`${s.spec} ${s.class}: ${ov ?? "no writeup"} → ${nv ?? "no writeup"}`);
  }
  return out;
}

/* A saved take or meta read whose sentiment changed (2026-12-21). The forecast reads the
   sentiment, but a take's identity is its author, spec and video, so an edit from buff to
   nerf was not a new entry and no night's digest said so. One video can carry two claims
   about a spec: those pair by their text first, then in file order. */
export function sentimentChanges(oldPayload, newPayload) {
  const out = [];
  for (const [lane, text] of [["takes", "claim"], ["metaNotes", "note"]]) {
    const id = t => [t.creator, t.class, t.spec, t.url ?? `${t.sourceLabel}|${t.date}`].join("|");
    const was = new Map();
    for (const t of oldPayload.creatorTakes?.[lane] ?? []) was.set(id(t), [...(was.get(id(t)) ?? []), t]);
    const now = (newPayload.creatorTakes?.[lane] ?? []).filter(t => was.has(id(t)));
    const pair = (t, match) => {
      const group = was.get(id(t)), at = group.findIndex(match);
      return at < 0 ? null : group.splice(at, 1)[0];
    };
    const same = new Map(now.map(t => [t, pair(t, o => o[text] === t[text])]));
    for (const t of now) {
      const before = same.get(t) ?? pair(t, () => true);
      if (before && !t.superseded && before.sentiment !== t.sentiment)
        out.push({ ...t, text: t[text], before: before.sentiment });
    }
  }
  return out;
}

/* Compare published summaries by their receipt identity, not post version or
   checkedAt: editing an unrelated section must not announce every note again.
   Keep the full ledger outside the browser payload so removed summaries still
   have their previous text and attribution in the digest. */
export function officialNoteChanges(oldLedger, newLedger, sources = OFFICIAL_NOTE_SOURCES) {
  const summaries = ledger => {
    const rows = new Map();
    for (const config of sources) {
      const source = ledger?.sources?.[config.id];
      for (const post of source?.posts ?? []) {
        for (const section of post.sections ?? []) {
          if (section.resolution?.disposition !== "applied") continue;
          const texts = source.era === "ptr"
            ? (section.resolution.notes ?? []).map(n => ({ specKey: n.specKey, summary: n.summary }))
            : (section.resolution.references ?? []).map(r => ({ date: r.date, summary: r.highlight }));
          if (!texts.length) continue;
          // Sorting a copy avoids treating a reordered receipt as a changed summary.
          texts.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
          rows.set(`${config.id}|${section.id}`, { patch: source.patch, era: source.era, mode: config.mode,
            date: section.date, class: section.class, specKeys: [...(section.specKeys ?? [])].sort(),
            category: section.category, sha256: section.sha256, texts,
            url: source.topicId === config.topicId ? noteUrl(config, post.postNumber)
              : `https://us.forums.blizzard.com/en/wow/t/${source.topicId}/${post.postNumber}` });
        }
      }
    }
    return rows;
  };
  const was = summaries(oldLedger), now = summaries(newLedger), changes = [];
  for (const [id, entry] of now) {
    const before = was.get(id);
    if (!before) changes.push({ kind: "added", ...entry });
    else if (JSON.stringify(before) !== JSON.stringify(entry)) changes.push({ kind: "edited", ...entry, before });
  }
  for (const [id, entry] of was) if (!now.has(id)) changes.push({ kind: "removed", ...entry });
  return changes.sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url) || a.class.localeCompare(b.class));
}

const cap = (arr, n, line) => arr.slice(0, n).map(line).concat(arr.length > n ? [`- …and ${arr.length - n} more`] : []);

/* Video-lane activity from the pending-transcripts queue diff. A video that left
   the queue was either distilled (some new take/metaNote cites its id) or
   transcript-verified out of scope; a video that entered it waits for the next
   deterministic transcript run. Queue files may be null at revs predating the lane.
   Callers must pass the UNFILTERED new take/note lists: a take superseded in the
   same run still proves its video was distilled. Id extraction covers every URL
   shape the validator's TAKE_HOSTS allowlist admits (youtu.be/<id> plus
   youtube.com watch?v= / embed / shorts / live). */
const videoId = url => {
  const m = String(url ?? "").match(/youtu\.be\/([\w-]+)/) ??
    String(url ?? "").match(/[?&]v=([\w-]+)/) ??
    String(url ?? "").match(/\/(?:embed|shorts|live)\/([\w-]+)/);
  return m ? m[1] : null;
};
export function videoActivity(oldPending, newPending, newTakes, newNotes) {
  const oldVids = oldPending?.videos ?? [], newVids = newPending?.videos ?? [];
  const queued = newEntries(oldVids, newVids, v => v.id);
  const cleared = newEntries(newVids, oldVids, v => v.id);
  const citedIds = new Set();
  for (const e of [...(newTakes ?? []), ...(newNotes ?? [])]) {
    const id = videoId(e.url);
    if (id) citedIds.add(id);
  }
  return {
    distilled: cleared.filter(v => citedIds.has(v.id)),
    skipped: cleared.filter(v => !citedIds.has(v.id)),
    queued,
    waiting: newVids.filter(v => !queued.some(q => q.id === v.id)),
  };
}

/* The digest is the ONE place third-party text reaches a rendered surface without an
   escaper: YouTube video titles, creator names and take/note claims all originate outside
   this repo and land in a GitHub comment that renders Markdown. A title containing
   `[x](javascript:…)` becomes a link, and an embedded newline breaks out of its bullet and
   can forge new sections (audit 2026-07-24, S1). Collapse whitespace, then escape the
   Markdown control set. Link targets go through link() below instead.
   A backslash cannot stop what GitHub does to the RENDERED text: `\@name` still mentions
   and notifies that account, and `\#7` still links issue 7 (both measured through the
   Markdown API, 2026-10-04). The public digest notified real accounts named in a video
   title that way (audit 2026-10-04, F23), so `@`, and `#` before a digit, take a
   zero-width space, which no mention or reference pattern matches across. `<` joins the
   escape set because a title could otherwise open raw HTML (an `<img>` loads an outside
   image into the issue). `&` joined it because `&commat;name` renders as a mention
   (audit 2026-12-21, C1). */
const md = s => String(s ?? "")
  .replace(/\s*\n\s*/g, " ")
  .replace(/([\\`*_[\]()#<>|!~&])/g, "\\$1")
  .replace(/@|#(?=\d)/g, "$&\u200B")
  .trim();

/* A Markdown link to a saved address. Validation checks that the address is https on an
   approved host, not what follows: one ending `) @name ![i](https://…) (` passed, closed the
   link here and put a live mention and an outside image in the public issue (audit
   2026-12-21, C1). The parsed address has no spaces, and anything else outside the plain URL
   characters is percent-encoded, which every link we store comes through unchanged. An
   address that does not parse as https leaves the words with no link. */
const link = (text, address) => {
  let url;
  try { url = new URL(address); } catch { return text; }
  if (url.protocol !== "https:") return text;
  return `[${text}](${url.href.replace(/[^\w:/?#&=%.~+,;@-]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"))})`;
};

/* Current writeups, bracket-scoped takes and set reviews for the open cycle.
   The digest reports which specs gained or lost coverage in the selected interval.
   This is the computed line audit 2026-07-24 D12 asked for. It replaced two hand-kept
   counts in CLAUDE.md on 2026-12-07 (owner decision), after a nightly that moved one of
   them failed publish on the test that pinned the prose (src/coverage.mjs has the record).
   The cycle is read from the NEW payload's own phases, like forecastPatchOf, so between
   cycles, and for a payload with no phase information, there is no line: null. A list
   that moved names the specs that moved; an unmoved list of six or fewer is named in
   full; a longer one is a count, and `npm run coverage` prints the names. */
const COVERAGE_NAMED_MAX = 6;
export function coverageLine(oldPayload, newPayload) {
  // `?? null`, never undefined: an absent argument would fall back to the code's own PHASES
  // and report the real cycle for a payload that carries no phase information.
  const phases = newPayload?.meta?.phases ?? null;
  const now = cycleCoverage(newPayload?.specs ?? [], newPayload?.creatorTakes?.takes, phases);
  if (!now.cycle) return null;
  const delta = coverageDelta(
    cycleCoverage(oldPayload?.specs ?? [], oldPayload?.creatorTakes?.takes, phases), now);
  const part = (key, what) => {
    const list = now[key], d = delta?.[key];
    const notes = [];
    if (d && (d.covered.length || d.uncovered.length)) {
      notes.push(`was ${d.was}`);
      if (d.covered.length) notes.push(`now covered: ${d.covered.map(md).join(", ")}`);
      if (d.uncovered.length) notes.push(`no longer covered: ${d.uncovered.map(md).join(", ")}`);
    } else if (list.length && list.length <= COVERAGE_NAMED_MAX) {
      notes.push(list.map(md).join(", "));
    }
    return `${list.length} ${what}${notes.length ? ` (${notes.join("; ")})` : ""}`;
  };
  return `_${md(now.cycle)} coverage across ${now.total} spec${now.total === 1 ? "" : "s"} · ${part("noWriteup", "with no writeup")} · ` +
    `${part("noRaidTake", "with no raid-scoped take")} · ${part("noMplusTake", "with no M+-scoped take")} · ` +
    `${part("noSetReview", "with no set review")}. Writeups and takes must be current after tuning. ` +
    "`npm run coverage` lists every gap._";
}

/* The open-bug receipt (2026-12-08). ptr-watch compares the open known bugs with every
   post it logs and records how far it got in known-bugs.json `checkedThrough`. Until then
   the only trace of that step was a line in a skill log when a bug closed, so a night that
   skipped it and a night that found nothing looked the same. A feed entry counts for a bug
   when it is in the bug's realm (and, on the PTR, its patch) and dated on or after the
   report. One line: how many are open and through which date they were compared, or, when
   an entry that could hold a fix is newer than the check, which entries are still owed. */
export function bugCheckLine(payload) {
  const open = (payload?.knownBugs ?? []).filter(b => b.status === "open");
  if (!open.length) return null;
  const through = payload?.knownBugsChecked ?? null;
  const couldFix = e => open.some(b => buildRealmOf(e) === b.realm && (b.realm !== "ptr" || e.patch === b.patch) && e.date >= b.reported);
  const owed = (payload?.ptrBuilds?.builds ?? []).filter(e => (through === null || e.date > through) && couldFix(e));
  const n = `${open.length} open known bug${open.length === 1 ? "" : "s"}`;
  if (owed.length) {
    return `**Open bugs not compared with ${owed.length === 1 ? "a newer post" : `${owed.length} newer posts`}:** ${n}, ` +
      `${through ? `last compared with the patch feed through ${md(through)}` : "never compared with the patch feed"}; ` +
      `still owed: ${owed.slice(0, 4).map(e => `${md(e.date)} ${feedEntryLabel(e)}`).join(" · ")}${owed.length > 4 ? ` · and ${owed.length - 4} more` : ""}. ` +
      `A bug listed as open may be fixed already (ptr-watch step 3e).`;
  }
  return through ? `_Known bugs: ${n}, compared with the patch feed through ${md(through)}; none is listed there as fixed._` : null;
}

const brief = text => { const flat = String(text ?? "").replace(/\s+/g, " ").trim(); return md(flat.slice(0, 240)) + (flat.length > 240 ? "…" : ""); };

/* What a person has to act on (2026-12-25, audit F3). The digest used to open with commit
   hashes, and a source that had just broken was one name among about 14 that never answer at
   night, so nothing said whether to read on. Two kinds count: a source that worked in the last
   delivered run and not in this one, and whatever the run left for a person. The first needs
   both manifests. The second is read from the words the runs use for it ("a lead for a human",
   "flagged for the owner", "opening a cycle is an owner action"): over the 90 runs to
   2026-12-25 they matched real requests only, and each is named with where the run wrote it. A source that was already
   failing is not repeated here; the health line at the end lists it. */
const FAILED = { partial: "only part of it could be used", unreachable: "it could not be reached", blocked: "the site refused the read",
  parse_error: "its answer could not be read", skipped: "the run did not try it" };
const LEFT = [
  // [name on the first line, the words, whether every match is its own item]
  ["the transcript API key", /TRANSCRIPT API KEY problem/i],
  ["a video request to review", /\breview-required\b/i],
  ["a dead invite", /\bdead (?:\w+ )?invites?\b|\binvites? (?:is |are |looks? )?(?:dead|expired)\b/i],
  ["a note for a person", /\b(?:for|needs?) (?:an? |the )?(?:human|person|owner|Riley)\b|\bowner (?:action|step)\b|\b(?:human|person|owner|Riley) (?:must|should|has to|needs to)\b/i, true],
];
const NONE_LEFT = /\b(?:no|nothing|none|0|without)\s+(?:[\w-]+\s+){0,3}$/i; // "nothing was left for a person"
export function needsYou({ manifest, oldManifest = null, skillLogs = [], homePageKiB = null }) {
  const sentences = t => String(t ?? "").split(/(?<=[.;])\s+/);
  const items = [], rows = manifest?.sources ?? [];
  if (!manifest) items.push({ name: "the run record", why: "it could not be read, so nothing is known about the sources." });
  const was = new Map((oldManifest?.sources ?? []).map(r => [r.source, r.result]));
  const failed = rows.filter(r => r.result && r.result !== "success");
  if (!oldManifest && failed.length) items.push({ name: "the source list", why: "there is no earlier run to compare with, so read the health line at the end." });
  // Warcraft Logs is 320 or 360 separate reads. When one or two are bad and the rest landed, nobody can act on it.
  const fewBadCuts = r => r.result === "partial" && r.source.startsWith("wcl-leaderboard-") && r.newAsOf > r.previousAsOf;
  for (const r of failed.filter(r => was.get(r.source) === "success" && !fewBadCuts(r)))
    items.push({ name: md(r.source), why: `it worked in the last run and not in this one: ${FAILED[r.result] ?? md(r.result)}.${r.detail ? ` ${brief(String(r.detail).split(/(?<=\.)\s/)[0])}` : ""}` });
  if (manifest?.anomalyAckProposal) items.push({ name: "a large change to check", why: brief(manifest.anomalyAckProposal) });
  // check-refresh has a run put the old label back and record the row partial with the season the page shows.
  for (const r of rows.filter(r => r.result === "partial")) {
    const held = sentences(r.detail).find(t => /\bseason label|\bshows (?:season|s\d)/i.test(t));
    if (held) items.push({ name: `the season label of ${md(r.source)}`, why: brief(held) });
  }
  const texts = [["summary", manifest?.summary], ...rows.map(r => [r.source, r.detail]), ...Object.entries(manifest?.runNotes ?? {}).flatMap(([skill, notes]) => [notes].flat().map(n => [skill, n]))];
  const from = new Map(); // sentence -> where it was written, first place only
  for (const [where, text] of texts) for (const t of sentences(text)) if (!from.has(t)) from.set(t, where);
  for (const [name, words, every] of LEFT) {
    const hits = [...from.keys()].filter(t => { const m = words.exec(t); return m && !NONE_LEFT.test(t.slice(0, m.index)); });
    items.push(...(every ? hits : hits.slice(0, 1)).map(t => ({ name, why: `${md(from.get(t))}: ${brief(t)}` })));
  }
  if (skillLogs?.length) items.push({ name: "skill logs to shorten", why: "see the size line below." });
  if (pageWeightWarning(homePageKiB)) items.push({ name: "the home page's size", why: "see the size line below." });
  return items;
}

export function digestMarkdown({ oldPayload, newPayload, manifest, oldManifest = null, runUrl, oldPending = null, newPending = null, noteSources = OFFICIAL_NOTE_SOURCES, skillLogs = [], homePageKiB = null, daily = null }) {
  // A Discord take (via "discord", 2026-12-06) has no url: its label, date and claim identify it.
  const takeId = t => `${t.creator}|${t.spec}|${t.url ?? `${t.sourceLabel}|${t.date}|${t.claim}`}`;
  const noteId = n => `${n.creator}|${n.spec}|${n.patchContext}|${n.url}`;
  /* A post number is unique only WITHIN its topic. Every live "Class Tuning Incoming" pass is
     post 1 of its own topic, so keyed on the number alone each new pass matched the first
     one ever logged and was never announced (2026-09-26 review). Topic + post number is
     unique; an entry without a post number keeps the date|label key. */
  const buildId = b => b.forumPostNumber != null
    ? `${forumTopicOf(b.forumUrl)}#${b.forumPostNumber}` : `${b.date}|${b.label}`;
  const moves = tierMoves(oldPayload, newPayload);
  const takesAll = newEntries(oldPayload.creatorTakes?.takes, newPayload.creatorTakes?.takes, takeId);
  const notesAll = newEntries(oldPayload.creatorTakes?.metaNotes, newPayload.creatorTakes?.metaNotes, noteId);
  const takes = takesAll.filter(t => !t.superseded);
  // Known bugs (2026-12-06): a new entry, or one whose status changed (open -> fixed).
  const bugs = newEntries(oldPayload.knownBugs, newPayload.knownBugs, b => `${b.id}|${b.status}`);
  const notes = notesAll.filter(n => !n.superseded);
  const builds = newEntries(oldPayload.ptrBuilds?.builds, newPayload.ptrBuilds?.builds, buildId);
  const verdicts = verdictChanges(oldPayload, newPayload);
  const flips = sentimentChanges(oldPayload, newPayload);
  const officialChanges = officialNoteChanges(oldPayload.officialNotesLedger, newPayload.officialNotesLedger, noteSources);

  const lines = [];
  // The marker is the delivery receipt and has to be the comment's first line. It is not shown.
  if (daily) lines.push(digestMarker(daily.head), "");
  const asks = needsYou({ manifest, oldManifest, skillLogs, homePageKiB });
  lines.push(`**Needs you: ${[...new Set(asks.map(a => a.name))].join(", ") || "nothing"}.**`, ...asks.map(a => `- **${a.name}**: ${a.why}`), "");
  if (manifest?.summary) lines.push(`> ${md(manifest.summary)}`);
  if (runUrl) lines.push(`> ${link("workflow run", runUrl)}`);
  lines.push("");
  if (daily) lines.push(`Net changes since ${daily.bootstrap ? "the initial baseline" : "the last delivered digest"}, desktop updates included:`, "");

  if (moves.length) {
    lines.push(`**Tier moves (${moves.length} spec${moves.length === 1 ? "" : "s"}):**`);
    lines.push(...cap(moves, 14, m => `- **${m.spec}** — ${m.parts.join(" · ")}`), "");
  }
  if (builds.length) {
    // Each entry names its own realm and kind (feedEntryLabel): between cycles nearly every
    // entry is a LIVE hotfix round or tuning pass, which this heading announced as a PTR build.
    lines.push(`**New patch-feed ${builds.length === 1 ? "entry" : "entries"}:**`);
    lines.push(...builds.map(b => `- ${b.date} — ${feedEntryLabel(b)} — ${md(b.label)}${b.forumUrl ? ` (${link("notes", b.forumUrl)})` : ""}`), "");
  }
  if (officialChanges.length) {
    lines.push(`**Official-note changes (${officialChanges.length}):**`);
    const summaries = entry => brief(entry.texts.map(t => t.specKey ? `${t.specKey.split("|").reverse().join(" ")}: ${t.summary}` : t.summary).join(" · "));
    lines.push(...cap(officialChanges, 12, change => {
      const label = { added: "Added", edited: "Edited", removed: "Removed" }[change.kind];
      const text = change.kind === "edited"
        ? JSON.stringify(change.before.texts) === JSON.stringify(change.texts)
          ? `${summaries(change)} (official section revised; tracked summary unchanged)`
          : `Previously: ${summaries(change.before)} → Now: ${summaries(change)}`
        : `${change.kind === "removed" ? "Previous tracked summary: " : ""}${summaries(change)}`;
      // A compilation-mode source is the expansion-wide live hotfix thread; its `patch` is an
      // identity field, not a label, and would misname every later patch's hotfixes.
      const where = change.mode === "compilation" ? "Midnight live hotfixes"
        : `${md(change.patch)} ${change.era === "ptr" ? "PTR preview" : "live"}`;
      return `- ${label} — **${md(change.class)}** (${where}, ${md(change.date)}, ${md(change.category)}) — ${text} — ${link("Blizzard notes", change.url)}`;
    }), "");
  }
  if (verdicts.length) lines.push(`**Writeup verdicts:**`, ...verdicts.map(v => `- ${v}`), "");
  if (flips.length) {
    lines.push(`**Saved takes with a changed sentiment (${flips.length}):**`);
    lines.push(...cap(flips, 12, t => `- **${md(t.creator)}** on ${md(t.spec)} ${md(t.class)}: ${md(t.before)} → ${md(t.sentiment)} — ${md(t.text).slice(0, 140)}`), "");
  }
  const vids = videoActivity(oldPending, newPending, takesAll, notesAll);
  const watch = v => link("watch", `https://youtu.be/${v.id}`);
  if (vids.distilled.length || vids.skipped.length || vids.queued.length || vids.waiting.length) {
    lines.push(`**Creator videos:**`);
    lines.push(...vids.distilled.map(v => `- Distilled — takes below: **${md(v.creator)}** — “${md(v.title)}” (${watch(v)})`));
    lines.push(...vids.skipped.map(v => `- Checked & skipped — transcript verified out of scope, no PvE tier/meta content: **${md(v.creator)}** — “${md(v.title)}” (${watch(v)})`));
    lines.push(...vids.queued.map(v => `- Queued for the next transcript run: **${md(v.creator)}** — “${md(v.title)}” (${v.published ? `published ${md(v.published)}, ` : ""}${watch(v)})`));
    if (vids.waiting.length) lines.push(`- Still waiting in the queue: ${vids.waiting.map(v => `**${md(v.creator)}** “${md(v.title)}”`).join(" · ")}`);
    lines.push("");
  }
  if (takes.length) {
    lines.push(`**New creator takes (${takes.length}):**`);
    // Every one is printed (2026-12-25): nobody else reads them, and a hidden one can move a forecast.
    lines.push(...takes.map(t => `- **${md(t.creator)}** on ${md(t.spec)} ${md(t.class)} (${md(t.sentiment)}): ${md(t.claim).slice(0, 140)}${t.url ? ` — ${link("watch", t.url)}` : t.sourceLabel ? ` — ${md(t.sourceLabel)}` : ""}`), "");
  }
  if (bugs.length) {
    lines.push(`**Known bugs, new or fixed (${bugs.length}):**`);
    lines.push(...cap(bugs, 10, b => `- ${b.status === "fixed" ? `Fixed ${md(b.fixed)}` : "New"} — **${md(b.spec ?? "all specs")} ${md(b.class)}** (${md(b.realm)} ${md(b.patch)}): ${md(b.title).slice(0, 140)}`), "");
  }
  if (notes.length) {
    lines.push(`**New meta-outlook notes (${notes.length}):**`);
    lines.push(...notes.map(n => `- **${md(n.creator)}** on ${md(n.spec)} ${md(n.class)} (${md(n.sentiment)}, ${md(n.patchContext)}): ${md(n.note).slice(0, 120)}`), "");
  }
  const videoChange = vids.distilled.length || vids.skipped.length || vids.queued.length;
  // Row names are written by the refresh agent, and a row matching no requirement is only a
  // note in check-refresh, so they are escaped like any other outside text (F23).
  const degraded = (manifest?.sources ?? []).filter(r => r.result && r.result !== "success");
  if (!moves.length && !takes.length && !notes.length && !bugs.length && !builds.length && !verdicts.length && !flips.length && !officialChanges.length && !videoChange) {
    // "Every source re-verified fresh" was emitted on ANY no-change run, including one
    // where nothing arrived at all — the most comforting possible wording for the least
    // healthy possible night (audit 2026-07-24, A4). Say which it actually was.
    lines.push(daily ? "No net tier, tuning, creator, writeup or bug changes in this interval." : degraded.length
      ? `Quiet run — but ${degraded.length} of ${manifest.sources.length} source${degraded.length === 1 ? " was" : "s were"} degraded this run (named at the end). The tracker did not move because that data did not arrive, not because the field is stable.`
      : "Quiet run: every source re-verified fresh — no tier moves, no new takes, no new builds. (That's honest stability, not a stuck pipeline.)");
  }
  const coverage = coverageLine(oldPayload, newPayload);
  if (coverage) lines.push(coverage, "");
  const bugCheck = bugCheckLine(newPayload);
  if (bugCheck) lines.push(bugCheck, "");
  // A skill log past the warning line (check-skill-logs.mjs) is otherwise only a ::warning::
  // annotation nobody reads, and agents prune only when a run happens to notice the size (the
  // 2026-09-30 nightly found two logs within 25 KB of the gate), so the owner sees it here
  // every night until it is pruned (audit 2026-10-04, F11).
  const kb = bytes => `${Math.round(bytes / 1000)} KB`;
  if (skillLogs?.length) lines.push(`_Skill logs past the ${kb(LOG_WARN_BYTES)} warning line: ${skillLogs.map(l => `${md(skillOf(l.file))} ${kb(l.bytes)}`).join(", ")}. A Read returns nothing over ${kb(READ_GATE_BYTES)}, so in a local run (a nightly cannot commit the skill files) move any lesson that lives only in old entries into reference/ and its rule into SKILL.md in one line, then prune each to its newest ~20 entries._`);
  const weight = pageWeightWarning(homePageKiB);
  if (weight) lines.push("", weight);
  // Commit titles, hashes and the sources that are down every night come last.
  if (daily) lines.push("", `**Desktop updates** (commits ${daily.base.slice(0, 7)} → ${daily.head.slice(0, 7)})`,
    ...(daily.locals.length
      ? cap(daily.locals, 8, run => `- ${md(run.subject.slice(0, 200))} (\`${run.sha.slice(0, 7)}\`)`)
      : ["No desktop data commits in this interval."]));
  if (degraded.length) lines.push("", `_${daily ? "Nightly health" : "Health"}: ${degraded.length} source${degraded.length === 1 ? "" : "s"} degraded (${degraded.map(r => md(r.source)).join(", ")}) — details in the run manifest._`);
  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return daily ? fitComment(text, daily) : text;
}

/* GitHub refuses a comment over 65,536 characters. Every opinion is printed since 2026-12-25, and a busy
   week that no digest reached is longer than that. A refused digest moves no receipt, so the next one
   would cover more days still, and the mail would stop for good. The receipt and "Needs you" come first. */
export const COMMENT_LIMIT = 65_000;
const fitComment = (text, { base, head }) => text.length <= COMMENT_LIMIT ? text
  : `${text.slice(0, COMMENT_LIMIT - 200).replace(/\n[^\n]*$/, "")}\n\n_Cut here: GitHub takes no longer comment. All of it: \`node src/digest.mjs ${base.slice(0, 7)} ${head.slice(0, 7)}\`_`;

/* ---------- rev loading (main only — git is the data source) ---------- */

const showJson = (rev, file) => JSON.parse(execFileSync("git", ["show", `${rev}:data/${file}`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 }));

/* Same read, but tolerant of the file not existing at that rev — for artifacts that entered
   the tree partway through the history the digest is asked to diff. */
const showJsonSoft = (rev, file) => { try { return showJson(rev, file); } catch { return null; } };

/* The newest frozen forecast artifact AT THAT REV, mirroring loadData's selection. Without
   it the digest builds payloads whose forecast column is the LIVE recomputation, and every
   post-flip digest would narrate "our 12.1" moves on a lane the published page no longer
   renders (measured: 0/80 divergence once the artifact is passed; the whole gap was this).
   Absent dir/file → null, exactly like loadData. */
const frozenForecastAt = rev => {
  try {
    const names = execFileSync("git", ["ls-tree", "--name-only", rev, "data/forecasts/"], { encoding: "utf8" })
      .split("\n").map(l => l.trim()).filter(l => /frozen-\d{4}-\d{2}-\d{2}\.json$/.test(l)).sort();
    const newest = names.at(-1);
    return newest ? JSON.parse(execFileSync("git", ["show", `${rev}:${newest}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })) : null;
  } catch { return null; }
};

export function payloadAt(rev) {
  const data = {
    specs: showJson(rev, "specs.json"), sources: showJson(rev, "sources.json"),
    scales: showJson(rev, "scales.json"), community: null,
    ptrBuilds: showJson(rev, "ptr-builds.json"), creatorTakes: showJson(rev, "creator-takes.json"),
    historySnapshot: null, historySnapshots: [],
    frozenForecast: frozenForecastAt(rev),
    /* The frozen lane, without which this payload's consensus is composed of DIFFERENT
       sources than the published page's. An outlet that has moved to the next season leaves
       consensusFor unless its final live-season letters are restored from here — so while
       any outlet is season-ahead (icyveins and wowhead both are, 2026-08-14) the digest was
       narrating raid consensus off 1-2 sources where the site publishes 3-4, and every
       resulting delta was an artifact of the omission. loadData passes this to buildPayload;
       payloadAt is the one caller that hand-assembles the shape, and it forgot. Soft-read:
       season-final.json only entered the tree 2026-08-09. (audit 2026-08-14) */
    seasonFinal: showJsonSoft(rev, "season-final.json"),
    officialNotes: showJsonSoft(rev, "official-notes.json"),
    // Soft-read: known-bugs.json entered the tree 2026-12-06, and older revs have none.
    knownBugs: showJsonSoft(rev, "known-bugs.json"),
  };
  // Analytical-only receipt data: buildPayload's public view intentionally omits
  // section hashes and applied live references, which a revision diff needs.
  // `knownBugsChecked` is the same kind of receipt: the page shows the bugs, not the check.
  return { ...buildPayload(data), officialNotesLedger: data.officialNotes, knownBugsChecked: data.knownBugs?.checkedThrough ?? null };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const daily = process.argv[2] === "--daily"
    ? digestWindow(readFileSync(process.argv[3], "utf8").split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line)))
    : null;
  const oldRev = daily?.base ?? process.argv[2] ?? "HEAD^";
  const newRev = daily?.head ?? process.argv[3] ?? "HEAD";
  const manifest = showJsonSoft(newRev, "run-manifest.json"); // the digest still renders without it
  const oldManifest = showJsonSoft(oldRev, "run-manifest.json");
  const pendingAt = rev => { try { return showJson(rev, "pending-transcripts.json"); } catch { return null; } };
  const runUrl = process.env.DIGEST_RUN_URL || null;
  let skillLogs = [];
  try { skillLogs = oversizedLogsAt(newRev); } catch { /* a size check never blocks the digest */ }
  let homePageKiB = null;
  try { homePageKiB = homePageKiBAt(newRev); } catch { /* nor does this one */ }
  console.log(digestMarkdown({ oldPayload: payloadAt(oldRev), newPayload: payloadAt(newRev), manifest, oldManifest, runUrl,
    oldPending: pendingAt(oldRev), newPending: pendingAt(newRev), skillLogs, homePageKiB, daily }));
}
