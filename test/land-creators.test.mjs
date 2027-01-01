import { test } from "node:test";
import assert from "node:assert/strict";
import { canReplace, landCreators, videoId } from "../src/land-creators.mjs";

const PHASES = { ptr: { marker: "12.2 PTR", since: "2026-12-03" } }, TODAY = "2026-12-24";
const link = id => `https://youtu.be/${id}?t=60`;
const take = (over = {}) => ({ class: "Druid", spec: "Guardian", creator: "Bear", date: "2026-12-23", sentiment: "buff", bracket: "mplus", patchContext: "12.2 PTR — M+ outlook", url: link("new00000001"), claim: "Stronger.", ...over });
const onFile = (over = {}) => ({ ...take({ date: "2026-12-10", url: link("old00000001"), ...over }), superseded: over.superseded ?? false });
const base = (over = {}) => ({
  creatorTakes: { takes: [], metaNotes: [], ...over.creatorTakes },
  specs: [{ class: "Druid", spec: "Guardian" }, { class: "Druid", spec: "Balance", ptrSetReview: over.review ?? null }],
  pendingTranscripts: { videos: [{ id: "queue000001", creator: "Bear", title: "Waiting", published: "2026-12-20", queuedAt: "2026-12-21" }], seen: ["seen0000001"], skipped: [{ id: "skip0000001", creator: "Bear", title: "VOD", reason: "nothing on tuning", verifiedAt: "2026-12-20" }] },
  community: { classes: [{ class: "Druid", creators: [{ name: "Bear", specs: ["Guardian"], latest: "old" }] }], generalCreators: [{ name: "Everyone" }] },
});
const land = (current, batch, validate = () => []) => landCreators(current, batch, { today: TODAY, phases: PHASES, validate });
const landed = (existing, added = take()) => {
  const r = land(base({ creatorTakes: { takes: existing } }), { takes: [added] });
  assert.deepEqual(r.errors, []);
  return r.data.creatorTakes.takes.map(t => t.superseded);
};
const refused = (current, batch, reason) => assert.match(land(current, batch).errors.join("\n"), reason);

test("a new read replaces the same creator's older one for that spec, patch and bracket, and nothing else", () => {
  assert.deepEqual(landed([onFile()]), [true, false]);
  assert.deepEqual(landed([onFile({ bracket: "raid", patchContext: "12.2 PTR — raid outlook" })]), [false, false], "another bracket stands beside it");
  assert.deepEqual(landed([onFile({ patchContext: "Season 2 live — M+ outlook" })]), [false, false], "a live read is about another patch");
  assert.deepEqual(landed([onFile({ creator: "Cat" })]), [false, false]);
  assert.deepEqual(landed([onFile({ date: "2026-12-23", url: link("new00000001"), patchContext: "Season 2 live — M+" })]), [false, false], "one video can speak of both patches");
  assert.deepEqual(landed([onFile({ date: "2026-12-23" })]), [false, false], "one day's separate claims both stand");
});

test("a read's bookkeeping is saved with it, in both lists", () => {
  const note = { ...take({ creator: "Everyone", bookkeeping: "First read this cycle." }), note: "Stronger." };
  delete note.claim;
  const r = land(base(), { takes: [take({ bookkeeping: "Replaces the 2026-12-10 read." })], metaNotes: [note] });
  assert.deepEqual(r.errors, []);
  assert.deepEqual([r.data.creatorTakes.takes, r.data.creatorTakes.metaNotes].map(l => l[0].bookkeeping), ["Replaces the 2026-12-10 read.", "First read this cycle."]);
});

test("a video older than what is on file lands already superseded", () => {
  assert.deepEqual(landed([onFile({ date: "2026-12-24" })]), [false, true]);
});

