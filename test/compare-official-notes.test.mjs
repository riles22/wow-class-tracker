import { test } from "node:test";
import assert from "node:assert/strict";
import { compareLedger, comparePtrPosts } from "../src/compare-official-notes.mjs";

const section = (id, text, cls = "Druid") => ({ id, date: "2026-12-10", category: "Classes", class: cls, text, resolution: { disposition: "not-applicable" } });
const source = (checkedAt, ...sections) => ({ checkedAt, posts: [{ postNumber: 1, version: 3, sections }] });
const ledger = (...args) => ({ sources: { live: source(...args) } });
const read = { sources: { live: { status: "success" } } };
const saved = ledger("2026-12-23T10:00:00Z", section("a", "Maul up"), section("b", "Rake up"));

test("a ledger whose only change is its check time needs no review", () => {
  const r = compareLedger(saved, ledger("2026-12-24T10:00:00Z", section("a", "Maul up"), section("b", "Rake up")), read);
  assert.equal(r.same, true);
  assert.match(r.lines[0], /unchanged, checked 2026-12-23T10:00:00Z -> 2026-12-24T10:00:00Z/);
});

test("new, edited and removed sections are named, and stop the install", () => {
  const r = compareLedger(saved, ledger("2026-12-24T10:00:00Z", section("a", "Maul down"), section("c", "Hex up", "Shaman")), read);
  assert.equal(r.same, false);
  assert.deepEqual(r.lines.slice(1).map(l => l.trim()), ["edited: 2026-12-10 Classes › Druid (not-applicable)", "new: 2026-12-10 Classes › Shaman (not-applicable)", "removed: 2026-12-10 Classes › Druid"]);
  const bumped = structuredClone(saved);
  bumped.sources.live.posts[0].version = 4;
  assert.match(compareLedger(saved, bumped, read).lines[0], /no section\(s\) to review, but a post's version or text moved/);
});

test("a source that was not read keeps its saved ledger, and a source on one side only is an owner change", () => {
  assert.match(compareLedger(saved, saved, { sources: { live: { status: "unreachable" } } }).lines[0], /unreachable\. Its saved ledger stands/);
  assert.equal(compareLedger(saved, saved, {}).same, false);
  assert.match(compareLedger(saved, { sources: {} }, read).lines[0], /only in the saved ledger, an owner change/);
});

test("a development-notes post needs review when it has no entry, or was edited since the version its entry names", () => {
  const topic = { id: "ptr-notes", topicId: 77, slug: "notes" };
  const evidence = posts => ({ ptrNotes: { "ptr-notes": { status: "success", posts: posts.map(([postNumber, version]) => ({ postNumber, version, updatedAt: "2026-12-10T20:00:00Z" })) } } });
  const entry = (forumPostNumber, label) => ({ forumPostNumber, label, date: "2026-12-08", forumUrl: "https://us.forums.blizzard.com/en/wow/t/notes/77/" + forumPostNumber });
  const builds = [entry(1, "Build 1"), entry(8, "Build 2, re-read 2026-12-11 at version 3 (first read at version 1)")];
  const open = posts => comparePtrPosts(evidence(posts), builds, [topic]);
  assert.equal(open([[1, 1], [8, 3]]).same, true);
  assert.match(open([[1, 2], [8, 3]]).lines[1], /#1 is at version 2 .*its entry was read at version 1/);
  assert.match(open([[8, 4], [9, 1]]).lines.join("\n"), /#8 is at version 4[\s\S]*#9 .*has no feed entry.*\/77\/9/);
  assert.match(comparePtrPosts({}, builds, [topic]).lines[0], /no receipt/);
  assert.equal(comparePtrPosts({}, builds, []).same, true, "between cycles there is no thread to compare");
});
