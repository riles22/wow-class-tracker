/* Snapshot writer tests.

   There were none until 2026-08-11, and the gap had a cost: `frozen: true` — the one-shot
   declaration naming the forecast the report card grades — was silently dropped whenever a
   second run wrote the same UTC date, which is exactly what happened on 12.1 launch day.
   These tests pin the carry-forward and the artifact's immutability. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, cp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { snapshot as writeSnapshot, freezeListBenchmark, predictionSeason } from "../src/snapshot.mjs";
import { NEXT_PATCH, PHASES } from "../src/normalize.mjs";
import { loadData, validateData } from "../src/validate.mjs";
import { createForecastReport, renderForecastReport } from "../src/render-forecast-report.mjs";
import { PROJECTION_VERSION, UNPUBLISHED_MODELS } from "../src/render.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* A freeze is only allowed in a PTR phase (2026-12-21), and these tests are about what a
   freeze writes, not about today's phase. So a frozen write runs in a PTR phase of its own
   patch. Not the committed patch's: after the season switch that record would be the forecast
   column itself (frozenForecastActive), and the retry would freeze the frozen copy. */
const PTR_PHASE = "77.1-ptr";
const snapshot = (dir, date, options = {}) =>
  writeSnapshot(dir, date, options.frozen ? { phase: PTR_PHASE, ...options } : options);

/* A throwaway repo root holding only what loadData needs, so the real data/history is
   never written by a test run. */
async function sandbox() {
  const dir = await mkdtemp(path.join(tmpdir(), "snap-test-"));
  await mkdir(path.join(dir, "data"), { recursive: true });
  await cp(path.join(ROOT, "data"), path.join(dir, "data"), { recursive: true });
  await rm(path.join(dir, "data", "history"), { recursive: true, force: true });
  await rm(path.join(dir, "data", "forecasts"), { recursive: true, force: true });
  await mkdir(path.join(dir, "data", "history"), { recursive: true });
  return dir;
}

/* Move the forecast in a way that holds at every phase: give one spec a different raid
   letter from every list that rates it. A source letter feeds the consensus, which the
   snapshot state stores exactly and every forecast cell takes its prior from. These tests
   flipped a stored writeup verdict until 2026-12-01. A writeup moves a forecast only while
   it belongs to the cycle the forecast is for, so with the next cycle open the stored
   12.1 verdicts move nothing and both tests would have gone red for want of a change. */
async function moveForecast(dir) {
  const specsPath = path.join(dir, "data", "specs.json");
  const specs = JSON.parse(await readFile(specsPath, "utf8"));
  const victim = specs.find(s => Object.values(s.ratings?.raid ?? {}).some(t => t != null));
  assert.ok(victim, "fixture needs a spec carrying a raid letter");
  let moved = 0;
  for (const [source, tier] of Object.entries(victim.ratings.raid)) {
    if (tier == null) continue;
    // another letter the same list uses, so the scale check in validation still passes
    const other = specs.map(s => s.ratings?.raid?.[source]).find(t => t != null && t !== tier);
    if (other == null) continue;
    victim.ratings.raid[source] = other;
    moved++;
  }
  assert.ok(moved > 0, "fixture could not move a single raid letter");
  await writeFile(specsPath, JSON.stringify(specs, null, 2) + "\n");
}

const readSnap = async (dir, date) =>
  JSON.parse(await readFile(path.join(dir, "data", "history", `${date}.json`), "utf8"));

