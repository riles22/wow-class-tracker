import { test } from "node:test";
import assert from "node:assert/strict";
import { liveTrends } from "../src/trends.mjs";

function snap(day, raid, mplus, version = 6) {
  return {
    date: "2026-01-" + String(day).padStart(2, "0"), consensusVersion: version,
    specs: { spec: { scores: { raid, mplus }, consensus: { raid: "A", mplus: "B" } } }
  };
}

test("live trends use calendar dates and independent, exact endpoint scores", () => {
  const input = [snap(1, 0, 10), snap(23, 80, 20), snap(26, null, 90), snap(31, 50, 80)];
  const windows = liveTrends(input, ["spec"]);
  assert.deepEqual(windows[30][0].rows.spec.raid, { from: 0, to: 50, delta: 50 });
  assert.equal(windows[7][0].start, "2026-01-26");
  assert.equal(windows[7][0].rows.spec.raid, null, "the tier cannot supply a missing exact score");
  assert.deepEqual(windows[7][0].rows.spec.mplus, { from: 90, to: 80, delta: -10 });
  assert.equal(windows[30][0].rows.spec.mplus.delta, 70);
});

test("live trends split a method change, even a rollback, and ignore forecast versions", () => {
  const input = [snap(1, 1, 2), snap(2, 1, 3), snap(3, 99, 10, 7), snap(4, 80, 95)];
  input[1].projectionVersion = 16;
  const periods = liveTrends(input, ["spec"])[7];
  assert.deepEqual(periods.map(p=>p.version), [6, 7, 6]);
  assert.deepEqual(periods[0].rows, {});
  assert.deepEqual(periods[1].rows, {});
  assert.match(periods[1].reason, /Heroic to Mythic/);
  assert.equal(periods[2].rows.spec.raid.delta, 0);
  assert.equal(periods[2].rows.spec.mplus.delta, 1);
});

test("live trends restrict the season and never bridge an intervening foreign season", () => {
  const input = [snap(1, 10, 8), snap(2, 20, 9), snap(3, 30, 10), snap(4, 40, 11)];
  input[2].sourceReceipts = { liveSeason: "old" };
  const periods = liveTrends(input, ["spec"], { liveSince: input[1].date, liveSeason: "current" })[30];
  assert.deepEqual(periods.map(p=>[p.start,p.end]), [[input[3].date,input[3].date],[input[1].date,input[1].date]]);
  assert.deepEqual(liveTrends([], ["spec"])[30], []);
});

test("a round trip keeps the observed dates and grades without bridging a gap or reset", () => {
  const input = [snap(1, 99, 99, 5), snap(2, 30, null), snap(4, 50, 80), snap(5, 30, null)];
  for (const s of input) {
    s.specs.spec.consensusSources = { raid: ["a"] };
    s.specs.spec.sourceRatings = { raid: { a: s.specs.spec.scores.raid === 30 ? "C" : "B" } };
  }
  const [current, old] = liveTrends(input, ["spec"])[7];
  assert.equal(current.rows.spec.raid.delta, 0);
  assert.deepEqual(current.changes.spec.map(c=>[c.start,c.end,c.bracket,c.delta,c.grades[0].to]), [
    ["2026-01-02","2026-01-04","raid",20,"B"],
    ["2026-01-04","2026-01-05","raid",-20,"C"]
  ]);
  assert.deepEqual(old.changes, {});
});

test("live trends distinguish a contributor change from a grade change, including flat scores", () => {
  const a = snap(1, 70, 60), b = snap(8, 70, 55);
  a.specs.spec.consensusSources = { raid: ["a", "b", "unknown"] };
  b.specs.spec.consensusSources = { raid: ["a", "c", "unknown"] };
  a.specs.spec.sourceRatings = { raid: { a: "S+", b: "S", excluded: "S" } };
  b.specs.spec.sourceRatings = { raid: { a: "A", c: "B", unknown: "S", excluded: "C" } };
  const before = structuredClone([a, b]);
  const row = liveTrends([a, b], ["spec"])[7][0].rows.spec;
  assert.deepEqual(row.raid.grades, [{ source:"a", from:"S+", to:"A" }]);
  assert.deepEqual(row.raid.coverage, [{ source:"b", joined:false }, { source:"c", joined:true }]);
  assert.deepEqual(row.mplus, { from:60, to:55, delta:-5 });
  assert.deepEqual([a, b], before);
});
