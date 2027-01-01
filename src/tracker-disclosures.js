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
/* The words for a confidence level, weakest level first: `name` in a role heading and in the Confidence
   column, `mark` beside a grade that its heading does not cover. */
const CONF_LEVELS = {
  "prior-only": { name: "live results only", mark: "live results only" },
  low: { name: "low", mark: "low confidence" },
  medium: { name: "medium", mark: "medium confidence" },
  high: { name: "high", mark: "high confidence" }
};
/* The most common level among these specs in each bracket. The weaker one wins a tie, so a heading
   never overstates the evidence. A cell with no read has no level to count. A grade on live results
   alone says so itself, so it sets the heading only where nothing else is left: beside four of those,
   "low confidence" on the two better supported grades read as a warning. */
function usualConfidence(rows){
  const usual = b => {
    const all = rows.map(s => forecastOf(s, b)?.confidence).filter(Boolean), some = all.filter(x => x !== "prior-only");
    const count = level => (some.length ? some : all).filter(x => x === level).length;
    return Object.keys(CONF_LEVELS).reduce((best, level) => count(level) > (best ? count(best) : 0) ? level : best, null);
  };
  return { raid: usual("raid"), mplus: usual("mplus") };
}
function groupConfidence(usual){
  const read = [["raid", "Raid"], ["mplus", "M+"]].filter(([b]) => usual?.[b]);
  if(!read.length) return "";
  const levels = read.map(([b]) => CONF_LEVELS[usual[b]].name);
  const text = new Set(levels).size === 1 ? `${levels[0]} for ${read.map(([, label]) => label).join(" and ")}`
    : read.map(([, label], i) => `${label} ${levels[i]}`).join(" · ");
  return `<span class="groupconf">Confidence: ${esc(text)}</span>`;
}
const confidenceMark = r => `<span class="conf" data-c="${esc(r.conf)}" title="${esc(r.confTip)}">${esc(CONF_LEVELS[r.conf].mark)}</span>`;
// The build has already rounded the chance (shownChance in render.mjs). Records before v18 have none.
const chanceWords = p => p.parts?.chancePct == null ? "" : `about ${p.parts.chancePct}% likely to end up S or A`;
const forecastFacts = p => [`${p.score}/100`, confidenceWords(p), chanceWords(p)].filter(Boolean).join(", ");
// What the coming patch's own evidence adds to a score: every input but how the spec does today.
const cyclePoints = p => Object.entries(p.parts?.points ?? {}).reduce((sum, [k, n]) => ["standing", "keys"].includes(k) ? sum : sum + n, 0);
/* The points by which the coming patch's own evidence moved a letter away from the live one, or 0 when
   it did not. The gap to live also holds the pull toward the role's average, which is not news from the
   patch (2026-12-23). So the points must run the way the letter moved, and without them our score must
   carry another letter (2026-12-25). The rows and "Biggest movers" both ask this, so they agree. */
function evidenceMove(p, live){
  if(p?.score == null || live?.score == null || !p.tier || !live.tier || p.tier === live.tier) return 0;
  const points = cyclePoints(p), without = SCALES.consensus.bands.find(x => p.score - points >= x.min)?.tier;
  return Math.sign(points) === Math.sign(p.score - live.score) && without !== p.tier ? points : 0;
}
function forecastKey(rows, brackets = ["raid","mplus"]){
  const cells = rows.flatMap(s => brackets.map(b => ({ made: !!s.projection?.[b], p: forecastOf(s, b) }))).filter(c => c.made);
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
// A saved forecast is no longer early evidence but a record, and its strip gives the date.
if(FROZEN_FC){
  document.querySelectorAll(".cv-claim").forEach(el => { el.textContent = `Saved ${FROZEN_FC.date}, before release. Not a source`; });
  document.querySelectorAll(".fc-movedkey").forEach(el => el.remove()); // a saved forecast no longer moves, so its rows give the live grade only (ratingFor)
}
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
/* ---------- who else has ranked the coming patch (2026-12-29) ----------
   Our forecast is one estimate. Beside it stand the letters and places other people have published for
   the same patch, in their own terms: an outlet's next-season list as letters, a creator's own ranking
   as the place it gave the spec. A place is never turned into a letter here. */
const publisherOf = id => id.replace(/-ptr$/, "");
const listName = src => src.name.replace(/\s*\([^)]*\)$/, "");
/* Outlets with letters for the coming patch: a test-realm list, or a live outlet whose every page for
   that ranking has moved to the next season (nextPatchTierSources in normalize.mjs). */
