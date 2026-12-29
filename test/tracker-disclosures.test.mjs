import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { inlineDisclosures } from "../src/build.mjs";
import { esc } from "../src/html-safety.mjs";
import { SET_KEYWORD } from "../src/validate.mjs";

const source = await readFile(new URL("../src/tracker-disclosures.js", import.meta.url), "utf8");

test("the disclosure slot accepts one script body and cannot add script tags", () => {
  const slot = "__TRACKER_DISCLOSURES__";
  for (const template of ["", slot + slot]) {
    assert.throws(() => inlineDisclosures(template, source), /exactly once/);
  }
  for (const text of [" ", "</SCRIPT >", "<Script defer>"]) {
    assert.throws(() => inlineDisclosures(slot, text), /without script tags/);
  }
  assert.equal(inlineDisclosures(slot, "const value = '$&';\r\n"), "const value = '$&';");
});

// Exercise the same classic script that runs inside the offline page.
function display({ parts, confidence, score, frozenForecast, forecastReport, ptr = { label: "Upcoming PTR" } } = {}) {
  const grade = { hidden: true }, patch = {};
  const document = {
    querySelectorAll: selector => selector === ".fcpatch" ? [patch] : [],
    getElementById: id => ({ "forecast-grade": grade })[id]
  };
  const seasonLabels = { old: "Previous", live: "Current", next: "Next" };
  const seasonOrder = Object.keys(seasonLabels);
  const PHASE = { liveLabel: "Current", liveSeason: "live", seasonLabels, seasonOrder, ptr };
  const values = runInNewContext(source + "\n({ basis: forecastBasisSentence(), title: forecastButtonTitle(), visible: projAvailable(), base: FC_BASE_LABEL, key: forecastKey(SPECS), shown: forecastOf(SPECS[0], 'mplus'), words: confidenceWords(SPECS[0].projection.mplus), tip: confidenceTip(SPECS[0].projection.mplus), facts: forecastFacts(SPECS[0].projection.mplus), added: cyclePoints(SPECS[0].projection.mplus), heading: rows => { const usual = usualConfidence(rows); return [usual.raid, usual.mplus, groupConfidence(usual)]; }, evidenceMove })", {
    PHASE, SEASON_ORDER: seasonOrder, seasonLabelOf: key => seasonLabels[key],
    SPECS: [{ projection: { mplus: { parts, confidence, score } } }], META: { frozenForecast, forecastReport },
    document, esc, state: { era: "live" }, SCALES: { consensus: { bands: [{ min: 80, tier: "S" }, { min: 60, tier: "A" }, { min: 0, tier: "B" }] } }
  });
  return { ...values, grade, patch: patch.textContent };
}

