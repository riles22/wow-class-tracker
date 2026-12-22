/* The number check on new PTR feed lines (audit 2026-12-21, A3). The post below is made up
   in the shape of a real one: class, then spec or hero talents, then the change, plus a
   second part listing the set bonuses. On 2026-12-21 the rule was also run over the 92 real
   lines of the 12.2 cycle against the live topic: no false alarm. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PTR_NOTE_SOURCES, openPtrNoteSources, noteOutline } from "../src/official-notes.mjs";
import { fetchOfficialNotes } from "../src/fetch-official-notes.mjs";
import { checkOfficialNotes } from "../src/check-official-notes.mjs";
import { checkPtrLines, citedPost, lineProblems, tuningNumbers, wasPairs } from "../src/ptr-note-numbers.mjs";
import { PHASES } from "../src/render.mjs";

const SOURCE = Object.freeze({ id: "ptr-notes-test", topicId: 999001, slug: "test-ptr-development-notes", patch: "12.2", era: "ptr", mode: "staff-posts", title: "Test PTR Development Notes" });
const URL9 = `https://us.forums.blizzard.com/en/wow/t/${SOURCE.slug}/${SOURCE.topicId}/9`;
const specs = [["Demon Hunter", "Havoc"], ["Hunter", "Marksmanship"], ["Priest", "Holy"], ["Priest", "Shadow"], ["Rogue", "Assassination"], ["Rogue", "Subtlety"]]
  .map(([cls, spec]) => ({ class: cls, spec }));
const li = (text, ...inner) => `<li>${text}${inner.length ? `<ul>${inner.join("")}</ul>` : ""}</li>`;
const HTML = `<p>We are making changes ahead of testing in 2 raids.</p><h2>CLASSES</h2><ul>${[
  li("DEMON HUNTER", li("Havoc", li("All damage reduced by 10%."))),
  li("HUNTER", li("Marksmanship", li("All damage dealt increased by 5%."))),
  li("PRIEST", li("Shadow", li("Mind Blast damage increased by 25%.")),
    li("Holy", li("All healing reduced by 15%."), li("Cosmic Ripple healing increased by 15%."), li("Halo strikes for 30% (was 26%)."), li("<s>Heal cost reduced by 7%.</s>"), li("Renew lasts two seconds longer."))),
  li("ROGUE", li("Assassination", li("Midnight Season 3 2-Set Bonus: Void Wave damage increased by 20%.")), li("Subtlety", li("All damage reduced by 13%."))),
].join("")}</ul>`;
const POST = noteOutline(HTML);
const problems = line => lineProblems(line, POST, specs, "12.2");

test("a tuning line passes only with the number and direction the post states", () => {
  for (const ok of ["All damage reduced by 13%.", "All damage -13%.", "All damage −13%.", "13% reduced damage."]) assert.deepEqual(problems(`Subtlety Rogue — ${ok}`), [], ok);
  // The audit's own case: a nerf typed as a buff.
  for (const wrong of ["All damage +13%.", "All damage increased by 13%.", "13% increased damage."]) {
    assert.match(problems(`Subtlety Rogue — ${wrong}`).join(), /up, the post moves it down/, wrong);
  }
  assert.match(problems("Subtlety Rogue — All damage reduced by 31%.").join(), /31% is not in the post/);
  // A head that is not a known spec still has its numbers read, against the whole post.
  assert.deepEqual(problems("All healers: healing reduced by 15%."), []);
  assert.match(problems("All healers: healing reduced by 16%.").join(), /16%/);
});

test("a line reads its own class, never a sibling spec or a class with a longer name", () => {
  assert.match(problems("Subtlety Rogue — Void Wave damage increased by 20%.").join(), /20% is not/);
  assert.match(problems("Marksmanship Hunter — All damage reduced by 10%.").join(), /10% is not/);
  assert.deepEqual(problems("Havoc Demon Hunter — All damage reduced by 10%."), []);
  assert.deepEqual(problems("Rogue (class-wide) — Void Wave +20%; all Subtlety damage -13%."), []);
});

test("one number used both ways in a spec is settled by the clause that reads like the line", () => {
  assert.deepEqual(problems("Holy Priest — All healing reduced by 15%; Cosmic Ripple healing increased by 15%."), []);
  assert.match(problems("Holy Priest — Cosmic Ripple healing reduced by 15%.").join(), /down, the post moves it up/);
  assert.match(problems("Holy Priest — All healing increased by 15%.").join(), /up, the post moves it down/);
});

test("a swapped \"now (was before)\" fails, and withdrawn text backs only a line that says so", () => {
  assert.deepEqual(problems("Holy Priest — Halo strikes for 30% (was 26%)."), []);
  assert.match(problems("Holy Priest — Halo strikes for 26% (was 30%).").join(), /wrong way round/);
  assert.match(problems("Holy Priest — Heal cost reduced by 7%.").join(), /7% is not/);
  assert.deepEqual(problems("Holy Priest — the 7% Heal cost reduction has been reverted."), []);
  assert.deepEqual(wasPairs("damage by 10%/20% (was 5%/10%)"), [[10, 5], [20, 10]]);
});

test("numbers that name things are not tuning, and cannot vouch for tuning", () => {
  assert.deepEqual(problems("Assassination Rogue — Midnight Season 3 2-Set Bonus (post #9, 2026-12-10, December 10, us.forums topic 2451978, new in 12.2): Void Wave damage increased by 20%."), []);
  assert.match(problems("Assassination Rogue — Void Wave damage increased by 2%.").join(), /2% is not/);
  assert.deepEqual(problems("Holy Priest — Renew lasts 2 seconds longer."), [], "a small number the post spells out");
  assert.deepEqual(tuningNumbers("costs 1,500 mana (-10%), hits 1-3 targets").map(n => [n.value, n.percent, n.direction]), [[1500, false, null], [10, true, -1], [1, false, null], [3, false, null]]);
});

test("citedPost reads topic and post off a forum address only", () => {
  assert.deepEqual(citedPost(URL9), { topicId: 999001, postNumber: 9 });
  assert.deepEqual(citedPost(URL9.replace(/\/9$/, "")), { topicId: 999001, postNumber: 1 });
  assert.deepEqual(citedPost("https://us.forums.blizzard.com/en/wow/t/999001/9"), { topicId: 999001, postNumber: 9 });
  for (const other of ["https://example.com/en/wow/t/x/999001/9", "not a url", undefined, null]) assert.equal(citedPost(other), null);
});

const build = (highlights, over = {}) => ({ date: "2026-12-10", kind: "build", realm: "ptr", patch: "12.2", forumUrl: URL9, highlights, ...over });
const GOOD = "Subtlety Rogue — All damage reduced by 13%.", BAD = "Subtlety Rogue — All damage increased by 13%.";
const saved = { [SOURCE.id]: { topicId: SOURCE.topicId, status: "success", posts: [{ postNumber: 9, text: POST }] } };
const down = { [SOURCE.id]: { topicId: SOURCE.topicId, status: "unreachable", details: "HTTP 503", posts: [] } };
const run = (now, before, notes = saved) => checkPtrLines({ ptrBuilds: { builds: now }, baseBuilds: { builds: before }, notes, specs, sources: [SOURCE] });

test("only new and changed PTR lines are checked, and they fail closed", () => {
  assert.deepEqual(run([build([GOOD])], []), { errors: [], warnings: [] });
  assert.match(run([build([BAD])], []).errors.join(), /2026-12-10 build "Subtlety Rogue.*post moves it down \(post 9\)/);
  assert.equal(run([build([BAD])], [build([GOOD])]).errors.length, 1, "an edited line is a new line");
  assert.deepEqual(run([build([BAD])], [build([BAD])]).errors, [], "a line already committed is not re-read");
  assert.equal(run([build([BAD], { realm: "live" })], []).errors.length, 1, "relabelling the realm does not avoid the check");
  assert.match(run([build([GOOD], { forumUrl: URL9.replace(/9$/, "11") })], []).errors.join(), /post 11 is not among/);
  assert.match(run([build([GOOD], { forumUrl: "https://us.forums.blizzard.com/en/wow/t/other/5/2" })], []).errors.join(), /topic 5, which PTR_NOTE_SOURCES does not name/);
});

test("an unreadable topic stops a new line, not the night", () => {
  assert.deepEqual(run([build([GOOD])], [build([GOOD])], down).errors, []);
  for (const notes of [down, {}, null]) assert.match(run([build([GOOD])], [], notes).errors.join(), /were not saved this run/);
});

test("a PTR hotfix round has no forum post, so it is named instead of checked", () => {
  const { errors, warnings } = run([build([BAD], { kind: "hotfix", forumUrl: undefined, wowheadUrl: "https://www.wowhead.com/news=1" })], []);
  assert.deepEqual(errors, []);
  assert.match(warnings.join(), /1 new line\(s\) cite no official forum post/);
});

test("the collector saves the open cycle's posts and the gate reads them", async () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const post = (number, html, staff = true) => ({ id: number, topic_id: SOURCE.topicId, post_number: number, staff, version: 1, updated_at: "2026-12-10T01:00:00Z", cooked: html });
  const collect = fetchJSON => fetchOfficialNotes({ specs, now, sources: [], ptrSources: [SOURCE], fetchJSON });
  const { evidence, pending } = await collect(async () => ({ id: SOURCE.topicId, title: "Midnight: Test PTR Development Notes", post_stream: { posts: [post(1, "<p>Opening.</p>"), post(9, HTML), post(10, "<p>a player</p>", false)], stream: [1, 9, 10] } }));
  assert.deepEqual(evidence.sources, {}, "PTR notes never join the reviewed live sources");
  assert.deepEqual(pending.sources, {}, "and so ask for no ledger block");
  assert.deepEqual(evidence.ptrNotes[SOURCE.id].posts.map(p => p.postNumber), [1, 9]);
  const gate = (notes, highlights) => checkOfficialNotes({ ledger: { schemaVersion: 1, sources: {} }, evidence: notes, baseLedger: null, specs, now, sources: [], ptrSources: [SOURCE],
    ptrBuilds: { builds: [build(highlights)] }, baseBuilds: { builds: [build([GOOD])] } });
  assert.deepEqual(gate(evidence, [GOOD]), { errors: [], warnings: [] });
  assert.equal(gate(evidence, [GOOD, BAD]).errors.length, 1);
  const failed = (await collect(async () => { throw Error("HTTP 503"); })).evidence;
  assert.deepEqual(gate(failed, [GOOD]).errors, []);
  assert.match(gate(failed, [GOOD]).warnings.join(), /not saved \(HTTP 503\)/);
  assert.equal(gate(failed, [GOOD, BAD]).errors.length, 1);
});

test("an open cycle has its topic configured, and between cycles there is none", () => {
  assert.deepEqual(openPtrNoteSources(null), []);
  assert.deepEqual(openPtrNoteSources({ label: "12.2 PTR" }).map(s => s.topicId), [2437748]);
  if (PHASES.ptr) assert.equal(openPtrNoteSources().length, 1, `add the ${PHASES.ptr.label} notes topic to PTR_NOTE_SOURCES (src/official-notes.mjs)`);
  assert.equal(new Set(PTR_NOTE_SOURCES.map(s => s.id)).size, PTR_NOTE_SOURCES.length);
});
