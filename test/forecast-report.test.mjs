import { test } from "node:test";
import assert from "node:assert/strict";
import { settledForecast } from "./fixtures/settled-forecast.mjs";
import { gradeSnapshot, carryForward } from "../src/report-card.mjs";
import { eraTokensFor } from "../src/build.mjs";
import { PHASES, consensusFor, frozenLettersFor } from "../src/normalize.mjs";
import { applyFrozenForecast, frozenForecastActive, historySeries, publicationPayload, snapshotStateOf } from "../src/render.mjs";
import { predictionSeason } from "../src/snapshot.mjs";
import { createForecastReport, renderForecastReport, FORECAST_REPORT_PIXEL } from "../src/render-forecast-report.mjs";
import { VISIT_COUNTER } from "../src/analytics.mjs";
import { siteNoticeInlineHTML } from "../src/site-notice.mjs";

const fixture = await settledForecast();

test("12.2 declaration, patch launch and Season 3 switch keep each forecast in its own cycle", () => {
  // Synthetic dates and votes. An outlet has already changed to S3 before the game does.
  const ptr = { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" };
  const open = { ...PHASES, liveSeason: "s2", liveLabel: "12.1", patchName: "Eclipse", ptr };
  const launch = { ...open, ptr: { ...ptr, label: "12.2" } };
  const live = { ...launch, ptr: null, liveSeason: "s3", liveLabel: "12.2", livePatch: null, liveSince: "2027-01-09" };
  const key = "Druid|Balance";
  const brackets = ["raid", "mplus"];
  const site = { id: "site", scale: "site", kind: "tier-list", pages: brackets.map(bracket => ({ bracket, seasonVerified: "s3" })) };
  const scales = { ...fixture.scales, scales: { site: { values: { B: 50, S: 95 } } } };
  const last = { frozenAt: "2026-12-31", letters: { [key]: "B" } };
  const finals = { s2: { site: { raid: last, mplus: last } } };
  const consensus = ({ liveSeason }) => Object.fromEntries(brackets.map(b => [b,
    consensusFor({ site: "S" }, [site], scales, b, liveSeason, frozenLettersFor(finals, key, b, liveSeason))]));
  const cell = { tier: "A", score: 67, confidence: "low", basis: "pre-launch" };
  const prediction = { raid: cell, mplus: { ...cell, tier: "S", score: 93 } };
  const shadow = { raid: { ...cell, tier: "B", score: 50 }, mplus: cell };
  const before = { class: "Druid", spec: "Balance", role: "DPS", consensus: consensus(open),
    projection: prediction, shadowProjection: shadow };
  const freeze = { date: "2027-01-01", phase: "12.2-ptr", projectionVersion: 15, shadowProjectionVersion: 13,
    rankVersion: 3, consensusVersion: 7 };
  const artifact = { ...freeze, kind: "frozen-forecast", targetSeason: predictionSeason(open),
    cells: { [key]: { role: before.role, consensus: before.consensus, ...prediction, shadow } } };
  const declaration = { ...freeze, frozen: true, specs: snapshotStateOf([before]) };
  assert.equal(artifact.targetSeason, "s3");
  assert.match(eraTokensFor(open).__ERA_TRACKED_STAMP__, /^<b>PTR:<\/b> 12\.2 /);
  assert.match(eraTokensFor(launch).__ERA_TRACKED_STAMP__, /^<b>Live:<\/b> 12\.2 /);
  for (const phases of [open, launch]) {
    assert.equal(eraTokensFor(phases).__ERA_BASELINE__, "12.1 / Season 2");
    assert.equal(consensus(phases).raid.perSource[0].lane, "frozen");
    assert.equal(frozenForecastActive(fixture.frozenForecast, { snapshotPhase: freeze.phase, ptr: phases.ptr }), false);
    // From the launch label on the page shows what was declared (owner decision 2026-12-25).
    assert.equal(frozenForecastActive(artifact, { snapshotPhase: freeze.phase, ptr: phases.ptr }), phases === launch);
  }

  assert.equal(eraTokensFor(live).__ERA_BASELINE__, "12.2 / Season 3");
  const flipped = { snapshotPhase: "12.2-live", ptr: live.ptr };
  assert.equal(frozenForecastActive(fixture.frozenForecast, flipped), false);
  assert.equal(frozenForecastActive(artifact, flipped), true);
  const [after] = applyFrozenForecast([{ ...before, consensus: consensus(live), projection: null, shadowProjection: null }], artifact);
  assert.equal(after.consensus.raid.tier, "S");
  assert.equal(after.projection.raid.tier, "A", "the frozen prediction cannot learn from the new rankings");
  assert.deepEqual(after.shadowProjection, shadow);
  assert.ok(!("shadowProjection" in publicationPayload({ specs: [after] }).specs[0]));
  const result = date => ({ date, phase: flipped.snapshotPhase, projectionVersion: 15,
    consensusVersion: 8, specs: snapshotStateOf([after]) });
  const cuts = [declaration, result(live.liveSince)];
  const series = historySeries([after], scales, cuts, 15, live);
  assert.deepEqual(series.restarts, [1]);
  assert.deepEqual(series.specs[key].raid, [50, 95]);
  assert.deepEqual(series.specs[key].projRaid, [67, 67]);

  const old = fixture.historySnapshots.filter(s => s.date < freeze.date);
  const report = () => createForecastReport({ frozenForecast: artifact, historySnapshots: [...old, ...cuts], scales });
  assert.equal(report().summary, null, "the previous grade cannot become this cycle's result");
  cuts.push(result("2027-01-23"), result("2027-02-06"));
  assert.equal(report().summary.forecastPatch, "12.2");
  assert.deepEqual(report().checkpoints.map(c => c.scorecard.right), [1, 1]);
  assert.deepEqual(createForecastReport({ ...fixture, historySnapshots: [...old, ...cuts] }).summary,
    createForecastReport({ ...fixture, historySnapshots: old }).summary, "Season 2 retains its grade");
});

test("the report grades all artifact cells at the fixed settled checkpoint, with the original prior baseline", () => {
  const report = createForecastReport(fixture);
  const first = report.checkpoints[0];
  assert.equal(first.settleDays, 14);
  assert.equal(first.grade.forecastDate, fixture.frozenForecast.date);
  assert.equal(first.grade.coverage.graded, Object.keys(fixture.frozenForecast.cells).length * 2);
  assert.equal(report.summary.href, "forecast-report.html");
  assert.equal(report.summary.comparable, true);
  // The tracker's entry chip names the graded forecast by this (owner decision 2026-12-04),
  // read off the artifact's own phase, so it never follows the live phase or an open cycle.
  assert.equal(report.summary.forecastPatch, fixture.frozenForecast.phase.split("-")[0]);
  assert.match(report.summary.forecastPatch, /^\d+(\.\d+)+$/);
  const originalSnapshot = fixture.historySnapshots.find(s => s.date === fixture.frozenForecast.date);
  const options = { mode: "grade", specs: fixture.specs };
  assert.deepEqual(first.grade, gradeSnapshot(originalSnapshot, first.actual, fixture.scales, options),
    "artifact-derived grade must reproduce the explicit history declaration");
  assert.deepEqual(first.baseline, gradeSnapshot(carryForward(originalSnapshot), first.actual, fixture.scales, options),
    "carry-forward must reproduce the prior recorded at freeze");
  const html = renderForecastReport(report);
  const { forecastPatch, settleDays, scorecard } = report.summary;
  const heading = `WoW Midnight ${forecastPatch} tier forecast report`;
  assert.ok(html.includes(`<title>${heading} | Spec Tracker</title>`));
  assert.ok(html.includes(`<h1>${heading}</h1>`));
  const description = html.match(/<meta name="description" content="([^"]+)">/)[1];
  assert.ok(description.includes(`${settleDays}-day check for WoW Midnight ${forecastPatch}`));
  assert.ok(description.includes(`${scorecard.right} of ${scorecard.total} raid and Mythic+ predictions`));
  assert.ok(description.includes("by main letter"));
  assert.ok(html.includes(`Our forecast: <b>${first.scorecard.right} of ${first.scorecard.total} right</b>`), "headline uses the reader's main-letter counts");
  const allCells = /<caption>All forecast cells at \+14 days<\/caption>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/.exec(html)?.[1];
  assert.equal([...allCells.matchAll(/<tr>/g)].length, 80, "all declared cells appear in the full report");
  assert.ok(html.includes(`Actual = the settled ranking from the tracked sites on ${first.actual.date}`));
  assert.match(html, /DISCLOSURE:/);
  assert.doesNotMatch(html, /NOT COMPARABLE:/);
});