function nextLists(){
  if(!PHASE.ptr) return [];
  return TIER_SOURCES.map(src => ({ src, brackets: ["raid", "mplus"].filter(b => {
    const pages = (src.pages || []).filter(p => p.bracket === b && !p.ancillary);
    return (isPtrSource(src.id) || (pages.length && pages.every(p => seasonStateOf(p) === "ahead")))
      && SPECS.some(s => s.ratings?.[b]?.[src.id] != null);
  }) })).filter(x => x.brackets.length);
}
/* Every place a creator gave a spec for the open cycle, read once a render from their whole rankings
   (src/rankings.mjs says which count). Where a creator writes an outlet's list for a role, and it has
   letters there, that list speaks for both (render.mjs). */
let PLACES = new Map();
function readPlaces(){
  PLACES = new Map();
  if(!PHASE.ptr) return;
  const specOf = new Map(SPECS.map(s => [`${s.class}|${s.spec}`, s]));
  const next = nextLists();
  const lists = RANKINGS.filter(r => !next.some(({ src, brackets }) => brackets.includes(r.bracket) && listPage(src, r.bracket, r.role)?.author === r.creator
    && SPECS.some(s => s.role === r.role && s.ratings?.[r.bracket]?.[src.id] != null)));
  const size = r => lists.filter(x => x.creator === r.creator).reduce((n, x) => n + x.places.length, 0);
  for(const { places, ...list } of [...lists].sort((a, b) => size(b) - size(a) || a.creator.localeCompare(b.creator))) for(const p of places){
    const key = `${p.class}|${p.spec}`, tuned = specOf.get(key)?.outlook?.latestTuning;
    if(specOf.has(key)) PLACES.set(key, [...(PLACES.get(key) ?? []), { ...list, ...p, older:!!tuned && list.date < tuned }]);
  }
}
const allPlaces = () => [...PLACES.values()].flat();
const olderPlaces = () => allPlaces().filter(p => p.older).length;
// The places on screen: those of the ranking shown, and without the older ones if the reader left them out.
const placesOf = (s, show = state.show) => (PLACES.get(`${s.class}|${s.spec}`) ?? []).filter(p => (show === "both" || p.bracket === show) && !(state.fresh && p.older));
// A spec whose only places the reader left out was placed all the same, so its cell says what happened.
const placeLeftOut = (s, show = state.show) => state.fresh && !placesOf(s, show).length && (PLACES.get(`${s.class}|${s.spec}`) ?? []).some(p => show === "both" || p.bracket === show);
// Does a site's list for the coming patch rate the ranking on screen?
const lettersShown = view => view.next.some(l => l.brackets.some(b => state.show === "both" || b === state.show));
const nth = n => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const placeWords = p => `${p.tied ? "tied " : ""}${nth(p.first)}`;
const rankName = b => ({ raid:"raid", mplus:"M+" })[b] ?? "raid and M+";
const monthDays = dates => { const d = [...new Set(dates)].sort(), a = fmtDate(d[0]), z = fmtDate(d.at(-1));
  return d.length < 2 ? a : `${a} to ${a.split(" ")[0] === z.split(" ")[0] ? z.split(" ")[1] : z}`; };
// The one ranking every place and letter on screen is for, or null when they cover both. Of one role, or of all.
function othersBracket(view, role = null){
  const peers = SPECS.filter(s => !role || s.role === role);
  const lists = view.next.flatMap(l => l.brackets.filter(b => peers.some(s => Object.hasOwn(s.ratings?.[b] ?? {}, l.src.id))));
  const bs = new Set([...lists, ...peers.flatMap(s => placesOf(s)).map(p => p.bracket)].filter(b => state.show === "both" || b === state.show));
  return bs.size === 1 ? [...bs][0] : null;
}
const othersLabel = view => { const b = othersBracket(view), what = !lettersShown(view) ? "Creators' places" : SPECS.some(s => placesOf(s).length) ? "Letters and places" : "Letters";
  return b ? `${what}, ${rankName(b)}` : what; };
