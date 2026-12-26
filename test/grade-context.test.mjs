import test from "node:test";
import assert from "node:assert/strict";
import { consensusFor } from "../src/normalize.mjs";
import { gradeCheck, gradeContext, listsBehind, movesFrom, savedVotes } from "../src/grade-context.mjs";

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

/* Both days are planted as saved snapshots. Each row is one spec: [ratings before, ratings after]. */
const named = ["Archon", "Method", "Icy Veins"].map(name => ({ id: name, name, kind: "tier-list", scale: "letters" }));
const day = ratings => ({
  date, sourceReceipts: { schemaVersion: 1, liveSeason: "live", sources: named, scales },
  specs: Object.fromEntries(ratings.map((mine, i) => {
    const c = consensusFor(mine, named, scales, "raid", "live");
    return ["C|" + i, { consensus: { raid: c?.tier ?? null }, scores: { raid: c?.score ?? null },
      consensusSources: { raid: c?.perSource.map(v => v.source) ?? [] }, sourceRatings: { raid: mine } }];
  }))
});
function behind(rows, damage = () => {}) {
  const first = day(rows.map(r => r[0])), last = day(rows.map(r => r[1]));
  damage(first);
  return listsBehind(rows.map((_, i) => {
    const from = first.specs["C|" + i].scores.raid, to = last.specs["C|" + i].scores.raid;
    return { bracket: "raid", changed: from !== null && to !== null && from !== to,
      before: savedVotes(first, "C|" + i, "raid"), after: savedVotes(last, "C|" + i, "raid") };
  }));
}
const flat = { Archon: "A", Method: "A" }, archonUp = [flat, { Archon: "S", Method: "A" }], methodUp = [flat, { Archon: "A", Method: "S" }];
const bothUp = [flat, { Archon: "S", Method: "S" }], still = [flat, flat];

test("the lists behind a set of score changes are named, and no more is claimed than the record shows", () => {
  const cases = [
    ["nothing moved", [still, still], ""],
    ["no specs", [], ""],
    ["one list explains all", [archonUp, archonUp, archonUp, still], "All 3 changes come from Archon's list; no other list changed a letter."],
    ["two changes", [archonUp, archonUp, still], "The 2 changes come from Archon's list; no other list changed a letter."],
    ["one change", [archonUp, still], "The one change comes from Archon's list; no other list changed a letter."],
    ["a second list changed letters that cancelled out", [archonUp, [{ Archon: "S", Method: "B" }, { Archon: "B", Method: "S" }]],
      "The one change comes from Archon's list."],
    ["there is only one list", [[{ Archon: "A" }, { Archon: "S" }]], "The one change comes from Archon's list."],
    ["two lists, apart", [archonUp, archonUp, methodUp], "2 of the 3 changes come from Archon's list and 1 from Method's list."],
    ["two lists, only ever together", [bothUp, bothUp, still], "The 2 changes come from both Archon's list and Method's list."],
    ["some alone, some together", [archonUp, archonUp, bothUp], "2 of the 3 changes come from Archon's list and 1 from both Archon's list and Method's list."],
    ["a list was added", [[{ Archon: "A" }, { Archon: "A", "Icy Veins": "S" }], [{ Archon: "B" }, { Archon: "B", "Icy Veins": "S" }]],
      "The 2 changes come from adding Icy Veins' list; no other list changed a letter."],
    ["a list left", [[{ Archon: "A", Method: "S" }, { Archon: "A" }], [{ Archon: "B", Method: "S" }, { Archon: "B" }]],
      "The 2 changes come from dropping Method's list; no other list changed a letter."],
    ["a list rated one more spec", [[{ Archon: "A" }, { Archon: "A", Method: "S" }], [{ Archon: "A", Method: "A" }, { Archon: "A", Method: "A" }]],
      "The one change comes from Method's list; no other list changed a letter."]
  ];
  for (const [name, rows, sentence] of cases) assert.equal(behind(rows), sentence, name);
  // Every kind of group at once: single lists first, the largest leading, then all mixed ones as one.
  const everyone = [{ Archon: "A", Method: "A", "Icy Veins": "A" }, { Archon: "S", Method: "S", "Icy Veins": "S" }];
  assert.equal(behind([methodUp, archonUp, archonUp, bothUp, everyone]),
    "2 of the 5 changes come from Archon's list, 1 from Method's list and 2 from more than one list at once.");
  assert.equal(behind([everyone, still]),
    "The one change comes from Archon's list, Icy Veins' list and Method's list together.");
});

test("a day whose votes cannot be proven is never explained, nor used to clear the other lists", () => {
  const forget = i => snapshot => { snapshot.specs["C|" + i].sourceRatings.raid = { Archon: "B", Method: "B" }; };
  assert.equal(behind([archonUp, archonUp, archonUp], forget(0)),
    "2 of the 3 changes come from Archon's list. Our records do not show what moved the other one.");
  assert.equal(behind([archonUp, archonUp, still], forget(2)), "The 2 changes come from Archon's list.");
  assert.equal(behind([archonUp, archonUp], snapshot => { delete snapshot.sourceReceipts; }), "");
});

test("the home page names the lists behind its tier moves, not behind every score change", () => {
  const rows = [archonUp, [{ Archon: "B", Method: "B" }, { Archon: "A", Method: "B" }], methodUp];
  const specs = rows.map((r, i) => ({ class: "C", spec: String(i), consensus: { raid: consensusFor(r[1], named, scales, "raid", "live"), mplus: null } }));
  const baseline = day(rows.map(r => r[0]));
  for (const id of Object.keys(baseline.specs)) Object.assign(baseline.specs[id].consensusSources, { mplus: [] });
  for (const i of [0, 1]) specs[i].movement = { raid: { delta: 1, was: "A" } };
  assert.equal(movesFrom(specs, baseline), "The 2 changes come from Archon's list.");
  specs[2].movement = { raid: { delta: 1, was: "A" } };
  assert.equal(movesFrom(specs, baseline), "2 of the 3 changes come from Archon's list and 1 from Method's list.");
  assert.equal(movesFrom(specs.map(({ movement, ...s }) => s), baseline), "");
  assert.equal(movesFrom(specs, undefined), "", "no baseline, no claim");
});
