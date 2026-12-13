import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { inlineDisclosures } from "../src/build.mjs";
import { esc } from "../src/html-safety.mjs";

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
function display({ parts, frozenForecast, forecastReport } = {}) {
  const grade = { hidden: true }, patch = {}, base = {};
  const document = {
    querySelectorAll: selector => selector === ".fcpatch" ? [patch] : [],
    getElementById: id => ({ "forecast-grade": grade, fcbase: base })[id]
  };
  const seasonLabels = { old: "Previous", live: "Current", next: "Next" };
  const seasonOrder = Object.keys(seasonLabels);
  const PHASE = { liveLabel: "Current", liveSeason: "live", seasonLabels, seasonOrder, ptr: { label: "Upcoming PTR" } };
  const values = runInNewContext(source + "\n({ basis: forecastBasisSentence(), title: forecastButtonTitle(), visible: projAvailable() })", {
    PHASE, SEASON_ORDER: seasonOrder, seasonLabelOf: key => seasonLabels[key],
    SPECS: [{ projection: { mplus: { parts } } }], META: { frozenForecast, forecastReport },
    document, esc, state: { era: "live" }
  });
  return { ...values, grade, patch: patch.textContent, base: base.textContent };
}

test("the live disclosure names only inputs in use, even when a measurement is zero", () => {
  const empty = display();
  assert.equal(empty.base, "Current");
  assert.equal(empty.patch, "Upcoming");
  assert.equal(empty.visible, false);
  assert.match(empty.basis, /^the live consensus\. Not in it yet: PTR raid/);
  assert.doesNotMatch(empty.title, /testing|Dummy|tier lists|outlook/);
  const measured = display({ parts: { testing: 0, shift: -3 } });
  assert.match(measured.title, /testing logs \+ outlook/);
  assert.match(measured.basis, /Not in it yet: Dummy Dome data and outside Upcoming tier lists/);
});

test("the frozen column keeps its original baseline and the grade names its own cycle", () => {
  const { patch, base, visible, grade } = display({
    frozenForecast: { declaredPhase: "Saved-ptr" },
    forecastReport: { comparable: true, forecastPatch: "Older", scorecard: { right: 5, total: 6 },
      settleDays: 14, actualDate: "2026-09-01", baselineScorecard: { right: 4, total: 5 } }
  });
  assert.equal(patch, "Saved");
  assert.equal(base, "Previous");
  assert.equal(visible, true);
  assert.equal(grade.hidden, false);
  assert.match(grade.innerHTML, /Older forecast: 5 of 6 right/);
  assert.doesNotMatch(grade.innerHTML, /keeping the old tiers/);
});
