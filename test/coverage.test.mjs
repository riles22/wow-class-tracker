import { test } from "node:test";
import assert from "node:assert/strict";
import { cycleCoverage, coverageDelta } from "../src/coverage.mjs";

/* The open cycle's coverage is computed here and nowhere written by hand (owner decision
   2026-12-07; src/coverage.mjs has the record). These tests use a synthetic roster and a
   synthetic cycle, so nothing the nightly writes can move them. */

const PHASES = {
  liveSeason: "s2", liveLabel: "12.1",
  ptr: { marker: "9.9 PTR", label: "9.9 PTR", since: "2030-01-01" },
};
const spec = (cls, sp, ptr = null) => ({ class: cls, spec: sp, role: "DPS", ptr });
const take = (cls, sp, over = {}) => ({
  creator: "Someone", class: cls, spec: sp, date: "2030-01-05", sentiment: "buff",
  patchContext: "9.9 PTR — a read of the notes", ...over,
});
const ROSTER = [
  spec("Warrior", "Fury"), spec("Warrior", "Arms"),
  spec("Rogue", "Outlaw"), spec("Paladin", "Holy", { verdict: "Mixed", asOf: "2030-01-04" }),
];

test("cycleCoverage: a take covers the brackets it is scoped to, and only those", () => {
  const takes = [
    take("Warrior", "Fury", { bracket: "raid" }),
    take("Rogue", "Outlaw", { bracket: "mplus" }),
    take("Warrior", "Arms", { bracket: "both" }),
  ];
  const c = cycleCoverage(ROSTER, takes, PHASES);
  assert.equal(c.cycle, "9.9 PTR");
  assert.equal(c.total, 4);
  assert.deepEqual(c.noWriteup, ["Fury Warrior", "Arms Warrior", "Outlaw Rogue"]);
  assert.deepEqual(c.noRaidTake, ["Outlaw Rogue", "Holy Paladin"]);
  assert.deepEqual(c.noMplusTake, ["Fury Warrior", "Holy Paladin"]);
});

test("cycleCoverage: a superseded take, and a take framed for another cycle, cover nothing", () => {
  const takes = [
    take("Warrior", "Fury", { bracket: "raid", superseded: true }),
    take("Rogue", "Outlaw", { bracket: "both", patchContext: "9.8 PTR — last cycle's read" }),
    take("Warrior", "Arms", { bracket: "both", patchContext: "Season 2 live — a tier list" }),
  ];
  const c = cycleCoverage(ROSTER, takes, PHASES);
  assert.deepEqual(c.noRaidTake, ROSTER.map(s => `${s.spec} ${s.class}`));
  assert.deepEqual(c.noMplusTake, ROSTER.map(s => `${s.spec} ${s.class}`));
});

test("tuning expires previous opinions in both raw and decorated coverage, with set-only reviews counted separately", () => {
  const s = { ...ROSTER[0], ptr: { asOf: "2030-01-04", verdict: "Positive" },
    ptrSetReview: { marker: "9.9 PTR", asOf: "2030-01-06" } };
  const takes = [take("Warrior", "Fury", { bracket: "both" })];
  const date = "2030-01-06";
  const builds = { builds: [{ date, realm: "ptr", kind: "build", patch: "9.9",
    specsAffected: ["Fury Warrior"], highlights: ["Fury Warrior — Damage reduced by 4%."] }] };
  const c = cycleCoverage([s], takes, PHASES, builds);
  assert.deepEqual(c, cycleCoverage([{ ...s, outlook: { latestTuning: date } }], takes, PHASES));
  for (const key of ["noWriteup", "noRaidTake", "noMplusTake"]) assert.deepEqual(c[key], ["Fury Warrior"]);
  assert.deepEqual(c.noSetReview, []);
  s.ptrSetReview.marker = "9.8 PTR";
  assert.deepEqual(cycleCoverage([s], takes, PHASES, builds).noSetReview, ["Fury Warrior"]);
  s.ptr = { asOf: date, set4: "A current four-piece review." };
  assert.deepEqual(cycleCoverage([s], takes, PHASES, builds).noSetReview, []);
});

test("cycleCoverage: between cycles the lane is dormant, not a roster-sized gap", () => {
  // A closed cycle, a payload with no phase information, and an empty phases object.
  for (const phases of [{ ...PHASES, ptr: null }, null, {}]) {
    const c = cycleCoverage(ROSTER, [take("Warrior", "Fury")], phases);
    assert.equal(c.cycle, null);
    assert.equal(c.noWriteup, null);
    assert.equal(c.noRaidTake, null);
    assert.equal(c.noMplusTake, null);
  }
});

test("coverageDelta: names the specs that left a gap list and the ones that entered it", () => {
  const before = cycleCoverage(ROSTER, [take("Rogue", "Outlaw", { bracket: "raid" })], PHASES);
  const after = cycleCoverage(ROSTER, [take("Warrior", "Fury", { bracket: "raid" })], PHASES);
  const d = coverageDelta(before, after);
  assert.deepEqual(d.noRaidTake, { was: 3, now: 3, covered: ["Fury Warrior"], uncovered: ["Outlaw Rogue"] });
  assert.deepEqual(d.noMplusTake, { was: 4, now: 4, covered: [], uncovered: [] });
  assert.deepEqual(d.noWriteup, { was: 3, now: 3, covered: [], uncovered: [] });
  // no open cycle on either side: nothing to compare
  assert.equal(coverageDelta(cycleCoverage(ROSTER, [], { ptr: null }), after), null);
  assert.equal(coverageDelta(before, cycleCoverage(ROSTER, [], { ptr: null })), null);
});
