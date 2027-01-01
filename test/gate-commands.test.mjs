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
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { creatorChanges, LOCKED, OPEN_FIELDS, registryProblems } from "../src/check-local-push.mjs";
import { PHASES } from "../src/normalize.mjs";
import { openPtrNoteSources } from "../src/official-notes.mjs";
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

const RECORDS = ["season-archive/s0", "predictions/s0", "ptr-writeups/0.1"], FROZEN = `forecasts/frozen-${daysAgo(30)}`;
function writeFixture(root) {
  for (const dir of ["history", "forecasts", "season-archive", "predictions", "ptr-writeups"]) mkdirSync(path.join(root, "data", dir), { recursive: true });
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
  const { class: className, spec } = roster[0], person = { name: "Ada", specs: [spec], url: "https://www.youtube.com/@example", credential: "made up" };
  write(root, "community", { classes: [{ class: className, discord: { name: "A server", url: "https://discord.gg/example" }, creators: [person] }] });
  write(root, "ptr-builds", { builds: [] });
  write(root, "creator-takes", { takes: [{ class: className, spec, creator: "Ada", date: daysAgo(30), sentiment: "buff", patchContext: "A closed patch", claim: "a claim", url: "https://youtu.be/aaaaaaaaaaa" }], metaNotes: [] });
  const list = "https://youtu.be/aaaaaaaaaaa", on = daysAgo(30);
  write(root, "creator-predictions", { schemaVersion: 1, panels: [{ id: "ada-list", label: "a list", creator: "Ada", season: "s0", date: on, capturedAt: on, scope: { brackets: ["raid"], roles: [roster[0].role] }, scopeNote: "made up",
    nativeOrder: ["S"], pages: [{ url: list, published: on, snapshot: on }], rows: [{ key: `${className}|${spec}`, bracket: "raid", tier: "S", date: on, url: list, context: "A closed patch", text: "a place", supersededAtFreeze: false }] }] });
  write(root, "known-bugs", { bugs: [] });
  write(root, "community-overrides", { creators: [] });
  write(root, "season-final", {});
  for (const record of RECORDS) write(root, record, { forecastDate: "none" });
  // Once a cycle ships, validation asks for the forecast frozen before it did.
  write(root, FROZEN, { kind: "frozen-forecast", date: daysAgo(30), phase: SNAPSHOT_PHASE.replace(/-live$/, "-ptr"), cells: {} });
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
  for (const n of [1, 2]) write(BASE, `history/${daysAgo(n)}`, { date: daysAgo(n), specs: snapshotStateOf(buildPayload(data).specs) });
  git(BASE, "init", "-q");
  git(BASE, "add", "data");
  publish(BASE);
});
const git = (root, ...args) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
const publish = root => { commit(root); git(root, "update-ref", "refs/remotes/origin/master", "HEAD"); };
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
const seasonAt = offset => PHASES.seasonOrder[PHASES.seasonOrder.indexOf(PHASES.liveSeason) + offset];
/* Alpha's raid page moves to a season with the first `letters` of its letters changed. */
const moveAlpha = (root, season, letters) => {
  edit(root, "sources", sources => { sources[0].pages[0].seasonVerified = season; });
  edit(root, "specs", specs => { for (const spec of specs.slice(0, letters)) spec.ratings.raid.alpha = step(spec.ratings.raid.alpha); });
};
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
  "season advance": [/^ {2}- season label advance: alpha page raid \/ All .* while 9 of its 40 letters changed/, root => {
    moveAlpha(root, seasonAt(-1), 0);
    publish(root);
    moveAlpha(root, PHASES.liveSeason, 9);
  }],
  "a deleted opinion": [/^ {2}- removed records: 1 saved creator takes are gone: Ada on /, root =>
    edit(root, "creator-takes", saved => { saved.takes = []; })],
  "a deleted ranking": [/^ {2}- removed records: 1 places in saved rankings are gone: .* in ada-list/, root =>
    edit(root, "creator-predictions", saved => { saved.panels = []; })],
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
      const early = planted(t, CASES["season advance"][1]), advance = await run(early, LOCAL, `--read=${all}`);
      assert.equal((await run(early, LOCAL, `--read=${all}`, `--approve=${ids(advance)}`)).status, 0, "a person has read the page");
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

/* What the nightly's Gate 0 refuses, a local push refuses too (audit 2026-12-25). Before this a
   changed letter in the saved forecast, a tier scale and a source's address all passed here. */
