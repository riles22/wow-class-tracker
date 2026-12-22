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
  const grade = { hidden: true }, patch = {};
  const document = {
    querySelectorAll: selector => selector === ".fcpatch" ? [patch] : [],
    getElementById: id => ({ "forecast-grade": grade })[id]
  };
  const seasonLabels = { old: "Previous", live: "Current", next: "Next" };
  const seasonOrder = Object.keys(seasonLabels);
  const PHASE = { liveLabel: "Current", liveSeason: "live", seasonLabels, seasonOrder, ptr: { label: "Upcoming PTR" } };
  const values = runInNewContext(source + "\n({ basis: forecastBasisSentence(), title: forecastButtonTitle(), visible: projAvailable(), base: FC_BASE_LABEL, key: forecastKey(SPECS), shown: forecastOf(SPECS[0], 'mplus') })", {
    PHASE, SEASON_ORDER: seasonOrder, seasonLabelOf: key => seasonLabels[key],
    SPECS: [{ projection: { mplus: { parts } } }], META: { frozenForecast, forecastReport },
    document, esc, state: { era: "live" }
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
  const measured = display({ parts: { testing: 0, general: 82, evidenceWeight: 0.75 } });
  assert.match(measured.title, /role average \+ PTR M\+ test logs \+ creators who rank every spec\./);
  assert.match(measured.basis, /In it now: PTR M\+ test logs and creators who rank every spec, plus a small weight for today's live grade\./);
  assert.match(measured.basis, /Not in it yet: outside Upcoming tier lists, Dummy Dome results and class specialists/);
  assert.ok(measured.shown);
});

test("a cell with nothing from the coming patch is counted as no read, never as a forecast", () => {
  const { shown, key } = display({ parts: { evidenceWeight: 0 } });
  assert.equal(shown, null);
  assert.match(key, /^No Upcoming forecast grades here yet\. No read = nothing from Upcoming to go on yet \(1\)/);
  assert.ok(display({ parts: { shift: 0 } }).shown, "a record frozen under an earlier model is shown whole");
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
