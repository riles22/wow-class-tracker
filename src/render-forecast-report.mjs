/* A static, reproducible grade of the declared forecast. The artifact supplies both
   the forecast and its carry-forward prior; settled history supplies only the outcome. */
import { isDeepStrictEqual } from "node:util";
import { gradeSnapshot, forecastWindow, launchPair, SETTLE_DAYS, carryForward, oneLetterForAll, chanceGrade, compareListBenchmark, reportWarnings } from "./report-card.mjs";
import { createSourcePredictionReport, ledgerFromArtifact } from "./source-predictions.mjs";
import { createPredictionScorecard } from "./prediction-scorecard.mjs";
import { phasePatch } from "./render.mjs";
import { VISIT_PIXEL_IMG_SRC, visitPixelHTML } from "./analytics.mjs";
import { siteNoticeInlineHTML } from "./site-notice.mjs";
import { staticFontsHTML } from "./fonts.mjs";

/* The report page's visit pixel (it has no script; src/analytics.mjs). Exported so the
   page's "no image a fixture could have smuggled in" test can name the one it expects. */
export const FORECAST_REPORT_PIXEL = visitPixelHTML("/forecast-report.html", "Forecast report card");

const BRACKETS = ["raid", "mplus"];
const esc = value => String(value ?? "—").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const bracketName = bracket => bracket === "mplus" ? "Mythic+" : "Raid";
const projectionOf = cell => cell == null ? null :
  { tier: cell.tier, score: cell.score, confidence: cell.confidence ?? null, chance: cell.chance ?? cell.parts?.chance ?? null };

function artifactSnapshot(artifact) {
  return {
    date: artifact.date, phase: artifact.phase, frozen: true,
    listBenchmark: artifact.listBenchmark,
    projectionVersion: artifact.projectionVersion, rankVersion: artifact.rankVersion,
    consensusVersion: artifact.consensusVersion,
    specs: Object.fromEntries(Object.entries(artifact.cells).map(([key, cell]) => [key, {
      projection: Object.fromEntries(BRACKETS.map(b => [b, cell[b] && { ...projectionOf(cell[b]), typical: cell[b].parts?.typical ?? null }])),
      consensus: Object.fromEntries(BRACKETS.map(b => [b, cell.consensus?.[b]?.tier ?? null])),
      scores: Object.fromEntries(BRACKETS.map(b => [b, cell.consensus?.[b]?.score ?? null])),
      consensusSources: Object.fromEntries(BRACKETS.filter(b => Array.isArray(cell.consensus?.[b]?.perSource))
        .map(b => [b, cell.consensus[b].perSource.map(p => p.source)]))
    }]))
  };
}

function verifyDeclaration(artifact, declared, forecast) {
  const refuse = detail => { throw new Error(`forecast report: ${detail} — refusing to grade a different freeze`); };
  if (!declared || !declared.frozen || declared.phase !== artifact.phase) {
    refuse(`artifact ${artifact.date} has no matching explicit frozen history declaration`);
  }
  for (const field of ["projectionVersion", "rankVersion", "consensusVersion"]) {
    if (declared[field] !== artifact[field]) refuse(`${field} differs between artifact and declared history`);
  }
  if (!isDeepStrictEqual(artifact.listBenchmark, declared.listBenchmark)) {
    refuse("next-season list benchmark differs between artifact and declared history");
  }
  if (JSON.stringify(Object.keys(declared.specs).sort()) !== JSON.stringify(Object.keys(forecast.specs).sort())) {
    refuse("artifact and declared history cover different specs");
  }
  for (const [key, cell] of Object.entries(forecast.specs)) {
    for (const bracket of BRACKETS) {
      const saved = declared.specs[key];
      if (JSON.stringify(projectionOf(saved.projection?.[bracket])) !== JSON.stringify(projectionOf(cell.projection[bracket]))) {
        refuse(`${key} ${bracket} forecast differs between artifact and declared history`);
      }
      if ((saved.consensus?.[bracket] ?? null) !== cell.consensus[bracket]
        || (saved.scores?.[bracket] ?? null) !== cell.scores[bracket]) {
        refuse(`${key} ${bracket} prior differs between artifact and declared history`);
      }
      const sourcesOf = ids => ids == null ? null : [...ids].sort();
      if (JSON.stringify(sourcesOf(saved.consensusSources?.[bracket]))
        !== JSON.stringify(sourcesOf(cell.consensusSources[bracket]))) {
        refuse(`${key} ${bracket} prior sources differ between artifact and declared history`);
      }
    }
  }
}

