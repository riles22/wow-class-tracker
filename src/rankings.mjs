/* Who else has ranked the coming patch (owner decision 2026-12-31): the places in the forecast's
   "Ranked by others" column, in a card's "Who else has ranked it" and in Compare all.

   They come from the dated rankings in data/creator-predictions.json, each kept whole. Until then
   they came from the takes, one spec at a time, and three things went wrong. A ranking saved before
   takes carried a place never showed, so the page said nobody had ranked raid five days after
   AutomaticJak ranked its healers. A later remark on one spec took that spec out of a ranking that
   still stood. And a person who ranked a whole role showed only the specs we take opinions on.

   Display only. Nothing here reaches a score, a letter or the forecast, which reads the takes.

   A ranking counts when all of these hold:
   - it is about the open cycle: dated inside it, its rows naming the cycle's marker;
   - its panel has no `scope.keys`, which marks a panel that holds only some of the specs its author
     ranked, or a ranking inside one class: a place there would not be the place its author gave;
   - it puts at least half of the role's specs in order;
   - we follow the creator for that role: a general creator, or registered for one of its specs.
     Kiratank, followed for tanks, also ranked the damage specs, and the owner left those out. */

import { PHASES, cycleAdmits, openCycle } from "./normalize.mjs";
import { takeInBracket } from "./render.mjs";

const follows = (community, creator, role, specs) => (community?.generalCreators ?? []).some(p => p.name === creator)
  || (community?.classes ?? []).some(c => (c.creators ?? []).some(p => p.name === creator
    && specs.some(s => s.class === c.class && s.role === role && (!p.specs || p.specs.includes(s.spec)))));

/* Equal places: `first` is what the page prints ("tied 2nd"), `place` the middle of the tie, for sorting. */
function placesIn(rows, tiers) {
  let above = 0;
  return tiers.flatMap(tier => {
    const level = rows.filter(r => r.tier === tier), first = above + 1;
    above += level.length;
    return level.map(r => ({ key: r.key, url: r.url, first, tied: level.length > 1, place: first + (level.length - 1) / 2 }));
  });
}

/* Each creator's newest ranking of a role in a bracket. `until` is the day of a saved forecast, which
   stands beside the rankings we held that day: one saved later stays out, whatever its video's date, as
   the frozen record leaves it out (captureCreatorPredictions). `later` is the creator's newest word on a spec since:
   it changes no place, and the card links to it. */
export function cycleRankings({ creatorPredictions, creatorTakes, specs, community }, { phases = PHASES, until = null } = {}) {
  const marker = phases.ptr?.marker ?? null, newest = new Map();
  if (marker === null) return [];
  const cycle = openCycle(phases), specOf = new Map(specs.map(s => [`${s.class}|${s.spec}`, s]));
  const said = [...(creatorTakes?.takes ?? []), ...(creatorTakes?.metaNotes ?? [])].filter(t => !t.superseded && String(t.patchContext ?? "").includes(marker));
  for (const panel of creatorPredictions?.panels ?? []) {
    if (panel.scope.keys || !cycleAdmits(cycle, panel.date) || (until && (panel.date > until || panel.capturedAt > until))) continue;
    const tiers = panel.nativeOrder.filter(tier => !(panel.unranked ?? []).includes(tier));
    for (const bracket of panel.scope.brackets) for (const role of panel.scope.roles) {
      const rows = panel.rows.filter(r => r.bracket === bracket && specOf.get(r.key)?.role === role && tiers.includes(r.tier) && r.context.includes(marker));
      if (rows.length * 2 < specs.filter(s => s.role === role).length || !follows(community, panel.creator, role, specs)) continue;
      const id = `${panel.creator}|${bracket}|${role}`;
      if (newest.get(id)?.date > panel.date) continue; // of two on one day, the later entry stands
      newest.set(id, { creator: panel.creator, bracket, role, date: panel.date, of: rows.length, places: placesIn(rows, tiers).map(({ key, ...p }) => {
        const { class: cls, spec } = specOf.get(key);
        const since = said.filter(t => t.creator === panel.creator && t.class === cls && t.spec === spec && t.date > panel.date && takeInBracket(t, bracket))
          .sort((a, b) => b.date.localeCompare(a.date))[0];
        return { class: cls, spec, ...p, ...(since ? { later: { date: since.date, ...(since.url ? { url: since.url } : {}) } } : {}) };
      }) });
    }
  }
  return [...newest.values()];
}

/* Open-cycle lists whose places stand on a live read while the page shows no ranking of theirs that is as
   new: no panel holds the list, or one that holds only part of it. land-creators.mjs and audit-creators.mjs
   name them. A Discord list is left out, because a panel needs a public address. */
export function listsNotShown(data, phases = PHASES) {
  const marker = phases.ptr?.marker ?? null, missing = new Map();
  if (marker === null) return [];
  const shown = cycleRankings(data, { phases }), roleOf = t => data.specs.find(s => s.class === t.class && s.spec === t.spec)?.role;
  for (const t of [...(data.creatorTakes?.takes ?? []), ...(data.creatorTakes?.metaNotes ?? [])]) {
    if (!t.listPlace || t.superseded || t.via === "discord" || !String(t.patchContext ?? "").includes(marker)) continue;
    for (const bracket of ["raid", "mplus"].filter(b => takeInBracket(t, b))) {
      if (shown.some(r => r.creator === t.creator && r.bracket === bracket && r.role === roleOf(t) && r.date >= t.date)) continue;
      missing.set([t.creator, t.date, bracket, roleOf(t)].join("|"), { creator: t.creator, date: t.date, bracket, role: roleOf(t) });
    }
  }
  return [...missing.values()];
}
