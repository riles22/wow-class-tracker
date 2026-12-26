/* Pure scale-normalization and consensus math. Everything is driven by
   data/scales.json — no tier names or numeric values are hardcoded here. */

export function scoreFor(scales, scaleId, tier) {
  if (tier === null || tier === undefined || tier === "—") return null;
  const scale = scales.scales[scaleId];
  if (!scale) throw new Error(`Unknown scale "${scaleId}"`);
  const value = scale.values[tier];
  if (value === undefined) throw new Error(`Tier "${tier}" is not defined in scale "${scaleId}"`);
  return value;
}

export function consensusTier(score, scales) {
  for (const band of scales.consensus.bands) {
    if (score >= band.min) return band.tier;
  }
  return scales.consensus.bands.at(-1).tier;
}

/* A tier-list source whose letters describe a patch we are NOT running. The consensus is
   the CURRENT-patch picture (12.0.7 / Season 1), so a PTR list's letters must never be
   averaged into it — a 12.1 opinion and a 12.0.7 opinion are not two readings of one
   thing. Era-gating here rather than by omitting the source from the registry is what
   lets a PTR list still be stored in spec.ratings, shown in the 12.1 views, and consumed
   by the projection, while the live mean stays composed of live sources only.

   Consequence worth knowing: because the live source SET is unchanged by adding an
   era:"ptr" source, CONSENSUS_VERSION (render.mjs) does NOT move and no movement
   baseline is invalidated. Retyping or removing a LIVE source still does. */
/* ---- The era vocabulary, in ONE place (S2 transition scope, Phase 1) ----
   Every "which patch is live / which is PTR" literal in the pipeline reads from here,
   so the 12.1 launch and every later cycle is a config edit, not a code sweep:
     · liveSeason  — feeds the consensus rule below ("a list feeds the consensus only
                     when it describes the current live season")
     · liveLabel   — the Era toggle's live position
     · ptr         — null BETWEEN cycles (post-sunset, pre-announcement); its `marker`
                     is the exact substring that makes a metric name PTR-era and the
                     key takeEra/expertRead classify creator takes by
     · ptrSunset   — flips true at settlement (+14): PTR surfaces leave the UI while
                     the frozen forecast stays (DECISION 2/3, s2-transition-scope.md)
     · seasonOrder — the seasons this project knows, OLDEST FIRST. Until 2026-08-09 the
                     pipeline only ever tested seasons for EQUALITY, which cannot express
                     "ahead"; when Wowhead published its Season-2 lists early we needed to
                     tell "this outlet is lagging" from "this outlet is already on the next
                     patch", and those are opposite facts with opposite handling. Declared,
                     never string-compared: "s10" must not sort below "s2". The 12.2 cycle
                     appends "s3" HERE and nowhere else.
     · seasonLabels — season id -> the patch label a visitor reads. `liveLabel` must equal
                     seasonLabels[liveSeason] (pinned by test); this map exists so a column
                     of NEXT-season letters can be labelled with its own patch instead of
                     inheriting the live one.
     · livePatch   — a patch released INSIDE the live season (12.1.7 inside Season 2):
                     display-only on the page (validate.mjs also reads it, through
                     displayedLivePatch, as the feed's live patch ceiling), null until it
                     ships. See the field below. Every season
                     flip resets it to null (pinned: its `since` must postdate liveSince).
   At 12.1 launch: liveSeason -> "s2", liveLabel -> "12.1", ptr -> null (until the 12.2
   thread appears), alongside the SNAPSHOT_PHASE flip in render.mjs. */
