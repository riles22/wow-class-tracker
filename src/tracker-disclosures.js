/* Non-null ONLY while the frozen pre-launch forecast is the column's render source: from the
   launch label (owner decision 2026-12-25) through the grading window after the season switch
   (DECISION 2). The projection surfaces then show a RECORD, not a live computation, and say
   when it was saved. */
const FROZEN_FC = META.frozenForecast ?? null;
/* The season switch has closed that record's cycle. Only then is it exempt from the "no
   forecast in a live-only view" era gate, because the era toggle is gone, everything is the
   live view, and the record is exactly what the report card grades; and only then is the live
   consensus the season it forecast. In launch week the toggle and the old season's grades are
   still there, so everything but the letters and their date works as it did on the PTR. */
const FC_SWITCHED = !!FROZEN_FC && !PHASE.ptr;
/* The patch the forecast column describes (2026-12-04, the 12.2 open commit). Derived,
   never a literal (rule 4): the frozen record's own patch while it is the column, else the
   open cycle's patch, else the season after the live one. Until the 12.2 open every
   user-visible string naming the forecast said "12.1" outright, so the live 12.2 forecast
   would have rendered as "Ours: 12.1". Between cycles the frozen record is the column and
   this reads "12.1", so nothing rendered there changes. */
const FC_PATCH = FROZEN_FC?.declaredPhase ? String(FROZEN_FC.declaredPhase).split("-")[0]
  : PHASE.ptr ? String(PHASE.ptr.label ?? PHASE.ptr.marker ?? "").replace(/\s+PTR$/i, "")
  : seasonLabelOf(SEASON_ORDER[SEASON_ORDER.indexOf(PHASE.liveSeason) + 1]);
/* The forecast cell, or null when it has nothing to go on (2026-12-21). Such a cell is only its
   role's average, which says nothing about the spec, so no surface prints its letter. Records
   frozen under an earlier model carry no evidenceWeight and are shown whole. */
const forecastOf = (s, b) => { const p = s.projection?.[b]; return p && p.parts?.evidenceWeight !== 0 ? p : null; };
const NO_READ = `No ${FC_PATCH} read yet: there is not enough from creators, test results or outside tier lists to go on.`;
/* How much evidence stands behind a forecast: the dots, the words and what they mean, for every
   surface that shows them. "prior-only" is the stored name for a cell with nothing from the
   coming patch that counts. Since v18, whose cells give their inputs in `points`, such a cell reads
   how the spec does in the live game; in an older frozen record it repeated the live consensus.
   The words are "too little", never "nothing": the card may show a writeup, or one or two tank
   specialists, that the forecast does not count. */
const CONF_GLYPH = { high: "●●●", medium: "●●○", low: "●○○", "prior-only": "○○○" };
const CONF_TIP = {
  high: "High confidence: strong evidence for this spec and bracket, such as outside tier lists and test logs together",
  medium: "Medium confidence: one strong kind of evidence, such as an outside tier list, or several opinions together",
  low: "Low confidence: thin evidence, often one or two opinions"
};
const confidenceWords = p => p.confidence !== "prior-only" ? `${p.confidence} confidence`
  : `${p.parts?.points ? "too little" : "no"} ${FC_PATCH} evidence${FROZEN_FC ? "" : " yet"}`;
const confidenceTip = p => CONF_TIP[p.confidence] ?? (!p.parts?.points
  ? `No PTR evidence at all — this is the ${FC_BASE_LABEL} consensus, not a forecast`
  : FROZEN_FC ? `Too little from ${FC_PATCH} counted here when this was saved, so the letter rests on how the spec did in the live game that day`
  : `Too little from ${FC_PATCH} counts here yet, so the letter rests on how the spec does in the live game today`);
/* A shared label is valid only when both brackets have the same evidence level.
   A single readable grade always names its bracket. Compare all keeps the dots. */
