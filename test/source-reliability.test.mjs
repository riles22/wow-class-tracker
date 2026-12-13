import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PHASES } from "../src/normalize.mjs";
import { publicationImpact, checkWowmeta, checkBloodmallet } from "../src/source-reliability.mjs";

const scales = JSON.parse(readFileSync(new URL("../data/scales.json", import.meta.url)));
const config = { requirements: [{ key: "editor", date: { type: "pages", sourceId: "editor" }, published: { maxAgeDays: 45 } }] };
const outlet = { id: "editor", name: "Editor", kind: "tier-list", scale: "method" };
const page = { bracket: "raid", role: "All", published: "2026-08-10", snapshot: "2026-12-12" };
const inputs = () => ({
  sources: [{ ...outlet, pages: [page, { ...page, bracket: "mplus", published: "2026-10-14" }] },
    { ...outlet, id: "other", pages: [] }, { ...outlet, id: "number", kind: "metrics" }],
  specs: [
    { class: "Mage", spec: "Fire", role: "DPS", ratings: {
      raid: { editor: "S", other: "C", number: "S" }, mplus: { editor: "C", other: "S" } } },
    { class: "Priest", spec: "Holy", role: "Healer", ratings: {
      raid: { editor: "C", other: "C" }, mplus: { editor: "A" } } }
  ],
  scales
});

test("old publications are measured independently with actual scales and keep the input intact", () => {
  const data = inputs(), before = structuredClone(data);
  const [raid, plus] = publicationImpact(config, data, "2026-12-12");
  assert.equal(raid.affected, 2);
  assert.deepEqual(raid.changes, [{ class: "Mage", spec: "Fire", from: "A", to: "C" }]);
  assert.equal(plus.affected, 2);
  assert.deepEqual(plus.changes.map(c => [c.from, c.to]), [["A", "S"], ["A", null]]);
  assert.deepEqual(data, before);
});

test("age uses publication, not capture, and follows role, eligibility and frozen votes", () => {
  const data = inputs();
  data.sources[0].pages = [{ ...page, role: "DPS" }, { ...page, ancillary: true }];
  assert.deepEqual(publicationImpact(config, data, "2026-09-24"), []); // exactly 45 days
  assert.equal(publicationImpact(config, data, "2026-09-25")[0].affected, 1);
  data.seasonFinal = { [PHASES.liveSeason]: {
    editor: { raid: { letters: { "Mage|Fire": "S" } } },
    other: { raid: { letters: { "Mage|Fire": "B" } } }
  } };
  data.sources[1].pages = [{ ...page, seasonVerified: "other-season" }];
  assert.equal(publicationImpact(config, data, "2026-12-12")[0].changes[0].to, "B");
  data.sources[0].pages[0].seasonVerified = "other-season";
  assert.deepEqual(publicationImpact(config, data, "2026-12-12"), []);
});

const metric = { source: "wowmeta", bracket: "mplus", name: "M+ lower-bound 95% CI rating", asOf: "2026-09-15", n: 100, value: 200.1 };
const spec = { class: "Mage", spec: "Fire", role: "DPS", metrics: [metric] };
const row = { classSpec: { className: "Mage", spec: "Fire" }, lowerBound: 200.14, numberOfCharacters: 100 };
const blocks = rows => ["dps", "tank", "hps"].map(categoryType => ({
  categoryType, sortField: "lowerBound", rankings: categoryType === "dps" ? rows : []
}));
const check = rows => checkWowmeta([spec], async url => url.endsWith("manifest.json") ?
  { snapshotDate: metric.asOf } : [...blocks(rows), { ...blocks([row])[0], keyRange: 10 }]);

test("a pinned WoWMeta manifest does not override changed ratings or sample sizes", async () => {
  assert.equal((await check([row])).status, "upstream-unchanged");
  for (const change of [{ lowerBound: 200.16 }, { numberOfCharacters: 101 }]) {
    assert.deepEqual((await check([{ ...row, ...change }])).changed, ["Fire Mage"]);
  }
  for (const bad of [[], [row, row], [{ ...row, lowerBound: null }]]) {
    assert.equal((await check(bad)).status, "invalid-rankings");
  }
  const urls = [];
  const result = await checkWowmeta([spec], async url => {
    urls.push(url);
    if (url.endsWith("manifest.json")) throw new Error("offline");
    return blocks([row]);
  });
  assert.equal(urls.length, 2);
  assert.deepEqual(result, { status: "collection-failed", unavailable: ["manifest"] });
});

const profile = { source: "bloodmallet", tier: "TEST", asOf: "2026-11-25", targets: { 1: 10, 2: 20, 3: 30, 5: 50, 8: 80, 15: 150 } };
const chart = { simc_settings: { tier: "TEST", ptr: "0" }, timestamp: profile.asOf + " 12:00", data: { TEST: profile.targets } };
const fire = { ...spec, fightProfile: profile };
const frost = { ...fire, spec: "Frost" };

test("Bloodmallet distinguishes an intact pre-patch pool from failed or malformed reads", async () => {
  const run = read => checkBloodmallet([fire, frost], "2026-12-12", read);
  const held = await run(async url => url.endsWith("fire") ? chart : { ...chart, timestamp: "2026-12-04" });
  assert.equal(held.status, "patch-hold");
  assert.equal(held.beforeRelease, 1);
  assert.equal(held.checked, 2);
  assert.deepEqual(held.changed, ["Frost Mage"]);
  for (const read of [async () => { throw new Error("offline"); }, async () => ({ ...chart, data: {} }),
    async () => ({ ...chart, simc_settings: { tier: "TEST", ptr: "1" } })]) {
    assert.equal((await run(read)).status, "collection-failed");
  }
});

test("only stored profiles block the release check and an ambiguous error is retried", async () => {
  for (const extra of [frost, { ...frost, fightProfile: null }]) {
    let retries = 0;
    const result = await checkBloodmallet([fire, extra], "2026-12-12", async url => {
      if (url.endsWith("fire")) return chart;
      retries++;
      return { status: "error" };
    });
    assert.equal(retries, 2);
    assert.deepEqual(result.missing, ["Frost Mage"]);
    assert.equal(result.status, extra.fightProfile ? "incomplete-pool" : "patch-hold");
  }
});