test("reads of different dates in one batch replace each other too, in whichever order they are listed", () => {
  const older = take({ date: "2026-12-20", url: link("new00000002") }), newer = take(), middle = take({ date: "2026-12-21", url: link("new00000003") });
  const states = (...takes) => { const r = land(base({ creatorTakes: { takes: [onFile()] } }), { takes }); assert.deepEqual(r.errors, []); return r.data.creatorTakes.takes.map(t => [t.date, t.superseded]); };
  assert.deepEqual(states(older, newer), [["2026-12-10", true], ["2026-12-20", true], ["2026-12-23", false]]);
  assert.deepEqual(states(newer, older), [["2026-12-10", true], ["2026-12-23", false], ["2026-12-20", true]], "the batch's own order is kept in the file");
  assert.deepEqual(states(newer, older, middle).filter(([, old]) => !old), [["2026-12-23", false]]);
  const wide = { ...older, bracket: "both" };
  refused(base(), { takes: [newer, wide] }, /2026-12-23\): the read of 2026-12-20 covers raid\+mplus/);
  assert.deepEqual(land(base(), { takes: [{ ...newer, keeps: ["2026-12-20"] }, wide] }).data.creatorTakes.takes.map(t => t.superseded), [false, false]);
});

test("a preview of a patch inside the season stands until a live read made on that patch", () => {
  const preview = onFile({ patchContext: "12.1.7 PTR preview — NOT LIVE" }), live = patch => take({ patchContext: `Season 2 live${patch} — M+` });
  assert.deepEqual(landed([preview], live(" (12.1.5)")), [false, false], "a read of the patch before it is another subject");
  assert.deepEqual(landed([preview], live("")), [false, false], "a live read that names no patch proves nothing");
  assert.deepEqual(landed([preview], live(" (12.1.7)")), [true, false]);
  assert.deepEqual(landed([preview], live(" (12.1.10)")), [true, false], "patches are compared as numbers");
  assert.deepEqual(landed([preview], take({ patchContext: "12.1.7 PTR preview — NOT LIVE" })), [true, false]);
  assert.deepEqual(landed([preview], take({ patchContext: "12.1.9 PTR preview — NOT LIVE" })), [false, false], "two previewed patches are two subjects");
  assert.deepEqual(landed([onFile({ patchContext: "Season 2 live (12.1.5) — M+" })], take({ patchContext: "12.1.7 PTR preview — NOT LIVE" })), [false, false], "a preview never replaces a live read");
  assert.deepEqual(landed([onFile({ date: "2026-12-24", patchContext: "Season 2 live (12.1.7) — M+" })], take({ patchContext: "12.1.7 PTR preview — NOT LIVE" })), [false, true], "found late, it lands already replaced");
  refused(base({ creatorTakes: { takes: [preview] } }), { takes: [{ ...live(" (12.1.5)"), supersedes: ["2026-12-10"] }] }, /no live read of 2026-12-10 to supersede/);
});

test("between cycles, a closed cycle's read is replaced by a live one, as before", () => {
  const closed = { patchContext: "12.1 PTR — M+ outlook" }, live = { patchContext: "Season 2 live (12.1.7) — M+" };
  assert.deepEqual([canReplace(live, closed, "12.2 PTR"), canReplace(live, closed, null), canReplace(live, { patchContext: "12.2 PTR — M+ outlook" }, "12.2 PTR")], [true, true, false]);
});

test("an older read that shares only part of the bracket needs a decision in the batch", () => {
  const current = base({ creatorTakes: { takes: [onFile({ bracket: "both" })] } });
  refused(current, { takes: [take()] }, /covers raid\+mplus, this one mplus\. Add "supersedes": \["2026-12-10"\] or "keeps"/);
  const states = extra => { const r = land(current, { takes: [take(extra)] }); assert.deepEqual(r.errors, []); return r.data.creatorTakes.takes; };
  assert.deepEqual(states({ supersedes: ["2026-12-10"] }).map(t => t.superseded), [true, false]);
  assert.deepEqual(states({ keeps: ["2026-12-10"] }).map(t => t.superseded), [false, false]);
  assert.equal("keeps" in states({ keeps: ["2026-12-10"] })[1], false, "the decision is not stored");
  refused(current, { takes: [take({ supersedes: ["2026-12-01"] })] }, /no live read of 2026-12-01 to supersede/);
});

