import { test } from "node:test";
import assert from "node:assert/strict";
import { changeLines, shownChanges } from "../src/shown-changes.mjs";

const cell = (tier, score, over = {}) => ({ tier, score, confidence: "low", parts: { evidenceWeight: 0.2 }, ...over });
const payload = specs => ({ meta: { phases: { ptr: { label: "12.2 PTR" } } }, specs: specs.map(([spec, consensus, forecast]) => ({ class: "Mage", spec, consensus: { raid: consensus, mplus: cell("B", 50) }, projection: { raid: forecast, mplus: cell("B", 50) } })) });
const lines = (was, now) => changeLines(shownChanges(payload(was), payload(now)));

test("letters that moved come first, then scores that moved inside a letter, each with both numbers", () => {
  const out = lines([["Fire", cell("B", 49), cell("A", 60)], ["Frost", cell("A", 60), cell("A", 61)]], [["Fire", cell("A", 58), cell("A", 62)], ["Frost", cell("A", 67), cell("A", 61)]]);
  assert.deepEqual(out, [
    "Consensus, raid: 1 letter(s): Fire Mage B 49 → A 58 | 1 score(s) inside a letter: Frost Mage A 60 → 67",
    "Consensus, M+: no change",
    "Our 12.2 forecast, raid: 1 score(s) inside a letter: Fire Mage A 60 → 62",
    "Our 12.2 forecast, M+: no change",
  ]);
});

test("a forecast the page prints without a letter is listed as one", () => {
  const none = cell("A", 60, { parts: { evidenceWeight: 0 } });
  assert.match(lines([["Fire", null, none]], [["Fire", cell("S", 90), cell("A", 63)]]).join("\n"), /raid: 1 letter\(s\): Fire Mage no letter → S 90\n[\s\S]*forecast, raid: 1 letter\(s\): Fire Mage no letter → A 63/);
  assert.match(lines([["Fire", null, none]], [["Fire", null, none]]).join("\n"), /^(?:.*no change\n?){4}$/);
});