test("+14 and +28 keep separate first eligible outcomes; current state cannot replace either", () => {
  const base = structuredClone(fixture);
  const original = createForecastReport(base);
  const first = original.checkpoints[0];
  // Use synthetic FUTURE history only in memory, so this test survives the real +28 landing.
  base.historySnapshots = base.historySnapshots.filter(s => s.date <= first.actual.date);
  const day28 = structuredClone(first.actual);
  day28.date = original.checkpoints[1].settleBy;
  for (const cell of Object.values(day28.specs)) { cell.consensus.raid = "C"; cell.scores.raid = 0; }
  const later = structuredClone(day28);
  later.date = "2099-01-01";
  for (const cell of Object.values(later.specs)) { cell.consensus.raid = "S"; cell.scores.raid = 100; }
  base.historySnapshots.unshift(later, day28);
  const report = createForecastReport(base);
  assert.equal(report.checkpoints[0].grade.actualDate, first.actual.date);
  assert.deepEqual(report.checkpoints[0].grade.overall, first.grade.overall);
  assert.equal(report.checkpoints[1].grade.actualDate, day28.date);
  assert.equal(report.summary.settleDays, 28);
  assert.equal(report.summary.actualDate, day28.date);
  assert.notDeepEqual(report.checkpoints[0].grade.overall, report.checkpoints[1].grade.overall);
  assert.equal(report.checkpoints[1].sourcePredictions.rawOutcomeAvailable, false,
    "+28 must not reuse September 1 publisher receipts");
  assert.ok(report.checkpoints[1].sourcePredictions.cohorts.filter(c => c.kind === "site")
    .every(c => c.holdout.status === "unavailable"));
  const html = renderForecastReport(report);
  assert.match(html, /id="checkpoint-14"/);
  assert.match(html, /id="checkpoint-28"/);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size, "completed checkpoints have distinct navigation targets");
  for (const days of [14, 28]) {
    for (const section of ["ours", "creators", "sites"]) {
      assert.ok(html.includes(`href="#checkpoint-${days}-${section}"`));
      assert.ok(html.includes(`<summary id="checkpoint-${days}-${section}">`), "shortcuts land on a keyboard-operable disclosure");
    }
  }
  assert.ok(!html.includes(later.date), "later current state must not become a settled endpoint");
});

