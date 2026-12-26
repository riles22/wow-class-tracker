// The heartbeat's age check on the local run's PTR testing read (ptrTestingFreshness in
// src/check-refresh.mjs). Synthetic rows and dates; the last test reads the real contract,
// registry structure and skill text, none of which a nightly can move.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkFreshness, PIPELINE_KEYS, PTR_TESTING_KEY } from "../src/check-refresh.mjs";
import { PHASES } from "../src/normalize.mjs";
import { ptrMetricNamesFor } from "../src/render.mjs";
import { RECIPE } from "../src/wcl-ptr-capture.mjs";

const config = { requirements: [], maxRunAgeHours: 26, minSuccessfulSources: 7, ptrTesting: { maxAgeDays: 6 } };
const open = { liveLabel: "12.1", ptr: { marker: RECIPE.marker, label: RECIPE.marker, since: "2026-12-03" } };
const urlOf = zone => `https://www.warcraftlogs.com/zone/statistics/${zone}`;
const names = ptrMetricNamesFor(RECIPE.marker);
const row = (name, asOf) => ({ source: "warcraftlogs", name, value: 50, n: 20, asOf, era: "ptr" });

/* One world: when each page was last read, and the date of the newest row each stored. */
const world = ({ raidRead = "2026-12-21", mplusRead = raidRead, raidRows = null, mplusRows = null } = {}) => ({
  sources: [{ id: "warcraftlogs", pages: [
    { bracket: "raid", url: urlOf(54), snapshot: "2026-07-28" }, // a closed cycle's page never counts
    { bracket: "raid", url: urlOf(RECIPE.zone), snapshot: raidRead },
    { bracket: "mplus", url: urlOf(RECIPE.mplusZone), snapshot: mplusRead },
  ] }],
  specs: [{ metrics: [
    row("12.1 PTR raid testing score (normalized)", "2026-07-28"),
    ...(raidRows ? [row(names.raidTestingScore.DPS, "2026-12-17"), row(names.raidTestingScore.DPS, raidRows)] : []),
    ...(mplusRows ? [row(names.mplusTesting.DPS, mplusRows)] : []),
  ] }],
});
// The owner's own dated gates stay off, so moving those dates cannot change these tests.
const gatesOff = { phaseFlip: { due: null }, labelFlip: { due: null } };
const check = (data, day, phases = open) => {
  const now = `${day}T23:50:00Z`;
  const result = checkFreshness(config, { startedAt: now }, data, now, { phases, ...gatesOff });
  return { ...result, line: result.report.find(l => l.startsWith(PTR_TESTING_KEY)) };
};

test("a fresh read that landed is quiet", () => {
  const r = check(world({ raidRows: "2026-12-21", mplusRows: "2026-12-21" }), "2026-12-22");
  assert.equal(r.fingerprint, "");
  assert.deepEqual(r.violations, []);
  assert.equal(r.line, "wcl-ptr-testing: read 2026-12-21 (1d, max 6d); raid landed; M+ landed");
});

test("a held read is quiet however old the stored rows are, and the report says it was held", () => {
  const r = check(world({ raidRead: "2027-01-20", raidRows: "2026-12-18" }), "2027-01-22");
  assert.equal(r.fingerprint, "", "33-day-old rows under a 2-day-old read are a held read, not a missed one");
  assert.equal(r.line, "wcl-ptr-testing: read 2027-01-20 (2d, max 6d); raid held, rows from 2026-12-18 stand; M+ held, no rows yet");
});

test("a missed read alerts the day after the limit, whether the last read landed or was held", () => {
  for (const rows of [{ raidRows: "2026-12-21", mplusRows: "2026-12-21" }, { raidRows: "2026-12-18" }, {}]) {
    assert.equal(check(world(rows), "2026-12-27").fingerprint, "", "day 6 is the last quiet day");
    const r = check(world(rows), "2026-12-28");
    assert.equal(r.fingerprint, PTR_TESTING_KEY);
    assert.equal(r.violations.length, 1);
    assert.match(r.violations[0], /has not read 12\.2 PTR testing on Warcraft Logs for 7 days \(max 6d; last read: raid 2026-12-21, M\+ 2026-12-21\)/);
    assert.match(r.violations[0], /missed read, not a held one/);
  }
});

test("one page left behind counts, and so does a page with no date", () => {
  const lagging = check(world({ raidRead: "2026-12-28", mplusRead: "2026-12-21" }), "2026-12-28");
  assert.equal(lagging.fingerprint, PTR_TESTING_KEY);
  assert.match(lagging.violations[0], /raid 2026-12-28, M\+ 2026-12-21/);
  const undated = check(world({ mplusRead: null }), "2026-12-22");
  assert.equal(undated.fingerprint, PTR_TESTING_KEY);
  assert.match(undated.violations[0], /M\+ testing page has no dated read/);
});

test("the alert ends when 12.2 is live, when the cycle closes and when another one opens", () => {
  const data = world({ raidRows: "2026-12-18" }), day = "2027-03-10";
  assert.equal(check(data, day).fingerprint, PTR_TESTING_KEY, "the same data alerts while the PTR is open");
  for (const [when, phases] of Object.entries({
    "launch label set": { ...open, ptr: { ...open.ptr, label: "12.2" } },
    "season switched": { liveLabel: "12.2", ptr: null },
    "next cycle open": { liveLabel: "12.2", ptr: { marker: "12.3 PTR", label: "12.3 PTR", since: "2027-04-01" } },
  })) {
    const r = check(data, day, phases);
    assert.deepEqual([r.fingerprint, r.violations, r.line], ["", [], undefined], when);
  }
});

test("a missed read is news, not a pipeline fault, and a contract without the limit checks nothing", () => {
  assert.ok(!PIPELINE_KEYS.includes(PTR_TESTING_KEY), "it reds the run once and on Mondays, not every day");
  const { ptrTesting, ...bare } = config;
  const now = "2027-01-30T19:23:00Z";
  assert.equal(checkFreshness(bare, { startedAt: now }, world(), now, { phases: open, ...gatesOff }).fingerprint, "");
});

test("the real limit fits the skill's reading rhythm and the pages' one-week window", async () => {
  if (PHASES.ptr?.marker !== RECIPE.marker) return; // the step and its limit may go with the cycle
  const read = file => readFile(new URL(`../${file}`, import.meta.url), "utf8");
  const contract = JSON.parse(await read("data/required-sources.json"));
  const max = contract.ptrTesting?.maxAgeDays;
  const every = Number((await read(".claude/skills/local-run/SKILL.md")).match(/`data\/sources\.json` is less than (\d+) days old/)?.[1]);
  assert.ok(every > 0, "local-run step 9 no longer says how often PTR testing is read");
  assert.ok(max > every, `a ${max}-day limit would alert on a healthy read every ${every} days`);
  assert.ok(max < 7, "the raid pages show one week, so an alert after day 7 comes too late to read every log");
  assert.ok(!contract.requirements.some(r => r.key === PTR_TESTING_KEY), "a requirement row would make the nightly answer for a read it never does");
  const pages = JSON.parse(await read("data/sources.json")).find(s => s.id === "warcraftlogs").pages;
  for (const zone of [RECIPE.zone, RECIPE.mplusZone]) assert.ok(pages.some(p => p.url === urlOf(zone)), `no registry page for zone ${zone}`);
});