export function createForecastReport({ frozenForecast: artifact, historySnapshots = [], scales, sourcePredictions = null }) {
  if (!artifact) return null;
  if (artifact.kind !== "frozen-forecast" || !artifact.cells) throw new Error("forecast report: invalid frozen artifact");
  const snapshots = [...historySnapshots].sort((a, b) => a.date.localeCompare(b.date));
  const forecast = artifactSnapshot(artifact);
  verifyDeclaration(artifact, snapshots.find(s => s.date === artifact.date), forecast);
  const cycle = forecastWindow(snapshots, artifact.date, artifact.phase);
  const roles = Object.entries(artifact.cells).map(([key, cell]) => {
    const [className, spec] = key.split("|");
    return { class: className, spec, role: cell.role };
  });
  const checkpoints = SETTLE_DAYS.map(settleDays => {
    const pair = launchPair(cycle, artifact.phase, { settleDays });
    if (pair.forecast && (pair.forecast.date !== artifact.date || pair.frozenExplicit === false)) {
      throw new Error("forecast report: selected history freeze differs from the artifact — refusing to grade a different freeze");
    }
    if (!pair.actual) return { settleDays, launchDate: pair.launchDate ?? null,
      settleBy: pair.settleBy ?? null, reason: pair.reason };
    const options = { mode: "grade", specs: roles };
    const gradingScales = pair.actual.sourceReceipts?.scales
      ?? sourcePredictions?.outcomes?.find(o => o.date === pair.actual.date)?.sourceReceipts?.scales
      ?? artifact.sourceReceipts?.scales ?? scales;
    const grade = gradeSnapshot(forecast, pair.actual, gradingScales, options);
    const oldTiers = carryForward(forecast), oneLetter = oneLetterForAll(forecast);
    const baseline = gradeSnapshot(oldTiers, pair.actual, gradingScales, options);
    const oneLetterGrade = oneLetter && gradeSnapshot(oneLetter, pair.actual, gradingScales, options);
    const roster = Object.entries(artifact.cells).map(([key, cell]) => ({ key, role: cell.role }));
    const scorecard = (guess, graded) => {
      const card = createPredictionScorecard({ actual: pair.actual, roster,
        cohort: { scope: { brackets: BRACKETS, roles: ['DPS', 'Healer', 'Tank'] },
          rows: Object.entries(guess.specs).flatMap(([key, cell]) => BRACKETS.map(bracket => ({ key, bracket,
            tier: cell.projection?.[bracket]?.tier ?? null }))) } });
      if (graded.consensusVersion.comparable) return card;
      return { ...card, mode: 'unavailable', right: 0, wrong: 0, total: 0, unscored: card.rows.length,
        rows: card.rows.map(row => ({ ...row, status: 'not-scored', reason: 'The saved forecast and outcome are not comparable.' })) };
    };
    return { settleDays, launchDate: pair.launchDate, settleBy: pair.settleBy, actual: pair.actual,
      scorecard: scorecard(forecast, grade), baselineScorecard: scorecard(oldTiers, baseline),
      oneLetter: oneLetter && { letter: oneLetter.letter, grade: oneLetterGrade, scorecard: scorecard(oneLetter, oneLetterGrade) },
      chances: chanceGrade(forecast, pair.actual),
      grade, baseline, listComparison: compareListBenchmark(forecast, grade, gradingScales),
      sourcePredictions: createSourcePredictionReport({ ledger: sourcePredictions ?? ledgerFromArtifact(artifact, { launchDate: pair.launchDate }), checkpoint: pair.actual,
        forecast, scales, specs: roles }) };
  });
  const latest = checkpoints.filter(c => c.grade).at(-1);
  const compactScorecard = card => card?.mode === "unavailable" || !card ? null : {
    right: card.right, total: card.total, unscored: card.unscored, method: card.method
  };
  /* `forecastPatch` names the patch the graded forecast was made for, read off the
     artifact's own phase ("12.1-ptr" is 12.1). The tracker's entry chip stays up while
     the next cycle is open (owner decision 2026-12-04), so it labels the grade with this
     rather than "Forecast", which would read as a grade of the cycle's live column. */
  const summary = latest?.grade.consensusVersion.comparable && latest.grade.overall ? {
    href: "forecast-report.html", forecastDate: artifact.date, forecastPatch: phasePatch(artifact.phase) || null,
    actualDate: latest.grade.actualDate,
    settleDays: latest.settleDays, coverage: latest.grade.coverage, overall: latest.grade.overall,
    scorecard: compactScorecard(latest.scorecard), baselineScorecard: compactScorecard(latest.baselineScorecard),
    // The simplest guess, one letter for every spec (oneLetterForAll). In 12.1 it beat our count.
    oneLetterScorecard: latest.oneLetter && { letter: latest.oneLetter.letter, ...compactScorecard(latest.oneLetter.scorecard) },
    /* Site lists made with the same information cutoff and graded on the same cells
       (2026-12-05, visitor audit). The chip showed "41 of 80 right" with nothing beside it,
       which reads as a coin flip; the report shows keeping the old tiers got 27 and
       Wowhead's own pre-launch list got 44. A list covering fewer cells is left out here
       (Icy Veins' PTR list rated 40 of 80) because its count would not compare. */
    sameCutoffSites: (latest.sourcePredictions?.cohorts ?? [])
      .filter(c => c.comparisonGroup === "same-cutoff" && compactScorecard(c.scorecard)
        && c.scorecard.method === latest.scorecard?.method && c.scorecard.total === latest.scorecard?.total)
      .map(c => ({ label: c.label, date: c.date, right: c.scorecard.right, total: c.scorecard.total })),
    comparable: true
  } : null;
  return { artifact, forecast, checkpoints, summary };
}

const tier = value => value == null ? "—" : `<b class="tier">${esc(value)}</b>`;
const table = (caption, heads, rows, { cards = false } = {}) => {
  const labeled = cards ? rows.map(r => { let i = 0; return r.replaceAll("<td>", () => `<td data-label="${esc(heads[i++])}">`); }) : rows;
  return `<div class="tablewrap${cards ? " cellcards" : ""}" tabindex="0" role="region" aria-label="${esc(caption)}"><table><caption>${esc(caption)}</caption><thead><tr>${heads.map(h => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${labeled.join("\n")}</tbody></table></div>`;
};
const row = (cells, classes = "") => `<tr${classes ? ` class="${esc(classes)}"` : ""}>${cells.map(c => `<td>${c}</td>`).join("")}</tr>`;
const fraction = value => value == null ? "—" : esc(Number.isFinite(value) ? Math.round(value * 1000) / 1000 : value);
const topOverlap = metric => !metric?.topK ? "—" : metric.topK.informative === false
  ? "— (whole group)" : `${fraction(metric.topK.overlap)}/${esc(metric.topK.of)}`;

const scorecardCount = card => !card || card.mode === "unavailable" || !card.total
  ? "Not scored" : `${esc(card.right)} of ${esc(card.total)} ${card.mode === "rank" ? "places right" : "right"}`;

// Only the tracker's predictions use these filters. Native controls keep the
// report usable offline with its script-free policy. Never put roster text in CSS.
function forecastFilters(report) {
  const rows = report.checkpoints.flatMap(c => c.scorecard?.rows ?? []).filter(r => r.predicted != null);
  const fields = [
    ["role", "Role", "All roles", r => r.role],
    ["class", "Class", "All classes", r => r.key.split("|")[0]]
  ];
  const rules = [], labels = [], keys = [], groups = [];
  for (const [name, label, all, read] of fields) {
    const values = [...new Set(rows.map(read))].sort();
    const key = i => `filter-${name}-${i < 0 ? "all" : i}`;
    keys.push(r => key(values.indexOf(read(r))));
    groups.push([null, ...values].map((value, index) => ({
      key: key(index - 1), matches: r => !index || read(r) === value
    })));
    for (let i = -1; i < values.length; i++) {
      rules.push(`.filters:has(.${key(i)}:checked) .match:not(.${key(i)}){display:none}`);
    }
    const options = values.map((value, i) => {
      rules.push(`.filters:has(.${key(i)}:checked) + .cellcards tbody tr:not(.${key(i)}){display:none}`);
      return `<option class="${key(i)}">${esc(value)}</option>`;
    });
    labels.push(`<label>${label}<select name="${name}"><option value="" class="${key(-1)}">${all}</option>${options.join("")}</select></label>`);
  }
  // Keep real text in a status region. A form reset can flatten an output's
  // children into a single string. This report must work without scripts.
  const status = card => {
    const predictions = card.rows.filter(r => r.predicted != null);
    const count = n => n ? `${n} of ${predictions.length} shown` : "0 results. Change a filter or reset filters.";
    const [roles, classes] = groups;
    return `<div role="status" aria-live="polite" aria-atomic="true">${roles.flatMap(role => classes.map(cls => {
      const matches = predictions.filter(r => role.matches(r) && cls.matches(r));
      return `<span class="match ${role.key} ${cls.key}"><span>${count(matches.length)}</span><span>${count(matches.filter(isMiss).length)}</span></span>`;
    })).join("")}</div>`;
  };
  return { css: rules.join("\n"), labels: labels.join(""), classes: r => keys.map(key => key(r)).join(" "), status };
}