test("the locked files and open fields are the ones Gate 0 names in nightly.yml", () => {
  const workflow = readFileSync(path.join(REPO, ".github/workflows/nightly.yml"), "utf8").replace(/\r\n/g, "\n");
  const gate = workflow.slice(workflow.indexOf('- name: "Gate 0:')).split("\n      - name:")[0];
  const compared = [...gate.matchAll(/git diff --quiet HEAD -- ([^;]+);/g)].flatMap(m => m[1].trim().split(/\s+/));
  assert.ok(compared.length > 1, "Gate 0 no longer compares files the way this test reads");
  assert.deepEqual([...LOCKED].sort(), compared.sort());
  const fields = Object.fromEntries([...gate.matchAll(/changedBeyond\("([^"]+)", (\[[^\]]*\])\)/g)].map(m => [m[1], JSON.parse(m[2])]));
  assert.deepEqual(OPEN_FIELDS, fields);
});

test("npm run gates:local refuses what Gate 0 refuses, and lets the project's own scripts write their records", { concurrency: true }, async t => {
  // One finding for each pattern, none more, and no approval for any of them.
  const refused = async (root, patterns, ...args) => {
    const r = await run(root, LOCAL, ...args);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    for (const pattern of patterns) assert.equal(r.failures.filter(line => pattern.test(line)).length, 1, `${pattern}\n${r.stderr}`);
    assert.equal(r.failures.length, patterns.length, r.stderr);
    assert.ok(r.failures.every(line => line.includes("(cannot be approved)")), r.stderr);
  };
  const passes = async (root, ...args) => {
    const r = await run(root, LOCAL, ...args);
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };
  await Promise.all([
    t.test("locked files, old history and new files, on both sides of the commit", async t => {
      const changed = [...RECORDS, FROZEN, "community-overrides", "required-sources", "scales"];
      // Two days back: in the first hour of a UTC day, yesterday's snapshot may still be written.
      const old = `history/${daysAgo(2)}`;
      const root = planted(t, root => {
        for (const name of [...changed, old]) edit(root, name, value => { value.edited = true; });
        const { class: className, spec } = read(root, "specs")[0];
        write(root, "season-final", { [PHASES.liveSeason]: { gamma: { raid: { frozenAt: day, fromCommit: "0".repeat(40), letters: { [`${className}|${spec}`]: "S" } } } } });
        for (const name of ["predictions/s9", "notes"]) write(root, name, {});
        write(root, `history/${daysAgo(3)}`, { date: daysAgo(3), specs: {} });
      });
      const at = name => name.replace(".", "\\.");
      const patterns = [...changed.map(name => new RegExp(`data/${at(name)}\\.json was changed, which no data run may do`)),
        /season-final\.json is not what `node src\/freeze-season\.mjs` writes/, new RegExp(`${old}\\.json was changed\\. Only the day's own`),
        /predictions\/s9\.json was added, which no data run may do/, /data\/notes\.json is a new file under data\//, /history\/.* was added\. Only the day's own/];
      await refused(root, patterns);
      git(root, "add", "data");
      commit(root);
      await refused(root, patterns);
      await refused(planted(t, root => { for (const name of [RECORDS[0], old]) rmSync(file(root, name)); }), [/season-archive.* was deleted, which/, /history\/.* was deleted\./]);
    }),
    t.test("the snapshot, the freezes and the archive pass as their scripts write them, and not with a letter changed", async t => {
      const root = planted(t, () => {}), alphaRead = "--read=alpha-raid", archive = `season-archive/${PHASES.liveSeason}`;
      const make = async (...args) => { const r = await run(root, ...args); assert.equal(r.status, 0, r.stderr); };
      const other = tier => (tier === "D" ? "C" : "D");
      const tampered = [[archive, ({ brackets: { raid: [row] } }) => { row.tier = other(row.tier); }, /season-archive\/\w+\.json is not what `node src\/freeze-season-archive\.mjs --season \w+` writes/]];
      // Between cycles no later season is declared, so no list can move ahead of this one.
      if (seasonAt(1)) {
        moveAlpha(root, seasonAt(1), 12);
        await make("src/freeze-season.mjs");
        tampered.push(["season-final", ({ [PHASES.liveSeason]: { alpha } }) => { const [first] = Object.keys(alpha.raid.letters); alpha.raid.letters[first] = other(alpha.raid.letters[first]); }, /season-final\.json is not what/]);
      }
      await make("src/freeze-season-archive.mjs", "--season", PHASES.liveSeason);
      // From the launch label on, a freeze would no longer be a forecast from before the launch.
      const beforeLaunch = / PTR$/.test(PHASES.ptr?.label ?? "");
      await make("src/snapshot.mjs", ...beforeLaunch ? ["--frozen", "--refreeze"] : []);
      if (beforeLaunch) tampered.push([`forecasts/${readdirSync(path.join(root, "data/forecasts")).sort().at(-1).replace(".json", "")}`,
        ({ cells }) => { const { raid } = Object.values(cells).find(cell => cell.raid); raid.tier = other(raid.tier); }, /forecasts\/frozen-.* is not what `node src\/snapshot\.mjs --frozen` writes/]);
      await passes(root, alphaRead);
      git(root, "add", "data");
      commit(root);
      await passes(root, alphaRead);
      for (const [name, change] of tampered) edit(root, name, change);
      await refused(root, tampered.map(([, , pattern]) => pattern), alphaRead);
      if (!beforeLaunch) return;
      // Once published, the snapshot the forecast is graded from is closed on its own day too.
      git(root, "checkout", "--", "data");
      git(root, "update-ref", "refs/remotes/origin/master", "HEAD");
      edit(root, `history/${readdirSync(path.join(root, "data/history")).sort().at(-1).replace(".json", "")}`, snapshot => { snapshot.edited = true; });
      await refused(root, [/history\/.* holds the forecast that was saved to be graded/]);
    }),
    t.test("data/sources.json: an address and a new source are refused", async t => {
      await refused(planted(t, root => edit(root, "sources", sources => {
        sources[1].pages[0].url = "https://example.com/elsewhere";
        sources.push({ ...sources[0], id: "delta", name: "delta" });
      })), [/\[registry-.*source "beta" changed .*\(pages\)/, /\[registry-.*source "delta" is new in data\/sources\.json/], "--read=beta-raid");
    }),
    t.test("an invented creator is printed", async t => {
      const out = await passes(planted(t, root => edit(root, "community", ({ classes: [first] }) => {
        first.creators.push({ ...first.creators[0], name: "Cy" });
      })));
      assert.match(out, /^ {2}creator added: Cy \(.*https:\/\/www\.youtube\.com\/@example$/m);
    }),
    t.test("a new PTR line needs Blizzard's saved post, and its numbers and directions", { skip: openPtrNoteSources().length ? false : "no cycle is open" }, async t => {
      const [topic] = openPtrNoteSources(), { class: className, spec } = JSON.parse(readFileSync(file(BASE, "specs"), "utf8"))[0];
      const line = change => root => edit(root, "ptr-builds", feed => {
        feed.builds = [{ date: PHASES.ptr.since, kind: "build", realm: "ptr", patch: topic.patch, label: "Notes", specsAffected: [`${spec} ${className}`], forumPostNumber: 2,
          forumUrl: `https://us.forums.blizzard.com/en/wow/t/${topic.slug}/${topic.topicId}/2`, highlights: [`${spec} ${className} — All damage ${change}.`] }];
      });
      const root = planted(t, line("increased by 8%"));
      await refused(root, [/\[ptr-line-.*PTR notes were not saved.*No Blizzard post is saved here; `node src\/fetch-official-notes\.mjs` saves/]);
      mkdirSync(path.join(root, "official-notes"));
      writeFileSync(path.join(root, "official-notes/evidence.json"), JSON.stringify({ checkedAt: startedAt, ptrNotes: { [topic.id]: { status: "success",
        posts: [{ postNumber: 2, text: `- ${className}\n  - ${spec}\n    - All damage increased by 8%.` }] } } }));
      await passes(root);
      line("increased by 18%")(root);
      await refused(root, [/18% is not in the post's text/]);
      line("reduced by 8%")(root);
      await refused(root, [/the line moves 8% down, the post moves it up/]);
    }),
  ]);
});

test("a new source passes only as reviewed code prepared it; its dates and season labels are its own", () => {
  const entry = (more = {}, page = {}) => ({ id: "delta", kind: "tier-list", scale: "letters", pages: [{ bracket: "raid", role: "All", url: "https://example.com/delta", ...page }], ...more });
  const known = [{ id: "alpha", pages: [] }, { id: "beta", pages: [] }], seen = { snapshot: day, published: day, seasonVerified: "s1" };
  const prepared = [entry()], check = (...sources) => registryProblems(sources, known, prepared);
  assert.deepEqual(check(...known, entry({}, seen)), []);
  assert.deepEqual(check(known[0], entry({}, seen), known[1]), [], "its place in the list is free");
  assert.match(check(...known, entry({ scale: "other" }, seen)).join(), /"delta" is new .* equals no entry prepared/);
  assert.match(check(...known, entry({}, { ...seen, url: "https://example.com/other" })).join(), /equals no entry prepared/);
  assert.match(registryProblems([...known, entry()], known, []).join(), /equals no entry prepared/);
  assert.match(check(known[0]).join(), /source "beta" was removed/);
  assert.match(check(known[1], known[0]).join(), /in another order/);
  assert.match(check(...known, known[0]).join(), /in another order, or one of them twice/);
});

test("the creator lines name who was added, removed, rescoped or edited, by class", () => {
  const person = (name, more = {}) => ({ name, specs: ["Fury"], url: "https://example.com/", latest: "old", ...more });
  const list = (creators, more = {}) => ({ classes: [{ class: "Warrior", discord: "a", creators, ...more }], generalCreators: [person("Bo")] });
  const before = list([person("Ada"), person("Cy")]);
  assert.deepEqual(creatorChanges(list([person("Ada", { latest: "new", verifiedDate: day }), person("Cy")]), before), [], "a newer video changes no membership");
  assert.deepEqual(creatorChanges(list([person("Ada", { specs: ["Fury", "Arms"], url: "https://example.com/new" }), person("Di")], { discord: "b" }), before), [
    "rescoped: Ada (Warrior), Fury → Fury, Arms", "edited: Ada (Warrior) (url)", "added: Di (Warrior), Fury, https://example.com/", "removed: Cy (Warrior)", "edited: Warrior itself (discord)"
  ]);
});