function othersHTML(s, view){
  /* One line a ranking. Which one is left out when the column's heading says it. A role's heading can say
     it too, and how long the lists are (placesHeading, which reads the whole role as this does), but a
     phone has no such heading, so there the words stay. */
  const alone = othersBracket(view), byRole = state.group === "role";
  const label = b => alone ? "" : `<i${byRole && othersBracket(view, s.role) ? ' class="inhead"' : ""}>${b === "raid" ? "Raid" : "M+"}: </i>`;
  const outOf = byRole && sameLength(SPECS.filter(x => x.role === s.role).flatMap(x => placesOf(x)));
  return ["raid", "mplus"].filter(b => state.show === "both" || b === state.show).map(b => {
    const letters = view.next.filter(l => l.brackets.includes(b) && Object.hasOwn(s.ratings?.[b] ?? {}, l.src.id)).map(({ src }) => { const t = s.ratings[b][src.id];
      return `${esc(listName(src))} ${t == null ? "TBD" : `<span class="sl" data-t="${esc(t)}">${esc(t)}</span>`}`; });
    const places = placesOf(s, b);
    const said = [...letters, ...places.map(p => `${esc(p.creator)} <b>${esc(placeWords(p))}</b>${places.length === 1 ? `<i${outOf ? ' class="inhead"' : ""}> of ${esc(p.of)}</i>` : ""}${p.older ? ' <span class="older">older</span>' : ""}`)];
    return said.length ? `<div>${label(b)}${said.map((x, i) => `<span>${x}${i < said.length - 1 ? "," : ""}</span>`).join(" ")}</div>` : "";
  }).join("") || `<span class="none">${placeLeftOut(s) ? "older place left out" : `not placed${FROZEN_FC ? "" : " yet"}`}</span>`;
}
/* The estimate as a sum: where it starts, what each kind of evidence adds, and where it ends. The terms
   are the ones the forecast itself reports (basis in render.mjs), so they add up to the score. A record
   saved by an older model reports no such terms, and keeps its one sentence. */