function predictionBreakdown(checkpoint, filters) {
  const { scorecard: card, grade, settleDays } = checkpoint;
  const caption = `Our predicted and actual results at +${settleDays} days`;
  if (!card?.total || !grade.consensusVersion.comparable) return scorecardTableHTML(card, caption);
  // Grade by main letter as before. Use the saved detailed bands to show
  // how far apart the predicted and settled tiers were on those misses.
  const misses = new Map(card.rows.filter(isMiss).map(r => [r.spec + "|" + r.bracket, r.key.split("|").reverse().join(" ")]));
  const errors = grade.rows.filter(r => misses.has(r.spec + "|" + r.bracket));
  const gap = Math.max(0, ...errors.map(r => Math.abs(r.bandsOff)));
  const largest = errors.filter(r => Math.abs(r.bandsOff) === gap);
  const examples = largest.slice(0, 2).map(r =>
    `${esc(misses.get(r.spec + "|" + r.bracket))} (${bracketName(r.bracket)}) ${esc(r.forecastTier)} → ${esc(r.actualTier)}`);
  return `${gap ? `<p class="miss-summary"><b>Biggest misses</b> · ${largest.length} ${largest.length === 1 ? "prediction was" : "predictions were"} ${gap} tier ${gap === 1 ? "step" : "steps"} off, counting plus and minus grades. ${examples.join(" · ")}${largest.length > examples.length ? ` · and ${largest.length - examples.length} more` : ""}</p>` : ""}
    <div class="predictions">
    <form class="filters" aria-label="Filter our +${esc(settleDays)} day predictions">
      ${filters.labels}<label><input type="checkbox">Misses only</label><button type="reset">Reset filters</button>
      ${filters.status(card)}
    </form>
    ${scorecardTableHTML(card, caption, filters)}
    <p class="shown"><a href="#checkpoint-${esc(settleDays)}-ours">Back to filters</a></p></div>`;
}

const isMiss = r => r.status === "too-high" || r.status === "too-low";

function scorecardTableHTML(card, caption, filters) {
  if (!card?.rows?.length) return `<p>No saved prediction and outcome pairs are available to check.</p>`;
  const statuses = { right: "Right", "too-high": "Too high", "too-low": "Too low", "not-scored": "Not scored" };
  const value = (v, tied) => v == null ? "—" : card.mode === "rank"
    ? `<b>${typeof v === "number" ? "#" : ""}${esc(v)}</b>${tied && typeof v === "number" ? ' <span class="muted">(tied)</span>' : ""}` : tier(v);
  return table(caption, ["Spec", "Content", "Predicted", "Actual", "Result"], card.rows.filter(r => r.predicted != null).map(r => row([
    esc(r.spec ?? r.key?.replace("|", " ")), esc(bracketName(r.bracket)),
    value(r.predicted, false), value(r.actual, r.actualTied),
    `<span class="answer answer-${esc(r.status)}">${esc(statuses[r.status] ?? "Not scored")}</span>${r.status === "not-scored" && r.reason ? `<small class="row-note">${esc(r.reason)}</small>` : ""}`
  ], filters ? filters.classes(r) + (isMiss(r) ? " miss" : "") : "")), { cards: true });
}