export const PHASES = {
  liveSeason: "s2",
  liveLabel: "12.1",
  /* Season 2 flipped live 2026-08-18 (the runbook commit), and `ptr` was null from then
     until the 12.2 open commit — a null ptr hides the Era toggle, era-gates every PTR
     surface out of the page, and IS the PTR sunset (DECISION 3 as amended 2026-08-12; the
     old `ptrSunset` flag is deleted rather than flipped).
     THE 12.2 "ECLIPSE" CYCLE IS OPEN (the open commit, docs/122-ptr-cycle-runbook.md
     Phase 2; owner decisions 1 and 2 of 2026-12-01). `marker` is a frozen DATA KEY for the
     whole cycle: takes, metric names and the meta nudge match on it, so it never changes
     until the cycle closes. `label` is what the page calls the era: it carries " PTR"
     while the patch is on the PTR (build.mjs's "PTR:"/"Live:" stamp keys on that suffix)
     and drops it at launch, "12.2" (the launch label, its own runbook). Anything that
     needs the cycle's PATCH strips a trailing " PTR" first, so both forms mean 12.2: the
     build feed's ceiling for realm "ptr" entries (validate.mjs) and the frozen forecast's
     target season (snapshot.mjs predictionSeason).
     `since` is the ISO date the cycle opened: the creation date of Blizzard's first
     development-notes post for it, "Midnight: Eclipse PTR Development Notes"
     (us.forums.blizzard.com topic 2437748, post 1 created 2026-12-03T17:52Z, read live on
     2026-12-05 UTC). The forecast reads only evidence that belongs to the open cycle
     (openCycle and cycleAdmits below), and `since` is what dates that. Without it an open
     cycle admits no dated evidence at all, and a normalize test reds until it is recorded.
     At the Season 3 flip this goes back to null (liveSeason "s3", liveLabel "12.2"). */
  ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" },
  /* The date liveSeason went live (ISO). Drawer metric rows whose asOf predates it are
     measurements of the PREVIOUS season and get a visible per-row era tag, because the
     box heading names one banner over every era:"live" row — the live season's name since
     2026-09-26 ("Current numbers · Raid (Season 2)"), liveLabel's "(12.1)" before — and
     the transition window mixes S1 cuts (frozen WCL zones, held-back ceilings) with
     genuine S2 rows under it (2026-08-19 audit, B2). Update alongside liveSeason at every
     flip (the era-vocabulary pin test checks the shape). */
  liveSince: "2026-08-18",
  /* The tracked patch's display name — the masthead chip and footer read it via the
     build-time era tokens (build.mjs). It outlives `ptr` (the branding stays after the
     ptr lane sunsets), which is why it does not live inside it. It names the patch the chip
     shows: 12.1's subtitle "Curse of Ula'tek" through 12.1 and 12.1.5 (which had none of its
     own), then "Echoes of the Worldcore" from the 12.1.7 launch commit (owner decision
     2026-11-30), then "Eclipse" from the 12.2 open commit: with a cycle open the chip names
     the cycle ("12.2 PTR — ECLIPSE", owner decision 6 of 2026-12-01), so the name follows
     it. An in-season patch with no subtitle of its own leaves it unchanged. */
  patchName: "Eclipse",
  /* The patch that is live INSIDE the live season, when it is not the season's opening
     patch: `{ label, since }` (since = the ISO date it went live), null until then. Added
     2026-09-25 for 12.1.5, which is a mid-season patch within Season 2, not a new season;
     it read 12.1.5 from 2026-10-13 and 12.1.7 from 2026-12-01 (each set by that patch's
     launch commit). DISPLAY-ONLY on the page, and deliberately narrow. Exactly three build-time era tokens
     read it (build.mjs `eraTokensFor`): the masthead chip, its phone form and the "Live:"
     stamp. Nothing that names DATA reads it: the baseline line, the column qualifiers, lag
     chips and frozen-lane text stay on liveLabel, and the drawer headings ("Current numbers
     · Raid (Season 2)", "Live Season 2 tuning") name the season (seasonOrder), because all
     of them describe Season 2 data, which a mid-season patch does not restart. The payload
     strips it too (render.mjs `meta.phases`), so no client-side prose can start reading it
     by accident. That is why liveLabel, seasonLabels.s2 and LIVE_LEADERBOARDS.label
     (wcl-live.mjs) never move within a season. Off the page two checks read it, and
     neither changes a rendered value: validate.mjs bounds the build feed's live entries by
     the patch the page shows as live (displayedLivePatch below — this field, else
     liveLabel, outside a launched cycle), so a live entry may name the patch it holds, and
     check-refresh's label-flip gate below. `since` is the one recorded launch date; the Bloodmallet
     adoption rule (refresh-metrics skill) and the creator-take framing rule (watch-creators
     skill) read it, keyed on the LATER of `since` and LABEL_FLIP_DUE below once that date has
     passed, so the next in-season patch's recorded release date takes over on its day, before
     its launch commit moves `since`. */
  livePatch: { label: "12.1.7", since: "2026-12-01" },
  /* "s3" (12.2, Midnight "Eclipse") was appended on 2026-12-01, ahead of the 12.2 cycle
     and of the season itself: liveSeason stays "s2". It has to exist before either. An
     outlet that publishes its Season 3 lists early can only be recorded as ahead
     (`seasonVerified: "s3"`) once the id is declared, and validation rejects it otherwise;
     Wowhead published Season 2 nine days early. And the 12.2 forecast's target season
     (snapshot.mjs predictionSeason) is found by its label here. */
  seasonOrder: ["s1", "s2", "s3"],
  seasonLabels: { s1: "12.0.7", s2: "12.1", s3: "12.2" },
};

