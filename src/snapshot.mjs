/* Write a comparable-state snapshot to data/history/<date>.json.
   Run AFTER a refresh + build — the next build shows movement (tier ▲▼, rank deltas)
   against the latest snapshot on disk. Usage: node src/snapshot.mjs [YYYY-MM-DD]
   Owner only, once per cycle: --frozen declares the forecast the report card grades, and
   --frozen --refreeze replaces an earlier declaration in the same cycle. */

import { writeFile, mkdir, readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadData } from "./validate.mjs";
import { buildPayload, phasePatch, ptrTierRead, snapshotStateOf, PROJECTION_VERSION, UNPUBLISHED_MODELS, RANK_VERSION, CONSENSUS_VERSION, SNAPSHOT_PHASE } from "./render.mjs";
import { consensusTier, displayedLivePatch, NEXT_PATCH, PHASES } from "./normalize.mjs";
import { captureSourceReceipts } from "./source-predictions.mjs";
import { captureCreatorPredictions, validateCreatorPredictions } from "./creator-predictions.mjs";
import { forecastWindow, launchPair, loadSnapshots, SETTLE_DAYS } from "./report-card.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function predictionSeason(phases = PHASES) {
  if (!phases.ptr) return phases.liveSeason;
  const label = String(phases.ptr.label ?? phases.ptr.marker ?? '').replace(/\s+PTR$/i, '');
  const matches = Object.entries(phases.seasonLabels ?? {}).filter(([, value]) => value.replace(/\s+PTR$/i, '') === label);
  if (matches.length !== 1) throw new Error('snapshot --frozen: PTR target season must resolve uniquely in PHASES.seasonLabels');
  return matches[0][0];
}

// Save the unadjusted list mean once, before launch. A publisher with several
// lists gets one vote via ptrTierRead, exactly as in the forecast's list term.
export function freezeListBenchmark(specs, { sources, scales }, targetSeason, date) {
  const cells = {};
  for (const spec of specs) {
    const pair = {};
    for (const bracket of ["raid", "mplus"]) {
      const eligible = sources.filter(source => {
        const pages = (source.pages ?? []).filter(p => !p.ancillary && p.bracket === bracket);
        return pages.some(p => p.role === "All" || p.role === spec.role)
          && pages.every(p => p.seasonVerified === targetSeason && p.snapshot <= date
            && (p.published == null || p.published <= p.snapshot));
      });
      const read = ptrTierRead(spec, bracket, eligible, scales);
      pair[bracket] = read && {
        tier: consensusTier(read.score, scales), score: read.score, publishers: read.publishers
      };
    }
    cells[`${spec.class}|${spec.spec}`] = pair;
  }
  return { version: 1, targetSeason, cells };
}

/* When a freeze may be declared (2026-12-21, audit B5). These rules guard mistakes that
   nothing later could show: a forecast frozen after the season switch has already read the
   answer, and a second freeze silently becomes the graded one, because the report card and
   the page both take the newest. A retry on the same date is not judged here: snapshot()
   compares it with the saved record and keeps the original (docs/source-predictions.md). */
// A freeze that comes too late. Without the date the record gets today's, and the page would call that day "before release".
const LATE_FREEZE = "on the last commit before the launch label, with the date of its newest data/history file: " +
  "node src/snapshot.mjs <date> --frozen (docs/s3-flip-runbook.md)";
async function assertFreezeAllowed(root, date, phase, refreeze, phases) {
  if (!/-ptr$/.test(phase)) {
    throw new Error(`snapshot --frozen: SNAPSHOT_PHASE is "${phase}", not a PTR phase, so this data is no longer from before the launch. ` +
      `Freeze before the launch label is set. If it is already set, freeze ${LATE_FREEZE}`);
  }
  // The launch label is the first sign that the patch is out; the phase moves a week or more later.
  // From the label on the page also shows the saved letters, so a freeze would only copy that record.
  if (displayedLivePatch(phases) === phasePatch(phase)) {
    throw new Error(`snapshot --frozen: ${phasePatch(phase)} is already live, so this would not be a forecast from before its launch. ` +
      `Freeze ${LATE_FREEZE}`);
  }
  if (NEXT_PATCH.patch === phasePatch(phase) && date > NEXT_PATCH.release) {
    throw new Error(`snapshot --frozen: ${date} is after the ${NEXT_PATCH.patch} release date (${NEXT_PATCH.release}), and the page would say "saved before release". ` +
      `Freeze ${LATE_FREEZE}. If the release slipped, move NEXT_PATCH.release first`);
  }
  const dir = path.join(root, "data", "forecasts");
  const files = await readdir(dir).catch(error => { if (error.code === "ENOENT") return []; throw error; });
  for (const file of files.filter(f => /^frozen-\d{4}-\d{2}-\d{2}\.json$/.test(f) && f !== `frozen-${date}.json`).sort()) {
    const other = JSON.parse(await readFile(path.join(dir, file), "utf8"));
    if (other.phase !== phase) continue;
    if (!refreeze) throw new Error(`snapshot --frozen: this cycle ("${phase}") was already frozen on ${other.date} (data/forecasts/${file}). ` +
      `A second freeze would become the graded forecast. To replace it on purpose, add --refreeze; the earlier file stays as a record`);
    if (other.date > date) throw new Error(`snapshot --frozen --refreeze: ${date} is before the existing freeze of ${other.date}, which would stay the graded one. Use a later date`);
  }
}

