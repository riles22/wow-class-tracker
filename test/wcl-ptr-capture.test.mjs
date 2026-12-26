// The browser read of WCL's PTR raid statistics (src/wcl-ptr-capture.mjs). Synthetic specs
// and numbers only: nothing here may depend on data a nightly can move.
import test from "node:test";
import assert from "node:assert/strict";
import { PAGES, READ_ROLES, RECIPE, WEIGHT_CAP, MPLUS_MIN_MEDIAN, combineDifficulties, checkPtrCapture } from "../src/wcl-ptr-capture.mjs";
import { ptrMetricNamesFor } from "../src/render.mjs";

const phases = { ptr: { marker: RECIPE.marker, since: "2026-12-03" } };
const now = new Date("2026-12-17T18:00:00Z");
const ROLES = ["DPS", "Tank", "Healer"];
// Six specs per role, named so the first scores highest.
const specs = ROLES.flatMap(role => ["Alpha", "Bravo", "Cobra", "Delta", "Echo", "Foxtrot"]
  .map(spec => ({ class: `${role === "DPS" ? "Fighter" : role} Class`, spec, role, metrics: [] })));

const page = (want, n = want.difficulty === "M+" ? 100 : 20) => {
  const mine = specs.filter(s => s.role === want.role);
  return { url: want.url, title: want.title, percentile: "50th Percentile", window: want.difficulty === "M+" ? "Over a Range of 2 Weeks" : "Over a Range of 1 Week",
    aggregate: want.difficulty === "M+" ? "Aggregate Using Per Second Amounts" : "Aggregate Using Normalized Scores",
    ...(want.difficulty === "M+" ? { keys: "All Keystone Levels" } : {}),
    chart: mine.map(s => `${s.spec} ${s.class}`), rows: mine.map((s, i) => `${s.class}|${s.spec}|${80 - i * 5}.5|90|${n}`) };
};
const capture = edit => {
  const c = { capturedAt: "2026-12-17T17:00:00Z", pages: PAGES.map(p => page(p)) };
  edit?.(c);
  return c;
};
const check = (c, over = {}) => checkPtrCapture(c, { specs: over.specs ?? specs }, { phases: over.phases ?? phases, now });
const cut = (difficulty, rows) => ({ difficulty, rows: rows.map(([spec, score, n]) => ({ class: "C", spec, score, n })) });
const value = (cuts, spec) => combineDifficulties(cuts).values.find(v => v.spec === spec);

test("three raid difficulties over one week and M+ over two, for DPS alone, each asking for the median", () => {
  assert.deepEqual(READ_ROLES, ["DPS"], "tank damage and healing done are not read as strength; adding a role is an owner decision");
  assert.deepEqual(PAGES.map(p => p.difficulty), ["Normal", "Heroic", "Mythic", "M+"]);
  assert.equal(new Set(PAGES.map(p => p.url)).size, 4);
  // Two weeks, because the 85-run limit was read off two-week counts (2026-12-25).
  assert.match(PAGES[3].url, /zone\/statistics\/64\?metric=dps&class=DPS&dataset=50&sample=14&aggregate=amount$/);
  for (const p of PAGES.slice(0, 3)) assert.match(p.url, /^https:\/\/www\.warcraftlogs\.com\/zone\/statistics\/60\?difficulty=[345]&dataset=50&sample=7$/);
});

test("a clean capture becomes one row per spec under the forecast's own series name", () => {
  const { errors, metrics } = check(capture());
  assert.deepEqual(errors, []);
  assert.deepEqual(new Set(metrics.map(m => m.class)), new Set(["Fighter Class"]), "no tank or healer rows");
  assert.equal(metrics.length, 12);
  const keys = metrics.filter(m => m.bracket === "mplus");
  assert.deepEqual(keys[0], { class: "Fighter Class", spec: "Alpha", source: "warcraftlogs", bracket: "mplus",
    name: "Median DPS (12.2 PTR M+ testing)", value: 81, unit: "DPS", n: 100, asOf: "2026-12-17", era: "ptr" });
  const top = metrics.find(m => m.class === "Fighter Class" && m.spec === "Alpha");
  assert.deepEqual(top, { class: "Fighter Class", spec: "Alpha", source: "warcraftlogs", bracket: "raid",
    name: ptrMetricNamesFor(RECIPE.marker).raidTestingScore.DPS, value: 100, unit: "score", n: 60, asOf: "2026-12-17", era: "ptr" });
  assert.equal(metrics.find(m => m.bracket === "raid" && m.spec === "Foxtrot").value, 0);
});

