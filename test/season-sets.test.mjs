/* src/season-sets.mjs prepares the next season's 40 tier sets (2026-12-21, audit B2). Every
   fixture here carries its own cycle, feed and roster, so neither a new development-notes
   post nor the season switch itself can move these tests. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import path from "node:path";
import { applySets, checkSets, describeCheck, draftSets, setTarget } from "../src/season-sets.mjs";
import { newestSetLineDate, tierSetUpkeepBuilds } from "../src/validate.mjs";
import { PHASES } from "../src/normalize.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const open = { liveSeason: "s2", liveLabel: "12.1", seasonOrder: ["s1", "s2", "s3"],
  seasonLabels: { s1: "12.0.7", s2: "12.1", s3: "12.2" }, ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
const switched = { ...open, liveSeason: "s3", liveLabel: "12.2", ptr: null };
const specs = [
  { class: "Mage", spec: "Frost", tierSet: { set2: "old 2", set4: "old 4", source: "https://example.test/s2", asOf: "2026-08-15" } },
  { class: "Mage", spec: "Fire" }, { class: "Rogue", spec: "Outlaw" },
];
const post = (date, n, highlights, extra = {}) => ({ date, kind: "build", realm: "ptr", patch: "12.2", forumPostNumber: n,
  forumUrl: `https://us.forums.blizzard.com/en/wow/t/notes/1/${n}`, specsAffected: specs.map(s => `${s.spec} ${s.class}`), highlights, ...extra });
const builds = [ // newest first, as the feed is
  post("2026-12-10", 9, [
    "Frost Mage — All damage increased by 2%; Midnight Season 3 2-Set Bonus: Bolt damage reduced by 30%; Midnight Season 3 4-Set Bonus: redesigned — Orb now echoes (developers’ note: simpler; easier to read).",
    "Fire Mage — added a highlight when the Season 3 set bonus is ready."]),
  post("2026-12-08", 8, ["Frost Mage — Midnight Season 3 2-Set Bonus: Bolt now also slows."]),
  post("2026-12-07", null, ["Frost Mage — Midnight Season 2 2-Set Bonus: Shard damage increased by 5%."], { realm: "live", patch: "12.1.7" }),
  post("2026-12-03", 1, [
    "Frost Mage — Ice Lance damage increased by 5%. Season 3 class set (new design): 2-Set Bonus: Orb fires Bolts. 4-Set Bonus: Orb cools down 15 seconds sooner. Uses RPPM.",
    "Fire Mage — Season 3 class set (new design): 2-Set Bonus: Ignite builds. 4-Set Bonus: Meteor erupts."]),
  post("2026-06-10", 2, ["Outlaw Rogue — Season 2 class set (new design): 2-Set Bonus: a. 4-Set Bonus: b."], { patch: "12.1" }),
];
const context = { specs, builds, phases: open, today: "2027-02-20" };
const sign = (draft, reviewed, edit = {}) => ({ ...draft, sets: draft.sets.map(r => ({ ...r, reviewed, ...edit })) });

test("a draft is the feed's own text, with each later change dated and every entry cited", () => {
  const draft = draftSets(context), [frost, fire, outlaw] = draft.sets;
  assert.deepEqual([draft.season, draft.patch, draft.since], ["s3", "12.2", "2026-12-03"]);
  assert.equal(frost.set2, "Orb fires Bolts. (2026-12-08 build: Bolt now also slows.) (2026-12-10 build: Bolt damage reduced by 30%.)");
  assert.equal(frost.set4, "Orb cools down 15 seconds sooner. Uses RPPM. (2026-12-10 build: redesigned — Orb now echoes (developers’ note: simpler; easier to read).)");
  assert.deepEqual([frost.asOf, frost.source, frost.reviewed], ["2026-12-10", builds[0].forumUrl, null]);
  assert.deepEqual(frost.from.map(f => [f.what, f.date, f.post]), [["new design", "2026-12-03", 1],
    ["2-set change", "2026-12-08", 8], ["2-set change", "2026-12-10", 9], ["4-set change", "2026-12-10", 9]]);
  assert.ok(!JSON.stringify(frost).includes("Shard"), "the live season's set is not the next one's");
  // Nothing is invented: every sentence of the draft is in the feed.
  const feed = builds.flatMap(b => b.highlights).join("\n");
  for (const f of [...frost.from, ...fire.from].filter(f => f.text)) assert.ok(feed.includes(f.text), f.text);

  assert.equal(fire.set2, "Ignite builds.", "a line that names no bonus is not guessed into one");
  assert.deepEqual(fire.from.at(-1), { what: "mentions a set, not placed", date: "2026-12-10", post: 9, url: builds[0].forumUrl,
    text: "added a highlight when the Season 3 set bonus is ready." });
  assert.deepEqual(outlaw, { class: "Rogue", spec: "Outlaw", set2: null, set4: null, asOf: null, source: null, reviewed: null, from: [] },
    "another season's set is no draft for this one");
});

test("the check names what is missing, unreviewed, changed since, or wrong", () => {
  assert.deepEqual(checkSets(null, context).missing, ["Outlaw Rogue"], "with no file it reads the feed");
  const draft = draftSets(context);
  let r = checkSets(draft, context);
  assert.deepEqual([r.ready, r.missing, r.unreviewed], [0, ["Outlaw Rogue"], ["Frost Mage", "Fire Mage"]]);
  assert.match(describeCheck(r), /✗ s3 tier sets: 0 of 3 ready[\s\S]*no set text \(1\): Outlaw Rogue/);

  const done = sign(draft, "2027-02-14");
  Object.assign(done.sets[2], { set2: "a", set4: "b", asOf: "2027-02-14", source: "https://www.wowhead.com/item=1" });
  r = checkSets(done, context);
  assert.deepEqual([r.ready, r.missing, r.unreviewed, r.behind, r.invalid], [3, [], [], [], []]);
  assert.match(describeCheck(r), /✓ s3 tier sets: 3 of 3 ready/);

  // A set line newer than the review, in either realm, reopens that spec only.
  const later = post("2027-02-18", 40, ["Frost Mage — Midnight Season 3 4-Set Bonus: Orb damage increased by 10%."], { kind: "patch-notes", realm: "live" });
  r = checkSets(done, { ...context, builds: [later, ...builds] });
  assert.deepEqual([r.ready, r.behind], [2, ["Frost Mage (reviewed 2027-02-14, set line of 2027-02-18)"]]);

  for (const [edit, why] of [[{ reviewed: "2026-12-09" }, /must be a date from 2026-12-10/], [{ reviewed: "2027-03-01" }, /to 2027-02-20/],
    [{ reviewed: "yes" }, /reviewed "yes"/], [{ source: null }, /no source/], [{ spec: "Arcane" }, /not a roster spec/]]) {
    const bad = structuredClone(done);
    Object.assign(bad.sets[0], edit);
    const report = checkSets(bad, context);
    assert.ok(report.invalid.some(e => why.test(e)), JSON.stringify(edit));
    assert.ok(report.ready < 3);
  }
  assert.ok(checkSets({ ...done, sets: [...done.sets, done.sets[0]] }, context).invalid.some(e => e.includes("twice")));
});

test("a redraft keeps a reviewed record's wording and adds only what came after the review", () => {
  const mine = sign(draftSets(context), "2026-12-12", { set2: "My wording.", set4: "My wording." });
  assert.deepEqual(draftSets({ ...context, previous: mine }).sets[0], mine.sets[0]);
  const later = post("2026-12-15", 10, ["Frost Mage — Midnight Season 3 2-Set Bonus: reverted."]);
  const [frost, fire] = draftSets({ ...context, builds: [later, ...builds], previous: mine }).sets;
  assert.equal(frost.set2, "My wording. (2026-12-15 build: reverted.)");
  assert.deepEqual([frost.set4, frost.reviewed, frost.asOf, frost.from.length], ["My wording.", null, "2026-12-15", mine.sets[0].from.length + 1]);
  assert.deepEqual(fire, mine.sets[1], "the other specs keep their review");
  const rough = sign(mine, null);
  assert.equal(draftSets({ ...context, previous: rough }).sets[1].set2, "Ignite builds.", "an unreviewed record is drafted again");
});

test("what a line says about the set before it names a bonus is kept, and other tuning is not", () => {
  const line = post("2026-12-15", 10, ["Frost Mage — All damage increased by 2%; Midnight Season 3 Set Bonuses: Echo damage doubled; Midnight Season 3 4-Set Bonus: Orb echoes twice."]);
  const [frost] = draftSets({ ...context, builds: [line, ...builds] }).sets, last = frost.from.slice(-2);
  assert.deepEqual(last.map(f => [f.what, f.text]), [
    ["mentions a set, not placed", "All damage increased by 2%; Midnight Season 3 Set Bonuses: Echo damage doubled"], ["4-set change", "Orb echoes twice."]]);
  assert.equal(frost.from.filter(f => f.what === "mentions a set, not placed").length, 1, "the 2% of 2026-12-10 is no set change");
});

test("written wording outlives a redraft, but only a person's date makes a set ready", () => {
  const draft = draftSets(context), wrote = { written: "2026-12-10", set2: "Folded two.", set4: "Folded four." };
  const mine = { ...draft, sets: draft.sets.map((r, i) => i ? { ...r, ...(r.from.length && wrote) } : { ...r, ...wrote, open: ["Does the cut apply twice?"] }) };
  assert.deepEqual(draftSets({ ...context, previous: mine }).sets, mine.sets, "nothing newer, nothing touched");
  const r = checkSets(mine, context);
  assert.deepEqual([r.ready, r.waiting, r.unclear, r.unreviewed, r.missing], [0, ["Frost Mage", "Fire Mage"], ["Frost Mage"], [], ["Outlaw Rogue"]]);
  assert.match(describeCheck(r), /written, waiting for a person to read \(2\): Frost Mage, Fire Mage\n {2}with an open question \(1\): Frost Mage/);

  // A newer note goes behind the wording once, however often the draft is refreshed.
  const newer = { ...context, builds: [post("2026-12-15", 10, ["Frost Mage — Midnight Season 3 2-Set Bonus: reverted."]), ...builds] };
  const once = draftSets({ ...newer, previous: mine }), twice = draftSets({ ...newer, previous: once });
  assert.deepEqual([once.sets[0].set2, once.sets[0].written, once.sets[0].open], ["Folded two. (2026-12-15 build: reverted.)", "2026-12-15", ["Does the cut apply twice?"]]);
  assert.deepEqual(twice, once);
  assert.deepEqual(checkSets(once, newer).unreviewed, ["Frost Mage"], "a change that still has to be folded in is not ready to read");

  // A review leaves no question behind.
  const signed = { ...mine, sets: mine.sets.map(s => ({ ...s, reviewed: "2026-12-20" })) };
  assert.match(checkSets(signed, context).invalid.join("\n"), /Frost Mage is reviewed but still has an open question/);
});

test("finished sets move into specs.json only in the switch, and then satisfy the upkeep gate", () => {
  const done = sign(draftSets(context), "2027-02-14");
  assert.throws(() => applySets(done, { ...context, phases: open }), /PHASES\.liveSeason is "s2".*season switch commit/);
  assert.throws(() => applySets(done, { ...context, phases: switched }), /only 2 of 3 sets are ready/);
  Object.assign(done.sets[2], { set2: "a", set4: "b", asOf: "2027-02-14", source: "https://www.wowhead.com/item=1" });
  const after = applySets(done, { ...context, phases: switched });
  assert.deepEqual(after[0].tierSet, { set2: done.sets[0].set2, set4: done.sets[0].set4, source: done.sets[0].source, asOf: "2027-02-14" });
  assert.equal(specs[0].tierSet.set2, "old 2", "the input is not changed");
  const gate = tierSetUpkeepBuilds(builds, switched);
  for (const s of after) assert.ok(s.tierSet.asOf >= newestSetLineDate(s, gate), `${s.spec} ${s.class}`);
  // The live set's own date would not do: that is the failure this file exists to avoid.
  assert.ok(specs[0].tierSet.asOf < newestSetLineDate(specs[0], gate));
});

test("the target season comes from the open cycle, then from the file, and never from a guess", () => {
  assert.deepEqual(setTarget(null, open), { season: "s3", patch: "12.2", since: "2026-12-03" });
  assert.deepEqual(setTarget(null, { ...open, ptr: { ...open.ptr, label: "12.2" } }), { season: "s3", patch: "12.2", since: "2026-12-03" }, "the launch label changes nothing");
  assert.deepEqual(setTarget({ season: "s3", patch: "12.2", since: "2026-12-03" }, switched), { season: "s3", patch: "12.2", since: "2026-12-03" });
  assert.throws(() => setTarget(null, switched), /no next season to prepare/);
});

test("the command refuses data/, a file that is not a set file, and an early apply", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "season-sets-"));
  const run = (...args) => { try { return execFileSync(process.execPath, ["src/season-sets.mjs", ...args], { cwd: ROOT, encoding: "utf8", stdio: "pipe" }); }
    catch (error) { return error.stdout + error.stderr; } };
  try {
    const before = await readFile(path.join(ROOT, "data", "specs.json"), "utf8");
    assert.match(run("--draft", "data/s3-sets.json"), /outside data\//);
    assert.match(run("--draft"), /usage:/);
    const other = path.join(dir, "other.json");
    await writeFile(other, "{}");
    assert.match(run("--draft", other), /is not a set file/);
    if (PHASES.ptr) {
      const file = path.join(dir, "sets.json");
      assert.match(run("--draft", file), /✓ draft →/);
      const draft = JSON.parse(await readFile(file, "utf8"));
      assert.equal(draft.sets.length, 40);
      assert.ok(draft.sets.every(r => r.reviewed === null && (r.set2 == null || (r.source && r.from.length))), "every draft cites its entry and waits for a person");
      assert.match(run("--apply", file), /season switch commit/);
    }
    assert.equal(await readFile(path.join(ROOT, "data", "specs.json"), "utf8"), before);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