test("the compact report summary preserves main-letter counts separately from detailed-band accuracy", () => {
  const report = createForecastReport(fixture);
  const latest = report.checkpoints.filter(c => c.grade).at(-1);
  for (const name of ["scorecard", "baselineScorecard"]) {
    const card = latest[name];
    const independentlyMatched = card.rows.filter(r => r.predicted != null && r.actual != null
      && /^[A-Z]/.exec(r.predicted)?.[0] === /^[A-Z]/.exec(r.actual)?.[0]).length;
    assert.deepEqual(report.summary[name], {
      right: independentlyMatched, total: card.total, unscored: card.unscored, method: "main-letter"
    });
  }
  assert.notEqual(report.summary.scorecard.right, latest.grade.overall.exact,
    "the retained forecast has main-letter matches that are not exact plus/minus matches");
  assert.deepEqual(report.summary.overall, latest.grade.overall, "existing detailed-band metrics remain available");
});

test("the simplest guess stands beside our count, with every average miss folded", () => {
  const data = structuredClone(fixture);
  // Planted live letters on the day of the freeze: 50 A-letters, 30 C, whatever the real ones were.
  const declared = data.historySnapshots.find(s => s.date === data.frozenForecast.date);
  Object.entries(data.frozenForecast.cells).forEach(([key, cell], i) => ["raid", "mplus"].forEach((bracket, j) => {
    const letter = 2 * i + j < 30 ? "C" : i % 2 ? "A+" : "A";
    cell.consensus[bracket].tier = declared.specs[key].consensus[bracket] = letter;
  }));
  const report = createForecastReport(data), html = renderForecastReport(report);
  for (const c of report.checkpoints.filter(c => c.grade)) {
    const settled = Object.values(c.actual.specs).flatMap(s => Object.values(s.consensus));
    const right = settled.filter(t => /^A/.test(t)).length;
    assert.deepEqual([c.oneLetter.letter, c.oneLetter.scorecard.right, c.oneLetter.scorecard.total], ["A", right, settled.length]);
    const section = html.slice(html.indexOf(`id="checkpoint-${c.settleDays}"`)).split("</section>")[0];
    assert.ok(section.includes(`Giving every spec the same letter, A: <b>${right} of ${settled.length} right</b>. By main letter, A was the most common live grade on ${c.grade.forecastDate}.`));
    const folded = section.match(/<details class="miss-distance">[\s\S]*?<\/details>/)[0];
    for (const grade of [c.grade, c.baseline, c.oneLetter.grade]) assert.ok(folded.includes(`<b>${grade.overall.meanAbsBands.toFixed(2)}</b>`));
    assert.ok(!section.replace(folded, "").includes("letter steps"), "the technical figure stays folded");
  }
  const latest = report.checkpoints.filter(c => c.grade).at(-1);
  assert.deepEqual(report.summary.oneLetterScorecard, { letter: "A", right: latest.oneLetter.scorecard.right,
    total: latest.oneLetter.scorecard.total, unscored: latest.oneLetter.scorecard.unscored, method: "main-letter" });
});