const TERM_NAMES = { "role average": s => `Average ${s.role === "DPS" ? "DPS spec" : s.role.toLowerCase()}`, "raid testing interest": () => "How much it is played in raid tests" };
function estimateSum(s, p){
  const terms = [], rest = [];
  // A saved forecast's reasons open with the day it was saved, which the card's total line gives.
  for(const part of (p.basis ?? "").replace(/^Saved on [^—]*— /, "").split(" · ")){
    const m = /^(.+?) ([+−-]?\d+)(?: \((.+)\))?$/.exec(part);
    if(m) terms.push({ name:TERM_NAMES[m[1]]?.(s) ?? m[1].replace(/^./, c => c.toUpperCase()), points:m[2], who:m[3] });
    else rest.push(part);
  }
  return { terms, rest };
}
const sentence = text => text.replace(/^./, c => c.toUpperCase()).replace(/\d{4}-\d\d-\d\d/g, d => fmtDate(d)).replace(/[^.!?]$/, "$&.");
function forecastCardHTML(s){
  const live = b => (s.published ?? s.consensus)?.[b];
  const one = b => {
    const p = forecastOf(s, b), now = FC_SWITCHED ? null : live(b);
    const today = now ? `today <span class="sl" data-t="${esc(now.tier)}">${esc(now.tier)}</span>` : "";
    if(!p) return `<div><h3>${BRACKET_NAMES[b]}: no read yet${today && `, ${today}`}</h3><p>${esc(NO_READ)}</p></div>`;
    const { terms, rest } = estimateSum(s, p), move = FROZEN_FC ? 0 : evidenceMove(p, live(b));
    const head = `${BRACKET_NAMES[b]} <span class="tier est" data-t="${esc(p.tier)}">${esc(p.tier)}</span> ${today}${move ? ` <span class="fcmove" data-d="${move > 0 ? "up" : "down"}">${move > 0 ? "▲ up" : "▼ down"}</span>` : ""}`;
    const row = t => `<tr><th scope="row" style="font-weight:400">${esc(t.name)}${t.who ? ` <small>${esc(t.who)}</small>` : ""}</th><td class="n" data-d="${/^\+/.test(t.points) ? "up" : /^[−-]/.test(t.points) ? "down" : ""}">${esc(t.points)}</td></tr>`;
    return `<div><h3>${head}</h3>${terms.length ? `<table class="sct"><tbody>${terms.map(row).join("")}<tr class="avgrow"><th scope="row">Our estimate${FROZEN_FC ? `, saved ${esc(FROZEN_FC.date)}` : ""}, ${esc(confidenceWords(p))}</th><td class="n">${esc(p.score)}</td></tr></tbody></table>` : `<p>${esc(p.score)} out of 100, ${esc(confidenceWords(p))}.</p>`}${rest.filter(Boolean).map(x => `<p><small>${esc(sentence(x))}</small></p>`).join("")}</div>`;
  };
  return `<div class="sc-cols" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))">${one("raid")}${one("mplus")}${PHASE.ptr ? `<div><h3>Who else has ranked it</h3>${whoRankedHTML(s)}${tuningWords(s)}</div>` : ""}</div>`;
}
function whoRankedHTML(s){
  if(!PHASE.ptr) return "";
  const lists = nextLists(), have = new Set(lists.map(l => publisherOf(l.src.id)));
  const letters = lists.flatMap(({ src, brackets }) => brackets.filter(b => s.ratings?.[b]?.[src.id] != null).map(b => { const page = listPage(src, b, s.role);
    return `<p><b>${esc(listName(src))}</b> ${BRACKET_NAMES[b]} <span class="sl" data-t="${esc(s.ratings[b][src.id])}">${esc(s.ratings[b][src.id])}</span>, <a href="${esc(safeHref(page?.url || src.url))}" target="_blank" rel="noopener">${esc(srcDate(src, b, s.role) || "its list")}</a></p>`; }));
  const many = { DPS:"DPS specs", Healer:"healers", Tank:"tanks" }[s.role] ?? "specs";
  const linked = (url, words) => url ? `<a href="${esc(safeHref(url))}" target="_blank" rel="noopener">${esc(words)}</a>` : esc(words);
  const places = (PLACES.get(`${s.class}|${s.spec}`) ?? []).map(p =>
    `<p><b>${esc(p.creator)}</b> ${esc(placeWords(p))} of ${esc(p.of)} ${esc(many)} in ${BRACKET_NAMES[p.bracket]}, ${linked(p.url, `video of ${fmtDate(p.date)}`)}${p.later ? `, ${linked(p.later.url, `newer comment ${fmtDate(p.later.date)}`)}` : ""}${p.older ? ' <span class="seasontag old">from before its latest tuning</span>' : ""}</p>`);
  const missing = TIER_SOURCES.filter(src => !isPtrSource(src.id) && !have.has(src.id)).map(src => src.name);
  return [...letters, ...places].join("") + (letters.length + places.length ? "" : `<p>No ${esc(FC_PATCH)} ranking we list ${FROZEN_FC ? `up to ${esc(fmtDate(FROZEN_FC.date))}, when our forecast was saved, places this spec` : "places this spec yet"}.</p>`)
    + (missing.length ? `<p><small>No ${esc(FC_PATCH)} list yet from ${esc(listedAnd(missing))}.</small></p>` : "");
}
/* What Blizzard's notes did to it so far. The estimate does not read them (they say what changed, not
   where a spec ends up), so they can point the other way, and the card says that where they do. */
function tuningWords(s){
  const { buffs = 0, nerfs = 0 } = s.outlook ?? {};
  if(!PHASE.ptr || FROZEN_FC || !(buffs + nerfs)) return "";
  const n = (x, word) => x ? `${x} ${word}${x === 1 ? "" : "s"}` : "", moves = ["raid", "mplus"].map(b => Math.sign(evidenceMove(forecastOf(s, b), (s.published ?? s.consensus)?.[b])));
  const against = (moves.includes(1) && nerfs > buffs) || (moves.includes(-1) && buffs > nerfs);
  return `<p><b>Blizzard's ${esc(FC_PATCH)} notes so far:</b> ${[n(buffs, "buff"), n(nerfs, "nerf")].filter(Boolean).join(" and ")}.${against ? " Our estimate points the other way. It does not count tuning lines, because they say what changed and not where the spec ends up." : ""}</p>`;
}
/* Over one role's column: whose ranking it is, or how long the lists are when several people made one,
   and of raid or M+ when the column holds both and this role only one. It speaks for the whole role,
   also while a search or a filter shows part of it, because the cells leave out what it says. */