test("an older general read of the same bracket stays only when the batch keeps it", () => {
  const note = (over = {}) => { const { claim, ...rest } = take({ creator: "Everyone", note: "Tops the week's scores.", ...over }); return rest; };
  const prediction = { ...note({ date: "2026-12-10", url: link("old00000001"), note: "Will be strong at launch." }), superseded: false };
  const states = extra => { const r = land(base({ creatorTakes: { metaNotes: [prediction] } }), { metaNotes: [note(extra)] }); assert.deepEqual(r.errors, []); return r.data.creatorTakes.metaNotes.map(t => t.superseded); };
  assert.deepEqual(states({}), [true, false]);
  assert.deepEqual(states({ keeps: ["2026-12-10"] }), [false, false], "another kind of read stands beside it");
});

test("a read is refused when its author, spec, bracket or video does not fit", () => {
  refused(base(), { takes: [take({ creator: "Stranger" })] }, /not a registered Druid creator/);
  refused(base(), { takes: [take({ creator: "Everyone" })] }, /not a registered Druid creator/);
  refused(base(), { metaNotes: [{ ...take(), claim: undefined, note: "Up." }] }, /not a registered general creator/);
  refused(base(), { takes: [take({ spec: "Balance" })] }, /registered for Guardian only/);
  refused(base(), { takes: [take({ bracket: undefined })] }, /say which bracket/);
  refused(base(), { takes: [take({ claim: "" })] }, /"claim" is empty/);
  refused(base(), { takes: [take({ date: "2026-12-25" })] }, /in the future/);
  refused(base({ creatorTakes: { takes: [onFile({ date: "2026-12-23", url: link("new00000001") })] } }), { takes: [take()] }, /already on file/);
  refused(base(), { take: [] }, /unknown batch key take/);
  refused(base(), {}, /nothing to land/);
});

test("two separate claims from one video land together", () => {
  const r = land(base(), { takes: [take(), take({ claim: "And tankier." })] });
  assert.deepEqual([r.errors, r.data.creatorTakes.takes.map(t => t.superseded)], [[], [false, false]]);
});

/* A spoken tier (owner decision 2026-12-25): the batch gives the list, the script counts. */
test("a ranked list gives each read its place and its word, ties sharing the mean place", () => {
  const ranked = (role, sizes, lane = "takes") => {
    const names = Array.from({ length: sizes.flat().reduce((a, b) => a + b, 0) }, (_, i) => `S${i + 1}`), current = base();
    current.specs = names.map(spec => ({ class: "Druid", spec, role }));
    current.community.classes[0].creators[0].specs = undefined;
    let from = 0;
    const tiers = sizes.map(size => names.slice(from, from += size).map(n => `${n} Druid`));
    const creator = lane === "takes" ? "Bear" : "Everyone";
    const reads = names.map(spec => { const { claim, sentiment, ...rest } = take({ spec, creator }); return lane === "takes" ? { ...rest, claim } : { ...rest, note: claim }; });
    const r = land(current, { [lane]: reads, lists: [{ creator, date: "2026-12-23", bracket: "mplus", patchContext: "12.2 PTR", role, tiers }] });
    assert.deepEqual(r.errors, []);
    return r.data.creatorTakes[lane];
  };
  const words = reads => reads.map(t => t.sentiment);
  const thirds = (...counts) => ["buff", "neutral", "nerf"].flatMap((w, i) => Array(counts[i]).fill(w));
  const singles = n => Array(n).fill(1);
  assert.deepEqual(words(ranked("DPS", singles(27))), thirds(9, 9, 9));
  assert.deepEqual(words(ranked("Healer", singles(7))), thirds(2, 3, 2));
  assert.deepEqual(words(ranked("Tank", singles(6))), thirds(2, 2, 2));
  assert.deepEqual(ranked("Healer", [1, 3, 2, 1]).map(t => [t.listPlace.place, t.listPlace.of, t.sentiment]),
    [[1, 7, "buff"], [3, 7, "neutral"], [3, 7, "neutral"], [3, 7, "neutral"], [5.5, 7, "nerf"], [5.5, 7, "nerf"], [7, 7, "nerf"]]);
  assert.deepEqual(words(ranked("Tank", [6])), Array(6).fill("neutral"), "one tier for everyone ranks nobody");
  assert.deepEqual(words(ranked("Tank", singles(6), "metaNotes")), ["positive", "positive", "neutral", "neutral", "negative", "negative"]);
});