test("printed chances are graded on the report once a forecast saved them, folded, against no evidence", () => {
  assert.doesNotMatch(renderForecastReport(createForecastReport(fixture)), /class="chances"/, "the 12.1 forecast printed none");
  const plant = typical => {
    const data = structuredClone(fixture), declared = data.historySnapshots.find(s => s.date === data.frozenForecast.date);
    for (const [key, cell] of Object.entries(data.frozenForecast.cells)) for (const bracket of ["raid", "mplus"]) {
      Object.assign(cell[bracket].parts, { chance: 0.7, ...typical });
      Object.assign(declared.specs[key].projection[bracket], { chance: 0.7, ...typical });
    }
    return data;
  };
  const report = createForecastReport(plant({ typical: 0.5 })), html = renderForecastReport(report);
  const settled = report.checkpoints.filter(c => c.grade);
  assert.equal(html.match(/<details class="chances">/g).length, settled.length);
  for (const c of settled) {
    assert.deepEqual([c.chances.n, c.chances.typical], [80, 0.25]);
    assert.ok(html.includes(`ours ${c.chances.error.toFixed(3)}, no evidence 0.250.`));
    assert.ok(html.includes(`<caption>Chances at +${c.settleDays} days</caption>`));
  }
  const without = renderForecastReport(createForecastReport(plant({})));
  assert.match(without, /saved without the chance a spec has with no evidence/, "an older file is graded and says what is missing");
  assert.match(without, /It happened/);
  const changed = plant({ typical: 0.5 });
  Object.values(changed.frozenForecast.cells)[0].raid.parts.chance = 0.9;
  assert.throws(() => createForecastReport(changed), /forecast differs/, "both files must have printed the same chance");
});

