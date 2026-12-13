import test from "node:test";
import assert from "node:assert/strict";
import { consensusFor } from "../src/normalize.mjs";
import { gradeCheck, gradeContext } from "../src/grade-context.mjs";

const scales = {
  scales: { letters: { values: { S: 100, A: 80, B: 60 } } },
  consensus: { bands: [{ min: 90, tier: "S" }, { min: 70, tier: "A" }, { min: 0, tier: "B" }] }
};
const sources = ["First", "Second", "Third"].map(name => ({ id: name, name, kind: "tier-list", scale: "letters" }));
const key = "Class|Spec";
const date = "2030-01-15";
const grade = ratings => consensusFor(ratings, sources, scales, "raid", "live");
function scenario(previous, current) {
  const old = grade(previous);
  const snapshot = {
    date, sourceReceipts: { schemaVersion: 1, liveSeason: "live", sources: structuredClone(sources), scales },
    specs: { [key]: {
      consensus: { raid: old?.tier ?? null }, scores: { raid: old?.score ?? null },
      consensusSources: { raid: old?.perSource.map(v => v.source) ?? [] }, sourceRatings: { raid: previous }
    } }
  };
  const spec = { class: "Class", spec: "Spec", consensus: { raid: grade(current), mplus: null } };
  const meta = { movementSince: date, phases: { liveSeason: "live", liveSince: date }, movementScope: { consensus: true } };
  return { spec, snapshot, meta, explain: listScenario => gradeContext(spec, { meta, scales, listScenario }, snapshot).raid };
}

test("one-list outcomes use the exact mean, group matching alternatives and handle sparse votes", () => {
  assert.equal(gradeCheck([], scales), "No eligible lists.");
  assert.equal(gradeCheck(grade({ First: "A" }).perSource, scales), "Only First contributes.");
  assert.equal(gradeCheck(grade({ First: "S", Second: "B" }).perSource, scales), "B without First · S without Second.");
  assert.equal(gradeCheck(grade({ First: "S", Second: "A", Third: "A" }).perSource, scales), "S without Second or Third.");
  const votes = [89, 90, 90].map((score, i) => ({ score, label: sources[i].name, source: sources[i].id }));
  assert.equal(gradeCheck(votes, scales), "S without First.");
});

test("filtered checks use only eligible votes and never change the published comparison", () => {
  const { explain, spec } = scenario({ First: "A" }, { First: "A", Second: "A", Third: "S" });
  const before = structuredClone(spec);
  const filtered = raid => explain({ rows: { [key]: { raid } } });
  assert.equal(filtered({ perSource: ["First", "Second"] }).filtered, "Removing any one list keeps A.");
  assert.equal(filtered(null).filtered, "No eligible lists.");
  assert.equal(explain().check, "S without First or Second.");
  assert.deepEqual(spec, before);
});

test("distinguish a change in publishers from revised grades, even when the tier holds", () => {
  const from = { First: "A" }, to = { First: "A", Second: "S" };
  assert.equal(scenario(from, to).explain().change, "A → S · Second joined at S. Other grades held.");
  assert.equal(scenario(to, from).explain().change, "S → A · Second left the consensus. Other grades held.");
  assert.equal(scenario(to, { First: "B", Second: "S", Third: "A" }).explain().change,
    "S → A · First A → B · Third joined at A.");
  assert.equal(scenario(from, { First: "A", Second: "B" }).explain().change, "Score 80 → 70 · Second joined at B. Other grades held.");
  assert.equal(scenario(from, from).explain().change, undefined);
  assert.equal(scenario({}, from).explain().change, "Unrated → A · First joined at A.");
  assert.equal(scenario(from, {}).explain().change, "A → unrated · First left the consensus.");
});

test("use the archived vote in the prior mean when a publisher had moved ahead", () => {
  const { snapshot, explain } = scenario({ First: "B" }, { First: "A" });
  snapshot.sourceReceipts.sources[0].pages = [{ bracket: "raid", seasonVerified: "next" }];
  snapshot.sourceReceipts.seasonFinal = { live: { First: { raid: { letters: { [key]: "B" } } } } };
  snapshot.specs[key].sourceRatings.raid.First = "S";
  assert.equal(explain().change, "B → A · First B → A.");
});

test("no attribution from absent or inconsistent records and no claims across seasons or methods", () => {
  const { snapshot, meta, explain } = scenario({ First: "B" }, { First: "A" });
  snapshot.specs[key].sourceRatings.raid.First = "S";
  assert.equal(explain().change, "B → A · Earlier votes unavailable.");
  snapshot.sourceReceipts.liveSeason = "other";
  assert.equal(explain().change, undefined);
  delete snapshot.sourceReceipts;
  assert.equal(explain().change, "B → A · Earlier votes unavailable.");
  meta.movementScope.consensus = false;
  assert.equal(explain().change, undefined);
  meta.movementScope.consensus = true;
  meta.phases.liveSince = "2030-01-16";
  assert.equal(explain().change, undefined);
});