test("difficulties are compared by place, never by raw score", () => {
  // Mythic scores run 40 points lower; a raw average would punish whoever logged Mythic.
  const cuts = [
    cut("Normal", [["A", 80, 20], ["B", 70, 20], ["C", 60, 20], ["D", 50, 20]]),
    cut("Mythic", [["A", 40, 20], ["B", 30, 20], ["C", 20, 20], ["D", 10, 20]])];
  assert.equal(value(cuts, "A").value, 100);
  assert.equal(value(cuts, "D").value, 0);
  assert.equal(value(cuts, "A").n, 40);
});

test("a few logs on one difficulty cannot outvote many on another, and no difficulty decides alone", () => {
  const field = [["B", 70, 100], ["C", 60, 100], ["D", 50, 100], ["E", 40, 100]];
  const thin = [cut("Normal", [["A", 10, 200], ...field]), cut("Mythic", [["A", 99, 3], ...field])];
  assert.equal(value(thin, "A").value, Math.round(3 / (WEIGHT_CAP + 3) * 1000) / 10, "three parses carry three parts in 53");
  const capped = [cut("Normal", [["A", 10, 5000], ...field]), cut("Mythic", [["A", 99, WEIGHT_CAP], ...field])];
  assert.equal(value(capped, "A").value, 50, "past the cap, more Normal logs add no weight");
});

test("a thin cut is placed but does not move anyone else", () => {
  const field = [["B", 70, 20], ["C", 60, 20], ["D", 50, 20], ["E", 40, 20]];
  const without = value([cut("Normal", field)], "E").value;
  const withThin = [cut("Normal", [["A", 99, 2], ...field, ["Z", 1, 2]])];
  assert.equal(value(withThin, "E").value, without);
  assert.equal(value(withThin, "A").value, 100, "above the whole field reads 100, never more");
  assert.equal(value(withThin, "Z").value, 0);
});

test("a difficulty without enough sampled specs is left out and said so", () => {
  const { values, used, skipped } = combineDifficulties([
    cut("Normal", [["A", 80, 20], ["B", 70, 20], ["C", 60, 20], ["D", 50, 20]]),
    cut("Mythic", [["A", 1, 20], ["B", 70, 2], ["C", 60, 2], ["D", 50, 2]])]);
  assert.deepEqual(used, ["Normal"]);
  assert.deepEqual(skipped, [{ difficulty: "Mythic", field: 1 }]);
  assert.equal(values.find(v => v.spec === "A").value, 100);
  assert.equal(values.find(v => v.spec === "A").n, 20, "parses that were not used are not counted");
});

test("an empty difficulty page is allowed", () => {
  const { errors, metrics } = check(capture(c => { for (const p of c.pages) if (p.url.includes("difficulty=5")) { p.chart = []; p.rows = []; } }));
  assert.deepEqual(errors, []);
  assert.equal(metrics[0].n, 40);
});