test("pending checkpoints disclose their required date and never manufacture accuracy", () => {
  const base = structuredClone(fixture);
  const completed = createForecastReport(base);
  const launch = completed.checkpoints[0].launchDate;
  base.historySnapshots = base.historySnapshots.filter(s => s.date <= launch);
  const pending = createForecastReport(base);
  assert.equal(pending.summary, null);
  assert.ok(pending.checkpoints.every(c => !c.grade));
  const html = renderForecastReport(pending);
  assert.match(html, /<meta name="description" content="Review the pre-launch raid and Mythic\+ predictions for WoW Midnight /);
  assert.doesNotMatch(html.split("</head>")[0], /\d+ of \d+|matched the consensus/);
  assert.match(html, /Pending/);
  assert.ok(html.includes(completed.checkpoints[0].settleBy));
  assert.ok(html.includes(completed.checkpoints[1].settleBy));
  assert.doesNotMatch(html, /% exact letters/);
  assert.doesNotMatch(html, /class="checkpoint-shortcuts"/, "pending checks have no nonexistent breakdown links");
  base.historySnapshots = base.historySnapshots.filter(s => s.date < launch);
  const early = renderForecastReport(createForecastReport(base));
  for (const days of [14, 28]) assert.ok(early.includes(`<b>Pending.</b> This check comes ${days} days after the new season starts.`), "between the patch and the season the launch has happened");
  assert.equal(createForecastReport({}), null);
  assert.equal(renderForecastReport(null), null);
});

test("report refuses a missing, changed, or differently selected freeze", () => {
  const date = fixture.frozenForecast.date;
  const withChange = change => { const f = structuredClone(fixture); change(f); return f; };
  assert.throws(() => createForecastReport(withChange(f => {
    f.historySnapshots = f.historySnapshots.filter(s => s.date !== date);
  })), /no matching explicit frozen history declaration/);
  assert.throws(() => createForecastReport(withChange(f => {
    f.historySnapshots.find(s => s.date === date).frozen = false;
  })), /no matching explicit frozen history declaration/);
  assert.throws(() => createForecastReport(withChange(f => {
    Object.values(f.frozenForecast.cells)[0].raid.score++;
  })), /forecast differs/);
  assert.throws(() => createForecastReport(withChange(f => {
    Object.values(f.frozenForecast.cells)[0].consensus.raid.score++;
  })), /prior differs/);
  assert.throws(() => createForecastReport(withChange(f => {
    Object.values(f.frozenForecast.cells)[0].consensus.raid.perSource[0].source = "different-source";
  })), /prior sources differ/);
  assert.throws(() => createForecastReport(withChange(f => {
    const later = f.historySnapshots.find(s => s.date > date && s.phase === f.frozenForecast.phase);
    assert.ok(later, "fixture should contain a later pre-launch snapshot");
    later.frozen = true;
  })), /selected history freeze differs/);
});

test("incomparable or empty grades never produce a publishable accuracy summary", () => {
  const data = structuredClone(fixture);
  data.sourcePredictions = null; // This synthetic answer key has no matching publisher receipts.
  const realReport = createForecastReport(data);
  data.historySnapshots = data.historySnapshots.filter(s => s.date <= realReport.checkpoints[0].actual.date);
  const settled = data.historySnapshots.find(s => s.date === realReport.checkpoints[0].actual.date);
  for (const cell of Object.values(settled.specs)) delete cell.consensusSources;
  const incomparable = createForecastReport(data);
  assert.equal(incomparable.summary, null);
  const incomparableHTML = renderForecastReport(incomparable);
  assert.match(incomparableHTML, /NOT COMPARABLE:/);
  assert.match(incomparableHTML, /Ungradeable checkpoint/);
  assert.match(incomparableHTML, /Coverage: 80\/80 paired cells/);
  assert.match(incomparableHTML, /Consensus source composition/);
  assert.match(incomparableHTML, /Original data SHA-256/);
  assert.doesNotMatch(incomparableHTML, /% exact|% within one band|Mean absolute error|signed bias|Spearman|NDCG|predicted S\/A\+|<td>[+-]?\d+ bands<\/td>/,
    "incomparable outcomes must not publish accuracy, ranking, recall, or grade differences");
  assert.ok(!/<span class="answer answer-(?:right|too-high|too-low)">/.test(incomparableHTML),
    "the simplified breakdown must also withhold unchecked right/wrong labels");
  assert.equal([...incomparableHTML.matchAll(/<td[^>]*>Not comparable<\/td>/g)].length, 80,
    "retain every raw forecast/outcome pair while withholding its grade");
  settled.consensusVersion = data.frozenForecast.consensusVersion; // restore comparability for the empty-outcome case
  for (const cell of Object.values(settled.specs)) cell.consensus = { raid: null, mplus: null };
  const empty = createForecastReport(data);
  assert.equal(empty.summary, null);
  const html = renderForecastReport(empty);
  assert.match(html, /No forecast cells could be graded/);
  assert.match(html, /No settled outcome/);
  assert.doesNotMatch(html, /% exact letters/);
});

test("rendering is deterministic, escapes provenance, and stays entirely offline without scripts", () => {
  const report = createForecastReport(fixture);
  const before = JSON.stringify(report);
  assert.equal(renderForecastReport(report), renderForecastReport(report));
  assert.equal(JSON.stringify(report), before, "renderer must not mutate its grading input");
  const attack = '</script><img src="https://evil.example/x" onerror="alert(1)">';
  const hostile = structuredClone(report);
  hostile.artifact.gitSha = attack;
  hostile.artifact.phase = attack;
  hostile.artifact.sourceDates[attack] = attack;
  const html = renderForecastReport(hostile);
  assert.ok(html.includes(`<title>WoW Midnight (${report.artifact.date}) tier forecast report | Spec Tracker</title>`),
    "an unrecognised phase falls back to the saved forecast date");
  assert.ok(html.includes("&lt;/script&gt;&lt;img"));
  // The page's one image is its own visit pixel, written by the build; the hostile fixture
  // must not have added another, so it is removed by exact text before the check.
  assert.equal(html.split(FORECAST_REPORT_PIXEL).length, 2, "exactly one visit pixel");
  assert.equal(html.split(siteNoticeInlineHTML()).length, 2, "the footer's fan-site notice, once");
  assert.doesNotMatch(html.replace(FORECAST_REPORT_PIXEL, ""), /<script\b|<img\b|url\((?!fonts\/[a-z-]+\.woff2\))/i);
  const tags = [...html.matchAll(/<[^>]*>/g)].map(m => m[0]).join("\n");
  assert.doesNotMatch(tags, /\sonerror\s*=/i, "escaped prose must never become an event attribute");
  assert.match(html, /default-src 'none'/);
  const links = [...html.matchAll(/href="([^"]*)"/g)].map(m => m[1]);
  // The two site icons (audit 2026-12-07, F64) and the typefaces are the page's only same-site
  // fetches; the CSP admits them, plus the visit counter's pixel, and nothing else.
  assert.ok(html.includes(`default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' ${VISIT_COUNTER.endpoint}; base-uri 'none'; form-action 'none'`));
  assert.ok(links.every(link => link === "./" || link === "favicon-192.png" || link === "apple-touch-icon.png" || /^fonts\/[a-z-]+\.woff2$/.test(link) || /^#checkpoint-\d+(?:-(?:ours|creators|sites))?$/.test(link) || /^https?:\/\//.test(link)));
  assert.match(html, /\.tablewrap\{[^}]*overflow-x:auto/);
});

test("a later checkpoint uses its own attached publisher receipts when present", () => {
  const base = structuredClone(fixture);
  const original = createForecastReport(base);
  const first = original.checkpoints[0];
  base.historySnapshots = base.historySnapshots.filter(s => s.date <= first.actual.date);
  const day28 = structuredClone(first.actual);
  day28.date = original.checkpoints[1].settleBy;
  const receipt = base.sourcePredictions.outcomes.find(o => o.date === first.actual.date);
  day28.sourceReceipts = structuredClone(receipt.sourceReceipts);
  for (const [key, spec] of Object.entries(day28.specs)) spec.sourceRatings = structuredClone(receipt.sourceRatings[key]);
  base.historySnapshots.push(day28);
  const report = createForecastReport(base);
  assert.equal(report.checkpoints[0].sourcePredictions.actualDate, first.actual.date);
  assert.equal(report.checkpoints[1].sourcePredictions.actualDate, day28.date);
  assert.equal(report.checkpoints[1].sourcePredictions.rawOutcomeAvailable, true);
  assert.ok(report.checkpoints[1].sourcePredictions.cohorts.filter(c => c.kind === "site")
    .every(c => c.holdout.status === "ready"));
});

test("both checkpoint summaries lead with plain counts and precede detail tables", () => {
  const html = renderForecastReport(createForecastReport(fixture));
  const summaries = html.slice(html.indexOf('<div class="checkpoint-summaries">'), html.indexOf('<section class="checkpoint-details">'));
  assert.match(summaries, /id="checkpoint-14"/);
  assert.match(summaries, /id="checkpoint-28"/);
  assert.match(summaries, /class="result"[\s\S]*?of \d+ right[\s\S]*?class="coverage"/);
  assert.doesNotMatch(summaries, /exact letters|within one band|Spearman|NDCG/);
  assert.doesNotMatch(summaries, /<table|consensusVersion|Original Git SHA/);
  assert.match(html, /class="cellcards"|class="tablewrap cellcards"/);
  assert.match(html, /data-label="Forecast"/);
  assert.match(html, /data-label="Settled"/);
  assert.match(html, /data-label="Predicted"/);
  assert.match(html, /data-label="Actual"/);
  assert.match(html, /Grading method 2/);
  assert.match(html, /overlap may be fractional/);
});

test("an incomparable carry-forward cannot publish baseline metrics beside a valid forecast", () => {
  const report = createForecastReport(fixture);
  for (const c of report.checkpoints.filter(c => c.grade)) {
    c.baseline.consensusVersion.comparable = false;
    c.baseline.overall.exactPct = 97.123;
    c.baseline.overall.withinOnePct = 98.456;
    for (const metric of Object.values(c.baseline.ranking)) metric.spearman = 0.123456;
    c.sourcePredictions = null;
  }
  const html = renderForecastReport(report);
  assert.match(html, /% exact letters/);
  assert.match(html, /Carry-forward comparison unavailable/);
  assert.doesNotMatch(html, /97\.123|98\.456|0\.123456/);
});

test("saved checkpoint scales keep historical grades stable after current scale changes", () => {
  const original = createForecastReport(fixture);
  const changed = structuredClone(fixture);
  changed.scales.consensus.bands.reverse();
  for (const scale of Object.values(changed.scales.scales)) {
    for (const tier of Object.keys(scale.values)) scale.values[tier] = 100 - scale.values[tier];
  }
  const report = createForecastReport(changed);
  assert.deepEqual(report.checkpoints[0].grade, original.checkpoints[0].grade);
  assert.deepEqual(report.checkpoints[0].baseline, original.checkpoints[0].baseline);
  assert.deepEqual(report.checkpoints[0].sourcePredictions, original.checkpoints[0].sourcePredictions);
});

test('a whole-group top-k cutoff does not hide informative NDCG ordering', () => {
  const report = createForecastReport(fixture);
  const metric = report.checkpoints[0].grade.ranking['raid/DPS'];
  metric.topK.informative = false;
  metric.ndcg = 0.432;
  const html = renderForecastReport(report);
  assert.match(html, /data-label="Forecast NDCG@k">0\.432<\/td>/);
  assert.match(html, /data-label="Forecast top-k overlap">— \(whole group\)<\/td>/);
});

test("source and creator reports retain separate cutoffs, scope, provenance and safe links", () => {
  const report = createForecastReport(fixture);
  const first = report.checkpoints.find(c => c.sourcePredictions?.status === "ready");
  assert.ok(first, "fixture supplies durable historical source receipts");
  const html = renderForecastReport(report);
  assert.match(html, /Older-season site benchmarks/);
  assert.match(html, /Later pre-launch site lists/);
  assert.match(html, /Creator results/);
  assert.match(html, /Unknown/);
  assert.match(html, /historical record is identified by its commit and file hash/);
  assert.match(html, /Order only/);
  assert.match(html, /whole group/);
  assert.match(html, /Superseded at cutoff/);
  assert.match(html, /Publisher-excluded comparison/);
  const hostile = structuredClone(report);
  const cohort = hostile.checkpoints[0].sourcePredictions.cohorts[0];
  cohort.pages[0].url = 'javascript:alert(1)';
  cohort.label = '<img src=x onerror=alert(1)>';
  cohort.rawRows[0].url = 'data:text/html,<script>alert(1)</script>';
  const rendered = renderForecastReport(hostile);
  assert.doesNotMatch(rendered.replace(FORECAST_REPORT_PIXEL, ""), /href="(?:javascript:|data:)|<img\b|<script\b/);
  assert.match(rendered, /&lt;img/);
});

test("numbered prediction results display tied outcomes plainly and explain unscored rows", () => {
  const report = createForecastReport(fixture);
  const cohort = report.checkpoints[0].sourcePredictions.cohorts.find(c => c.kind === "creator");
  cohort.scorecard = { mode: "rank", right: 0, total: 0, unscored: 1,
    scopeLabel: "Ranks among three Warlock specs.", rows: [{ spec: "Warlock Affliction", bracket: "mplus",
      predicted: 1, actual: "Tied 1–2", actualTied: true, status: "not-scored", reason: "The actual outcome is tied." }] };
  const html = renderForecastReport(report);
  assert.ok(html.includes('data-label="Predicted"><b>#1</b>'));
  assert.ok(html.includes('data-label="Actual"><b>Tied 1–2</b>'));
  assert.ok(!html.includes("#Tied"));
  assert.ok(html.includes('answer-not-scored">Not scored</span><small class="row-note">The actual outcome is tied.'));
  assert.ok(html.includes("Ranks among three Warlock specs. #1 is best."));
});
