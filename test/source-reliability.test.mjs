import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LABEL_FLIP_DUE, PHASES } from "../src/normalize.mjs";
import { publicationImpact, checkWowmeta, checkBloodmallet, tierRecovery, listScenario } from "../src/source-reliability.mjs";
import { decorateSpecs } from "../src/render.mjs";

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

test("filtered consensus applies all overdue pages together, preserving nulls and the original votes", () => {
  const { sources, specs } = inputs();
  const payload = { sources, specs: decorateSpecs(specs, sources, scales), scales, meta: { latestSnapshot: "2026-12-12" } };
  const before = structuredClone(payload);
  const { rows } = listScenario(config, payload);
  assert.equal(rows["Mage|Fire"].raid.tier, "C");
  assert.deepEqual(rows["Mage|Fire"].mplus.perSource, ["other"]);
  assert.equal(rows["Priest|Holy"].mplus, null);
  assert.deepEqual(payload, before);
  sources[1].pages = [page];
  const both = listScenario({ requirements: [...config.requirements,
    { ...config.requirements[0], date: { type: "pages", sourceId: "other" } }] }, payload);
  assert.equal(both.rows["Mage|Fire"].raid, null);
});

test("filtered consensus respects page role, check boundary, ancillary pages and frozen votes", () => {
  const { sources, specs } = inputs();
  const rules = { requirements: [{ ...config.requirements[0], maxAgeDays: 4 }] };
  const payload = { sources, specs: decorateSpecs(specs, sources, scales), scales, meta: { latestSnapshot: "2026-12-12" } };
  const checked = { ...page, role: "DPS", published: "2026-10-28", snapshot: "2026-12-08" };
  sources[0].pages = [checked, { ...page, ancillary: true }];
  assert.equal(listScenario(rules, payload), null);
  checked.snapshot = "2026-12-07";
  const scenario = listScenario(rules, payload);
  assert.equal(scenario.pages[0].reasons[0].kind, "checked");
  assert.deepEqual(Object.keys(scenario.rows), ["Mage|Fire"]);
  payload.specs[0].consensus.raid.perSource[0].lane = "frozen";
  assert.equal(listScenario(rules, payload), null);
});

test("desktop recovery is per page and respects later checks without changing the nightly", () => {
  const { sources } = inputs();
  const manifest = { run: "2026-12-13", sources: [{ source: "editor", result: "blocked" }] };
  const rules = { requirements: [{ ...config.requirements[0], maxAgeDays: 4 }] };
  sources[0].pages = [{ ...page }, { ...page, bracket: "mplus", snapshot: manifest.run }, { ...page, ancillary: true }];
  const before = structuredClone({ sources, manifest });
  const queue = () => tierRecovery(rules, sources, manifest, "2026-12-13");
  assert.deepEqual(queue().map(p => [p.bracket, p.reason, p.checked, p.published]),
    [["raid", "blocked", "2026-12-12", "2026-08-10"]]);
  assert.deepEqual({ sources, manifest }, before);
  sources[0].pages[0].snapshot = manifest.run;
  assert.deepEqual(queue(), []);
  manifest.sources[0].result = "success";
  sources[0].pages[0].snapshot = "2026-12-08";
  assert.equal(queue()[0].reason, "overdue");
  sources[0].pages[0].snapshot = null;
  assert.equal(queue()[0].checked, null);
  sources[0].era = "ptr";
  assert.deepEqual(queue(), []);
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
// These tests' own release date: the season switch clears livePatch, and LABEL_FLIP_DUE is then 12.2's.
const releasedOn = (t, since) => {
  const kept = PHASES.livePatch;
  PHASES.livePatch = { label: "1.0", since };
  t.after(() => { PHASES.livePatch = kept; });
};

test("Bloodmallet distinguishes an intact pre-patch pool from failed or malformed reads", async t => {
  releasedOn(t, "2026-12-01");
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

// The date armed for the next patch (2026-12-25) must hold nothing until that patch is out.
test("the sims hold moves to the recorded release date on that day, not before", async t => {
  if (!LABEL_FLIP_DUE) return t.skip("no release date is recorded");
  const day = n => new Date(Date.parse(LABEL_FLIP_DUE) + n * 86400000).toISOString().slice(0, 10);
  releasedOn(t, day(-60));
  const status = async asOf => (await checkBloodmallet([{ ...fire, fightProfile: { ...profile, asOf: day(-30) } }], asOf,
    async () => ({ ...chart, timestamp: day(-30) + " 12:00" }))).status;
  assert.deepEqual([await status(day(-1)), await status(day(0))], ["upstream-unchanged", "patch-hold"]);
});

test("only stored profiles block the release check and an ambiguous error is retried", async t => {
  releasedOn(t, "2026-12-01");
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
