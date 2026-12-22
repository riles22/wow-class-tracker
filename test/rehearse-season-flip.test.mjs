/* The season-switch rehearsal (src/rehearse-season-flip.mjs) edits the committed source as
   text, so rewording PHASES or the Warcraft Logs recipe can break it months before anyone
   runs it. These checks notice that in the pull request that does it. The rehearsal itself
   takes minutes and is run by hand (docs/s3-flip-runbook.md). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { addDays, applyEdits, floorEdits, labelEdits, rehearsalRecipe, replaceRecipe, switchEdits } from "../src/rehearse-season-flip.mjs";
import { FIRST_WEEKS_MAX_DAYS, LIVE_LEADERBOARDS, firstWeeksProblem, leaderboardMinRows, leaderboardNameRegex } from "../src/wcl-live.mjs";
import { PHASES } from "../src/normalize.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = async file => (await readFile(path.join(ROOT, file), "utf8")).replace(/\r\n/g, "\n");

test("the rehearsal's edits still match the committed source, before and after the launch label", { skip: PHASES.ptr ? false : "no cycle is open, so there is no switch to rehearse" }, async () => {
  const files = {};
  for (const f of ["src/normalize.mjs", "src/render.mjs", "src/check-refresh.mjs", "data/required-sources.json"]) files[f] = await source(f);
  const before = { ...files };
  const read = f => files[f], write = (f, text) => { files[f] = text; };
  const patch = PHASES.ptr.label.replace(/ PTR$/, "");
  if (patch !== PHASES.ptr.label) applyEdits(labelEdits(), read, write);
  applyEdits(switchEdits({ phases: { ...PHASES, ptr: { ...PHASES.ptr, label: patch } }, liveSince: "2099-01-01" }), read, write);
  applyEdits(floorEdits("2099-02-01"), read, write);
  for (const line of ["ptr: null,", "livePatch: null,", 'liveSince: "2099-01-01",', `liveLabel: "${patch}",`]) assert.ok(files["src/normalize.mjs"].includes(`\n  ${line}`), line);
  assert.match(files["src/render.mjs"], /\nexport const SNAPSHOT_PHASE = "[\d.]+-live";/);
  for (const f of Object.keys(files)) assert.equal(files[f].split("\n").length, before[f].split("\n").length, `${f}: only the named lines change`);
});

test("an edit that no longer matches, or matches twice, stops the rehearsal and writes nothing for it", () => {
  const files = { a: "one two two" };
  const go = from => applyEdits([{ file: "a", from, to: "x" }], f => files[f], (f, t) => { files[f] = t; });
  assert.throws(() => go("three"), /expected "three" once, found it 0 times/);
  assert.throws(() => go("two"), /found it 2 times/);
  assert.equal(files.a, "one two two");
});

test("the invented recipe is a valid one that shares nothing with the season it replaces", async () => {
  const liveSince = "2099-01-01", recipe = rehearsalRecipe({ season: "s9", label: "99.9", liveSince });
  assert.equal(firstWeeksProblem(recipe), null);
  assert.equal(leaderboardMinRows("raid", liveSince, recipe), 0);
  assert.equal(leaderboardMinRows("raid", addDays(liveSince, FIRST_WEEKS_MAX_DAYS + 1), recipe), LIVE_LEADERBOARDS.brackets[0].minRows, "the normal minimum returns by itself");
  assert.match("Leaderboard median DPS (S9 Mythic: Rehearsal Boss 1, top 100)", leaderboardNameRegex(recipe));
  // Inside the rehearsal's own clone the committed recipe IS the invented one.
  const rehearsing = LIVE_LEADERBOARDS.brackets[0].zoneName.startsWith("Rehearsal ");
  const real = new Set(rehearsing ? [] : LIVE_LEADERBOARDS.brackets.flatMap(c => [c.zoneId, ...c.encounters.map(e => e.id)]));
  for (const id of recipe.brackets.flatMap(c => [c.zoneId, ...c.encounters.map(e => e.id)])) assert.ok(!real.has(id));
  const text = replaceRecipe(await source("src/wcl-live.mjs"), recipe);
  assert.ok(text.includes('"season": "s9"') && text.includes("export const expectedMetricName"), "only the recipe block is replaced");
  assert.throws(() => replaceRecipe("nothing here", recipe), /not found/);
});