// `phase` and `phases` are parameters for the tests alone: every real caller takes the committed ones.
export async function snapshot(root = ROOT, date = new Date().toISOString().slice(0, 10), { frozen = false, refreeze = false, phase = SNAPSHOT_PHASE, phases = PHASES } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`snapshot date must be YYYY-MM-DD, got "${date}"`);
  if (refreeze && !frozen) throw new Error("snapshot: --refreeze only means something together with --frozen");
  if (frozen) await assertFreezeAllowed(root, date, phase, refreeze, phases);
  const data = await loadData(root);
  const payload = buildPayload(data);
  const creatorErrors = validateCreatorPredictions(data.creatorPredictions, { specs: data.specs, community: data.community });
  if (creatorErrors.length) throw new Error(creatorErrors.join("; "));
  const sourceReceipts = captureSourceReceipts(data);
  const sourceRatings = Object.fromEntries(data.specs.map(s => [`${s.class}|${s.spec}`, structuredClone(s.ratings ?? {})]));

  /* CARRY AN EXISTING FREEZE DECLARATION FORWARD (2026-08-11).
     Snapshots are named by UTC date and rewritten in place, so every run on the same UTC
     day overwrites the last. That is fine for the state — it is a fresh read either way —
     but `frozen` is not state, it is a one-shot DECLARATION of which forecast the report
     card grades, and it was being silently dropped by the next writer.
     It actually happened: `--frozen` ran 2026-08-10 19:52 PT = 2026-08-11T02:52Z and wrote
     2026-08-11.json; that day's nightly (10:37Z) then overwrote the same path and the flag
     was gone from all 36 history files, with `launchPair` quietly falling back to inferring
     the freeze point from recency. The flag is cheap to preserve and impossible to
     reconstruct later, so preserve it.
     Deliberately NOT a blanket hard error on same-date rewrite: routine re-snapshots are
     legitimate (a local run after a nightly, a rebuild), and erroring on those would turn a
     publishable night red at the snapshot step for no data reason.

     But the flag is carried ONLY when the state is unchanged. Re-stamping `frozen: true`
     onto a freshly-read state would be worse than dropping it: the declaration would survive
     while silently pointing at a different forecast, and the report card would then grade
     post-launch data as the pre-launch answer with no "INFERRED" warning to give it away.

     When the state HAS moved, the write is SKIPPED — not refused with an error. All three
     write options are wrong on a frozen date (overwrite destroys the declaration, re-stamp
     mis-declares, and a hard error was tried first and killed the very next publish: the
     2026-08-11 auto-kicked nightly died red at its snapshot step, because the freeze date
     and launch day are the same UTC day by construction). Skipping loses nothing that
     matters: pickBaseline compares against the newest DIFFERING snapshot, so the frozen
     snapshot is tonight's baseline either way, and the moved state lands in the next UTC
     date's file. The declaration is irreplaceable; the daily state is not. */
  const outPathEarly = path.join(root, "data", "history", `${date}.json`);
  const prior = await readFile(outPathEarly, "utf8").then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const nextState = snapshotStateOf(payload.specs);
  const priorState = prior && Object.fromEntries(Object.entries(prior.specs ?? {})
    .map(([key, { sourceRatings: _receipts, ...state }]) => [key, state]));
  // A field that older files lack is not a move: a freeze saved before `typical` stays the same forecast.
  const comparable = state => JSON.stringify(state, (field, value) => field === "typical" ? undefined : value);
  const stateMoved = prior != null && comparable(priorState) !== comparable(nextState);
  const carriedFrozen = prior?.frozen === true;
  // A completed accuracy checkpoint is a receipt, not the current day's live state.
  // Preserve its FIRST saved outcome even if another refresh runs on the same UTC day.
  if (prior && !carriedFrozen && data.frozenForecast) {
    const artifact = data.frozenForecast;
    const cycle = forecastWindow(await loadSnapshots(root), artifact.date, artifact.phase);
    const selected = SETTLE_DAYS.map(settleDays => launchPair(cycle, artifact.phase, { settleDays }))
      .find(pair => pair.frozenExplicit && pair.forecast?.date === artifact.date && pair.actual?.date === date);
    if (selected) {
      if (frozen) throw new Error(`snapshot --frozen: ${date}.json is a settled forecast checkpoint and cannot be redeclared`);
      console.warn(`! ${date}.json is the completed +${selected.settleDays} forecast checkpoint — preserving its original outcome receipt`);
      return { outPath: outPathEarly, frozenPath: null, preservedCheckpoint: true, specs: Object.keys(prior.specs).length };
    }
  }
  if (carriedFrozen && stateMoved && frozen) {
    throw new Error(`snapshot --frozen: ${date}.json already exists and describes a DIFFERENT forecast — refusing to redefine its declaration`);
  }
  if (carriedFrozen && stateMoved && !frozen) {
    console.warn(
      `! skipped: data/history/${date}.json is the declared pre-launch forecast the report card grades, ` +
      `and this run's state differs from it. The declaration is preserved untouched; ` +
      `tonight's state will land in the next UTC date's snapshot.`);
    return { outPath: null, frozenPath: null, skippedFrozenDate: true, specs: Object.keys(nextState).length };
  }
  if (carriedFrozen && !frozen) {
    console.warn(`! ${date}.json already carries frozen: true and the state is unchanged — preserving the complete original receipt`);
    return { outPath: outPathEarly, frozenPath: null, preservedFrozenDate: true, specs: Object.keys(nextState).length };
  }
  // snapshotStateOf is shared with the movement reader (render.mjs pickBaseline/movementFor)
  // so the stored key format can never drift from the lookup. projectionVersion pins which
  // formula produced the stored projections — the report card must never grade a v1
  // forecast against v2 semantics.
  // consensusVersion pins WHICH tier-list sources composed the stored consensus, so a
  // later registry change cannot be narrated as spec movement.
  /* `frozen` DECLARES this snapshot as the pre-launch forecast the report card grades
     (2026-08-03, external audit). It is separate from the phase flip on purpose: the flip
     says "12.1 is live", which is not the same event as "stop forecasting, this is our
     final answer", and one boolean cannot honestly encode both. Without it launchPair has
     to infer the freeze point from recency, so a late pre-launch refresh silently moves
     the forecast being graded. Set with `node src/snapshot.mjs --frozen`, once, on the
     last snapshot before 12.1 goes live. */
  /* While the frozen render lane is active, the projections in this snapshot ARE the
     artifact's cells — so the version stamp must be the artifact's, not the code
     constant. Otherwise a PROJECTION_VERSION bump during the grading window would stamp
     v14 onto stored v13 cells, and the report card's version accounting would lie about
     which formula produced them. */
  const projVersion = payload.meta?.frozenForecast?.projectionVersion ?? PROJECTION_VERSION;
  /* The unpublished models (render.mjs, UNPUBLISHED_MODELS) follow the same rule: while
     the frozen lane renders, their cells are the artifact's (or absent), so the stamp
     is the artifact's. Stamped only when some spec carries such a cell, so a snapshot without
     one never claims a version for cells it does not hold. */
  const others = Object.entries(UNPUBLISHED_MODELS)
    .map(([name, version]) => [name, payload.meta?.frozenForecast ? data.frozenForecast?.[`${name}ProjectionVersion`] ?? null : version])
    .filter(([name, version]) => version != null && payload.specs.some(sp => sp[`${name}Projection`]));
  const otherVersions = Object.fromEntries(others.map(([name, version]) => [`${name}ProjectionVersion`, version]));
  const snap = { date, phase, projectionVersion: projVersion, ...otherVersions,
    rankVersion: RANK_VERSION, consensusVersion: CONSENSUS_VERSION,
    ...(frozen || carriedFrozen ? { frozen: true } : {}),
    sourceReceipts,
    specs: Object.fromEntries(Object.entries(nextState).map(([key, state]) => [key, { ...state, sourceRatings: sourceRatings[key] }])) };
  const dir = path.join(root, "data", "history");
  const outPath = path.join(dir, `${date}.json`);

  /* The IMMUTABLE FORECAST ARTIFACT (2026-08-03, external audit). The history snapshot
     above is deliberately slim — movement and timelines read it daily. This file is the
     opposite: written once, at freeze, with everything a post-launch audit needs to
     re-derive or dispute the grade — every cell's component values and eligibility flags
     (projection.parts), the exact code identity (git SHA + versions), a hash of the data
     that produced it, and each source's own snapshot date. Nothing downstream reads it on
     a schedule; its only consumer is the report card and whoever argues with it. */
  let frozenPath = null, frozenBody = null;
  if (frozen) {
    const targetSeason = predictionSeason();
    if (PHASES.ptr) snap.listBenchmark = freezeListBenchmark(data.specs, sourceReceipts, targetSeason, date);
    const sha = (() => { try { return execSync("git rev-parse HEAD", { cwd: root }).toString().trim(); } catch { return null; } })();
    const dataDir = path.join(root, "data");
    const hash = createHash("sha256");
    for (const f of (await readdir(dataDir)).filter(f => f.endsWith(".json")).sort()) {
      hash.update(f); hash.update(await readFile(path.join(dataDir, f)));
    }
    const sources = JSON.parse(await readFile(path.join(dataDir, "sources.json"), "utf8"));
    const cells = {};
    for (const sp of payload.specs) {
      cells[`${sp.class}|${sp.spec}`] = {
        role: sp.role,
        sourceRatings: sourceRatings[`${sp.class}|${sp.spec}`],
        raid: sp.projection?.raid ?? null,
        mplus: sp.projection?.mplus ?? null,
        /* The unpublished models' cells, with their full parts, frozen beside the
           published ones so the report card can grade them all out of sample (v14 note in
           render.mjs; audit 2026-10-04 F34). Never rendered. */
        ...Object.fromEntries(others.map(([name]) => [name, sp[`${name}Projection`]]).filter(([, cell]) => cell)
          .map(([name, cell]) => [name, { raid: cell.raid ?? null, mplus: cell.mplus ?? null }])),
        /* The consensus this forecast was built on, cell by cell, INCLUDING which
           contributors were frozen (2026-08-09). `sourceDates` below records each source's
           NEWEST page snapshot, which for an outlet that has moved to the next season is
           the date it published the season we are NOT running — so on its own it states a
           provenance the letters do not have. Without this block a post-launch auditor
           cannot tell which sources composed the prior, nor that Wowhead contributed its
           final Season-1 letters rather than the Season-2 ones sitting in the same file. */
        consensus: Object.fromEntries(["raid", "mplus"].map(b => {
          const c = sp.consensus?.[b];
          return [b, c ? {
            tier: c.tier, score: c.score, spread: c.spread,
            sourceCount: c.perSource.length, frozenCount: c.frozenCount ?? 0,
            perSource: c.perSource.map(p => ({ source: p.source, tier: p.tier, score: p.score,
              lane: p.lane ?? "live", ...(p.frozenAsOf ? { frozenAsOf: p.frozenAsOf } : {}) }))
          } : null];
        })),
        outlook: sp.outlook ? { direction: sp.outlook.direction, source: sp.outlook.source ?? null,
          buffs: sp.outlook.buffs, nerfs: sp.outlook.nerfs } : null
      };
    }
    const artifact = {
      kind: "frozen-forecast", date, phase,
      projectionVersion: PROJECTION_VERSION, ...otherVersions,
      rankVersion: RANK_VERSION,
      consensusVersion: CONSENSUS_VERSION,
      gitSha: sha, dataSha256: hash.digest("hex"),
      targetSeason,
      ...(snap.listBenchmark ? { listBenchmark: snap.listBenchmark } : {}),
      sourceReceipts,
      /* Registry-level composition at freeze time: who was live, who was frozen, and what
         season each page actually described. The per-cell block above answers "what fed
         this letter"; this answers "what state was the registry in when we froze". */
      consensus: {
        liveSeason: payload.meta?.phases?.liveSeason ?? null,
        consensusVersion: CONSENSUS_VERSION,
        seasonFinal: payload.meta?.seasonFinal ?? null,
        sources: (sources ?? []).filter(x => x.kind === "tier-list").map(x => ({
          id: x.id, era: x.era ?? "live",
          brackets: Object.fromEntries([...new Set((x.pages ?? []).map(p => p.bracket))].filter(Boolean).map(b => {
            const pages = (x.pages ?? []).filter(p => p.bracket === b);
            return [b, {
              seasonVerified: [...new Set(pages.map(p => p.seasonVerified ?? null))],
              snapshot: pages.map(p => p.snapshot).filter(Boolean).sort().at(-1) ?? null,
              published: pages.map(p => p.published).filter(Boolean).sort()
            }];
          }))
        }))
      },
      sourceDates: Object.fromEntries((sources ?? [])
        .filter(x => x.pages?.length)
        .map(x => [x.id, x.pages.map(pg => pg.snapshot).sort().at(-1) ?? null])),
      cells
    };
    artifact.creatorPredictions = captureCreatorPredictions(data.creatorPredictions, { date, season: artifact.targetSeason });
    const fDir = path.join(root, "data", "forecasts");
    frozenPath = path.join(fDir, `frozen-${date}.json`);
    frozenBody = JSON.stringify(artifact, null, 2) + "\n";
    /* The artifact is the record a post-launch audit re-derives the grade from, so a second
       `--frozen` over the same date must never silently redefine it.

       Compare on SUBSTANCE, not bytes. `gitSha` moves on any commit and `dataSha256` covers
       every data/*.json — including run-manifest.json, which every run rewrites — so a byte
       comparison would fire on benign re-runs and train the operator to ignore it. What makes
       two freezes the same forecast is the cells and the code identity that produced them.

       This check runs BEFORE the history file is written, further down, so a refusal is a
       genuine no-op on disk. Throwing after that write would clobber the very declaration the
       guard exists to protect — the exact failure this change set was written to repair. */
    const substanceOf = (a, withReceipts) => JSON.stringify({
      kind: a.kind, date: a.date, phase: a.phase,
      projectionVersion: a.projectionVersion,
      ...Object.fromEntries(Object.keys(UNPUBLISHED_MODELS).map(name => [`${name}ProjectionVersion`, a[`${name}ProjectionVersion`]])),
      rankVersion: a.rankVersion,
      consensusVersion: a.consensusVersion,
      ...(withReceipts ? { targetSeason: a.targetSeason, sourceReceipts: a.sourceReceipts,
        creatorPredictions: a.creatorPredictions, listBenchmark: a.listBenchmark } : {}),
      cells: Object.fromEntries(Object.entries(a.cells ?? {}).map(([key, cell]) => {
        const { sourceRatings, ...oldCell } = cell;
        return [key, withReceipts ? cell : oldCell];
      })) });
    const existingBody = await readFile(frozenPath, "utf8").catch(error => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (existingBody != null) {
      const existing = JSON.parse(existingBody); // A damaged record is not permission to replace it.
      if (existing == null || substanceOf(existing, Boolean(existing.sourceReceipts)) !== substanceOf(artifact, Boolean(existing.sourceReceipts))) {
        throw new Error(
          `snapshot --frozen: data/forecasts/frozen-${date}.json already exists and describes a DIFFERENT forecast. ` +
          `That file is the immutable record the report card grades — refusing to redefine it. ` +
          `Freeze under a different date, or delete it deliberately if the freeze is genuinely being redone.`);
      }
      // Equivalent retries keep the ORIGINAL receipt (Git/data hashes and source dates),
      // including its exact bytes. Equality of the forecast does not refresh its provenance.
      frozenBody = null;
    }
  }
  /* Both writes happen only after every guard above has passed, so a refused freeze leaves
     the disk exactly as it was. */
  await mkdir(dir, { recursive: true });
  // Equivalent freeze retries preserve the original history receipt as well as the
  // artifact, including legacy freezes that predate raw publisher capture.
  if (!carriedFrozen) await writeFile(outPath, JSON.stringify(snap, null, 2) + "\n");
  if (frozenBody != null) {
    await mkdir(path.dirname(frozenPath), { recursive: true });
    await writeFile(frozenPath, frozenBody);
  }
  return { outPath, frozenPath, specs: Object.keys(snap.specs).length };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const frozen = process.argv.includes("--frozen"), refreeze = process.argv.includes("--refreeze");
    const dateArg = process.argv.slice(2).find(a => !a.startsWith("--"));
    const result = await snapshot(ROOT, dateArg || undefined, { frozen, refreeze });
    if (result.skippedFrozenDate) {
      console.log("· no snapshot written (frozen-date collision — see the notice above); exit 0, the run is not at fault");
    } else {
      console.log(`✓ ${result.preservedCheckpoint || result.preservedFrozenDate ? "preserved existing snapshot" : "snapshot"} → ${result.outPath} (${result.specs} specs)` +
        (frozen ? " — FROZEN: this is the forecast the report card will grade" : ""));
      if (result.frozenPath) console.log(`✓ immutable forecast artifact → ${result.frozenPath}`);
    }
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