/* WHAT BLIZZARD HAS SAID ABOUT THE PATCH AND SEASON TO COME (2026-12-25, owner order). The one
   reviewed place for it. The home page's forecast section prints these facts (build.mjs
   forecastSummaryHTML) and the label gate below takes its patch and date from here, so the
   page and the alarm cannot name different days. Copied from official posts, never from
   memory, and read again on both pages on 2026-12-25:
   · release: the likely US date. `mayMove` stays true until Blizzard confirms the day.
     `said` is the day Blizzard named it, in the post at `source`.
   · seasonStart: the new season's opening day, null until Blizzard dates it.
   · dungeons, raid: the first 12.2 development notes (`contentSource`, post 1 of 2026-12-03),
     spelled as there. data/ptr-builds.json keeps them in that entry's "Non-class" line.
   The section prints them only while the open cycle is this patch's. */
export const NEXT_PATCH = {
  patch: "12.2",
  release: "2027-02-16", mayMove: true,
  said: "2026-12-14", source: "https://worldofwarcraft.blizzard.com/en-us/news/24317870",
  seasonStart: null,
  dungeons: ["Thraegar’s Stand", "The Underrot", "Iron Docks", "Sanguine Depths", "The Stonecore",
    "Uldaman: Legacy of Tyr", "Magisters’ Terrace", "Maisara Cavern"],
  raid: { name: "The Worldcore", bosses: 8 },
  contentSource: "https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748",
};

/* The label-flip heartbeat gate (12.1.5 owner decision 6). The same shape as
   PHASE_FLIP_DUE in render.mjs: a dated owner action that nothing else would notice being
   missed. If 12.1.5 ships and PHASES.livePatch is never set, the chip keeps announcing
   "12.1" under a patch that has moved on, and no gate, test or data check objects.
   `check-refresh --age` reports `live-patch-label` from LABEL_FLIP_DUE onwards (that date
   INCLUSIVE) while the live patch the page names (displayedLivePatch below) is still OLDER
   than LABEL_FLIP_EXPECTED.
   INERT while LABEL_FLIP_DUE is null. OWNER ACTION: when Blizzard announces the release
   date, or moves it, set NEXT_PATCH.release above. It is then the recorded release date: the
   violation text calls it that, and the Bloodmallet hold keys on it until livePatch.since
   exists. The gate asks "older", not "different", so it stays silent once the chip reaches
   12.1.5, at a later in-season patch and after the next season flip (livePatch back to
   null, liveLabel moved on); nothing needs retiring (check-refresh.mjs `labelFlipViolation`).
   Recorded 2026-10-06: Blizzard's own announcement of 2026-09-29 ("Midnight's 12.1.5
   Content Update Arrives October 13", us.forums.blizzard.com topic 2366151) dates the US
   release October 13. EU realms follow on October 14; the gate keys on the US date.
   Re-armed 2026-11-29 for 12.1.7 (owner decision that day): Blizzard's own announcement of
   2026-11-17 ("Midnight: Echoes of the Worldcore Arrives on December 1", us.forums.blizzard.com
   topic 2419657; its article adds "with regional maintenance") dates the release
   December 1. The 12.1.7 launch commit set livePatch to 12.1.7 on that day
   (docs/1217-launch-runbook.md).
   Re-armed 2026-12-25 for 12.2 (owner order that day), on the likely date NEXT_PATCH records.
   The 12.2 launch label quiets it (docs/s3-flip-runbook.md step 8). */
export const LABEL_FLIP_EXPECTED = NEXT_PATCH.patch;
export const LABEL_FLIP_DUE = NEXT_PATCH.release;