test("lists alone use one vote per publisher and only verified, available target-season pages", () => {
  const page = { seasonVerified: "s3", bracket: "raid", role: "DPS", snapshot: "2027-01-01" };
  const site = (id, pages = [page]) => ({ id, kind: "tier-list", era: "ptr", scale: "site", pages });
  const sources = [site("one"), site("one-ptr"), site("two"), site("absent"), site("previous", [{ ...page, seasonVerified: "s2" }]),
    site("ancillary", [{ ...page, ancillary: true }]), site("later", [{ ...page, snapshot: "2027-01-02" }]),
    site("wrong-role", [{ ...page, role: "Healer" }]), site("mixed", [page, { ...page, role: "Tank", seasonVerified: "s2" }]),
    { ...site("metric"), kind: "metrics" }];
  const scales = { scales: { site: { values: { S: 100, C: 20, B: 55 } } },
    consensus: { bands: [{ tier: "A", min: 58 }, { tier: "B", min: 40 }, { tier: "C", min: 0 }] } };
  const raid = Object.fromEntries(sources.map(s => [s.id, "S"]));
  Object.assign(raid, { "one-ptr": "C", two: "B", absent: null });
  const spec = { class: "Druid", spec: "Balance", role: "DPS", ratings: { raid, mplus: raid } };
  const { cells } = freezeListBenchmark([spec], { sources, scales }, "s3", "2027-01-01");
  assert.deepEqual(cells["Druid|Balance"], {
    raid: { tier: "B", score: 57.5, publishers: ["one", "two"] }, mplus: null
  }, "assign the tier before rounding and leave the unrated bracket empty");
});

