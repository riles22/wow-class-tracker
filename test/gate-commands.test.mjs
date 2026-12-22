/* Each publish gate, run through the real command (audit 2026-12-21, E3).

   check-refresh.test.mjs calls the gate functions directly, so a gate dropped from the sum
   the command exits on kept every one of those tests green: the audit unplugged four of
   them that way. Here every case plants ONE bad input that only one gate can see and runs
   `node src/check-refresh.mjs --manifest` on it. The run must print exactly that one
   failure, so unplugging the gate, or emptying its result, turns the case green and fails it.

   The data is made up: the real roster's names with invented letters and numbers, so
   nothing the nightly publishes can move these results. */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PHASES } from "../src/normalize.mjs";
import { buildPayload, snapshotStateOf } from "../src/render.mjs";
import { loadData } from "../src/validate.mjs";

const REPO = fileURLToPath(new URL("../", import.meta.url));
const startedAt = new Date().toISOString(), day = startedAt.slice(0, 10);
const daysAgo = n => new Date(Date.parse(startedAt) - n * 86400000).toISOString().slice(0, 10);
const BASE = mkdtempSync(path.join(tmpdir(), "wow-gates-"));
after(() => rmSync(BASE, { recursive: true, force: true }));

const file = (root, name) => path.join(root, "data", `${name}.json`);
const read = (root, name) => JSON.parse(readFileSync(file(root, name), "utf8"));
const write = (root, name, value) => writeFileSync(file(root, name), JSON.stringify(value));
const edit = (root, name, change) => { const value = read(root, name); change(value); write(root, name, value); };

const LISTS = ["alpha", "beta", "gamma"], TIERS = ["S", "A", "B", "C", "D"];
const page = (id, bracket) => ({ bracket, role: "All", url: `https://example.com/${id}/${bracket}`,
  snapshot: daysAgo(1), published: daysAgo(9), seasonVerified: PHASES.liveSeason });
const requirement = (key, bracket) => ({ key: `${key}-${bracket}`, label: `${key} ${bracket}`, maxAgeDays: 9,
  date: { type: "pages", sourceId: key, bracket }, published: { maxAgeDays: 90 } });

function writeFixture(root) {
  mkdirSync(path.join(root, "data/history"), { recursive: true });
  cpSync(path.join(REPO, "src"), path.join(root, "src"), { recursive: true, filter: from => !from.endsWith("assets") });
  writeFileSync(path.join(root, "package.json"), '{"type":"module"}');
  const roster = JSON.parse(readFileSync(path.join(REPO, "data/specs.json"), "utf8"));
  write(root, "specs", roster.map(({ class: className, spec, role, playstyle }, i) => {
    const letters = () => Object.fromEntries(LISTS.map(id => [id, TIERS[1 + i % 3]]));
    return { class: className, spec, role, playstyle, ratings: { raid: letters(), mplus: letters() },
      metrics: [{ source: "numbers", bracket: "mplus", name: "Score", value: 3000 + i, unit: "score", asOf: daysAgo(1) }] };
  }));
  write(root, "sources", [
    ...LISTS.map(id => ({ id, name: id, kind: "tier-list", scale: "letters", summary: "A made-up list.", url: "https://example.com/",
      pages: [page(id, "raid"), page(id, "mplus")] })),
    { id: "numbers", name: "numbers", kind: "metrics", summary: "Made-up numbers.", url: "https://example.com/", pages: [] },
  ]);
  const values = { S: 95, A: 80, B: 60, C: 40, D: 20 };
  write(root, "scales", { consensus: { spreadThreshold: 40, bands: [["S", 88], ["A", 70], ["B", 50], ["C", 30], ["D", 0]].map(([tier, min]) => ({ tier, min })) },
    scales: { letters: { tiers: TIERS, values } } });
  write(root, "community", { classes: [] });
  write(root, "ptr-builds", []);
  write(root, "creator-takes", { takes: [], metaNotes: [] });
  const requirements = [...LISTS.flatMap(id => [requirement(id, "raid"), requirement(id, "mplus")]),
    { key: "numbers", label: "numbers", maxAgeDays: 9, date: { type: "metrics", source: "numbers", namePattern: "^Score$" },
      rows: { type: "metrics", source: "numbers", namePattern: "^Score$", min: 10 } }];
  write(root, "required-sources", { maxRunAgeHours: 26, minSuccessfulSources: 0, maxRowDropPct: 0.25, maxValueMovePct: 0.6,
    maxFamilyMedianMovePct: 0.35, minValueMagnitude: 100, anomaly: { maxTwoBandMoves: 3, maxTotalMoves: 10 },
    sourceChurn: { maxChangedLetters: 5, maxTwoStepChanges: 3 }, requirements });
  // `partial` claims nothing and holds nothing, so only the planted input can fail a case.
  write(root, "run-manifest", { run: day, startedAt, summary: "fixture", sources: requirements.map(({ key }) =>
    ({ source: key, result: "partial", detail: "fixture", previousAsOf: null, newAsOf: null })) });
}