test("a landed list without a saved ranking is named, because the page shows only saved ones", () => {
  const lines = (creatorPredictions, over = {}) => {
    const current = { ...base(), creatorPredictions };
    current.specs = ["Guardian", "Balance"].map(spec => ({ class: "Druid", spec, role: "Tank" }));
    const { sentiment, ...read } = take(over), r = land(current, { takes: [read], lists: [{ creator: "Bear", date: read.date, bracket: "mplus", patchContext: read.patchContext.slice(0, 8), role: "Tank", tiers: [["Guardian Druid"], ["Balance Druid"]] }] });
    assert.deepEqual(r.errors, []);
    return r.lines.filter(l => /creator-predictions\.json/.test(l));
  };
  const panel = (over = {}) => ({ panels: [{ creator: "Bear", date: "2026-12-23", scope: { brackets: ["mplus"], roles: ["Tank"] }, nativeOrder: ["S", "A"],
    rows: [["Guardian", "S"], ["Balance", "A"]].map(([spec, tier]) => ({ key: "Druid|" + spec, bracket: "mplus", tier, context: "12.2 PTR — a list" })), ...over }] });
  assert.match(lines({ panels: [] }).join(), /the page does not show the Tank list of Bear \(2026-12-23, mplus\): save all of it/);
  assert.equal(lines(panel()).length, 0);
  assert.equal(lines(panel({ date: "2026-12-20" })).length, 1, "an older ranking of theirs is not this one");
});