function confidenceCell({raid, mplus}){
  const words = { high:"High", medium:"Medium", low:"Low", "prior-only":"Live only" };
  const mark = (r, bracket, label) => !r.conf ? "" :
    `<span>${label ? `<small>${label}</small> ` : ""}<span class="conf" data-c="${esc(r.conf)}" data-bracket="${bracket}" title="${esc(r.confTip)}">${esc(words[r.conf])}</span></span>`;
  const labels = raid.conf && raid.conf === mplus.conf
    ? mark(raid, "both") : mark(raid, "raid", "Raid") + mark(mplus, "mplus", "M+");
  return `<div class="confidence-cell"><span class="mobile-label">Confidence</span>${labels || "—"}</div>`;
}
// The build has already rounded the chance (shownChance in render.mjs). Records before v18 have none.
const chanceWords = p => p.parts?.chancePct == null ? "" : `about ${p.parts.chancePct}% likely to end up S or A`;
const forecastFacts = p => [`${p.score}/100`, confidenceWords(p), chanceWords(p)].filter(Boolean).join(", ");
// What the coming patch's own evidence adds to a score: every input but how the spec does today.
const cyclePoints = p => Object.entries(p.parts?.points ?? {}).reduce((sum, [k, n]) => ["standing", "keys"].includes(k) ? sum : sum + n, 0);
function forecastKey(rows){
  const cells = rows.flatMap(s => ["raid","mplus"].map(b => ({ made: !!s.projection?.[b], p: forecastOf(s, b) }))).filter(c => c.made);
  const grades = cells.map(c => c.p).filter(Boolean), unread = cells.length - grades.length;
  if(!cells.length) return "No forecast grades in this selection.";
  const low = grades.filter(p => p.confidence === "low").length;
  const prior = grades.filter(p => p.confidence === "prior-only");
  return (grades.length ? `${low} of ${grades.length} ${grades.length === 1 ? "grade has" : "grades have"} low confidence.` : `No ${FC_PATCH} forecast grades here yet.`)
    + (!prior.length ? "" : !prior[0].parts?.points ? ` ${prior.length} ${prior.length === 1 ? "has" : "have"} no PTR evidence.`
      : ` ${prior.length} ${prior.length === 1 ? "rests" : "rest"} on live results alone.`)
    + (unread ? ` No read = too little from ${FC_PATCH} to go on${FROZEN_FC ? "" : " yet"} (${unread}).` : "");
}
/* What the LIVE forecast is actually built from today, read off the cells' own parts
   (2026-12-05, visitor audit), heaviest input first. The disclosure and the button title used
   to list every input the model CAN take, on days when none of them existed. Inputs not yet
   present are named as such, so the sentence stays true as they arrive. */
