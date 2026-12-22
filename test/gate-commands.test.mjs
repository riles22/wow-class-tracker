/* Each publish gate, run through the real command (audit 2026-12-21, E3).

   check-refresh.test.mjs calls the gate functions directly, so a gate dropped from the sum
   the command exits on kept every one of those tests green: the audit unplugged four of
   them that way. Here every case plants ONE bad input that only one gate can see and runs
   `node src/check-refresh.mjs --manifest` on it. The run must print exactly that one
   failure, so unplugging the gate, or emptying its result, turns the case green and fails it.

   The second half does the same for `npm run gates:local` (src/check-local-push.mjs, E7).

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
import { buildPayload, SNAPSHOT_PHASE, snapshotStateOf } from "../src/render.mjs";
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
  date: { type: "pages", sourceId: key, bracket }, rows: { type: "ratings", sourceId: key, min: 40 }, published: { maxAgeDays: 90 } });

function writeFixture(root) {
  for (const dir of ["history", "forecasts"]) mkdirSync(path.join(root, "data", dir), { recursive: true });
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
  // Once a cycle ships, validation asks for the forecast frozen before it did.
  write(root, `forecasts/frozen-${daysAgo(30)}`, { kind: "frozen-forecast", date: daysAgo(30), phase: SNAPSHOT_PHASE.replace(/-live$/, "-ptr"), cells: {} });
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
  commit(BASE);
  git("update-ref", "refs/remotes/origin/master", "HEAD");
});
const commit = root => execFileSync("git", ["-c", "user.email=test@example.invalid", "-c", "user.name=Fixture", "commit", "-qam", "fixture", "--no-gpg-sign"], { cwd: root, stdio: "pipe" });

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

const LOCAL = "src/check-local-push.mjs";
const ids = r => r.failures.map(line => /\[([a-z-]+-[0-9a-f]{8})\]/.exec(line)?.[1]);

test("npm run gates:local stops a local push on each gate's own finding (audit 2026-12-21, E7)", { concurrency: true }, async t => {
  assert.equal(JSON.parse(readFileSync(path.join(REPO, "package.json"), "utf8")).scripts["gates:local"], `node ${LOCAL}`);
  const all = LISTS.flatMap(id => [`${id}-raid`, `${id}-mplus`]).concat("numbers");
  await Promise.all([
    t.test("unchanged data passes, and the output says what a partial run cannot check", async t => {
      const r = await run(planted(t, () => {}), LOCAL);
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /partial run: read here: nothing/);
      assert.match(r.stdout, /NOT checked: success claims .*sealed collector receipts/);
    }),
    // The same planted inputs, each under a run that says it read everything. The movement
    // case differs: a snapshot edited here is ignored, because the published one is the baseline.
    ...Object.entries({ ...CASES, "consensus movement": [/tier movement anomaly vs last snapshot: 0 moves .* 18 total/, root =>
      edit(root, "specs", specs => LISTS.forEach((id, i) => ["raid", "mplus"].forEach(bracket => {
        for (const spec of specs.slice(i * 3, i * 3 + 3)) spec.ratings[bracket][id] = { A: "C", B: "D", C: "A" }[spec.ratings[bracket][id]];
      })))] }).filter(([name]) => !["run manifest", "blocked source"].includes(name)).map(([name, [message, change]]) => t.test(name, async t => {
      const r = await run(planted(t, change), LOCAL, `--read=${all}`);
      assert.equal(r.status, 1, r.stdout + r.stderr);
      assert.equal(r.failures.length, 1, r.stderr);
      assert.match(r.failures[0].replace(/\[.*?\] (\(cannot be approved\) )?/, "").replace("specs.json", "validate: specs.json"), message);
    })),
    t.test("one altered letter stops the push before and after the commit, unless the run says it read that list", async t => {
      const root = planted(t, root => edit(root, "specs", specs => { specs[0].ratings.raid.alpha = step(specs[0].ratings.raid.alpha); }));
      const held = /\[unread-source-[0-9a-f]{8}\] \(cannot be approved\) degraded source changed: .*"alpha-raid" not read by this run, .*name it in --read$/m;
      const before = await run(root, LOCAL, "--read=beta-raid");
      assert.equal(before.status, 1);
      assert.match(before.failures.join("\n"), held);
      assert.equal((await run(root, LOCAL, `--approve=${ids(before)}`)).status, 1, "an unread source has no approval");
      assert.equal((await run(root, LOCAL, "--read=alpha-raid,alpha-mplus")).status, 0);
      commit(root);
      const after = await run(root, LOCAL);
      assert.equal(after.status, 1, "HEAD now holds the letter; the published master does not");
      assert.match(after.failures.join("\n"), held);
    }),
    t.test("an approval fits one finding with its exact numbers, and only the kinds the nightly lets a person waive", async t => {
      const root = planted(t, root => { CASES["value move"][1](root); CASES["one list's churn"][1](root); });
      const both = await run(root, LOCAL, `--read=${all}`);
      const [value, churn] = ids(both);
      assert.match(value, /^value-move-/); assert.match(churn, /^churn-/);
      const one = await run(root, LOCAL, `--read=${all}`, `--approve=${value}`);
      assert.equal(one.status, 1);
      assert.deepEqual(ids(one), [churn]);
      const approved = await run(root, LOCAL, `--read=${all}`, `--approve=${value},${churn}`);
      assert.equal(approved.status, 0, approved.stderr);
      assert.match(approved.stdout, /approved by name: \[value-move-.*3000 → 9000/);
      edit(root, "specs", specs => { specs[0].metrics[0].value = 9100; });
      assert.equal((await run(root, LOCAL, `--read=${all}`, `--approve=${value},${churn}`)).status, 1, "other numbers are another finding");
      const label = planted(t, CASES["season label"][1]);
      const refused = await run(label, LOCAL, `--read=${all}`);
      assert.equal((await run(label, LOCAL, `--read=${all}`, `--approve=${ids(refused)}`)).status, 1);
    }),
    t.test("a full refresh is held to its own manifest rows; a half-edited manifest is refused", async t => {
      const full = change => planted(t, root => edit(root, "run-manifest", m => { m.startedAt = new Date().toISOString(); change(m); }));
      assert.equal((await run(full(() => {}), LOCAL)).status, 0);
      const claim = await run(full(m => { m.sources[0].result = "success"; }), LOCAL);
      assert.equal(claim.status, 1);
      assert.match(claim.failures.join(), /"alpha-raid" claims success but a page of it was last read/);
      assert.equal((await run(full(() => {}), LOCAL, "--read=numbers")).status, 2);
      const half = await run(planted(t, root => edit(root, "run-manifest", m => { m.sources[0].result = "success"; })), LOCAL);
      assert.equal(half.status, 1);
      assert.match(half.failures.join(), /edited without a new startedAt/);
    }),
    t.test("it never passes without the published copy, or on an argument it cannot read", async t => {
      const root = planted(t, root => execFileSync("git", ["update-ref", "-d", "refs/remotes/origin/master"], { cwd: root }));
      const r = await run(root, LOCAL);
      assert.equal(r.status, 1);
      assert.match(r.stderr, /cannot read the published copy/);
      for (const arg of ["--read=nothing-like-it", "--approve", "--value-ack=fine"]) assert.equal((await run(BASE, LOCAL, arg)).status, 2, arg);
    }),
  ]);
});