test("CLI freeze records the same lists-only receipt in both files and scores both fixed checkpoints", async t => {
  if (!PHASES.ptr) return t.skip("no open cycle for the list benchmark");
  const dir = await sandbox();
  try {
    await cp(path.join(ROOT, "src"), path.join(dir, "src"), { recursive: true });
    // From launch day until the season switch the committed label says the patch is live, and a freeze is refused.
    const phases = path.join(dir, "src", "normalize.mjs"), { label, marker, since } = PHASES.ptr;
    await writeFile(phases, (await readFile(phases, "utf8")).replace(`label: "${label}", since: "${since}"`, `label: "${marker}", since: "${since}"`));
    const run = (program, ...args) => execFileSync(program, args, { cwd: dir, encoding: "utf8", stdio: "pipe" });
    run("git", "init", "--quiet");
    run("git", "-c", "user.name=Snapshot test", "-c", "user.email=snapshot@example.invalid",
      "-c", "commit.gpgsign=false", "commit", "--allow-empty", "--no-verify", "-m", "test cutoff");
    const registry = path.join(dir, "data", "sources.json");
    const sources = JSON.parse(await readFile(registry, "utf8"));
    for (const s of sources.filter(s => s.kind === "tier-list")) {
      for (const p of s.pages) p.seasonVerified = PHASES.liveSeason;
    }
    const method = sources.find(s => s.id === "method");
    const page = method.pages.find(p => p.bracket === "raid" && !p.ancillary);
    Object.assign(page, { seasonVerified: predictionSeason(), snapshot: "2027-01-01", published: "2027-01-01" });
    await writeFile(registry, JSON.stringify(sources));
    // The 40 pairs below are this test's own: a spec Method leaves unplaced must not change them.
    const specsFile = path.join(dir, "data", "specs.json");
    const specs = JSON.parse(await readFile(specsFile, "utf8"));
    for (const s of specs) s.ratings.raid.method ??= "B";
    await writeFile(specsFile, JSON.stringify(specs, null, 2) + "\n");
    run(process.execPath, "src/snapshot.mjs", "--frozen", "2027-01-01");
    const data = await loadData(dir);
    const art = data.frozenForecast;
    const snap = await readSnap(dir, art.date);
    assert.deepEqual(snap.listBenchmark, art.listBenchmark);
    assert.equal(art.listBenchmark.targetSeason, art.targetSeason);
    const cells = Object.values(art.listBenchmark.cells);
    assert.ok(cells.every(c => c.raid?.publishers.join() === "method" && c.mplus === null));
    assert.equal(validateData(data).filter(e => e.includes("list benchmark")).length, 0);
    const history = path.join(dir, "data", "history");
    for (const date of ["2027-01-02", "2027-01-16", "2027-01-30"]) {
      const actual = { date, phase: "12.2-live", consensusVersion: snap.consensusVersion,
        specs: structuredClone(snap.specs) };
      for (const [key, state] of Object.entries(actual.specs)) {
        state.consensus.raid = date === "2027-01-30" ? "A+" : snap.listBenchmark.cells[key].raid.tier;
      }
      await writeFile(path.join(history, date + ".json"), JSON.stringify(actual));
    }
    const early = run(process.execPath, "src/report-card.mjs");
    assert.match(early, /\+14 next-season lists only · covered 40\/80 · 40 matched pairs/);
    assert.match(early, /exact tiers +lists 40\/40/);
    const late = run(process.execPath, "src/report-card.mjs", "--settled", "2027-01-30");
    assert.match(late, /\+28 next-season lists only/);
    assert.match(late, /exact tiers +lists 0\/40/);
    const settled = await loadData(dir);
    const report = createForecastReport(settled);
    assert.deepEqual(report.checkpoints.map(c => c.listComparison.lists.exact), [40, 0]);
    const html = renderForecastReport(report);
    assert.match(html, /Next-season lists alone · 40 of 40 right/);
    assert.match(html, /Matched predictions at \+28 days/);
    settled.historySnapshots.find(s => s.date === "2027-01-30").phase = "later-ptr";
    assert.ok(!createForecastReport(settled).checkpoints[1].grade, "a later cycle cannot supply the +28 outcome");
    cells[0].raid.publishers.push("method");
    assert.ok(validateData(data).some(e => e.includes("invalid list benchmark")));
    assert.throws(() => createForecastReport(data), /list benchmark differs/);
    await writeFile(path.join(dir, "data", "forecasts", "frozen-2027-01-01.json"), JSON.stringify(art));
    await assert.rejects(() => snapshot(dir, art.date, { frozen: true }), /DIFFERENT forecast/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a plain re-snapshot PRESERVES an existing freeze declaration", async () => {
  /* The 2026-08-11 regression, pinned. --frozen ran at 02:52Z and the 10:37Z nightly
     overwrote the same UTC-dated file; the flag vanished from all 36 history files and
     launchPair fell back to inferring the freeze point from recency. */
  const dir = await sandbox();
  try {
    await snapshot(dir, "2026-08-11", { frozen: true });
    assert.equal((await readSnap(dir, "2026-08-11")).frozen, true, "freeze declaration should be written");

    await snapshot(dir, "2026-08-11");                    // the nightly, no --frozen
    assert.equal((await readSnap(dir, "2026-08-11")).frozen, true,
      "a same-date rewrite must carry the freeze declaration forward, not drop it");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a re-snapshot on a DIFFERENT date does not inherit the flag", async () => {
  // Carry-forward is per-file, not sticky: only the declared date is the frozen forecast.
  const dir = await sandbox();
  try {
    await snapshot(dir, "2026-08-11", { frozen: true });
    await snapshot(dir, "2026-08-12");
    assert.equal((await readSnap(dir, "2026-08-12")).frozen, undefined,
      "a later date must not inherit a freeze declaration");
    assert.equal((await readSnap(dir, "2026-08-11")).frozen, true);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("an ordinary snapshot writes no frozen key at all", async () => {
  const dir = await sandbox();
  try {
    await snapshot(dir, "2026-08-11");
    const snap = await readSnap(dir, "2026-08-11");
    assert.equal(snap.frozen, undefined);
    assert.equal(snap.listBenchmark, undefined);
    assert.equal(snap.date, "2026-08-11");
    assert.ok(Object.keys(snap.specs).length > 0, "a snapshot must carry spec state");
    assert.equal(snap.sourceReceipts.schemaVersion, 1);
    assert.ok(snap.sourceReceipts.sources.every(s => s.kind === 'tier-list'));
    const raw = JSON.parse(await readFile(path.join(dir, 'data/specs.json'), 'utf8'));
    for (const sp of raw) assert.deepEqual(snap.specs[`${sp.class}|${sp.spec}`].sourceRatings, sp.ratings ?? {});
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("--frozen writes the immutable artifact alongside the snapshot", async () => {
  const dir = await sandbox();
  try {
    const res = await snapshot(dir, "2026-08-11", { frozen: true });
    assert.ok(res.frozenPath, "an artifact path should be returned");
    const art = JSON.parse(await readFile(res.frozenPath, "utf8"));
    assert.equal(art.kind, "frozen-forecast");
    assert.equal(art.date, "2026-08-11");
    assert.ok(art.dataSha256, "the artifact must hash the data that produced it");
    assert.equal(art.sourceReceipts.schemaVersion, 1);
    assert.ok(art.targetSeason);
    assert.deepEqual(art.creatorPredictions, []);
    for (const [key, cell] of Object.entries(art.cells)) assert.deepEqual(cell.sourceRatings,
      (await readSnap(dir, '2026-08-11')).specs[key].sourceRatings);
    assert.equal(Object.keys(art.cells).length, Object.keys((await readSnap(dir, "2026-08-11")).specs).length,
      "the artifact must cover every spec the snapshot does");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

/* v14 (2026-12-04): the freeze records the published model and every unpublished one side by
   side, in the artifact and the history snapshot, so the report card can grade them all. The
   sandbox has no data/forecasts, so the frozen 12.1 lane is off and both are computed. */
test("--frozen records the published forecast AND every unpublished model", async () => {
  const dir = await sandbox();
  try {
    const res = await snapshot(dir, "2026-08-11", { frozen: true });
    const art = JSON.parse(await readFile(res.frozenPath, "utf8"));
    const snap = await readSnap(dir, "2026-08-11");
    assert.equal(art.projectionVersion, PROJECTION_VERSION);
    assert.equal(art.shadowProjectionVersion, 13);
    assert.equal(art.trialProjectionVersion, 16);
    assert.equal(snap.trialProjectionVersion, 16);
    assert.deepEqual([art.rivalProjectionVersion, snap.rivalProjectionVersion], [15, 15]);
    assert.deepEqual([art.formerProjectionVersion, snap.formerProjectionVersion], [17, 17]);
    assert.deepEqual(Object.keys(UNPUBLISHED_MODELS), ["shadow", "trial", "rival", "former"], "all of them are checked here");
    assert.equal(snap.projectionVersion, PROJECTION_VERSION);
    assert.equal(snap.shadowProjectionVersion, 13);
    for (const [key, cell] of Object.entries(art.cells)) {
      for (const bracket of ["raid", "mplus"]) {
        assert.ok(cell.shadow?.[bracket]?.tier, `${key} ${bracket}: artifact shadow letter`);
        assert.ok(cell.shadow[bracket].parts, `${key} ${bracket}: artifact shadow keeps its components`);
        assert.equal(snap.specs[key].shadowProjection?.[bracket]?.tier, cell.shadow[bracket].tier,
          `${key} ${bracket}: snapshot and artifact agree on the shadow`);
        assert.ok(cell.rival?.[bracket]?.parts, `${key} ${bracket}: artifact rival keeps its components`);
        assert.equal(snap.specs[key].rivalProjection?.[bracket]?.score, cell.rival[bracket].score, `${key} ${bracket}: snapshot and artifact agree on the rival`);
        assert.ok(cell.trial?.[bracket]?.parts, `${key} ${bracket}: artifact trial keeps its components`);
        assert.equal(snap.specs[key].trialProjection?.[bracket]?.score, cell.trial[bracket].score, `${key} ${bracket}: and on the trial`);
        assert.ok(cell.former?.[bracket]?.parts, `${key} ${bracket}: artifact former model keeps its components`);
        assert.equal(snap.specs[key].formerProjection?.[bracket]?.score, cell.former[bracket].score, `${key} ${bracket}: and on the former model`);
        assert.equal(snap.specs[key].projection?.[bracket]?.chance, cell[bracket].parts.chance ?? undefined, `${key} ${bracket}: and on the chance of S or A`);
      }
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

/* 12.1 had no shadow. The 12.2 freeze includes the v13 shadow. A snapshot
   must preserve the declaration's versions and predictions in either case. */
test("a post-flip snapshot records the frozen model and only its saved shadow", async (t) => {
  if (PHASES.ptr != null) return t.skip("a cycle is open, so the frozen record is not rendered");
  const dir = await sandbox();
  try {
    await cp(path.join(ROOT, "data", "forecasts"), path.join(dir, "data", "forecasts"), { recursive: true });
    const { frozenForecast } = await loadData(dir);
    const date = new Date(Date.parse(frozenForecast.date) + 86400000).toISOString().slice(0, 10);
    await snapshot(dir, date);
    const snap = await readSnap(dir, date);
    assert.equal(snap.projectionVersion, frozenForecast.projectionVersion);
    assert.equal(snap.shadowProjectionVersion, frozenForecast.shadowProjectionVersion);
    for (const [key, state] of Object.entries(snap.specs)) {
      const frozen = frozenForecast.cells[key];
      assert.equal(!!state.shadowProjection, !!frozen?.shadow, key);
      for (const b of ["raid", "mplus"]) {
        assert.equal(state.projection?.[b]?.score, frozen?.[b]?.score, key);
        assert.equal(state.shadowProjection?.[b]?.score, frozen?.shadow?.[b]?.score, key);
      }
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("re-freezing the same date is idempotent when nothing changed", async () => {
  const dir = await sandbox();
  try {
    const a = await snapshot(dir, "2026-08-11", { frozen: true });
    const first = await readFile(a.frozenPath, "utf8");
    await snapshot(dir, "2026-08-11", { frozen: true });   // must not throw
    assert.equal(await readFile(a.frozenPath, "utf8"), first, "an unchanged re-freeze preserves identical bytes");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("an equivalent re-freeze preserves original provenance after unrelated Git and data changes", async () => {
  const dir = await sandbox();
  try {
    const git = args => execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: "pipe" });
    const commit = message => git(["-c", "user.name=Snapshot test", "-c", "user.email=snapshot@example.invalid",
      "-c", "commit.gpgsign=false", "commit", "--allow-empty", "--no-verify", "-m", message]);
    git(["init", "--quiet"]);
    commit("original declaration");
    const result = await snapshot(dir, "2026-08-11", { frozen: true });
    const first = await readFile(result.frozenPath, "utf8");
    const original = JSON.parse(first);
    assert.equal(original.gitSha, git(["rev-parse", "HEAD"]).trim());

    // Neither a new commit nor an operational receipt changes the declared forecast.
    commit("unrelated follow-up");
    assert.notEqual(git(["rev-parse", "HEAD"]).trim(), original.gitSha);
    await writeFile(path.join(dir, "data", "retry-receipt.json"), '{"attempt":2}\n');
    await snapshot(dir, "2026-08-11", { frozen: true });
    assert.equal(await readFile(result.frozenPath, "utf8"), first,
      "same forecast must keep original Git/data/source-date provenance byte for byte");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a damaged existing frozen artifact refuses the retry without touching either file", async () => {
  const dir = await sandbox();
  try {
    const result = await snapshot(dir, "2026-08-11", { frozen: true });
    const historyBefore = await readFile(result.outPath, "utf8");
    const damaged = '{"kind":"frozen-forecast",';
    await writeFile(result.frozenPath, damaged);
    await assert.rejects(() => snapshot(dir, "2026-08-11", { frozen: true }), SyntaxError);
    assert.equal(await readFile(result.outPath, "utf8"), historyBefore);
    assert.equal(await readFile(result.frozenPath, "utf8"), damaged,
      "an unreadable declaration needs deliberate recovery, never automatic replacement");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("re-freezing a date whose artifact would DIFFER is refused", async () => {
  /* The artifact is what a post-launch audit re-derives the grade from. Silently
     redefining it under the same date is the one corruption nothing downstream could
     notice, so it is the single case that hard-errors. */
  const dir = await sandbox();
  try {
    await snapshot(dir, "2026-08-11", { frozen: true });

    // Perturb the underlying data so the artifact's hash and cells would change.
    await moveForecast(dir);

    const historyBefore = await readFile(path.join(dir, "data", "history", "2026-08-11.json"), "utf8");
    const artifactBefore = await readFile(path.join(dir, "data", "forecasts", "frozen-2026-08-11.json"), "utf8");

    await assert.rejects(
      () => snapshot(dir, "2026-08-11", { frozen: true }),
      /describes a DIFFERENT forecast/,
      "a second --frozen over changed data must refuse rather than redefine the record");

    /* A refusal must be a genuine no-op on disk. The guard originally ran AFTER the history
       file was written, so a refused re-freeze still clobbered the snapshot it existed to
       protect — the same destruction this change set was written to repair, reintroduced by
       its own guard. Both files must be untouched. */
    assert.equal(await readFile(path.join(dir, "data", "history", "2026-08-11.json"), "utf8"), historyBefore,
      "a refused freeze must not have rewritten the history snapshot");
    assert.equal(await readFile(path.join(dir, "data", "forecasts", "frozen-2026-08-11.json"), "utf8"), artifactBefore,
      "a refused freeze must not have rewritten the artifact");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a freeze is refused once the phase is live, before anything is written (audit B5)", async () => {
  const dir = await sandbox();
  try {
    await assert.rejects(() => snapshot(dir, "2026-08-11", { frozen: true, phase: "12.2-live" }), /"12\.2-live", not a PTR phase/);
    await assert.rejects(() => snapshot(dir, "2026-08-11", { frozen: true, refreeze: true, phase: "12.2-live" }), /not a PTR phase/);
    // The page prints the date with "before release", so a day after the release needs an older commit and its date.
    const after = new Date(Date.parse(NEXT_PATCH.release) + 864e5).toISOString().slice(0, 10), phases = { ...PHASES, liveLabel: "1.0", livePatch: null, ptr: null };
    await assert.rejects(() => snapshot(dir, after, { frozen: true, phase: `${NEXT_PATCH.patch}-ptr`, phases }),
      /is after the .* release date .*with the date of its newest data\/history file: node src\/snapshot\.mjs <date> --frozen/);
    await assert.rejects(() => readSnap(dir, "2026-08-11"), { code: "ENOENT" });
    await snapshot(dir, "2026-08-11", { phase: "12.2-live" });
    assert.equal((await readSnap(dir, "2026-08-11")).phase, "12.2-live", "an ordinary snapshot is untouched by the rule");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a freeze is refused once the launch label says the patch is live, before anything is written", async () => {
  const dir = await sandbox(), at = label => ({ frozen: true, phase: "77.1-ptr", phases: { ...PHASES, ptr: { marker: "77.1 PTR", label } } });
  try {
    await assert.rejects(() => snapshot(dir, "2026-08-12", at("77.1")), /77\.1 is already live/);
    await assert.rejects(() => snapshot(dir, "2026-08-12", { ...at("77.1"), refreeze: true }), /already live/);
    await assert.rejects(() => readSnap(dir, "2026-08-12"), { code: "ENOENT" });
    await snapshot(dir, "2026-08-11", at("77.1 PTR"));
    assert.equal((await readSnap(dir, "2026-08-11")).frozen, true, "the day before, it is still allowed");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a second freeze in one cycle needs --refreeze, and never rewrites the first (audit B5)", async () => {
  const dir = await sandbox(), at = date => path.join(dir, "data", "forecasts", `frozen-${date}.json`);
  try {
    // An earlier cycle's record (the real 12.1 one) does not count as this cycle's. It is copied alone:
    // in launch week the newest real record is the page's own forecast, which nothing here could move.
    await cp(path.join(ROOT, "data", "forecasts", "frozen-2026-08-11.json"), at("2026-08-11"));
    const old = await readFile(at("2026-08-11"), "utf8"), phase = "77.1-ptr";
    await snapshot(dir, "2026-12-10", { frozen: true, phase });
    const first = await readFile(at("2026-12-10"), "utf8");
    await snapshot(dir, "2026-12-10", { frozen: true, phase });
    assert.equal(await readFile(at("2026-12-10"), "utf8"), first, "the same freeze can still be retried");

    await assert.rejects(() => snapshot(dir, "2026-12-12", { frozen: true, phase }), /already frozen on 2026-12-10.*--refreeze/);
    await assert.rejects(() => readSnap(dir, "2026-12-12"), { code: "ENOENT" }, "a refusal writes nothing");
    await assert.rejects(() => snapshot(dir, "2026-12-09", { frozen: true, refreeze: true, phase }), /before the existing freeze of 2026-12-10/);
    await assert.rejects(() => snapshot(dir, "2026-12-12", { refreeze: true, phase }), /only means something together with --frozen/);

    await snapshot(dir, "2026-12-12", { frozen: true, refreeze: true, phase });
    assert.equal(JSON.parse(await readFile(at("2026-12-12"), "utf8")).phase, phase);
    assert.equal(await readFile(at("2026-12-10"), "utf8"), first, "the replaced freeze stays as it was");
    assert.equal(await readFile(at("2026-08-11"), "utf8"), old);
    // The flag never loosens the same-date rule: a saved record is not redefined.
    await moveForecast(dir);
    await assert.rejects(() => snapshot(dir, "2026-12-12", { frozen: true, refreeze: true, phase }), /DIFFERENT forecast/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("an ordinary re-snapshot SKIPS (exit clean) when a freeze declaration's state has moved", async () => {
  /* The counterpart to the carry-forward. All three write options are wrong on a frozen
     date: overwrite destroys the declaration, re-stamp mis-declares, and a hard error was
     tried first and killed the very next publish (the 2026-08-11 auto-kicked nightly died
     red at its snapshot step — the freeze date and launch day are the same UTC day by
     construction, so the collision is guaranteed, not exotic). The correct behaviour is a
     clean SKIP: nothing written, no error, the declaration untouched, and the moved state
     left for the next UTC date's snapshot. pickBaseline compares against the newest
     DIFFERING snapshot, so the frozen file still serves as that night's baseline. */
  const dir = await sandbox();
  try {
    await snapshot(dir, "2026-08-11", { frozen: true });
    const before = await readFile(path.join(dir, "data", "history", "2026-08-11.json"), "utf8");

    await moveForecast(dir);

    const res = await snapshot(dir, "2026-08-11");     // must NOT throw — publish runs this
    assert.equal(res.skippedFrozenDate, true, "the collision must be reported as a skip");
    assert.equal(res.outPath, null, "a skipped snapshot must write nothing");
    assert.equal(await readFile(path.join(dir, "data", "history", "2026-08-11.json"), "utf8"), before,
      "the declared snapshot must survive the skipped write untouched");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('equivalent retries preserve complete old history and artifact bytes without backfilling receipts', async () => {
  const dir = await sandbox();
  try {
    const result = await snapshot(dir, '2026-08-11', { frozen: true });
    const art = JSON.parse(await readFile(result.frozenPath, 'utf8'));
    delete art.sourceReceipts; delete art.creatorPredictions; delete art.targetSeason;
    for (const cell of Object.values(art.cells)) delete cell.sourceRatings;
    const snap = await readSnap(dir, '2026-08-11');
    delete snap.sourceReceipts;
    for (const cell of Object.values(snap.specs)) delete cell.sourceRatings;
    const artBefore = JSON.stringify(art), snapBefore = JSON.stringify(snap);
    await writeFile(result.frozenPath, artBefore); await writeFile(result.outPath, snapBefore);
    await snapshot(dir, '2026-08-11');
    await snapshot(dir, '2026-08-11', { frozen: true });
    assert.equal(await readFile(result.frozenPath, 'utf8'), artBefore);
    assert.equal(await readFile(result.outPath, 'utf8'), snapBefore);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('new freezes reject changed raw page receipts even when letters are unchanged', async () => {
  const dir = await sandbox();
  try {
    const result = await snapshot(dir, '2026-08-11', { frozen: true });
    const artBefore = await readFile(result.frozenPath, 'utf8'), snapBefore = await readFile(result.outPath, 'utf8');
    const file = path.join(dir, 'data/sources.json'), sources = JSON.parse(await readFile(file, 'utf8'));
    /* Toggle rather than assign a literal: the sandbox copies the REAL data/, so a hardcoded
       date silently becomes a no-op on the day a refresh stamps that same snapshot, and the
       freeze then correctly does not reject. That fixture rot cost the 2026-09-09 nightly its
       publish — the receipt was genuinely unchanged, so only this mutation was wrong. */
    const page = sources.find(s => s.kind === 'tier-list').pages[0];
    page.snapshot = page.snapshot === '2026-09-09' ? '2026-09-10' : '2026-09-09';
    await writeFile(file, JSON.stringify(sources));
    await assert.rejects(() => snapshot(dir, '2026-08-11', { frozen: true }), /DIFFERENT forecast/);
    assert.equal(await readFile(result.frozenPath, 'utf8'), artBefore);
    assert.equal(await readFile(result.outPath, 'utf8'), snapBefore);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('first completed checkpoint remains byte-identical through same-day refreshes', async () => {
  const dir = await sandbox();
  try {
    // Only the 12.1 record: a later cycle's freeze would be the newest one, with no checkpoint here.
    await cp(path.join(ROOT, 'data/forecasts/frozen-2026-08-11.json'), path.join(dir, 'data/forecasts/frozen-2026-08-11.json'));
    for (const date of ['2026-08-11', '2026-08-18', '2026-09-01']) await cp(
      path.join(ROOT, `data/history/${date}.json`), path.join(dir, `data/history/${date}.json`));
    const first = await snapshot(dir, '2026-09-15');
    /* The real +28 checkpoint was taken in the 12.1 grading window and carries that window's
       phase. A snapshot written today carries today's SNAPSHOT_PHASE, which the 12.2 open
       commit moved to "12.2-ptr": a phase of a THIRD cycle, which launchPair rightly treats
       as past the 12.1 window, so the fixture would stop being a 12.1 checkpoint at all.
       Restamp it with the phase the copied 09-01 checkpoint carries ("12.1-live"). */
    const livePhase = JSON.parse(await readFile(path.join(dir, 'data/history/2026-09-01.json'), 'utf8')).phase;
    const stamped = JSON.parse(await readFile(first.outPath, 'utf8'));
    if (stamped.phase !== livePhase) await writeFile(first.outPath, JSON.stringify({ ...stamped, phase: livePhase }, null, 2) + '\n');
    const before = await readFile(first.outPath, 'utf8');
    const file = path.join(dir, 'data/specs.json'), specs = JSON.parse(await readFile(file, 'utf8'));
    specs[0].ratings.mplus.wowhead = specs[0].ratings.mplus.wowhead === 'C' ? 'A' : 'C';
    await writeFile(file, JSON.stringify(specs));
    const retry = await snapshot(dir, '2026-09-15');
    assert.equal(retry.preservedCheckpoint, true);
    assert.equal(await readFile(first.outPath, 'utf8'), before);
    await assert.rejects(() => snapshot(dir, '2026-09-15', { frozen: true }), /settled forecast checkpoint/);
    const following = await snapshot(dir, '2026-09-16');
    assert.notEqual((await readSnap(dir, '2026-09-16')).specs['Death Knight|Blood'].sourceRatings.mplus.wowhead,
      JSON.parse(before).specs['Death Knight|Blood'].sourceRatings.mplus.wowhead);
    assert.ok(following.outPath);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("the no-evidence chance is saved in both files, and a freeze without it is still the same forecast (2026-12-25)", async () => {
  const dir = await sandbox();
  try {
    const { frozenPath, outPath } = await snapshot(dir, "2026-08-11", { frozen: true });
    const art = JSON.parse(await readFile(frozenPath, "utf8")), snap = await readSnap(dir, "2026-08-11");
    let removed = 0;
    for (const [key, spec] of Object.entries(snap.specs)) for (const bracket of ["raid", "mplus"]) {
      const cell = spec.projection?.[bracket];
      if (cell?.chance == null) continue;
      assert.equal(typeof cell.typical, "number", key);
      assert.equal(cell.typical, art.cells[key][bracket].parts.typical, key);
      delete cell.typical; removed++;
    }
    assert.ok(removed > 0, "the forecast prints chances");
    // As if the code from before the field had made the declaration.
    const before = JSON.stringify(snap);
    await writeFile(outPath, before);
    assert.equal((await snapshot(dir, "2026-08-11")).preservedFrozenDate, true, "the nightly sees no move");
    await snapshot(dir, "2026-08-11", { frozen: true });
    assert.equal(await readFile(outPath, "utf8"), before, "and nothing is added to a file already saved");
  } finally { await rm(dir, { recursive: true, force: true }); }
});