/* The patch the page shows as live. When the masthead stamp reads "Live:" (build.mjs
   eraTokensFor) it is the patch that stamp names: a cycle's label once it has dropped
   " PTR" at launch — the 2026-08-11..18 window ran `ptr.label: "12.1"` while liveLabel was
   still "12.0.7" (24532b5) — else livePatch, else liveLabel. While a cycle is on the PTR the
   stamp reads "PTR:" and names the cycle instead; the live patch is then livePatch, else
   liveLabel, which the chip no longer shows. The label falls back to the marker exactly as
   validate.mjs's cycle patch does, so a missing label reads as still on the PTR. validate.mjs
   bounds the build feed's live entries by this; a build test holds it in step with the
   stamp. */
export function displayedLivePatch(phases = PHASES) {
  const label = phases.ptr ? String(phases.ptr.label ?? phases.ptr.marker ?? "") : null;
  if (label != null && !label.includes("PTR")) return label;
  return phases.livePatch?.label ?? phases.liveLabel;
}

/* THE OPEN PTR CYCLE, as the forecast reads it (2026-12-01, audit 2026-10-04 F8).
   Until this existed, setting PHASES.ptr re-armed the forecast machinery on whatever PTR
   evidence the data files still held. Simulated for 12.2 on 2026-12-01: 29 of 80 forecast
   cells left the live consensus letter with no 12.2 evidence anywhere, moved by 12.1
   writeups, Dummy Dome rows dated 2026-08-10, a tally over the 12.1 build feed and meta
   reads from the 12.1 cycle. Each of those inputs now answers to the cycle that is open.

   Null between cycles. Otherwise:
   · marker: the cycle's frozen data key ("12.2 PTR"). Metric names and creator-take
             framing carry it, which is what already scopes those two lanes.
   · patch:  the cycle's patch ("12.2"): the label with a trailing " PTR" stripped, the
             same reading validate.mjs and snapshot.mjs predictionSeason use, so it holds
             after launch drops the suffix. Feed entries are matched on it.
   · since:  PHASES.ptr.since when it is a real ISO date, else null. */
const CYCLE_DATE = /^\d{4}-\d{2}-\d{2}$/;
export function openCycle(phases = PHASES) {
  const ptr = phases?.ptr;
  if (!ptr) return null;
  const since = typeof ptr.since === "string" && CYCLE_DATE.test(ptr.since) &&
    !Number.isNaN(Date.parse(`${ptr.since}T00:00:00Z`)) ? ptr.since : null;
  return {
    marker: ptr.marker ?? null,
    patch: String(ptr.label ?? ptr.marker ?? "").replace(/\s+PTR$/i, ""),
    since
  };
}

/* Does a dated piece of PTR evidence belong to this cycle? Two rules, and they point
   opposite ways on purpose:
   · no cycle (null): everything is admitted. Between cycles nothing is scoped, so the
     page and every stored snapshot keep the values they have always had.
   · a cycle is open: only a date on or after `since` is admitted. A cycle with no `since`
     and a piece of evidence with no date both FAIL CLOSED, because the alternative is the
     defect this replaces: a closed cycle's evidence read as the open one's. */
export const cycleAdmits = (cycle, date) =>
  cycle == null ||
  (cycle.since != null && typeof date === "string" && date.slice(0, 10) >= cycle.since);

export const isLiveEra = source => (source.era ?? "live") === "live";
/* Position of a season on the declared timeline; null when the id is unknown. */
export const seasonRank = (season, order = PHASES.seasonOrder) => {
  const i = (order ?? []).indexOf(season);
  return i === -1 ? null : i;
};

/* The PTR-era tier lists, in registry order.
   NOTE (2026-08-09): this is NO LONGER the projection's input set — use
   nextPatchTierSources below, which also admits a LIVE-era outlet that has published the
   next season early. Kept because "which sources carry era:ptr" is still a real question
   (the 12.0.7-only view, the registry's own bookkeeping). */
export const ptrTierSources = sources =>
  (sources ?? []).filter(s => s.kind === "tier-list" && !isLiveEra(s));