const sameLength = ps => new Set(ps.map(p => p.creator)).size > 1 && new Set(ps.map(p => p.of)).size === 1;
function placesHeading(role, view){
  const ps = SPECS.filter(s => s.role === role).flatMap(s => placesOf(s)), who = new Set(ps.map(p => p.creator));
  const only = othersBracket(view) ? null : othersBracket(view, role);
  if(!ps.length) return only ? `All in ${rankName(only)}` : "";
  return esc(`${who.size === 1 ? [...who][0] : sameLength(ps) ? `place out of ${ps[0].of}` : `${who.size} creators`}${only ? ` in ${rankName(only)}` : ""}, ${monthDays(ps.map(p => p.date))}`);
}
/* The forecast's own source line: who has ranked the patch, for what, and which of the live table's
   sites have not. A site that is missing here is not late: nobody has published for it yet. */
function renderOthersNote(view){
  const host = document.getElementById("others-note");
  host.hidden = !view.forecast || !PHASE.ptr;
  if(host.hidden){ host.innerHTML = ""; return; }
  const by = new Map();
  for(const p of allPlaces()) by.set(p.creator, [...(by.get(p.creator) ?? []), p]);
  const roles = [["DPS", "DPS", "DPS"], ["Healer", "healer", "healers"], ["Tank", "tank", "tanks"]];
  const covered = new Set([...view.next.flatMap(l => l.brackets), ...allPlaces().map(p => p.bracket)]);
  const creators = [...by].map(([name, ps]) => {
    const count = ["raid", "mplus"].map(b => {
      const said = roles.map(([r, one, many]) => { const n = ps.filter(p => p.role === r && p.bracket === b).length; return n ? `${n} ${n === 1 ? one : many}` : ""; }).filter(Boolean);
      return said.length ? `${said.join(", ")}${covered.size > 1 ? ` in ${rankName(b)}` : ""}` : "";
    }).filter(Boolean);
    return `<span class="ow"><b>${esc(name)}</b><span class="owc"> ${esc(count.join(", "))}, ${esc(monthDays(ps.map(p => p.date)))}</span></span>`;
  });
  const lists = view.next.map(({ src, brackets }) => { const dates = (src.pages || []).filter(p => brackets.includes(p.bracket) && !p.ancillary).map(p => p.published ?? p.snapshot).filter(Boolean);
    return `<span class="ow"><b>${esc(listName(src))}</b> ${brackets.map(rankName).join(" and ")}${dates.length ? `, ${esc(monthDays(dates))}` : ""}</span>`; });
  const have = new Set(view.next.map(l => publisherOf(l.src.id)));
  const missing = TIER_SOURCES.filter(src => !isPtrSource(src.id) && !have.has(src.id)).map(src => src.name);
  // Role by role: a ranking of the raid healers says nothing of raid damage.
  const ranked = (b, r) => allPlaces().some(p => p.bracket === b && p.role === r)
    || view.next.some(({ src, brackets }) => brackets.includes(b) && SPECS.some(s => s.role === r && s.ratings?.[b]?.[src.id] != null));
  const gaps = ["raid", "mplus"].flatMap(b => { const open = roles.filter(([r]) => !ranked(b, r)); return open.length === roles.length ? [rankName(b)] : open.map(([, , many]) => `${rankName(b)} ${many}`); });
  const patch = esc(FC_PATCH), open = [gaps.slice(0, -1).join(", "), gaps.at(-1)].filter(Boolean).join(" or ");
  // A saved forecast stands beside the rankings of its own day, so "yet" would speak of today.
  const none = FROZEN_FC ? `When our forecast was saved, ${esc(fmtDate(FROZEN_FC.date))}, we had no ${patch} ranking of ${open}.` : `We have no ${patch} ranking of ${open} yet.`;
  host.innerHTML = (lists.length || creators.length
      ? `<p><b>Who has ranked ${patch}:</b> ${[...lists, ...creators].join(" ")}${creators.length && covered.size === 1 ? ` <span class="ow">All in ${rankName([...covered][0])}.</span>` : ""}</p>` : "")
    + `<p>${missing.length ? `<b>No ${patch} list yet:</b> ${esc(listedAnd(missing))}.` : ""}${gaps.length ? ` ${none}` : ""}</p>`
    + `<p class="owhy">We list rankings of at least half a role, by creators we follow for that role. Our estimate also reads opinions on single specs.</p>`;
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