function forecastInputs(){
  const points = SPECS.flatMap(s => ["raid", "mplus"].map(b => s.projection?.[b]?.parts?.points)).filter(Boolean);
  const any = keys => keys.some(k => points.some(p => p[k] != null));
  const inputs = [
    [["ptrList"], `outside ${FC_PATCH} tier lists`],
    [["testing"], "PTR M+ test logs"],
    [["general", "other"], "creators who compare classes"],
    [["panel"], "class specialists"],
    [["interest"], "how much each damage spec is played in raid testing"],
    [["keys", "standing"], "today's live results"]
  ];
  return {
    present: inputs.filter(([keys]) => any(keys)).map(([, name]) => name),
    missing: inputs.filter(([keys]) => !any(keys)).map(([, name]) => name)
  };
}
const listedAnd = xs => xs.length > 2 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs.join(" and ");
function forecastBasisSentence(){
  const f = forecastInputs();
  return `each spec starts at the average for its role, and evidence moves it. `
    + (f.present.length ? `In it now: ${listedAnd(f.present)}.` : "None has arrived.")
    + (f.missing.length ? ` Not in it yet: ${listedAnd(f.missing)}.` : "")
    + (f.present.length ? " Thin evidence alone would leave most specs near that average, so we spread the scores out to show an order." : "");
}
function forecastButtonTitle(){
  if(FROZEN_FC) return `Our ${FC_PATCH} forecast, saved on ${FROZEN_FC.date}, before release. A projection, not a source.`;
  const f = forecastInputs();
  return `Our computed ${FC_PATCH} forecast: role average${f.present.map(x => ` + ${x}`).join("")}. A projection, not a source.`;
}
// The static lede and legend carry an empty .fcpatch span for the same label.
document.querySelectorAll(".fcpatch").forEach(el => { el.textContent = FC_PATCH; });
{
  // The phone chip's body is the full caveat, cloned after .fcpatch is filled, with the
  // explanation open and its own "what that means" summary hidden (see .cv-fold).
  const cv = document.getElementById("ptrcaveat");
  const body = cv?.querySelector(".cv-body"), wide = cv?.querySelector(".cv-wide");
  if (body && wide) {
    body.innerHTML = wide.innerHTML;
    const more = body.querySelector("details");
    if (more) more.open = true;
  }
}
{
  /* Old letters still count in full (audit 2026-10-04, F13). render.mjs retainedRatings
     names them from the actual cells and registry dates and measures each one's share of
     the consensus; this block only words it. Sources with the same share and reach are
     named together, which keeps the note to a few lines on a phone, where it sits above
     the grid. */
  const entries = META.retainedRatings ?? [];
  if(entries.length){
    const BRACKET = {raid:'raid', mplus:'M+'};
    const live = seasonNameOf(PHASE.liveSeason) ?? 'the live season';
    const pct = x => `${Math.round(x*100)}%`;
    const span = d => d.length > 1 ? `${d[0]} to ${d.at(-1)}` : d[0];
    const listed = xs => xs.length > 2 ? `${xs.slice(0,-1).join(', ')} and ${xs.at(-1)}` : xs.join(' and ');
    const groups = new Map();
    for(const e of entries){
      const per = Object.entries(e.brackets).map(([b, x]) => ({ label: BRACKET[b], every: x.cells === x.of,
        cells: x.cells, of: x.of, share: x.minShare === x.maxShare ? pct(x.minShare) : `${pct(x.minShare)}–${pct(x.maxShare)}` }));
      const reach = per.every(p => p.every) && new Set(per.map(p => p.share)).size === 1
        ? `${per[0].share} of every ${listed(per.map(p => p.label))} consensus score`
        : listed(per.map(p => p.every ? `${p.share} of every ${p.label} consensus score`
          : `${p.share} of ${p.cells} of ${p.of} ${p.label} consensus scores`));
      const when = e.kind === 'published' ? `published ${span(e.dates)}, before ${live} opened` : `last verified ${span(e.dates)}`;
      const who = `${esc(e.name)}${per.length === 1 ? ` ${per[0].label}` : ''} (${esc(when)})`;
      groups.set(reach, [...(groups.get(reach) ?? []), who]);
    }
    const host = document.getElementById('retained-ratings');
    host.hidden = false;
    host.innerHTML = `<b>Older ratings still in the consensus:</b> ${[...groups].map(([reach, who]) =>
      `${listed(who)} ${who.length > 1 ? 'each carry' : 'carries'} ${esc(reach)}`).join(' · ')}.`;
  }
}
const FORECAST_REPORT = META.forecastReport ?? null;
{
  /* The inline score link to forecast-report.html. It used to show only while the frozen
     artifact was the forecast column, so it vanished for the length of every open cycle.
     It now shows whenever a settled grade exists (owner decision 2026-12-04) and names the
     graded forecast's own patch, read off the artifact, so with the next cycle's live
     forecast in the column it cannot read as that forecast's grade. */
  const host = document.getElementById('forecast-grade');
  const report = FORECAST_REPORT;
  if(report?.comparable && report.scorecard?.total > 0){
    const whose = report.forecastPatch ? `${esc(report.forecastPatch)} forecast` : `Forecast frozen ${esc(report.forecastDate)}`;
    /* The count alone reads as a coin flip; the comparisons the report already makes say what
       it means (2026-12-05, visitor audit). All are on the same cells and rule. One letter for
       every spec joined them on 2026-12-25: in 12.1 that guess beat our count. */
    const same = c => c && c.total === report.scorecard.total;
    const versus = [
      same(report.baselineScorecard) ? `keeping the old tiers: ${esc(report.baselineScorecard.right)}` : null,
      same(report.oneLetterScorecard) ? `the same letter, ${esc(report.oneLetterScorecard.letter)}, for every spec: ${esc(report.oneLetterScorecard.right)}` : null,
      ...(report.sameCutoffSites ?? []).filter(same).map(c => `${esc(c.label)}'s list (${esc(c.date)}): ${esc(c.right)}`)
    ].filter(Boolean);
    host.hidden = false;
    host.innerHTML = `<a href="forecast-report.html"><b>${whose}: ${esc(report.scorecard.right)} of ${esc(report.scorecard.total)} right</b> at +${esc(report.settleDays)} days</a>${versus.length ? ` <span class="fg-vs">· ${versus.join(' · ')}</span>` : ''} <span class="mnote">Main-letter match · publisher consensus on ${esc(report.actualDate)}.${report.scorecard.unscored ? ` ${esc(report.scorecard.unscored)} predictions unscored.` : ''}</span>`;
  }
}
// The single predicate every projection surface consults.
const projAvailable = () => state.era !== "live" || FC_SWITCHED;
/* The consensus an evidence-free cell repeats in a record frozen before v17: the PRE-LAUNCH one,
   the season before the flip. Interpolating the flipped liveLabel turned a true sentence false
   ("the 12.1 baseline" about a forecast whose baseline is 12.0.7; 2026-08-19 audit, B4). */
const FC_BASE_LABEL = (() => {
  if(!FC_SWITCHED) return PHASE.liveLabel;
  const order = PHASE.seasonOrder ?? [], i = order.indexOf(PHASE.liveSeason);
  return (i > 0 && PHASE.seasonLabels?.[order[i-1]]) || PHASE.liveLabel;
})();