test("a ranked list is refused when it cannot give a place, and touches only its own video day, bracket and patch", () => {
  const current = base(), specs = ["Guardian", "Balance", "Feral", "Moon", "Sun", "Star", "Sky"];
  current.specs = specs.map(spec => ({ class: "Druid", spec, role: "Tank" }));
  const names = specs.map(s => `${s} Druid`), list = (over = {}) => ({ creator: "Bear", date: "2026-12-23", bracket: "mplus", patchContext: "12.2 PTR", role: "Tank", tiers: names.map(n => [n]), ...over });
  const { sentiment, ...unsaid } = take();
  assert.deepEqual(land(current, { takes: [unsaid], lists: [list({ tiers: names.slice(0, 4).map(n => [n]) })] }).data.creatorTakes.takes[0].listPlace, { place: 1, of: 4 }, "half of the role is enough");
  refused(current, { takes: [unsaid], lists: [list({ tiers: names.slice(0, 3).map(n => [n]) })] }, /ranks 3 of 7 Tank specs\. Under half/);
  refused(current, { takes: [take({ sentiment: "nerf" })], lists: [list()] }, /Guardian Druid is 1 of 7, which reads "buff", not "nerf"/);
  refused(current, { takes: [unsaid], lists: [list({ tiers: [names, ["Holy Priest"]] })] }, /not a Tank spec: Holy Priest/);
  refused(current, { takes: [unsaid], lists: [list({ tiers: [names, ["Feral Druid"]] })] }, /stands in it twice/);
  for (const other of [{ bracket: "raid" }, { date: "2026-12-22" }, { creator: "Cat" }, { patchContext: "Season 2 live" }]) refused(current, { takes: [take()], lists: [list(other)] }, /no read in this batch has the same creator, date, bracket and patchContext opening/);
  refused(current, { takes: [take()], lists: [list({ patchContext: undefined })] }, /say how its reads' patchContext opens/);
  const live = take({ sentiment: "nerf", patchContext: "Season 2 live (12.1.7) — M+", claim: "Weak today." }), both = land(current, { takes: [unsaid, live], lists: [list()] });
  assert.deepEqual([both.errors, both.data.creatorTakes.takes.map(t => [t.sentiment, t.listPlace?.place])], [[], [["buff", 1], ["nerf", undefined]]], "a PTR list says nothing about the live read of the same video");
  assert.deepEqual(land(current, { takes: [unsaid, { ...live, sentiment: undefined }], lists: [list(), list({ patchContext: "Season 2 live", tiers: [...names].reverse().map(n => [n]) })] }).data.creatorTakes.takes.map(t => t.sentiment), ["buff", "nerf"], "one day can hold a list for each");
});

test("a set review replaces an older one of this cycle, never a newer one", () => {
  const review = { class: "Druid", spec: "Balance", asOf: "2026-12-20", author: "Owl", source: "https://example.com", summary: "Good." };
  const have = (asOf, marker = "12.2 PTR") => base({ review: { marker, asOf, author: "Hoot", source: "x", summary: "y" } });
  assert.deepEqual(land(have("2026-12-10"), { setReviews: [review] }).data.specs[1].ptrSetReview, { marker: "12.2 PTR", asOf: "2026-12-20", author: "Owl", source: "https://example.com", summary: "Good." });
  refused(have("2026-12-21"), { setReviews: [review] }, /a newer one is on file \(Hoot, 2026-12-21\)/);
  assert.deepEqual(land(have("2026-12-21", "12.1 PTR"), { setReviews: [review] }).errors, [], "last cycle's review does not count");
  refused(base(), { setReviews: [{ ...review, asOf: "2026-12-02" }] }, /not a date inside the open cycle/);
  refused(base(), { setReviews: [{ ...review, spec: "Moon" }] }, /no such spec/);
});

test("a video keeps one record, its richest: the weaker ones go, and a dropped skip reason is printed", () => {
  const lanes = batch => land(base(), batch).data.pendingTranscripts;
  assert.deepEqual(lanes({ takes: [take({ url: link("queue000001") })] }).videos, []);
  const r = lanes({ videos: { skipped: [{ id: "queue000001", creator: "Bear", title: "Waiting", reason: "a vlog" }], queue: [{ id: "next0000001", creator: "Bear", title: "Next", published: "2026-12-24" }], seen: ["seen0000002"] } });
  assert.deepEqual(r.videos, [{ id: "next0000001", creator: "Bear", title: "Next", published: "2026-12-24", queuedAt: TODAY }]);
  assert.deepEqual([r.skipped[1].verifiedAt, r.seen], [TODAY, ["seen0000001", "seen0000002"]]);
  assert.deepEqual(lanes({ takes: [take({ url: link("seen0000001") })] }).seen, []);
  assert.deepEqual(lanes({ videos: { skipped: [{ id: "seen0000001", creator: "Bear", title: "Old", reason: "a vlog" }] } }).seen, []);
  const reopened = land(base(), { takes: [take({ url: link("skip0000001") })] });
  assert.deepEqual(reopened.data.pendingTranscripts.skipped, []);
  assert.match(reopened.lines.join("\n"), /no longer skipped: skip0000001, whose reason was "nothing on tuning"/);
  refused(base(), { videos: { queue: [{ id: "seen0000001" }] } }, /seen0000001: already on record/);
  assert.equal(videoId("https://www.youtube.com/watch?v=abcdefghijk&t=5"), "abcdefghijk");
});

test("the input is left alone, only new validation errors refuse, and every changed file is named", () => {
  const current = base(), before = structuredClone(current);
  const r = land(current, { takes: [take()], latest: { Bear: "read new00000001" } }, () => ["an old fault"]);
  assert.deepEqual([r.errors, r.changed], [[], ["creatorTakes", "community"]]);
  assert.equal(r.data.community.classes[0].creators[0].latest, "read new00000001");
  assert.deepEqual(current, before);
  assert.deepEqual(land(current, { takes: [take()] }, d => (d.creatorTakes.takes.length ? ["a new fault"] : [])).errors, ["a new fault"]);
  refused(current, { latest: { Nobody: "x" } }, /no creator is called Nobody/);
});
