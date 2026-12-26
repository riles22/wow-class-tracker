import { test } from "node:test";
import assert from "node:assert/strict";
import { tierMoves, forecastPatchOf, newEntries, verdictChanges, sentimentChanges, videoActivity, digestMarkdown, COMMENT_LIMIT, officialNoteChanges as realNoteChanges, needsYou, forumTopicOf, coverageLine, bugCheckLine } from "../src/digest.mjs";
import { OFFICIAL_NOTE_SOURCES } from "../src/official-notes.mjs";
import { HOME_GZIP_LIMIT_KIB, homePageKiBAt } from "../src/page-weight.mjs";
/* The 12.1.5 notes-only preview was retired at the 12.1.5 launch. The digest's era "ptr"
   lane stays for the next patch's preview, so its tests inject a fixture source with the
   retired row's shape; the real-config behavior is pinned in its own test below. */
const NOTE_SOURCES = Object.freeze([...OFFICIAL_NOTE_SOURCES,
  Object.freeze({ id: "ptr-preview", topicId: 2344395, slug: "midnight-1215-ptr-development-notes", patch: "12.1.5", era: "ptr", mode: "staff-posts" })]);
const officialNoteChanges = (oldLedger, newLedger) => realNoteChanges(oldLedger, newLedger, NOTE_SOURCES);

const spec = (cls, sp, over = {}) => ({ class: cls, spec: sp, ...over });
const payload = (specs, extra = {}) => ({
  specs,
  sources: [{ id: "icyveins", name: "Icy Veins", kind: "tier-list" }, { id: "wcl", name: "WCL", kind: "metrics" }],
  creatorTakes: { takes: [], metaNotes: [] }, ptrBuilds: { builds: [] }, ...extra,
});

test("tierMoves reports consensus, projection, and tier-list-source moves — never metrics sources", () => {
  const oldP = payload([spec("Rogue", "Outlaw", {
    consensus: { raid: { tier: "B" }, mplus: { tier: "A" } },
    projection: { raid: { tier: "A" }, mplus: { tier: "A" } },
    ratings: { raid: { icyveins: "B", wcl: "X" }, mplus: {} },
  })]);
  const newP = payload([spec("Rogue", "Outlaw", {
    consensus: { raid: { tier: "A" }, mplus: { tier: "A" } },
    projection: { raid: { tier: "A" }, mplus: { tier: "S" } },
    ratings: { raid: { icyveins: "A", wcl: "Y" }, mplus: {} },
  })], { meta: { phases: { ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } } } });
  const moves = tierMoves(oldP, newP);
  assert.equal(moves.length, 1);
  assert.equal(moves[0].spec, "Outlaw Rogue");
  assert.deepEqual(moves[0].parts, [
    "consensus Raid B → A",
    "Icy Veins Raid B → A",
    "our 12.2 M+ A → S",
  ]);
  // the metrics-kind "wcl" change must not appear (honest source typing)
  assert.ok(!moves[0].parts.some(p => p.includes("WCL")));
});