test("a wrong view or a miscopied page refuses the whole capture", () => {
  const cases = [
    [c => { c.pages[0].percentile = "All Percentiles"; }, /percentile filter/],
    [c => { c.pages[0].window = "Over a Range of 2 Weeks"; }, /DPS Normal: range filter is .*2 Weeks", expected "Over a Range of 1 Week"/],
    [c => { c.pages[3].window = "Over a Range of 1 Week"; }, /DPS M\+: range filter is .*1 Week", expected "Over a Range of 2 Weeks"/],
    [c => { c.pages[0].aggregate = "Aggregate Using Per Second Amounts"; }, /aggregate filter/],
    [c => { c.pages[0].title = c.pages[1].title; }, /title is/],
    [c => { c.pages[3].keys = "10"; }, /keystone filter/],
    [c => { c.pages[3].aggregate = "Aggregate Using Normalized Scores"; }, /aggregate filter/],
    [c => { c.pages.pop(); }, /missing \(every page or none\)/],
    [c => { c.pages.push(c.pages[0]); }, /captured twice/],
    [c => { c.pages[0].url = "https://www.warcraftlogs.com/zone/statistics/53"; }, /not a page of this recipe/],
    [c => { c.pages[0].rows[2] = c.pages[0].rows[2].replace("70.5", "7.5"); }, /scores higher than the row above/],
    [c => { c.pages[0].rows.splice(2, 1); }, /chart and the table disagree/],
    [c => { c.pages[0].chart.pop(); }, /chart and the table disagree/],
    [c => { c.pages[0].rows[0] = "Fighter Class|Alpha|80.5|90"; }, /is not class\|spec/],
    [c => { c.pages[0].rows[0] = "Fighter Class|Alpha|80.5|70|20"; }, /max \(70\) below/],
    [c => { c.pages[0].rows[0] = "Tank Class|Alpha|80.5|90|20"; }, /not a DPS spec on the roster/],
    [c => { c.capturedAt = "2026-12-15T17:00:00Z"; }, /over 24h old/],
    [c => { delete c.capturedAt; }, /capturedAt/],
  ];
  for (const [edit, message] of cases) {
    const { errors, metrics } = check(capture(edit));
    assert.match(errors.join("\n"), message);
    assert.deepEqual(metrics, [], `${message} must write nothing`);
  }
});

test("a spec nobody logged this week is retired, not left with an older week's number", () => {
  const name = ptrMetricNamesFor(RECIPE.marker).raidTestingScore.DPS;
  const stored = specs.map(s => s.spec === "Foxtrot" && s.role === "DPS"
    ? { ...s, metrics: [{ source: "warcraftlogs", name, value: 1 }] } : s);
  const drop = capture(c => { for (const p of c.pages) { p.chart.pop(); p.rows.pop(); } });
  const { errors, metrics, retire } = check(drop, { specs: stored });
  assert.deepEqual(errors, []);
  assert.deepEqual(retire, [{ class: "Fighter Class", spec: "Foxtrot", source: "warcraftlogs", bracket: "raid", name }], "only the series that stored it");
  assert.equal(metrics.some(m => m.spec === "Foxtrot"), false);
  assert.deepEqual(check(drop).retire, [], "a spec never stored has nothing to retire");
});

test("a week too thin to rank half the role holds that series and lands the other", () => {
  const thin = capture(c => { for (const p of c.pages.slice(0, 3)) p.rows = p.rows.map(r => r.replace(/\|20$/, "|2")); });
  const { errors, metrics, retire, held } = check(thin);
  assert.deepEqual(errors, []);
  assert.match(held.join(), /^raid DPS: only 0 of 6 specs have 10 or more parses in one week; the stored numbers stand$/);
  assert.deepEqual(new Set(metrics.map(m => m.bracket)), new Set(["mplus"]));
  assert.deepEqual(retire, []);
});

test("M+ testing waits until the median spec has enough runs, because the forecast reads it", () => {
  const runs = list => capture(c => { c.pages[3].rows = c.pages[3].rows.map((r, i) => r.replace(/\|100$/, `|${list[i]}`)); });
  const few = check(runs([900, 900, 900, 84, 84, 84].map((n, i) => (i < 2 ? 900 : 84))));
  assert.deepEqual(few.errors, []);
  assert.match(few.held.join(), /^M\+ DPS: the median spec has 84 runs in two weeks and needs 85; the stored numbers stand$/);
  assert.deepEqual(new Set(few.metrics.map(m => m.bracket)), new Set(["raid"]), "two heavily tested specs cannot carry the field, and raid still lands");
  assert.equal(MPLUS_MIN_MEDIAN, 85);
  assert.equal(check(runs([900, 85, 85, 85, 12, 12])).metrics.filter(m => m.bracket === "mplus").length, 6);
  const missing = capture(c => { c.pages[3].rows.splice(2); c.pages[3].chart.splice(2); });
  assert.match(check(missing).held.join(), /median spec has 0 runs/, "specs with no runs count as none");
});

test("thousands separators are read as one number", () => {
  const big = capture(c => { c.pages[3].rows = c.pages[3].rows.map((r, i) => r.replace(/\|[\d.]+\|90\|/, `|${6 - i}59,953.76|802,530.40|`)); });
  const { errors, metrics } = check(big);
  assert.deepEqual(errors, []);
  assert.equal(metrics.find(m => m.bracket === "mplus" && m.spec === "Alpha").value, 659954);
});

test("the recipe is closed outside its own cycle", () => {
  for (const ptr of [null, { marker: "12.3 PTR" }]) {
    const { errors, metrics } = check(capture(), { phases: { ptr } });
    assert.match(errors[0], /this recipe reads 12\.2 PTR only/);
    assert.deepEqual(metrics, []);
  }
});
