/* Non-null ONLY while the frozen pre-launch forecast is the column's render source (the
   post-flip grading window — DECISION 2). The projection surfaces then show a RECORD, not
   a live computation, so they are exempt from the "no forecast in a live-only view" era
   gate: post-flip the era toggle is gone, everything is the live view, and the record is
   exactly what the report card grades. projAvailable is the single predicate every
   projection surface consults — before the flip it is the old era gate unchanged. */
const FROZEN_FC = META.frozenForecast ?? null;
/* The patch the forecast column describes (2026-12-04, the 12.2 open commit). Derived,
   never a literal (rule 4): the frozen record's own patch while it is the column, else the
   open cycle's patch, else the season after the live one. Until the 12.2 open every
   user-visible string naming the forecast said "12.1" outright, so the live 12.2 forecast
   would have rendered as "Ours: 12.1". Between cycles the frozen record is the column and
   this reads "12.1", so nothing rendered there changes. */
const FC_PATCH = FROZEN_FC?.declaredPhase ? String(FROZEN_FC.declaredPhase).split("-")[0]
  : PHASE.ptr ? String(PHASE.ptr.label ?? PHASE.ptr.marker ?? "").replace(/\s+PTR$/i, "")
  : seasonLabelOf(SEASON_ORDER[SEASON_ORDER.indexOf(PHASE.liveSeason) + 1]);
/* A matching letter alone can hide a score adjustment. Compare both, and
   never call an evidence blend or a frozen record an untouched live grade. */
function liveBaseline(s, b){
  const p = s.projection?.[b], c = s.consensus?.[b], parts = p?.parts;
  return !FROZEN_FC && !!parts && !!c && parts.testing == null && parts.dummy == null
    && parts.ptrList == null && parts.shift === 0 && p.score === c.score && p.tier === c.tier;
}
function forecastKey(rows){
  const grades = rows.flatMap(s => ["raid","mplus"].map(b => s.projection?.[b])).filter(Boolean);
  if(!grades.length) return "No forecast grades in this selection.";
  const low = grades.filter(p => p.confidence === "low").length;
  const prior = grades.filter(p => p.confidence === "prior-only").length;
  const baseline = rows.some(s => ["raid","mplus"].some(b => liveBaseline(s, b)));
  return `${low} of ${grades.length} forecast grades have low confidence.`
    + (prior ? ` ${prior} have no PTR evidence.` : "")
    + (baseline ? " Baseline = live grade and score with no PTR adjustment." : "");
}
/* What the LIVE forecast is actually built from today, read off the cells' own parts
   (2026-12-05, visitor audit). The disclosure and the button title used to list every input
   the model CAN take: "PTR raid/M+ testing, Dummy Dome data and the external tier list". On
   the 12.2 cycle's first days none of the three existed, every cell was the live baseline
   plus the outlook, and the page described a blend it was not doing. Inputs not yet present
   are named as such, so the sentence stays true as they arrive. */
function forecastInputs(){
  const parts = SPECS.flatMap(s => ["raid", "mplus"].map(b => s.projection?.[b]?.parts)).filter(Boolean);
  const any = k => parts.some(p => p[k] != null);
  const optional = [
    ["testing", "PTR raid/M+ testing logs"],
    ["dummy", "Dummy Dome data"],
    ["ptrList", `outside ${FC_PATCH} tier lists`]
  ];
  return {
    present: optional.filter(([k]) => any(k)).map(([, name]) => name),
    missing: optional.filter(([k]) => !any(k)).map(([, name]) => name),
    shifted: parts.some(p => p.shift)
  };
}
const listedAnd = xs => xs.length > 2 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs.join(" and ");
function forecastBasisSentence(){
  const f = forecastInputs();
  return `the live consensus${f.present.length ? `, blended with ${listedAnd(f.present)}` : ""}${f.shifted ? `, shifted by the ${FC_PATCH} tuning outlook` : ""}.`
    + (f.missing.length ? ` Not in it yet: ${listedAnd(f.missing)}.` : "");
}
function forecastButtonTitle(){
  const f = forecastInputs();
  return `Our computed ${FC_PATCH} forecast: live baseline${f.present.map(x => ` + ${x}`).join("")}${f.shifted ? " + outlook" : ""}. A projection, not a source.`;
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
    /* The count alone reads as a coin flip; the two comparisons the report already makes say
       what it means (2026-12-05, visitor audit). Both are on the same cells and rule. */
    const same = c => c && c.total === report.scorecard.total;
    const versus = [
      same(report.baselineScorecard) ? `keeping the old tiers: ${esc(report.baselineScorecard.right)}` : null,
      ...(report.sameCutoffSites ?? []).filter(same).map(c => `${esc(c.label)}'s list (${esc(c.date)}): ${esc(c.right)}`)
    ].filter(Boolean);
    host.hidden = false;
    host.innerHTML = `<a href="forecast-report.html"><b>${whose}: ${esc(report.scorecard.right)} of ${esc(report.scorecard.total)} right</b> at +${esc(report.settleDays)} days</a>${versus.length ? ` <span class="fg-vs">· ${versus.join(' · ')}</span>` : ''} <span class="mnote">Main-letter match · publisher consensus on ${esc(report.actualDate)}.${report.scorecard.unscored ? ` ${esc(report.scorecard.unscored)} predictions unscored.` : ''}</span>`;
  }
}
const projAvailable = () => state.era !== "live" || !!FROZEN_FC;
/* Which baseline the forecast's confidence prose names. The LIVE computation leans on
   the current live consensus (liveLabel). The FROZEN record's prior is the PRE-LAUNCH
   consensus — the season before the flip — and interpolating the flipped liveLabel into
   its description turned a true sentence false ("leans on the 12.1 baseline" about a
   forecast whose baseline is 12.0.7; 2026-08-19 audit, B4). */
const FC_BASE_LABEL = (() => {
  if(!FROZEN_FC) return PHASE.liveLabel;
  const order = PHASE.seasonOrder ?? [], i = order.indexOf(PHASE.liveSeason);
  return (i > 0 && PHASE.seasonLabels?.[order[i-1]]) || PHASE.liveLabel;
})();
{ const el = document.getElementById('fcbase'); if(el) el.textContent = FC_BASE_LABEL; }