/* The season a LIVE-era source has moved ahead to for this bracket, or null.
   This is the mechanism that let Wowhead's early Season-2 lists reach the 12.1 forecast
   without the `era: "ptr"` retype — which was measured to null 80 of 80 consensus cells
   at the phase flip, because consensusFor drops non-live era BEFORE the season test.
   Keying on the SEASON instead means the same source re-enters the consensus and leaves
   the forecast term automatically when liveSeason advances: no owner action, no
   oscillating registry field.

   Three deliberate refusals:
   · a bracket whose pages carry seasonVerified on SOME pages and not others THROWS.
     `seasonVerified` is agent-writable (nightly.yml's Gate 0 allowlist), and treating a
     half-labelled bracket as "not ahead" would make one unwritten field a silent switch
     over 27-46% of every raid forecast. Absent on ALL pages is different and fine — it
     means "never checked", which the consensus rule already reads as current.
   · a bracket split ACROSS seasons (some pages s1, some s2 — an outlet mid-rebuild)
     returns null, so the source goes dark for that bracket: out of the consensus by
     sourceSeasonOk and out of the forecast by this. Never mix two seasons in one term.
   · an unknown season id throws rather than sorting last.
   `ancillary: true` pages are excluded from the page set here exactly as in
   sourceSeasonOk below (2026-08-19 audit, C1) — the two must read the SAME set or the
   structural consensus/forecast mutual exclusion breaks. */
export function aheadSeasonFor(source, bracket = null, liveSeason = PHASES.liveSeason, order = PHASES.seasonOrder) {
  if (source?.kind !== "tier-list" || !isLiveEra(source)) return null;
  const pages = (source.pages ?? []).filter(pg => !pg.ancillary && (bracket == null || pg.bracket === bracket));
  if (!pages.length) return null;
  const labelled = pages.filter(pg => pg.seasonVerified != null);
  if (!labelled.length) return null;
  if (labelled.length !== pages.length) {
    throw new Error(`sources.json: source "${source.id}" bracket "${bracket ?? "*"}" mixes season-verified and unverified pages — record seasonVerified on every page of a bracket, or none`);
  }
  const seasons = [...new Set(labelled.map(pg => pg.seasonVerified))];
  if (seasons.length !== 1) return null;
  const rank = seasonRank(seasons[0], order), live = seasonRank(liveSeason, order);
  if (rank == null) throw new Error(`sources.json: source "${source.id}" verifies unknown season "${seasons[0]}" — add it to PHASES.seasonOrder`);
  if (live == null) throw new Error(`PHASES.liveSeason "${liveSeason}" is not in PHASES.seasonOrder`);
  return rank > live ? seasons[0] : null;
}

/* Every external NEXT-PATCH letter opinion for this bracket: a dedicated era:"ptr" list,
   or a live outlet that has already published the next season. This is projectionFor's
   input set. Mutual exclusion with the consensus is structural, not enforced:
   aheadSeasonFor can only return a season when every page of the bracket verifies
   something other than liveSeason, which is exactly what makes sourceSeasonOk false. */
export const nextPatchTierSources = (sources, bracket = null, liveSeason = PHASES.liveSeason) =>
  (sources ?? []).filter(s => s.kind === "tier-list" &&
    (!isLiveEra(s) || aheadSeasonFor(s, bracket, liveSeason) != null));

/* ratingsBySource: e.g. { icyveins: "A", method: "S" }
   sources: the registry from data/sources.json (only LIVE-era kind === "tier-list"
   entries count — see isLiveEra above)
   Returns null when no source has rated the spec in this bracket. */
/* A source's pages record which SEASON the page actually described at refresh
   (`seasonVerified: "s1"|"s2"` — written by the era-verify step; absent = never
   checked, treated as current). The rule is permanent, not a transition mode: a list
   feeds the consensus only when it describes the current live season. Mid-transition
   that shrinks the consensus to the outlets that have flipped ("consensus of 2") and
   it recovers by itself as pages update — and it equally keeps an outlet that flips
   EARLY out of the pre-launch consensus, in both cases because averaging two seasons
   into one number is the lie this column must never tell (DECISION 1).

   Pages marked `ancillary: true` (survivability and Heroic rankings —
   inputs to drawer metrics, never to the letter consensus) are
   OUTSIDE this gate and outside aheadSeasonFor's page set (2026-08-19 audit, C1). The
   season test exists so the consensus never averages two seasons; a page that feeds no
   letters into the mean cannot cause that lie, but at the S2 transition Archon's retired
   S1 per-dungeon page — un-reverifiable upstream while its S2 raid parses were zero —
   was keeping the outlet's fully S2-verified M+ tier lists dark for weeks. The flag is
   registry structure (Gate-0 protected, human-reviewed); era-verify keeps writing
   seasonVerified on ancillary pages for the record, it just no longer gates letters. */