function scorecardContextHTML(card) {
  if (!card) return `<p class="notice">Accuracy is unavailable because these predictions have no saved scorecard.</p>`;
  const unscored = card.rows?.filter(r => r.predicted != null && r.status === "not-scored").length ?? 0;
  const missing = card.rows?.filter(r => r.predicted == null).length ?? 0;
  return `<p class="scorecard-context">${card.mode === "rank"
    ? `${esc(card.scopeLabel ?? "Ranks within this panel.")} #1 is best. A place is right when the predicted and actual positions match.`
    : "Too high means the prediction was better than the actual tier; too low means it was worse."}${unscored ? ` ${esc(unscored)} saved ${unscored === 1 ? "prediction could" : "predictions could"} not be scored.` : ""}${missing ? ` ${esc(missing)} specs had no saved prediction and are excluded from the count.` : ""}</p>`;
}

const steps = grade => esc(grade.overall?.meanAbsBands.toFixed(2));

function checkpointSummaryHTML(checkpoint) {
  const heading = `<h2 id="checkpoint-${checkpoint.settleDays}">+${esc(checkpoint.settleDays)} days</h2>`;
  if (!checkpoint.grade) return `<section class="checkpoint-summary">${heading}<p class="pending"><b>Pending.</b> ${checkpoint.settleBy
    ? `This check will use the first saved rankings on or after <b>${esc(checkpoint.settleBy)}</b>.`
    // No rankings of the new season yet. The patch itself may be out for weeks by then.
    : `This check comes ${esc(checkpoint.settleDays)} days after the new season starts.`}</p></section>`;
  const { grade: g, baseline: b, oneLetter } = checkpoint;
  const c = g.coverage;
  const comparable = g.consensusVersion?.comparable === true;
  const baselineComparable = b?.consensusVersion?.comparable === true && b.overall;
  const accuracy = !comparable
    ? `<p class="notice"><b>Ungradeable checkpoint.</b> The frozen prior and settled outcome cannot be compared reliably. Accuracy, ordering, and band differences are withheld; the recorded cells remain available for inspection.</p>`
    : g.overall ? `<p class="result">Our forecast: <b>${scorecardCount(checkpoint.scorecard)}</b></p>
    ${baselineComparable ? `<p class="baseline">Keeping the old tiers: <b>${scorecardCount(checkpoint.baselineScorecard)}</b>.</p>`
      : `<p class="notice"><b>Carry-forward comparison unavailable.</b> The prior's source composition cannot be compared reliably with this outcome; baseline accuracy and any advantage over it are withheld.</p>`}
    ${oneLetter ? `<p class="one-letter">Giving every spec the same letter, ${esc(oneLetter.letter)}: <b>${scorecardCount(oneLetter.scorecard)}</b>. By main letter, ${esc(oneLetter.letter)} was the most common live grade on ${esc(g.forecastDate)}.</p>` : ""}
    <details class="miss-distance"><summary>How far off were they?</summary><p>Average distance from the letter each spec ended up with, in letter steps, counting plus and minus grades. Lower is better.</p>
      <p>Our forecast: <b>${steps(g)}</b>${baselineComparable ? ` · Keeping the old tiers: <b>${steps(b)}</b>` : ""}${oneLetter ? ` · The same letter for every spec: <b>${steps(oneLetter.grade)}</b>` : ""}</p></details>`
    : `<p>No forecast cells could be graded at this checkpoint.</p>`;
  return `<section class="checkpoint-summary">${heading}<p class="endpoint">Predictions saved ${esc(g.forecastDate)} · checked ${esc(g.actualDate)}</p>
    ${accuracy}<p class="coverage">${comparable ? `Checked ${esc(c.graded)} of ${esc(c.obtainable)} predictions across Raid and Mythic+.` : `Coverage: ${esc(c.graded)}/${esc(c.obtainable)} paired cells.`}
    ${c.declined ? `${esc(c.declined)} had no prediction. ` : ""}${c.ungradeable ? `${esc(c.ungradeable)} had no outcome. ` : ""}${c.rosterGap ? `${esc(c.rosterGap)} had a roster gap. ` : ""}
    ${c.sufficient ? "" : `<strong>Partial coverage${comparable ? ": these results cover only the checked predictions" : ""}.</strong>`}</p>
    <nav class="checkpoint-shortcuts" aria-label="+${esc(checkpoint.settleDays)} day prediction breakdowns">
      <a href="#checkpoint-${esc(checkpoint.settleDays)}-ours">Our predictions</a>${checkpoint.sourcePredictions ? `
      <a href="#checkpoint-${esc(checkpoint.settleDays)}-creators">Creators</a>
      <a href="#checkpoint-${esc(checkpoint.settleDays)}-sites">Sites</a>` : ""}
    </nav></section>`;
}

function listComparisonHTML({ listComparison: comparison, settleDays }) {
  if (!comparison) return "";
  const { eligible, covered, paired, forecast, lists, rows } = comparison;
  const coverage = `Next-season lists covered ${covered} of ${eligible} predictions at the forecast cutoff.`;
  if (!paired) return `<p class="notice">${coverage} No common predictions and outcomes could be scored.</p>`;
  return `<details><summary>Next-season lists alone · ${lists.main} of ${paired} right vs. our ${forecast.main} of ${paired}</summary>
    <p>${coverage} Both methods are scored on the same ${paired} pairs with a settled outcome.
    We averaged each publisher’s list scores before giving each publisher one vote.
    Some publishers may also contribute to the settled rankings.</p>
    <p>Exact tiers, including plus and minus grades, matched for ${lists.exact} of ${paired} list predictions and ${forecast.exact} of ${paired} tracker predictions.</p>
    ${table(`Matched predictions at +${settleDays} days`, ["Spec", "Content", "Publishers", "Lists only", "Our forecast", "Actual"],
      rows.map(r => row([esc(r.spec), esc(bracketName(r.bracket)), esc(r.publishers.join(", ")),
        tier(r.lists), tier(r.forecast), tier(r.actual)])), { cards: true })}</details>`;
}

/* What the printed chances were worth (2026-12-25). Absent for a forecast that printed none, so the
   12.1 report does not show it. */
function chancesHTML({ chances: c, settleDays }) {
  if (!c) return "";
  const pct = v => `${Math.round(100 * v)}%`;
  return `<details class="chances"><summary>Our chances of ending up S or A · how often they came true</summary>
    <p>With each prediction we gave a chance that the spec would end up S or A. Here the predictions are split into three groups, from the lowest chances to the highest, with the average for each group.</p>
    ${table(`Chances at +${settleDays} days`, ["Predictions", "We said", "It happened"], c.thirds.map(t => row([esc(t.n), pct(t.said), pct(t.happened)])))}
    <p>${c.typical == null ? "This forecast was saved without the chance a spec has with no evidence, so we cannot say whether our chances did better than that."
      : `We compare them with the chance a spec has with no evidence. Average squared error, where lower is better: ours ${c.error.toFixed(3)}, no evidence ${c.typical.toFixed(3)}.`}</p></details>`;
}

function checkpointDetailsHTML(checkpoint, forecast, filters) {
  if (!checkpoint.grade) return "";
  const { grade: g, baseline: b, actual } = checkpoint;
  const comparable = g.consensusVersion?.comparable === true;
  const baselineComparable = b?.consensusVersion?.comparable === true;
  const warningLines = reportWarnings(g).map(w => `<p class="notice">${esc(w)}</p>`).join("");
  const rankingRows = Object.entries(g.ranking).filter(([key]) => !key.endsWith("/top-tier")).map(([key, metric]) => {
    const base = baselineComparable ? b.ranking[key] : null;
    return row([esc(key), esc(metric.n), fraction(metric.spearman), fraction(base?.spearman),
      fraction(metric.ndcg), fraction(base?.ndcg), topOverlap(metric), topOverlap(base)]);
  });
  const recall = Object.entries(g.ranking).filter(([key]) => key.endsWith("/top-tier")).map(([key, metric]) =>
    `${esc(bracketName(key.split("/")[0]))}: ${esc(metric.hit)}/${esc(metric.of)} settled S/A+ cells predicted S/A+`).join(" · ");
  const ranking = comparable ? `<details><summary>Ordering within each role</summary><p>Higher is better for all ranking measures. A dash means insufficient evidence or an unavailable comparison.
    Top-k selects 5 DPS or 3 tanks/healers; whole-group overlap is uninformative, while NDCG and rank correlation can still distinguish ordering.</p>
    <p>Grading method ${esc(g.gradingVersion ?? 1)}: tied scores share their places at the cutoff, so overlap may be fractional. Ranking quality averages equally placed ties; spec names never break a scoring tie.</p>
    ${table("Forecast versus carry-forward ordering", ["Bracket / role", "Cells", "Forecast Spearman", "Carry-forward Spearman", "Forecast NDCG@k", "Carry-forward NDCG@k", "Forecast top-k overlap", "Carry-forward top-k overlap"], rankingRows, { cards: true })}
    <p>${recall}</p></details>` : "";
  const compositionRows = BRACKETS.map(bracket => row([esc(bracketName(bracket)),
    esc(g.consensusComposition.forecast?.[bracket]?.join(", ")),
    esc(g.consensusComposition.actual?.[bracket]?.join(", "))]));
  const graded = new Map(g.rows.map(r => [`${r.spec}|${r.bracket}`, r]));
  const cells = Object.keys(forecast.specs).sort().flatMap(key => BRACKETS.map(bracket => {
    const f = forecast.specs[key], a = actual.specs?.[key], r = graded.get(`${key.replace("|", " ")}|${bracket}`);
    const status = r ? (comparable ? `${r.bandsOff > 0 ? "+" : ""}${r.bandsOff} bands` : "Not comparable")
      : !a ? "Roster gap" : a.consensus?.[bracket] == null ? "No settled outcome"
        : f.projection[bracket]?.tier == null ? "Forecast declined" : "Ungradeable tier";
    return row([esc(key.replace("|", " ")), esc(bracketName(bracket)), tier(f.projection[bracket]?.tier),
      fraction(f.projection[bracket]?.score), esc(f.projection[bracket]?.confidence), tier(f.consensus[bracket]),
      tier(a?.consensus?.[bracket]), fraction(a?.scores?.[bracket]), esc(status)]);
  }));
  return `<section class="checkpoint-details"><h2>+${esc(checkpoint.settleDays)} days · prediction breakdown</h2>
    <p class="outcome-definition"><b>Actual = the settled ranking from the tracked sites on ${esc(g.actualDate)}.</b> This checks agreement with those sites; it does not measure every spec's in-game performance.</p>
    ${sourcePredictionsHTML(checkpoint.sourcePredictions, checkpoint.settleDays)}
    <h3>Our forecast</h3>
    <details class="cells-detail"><summary id="checkpoint-${esc(checkpoint.settleDays)}-ours">Our predictions · ${comparable ? scorecardCount(checkpoint.scorecard) : "Not scored"}</summary>
    ${scorecardContextHTML(checkpoint.scorecard)}
    ${predictionBreakdown(checkpoint, filters)}</details>${comparable ? chancesHTML(checkpoint) : ""}${listComparisonHTML(checkpoint)}
    <details class="methods"><summary>How this checkpoint was checked · technical detail</summary>
    <p>Launch ${esc(checkpoint.launchDate)}; first eligible date ${esc(checkpoint.settleBy)}.
    Outcome record: <code>data/history/${esc(g.actualDate)}.json</code> (phase ${esc(g.actualPhase)}, consensus v${esc(g.consensusVersion.actual)}).</p>
    <p>Settlement means the first saved consensus at least ${esc(checkpoint.settleDays)} days after launch. It does not certify that every publisher refreshed that day. Publisher-specific outcome dates may be unrecorded in historical snapshots.</p>
    ${table("Consensus source composition", ["Bracket", "Frozen prior contributors", "Settled contributors"], compositionRows)}
    ${warningLines}
    ${comparable && g.overall ? `<p>The original detailed-band method gives ${esc(g.overall.exactPct)}% exact letters and ${esc(g.overall.withinOnePct)}% within one band. These stricter results preserve plus/minus distinctions and are separate from the main-letter counts above. Mean absolute error: ${esc(g.overall.meanAbsBands)} bands; signed bias: ${esc(g.overall.biasBands)} bands. Positive bias means the forecast was too optimistic.</p>` : ""}
    ${ranking}
    <details class="raw-cells-detail"><summary>Original scores and forecast evidence · ${esc(cells.length)} pairs</summary><p>Scores keep their original snapshot precision; letters were assigned before rounding.${comparable ? " A positive band difference means the settled letter is worse than the forecast." : ""}</p>
    ${table(`All forecast cells at +${checkpoint.settleDays} days`, ["Spec", "Bracket", "Forecast", "Forecast score", "Confidence", "Carry-forward", "Settled", "Settled score", comparable ? "Difference / status" : "Status"], cells, { cards: true })}</details>
    ${!baselineComparable ? `<p class="notice">Carry-forward source comparison: not comparable. Its accuracy and ordering are withheld independently of the forecast grade.</p>` : ""}
    </details>
  </section>`;
}

// Source comparisons are supplied by the durable historical receipt module.
function sourcePredictionsHTML(report, settleDays) {
  if (!report) return "";
  const groups = [
    ["creator", "Creator results", "Open a creator's dated prediction to see every pick and its outcome. Each date stays separate, including older predictions the creator later revised."],
    ["same-cutoff", `Sites available at our ${report.forecastDate ?? "frozen"} cutoff`, "These predictions use the same information cutoff as our frozen forecast."],
    ["older-season", "Older-season site benchmarks", "These were earlier live-season rankings, not explicit predictions for the new season. They measure how well carrying an older list forward happened to work."],
    ["later-prelaunch", "Later pre-launch site lists", "These lists had more pre-launch information than our frozen forecast. Keep this comparison separate from the same-cutoff results."]
  ];
  const cohorts = report.cohorts ?? [];
  return `<section class="source-predictions"><h3>How did creators and sites do?</h3>
    <p>A count covers only the predictions listed for that source. A creator with three picks and one with 29 picks are being checked on different amounts of evidence.</p>
    ${report.status !== "ready" ? `<p class="notice">Source comparison unavailable for this checkpoint. Historical evidence is missing; no current ranks are substituted.</p>` : ""}
    ${groups.map(([id, label, description]) => {
      const group = cohorts.filter(c => c.comparisonGroup === id || (id === "creator" && c.kind === "creator"));
      const target = id === "creator" ? "creators" : id === "same-cutoff" ? "sites" : null;
      return `<details class="source-group" data-group="${esc(id)}"${["creator", "same-cutoff"].includes(id) ? " open" : ""}><summary${target ? ` id="checkpoint-${esc(settleDays)}-${target}"` : ""}>${esc(label)} · ${group.length} ${id === "creator" ? "dated lists" : "lists"}</summary><p>${esc(description)}</p>
        ${group.length ? group.map(sourceCohortHTML).join("\n") : `<p>No gradeable historical prediction receipts were retained for this group. Accuracy is unknown.</p>`}</details>`;
    }).join("\n")}
    ${(report.warnings ?? []).length ? `<details><summary>Historical evidence limits</summary>${report.warnings.map(w => `<p>${esc(w)}</p>`).join("")}</details>` : ""}</section>`;
}

function sourceLink(url, label = "Source") {
  try {
    const parsed = new URL(url);
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.username || parsed.password) return esc(label);
    return `<a href="${esc(parsed.href)}" rel="noopener noreferrer">${esc(label)}</a>`;
  } catch { return esc(label); }
}

function comparisonMetricsHTML(comparison, caption, kind) {
  if (!comparison) return `<p>Comparison unavailable; the necessary historical evidence was not retained.</p>`;
  const reads = [["Source", comparison.source], ["Our frozen forecast", comparison.ours], ["Carry-forward", comparison.baseline]];
  const summaryRows = reads.map(([label, g]) => {
    const comparable = g && g.consensusVersion?.comparable !== false;
    const count = g?.coverage?.graded ?? g?.coverage?.matched ?? g?.coverage?.rated ?? "—";
    return row([esc(label), esc(count),
      kind === "creator" ? "Order only" : comparable && g.overall ? `${esc(g.overall.exactPct)}%` : "Unavailable",
      kind === "creator" ? "Order only" : comparable && g.overall ? `${esc(g.overall.withinOnePct)}%` : "Unavailable",
      kind === "creator" ? "Order only" : comparable && g.overall ? fraction(g.overall.meanAbsBands) : "Unavailable"]);
  });
  const keys = [...new Set(reads.flatMap(([, g]) => Object.keys(g?.ranking ?? {})))].filter(key => !key.endsWith("/top-tier"));
  const orderingRows = keys.map(key => row([esc(key), ...reads.map(([, g]) => {
    const metric = g?.consensusVersion?.comparable === false ? null : g?.ranking?.[key];
    return metric ? `${fraction(metric.spearman)} · ${topOverlap(metric)} <span class="muted">(n=${esc(metric.n)})</span>` : "—";
  })]));
  return `${table(caption, ["Prediction", "Matched cells", "Exact letters", "Within one band", "Mean error (bands)"], summaryRows, { cards: true })}
    ${orderingRows.length ? `<p>Ordering below: rank correlation · top-k overlap (matched specs). Ties share cutoff places, so overlap can be fractional; a whole-group cutoff has no useful top-k comparison.</p>
    ${table(`${caption} · ordering`, ["Bracket / role", "Source", "Our frozen forecast", "Carry-forward"], orderingRows, { cards: true })}` : `<p>Ordering unavailable: insufficient matched ranks.</p>`}`;
}

function sourceCohortHTML(cohort) {
  const c = cohort.coverage ?? {};
  const scope = [...(cohort.scope?.brackets ?? []).map(bracketName), ...(cohort.scope?.roles ?? [])].join(" · ") || "Scope unrecorded";
  const pages = (cohort.pages ?? []).map(p => `<li>${sourceLink(p.url, [p.bracket ? bracketName(p.bracket) : null, p.role, "source page"].filter(Boolean).join(" · "))} — snapshot ${esc(p.snapshot)}; published ${esc(p.published ?? "unrecorded")}</li>`).join("");
  const exclusions = (cohort.exclusions ?? []).map(e => row([esc(e.key?.replace("|", " ")), esc(e.bracket ? bracketName(e.bracket) : "—"), esc(e.reason)]));
  const receipts = (cohort.rawRows ?? cohort.rows ?? []).map(r => row([esc(r.key?.replace("|", " ") ?? r.spec), esc(r.bracket ? bracketName(r.bracket) : "—"),
    esc(r.nativeTier ?? r.tier ?? r.rank ?? "Unknown"), esc(r.date ?? cohort.date), esc([r.context, r.text, r.reason].filter(Boolean).join(" · ") || "—"),
    esc(cohort.kind !== "creator" ? "Not applicable" : r.supersededAtFreeze ? "Superseded at cutoff" : "Retained at cutoff"), sourceLink(r.url, "Receipt source")]));
  const holdout = cohort.holdout;
  return `<details class="source-cohort"><summary><span class="source-title">${esc(cohort.label)} <span class="source-date">· ${esc(cohort.date)}</span></span><strong class="source-count">${scorecardCount(cohort.scorecard)}</strong><span class="source-scope">${esc(scope)}</span></summary>
    ${scorecardTableHTML(cohort.scorecard, `${cohort.label} · predicted and actual`)}
    ${scorecardContextHTML(cohort.scorecard)}
    <details class="source-methods"><summary>How this was checked · sources and technical detail</summary>
    <p>Source date ${esc(cohort.date)} · cutoff ${esc(cohort.cutoffDate ?? cohort.date)}</p>
    <p>Coverage: ${esc(c.rated ?? "—")} rated; ${esc(c.matched ?? "—")} matched. Missing prediction: ${esc(c.missingPrediction ?? "—")} · missing outcome: ${esc(c.missingOutcome ?? "—")} · missing carry-forward: ${esc(c.missingBaseline ?? "—")}.</p>
    ${(cohort.warnings ?? []).map(w => `<p class="notice">${esc(w)}</p>`).join("")}
    ${holdout?.status === "ready" ? `<h4>Outcome excludes ${esc(holdout.excludedPublisher ?? cohort.publisher)}</h4><p>The source being tested is removed from the outcome consensus. All three predictions use the same remaining publisher outcome and matched cells.</p>${comparisonMetricsHTML(holdout, "Publisher-excluded comparison", cohort.kind)}`
      : `<p class="notice"><b>Publisher-excluded comparison ${holdout?.status === "not-applicable" ? "not applicable" : "unavailable"}.</b> ${esc(holdout?.reason ?? "The checkpoint lacks publisher-level historical outcome receipts. No independence claim can be made.")}</p>`}
    <details><summary>Detailed-band and ordering measures</summary><p>These older measures use the original detailed scales and distinguish plus/minus tiers. They are separate from the simple main-letter count above. Full-consensus agreement may share a publisher or other input with the outcome and is not independent validation.</p>
      ${comparisonMetricsHTML(cohort.fullConsensus, "Full-consensus agreement", cohort.kind)}</details>
    <details><summary>Prediction provenance and exclusions</summary><p>Original outlet labels and attributed statements are retained below. Links open the source's current page; the saved historical record is identified by its commit and file hash.</p>
    <dl><dt>Historical Git SHA</dt><dd><code>${esc(cohort.gitSha)}</code></dd><dt>Historical source file</dt><dd>${esc(cohort.sourcePath)}</dd><dt>${cohort.sourceEncoding === "canonical-json" ? "Canonical JSON SHA-256" : "Source file SHA-256"}</dt><dd><code>${esc(cohort.sourceBlobSha256)}</code></dd></dl>
    ${pages ? `<ul>${pages}</ul>` : `<p>Source page receipt unavailable.</p>`}
    ${exclusions.length ? table("Excluded or missing predictions", ["Spec", "Bracket", "Reason"], exclusions) : `<p>No additional per-cell exclusions recorded.</p>`}
    ${receipts.length ? table("Dated prediction receipts", ["Spec", "Bracket", "Native rank/tier", "Date", "Context", "Supersession", "Source"], receipts, { cards: true }) : ""}</details>
    </details></details>`;
}

function provenanceHTML(artifact) {
  const sourceDates = Object.entries(artifact.sourceDates ?? {}).sort(([a], [b]) => a.localeCompare(b))
    .map(([source, date]) => row([esc(source), esc(date)]));
  const priorReceipts = Object.entries(artifact.cells).sort(([a], [b]) => a.localeCompare(b)).flatMap(([key, cell]) =>
    BRACKETS.map(bracket => row([esc(key.replace("|", " ")), esc(bracketName(bracket)),
      esc((cell.consensus?.[bracket]?.perSource ?? []).map(p => `${p.source}: ${p.tier}${p.lane === "frozen" ? ` (frozen ${p.frozenAsOf ?? "date unrecorded"})` : ""}`).join(" · "))])));
  return `<section><details class="provenance"><summary>Original forecast provenance and receipts</summary><p>The artifact and its explicit history declaration agree on every forecast and prior cell. Forecast values and carry-forward priors come from the immutable artifact, never a new model run.</p>
    <dl><dt>Artifact</dt><dd>data/forecasts/frozen-${esc(artifact.date)}.json</dd>
    <dt>Declared history</dt><dd>data/history/${esc(artifact.date)}.json</dd>
    <dt>Phase</dt><dd>${esc(artifact.phase)}</dd><dt>Versions</dt><dd>Projection ${esc(artifact.projectionVersion)} · consensus ${esc(artifact.consensusVersion)} · rank ${esc(artifact.rankVersion)}</dd>
    <dt>Original Git SHA</dt><dd><code>${esc(artifact.gitSha)}</code></dd><dt>Original data SHA-256</dt><dd><code>${esc(artifact.dataSha256)}</code></dd></dl>
    <details><summary>Source dates recorded at freeze</summary><p>These are each registry source's newest page date at freeze. An outlet that had moved ahead could contribute older frozen prior letters; those dates are disclosed separately below.</p>
    ${table("Registry receipts at freeze", ["Source", "Newest page snapshot"], sourceDates)}</details>
    <details><summary>Prior letters and frozen-source receipts for every cell</summary>${table("Prior source receipts", ["Spec", "Bracket", "Contributors and stored letters"], priorReceipts)}</details></details></section>`;
}

// This report can remain published through the following PTR cycle. Its label
// always belongs to the saved prediction, even before the first checkpoint.
function forecastSubject({ artifact }) {
  const patch = phasePatch(artifact.phase);
  return /^\d+(?:\.\d+)+$/.test(patch) ? `WoW Midnight ${patch}` : `WoW Midnight (${artifact.date})`;
}

export const forecastReportHeading = report => `${forecastSubject(report)} tier forecast report`;

export function renderForecastReport(report) {
  if (!report) return null;
  const filters = forecastFilters(report);
  const heading = forecastReportHeading(report);
  const title = esc(`${heading} | Spec Tracker`);
  const { scorecard, settleDays, comparable } = report.summary ?? {};
  const description = esc(comparable && scorecard?.method === "main-letter" && scorecard.total > 0
    ? `At the ${settleDays}-day check for ${forecastSubject(report)}, ${scorecard.right} of ${scorecard.total} raid and Mythic+ predictions matched the consensus tier by main letter.`
    : `Review the pre-launch raid and Mythic+ predictions for ${forecastSubject(report)} and the status of each check against published tier lists.`);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' ${VISIT_PIXEL_IMG_SRC}; base-uri 'none'; form-action 'none'">
<link rel="icon" type="image/png" sizes="192x192" href="favicon-192.png">
<link rel="apple-touch-icon" type="image/png" sizes="180x180" href="apple-touch-icon.png">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Spec Tracker">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="https://wowspectracker.com/forecast-report.html">
<link rel="canonical" href="https://wowspectracker.com/forecast-report.html">
<meta property="og:image" content="https://wowspectracker.com/og-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Spec Tracker: WoW tier lists, one consensus">
<meta name="twitter:card" content="summary_large_image">
${staticFontsHTML("")}
<style>
:root{color-scheme:dark;--bg:#0B0713;--panel:#130B22;--ink:#EDE7F7;--muted:#A99BC7;--gold:#F0C24B;--line:#3B2A5E}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif}main{max-width:1240px;margin:auto;padding:32px 24px 72px}a{color:var(--gold)}a:focus-visible,summary:focus-visible,.tablewrap:focus-visible{outline:2px solid var(--gold);outline-offset:4px}header{border-bottom:1px solid var(--gold);padding-bottom:24px}h1,h2,h3{line-height:1.2}h1{font:700 clamp(28px,5vw,46px)/1.15 Cinzel,Georgia,serif;letter-spacing:.025em;color:var(--gold);margin:16px 0}h2{font:700 26px/1.2 Cinzel,Georgia,serif;color:var(--gold)}h3{font-size:19px;margin-top:28px}.eyebrow{font:12px "JetBrains Mono",ui-monospace,monospace;letter-spacing:.18em;color:var(--muted)}section{margin-top:36px;min-width:0}p{max-width:100ch}.lede{font-size:18px}.coverage,.notice,.pending{padding:14px 18px;border:1px solid var(--line);border-radius:8px;background:var(--panel)}.result{font-size:21px;color:var(--gold)}.tablewrap{width:100%;max-width:100%;overflow-x:auto;border:1px solid var(--line);border-radius:8px;margin:16px 0}table{width:100%;border-collapse:collapse;white-space:nowrap;font-size:13px}caption{text-align:left;padding:12px;color:var(--gold);font-weight:700}th,td{text-align:left;padding:9px 12px;border-bottom:1px solid var(--line)}th{background:var(--panel);color:var(--muted)}tbody tr:last-child td{border:0}.tier{color:var(--gold)}details{margin-top:20px}summary{cursor:pointer;color:var(--gold)}dl{display:grid;grid-template-columns:180px minmax(0,1fr);gap:8px 16px}dt{color:var(--muted)}dd{margin:0;overflow-wrap:anywhere}code{font-size:13px}footer{margin-top:40px;border-top:1px solid var(--line);padding-top:20px;color:var(--muted)}@media(max-width:600px){main{padding:22px 14px 44px}dl{grid-template-columns:1fr;gap:3px}dd{margin-bottom:10px}.coverage,.notice,.pending{padding:12px}}
.brand{display:inline-flex;align-items:center;gap:9px;min-height:44px;color:var(--ink);font:700 18px/1.2 Cinzel,Georgia,serif;text-decoration:none}.brandmark{width:26px;height:26px}
.checkpoint-summaries{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:28px}.checkpoint-summary{min-width:0}.checkpoint-summary h2{margin:0 0 14px}.endpoint{margin:0 0 14px}.checkpoint-details{border-top:1px solid var(--line);padding-top:26px}.result{margin:14px 0 8px}.baseline,.one-letter{margin-top:8px}summary{font-weight:650;padding:7px 0}.source-cohort{border:1px solid var(--line);border-radius:8px;padding:10px 16px}.muted{color:var(--muted)}
.checkpoint-shortcuts{display:flex;flex-wrap:wrap;gap:4px 18px}.checkpoint-shortcuts a{display:inline-flex;align-items:center;min-height:44px}summary[id]{scroll-margin-top:20px}summary:target{outline:2px solid var(--gold);outline-offset:4px}
.scoring-rule{max-width:84ch}.coverage{font-size:14px;margin-top:16px}.source-group>summary{font-size:20px}.source-cohort>summary{position:relative;padding-right:170px}.source-title{font-size:17px}.source-date{font-size:14px;color:var(--muted);font-weight:400}.source-count{position:absolute;right:0;top:7px;font-size:20px}.source-scope{display:block;font-size:13px;font-weight:400;color:var(--muted);margin:3px 0 0 18px}.source-methods{border-top:1px solid var(--line);padding-top:8px}.source-methods>summary{font-size:14px}.scorecard-context{font-size:14px;color:var(--muted)}.answer{font-weight:650}.answer-right{color:#a6dfbb}.answer-too-high,.answer-too-low{color:#efd29c}.answer-not-scored{color:var(--muted)}.row-note{display:block;max-width:40ch;white-space:normal;font-weight:400;color:var(--muted)}
@media(max-width:800px){.checkpoint-summaries{grid-template-columns:1fr;gap:0}}@media(pointer:coarse){td>a{display:inline-block;padding:4px 0}}
@media(max-width:600px){.source-cohort>summary{padding-right:0}.source-count{position:static;display:block;margin-left:18px;font-size:19px}.source-scope{margin-top:1px}.source-date{display:block;margin-left:18px}.source-title{font-size:16px}.source-group>summary{font-size:18px}}
@media(max-width:600px){.cellcards{overflow-x:visible}.cellcards table,.cellcards tbody,.cellcards tr,.cellcards td{display:block;width:100%;white-space:normal}.cellcards caption{display:block}.cellcards thead{display:none}.cellcards tr{padding:12px;border-top:1px solid var(--line)}.cellcards td{display:grid;grid-template-columns:minmax(115px,1fr) minmax(0,1fr);gap:12px;border:0;padding:4px 0;overflow-wrap:anywhere}.cellcards td::before{content:attr(data-label);color:var(--muted)}.cellcards td:first-child{display:block;font-weight:700;font-size:15px;color:var(--gold);padding-bottom:8px}.cellcards td:first-child::before{display:none}.cellcards td:nth-child(2){padding-bottom:8px}.source-cohort{padding:8px 12px}}
.filters,.shown{display:none}.miss-summary b{color:var(--gold)}
@supports selector(form:has(option:checked)){
.filters{display:flex;flex-wrap:wrap;align-items:end;gap:10px 16px;scroll-margin-top:16px}
.filters label{display:grid;gap:4px;color:var(--ink)}
.filters select,.filters button{min-width:0;max-width:100%;font:inherit;color:var(--ink);background:var(--panel);border:1px solid #826ca7;border-radius:7px;padding:6px 10px;min-height:44px}
.filters button{color:#7FD8FF;cursor:pointer}.filters label:has(input){display:flex;align-items:center;min-height:44px;cursor:pointer}
.filters input{width:18px;height:18px;accent-color:#B57BEE}.filters :focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.filters [role="status"]{flex-basis:100%;color:var(--ink)}
.filters:has(input:checked) .match span:first-child,.filters:not(:has(input:checked)) .match span:last-child{display:none}
.shown{display:block;color:var(--muted)}
.filters:has(input:checked) + .cellcards tbody tr:not(.miss){display:none}
${filters.css}
}
</style></head><body><main>
<header><a class="brand" href="./"><svg class="brandmark" viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="14" fill="#130B22" stroke="#B57BEE" stroke-opacity=".45" stroke-width="2.5"/><rect x="12" y="13" width="40" height="9" rx="4.5" fill="#F0C24B"/><rect x="12" y="27.5" width="29" height="9" rx="4.5" fill="#C77DFF"/><rect x="12" y="42" width="19" height="9" rx="4.5" fill="#6AA8F0"/></svg>Spec Tracker</a><p class="eyebrow">FORECAST ACCOUNTABILITY</p><h1>${esc(heading)}</h1>
<p class="lede">How many predictions were right, and what actually happened?</p>
<p class="scoring-rule"><b>We count the main letter:</b> A−, A and A+ all count as A. The tables keep the original tier labels so you can see the exact prediction and outcome. Numbered picks are checked by their place instead.</p>
<nav aria-label="Report checkpoints">${report.checkpoints.map(c => `<a href="#checkpoint-${c.settleDays}">+${c.settleDays} days${c.grade ? ` · ${esc(c.grade.actualDate)}` : " · pending"}</a>`).join(" &nbsp;·&nbsp; ")}</nav></header>
<div class="checkpoint-summaries">${report.checkpoints.map(checkpointSummaryHTML).join("\n")}</div>
${report.checkpoints.map(c => checkpointDetailsHTML(c, report.forecast, filters)).join("\n")}
${provenanceHTML(report.artifact)}
<footer>Each completed checkpoint keeps its first eligible historical outcome. Later refreshes do not replace it. <a href="./">Return to the tracker</a>. Page visits are counted with <a href="https://www.goatcounter.com/" rel="noopener">GoatCounter</a>, which sets no cookies. ${siteNoticeInlineHTML()}</footer>
</main>${FORECAST_REPORT_PIXEL}</body></html>\n`.replace(/[ \t]+\n/g, "\n");
}
