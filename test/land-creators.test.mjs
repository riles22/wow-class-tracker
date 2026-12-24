import { test } from "node:test";
import assert from "node:assert/strict";
import { landCreators, videoId } from "../src/land-creators.mjs";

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
  assert.deepEqual(landed([onFile({ date: "2026-12-23" })]), [false, false], "one day's separate claims both stand");
});

test("a video older than what is on file lands already superseded", () => {
  assert.deepEqual(landed([onFile({ date: "2026-12-24" })]), [false, true]);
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