export const sourceSeasonOk = (source, bracket, liveSeason = PHASES.liveSeason) =>
  !(source.pages ?? []).some(pg =>
    !pg.ancillary &&
    (bracket == null || pg.bracket === bracket) &&
    pg.seasonVerified != null && pg.seasonVerified !== liveSeason);

/* The final letters a source published about the CURRENT live season, for one spec+bracket,
   read out of data/season-final.json. Shape: { [sourceId]: { tier, frozenAt } }.
   Keyed by season on purpose — see the frozen lane in consensusFor. */
export function frozenLettersFor(seasonFinal, specKey, bracket, liveSeason = PHASES.liveSeason) {
  const bySource = seasonFinal?.[liveSeason];
  if (!bySource) return null;
  const out = {};
  for (const [sourceId, brackets] of Object.entries(bySource)) {
    const rec = brackets?.[bracket];
    const tier = rec?.letters?.[specKey];
    if (tier === undefined) continue;
    out[sourceId] = { tier, frozenAt: rec.frozenAt ?? null };
  }
  return Object.keys(out).length ? out : null;
}

export function consensusFor(ratingsBySource, sources, scales, bracket = null, liveSeason = PHASES.liveSeason, frozenBySource = null) {
  const perSource = [];
  for (const source of sources) {
    if (source.kind !== "tier-list" || !isLiveEra(source)) continue;
    /* THE FROZEN LANE (2026-08-09, owner decision). A live outlet that has moved to the
       next season stops describing the patch we are running, so its CURRENT letters must
       not be averaged in — that rule is unchanged. But dropping it outright shrinks the
       mean's composition, which publishes as spec movement nobody wrote (16 cells the
       night Wowhead flipped) and, if every outlet flips before the phase flip, blanks the
       column entirely (measured: 80 of 80 cells null). So we substitute the last letters
       that outlet DID publish about this season, tagged so no surface can imply it
       re-rated anything. Cost measured at Wowhead's own rate of S1 change: 0.24 letters
       of 80 over the nine days to the flip.
       The lookup is keyed by season, which is what makes the cutover free: advance
       liveSeason and seasonFinal[liveSeason] is simply absent, so the lane goes cold with
       no flag, no date and no owner action. */
    const live = sourceSeasonOk(source, bracket, liveSeason);
    let tier = null, frozenAt = null;
    if (live) {
      tier = ratingsBySource?.[source.id] ?? null;
    } else {
      const frozen = frozenBySource?.[source.id];
      if (!frozen) continue;
      tier = frozen.tier ?? null;
      frozenAt = frozen.frozenAt ?? null;
    }
    const score = scoreFor(scales, source.scale, tier);
    if (score === null) continue;
    perSource.push({
      source: source.id, label: source.name, tier, score,
      ...(live ? {} : { lane: "frozen", frozenAsOf: frozenAt })
    });
  }
  return consensusFromVotes(perSource, scales);
}

/* The letter comes from the exact mean, so the printed score must not round up into the next
   band: 57.5 is a B, and printing 58 put "B 58" beside "A from 58 up" (and made a forecast
   with no evidence of its own read B→A). At a band edge the score steps down instead. */
export function shownScore(mean, scales) {
  const rounded = Math.round(mean);
  return consensusTier(rounded, scales) === consensusTier(mean, scales) ? rounded : Math.floor(mean);
}

/* A saved snapshot's score by the same rule. Those recorded before 2026-12-15 hold the plain
   rounded number, and reading it as saved would show a 1-point drop nobody caused. */
export function savedScore(entry, bracket, scales) {
  const score = entry?.scores?.[bracket], tier = entry?.consensus?.[bracket];
  return Number.isFinite(score) && tier != null && consensusTier(score, scales) !== tier
    && consensusTier(score - 1, scales) === tier ? score - 1 : score;
}

// Both published and optional filtered consensus use the same unrounded mean.
export function consensusFromVotes(perSource, scales) {
  if (perSource.length === 0) return null;

  const mean = perSource.reduce((sum, p) => sum + p.score, 0) / perSource.length;
  const spread = Math.max(...perSource.map(p => p.score)) - Math.min(...perSource.map(p => p.score));
  return {
    tier: consensusTier(mean, scales),
    score: shownScore(mean, scales),
    spread,
    diverges: perSource.length > 1 && spread >= scales.consensus.spreadThreshold,
    frozenCount: perSource.filter(p => p.lane === "frozen").length,
    perSource
  };
}