test("forecastPatchOf names the forecast the page renders: frozen record, open cycle, next season", () => {
  // The digest mailed the 12.2 cycle's first moves as "our 12.1" until 2026-12-05.
  const phases = { liveSeason: "s2", liveLabel: "12.1", seasonOrder: ["s1", "s2", "s3"],
    seasonLabels: { s1: "12.0.7", s2: "12.1", s3: "12.2" }, ptr: null };
  // the frozen record's patch while it is the column (tracker-disclosures.js FC_PATCH, first branch)
  assert.equal(forecastPatchOf({ meta: { phases, frozenForecast: { declaredPhase: "12.1-ptr" } } }), "12.1");
  // an open cycle's label with the trailing " PTR" stripped, and its plain label at launch
  const open = { ...phases, ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
  assert.equal(forecastPatchOf({ meta: { phases: open } }), "12.2");
  assert.equal(forecastPatchOf({ meta: { phases: { ...open, ptr: { ...open.ptr, label: "12.2" } } } }), "12.2");
  // between cycles with no frozen record: the season after the live one
  assert.equal(forecastPatchOf({ meta: { phases } }), "12.2");
  // no phase information: no patch, and tierMoves says "our" alone rather than a wrong one
  assert.equal(forecastPatchOf({}), null);
  const oldP = payload([spec("Mage", "Fire", { projection: { raid: { tier: "C" } } })]);
  const newP = payload([spec("Mage", "Fire", { projection: { raid: { tier: "B" } } })]);
  assert.deepEqual(tierMoves(oldP, newP)[0].parts, ["our Raid C → B"]);
});

test("tierMoves names a forecast that starts or stops as no read, never as the letter the page hides", () => {
  const cell = (tier, evidenceWeight) => ({ tier, confidence: evidenceWeight ? "low" : "prior-only", parts: { evidenceWeight } });
  const of = p => payload([spec("Mage", "Fire", { projection: { raid: p } })]);
  assert.deepEqual(tierMoves(of(cell("A", 0)), of(cell("A+", 0.3)))[0].parts, ["our Raid no read → A+"]);
  assert.deepEqual(tierMoves(of(cell("A+", 0.3)), of(cell("A", 0)))[0].parts, ["our Raid A+ → no read"]);
  assert.deepEqual(tierMoves(of(cell("A", 0)), of(cell("B", 0))), [], "two letters nobody saw are not a move");
});

test("tierMoves is silent when nothing changed and for specs absent from the old state", () => {
  const a = payload([spec("Mage", "Frost", { consensus: { raid: { tier: "S" }, mplus: { tier: "S" } } })]);
  assert.deepEqual(tierMoves(a, a), []);
  const withNew = payload([...a.specs, spec("Mage", "Fire", { consensus: { raid: { tier: "A" }, mplus: {} } })]);
  assert.deepEqual(tierMoves(a, withNew), []); // brand-new spec = no "move"
});

test("newEntries diffs by identity", () => {
  const id = t => t.url;
  assert.deepEqual(newEntries([{ url: "a" }], [{ url: "a" }, { url: "b" }], id), [{ url: "b" }]);
  assert.deepEqual(newEntries(null, [{ url: "a" }], id), [{ url: "a" }]);
});

test("verdictChanges tracks writeup verdict transitions including appearing/disappearing", () => {
  const oldP = payload([spec("Monk", "Mistweaver", { ptr: { verdict: "Mixed" } }), spec("Monk", "Brewmaster", {})]);
  const newP = payload([spec("Monk", "Mistweaver", { ptr: { verdict: "Positive" } }), spec("Monk", "Brewmaster", { ptr: { verdict: "Negative" } })]);
  assert.deepEqual(verdictChanges(oldP, newP), [
    "Mistweaver Monk: Mixed → Positive",
    "Brewmaster Monk: no writeup → Negative",
  ]);
});

test("digestMarkdown: quiet run says so honestly; degraded sources footer appears", () => {
  const p = payload([spec("Rogue", "Outlaw", { consensus: { raid: { tier: "A" }, mplus: { tier: "A" } } })]);
  const md = digestMarkdown({ oldPayload: p, newPayload: p,
    manifest: { summary: "All fresh.", sources: [{ source: "wcl-ptr-raid", result: "unreachable" }, { source: "icyveins", result: "success" }] },
    runUrl: "https://example.com/run" });
  assert.ok(md.includes("Quiet run"));
  assert.ok(md.includes("> All fresh."));
  assert.ok(md.includes("[workflow run](https://example.com/run)"));
  assert.ok(md.includes("1 source degraded (wcl-ptr-raid)"));
});

test("digestMarkdown: a quiet run on degraded sources does not claim everything was re-verified (audit 2026-07-24, A4)", () => {
  const p = payload([spec("Rogue", "Outlaw", { consensus: { raid: { tier: "A" }, mplus: { tier: "A" } } })]);
  const md = digestMarkdown({ oldPayload: p, newPayload: p,
    manifest: { summary: "Nothing landed.", sources: [
      { source: "icyveins", result: "unreachable" },
      { source: "method", result: "unreachable" },
      { source: "wowhead", result: "success" }] } });
  // the comforting wording is exactly wrong on the least healthy possible night
  assert.ok(!md.includes("every source re-verified fresh"), md);
  assert.ok(md.includes("2 of 3 sources were degraded"), md);
  assert.ok(md.includes("did not move because that data did not arrive"), md);

  // a genuinely clean quiet night keeps the reassurance
  const clean = digestMarkdown({ oldPayload: p, newPayload: p,
    manifest: { summary: "All fresh.", sources: [{ source: "icyveins", result: "success" }] } });
  assert.ok(clean.includes("every source re-verified fresh"), clean);
});

test("videoActivity classifies cleared queue entries by whether new takes/notes cite them", () => {
  const oldPending = { videos: [{ id: "aaa111", creator: "Obli", title: "DK in 12.1" }, { id: "bbb222", creator: "Supatease", title: "PvP tuning" }] };
  const newPending = { videos: [{ id: "ccc333", creator: "Kalamazi", title: "Warlock buffs?", published: "2026-07-20" }, { id: "ddd444", creator: "Held", title: "Old queued vid" }] };
  const oldPendingWithD = { videos: [...oldPending.videos, { id: "ddd444", creator: "Held", title: "Old queued vid" }] };
  const takes = [{ url: "https://youtu.be/aaa111?t=60" }];
  const act = videoActivity(oldPendingWithD, newPending, takes, []);
  assert.deepEqual(act.distilled.map(v => v.id), ["aaa111"]);
  assert.deepEqual(act.skipped.map(v => v.id), ["bbb222"]);
  assert.deepEqual(act.queued.map(v => v.id), ["ccc333"]);
  assert.deepEqual(act.waiting.map(v => v.id), ["ddd444"]);
});

test("videoActivity tolerates missing queue files (revs predating the lane)", () => {
  const act = videoActivity(null, { videos: [{ id: "x", creator: "C", title: "T" }] }, [], []);
  assert.deepEqual(act.queued.map(v => v.id), ["x"]);
  assert.deepEqual(videoActivity(null, null, [], []), { distilled: [], skipped: [], queued: [], waiting: [] });
});

test("digestMarkdown renders the Creator videos section and it suppresses the quiet-run line", () => {
  const p = payload([]);
  const md = digestMarkdown({ oldPayload: p, newPayload: p, manifest: null, runUrl: null,
    oldPending: { videos: [{ id: "bbb222", creator: "Supatease", title: "PvP tuning" }] },
    newPending: { videos: [{ id: "ccc333", creator: "Kalamazi", title: "Warlock buffs?", published: "2026-07-20" }] } });
  assert.ok(md.includes("**Creator videos:**"));
  assert.ok(md.includes("Checked & skipped — transcript verified out of scope, no PvE tier/meta content: **Supatease** — “PvP tuning” ([watch](https://youtu.be/bbb222))"));
  assert.ok(md.includes("Queued for the next transcript run: **Kalamazi** — “Warlock buffs?” (published 2026-07-20, [watch](https://youtu.be/ccc333))"));
  assert.ok(!md.includes("Quiet run"));
});

test("digestMarkdown marks a cleared video distilled when its takes landed; unchanged waiting queue keeps the quiet line", () => {
  const oldP = payload([]);
  const newP = payload([], { creatorTakes: { takes: [
    { creator: "Obli", class: "Death Knight", spec: "Unholy", sentiment: "nerf", claim: "less rDPS", url: "https://youtu.be/aaa111?t=60", superseded: false },
  ], metaNotes: [] } });
  const md = digestMarkdown({ oldPayload: oldP, newPayload: newP, manifest: null, runUrl: null,
    oldPending: { videos: [{ id: "aaa111", creator: "Obli", title: "DK in 12.1" }] },
    newPending: { videos: [] } });
  assert.ok(md.includes("Distilled — takes below: **Obli** — “DK in 12.1” ([watch](https://youtu.be/aaa111))"));
  // a queue that merely carries over is visible but does not make the run non-quiet
  const carry = { videos: [{ id: "eee555", creator: "C", title: "Waiting vid" }] };
  const quiet = digestMarkdown({ oldPayload: oldP, newPayload: oldP, manifest: null, runUrl: null, oldPending: carry, newPending: carry });
  assert.ok(quiet.includes("Still waiting in the queue: **C** “Waiting vid”"));
  assert.ok(quiet.includes("Quiet run"));
});

test("videoActivity recognizes every validator-allowed YouTube URL shape as a citation", () => {
  const pendingWith = ids => ({ videos: ids.map(id => ({ id, creator: "C", title: "T" })) });
  const cleared4 = pendingWith(["idAAA", "idBBB", "idCCC", "idDDD"]);
  const takes = [
    { url: "https://youtu.be/idAAA?t=60" },
    { url: "https://www.youtube.com/watch?v=idBBB&t=60s" },
    { url: "https://m.youtube.com/watch?app=m&v=idCCC" },
    { url: "https://www.youtube.com/shorts/idDDD" },
  ];
  const act = videoActivity(cleared4, { videos: [] }, takes, []);
  assert.deepEqual(act.distilled.map(v => v.id).sort(), ["idAAA", "idBBB", "idCCC", "idDDD"]);
  assert.deepEqual(act.skipped, []);
});

test("a video whose takes land already-superseded in the same run still counts as distilled", () => {
  const oldP = payload([]);
  // backlog catch-up: two videos from the same creator/spec distilled in ONE run —
  // the older video's take is born superseded, but its video was still distilled
  const newP = payload([], { creatorTakes: { takes: [
    { creator: "Supatease", class: "Shaman", spec: "Restoration", sentiment: "buff", claim: "older read", url: "https://youtu.be/oldVID111?t=60", superseded: true },
    { creator: "Supatease", class: "Shaman", spec: "Restoration", sentiment: "buff", claim: "newer read", url: "https://youtu.be/newVID222?t=90", superseded: false },
  ], metaNotes: [] } });
  const md = digestMarkdown({ oldPayload: oldP, newPayload: newP, manifest: null, runUrl: null,
    oldPending: { videos: [{ id: "oldVID111", creator: "Supatease", title: "Older video" }, { id: "newVID222", creator: "Supatease", title: "Newer video" }] },
    newPending: { videos: [] } });
  assert.ok(md.includes("Distilled — takes below: **Supatease** — “Older video”"));
  assert.ok(md.includes("Distilled — takes below: **Supatease** — “Newer video”"));
  assert.ok(!md.includes("Checked & skipped"));
  // display sections still hide the superseded take itself
  assert.ok(md.includes("New creator takes (1)"));
  assert.ok(!md.includes("older read"));
});

test("digestMarkdown omits the Creator videos section when no queue data is passed (back-compat)", () => {
  const p = payload([]);
  const md = digestMarkdown({ oldPayload: p, newPayload: p, manifest: null, runUrl: null });
  assert.ok(!md.includes("Creator videos"));
  assert.ok(md.includes("Quiet run"));
});

test("a changed writeup verdict or saved take sentiment is printed for a person to see (audit 2026-12-21, A3)", () => {
  const take = (sentiment, over = {}) => ({ creator: "Obli", class: "Death Knight", spec: "Unholy", sentiment, claim: "one claim", url: "https://youtu.be/abc", superseded: false, ...over });
  const note = sentiment => ({ creator: "News", class: "Mage", spec: "Fire", sentiment, patchContext: "9.9", note: "a read", url: "https://youtu.be/def", superseded: false });
  const state = (takes, metaNotes, verdict) => payload([spec("Monk", "Mistweaver", { ptr: { verdict } })], { creatorTakes: { takes, metaNotes } });
  const second = take("mixed", { claim: "second claim" });
  const before = state([take("nerf"), second, take("buff", { creator: "Old", superseded: true })], [note("positive")], "Negative");
  // The order moves and one claim is reworded; only a changed sentiment that still counts is reported.
  const after = state([second, take("buff", { claim: "one claim, reworded" }), take("nerf", { creator: "Old", superseded: true })], [note("negative")], "Positive");
  assert.deepEqual(sentimentChanges(before, after).map(t => [t.creator, t.before, t.sentiment]), [["Obli", "nerf", "buff"], ["News", "positive", "negative"]]);
  assert.deepEqual(sentimentChanges(before, before), []);
  const text = digestMarkdown({ oldPayload: before, newPayload: after, manifest: null, runUrl: null });
  assert.ok(text.includes("**Writeup verdicts:**\n- Mistweaver Monk: Negative → Positive"));
  assert.ok(text.includes("changed sentiment (2):**\n- **Obli** on Unholy Death Knight: nerf → buff — one claim, reworded\n- **News** on Fire Mage: positive → negative — a read"));
  // A flip alone is news: the run may not call itself quiet.
  const only = digestMarkdown({ oldPayload: before, newPayload: state([take("buff"), second], [note("positive")], "Negative"), manifest: null, runUrl: null });
  assert.match(only, /nerf → buff/);
  assert.doesNotMatch(only, /Quiet run/);
});

test("digestMarkdown lists new takes with sentiment, truncation, and link", () => {
  const oldP = payload([]);
  const newP = payload([], { creatorTakes: { takes: [
    { creator: "Obli", class: "Death Knight", spec: "Unholy", sentiment: "nerf", claim: "x".repeat(200), url: "https://youtu.be/abc?t=60", superseded: false },
    { creator: "Old", class: "Mage", spec: "Frost", sentiment: "buff", claim: "already superseded", url: "https://youtu.be/zzz", superseded: true },
  ], metaNotes: [] } });
  const md = digestMarkdown({ oldPayload: oldP, newPayload: newP, manifest: null, runUrl: null });
  assert.ok(md.includes("New creator takes (1)"));
  assert.ok(md.includes("**Obli** on Unholy Death Knight (nerf)"));
  assert.ok(md.includes("[watch](https://youtu.be/abc?t=60)"));
  assert.ok(!md.includes("already superseded"));
});

/* The first line says whether a person has to act (2026-12-25, audit F3). */
const run = (results, over = {}) => ({ summary: "ok", sources: Object.entries(results).map(([source, r]) =>
  typeof r === "string" ? { source, result: r, detail: "The usual wall." } : { source, ...r }), ...over });
const NIGHTLY = { walled: "blocked", numbers: "success", letters: "success" };
const digestOf = (manifest, oldManifest, over = {}) => digestMarkdown({ oldPayload: payload([]), newPayload: payload([]), manifest, oldManifest, ...over });

test("the digest opens with nothing to do when only the routine sources are down, and lists those last", () => {
  const text = digestOf(run(NIGHTLY), run(NIGHTLY), { runUrl: "https://example.com/run" });
  assert.ok(text.startsWith("**Needs you: nothing.**\n\n> ok\n"), text);
  assert.ok(text.endsWith("_Health: 1 source degraded (walled) — details in the run manifest._"), text);
  assert.equal(text.match(/walled/g).length, 1, "a routine name appears at the end only");
  // Still down after an earlier digest named it, and a source that came back: neither is new.
  assert.deepEqual(needsYou({ manifest: run({ ...NIGHTLY, numbers: "partial" }), oldManifest: run({ ...NIGHTLY, numbers: "unreachable", walled: "success" }) }).map(a => a.name), ["walled"]);
  assert.deepEqual(needsYou({ manifest: run({ numbers: "success" }), oldManifest: run({ numbers: "blocked" }) }), []);
  // Two bad cuts of 320 opened the first real digest with "Needs you" (2026-12-26). A tier page that half fails still does.
  const night = (source, newAsOf, result = "partial") => needsYou({ oldManifest: run({ [source]: "success" }), manifest: run({ [source]: { result, previousAsOf: "2026-12-25", newAsOf } }) }).map(a => a.name);
  assert.deepEqual(night("wcl-leaderboard-mplus", "2026-12-26"), []);
  assert.deepEqual([night("wcl-leaderboard-mplus", "2026-12-25"), night("wcl-leaderboard-mplus", "2026-12-26", "unreachable"), night("method", "2026-12-26")],
    [["wcl-leaderboard-mplus"], ["wcl-leaderboard-mplus"], ["method"]]);
});

test("a source that worked in the last run and failed in this one is named first, with one reason", () => {
  const text = digestOf(run({ ...NIGHTLY, numbers: { result: "parse_error", detail: "Period 9 answered with 0 rows; the total did not add up. Stored rows kept." } }), run(NIGHTLY));
  assert.ok(text.startsWith("**Needs you: numbers.**\n- **numbers**: it worked in the last run and not in this one: its answer could not be read. " +
    "Period 9 answered with 0 rows; the total did not add up.\n\n"), text);
  assert.doesNotMatch(text, /Stored rows kept/);
  // Every result the manifest allows has words of its own.
  for (const result of ["partial", "unreachable", "blocked", "parse_error", "skipped"])
    assert.doesNotMatch(needsYou({ manifest: run({ numbers: { result } }), oldManifest: run(NIGHTLY) })[0].why, new RegExp(result));
  // With nothing to compare against, "nothing" would be a guess.
  assert.match(digestOf(run(NIGHTLY), null), /^\*\*Needs you: the source list\.\*\*/);
  assert.match(digestOf(null, run(NIGHTLY)), /^\*\*Needs you: the run record\.\*\*/);
});

test("what the run left for a person reaches the first line, and wording that leaves nothing does not", () => {
  const names = over => needsYou({ manifest: run(NIGHTLY, over), oldManifest: run(NIGHTLY) }).map(a => a.name);
  const notes = (...list) => ({ runNotes: { "watch-creators": list } });
  // The shapes real runs have used, with the content changed.
  assert.deepEqual(needsYou({ oldManifest: run(NIGHTLY), manifest: run(NIGHTLY, notes("48 feeds read. The guest's remarks are a lead for a human, not landed. Queued: 3.")) }),
    [{ name: "a note for a person", why: "watch-creators: The guest's remarks are a lead for a human, not landed." }]);
  assert.deepEqual(names(notes("Topic 9 (no tuning), flagged for the owner, not logged.", "Needs the owner's value_move_ack.")), ["a note for a person", "a note for a person"]);
  assert.deepEqual(names(notes("Video abc is review-required; it stays queued.", "Supadata verdict review-required.")), ["a video request to review"]);
  for (const words of ["Dead invite on one server.", "2 dead Discord invites.", "The Mage and Rogue invites are dead."]) assert.deepEqual(names(notes(words)), ["a dead invite"], words);
  assert.deepEqual(names({ sources: [{ source: "numbers", result: "success", detail: "0 entries; the 9.9 PTR opens tomorrow: owner action." }] }), ["a note for a person"]);
  assert.deepEqual(names(notes("The due date stays null; setting it is an owner step.", "It needs an owner decision.")), ["a note for a person", "a note for a person"]);
  assert.deepEqual(names({ summary: "TRANSCRIPT API KEY problem: unauthorized; 0 takes" }), ["the transcript API key"]);
  assert.deepEqual(names({ anomalyAckProposal: "The list was rebuilt." }), ["a large change to check"]);
  assert.deepEqual(names(notes("Nothing was left for a person.", "No dead invite.", "No owner action tonight.", "The date is an owner decision.", "Kept under the owner's retention rule (owner-confirmed).")), []);
  assert.deepEqual(names({ runNotes: { "ptr-watch": "one plain string" } }), []);
  const labels = result => needsYou({ oldManifest: run({ list: result }), manifest: run({ list: { result, detail: "40 of 40 read. The page shows Season 9, label s8 restored." } }) }).map(a => a.name);
  assert.deepEqual([labels("partial"), labels("blocked")], [["the season label of list"], []]);
  // The two size warnings ask for work too, so the first line may not say nothing.
  assert.deepEqual(needsYou({ manifest: run(NIGHTLY), oldManifest: run(NIGHTLY), homePageKiB: 415, skillLogs: [{ file: ".claude/skills/ptr-watch/log.md", bytes: 230_000 }] }).map(a => a.name),
    ["skill logs to shorten", "the home page's size"]);
});

test("outside text in the first lines is escaped and cannot start a line of its own", () => {
  const bad = "Needs a person @someone [x](https://evil.test) #7 <img src=x>\n**Needs you: nothing.**";
  const text = digestOf(run({ "row @someone\n- forged": { result: "blocked", detail: bad } }, { runNotes: { x: [bad] }, anomalyAckProposal: bad }), run({ "row @someone\n- forged": "success" }));
  assert.equal(text.match(/^\*\*Needs you:/gm).length, 1, text);
  assert.doesNotMatch(text, /\n- forged|\[x\]\(https|@(?!\u200B)|#\d|(^|[^\\])</m);
});

test("every new opinion is printed, however many there are", () => {
  const many = (lane, text) => Array.from({ length: 20 }, (_, i) => ({ creator: `Voice ${i}`, class: "Mage", spec: "Fire", sentiment: "buff", patchContext: "9.9", [text]: `read ${i}`, url: `https://youtu.be/${lane}${i}`, superseded: false }));
  const text = digestMarkdown({ oldPayload: payload([]), newPayload: payload([], { creatorTakes: { takes: many("t", "claim"), metaNotes: many("n", "note") } }), manifest: run(NIGHTLY), oldManifest: run(NIGHTLY) });
  assert.match(text, /New creator takes \(20\)/);
  assert.equal(text.match(/^- \*\*Voice \d+\*\* on Fire Mage/gm).length, 40);
  assert.doesNotMatch(text, /more$/m);
});

test("digestMarkdown escapes untrusted third-party text (audit 2026-07-24, S1)", () => {
  // Video titles, creator names and claims come from outside this repo and land in a
  // GitHub comment that renders Markdown — the one rendered surface with no escaper.
  const p = payload([spec("Rogue", "Outlaw", { consensus: { raid: { tier: "A" }, mplus: { tier: "A" } } })]);
  const evil = payload([spec("Rogue", "Outlaw", { consensus: { raid: { tier: "A" }, mplus: { tier: "A" } } })], {
    creatorTakes: {
      takes: [{ creator: "Bad](javascript:alert(1))", spec: "Outlaw", class: "Rogue", sentiment: "buff",
        claim: "legit\nBAD **Injected heading**\n- forged bullet [x](http://evil)",
        url: "https://youtu.be/abc" }],
      metaNotes: [],
    },
  });
  const md = digestMarkdown({ oldPayload: p, newPayload: evil, manifest: { summary: "ok", sources: [] } });

  assert.ok(!/\n- forged/.test(md), "an embedded newline must not break out of its bullet");
  assert.ok(!/\[x\]\(http/.test(md), "a markdown link in untrusted text must not survive as a link");
  assert.ok(!/\*\*Injected heading\*\*/.test(md), "untrusted bold must be escaped");
  assert.match(md, /Bad\\\]\\\(javascript/, "the creator name must be escaped, not dropped");
  // the legitimate, repo-controlled watch link is untouched
  assert.match(md, /\[watch\]\(https:\/\/youtu\.be\/abc\)/);

  // a newline in the manifest summary cannot forge sections either
  const forged = digestMarkdown({ oldPayload: p, newPayload: p,
    manifest: { summary: "fine\n**Tier moves (99 specs):**", sources: [] } });
  assert.ok(!/^\*\*Tier moves/m.test(forged), "the summary must not be able to forge a section heading");
});

test("digestMarkdown breaks mentions, issue references and raw HTML in outside text (audit 2026-10-04, F23)", () => {
  // GitHub acts on the RENDERED text, so a backslash does not stop `\@name` from notifying
  // that account or `\#7` from linking issue 7. A zero-width space after the sigil does.
  const zw = "\u200B";
  const hostile = "Roundtable /w @someone & @org/team | Tuning #7 <img src=x> <!-- hide";
  const md = digestMarkdown({ oldPayload: payload([]),
    newPayload: payload([], { creatorTakes: {
      takes: [{ creator: "Host @someone", class: "Rogue", spec: "Outlaw", sentiment: "buff", claim: hostile, url: "https://youtu.be/abcdefghijk", superseded: false }],
      metaNotes: [{ creator: "News", class: "Mage", spec: "Fire", sentiment: "positive", patchContext: "12.1", note: hostile, url: "https://youtu.be/bcdefghijkl", superseded: false }],
    } }),
    manifest: { summary: hostile, sources: [{ source: "row @someone <b>x</b>", result: "partial" }] },
    oldPending: { videos: [{ id: "cdefghijklm", creator: "Host", title: hostile }] },
    newPending: { videos: [{ id: "defghijklmn", creator: "Host", title: hostile }] } });

  assert.doesNotMatch(md, /@(?!\u200B)/, "every @ is followed by a zero-width space");
  assert.doesNotMatch(md, /#\d/, "no # survives directly before a digit");
  assert.doesNotMatch(md, /(^|[^\\])</m, "every < is backslash-escaped");
  // the reader still sees the same text
  assert.ok(md.includes(`“Roundtable /w @${zw}someone \\& @${zw}org/team \\| Tuning \\#${zw}7 \\<img src=x\\> \\<\\!-- hide”`));
  assert.ok(md.includes(`**Host @${zw}someone** on Outlaw Rogue`));
  assert.ok(md.includes(`(row @${zw}someone \\<b\\>x\\</b\\>)`), "agent-written manifest row names are escaped too");
});

test("digestMarkdown: an address cannot close its own link, and an entity cannot spell a mention (audit 2026-12-21, C1)", () => {
  const tail = ") @someone ![i](https://example.com/i.png) (";
  const build = { date: "2026-12-01", kind: "build", realm: "ptr", patch: "9.9", label: "Build &commat;someone", specsAffected: [], highlights: [],
    forumUrl: "https://us.forums.blizzard.com/en/wow/t/notes/1" + tail };
  const take = url => ({ creator: "Host", class: "Rogue", spec: "Outlaw", sentiment: "buff", claim: `claim for ${url.slice(0, 12)}`, url, superseded: false });
  const real = "https://www.youtube.com/watch?v=a_b-C1&t=60s";
  const md = digestMarkdown({ oldPayload: payload([]), runUrl: "https://github.com/o/r/actions/runs/1" + tail,
    newPayload: payload([], { ptrBuilds: { builds: [build] }, creatorTakes: { metaNotes: [],
      takes: [take("https://youtu.be/abc?t=`60" + tail), take(real), take("javascript:alert(1)"), take("not an address")] } }),
    manifest: { summary: "ok", sources: [] }, oldPending: { videos: [] },
    newPending: { videos: [{ id: "abc" + tail, creator: "Host", title: "Title" }] } });
  const links = [...md.matchAll(/\]\(([^)]*)\)/g)].map(m => m[1]);
  assert.equal(links.length, 5, md);
  for (const address of links) assert.match(address, /^https:\/\/[\w:/?#&=%.~+,;@-]+$/);
  assert.doesNotMatch(md, /!\[|(^|[\s(])@(?!\u200B)|(^|[^\\])&commat;/m, "no image, no mention, no entity");
  assert.ok(md.includes(`[watch](${real})`), "an ordinary address is printed as it was saved");
  assert.match(md, /claim for javascript:a — watch$/m);
  assert.match(md, /claim for not an addre — watch$/m);
});

test("digestMarkdown names skill logs past the size line and is silent without them (audit 2026-10-04, F11)", () => {
  const p = payload([]);
  const manifest = { summary: "ok", sources: [] };
  const quiet = digestMarkdown({ oldPayload: p, newPayload: p, manifest });
  assert.doesNotMatch(quiet, /Skill logs/);
  assert.equal(digestMarkdown({ oldPayload: p, newPayload: p, manifest, skillLogs: [] }), quiet);
  const md = digestMarkdown({ oldPayload: p, newPayload: p, manifest, skillLogs: [
    { file: ".claude/skills/ptr-watch/log.md", bytes: 230_034 },
    { file: ".claude/skills/odd_name @x/log.md", bytes: 200_001 }] });
  assert.ok(md.includes("_Skill logs past the 200 KB warning line: ptr-watch 230 KB, odd\\_name @​x 200 KB. A Read returns nothing over 262 KB, so in a local run (a nightly cannot commit the skill files) move any lesson that lives only in old entries into reference/ and its rule into SKILL.md in one line, then prune each to its newest ~20 entries._"), md);
  assert.ok(md.includes("Quiet run"), "the size line does not displace the quiet-run line");
});

/* 2026-12-26: a busy week that no digest reached is longer than GitHub takes in one comment. */
test("a digest too long for one comment is cut, and still opens with its receipt and what needs a person", () => {
  const take = i => ({ class: "Mage", spec: "Fire", creator: `Creator ${i}`, sentiment: "buff", date: "2030-01-02", claim: "x".repeat(200), url: `https://youtu.be/${i}` });
  const digest = (count, over = {}) => digestMarkdown({ oldPayload: payload([]), newPayload: payload([], { creatorTakes: { takes: Array.from({ length: count }, (_, i) => take(i)), metaNotes: [] } }),
    manifest: { summary: "ok", sources: [] }, daily: { base: "a".repeat(40), head: "b".repeat(40), locals: [], bootstrap: false }, ...over });
  const cut = digest(500);
  assert.ok(cut.length <= COMMENT_LIMIT && COMMENT_LIMIT < 65_536, String(cut.length));
  assert.match(cut, /^<!--[^\n]*b{40}[^\n]*-->\n\n\*\*Needs you: nothing\.\*\*/);
  assert.match(cut, /— \[watch\]\([^\n]*\)\n\n_Cut here: GitHub takes no longer comment\. All of it: `node src\/digest\.mjs aaaaaaa bbbbbbb`_$/, "cut between two lines");
  assert.doesNotMatch(digest(20), /Cut here/);
  assert.ok(digest(500, { daily: null }).length > COMMENT_LIMIT, "in a terminal nothing is cut");
});

test("the digest warns when the home page passes 90% of its compressed limit, and only then", () => {
  // The limit is pinned here because raising it is a decision, not a side effect.
  assert.equal(HOME_GZIP_LIMIT_KIB, 416);
  const p = payload([]);
  const manifest = { summary: "ok", sources: [] };
  const at = homePageKiB => digestMarkdown({ oldPayload: p, newPayload: p, manifest, homePageKiB });
  const quiet = digestMarkdown({ oldPayload: p, newPayload: p, manifest });
  assert.doesNotMatch(quiet, /Home page size/);
  for (const room of [null, undefined, 361, 374]) assert.equal(at(room), quiet, String(room));
  assert.match(at(375), /Quiet run[\s\S]*_Home page size: 375 KiB compressed, 90% of the 416 KiB limit\. Above the limit the build test fails/);
  assert.match(at(415), /99% of the 416 KiB limit/);
  // The committed page can be measured, whatever its size is today.
  assert.ok(homePageKiBAt("HEAD") > 0);
});

const officialLedger = (summary = "Damage increased.") => ({ schemaVersion: 1, sources: {
  "ptr-preview": { topicId: 2344395, patch: "12.1.5", era: "ptr", checkedAt: "2026-09-05T10:00:00Z", removedSections: [],
    posts: [{ postNumber: 4, version: 2, updatedAt: "2026-09-04T10:00:00Z", bodySha256: "post-hash", sections: [
      { id: "2344395:4:2026-09-04:classes:mage:1", date: "2026-09-04", class: "Mage", category: "Classes", specKeys: ["Mage|Fire"], sha256: "section-hash",
        resolution: { disposition: "applied", reason: "Reviewed", notes: [{ specKey: "Mage|Fire", summary }] } },
    ] }] },
} });
const previewSection = ledger => ledger.sources["ptr-preview"].posts[0].sections[0];

test("official-note summaries cover addition, edit, removal and pre-ledger history", () => {
  const first = officialLedger(), edited = officialLedger("Damage increased by a different amount.");
  assert.deepEqual(officialNoteChanges(null, null), []);
  assert.equal(officialNoteChanges(null, first)[0].kind, "added");
  const change = officialNoteChanges(first, edited)[0];
  assert.equal(change.kind, "edited");
  assert.equal(change.before.texts[0].summary, "Damage increased.");
  assert.equal(change.texts[0].summary, "Damage increased by a different amount.");
  const removed = structuredClone(edited);
  removed.sources["ptr-preview"].posts[0].sections = [];
  removed.sources["ptr-preview"].removedSections = [{ ...previewSection(edited), resolution: { disposition: "irrelevant", reason: "Reviewed removal." } }];
  const removal = officialNoteChanges(edited, removed)[0];
  assert.equal(removal.kind, "removed");
  assert.equal(removal.texts[0].summary, change.texts[0].summary);
  assert.match(removal.url, /2344395\/4$/);
  assert.deepEqual(officialNoteChanges(removed, structuredClone(removed)), []);
  const excluded = structuredClone(first);
  previewSection(excluded).resolution = { disposition: "irrelevant", reason: "Reclassified after review." };
  assert.equal(officialNoteChanges(first, excluded)[0].kind, "removed", "withdrawing a tracked summary is visible even if its source section remains");
  assert.deepEqual(officialNoteChanges(null, excluded), [], "excluded historical baseline is not announced as new published content");
});

test("official-note refresh timestamps and unrelated post edits stay quiet; section edits do not", () => {
  const first = officialLedger(), next = structuredClone(first);
  const source = next.sources["ptr-preview"];
  source.checkedAt = "2026-09-05T12:00:00Z";
  source.posts[0].version++;
  source.posts[0].updatedAt = source.checkedAt;
  source.posts[0].bodySha256 = "unrelated-post-edit";
  previewSection(next).resolution.reason = "Rechecked without changing the summary.";
  assert.deepEqual(officialNoteChanges(first, next), []);
  assert.match(digestMarkdown({ oldPayload: payload([],{ officialNotesLedger: first }), newPayload: payload([],{ officialNotesLedger: next }), noteSources: NOTE_SOURCES }), /Quiet run/);
  previewSection(next).sha256 = "new-section-hash";
  assert.equal(officialNoteChanges(first, next)[0].kind, "edited");
  const text = digestMarkdown({ oldPayload: payload([],{ officialNotesLedger: first }), newPayload: payload([],{ officialNotesLedger: next }), noteSources: NOTE_SOURCES });
  assert.match(text, /official section revised; tracked summary unchanged/);
  assert.doesNotMatch(text, /Quiet run/);
});

test("official-note digest includes live amendments, historical patch attribution and escaped before/after text", () => {
  const old = officialLedger("Old **bold** [x](https://evil.test)\n- forged");
  const next = officialLedger("New summary.");
  const source = { topicId: 2336376, patch: "12.1", era: "live", posts: [{ postNumber: 1, sections: [{
    ...previewSection(old), id: "2336376:1:2026-09-04:classes:mage:1", resolution: { disposition: "applied", references: [{ kind: "build", date: "2026-09-04", highlight: "Fire Mage — Corrected damage." }] },
  }] }] };
  next.sources["live-hotfixes"] = source;
  const text = digestMarkdown({ oldPayload: payload([],{ officialNotesLedger: old }), newPayload: payload([],{ officialNotesLedger: next }), noteSources: NOTE_SOURCES });
  assert.match(text, /Official-note changes \(2\)/);
  assert.match(text, /12\.1\.5 PTR preview/);
  // The compilation-mode live thread is named for the expansion, not its patch identity
  // field (approved 12.1.5 plan, step 4e — this assertion read /12\.1 live/ until then).
  assert.match(text, /Midnight live hotfixes/);
  assert.doesNotMatch(text, /12\.1 live/);
  assert.match(text, /Previously: Fire Mage: Old/);
  assert.match(text, /→ Now: Fire Mage: New summary\./);
  assert.match(text, /Corrected damage/);
  assert.match(text, /\[Blizzard notes\]\(https:\/\/us\.forums\.blizzard\.com\/en\/wow\/t\//);
  assert.doesNotMatch(text, /\n- forged|Old \*\*bold\*\*|\[x\]\(https:\/\/evil/);
  const historical = structuredClone(old);
  historical.sources["ptr-preview"].topicId = 123;
  historical.sources["ptr-preview"].patch = "older-patch";
  const historic = officialNoteChanges(null, historical)[0];
  assert.equal(historic.patch, "older-patch");
  assert.equal(historic.url, "https://us.forums.blizzard.com/en/wow/t/123/4");
});

test("12.1.5 launch: dropping the retired preview block from the ledger is not announced as removed notes", () => {
  // The launch commit deletes the ptr-preview block. The digest reads configured sources
  // only, so that night's digest stays quiet about it instead of listing every preview
  // summary as withdrawn (accepted in the launch plan: the source simply stops listing).
  const before = officialLedger(), after = { schemaVersion: 1, sources: {} };
  assert.deepEqual(realNoteChanges(before, after), []);
  assert.match(digestMarkdown({ oldPayload: payload([],{ officialNotesLedger: before }), newPayload: payload([],{ officialNotesLedger: after }) }), /Quiet run/);
});

test("official-note ordering changes do not invent edits and section identity distinguishes same-spec notes", () => {
  const first = officialLedger();
  previewSection(first).resolution.notes.push({ specKey: "Mage|Frost", summary: "Frost change." });
  previewSection(first).specKeys.push("Mage|Frost");
  const second = structuredClone(first);
  previewSection(second).resolution.notes.reverse();
  previewSection(second).specKeys.reverse();
  assert.deepEqual(officialNoteChanges(first, second), []);
  const another = structuredClone(previewSection(second));
  another.id += ":another";
  second.sources["ptr-preview"].posts[0].sections.push(another);
  assert.equal(officialNoteChanges(first, second).length, 1);
  assert.equal(officialNoteChanges(first, second)[0].kind, "added");
});

test("new patch-feed entries are announced by realm, never all as PTR builds", () => {
  const oldP = payload([]);
  const newP = payload([], { ptrBuilds: { builds: [
    { date: "2026-09-24", kind: "hotfix", label: "Live hotfix round", highlights: [] },
    // the real live-tuning shape: post 1 of its own topic
    { date: "2026-09-18", kind: "build", realm: "live", label: "Class tuning pass", forumPostNumber: 1, forumUrl: "https://us.forums.blizzard.com/en/wow/t/class-tuning-incoming-september-22/2354340", highlights: [] },
    { date: "2026-07-16", kind: "hotfix", realm: "ptr", label: "PTR hotfix round", highlights: [] },
    { date: "2026-07-09", kind: "build", label: "PTR build", forumPostNumber: 9, highlights: [] },
    { date: "2026-08-06", kind: "patch-notes", patch: "12.1", label: "Launch notes", forumPostNumber: 1, highlights: [] },
  ] } });
  const text = digestMarkdown({ oldPayload: oldP, newPayload: newP });
  assert.match(text, /\*\*New patch-feed entries:\*\*/);
  assert.doesNotMatch(text, /New PTR build/);
  assert.match(text, /2026-09-24 — live hotfix — Live hotfix round/);
  assert.match(text, /2026-09-18 — live class tuning — Class tuning pass/);
  assert.match(text, /2026-07-16 — PTR hotfix — PTR hotfix round/);
  assert.match(text, /2026-07-09 — PTR development notes — PTR build/);
  assert.match(text, /2026-08-06 — official 12\.1 patch notes — Launch notes/);
  const one = digestMarkdown({ oldPayload: oldP, newPayload: payload([], { ptrBuilds: { builds: [newP.ptrBuilds.builds[0]] } }) });
  assert.match(one, /\*\*New patch-feed entry:\*\*/);
});

test("a new live tuning post is announced even though every such post is post 1 of its own topic", () => {
  // Shaped like the real feed: two live "Class Tuning Incoming" passes, each post 1 of a
  // standalone topic, beside replies in the PTR development-notes thread.
  const tuning = (date, topic) => ({ date, kind: "build", realm: "live", label: `Class tuning ${date}`, forumPostNumber: 1,
    forumUrl: `https://us.forums.blizzard.com/en/wow/t/class-tuning-incoming-${date}/${topic}`, highlights: [] });
  const reply = n => ({ date: "2026-07-31", kind: "build", label: `PTR build ${n}`, forumPostNumber: n,
    forumUrl: `https://us.forums.blizzard.com/en/wow/t/midnight-curse-of-ulatek-ptr-development-notes/2317811/${n}`, highlights: [] });
  const oldFeed = [tuning("2026-09-18", 2354340), reply(19), { ...reply(1), forumUrl: "https://us.forums.blizzard.com/en/wow/t/midnight-curse-of-ulatek-ptr-development-notes/2317811" }];
  const fresh = tuning("2026-10-02", 2360000);
  const text = digestMarkdown({ oldPayload: payload([], { ptrBuilds: { builds: oldFeed } }),
    newPayload: payload([], { ptrBuilds: { builds: [fresh, ...oldFeed] } }) });
  assert.match(text, /\*\*New patch-feed entry:\*\*/);
  assert.match(text, /2026-10-02 — live class tuning — Class tuning 2026-10-02/);
  // A relabelled entry is still the same post: not re-announced.
  const relabelled = digestMarkdown({ oldPayload: payload([], { ptrBuilds: { builds: oldFeed } }),
    newPayload: payload([], { ptrBuilds: { builds: oldFeed.map(b => ({ ...b, label: `${b.label} (amended)` })) } }) });
  assert.doesNotMatch(relabelled, /patch-feed entr/);
});

test("forumTopicOf keys a forum citation by host and topic id", () => {
  assert.equal(forumTopicOf("https://us.forums.blizzard.com/en/wow/t/class-tuning-incoming-august-18/2336820"), "us.forums.blizzard.com/t/2336820");
  assert.equal(forumTopicOf("https://us.forums.blizzard.com/en/wow/t/midnight-curse-of-ulatek-ptr-development-notes/2317811/19"), "us.forums.blizzard.com/t/2317811");
  assert.equal(forumTopicOf("https://us.forums.blizzard.com/en/wow/t/2317811/19"), "us.forums.blizzard.com/t/2317811");
  // the EU forum numbers its topics separately
  assert.notEqual(forumTopicOf("https://eu.forums.blizzard.com/en/wow/t/x/626484"), forumTopicOf("https://us.forums.blizzard.com/en/wow/t/x/626484"));
  assert.equal(forumTopicOf(null), "");
});

test("digestMarkdown: a new known bug and a bug marked fixed each get a line; an unchanged one does not", () => {
  const base = payload([spec("Paladin", "Holy", { consensus: { raid: { tier: "A" }, mplus: { tier: "A" } } })]);
  const bug = (id, status, extra = {}) => ({ id, class: "Paladin", spec: "Holy", realm: "ptr", patch: "12.2", title: `Bug ${id}`, reported: "2030-01-02", sourceLabel: "X (Y #z) — Discord", status, ...extra });
  const oldPayload = { ...base, knownBugs: [bug("same", "open"), bug("gets-fixed", "open")] };
  const newPayload = { ...base, knownBugs: [bug("same", "open"), bug("gets-fixed", "fixed", { fixed: "2030-01-05", fixedSource: "https://www.wowhead.com/news=1" }), bug("new-one", "open")] };
  const md = digestMarkdown({ oldPayload, newPayload, manifest: null, runUrl: null });
  assert.ok(md.includes("**Known bugs, new or fixed (2):**"), md);
  assert.ok(md.includes("- Fixed 2030-01-05 — **Holy Paladin** (ptr 12.2): Bug gets-fixed"), md);
  assert.ok(md.includes("- New — **Holy Paladin** (ptr 12.2): Bug new-one"), md);
  assert.ok(!md.includes("Bug same"), md);
  assert.ok(!md.includes("Quiet run"), "a bug change is not a quiet run");
});

/* The open-bug receipt (2026-12-08): how far ptr-watch compared the open bugs with the
   patch feed, and which entries that could hold a fix are newer than that. */
test("bugCheckLine: says how far the open bugs were compared, and names a newer post that could hold a fix", () => {
  const bug = (id, over = {}) => ({ id, class: "Paladin", spec: "Holy", realm: "ptr", patch: "9.9", title: `Bug ${id}`, reported: "2030-01-04", sourceLabel: "X (Y #z) — Discord", status: "open", ...over });
  const feed = [
    { date: "2030-01-08", kind: "hotfix", realm: "live", label: "live round" },
    { date: "2030-01-07", kind: "build", realm: "ptr", patch: "9.9", label: "post 3" },
    { date: "2030-01-05", kind: "build", realm: "ptr", patch: "9.9", label: "post 2" },
    { date: "2030-01-05", kind: "build", realm: "ptr", patch: "9.8", label: "another cycle" },
    { date: "2030-01-02", kind: "build", realm: "ptr", patch: "9.9", label: "post 1, before the report" }
  ];
  const at = (bugs, through) => bugCheckLine({ knownBugs: bugs, knownBugsChecked: through, ptrBuilds: { builds: feed } });
  assert.equal(at([], "2030-01-07"), null, "no open bug, no line");
  assert.equal(at([bug("a", { status: "fixed" })], null), null, "a fixed bug owes no check");
  assert.equal(at([bug("a"), bug("b")], "2030-01-07"),
    "_Known bugs: 2 open known bugs, compared with the patch feed through 2030-01-07; none is listed there as fixed._");
  // The live round is newer than the check, but no open bug is on the live realm.
  assert.doesNotMatch(at([bug("a")], "2030-01-07"), /not compared/);
  const behind = at([bug("a")], "2030-01-05");
  assert.match(behind, /^\*\*Open bugs not compared with a newer post:\*\* 1 open known bug, last compared with the patch feed through 2030-01-05; still owed: 2030-01-07 PTR development notes\./);
  const never = at([bug("a")], null);
  assert.match(never, /2 newer posts/);
  assert.match(never, /never compared with the patch feed; still owed: 2030-01-07 PTR development notes · 2030-01-05 PTR development notes\./);
  assert.doesNotMatch(never, /2030-01-02|2030-01-08/, "a post before the report, or on another realm or patch, cannot hold the fix");
  // A live bug is owed the live round; live entries carry no patch.
  assert.match(at([bug("l", { realm: "live", patch: "9.8" })], "2030-01-07"), /still owed: 2030-01-08 live hotfix\./);
});

test("digestMarkdown carries the open-bug receipt, on a quiet night too", () => {
  const base = payload([spec("Paladin", "Holy", { consensus: { raid: { tier: "A" }, mplus: { tier: "A" } } })]);
  const bugs = [{ id: "a", class: "Paladin", spec: "Holy", realm: "ptr", patch: "9.9", title: "Bug a", reported: "2030-01-04", sourceLabel: "X (Y #z) — Discord", status: "open" }];
  const p = { ...base, knownBugs: bugs, knownBugsChecked: "2030-01-07", ptrBuilds: { builds: [{ date: "2030-01-07", kind: "build", realm: "ptr", patch: "9.9", label: "post 3", forumPostNumber: 3, forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1/3" }] } };
  const text = digestMarkdown({ oldPayload: p, newPayload: p, manifest: null, runUrl: null });
  assert.match(text, /Quiet run/);
  assert.match(text, /_Known bugs: 1 open known bug, compared with the patch feed through 2030-01-07; none is listed there as fixed\._/);
});

/* The coverage line (2026-12-07): the open cycle's writeup and take gaps, computed, in
   place of the two counts CLAUDE.md kept by hand. A night that closes a gap must say so
   here, since nothing else records it. */
const CYCLE = { meta: { phases: { liveLabel: "12.1", ptr: { marker: "9.9 PTR", label: "9.9 PTR", since: "2030-01-01" } } } };
const cycleTake = (cls, sp, over = {}) => ({ creator: "Someone", class: cls, spec: sp, date: "2030-01-05",
  sentiment: "buff", patchContext: "9.9 PTR — a read of the notes", claim: "a claim", url: `https://youtu.be/${sp}`, ...over });

test("coverageLine: counts the open cycle's gaps and names the spec a new take covered", () => {
  const roster = [spec("Warrior", "Fury"), spec("Warrior", "Arms"), spec("Rogue", "Outlaw", { ptr: { verdict: "Mixed", asOf: "2030-01-03" } })];
  const oldP = payload(roster, { ...CYCLE, creatorTakes: { takes: [cycleTake("Rogue", "Outlaw", { bracket: "mplus" })], metaNotes: [] } });
  const newP = payload(roster, { ...CYCLE, creatorTakes: { takes: [
    cycleTake("Rogue", "Outlaw", { bracket: "mplus" }), cycleTake("Warrior", "Fury", { bracket: "raid" })], metaNotes: [] } });
  const line = coverageLine(oldP, newP);
  assert.equal(line,
    "_9.9 PTR coverage across 3 specs · 2 with no writeup (Fury Warrior, Arms Warrior) · " +
    "2 with no raid-scoped take (was 3; now covered: Fury Warrior) · " +
    "2 with no M+-scoped take (Fury Warrior, Arms Warrior) · " +
    "3 with no set review (Fury Warrior, Arms Warrior, Outlaw Rogue). " +
    "Writeups and takes must be current after tuning. `npm run coverage` lists every gap._");
  // and it is in the digest that night, beside the take that moved it
  const text = digestMarkdown({ oldPayload: oldP, newPayload: newP, manifest: null, runUrl: null });
  assert.ok(text.includes(line), text);
  assert.ok(text.includes("**New creator takes (1):**"), text);
});

test("coverageLine: a gap that reopens is named, and a long unmoved list is a count", () => {
  const roster = ["Arms", "Fury", "Protection", "A", "B", "C", "D", "E"].map(sp => spec("Warrior", sp));
  const both = { takes: [cycleTake("Warrior", "Arms", { bracket: "both" })], metaNotes: [] };
  const gone = { takes: [cycleTake("Warrior", "Arms", { bracket: "both", superseded: true })], metaNotes: [] };
  const line = coverageLine(payload(roster, { ...CYCLE, creatorTakes: both }), payload(roster, { ...CYCLE, creatorTakes: gone }));
  assert.ok(line.includes("8 with no writeup ·"), line);
  assert.ok(line.includes("8 with no raid-scoped take (was 7; no longer covered: Arms Warrior)"), line);
  assert.ok(line.includes("8 with no M+-scoped take (was 7; no longer covered: Arms Warrior)"), line);
});

test("coverageLine: no line between cycles or without phase information, and the quiet run stays quiet", () => {
  const roster = [spec("Warrior", "Fury")];
  const closed = payload(roster, { meta: { phases: { liveLabel: "12.1", ptr: null } } });
  assert.equal(coverageLine(closed, closed), null);
  assert.equal(coverageLine(payload(roster), payload(roster)), null);
  assert.ok(!digestMarkdown({ oldPayload: closed, newPayload: closed }).includes("coverage"));
  // with a cycle open the line rides along on a quiet run too: it is the standing count
  const open = payload(roster, CYCLE);
  const quiet = digestMarkdown({ oldPayload: open, newPayload: open });
  assert.match(quiet, /Quiet run/);
  assert.ok(quiet.includes("_9.9 PTR coverage across 1 spec · 1 with no writeup (Fury Warrior)"), quiet);
});

test("coverageLine: a set review closes its own gap while tuning can reopen the expert gap", () => {
  const before = spec("Warrior", "Fury");
  const after = { ...before, outlook: { latestTuning: "2030-01-06" },
    ptrSetReview: { marker: "9.9 PTR", asOf: "2030-01-07", author: "Reviewer", source: "https://example.org", summary: "Reviewed" } };
  const evidence = { ...CYCLE, creatorTakes: { takes: [cycleTake("Warrior", "Fury", { bracket: "raid" })] } };
  const line = coverageLine(payload([before], evidence), payload([after], evidence));
  assert.match(line, /1 with no raid-scoped take \(was 0; no longer covered: Fury Warrior\)/);
  assert.match(line, /0 with no set review \(was 1; now covered: Fury Warrior\)/);
});