before(async () => {
  writeFixture(BASE);
  const data = await loadData(BASE);
  writeFileSync(path.join(BASE, "data/history", `${daysAgo(1)}.json`), JSON.stringify({ date: daysAgo(1), specs: snapshotStateOf(buildPayload(data).specs) }));
  const git = (...args) => execFileSync("git", args, { cwd: BASE, stdio: "pipe" });
  git("init", "-q");
  git("add", "data");
  git("-c", "user.email=test@example.invalid", "-c", "user.name=Fixture", "-c", "core.autocrlf=false", "commit", "-qm", "fixture", "--no-gpg-sign");
});

/* A copy of the committed fixture with one change planted in its working tree. */
function planted(t, change) {
  const root = mkdtempSync(path.join(tmpdir(), "wow-gate-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(BASE, root, { recursive: true });
  change(root);
  return root;
}
const run = (root, ...args) => new Promise(resolve => {
  const env = { ...process.env };
  for (const name of ["ANOMALY_ACK", "VALUE_MOVE_ACK", "SOURCE_CHURN_ACK", "WCL_EVIDENCE", "PUBLISHED_EVIDENCE"]) delete env[name];
  execFile(process.execPath, args, { cwd: root, env }, (error, stdout, stderr) =>
    resolve({ status: error ? error.code : 0, stdout, stderr, failures: stderr.split("\n").filter(line => line.startsWith("  - ")) }));
});

const step = tier => TIERS[TIERS.indexOf(tier) + 1];
/* One bad input per gate, each invisible to the others: small enough for the limits it is
   not meant to break, and under a row that claims nothing unless the case is about rows. */
const CASES = {
  "data validation": [/^ {2}- validate: .*needs an asOf date/, root =>
    edit(root, "specs", specs => { delete specs[0].metrics[0].asOf; })],
  "run manifest": [/^ {2}- run-manifest: required source "numbers" has no row/, root =>
    edit(root, "run-manifest", m => { m.sources = m.sources.filter(row => row.source !== "numbers"); })],
  "consensus movement": [/^ {2}- tier movement anomaly vs last snapshot: 0 moves .* 12 total/, root =>
    edit(root, `history/${daysAgo(1)}`, snapshot => {
      for (const state of Object.values(snapshot.specs).slice(0, 12)) state.consensus.raid = step(state.consensus.raid);
    })],
  "page's own date": [/^ {2}- published gate: "alpha-raid" page .* regressed/, root =>
    edit(root, "sources", sources => { sources[0].pages[0].published = daysAgo(20); })],
  "row drop": [/^ {2}- row drop: "numbers" fell 40 → 20 rows/, root =>
    edit(root, "specs", specs => { for (const spec of specs.slice(0, 20)) spec.metrics = []; })],
  "value move": [/^ {2}- value move: ".*\|Score" went 3000 → 9000/, root =>
    edit(root, "specs", specs => { specs[0].metrics[0].value *= 3; })],
  "season label": [/^ {2}- season label regression: alpha page raid \/ All .* lost its seasonVerified/, root =>
    edit(root, "sources", sources => { delete sources[0].pages[0].seasonVerified; })],
  "blocked source": [/^ {2}- degraded source changed: "beta-raid" blocked .*snapshot/, root => {
    edit(root, "run-manifest", m => { m.sources.find(row => row.source === "beta-raid").result = "blocked"; });
    edit(root, "sources", sources => { sources[1].pages[0].snapshot = day; });
  }],
  "one list's churn": [/^ {2}- mass-movement anomaly \(one source's own list\): gamma:mplus changed 6 /, root =>
    edit(root, "specs", specs => { for (const spec of specs.slice(0, 6)) spec.ratings.mplus.gamma = step(spec.ratings.mplus.gamma); })],
};

test("the publish command fails on each gate's own finding (audit 2026-12-21, E3)", { concurrency: true }, async t => {
  await Promise.all([
    t.test("the fixture itself passes", async t => {
      const r = await run(planted(t, () => {}), "src/check-refresh.mjs", "--manifest");
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /check-refresh manifest passed/);
      assert.doesNotMatch(r.stdout, /guards skipped|gate skipped|hold skipped/, "every gate had its baseline");
    }),
    ...Object.entries(CASES).map(([name, [message, change]]) => t.test(name, async t => {
      const r = await run(planted(t, change), "src/check-refresh.mjs", "--manifest");
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.equal(r.failures.length, 1, r.stderr);
      assert.match(r.failures[0], message);
    })),
  ]);
});
