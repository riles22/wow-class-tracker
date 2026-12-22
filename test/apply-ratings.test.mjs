import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, cp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { applyRatings, twoReadLetter } from "../src/apply-ratings.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let root;

before(async () => {
  root = await mkdtemp(path.join(tmpdir(), "tracker-ratings-"));
  await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
});
after(async () => { await rm(root, { recursive: true, force: true }); });

const specsPath = () => path.join(root, "data", "specs.json");
const input = async rows => {
  const p = path.join(root, "ratings.json");
  await writeFile(p, JSON.stringify(rows));
  return p;
};

test("an unmatched ratings row refuses the merge and leaves specs.json untouched", async () => {
  const before_ = await readFile(specsPath(), "utf8");
  const p = await input([
    { class: "Rogue", spec: "Outlaw", bracket: "raid", source: "icyveins", tier: "A" },
    { class: "Mage", spec: "Chronomancer", bracket: "raid", source: "icyveins", tier: "S" } // not a spec
  ]);
  await assert.rejects(applyRatings(p, root), /did not match any spec — nothing written/);
  assert.equal(await readFile(specsPath(), "utf8"), before_);
});

test("a tier outside the source's scale fails validation and writes nothing", async () => {
  const before_ = await readFile(specsPath(), "utf8");
  const p = await input([{ class: "Rogue", spec: "Outlaw", bracket: "raid", source: "icyveins", tier: "SS" }]);
  await assert.rejects(applyRatings(p, root), /failed validation — nothing written/);
  assert.equal(await readFile(specsPath(), "utf8"), before_);
});

test("a valid row lands in ratings[bracket][source], creating the path as needed", async () => {
  const p = await input([{ class: "Rogue", spec: "Outlaw", bracket: "mplus", source: "icyveins", tier: "B" }]);
  const result = await applyRatings(p, root);
  assert.equal(result.applied, 1);
  const specs = JSON.parse(await readFile(specsPath(), "utf8"));
  assert.equal(specs.find(s => s.class === "Rogue" && s.spec === "Outlaw").ratings.mplus.icyveins, "B");
});

/* The two-read rule (audit 2026-12-21, A5): Archon redraws its bands daily, so its new letter
   counts only when two different days show it. */
const replay = letters => {
  let held = { tier: null, pending: null };
  return letters.map((tier, i) => (held = twoReadLetter(held.tier, held.pending, tier, `2030-01-0${i + 1}`)).tier).join("");
};
test("a two-read letter moves on the second agreeing day, and a one-day blip never lands", () => {
  assert.equal(replay(["A", "B", "A", "A"]), "AAAA", "a letter that comes straight back never moved");
  assert.equal(replay(["A", "B", "B", "B"]), "AABB", "a real change lands one day late");
  assert.equal(replay(["A", "B", "C", "B"]), "AAAA", "two different new letters do not confirm each other");
  assert.equal(replay(["A", "B", "C", "C"]), "AAAC");
  const once = twoReadLetter("A", null, "B", "2030-01-02");
  assert.deepEqual(once, { tier: "A", pending: { tier: "B", seen: "2030-01-02" } });
  assert.deepEqual(twoReadLetter("A", once.pending, "B", "2030-01-02"), once, "the same day read twice is one read");
  assert.deepEqual(twoReadLetter(null, null, "B", "2030-01-02"), { tier: "B", pending: null }, "a first letter lands at once");
  assert.deepEqual(twoReadLetter("A", once.pending, null, "2030-01-03"), { tier: null, pending: null }, "a removed placement lands at once");
});

test("the rule holds only the sources scales.json names, and never across a season change", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "tracker-two-read-"));
  try {
    await cp(path.join(ROOT, "data"), path.join(dir, "data"), { recursive: true });
    const at = f => path.join(dir, "data", f);
    const read = async f => JSON.parse(await readFile(at(f), "utf8"));
    const write = (f, v) => writeFile(at(f), JSON.stringify(v, null, 2) + "\n");
    const rows = path.join(dir, "rows.json");
    const apply = async (source, tier, date) => {
      await writeFile(rows, JSON.stringify([{ class: "Rogue", spec: "Outlaw", bracket: "raid", source, tier }]));
      const result = await applyRatings(rows, dir, date);
      const spec = (await read("specs.json")).find(s => s.class === "Rogue" && s.spec === "Outlaw");
      return { letter: spec.ratings.raid[source], waits: spec.pendingRatings?.raid?.[source] ?? null, held: result.held.length };
    };
    // a known start, and a saved day whose registry agrees with the one on disk
    const specs = await read("specs.json");
    const outlaw = specs.find(s => s.class === "Rogue" && s.spec === "Outlaw");
    outlaw.ratings.raid = { ...outlaw.ratings.raid, archon: "A", method: "A" };
    for (const s of specs) delete s.pendingRatings;
    await write("specs.json", specs);
    const sources = await read("sources.json");
    const newest = "history/" + (await readdir(at("history"))).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1);
    const saveDay = async () => write(newest, { ...await read(newest), sourceReceipts: { sources } });
    await saveDay();

    assert.deepEqual(await apply("method", "B", "2999-01-02"), { letter: "B", waits: null, held: 0 }, "Method is not under the rule");
    assert.deepEqual(await apply("archon", "B", "2999-01-02"), { letter: "A", waits: { tier: "B", seen: "2999-01-02" }, held: 1 });
    assert.deepEqual(await apply("archon", "B", "2999-01-03"), { letter: "B", waits: null, held: 0 });

    // the page moves to another season: its letters are a new list, not a redrawn band
    for (const p of sources.find(s => s.id === "archon").pages) p.seasonVerified = "s1";
    await saveDay();
    assert.deepEqual(await apply("archon", "A", "2999-01-04"), { letter: "A", waits: null, held: 0 });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