test("the live disclosure names only inputs in use, even when a measurement is zero", () => {
  const empty = display();
  assert.equal(empty.base, "Current");
  assert.equal(empty.patch, "Upcoming");
  assert.equal(empty.visible, false);
  assert.match(empty.basis, /^each spec starts at the average for its role.* None has arrived\. Not in it yet: outside Upcoming tier lists, PTR M\+/);
  assert.match(empty.title, /forecast: role average\. A projection/);
  const measured = display({ parts: { points: { testing: 0, general: 22, keys: 3 }, evidenceWeight: 0.3 } });
  assert.match(measured.title, /role average \+ PTR M\+ test logs \+ creators who compare classes \+ today's live results\. A projection/);
  assert.match(measured.basis, /In it now: PTR M\+ test logs, creators who compare classes and today's live results\. Not in it yet: outside Upcoming tier lists, class specialists and how much each damage spec is played in raid testing\. Thin evidence alone would leave/);
  assert.ok(measured.shown);
  const elsewhere = display({ parts: { points: { other: 8 }, evidenceWeight: 0.02 } });
  assert.match(elsewhere.basis, /In it now: creators who compare classes\./, "a creator's read of the other bracket is the same kind of input");
});

/* Everything a reader is told about one forecast: its score, how much stands behind it and the
   chance of S or A. The title is hover-only, so the words have to carry it alone. */
test("a forecast says how much evidence it has and how likely S or A is, in words", () => {
  const cell = (confidence, points, more = {}) => display({ confidence, score: 67, parts: { points, chancePct: 65, evidenceWeight: 0.1 }, ...more });
  const low = cell("low", { general: 12, keys: -3 });
  assert.deepEqual([low.facts, low.words, low.added], ["67/100, low confidence, about 65% likely to end up S or A", "low confidence", 12],
    "today's results are not something the coming patch added");
  assert.match(low.tip, /^Low confidence: thin evidence/);
  assert.equal(low.key.trim(), "1 of 1 grade has low confidence.");
  const live = cell("prior-only", { keys: 7 });
  assert.deepEqual([live.words, live.added], ["too little Upcoming evidence yet", 0], "never 'none': the card may show a writeup or two tank specialists that don't count");
  assert.equal(live.tip, "Too little from Upcoming counts here yet, so the letter rests on how the spec does in the live game today");
  assert.match(live.key, / 1 rests on live results alone\.$/);
  assert.ok(live.shown, "live standing is something to go on");

  const saved = { ptr: null, frozenForecast: { declaredPhase: "Saved-ptr" } };
  const kept = cell("prior-only", { keys: 7 }, saved);
  assert.equal(kept.words, "too little Saved evidence", "nothing more is coming once it is saved");
  assert.equal(kept.tip, "Too little from Saved counted here when this was saved, so the letter rests on how the spec did in the live game that day");
  assert.match(kept.key, / 1 rests on live results alone\.$/);
  // A record frozen before v18 has no points and no chance, and its evidence-free cells were the live consensus.
  const old = display({ confidence: "prior-only", score: 57, parts: { testing: null, evidenceWeight: 1 }, ...saved });
  assert.deepEqual([old.facts, old.added], ["57/100, no Saved evidence", 0]);
  assert.equal(old.tip, "No PTR evidence at all — this is the Previous consensus, not a forecast");
  assert.match(old.key, / 1 has no PTR evidence\./);
});

/* Planted, because on a given night the published levels may hold no tie and no unread bracket. */
test("a role heading gives the usual confidence of its rows, the weaker level on a tie, and skips a bracket with no read", () => {
  const { heading } = display(), unread = { confidence: "none", parts: { evidenceWeight: 0 } };
  const rows = (raid, mplus) => raid.map((confidence, i) => ({ projection: { raid: confidence ? { confidence } : unread, mplus: mplus[i] ? { confidence: mplus[i] } : unread } }));
  const said = (raid, mplus) => heading(rows(raid, mplus)).at(-1).replace(/<[^>]*>/g, "");
  assert.equal(said(["low", "low", "high"], ["low", "medium", "low"]), "Confidence: low for Raid and M+");
  assert.equal(said(["prior-only", "prior-only", "low"], ["medium", "medium", "high"]), "Confidence: Raid low · M+ medium", "a grade on live results alone says so itself");
  assert.equal(said(["prior-only", "prior-only"], ["medium", "low"]), "Confidence: Raid live results only · M+ low", "unless the bracket has nothing else");
  assert.equal(said(["high", "medium"], ["low", "prior-only"]), "Confidence: Raid medium · M+ low");
  assert.equal(said(["high", null, null], ["high", "low", "low"]), "Confidence: Raid high · M+ low", "a cell with no read does not count");
  assert.equal(said([null, null], ["medium", "medium"]), "Confidence: medium for M+");
  assert.equal(said([null], [null]), "", "nothing is said without a read");
});

test("only the coming patch's own evidence moves a letter from live", () => {
  const { evidenceMove } = display();
  const p = (score, tier, points) => ({ score, tier, parts: { points } });
  assert.equal(evidenceMove(p(85, "S", { panel: 30, standing: 2 }), { score: 55, tier: "B" }), 30);
  assert.equal(evidenceMove(p(58, "B", { panel: -9 }), { score: 85, tier: "S" }), -9);
  assert.equal(evidenceMove(p(62, "A", { standing: 9 }), { score: 20, tier: "B" }), 0, "the pull toward the role's average is not news");
  assert.equal(evidenceMove(p(75, "A", { panel: 10 }), { score: 20, tier: "B" }), 0, "too weak to change the letter");
  assert.equal(evidenceMove(p(70, "A", { panel: 15 }), { score: 90, tier: "S" }), 0, "it pulled the other way");
  assert.equal(evidenceMove(p(70, "A", { panel: 15 }), { score: 65, tier: "A" }), 0, "the letters are the same");
  assert.equal(evidenceMove(p(70, "A", { panel: 15 }), null), 0, "there is no live grade");
});

test("a cell with nothing to go on is counted as no read, never as a forecast", () => {
  const { shown, key } = display({ parts: { evidenceWeight: 0 } });
  assert.equal(shown, null);
  assert.match(key, /^No Upcoming forecast grades here yet\. No read = too little from Upcoming to go on yet \(1\)/);
  assert.ok(display({ parts: { shift: 0 } }).shown, "a record frozen under an earlier model is shown whole");
});

/* Launch week (owner decision 2026-12-25): the saved forecast is on the page, but the season it is
   about has not started, so the live-only view still has none and today's season is still the live one. */
test("a saved forecast says its date, and before the season switch it stays out of the live view", () => {
  const frozenForecast = { declaredPhase: "Next-ptr", date: "2030-02-01" };
  const launch = display({ frozenForecast, ptr: { label: "Next" } }), after = display({ frozenForecast, ptr: null });
  for (const { title, patch } of [launch, after]) {
    assert.equal(title, "Our Next forecast, saved on 2030-02-01, before release. A projection, not a source.");
    assert.equal(patch, "Next");
  }
  assert.deepEqual([launch.visible, launch.base, after.visible, after.base], [false, "Current", true, "Previous"]);
});

test("the frozen column keeps its original baseline and the grade names its own cycle", () => {
  const { patch, base, visible, grade } = display({ ptr: null,
    frozenForecast: { declaredPhase: "Saved-ptr" },
    forecastReport: { comparable: true, forecastPatch: "Older", scorecard: { right: 5, total: 6 },
      settleDays: 14, actualDate: "2026-09-01", baselineScorecard: { right: 4, total: 5 }, oneLetterScorecard: { letter: "A", right: 3, total: 5 } }
  });
  assert.equal(patch, "Saved");
  assert.equal(base, "Previous");
  assert.equal(visible, true);
  assert.equal(grade.hidden, false);
  assert.match(grade.innerHTML, /Older forecast: 5 of 6 right/);
  assert.doesNotMatch(grade.innerHTML, /keeping the old tiers|the same letter/, "a count over other cells does not compare");
  const beside = display({ forecastReport: { comparable: true, forecastPatch: "Older", scorecard: { right: 5, total: 6 }, settleDays: 28,
    actualDate: "2026-09-15", baselineScorecard: { right: 2, total: 6 }, oneLetterScorecard: { letter: "B", right: 6, total: 6 } } }).grade.innerHTML;
  assert.match(beside, /keeping the old tiers: 2 · the same letter, B, for every spec: 6</, "the simplest guess shows even when it beat us");
});

test("the page and the validation find a tier-set line by the same words", async () => {
  const template = await readFile(new URL("../src/template.html", import.meta.url), "utf8");
  assert.ok(template.includes(`const SET_WORD = ${SET_KEYWORD};`), "SET_WORD in template.html must equal SET_KEYWORD in validate.mjs");
});
