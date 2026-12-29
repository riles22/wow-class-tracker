/* Data validation: every rule the build depends on. Returns a list of
   human-readable errors; the build aborts if any are present. */

import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { aheadSeasonFor, consensusFor, consensusTier, displayedLivePatch, frozenLettersFor, isLiveEra, openCycle, PHASES, scoreFor, sourceSeasonOk } from "./normalize.mjs";
import { specBuildChanges, BUILD_REALMS, buildRealmOf, PATCH_VERSION, comparePatchVersions, SNAPSHOT_PHASE, UNPUBLISHED_MODELS } from "./render.mjs";
import { validateOfficialNotes } from "./official-notes.mjs";
import { validateWclCoverage } from "./wcl-coverage.mjs";
import { LIVE_LEADERBOARDS, firstWeeksProblem, leaderboardNameRegex } from "./wcl-live.mjs";
import { validateSourcePredictions } from "./source-predictions.mjs";
import { validateCreatorPredictions } from "./creator-predictions.mjs";
import { latestVideo } from "./opinions.mjs";

const ROLES = new Set(["DPS", "Healer", "Tank"]);
const BRACKETS = new Set(["raid", "mplus"]);
const VERDICTS = new Set(["Positive", "Mixed", "Negative"]);

/* A creator's name, credential, `latest` and server role are printed in the spec cards. Six bios
   carried our own working notes there, four of them naming the owner (audit 2026-12-25). Such a
   remark goes in `scopeNote` or `laneNote`: publicationPayload drops every field ending in "Note".
   Only the printed part of `latest` is read. The nightly may change no other field but verifiedDate,
   so a remark it could only move elsewhere would cost the whole night. */
const WORKING_WORDS = /\bRiley\b|\bowner[- ](?:confirmed|approved|decision|decided)\b|\bscoped?\b|\bdouble-count|\bregistry\b|\bregistered (?:under|in)\b|\bexpert lane\b|\btranscribable\b|\bdistillable\b|\btranscript lane\b|\bverifiedDate\b|\b[\w-]+\.json\b/i;
const workingWord = creator => [creator.name, creator.credential, latestVideo(creator.latest), creator.discordMark?.role]
  .map(text => WORKING_WORDS.exec(text ?? "")?.[0]).find(Boolean);
const NOTE_ELSEWHERE = "leave it out, or in a local run move it to scopeNote or laneNote, which no page shows (the nightly may change only latest and verifiedDate)";

/* A spoken tier has no direction of its own, so the word comes from the place in that creator's own
   list (owner decision 2026-12-25; watch-creators, "A spoken tier"). `place` is the spec's place among
   the `of` specs ranked, the mean place where a tier holds several. Top third 1, bottom third -1. */
export const listThird = ({ place, of }) => (place - 0.5) * 3 < of ? 1 : (place - 0.5) * 3 > 2 * of ? -1 : 0;
export const LIST_WORDS = { takes: { 1: "buff", 0: "neutral", "-1": "nerf" }, metaNotes: { 1: "positive", 0: "neutral", "-1": "negative" } };

/* Writeups that predate the ptr.asOf requirement (2026-07-26). Every one of these was
   distilled without recording when its source actually said it, and the date is no longer
   recoverable: 14 cite a Wowhead class preview whose article date nobody wrote down, 3 cite
   unlinkable Discord/guide-author posts, and hard rule 1 forbids filling any of it in from
   memory. So they are grandfathered rather than back-dated with a guess.

   THIS LIST MAY ONLY SHRINK. Removing a name is how a writeup gets a real date — either
   because someone supplied the source's date, or because the writeup was rewritten from a
   fresh, dated read. Never add to it: a new undated writeup is exactly what the gate exists
   to stop.

   EMPTY SINCE THE 12.2 OPEN COMMIT (2026-12-04). It held 19 specs, every one a 12.1
   writeup; that commit archived all of them, undated ones included, verbatim to
   data/ptr-writeups/12.1.json and set each spec.ptr to null. A name left here would have
   exempted that spec's FIRST 12.2 writeup from the date, and an undated writeup is outside
   the cycle's window (normalize.mjs cycleAdmits), so the drawer would show a read the
   forecast silently ignores. Every writeup now carries ptr.asOf. */
const UNDATED_WRITEUPS = new Set([]);
const KINDS = new Set(["tier-list", "metrics", "notes-feed", "reference", "community"]);
/* Fight-profile sources whose charts publish a sim tier, and which must therefore RECORD it
   on every profile — see the two checks further down (the per-spec requirement and the pool
   uniformity guard). Per-source rather than blanket-required because "publishes no tier" is
   a legitimate shape for some future source; admitting one is then a one-line reviewed edit
   here rather than a silent exemption. */
const SIM_TIER_REQUIRED = new Set(["bloodmallet"]);
/* Build-feed entries dated on or after this must RECORD their realm ("live" | "ptr") —
   see buildRealmOf in render.mjs (2026-09-26). The same shape as SIM_TIER_REQUIRED: the
   field existed in spirit long before anything required it, and until it is required a
   new entry can simply omit it and fall back to the kind-based guess that misfiled six
   entries. Keyed on the entry's date so the rule binds every new entry without rewriting
   history: older entries keep the kind default, which is correct for all of them now that
   the six misfiled ones carry an explicit realm. An explicit field, not a date rule, is the
   fix on purpose — a liveSince rule would misfile the 08-15 live tuning post (dated three
   days before liveSince), and a rule keyed on the patch-notes date breaks at the next PTR
   cycle, when PTR builds and live tuning arrive in the same weeks.
   The value is the LANDING date, and this constant is its only home: tests import it and
   the prose names the constant rather than restating the date. If entries logged before
   this landed are dated on or after it, they need their realm backfilled (or the date
   moved here) in the same change. Validation cannot see the other failure: a live kind
   "build" post (a "Class Tuning Incoming" pass) dated BEFORE the cutoff and logged without
   a realm passes, falls back to the kind default and lands in the drawer's PTR lane — and,
   while it is the newest entry, flips the masthead stamp to "Latest PTR build:" (the stamp
   reads the newest entry's resolved realm, META.latestBuildRealm). So any merge or backfill
   that adds entries dated before the cutoff must add their realm by hand. */
export const BUILD_REALM_REQUIRED_FROM = "2026-09-26";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
// Creator-take URLs come from an autonomous nightly pipeline over untrusted transcripts —
// beyond https-only they must point at a host the pipeline actually cites.
/* kalamazi.gg: a specialist creator's own written guide site, the linkable form of an
   author already tracked as a Warlock video authority. Added to TAKE_HOSTS rather than
   WRITEUP_HOSTS only — its pages are guides (tier sets, hero-talent choice, per-boss spec
   recommendations), not patch verdicts, so they may source a take but must not be turned
   into a `ptr` writeup. Reviewed + approved by Riley 2026-08-10, who pointed at the site.
   Currency was verified rather than assumed: all three Warlock tier-set texts on the site
   match this repo's stored Season 2 sets exactly, including Demonology's corrected
   250%/225% from the 2026-07-31 build, and JSON-LD dateModified was same-day. */
/* wingsisup.com: same shape as kalamazi.gg above and added for the same reason — the written
   guide site of an already-registered specialist (Ellesmere, Holy Paladin), whose /quickview
   page moved from the 12.0.5 build to a Midnight Season 2 one. TAKE_HOSTS only, NOT
   WRITEUP_HOSTS: it is a build/rotation guide, not a patch verdict. It was already trusted in
   SITE_HOSTS as a Paladin community link. Reviewed + approved by Riley 2026-08-10, who pointed
   at the page. Currency verified rather than assumed: the page carries no date of any kind (no
   Last-Modified, no JSON-LD), so it was cross-checked instead — its build images are named
   quickview-build-12_1-{mplus,raid}.png, and its tier-set commentary (Infusion of Light on
   Flash of Light inside Virtue windows; Holy Light weaving to regenerate procs) is coherent
   only against this repo's stored Season 2 Holy Paladin set. */
const TAKE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "hackmd.io", "wowhead.com", "www.wowhead.com",
  "kalamazi.gg", "www.kalamazi.gg", "wingsisup.com"]);
// Same principle extended repo-wide (2026-07-18 portfolio audit): every URL field the
// nightly agent can write is pinned to hosts a human approved here. validate.mjs is
// code — the nightly cannot publish changes to it — so widening a list is inherently
// a reviewed edit. New legit host → the run fails red → add it here with eyes on it.
const BLIZZARD_FORUM_HOSTS = new Set(["us.forums.blizzard.com", "eu.forums.blizzard.com"]);
// PTR writeup provenance: theorycrafter platforms + the ecosystem's known guide/sim/log sites.
const WRITEUP_HOSTS = new Set([...TAKE_HOSTS, ...BLIZZARD_FORUM_HOSTS,
  "icy-veins.com", "www.icy-veins.com", "method.gg", "www.method.gg",
  "questionablyepic.com", "www.questionablyepic.com", "bloodmallet.com",
  "simulationcraft.org", "www.simulationcraft.org", "raidbots.com", "www.raidbots.com",
  "liquidarmory.com", "www.liquidarmory.com", "archon.gg", "www.archon.gg",
  "raider.io", "murlok.io", "mythicstats.com", "wowmeta.com",
  "warcraftlogs.com", "www.warcraftlogs.com",
  /* Long-form theorycrafter guides published as public Google Docs rather than on a guide
     site — e.g. Kyrasis' "[12.1] Advanced Blood DK Guide for M+" (Death's Advance), which is
     the linkable form of an author we otherwise cite only as an unlinkable Discord post.
     Reviewed + approved by Riley 2026-08-09. Writeup/creator provenance ONLY: deliberately
     not added to TAKE_HOSTS, so the nightly's transcript pipeline cannot cite a doc. */
  "docs.google.com",
]);
const DISCORD_HOSTS = new Set(["discord.gg", "discord.com", "www.discord.com"]);
// Creator channel/author pages: video platforms + guide sites that carry bylines.
const CREATOR_HOSTS = new Set([...WRITEUP_HOSTS, "twitch.tv", "www.twitch.tv"]);
/* Class community sites — the last agent-writable URL field that was https-only but not
   host-allowlisted, contradicting CLAUDE.md's "host allowlists on every agent-writable URL
   field" (audit 2026-07-24, S2). Seeded from the eight hosts already in use, so it lands
   green; a new legitimate community site fails the run red and is added here as a reviewed
   edit, exactly like every other allowlist in this file. */
const SITE_HOSTS = new Set([
  // azortharion.com added 2026-07-31: the Hunter sims site, requested by the owner while
  // pasting Trueshot Lodge content. Azortharion is already a registered whole-class Hunter
  // creator (community.json) and his HackMD is already a site here.
  // kalamazi.gg added 2026-08-10: the Warlock guide site of an already-registered
  // whole-class Warlock creator, pointed at by the owner. Same shape as azortharion.com
  // above — a tracked creator's own written guide hub.
  "azortharion.com", "docs.google.com", "github.com", "hackmd.io", "kalamazi.gg",
  "www.kalamazi.gg", "spiritbloom.pro",
  "warcraftpriests.github.io", "wingsisup.com", "www.dreamgrove.gg", "www.peakofserenity.com"
]);
const WOWHEAD_HOSTS = new Set(["wowhead.com", "www.wowhead.com"]);
const ICYVEINS_HOSTS = new Set(["icy-veins.com", "www.icy-veins.com"]);
const httpsUrl = v => { try { return new URL(v).protocol === "https:"; } catch { return false; } };
// Shape-valid ≠ real: "2026-99-99" matches the regex but is not a date. Round-trip
// through Date.UTC so month/day overflow is rejected instead of silently normalized.
const isRealDate = v => {
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

/* opts.fullRoster: enforce the real 40-spec Midnight roster — used by the CLI, the build,
   and the apply-* merge scripts (which operate on the repo's real data), but not by unit
   fixtures, which validate small synthetic datasets. */
export function validateData({ specs, sources, scales, community, ptrBuilds, creatorTakes, historySnapshots, pendingTranscripts, seasonFinal, frozenForecast, officialNotes, wclCoverage, sourcePredictions, creatorPredictions, knownBugs = null }, opts = {}) {
  const errors = [];
  // Every date in the data is a claim about when something was fetched or published —
  // none may sit in the future. +1 day of skew allowed: a nightly UTC run can honestly
  // stamp "tomorrow" relative to a validator still on the previous local day.
  const today = opts.now ?? new Date().toISOString().slice(0, 10);
  const maxDate = new Date(new Date(today + "T00:00:00Z").getTime() + 86400000).toISOString().slice(0, 10);
  errors.push(...validateOfficialNotes(officialNotes, { specs, ptrBuilds, now: Date.parse(maxDate + "T23:59:59Z") }));
  errors.push(...validateWclCoverage(wclCoverage, { specs, now: opts.now ? Date.parse(maxDate + "T23:59:59Z") : Date.now() }));
  errors.push(...validateSourcePredictions(sourcePredictions, { frozenForecast }));
  errors.push(...validateCreatorPredictions(creatorPredictions, { specs, community, now: maxDate }));
  const isoOk = (v, what) => {
    if (v == null) return;
    if (!ISO_DATE.test(v)) { errors.push(`${what} must be YYYY-MM-DD, got "${v}"`); return; }
    if (!isRealDate(v)) { errors.push(`${what} is not a real calendar date, got "${v}"`); return; }
    if (v > maxDate) errors.push(`${what} is future-dated ("${v}", allowed through ${maxDate}) — data can't be newer than now`);
  };
  const urlOk = (v, what) => { if (v != null && !httpsUrl(v)) errors.push(`${what} must be a valid https:// URL, got "${v}"`); };
  // Host pinning on top of urlOk — fires only on parseable https URLs, so a value
  // that is broken outright gets one error (urlOk's), not two.
  const hostOk = (v, hosts, what) => { if (v != null && httpsUrl(v) && !hosts.has(new URL(v).host)) errors.push(`${what} host "${new URL(v).host}" is not in the approved host allowlist`); };

  if (opts.fullRoster) {
    if (specs.length !== 40) errors.push(`specs.json: Midnight roster must be exactly 40 specs (got ${specs.length})`);
    if (!specs.some(s => s.class === "Demon Hunter" && s.spec === "Devourer")) {
      errors.push("specs.json: Midnight roster must include Demon Hunter / Devourer");
    }
  }

  // --- scales ---
  const bands = scales?.consensus?.bands;
  if (!Array.isArray(bands) || bands.length === 0) {
    errors.push("scales.json: consensus.bands must be a non-empty array");
  } else {
    for (let i = 1; i < bands.length; i++) {
      if (bands[i].min >= bands[i - 1].min) {
        errors.push(`scales.json: consensus.bands must be sorted by descending min (band ${i})`);
      }
    }
    if (bands.at(-1).min !== 0) errors.push("scales.json: last consensus band must have min 0");
  }
  for (const id of scales?.consensus?.twoReadSources ?? []) {
    if (!sources.some(s => s.id === id && s.kind === "tier-list")) errors.push(`scales.json: consensus.twoReadSources names "${id}", which is not a tier-list source`);
  }
  if (typeof scales?.consensus?.spreadThreshold !== "number") {
    errors.push("scales.json: consensus.spreadThreshold must be a number");
  }
  for (const [scaleId, scale] of Object.entries(scales?.scales ?? {})) {
    if (!Array.isArray(scale.tiers) || scale.tiers.length === 0) {
      errors.push(`scales.json: scale "${scaleId}" must define a non-empty tiers array`);
      continue;
    }
    for (const tier of scale.tiers) {
      if (typeof scale.values?.[tier] !== "number") {
        errors.push(`scales.json: scale "${scaleId}" tier "${tier}" has no numeric value`);
      }
    }
  }

  // The live Warcraft Logs recipe is code, but its dated low minimums are typed by hand at a
  // season switch, so a malformed entry is refused here, where every build and gate looks.
  const earlyProblem = firstWeeksProblem();
  if (earlyProblem) errors.push(`wcl-live.mjs: ${earlyProblem}. Until it is fixed the normal minimums apply`);

  // --- sources ---
  const tierSources = new Map();
  const liveTierSources = new Set();
  const allSources = new Set();
  for (const source of sources) {
    if (!source.id || !source.name) errors.push(`sources.json: source missing id or name (${JSON.stringify(source.id)})`);
    if (allSources.has(source.id)) errors.push(`sources.json: duplicate source id "${source.id}"`);
    allSources.add(source.id);
    if (!KINDS.has(source.kind)) errors.push(`sources.json: source "${source.id}" has unknown kind "${source.kind}"`);
    urlOk(source.url, `sources.json: source "${source.id}" url`);
    /* `summary` is READER copy and `methodology` is not (2026-08-08). Seventeen methodology
       strings totalling ~5,900 chars existed and only FOUR ever reached even a tooltip; the
       other thirteen — every tier list, plus Warcraft Logs, Murlok, Robydoby, WoWMeta,
       Mythicstats and SimulationCraft — reached no surface at all. They could not simply be
       shown either: they have accreted maintenance narrative (the warcraftlogs one carries
       "an earlier note here claiming PTR zones are HTML-only was wrong and is corrected"),
       which is exactly right for a maintainer and useless to a visitor.
       So: every source states, in one short sentence a reader can act on, what its number or
       letter MEANS. Required, because a source whose meaning is not stated is a source the
       page is asking people to trust blindly. Length-capped so it cannot drift back into a
       changelog. */
    if (typeof source.summary !== "string" || !source.summary.trim()) {
      errors.push(`sources.json: source "${source.id}" needs a short reader-facing summary — one sentence on what its number or letter MEANS (methodology is maintainer prose and is not shown)`);
    } else if (source.summary.length > 260) {
      errors.push(`sources.json: source "${source.id}" summary is ${source.summary.length} chars — cap is 260; the long-form belongs in methodology`);
    }
    for (const page of source.pages ?? []) {
      urlOk(page.url, `sources.json: source "${source.id}" page url`);
      isoOk(page.snapshot, `sources.json: source "${source.id}" page snapshot`);
      // `published` is the date the PAGE states about itself (JSON-LD dateModified, a
      // "Last updated" string, Archon's lastUpdated) as opposed to `snapshot`, which an
      // agent writes. Optional, but it is the only one that can contradict a run: WoWMeta
      // served a 2026-03-23 prerender under nightly `snapshot: "2026-07-31"` stamps for a
      // week. It may never be in the future, and never predate nothing — see dataHealth.
      isoOk(page.published, `sources.json: source "${source.id}" page published`);
      if (page.published && page.snapshot && page.published > page.snapshot) {
        errors.push(`sources.json: source "${source.id}" page published ${page.published} is newer than its snapshot ${page.snapshot} — a page cannot publish after it was fetched`);
      }
      // `seasonVerified` records which SEASON the page described at refresh — the
      // era-verify observation, stored (S2 transition, DECISION 1). A page whose season
      // does not match PHASES.liveSeason drops its source from that bracket's consensus,
      // so a typo here must fail red rather than silently keep a stale list averaged in.
      // Valid ids come from PHASES.seasonOrder — "the 12.2 cycle appends s3 THERE and
      // nowhere else" was false while this line hardcoded the set (2026-08-19 audit).
      if (page.seasonVerified != null && !PHASES.seasonOrder.includes(page.seasonVerified)) {
        errors.push(`sources.json: source "${source.id}" page seasonVerified must be one of ${PHASES.seasonOrder.join("/")}, got "${page.seasonVerified}"`);
      }
      // `ancillary: true` marks a page that feeds drawer metrics rather than
      // the letter consensus, excluding it from the season gate (2026-08-19 audit, C1).
      // Registry structure: Gate 0 keeps it human-owned. Anything but a boolean is a typo.
      if (page.ancillary !== undefined && typeof page.ancillary !== "boolean") {
        errors.push(`sources.json: source "${source.id}" page ancillary must be boolean when present, got "${page.ancillary}"`);
      }
      // `author` names the creator who writes the page, so a forecast that reads both the page and
      // that person's own videos counts them once (v18). A name nobody is registered under would
      // switch the guard off in silence. Registry structure: Gate 0 keeps it human-owned.
      if (page.author !== undefined && !(community?.generalCreators ?? []).concat((community?.classes ?? []).flatMap(c => c.creators ?? [])).some(c => c.name === page.author)) {
        errors.push(`sources.json: source "${source.id}" page author "${page.author}" is not a creator in community.json`);
      }
      // A test-server list exists to feed the forecast, so there the name is required (2026-12-25).
      if (page.author === undefined && source.kind === "tier-list" && !isLiveEra(source)) {
        errors.push(`sources.json: source "${source.id}" ${page.bracket} ${page.role} page has no author. The forecast reads this list, so name the registered creator who writes it, or their list and their videos count as two people`);
      }
    }
    // `era` marks a source whose ratings describe a patch we are not running. Only "ptr"
    // is gated today; the default (absent) is "live". A typo'd value must fail loudly
    // rather than default to live — a PTR list silently averaged into the 12.0.7
    // consensus is precisely the dishonesty the era lane exists to prevent.
    if (source.era !== undefined && source.era !== "live" && source.era !== "ptr") {
      errors.push(`sources.json: source "${source.id}" has unknown era "${source.era}" (expected "live" or "ptr")`);
    }
    if (source.kind === "tier-list") {
      if (!scales.scales?.[source.scale]) {
        errors.push(`sources.json: source "${source.id}" references unknown scale "${source.scale}"`);
      }
      tierSources.set(source.id, source);
      if (isLiveEra(source)) liveTierSources.add(source.id);
    }
  }
  if (tierSources.size === 0) errors.push("sources.json: no tier-list sources defined");
  // The consensus is composed of LIVE-era tier lists only (consensusFor). A registry
  // holding nothing but PTR lists would build a page whose every consensus cell is "—"
  // while the toggles still promise one, so this is an error, not a quiet empty column.
  if (tierSources.size > 0 && liveTierSources.size === 0) {
    errors.push("sources.json: no LIVE-era tier-list sources defined — the consensus would have nothing to average");
  }

  /* --- season-final.json: the frozen final-season letters (2026-08-09) ---
     These letters go straight into the published consensus for any outlet that has moved
     ahead of the live season, so they need the same gates the live ratings get: a real
     roster spec, a tier that resolves through that source's own scale, and a source that
     could legitimately have been in the consensus. A bad record here is invisible on the
     page — it renders as an ordinary letter — which is exactly why it is validated. */
  if (seasonFinal != null) {
    if (typeof seasonFinal !== "object" || Array.isArray(seasonFinal)) {
      errors.push("season-final.json: must be an object keyed by season");
    } else {
      const roster = new Set((specs ?? []).map(s => `${s.class}|${s.spec}`));
      const order = PHASES.seasonOrder ?? [];
      for (const [season, bySource] of Object.entries(seasonFinal)) {
        if (!order.includes(season)) {
          errors.push(`season-final.json: unknown season "${season}" — add it to PHASES.seasonOrder`);
          continue;
        }
        for (const [sourceId, brackets] of Object.entries(bySource ?? {})) {
          const source = tierSources.get(sourceId);
          if (!source) {
            errors.push(`season-final.json: "${sourceId}" is not a tier-list source — only a consensus contributor can be frozen`);
            continue;
          }
          // An era:"ptr" list describes a patch we do not run BY DEFINITION; it was never
          // in the consensus, so it has no final-season letters to freeze.
          if (!isLiveEra(source)) {
            errors.push(`season-final.json: "${sourceId}" is era:"ptr" — a PTR list never fed the live consensus, so freezing it would inject letters that were never there`);
            continue;
          }
          for (const [bracket, rec] of Object.entries(brackets ?? {})) {
            const at = `season-final.json: ${season}/${sourceId}/${bracket}`;
            if (!rec || typeof rec !== "object") { errors.push(`${at}: record must be an object`); continue; }
            if (!/^[0-9a-f]{40}$/.test(rec.fromCommit ?? "")) {
              errors.push(`${at}: fromCommit must be a full 40-hex commit sha (it is the record's own receipt)`);
            }
            if (rec.frozenAt && rec.lastSeasonVerifiedSnapshot && rec.lastSeasonVerifiedSnapshot > rec.frozenAt) {
              errors.push(`${at}: lastSeasonVerifiedSnapshot ${rec.lastSeasonVerifiedSnapshot} is after frozenAt ${rec.frozenAt} — a source cannot be frozen before the letters it froze`);
            }
            const letters = rec.letters ?? {};
            if (!Object.keys(letters).length) errors.push(`${at}: has no letters — an empty freeze silently drops the source from the consensus`);
            for (const [specKey, tier] of Object.entries(letters)) {
              if (!roster.has(specKey)) { errors.push(`${at}: "${specKey}" is not a roster spec`); continue; }
              if (tier === null) continue;   // explicitly unrated, as in the live ratings
              // Narrow catch: scoreFor throws only for an unknown scale or an undefined
              // tier. A bare `catch` here once swallowed a missing import and reported it
              // as 80 bad tiers, so re-throw anything that is not that.
              try { scoreFor(scales, source.scale, tier); }
              catch (error) {
                if (!/^(Unknown scale|Tier )/.test(error.message)) throw error;
                errors.push(`${at}: tier "${tier}" for ${specKey} is not in scale "${source.scale}"`);
              }
            }
          }
        }
      }
    }
  }

  // --- specs ---
  const seen = new Set();
  for (const spec of specs) {
    const key = `${spec.class} / ${spec.spec}`;
    if (seen.has(key)) errors.push(`specs.json: duplicate spec ${key}`);
    seen.add(key);
    if (!ROLES.has(spec.role)) errors.push(`specs.json: ${key} has invalid role "${spec.role}"`);

    for (const [bracket, ratings] of Object.entries(spec.ratings ?? {})) {
      if (!BRACKETS.has(bracket)) {
        errors.push(`specs.json: ${key} has unknown bracket "${bracket}"`);
        continue;
      }
      for (const [sourceId, tier] of Object.entries(ratings)) {
        const source = tierSources.get(sourceId);
        if (!source) {
          errors.push(`specs.json: ${key} ${bracket} rating from unknown source "${sourceId}"`);
          continue;
        }
        if (tier !== null && scales.scales[source.scale]?.values?.[tier] === undefined) {
          errors.push(`specs.json: ${key} ${bracket}.${sourceId} tier "${tier}" not in scale "${source.scale}"`);
        }
      }
    }

    /* A letter waiting for its second read (apply-ratings.mjs, the two-read rule). It must name
       a source under the rule, sit on its scale and differ from the letter in force: a waiting
       letter equal to the stored one would tell readers a change is coming when none is. */
    for (const [bracket, waiting] of Object.entries(spec.pendingRatings ?? {})) {
      for (const [sourceId, w] of Object.entries(waiting ?? {})) {
        const at = `specs.json: ${key} pendingRatings ${bracket}.${sourceId}`;
        const scale = scales.scales[tierSources.get(sourceId)?.scale];
        if (!BRACKETS.has(bracket)) errors.push(`${at} has an unknown bracket`);
        if (!(scales.consensus?.twoReadSources ?? []).includes(sourceId)) errors.push(`${at} is not a two-read source`);
        if (scale?.values?.[w?.tier] === undefined) errors.push(`${at} tier "${w?.tier}" is not on its scale`);
        if (w?.tier === spec.ratings?.[bracket]?.[sourceId]) errors.push(`${at} repeats the letter in force`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(w?.seen ?? "")) errors.push(`${at} needs the date it was first seen`);
        if (w?.cut !== undefined && !/^[0-9a-f]{8}$/.test(w.cut)) errors.push(`${at} cut "${w.cut}" is not one archon-capture.mjs writes`);
      }
    }

    const metricKeys = new Set(), leaderboardName = leaderboardNameRegex();
    for (const metric of spec.metrics ?? []) {
      if (metric.source === "warcraftlogs" && (Object.hasOwn(metric, "class") || Object.hasOwn(metric, "spec"))) errors.push(`specs.json: ${key} WCL metric cannot override its enclosing class/spec identity`);
      if (!allSources.has(metric.source)) errors.push(`specs.json: ${key} metric from unknown source "${metric.source}"`);
      if (!BRACKETS.has(metric.bracket)) errors.push(`specs.json: ${key} metric has invalid bracket "${metric.bracket}"`);
      if (typeof metric.name !== "string" || !metric.name) errors.push(`specs.json: ${key} metric missing name`);
      // All current series are non-negative magnitudes; NaN/Infinity must never reach the page.
      if (!Number.isFinite(metric.value) || metric.value < 0) errors.push(`specs.json: ${key} metric "${metric.name}" value must be a finite non-negative number`);
      if (metric.era != null && !["live", "ptr"].includes(metric.era)) errors.push(`specs.json: ${key} metric "${metric.name}" era must be "live" or "ptr"`);
      // Era gating (hard rule 3) must agree with the display-name convention both ways:
      // a PTR-named series may not claim live, including retired cycles after their marker closes.
      if (/\bPTR\b/.test(metric.name ?? "") && metric.era === "live") errors.push(`specs.json: ${key} metric "${metric.name}" is PTR-named but tagged era "live" — PTR rows must be tagged era: "ptr"`);
      if (metric.era === "ptr" && !/PTR/.test(metric.name ?? "")) errors.push(`specs.json: ${key} metric "${metric.name}" is era "ptr" but its name carries no PTR label`);
      /* A PTR-NAMED row must be era-EXPLICIT, not inference-reliant (2026-08-12). metricEra's
         fallback infers "ptr" from the name via PHASES.ptr.marker — and PHASES.ptr goes NULL
         at the phase flip, at which point every inference-reliant row silently leaks into the
         live view while its explicitly-tagged siblings stay gated (measured: 5 of 12 PTR
         metric families rode the inference). Both name guards survive a closed cycle or a
         newly opened one, so retired PTR rows cannot leak into the live view. */
      if (/\bPTR\b/.test(metric.name ?? "") && metric.era == null) errors.push(`specs.json: ${key} metric "${metric.name}" is PTR-named but carries no explicit era — name inference dies at the phase flip, so PTR rows must be tagged era: "ptr" (apply-metrics preserves it)`);
      /* asOf is REQUIRED, not optional (audit 2026-08-14). check-refresh dates a metric family
         by its min-th-freshest row precisely so one fresh row cannot vouch for a stale cut —
         but rows with no asOf were skipped rather than counted as stale, so the whole design
         was bypassable through the sanctioned write path. Proven: a 47-row wcl-live-raid
         refresh carrying unchanged stale values, with asOf on exactly ONE row, was accepted by
         apply-metrics.mjs (which runs validateData internally and refuses on any error) and the
         family then probed as fresh. No grandfather set is needed — every committed metric row
         already carries a date. Same shape as the mandatory ptr.source rule. */
      if (metric.asOf == null) errors.push(`specs.json: ${key} metric "${metric.name}" needs an asOf date — the coverage gate dates a family by its min-th-freshest row, and an undated row cannot be counted as stale`);
      isoOk(metric.asOf, `specs.json: ${key} metric "${metric.name}" asOf`);
      if (metric.sample != null || /^Leaderboard median /.test(metric.name ?? "")) {
        const sample = metric.sample;
        /* Zone, difficulty, size and key level come from the reviewed recipe for the row's
           bracket rather than restated literals, so a reviewed recipe change cannot leave this
           check behind. A stored row may sit on any REVIEWED partition of that zone, not only
           the pinned one: after a reviewed switch the older partition's rows are a legitimate
           wholesale hold. Mixing partitions inside one rank pool is refused further down. */
        const recipe = LIVE_LEADERBOARDS.brackets.find(cfg => cfg.bracket === metric.bracket);
        const validInstant = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) && Number.isFinite(Date.parse(v));
        if (metric.source !== "warcraftlogs" || !leaderboardName.test(metric.name ?? "")
          || sample?.kind !== "leaderboard-entries" || sample.cap !== 100 || !["dps", "hps"].includes(sample.metric)
          || metric.unit !== sample.metric.toUpperCase() || (sample.metric === "hps") !== (spec.role === "Healer")
          || !Number.isInteger(metric.n) || metric.n < 10 || metric.n > 100 || metric.era !== "live"
          || !validInstant(sample.observedAt) || !validInstant(sample.oldestRun) || !validInstant(sample.newestRun)
          || sample.oldestRun > sample.newestRun || sample.newestRun > sample.observedAt
          || metric.asOf !== sample.newestRun.slice(0, 10) || typeof sample.hasMorePages !== "boolean"
          || !recipe || !recipe.reviewedPartitions.some(p => p.id === sample.partition)
          || !Number.isInteger(sample.encounterId) || sample.encounterId <= 0
          || sample.zoneId !== recipe.zoneId || sample.difficulty !== recipe.difficulty || sample.size !== recipe.size
          || (recipe.keystoneLevel ? sample.keystoneLevel !== recipe.keystoneLevel : sample.keystoneLevel != null)
          // Skipped zero-amount entries (wcl-live.mjs readCut) are counted, never part of n.
          || (sample.zeroAmountEntries !== undefined && (!Number.isInteger(sample.zeroAmountEntries)
            || sample.zeroAmountEntries < 1 || metric.n + sample.zeroAmountEntries > 100))) {
          errors.push(`specs.json: ${key} metric "${metric.name}" has invalid WCL leaderboard sample provenance`);
        }
      }
      const mkey = `${metric.source}|${metric.bracket}|${metric.name}`;
      if (metricKeys.has(mkey)) errors.push(`specs.json: ${key} duplicate metric (${mkey}) — the upsert key must be unique per spec`);
      metricKeys.add(mkey);
    }

    if (spec.fightProfile != null) {
      const fp = spec.fightProfile;
      if (!allSources.has(fp.source)) errors.push(`specs.json: ${key} fightProfile from unknown source "${fp.source}"`);
      isoOk(fp.asOf, `specs.json: ${key} fightProfile.asOf`);
      /* The tier must be RECORDED, not merely uniform (2026-08-20). The uniformity guard
         below treats an absent tier as its own bucket — right for a source that publishes
         none — but that means a pool where NOBODY carries the field passes as a single null
         group. Until today that was the real state (0 of 26 profiles had one), so the guard
         was passing vacuously: verified, a partial merge that simply OMITTED tier passed
         validation with 0 errors, which is the exact failure the guard exists to stop.
         apply-metrics.mjs:49 already carries `profiles[].tier` through — nothing required it. */
      if (SIM_TIER_REQUIRED.has(fp.source) && (typeof fp.tier !== "string" || !fp.tier.trim())) {
        errors.push(
          `specs.json: ${key} fightProfile from "${fp.source}" must record the chart's own ` +
          `simc_settings.tier (e.g. "MID1"). Without it the sim-tier uniformity guard below ` +
          `passes vacuously and a partial re-sim merges invisibly.`
        );
      }
      const targets = Object.entries(fp.targets ?? {});
      if (targets.length === 0) errors.push(`specs.json: ${key} fightProfile.targets must be a non-empty object`);
      for (const [count, dps] of targets) {
        if (!/^\d+$/.test(count) || !Number.isFinite(dps) || dps < 0) {
          errors.push(`specs.json: ${key} fightProfile target "${count}" must map a numeric target count to finite non-negative DPS`);
        }
      }
    }

    if (spec.playstyle != null) {
      const ps = spec.playstyle;
      if (!["Melee", "Ranged"].includes(ps.range)) errors.push(`specs.json: ${key} playstyle.range must be "Melee" or "Ranged"`);
      for (const attr of ["mobility", "utility"]) {
        if (!Number.isInteger(ps[attr]) || ps[attr] < 1 || ps[attr] > 5) errors.push(`specs.json: ${key} playstyle.${attr} must be an integer 1–5`);
      }
      if (ps.complexity != null && (!Number.isInteger(ps.complexity) || ps.complexity < 1 || ps.complexity > 5)) {
        errors.push(`specs.json: ${key} playstyle.complexity must be an integer 1–5`);
      }
      if (ps.meleeCapable != null && typeof ps.meleeCapable !== "boolean") {
        errors.push(`specs.json: ${key} playstyle.meleeCapable must be a boolean`);
      }
    }

    if (spec.ptrDummy != null) {
      isoOk(spec.ptrDummy.asOf, `specs.json: ${key} ptrDummy.asOf`);
      const targets = Object.entries(spec.ptrDummy.targets ?? {});
      if (targets.length === 0) errors.push(`specs.json: ${key} ptrDummy.targets must be a non-empty object`);
      for (const [count, dps] of targets) {
        if (!/^\d+$/.test(count) || !Number.isFinite(dps) || dps < 0) errors.push(`specs.json: ${key} ptrDummy target "${count}" must map a numeric target count to finite non-negative DPS`);
      }
    }

    if (spec.tierSet != null) {
      for (const pc of ["set2", "set4"]) {
        if (spec.tierSet[pc] != null && typeof spec.tierSet[pc] !== "string") errors.push(`specs.json: ${key} tierSet.${pc} must be a string`);
      }
      urlOk(spec.tierSet.source, `specs.json: ${key} tierSet.source`);
      hostOk(spec.tierSet.source, WRITEUP_HOSTS, `specs.json: ${key} tierSet.source`);
      isoOk(spec.tierSet.asOf, `specs.json: ${key} tierSet.asOf`);
    }

    if (spec.survivability != null) {
      if (typeof spec.survivability.tier !== "string" || !spec.survivability.tier) errors.push(`specs.json: ${key} survivability needs a tier string`);
      if (spec.survivability.source && !allSources.has(spec.survivability.source)) errors.push(`specs.json: ${key} survivability from unknown source "${spec.survivability.source}"`);
    }

    // A set review can describe tradeoffs without judging the spec. Never let it
    // acquire a verdict or lose the original publication date and attribution.
    if (spec.ptrSetReview != null) {
      const r = spec.ptrSetReview, w = `specs.json: ${key} ptrSetReview`;
      for (const k of ["marker", "author", "summary", "source", "asOf"]) {
        if (typeof r[k] !== "string" || !r[k].trim()) errors.push(`${w} needs ${k}`);
      }
      if (Object.keys(r).some(k => !["marker", "author", "summary", "source", "asOf"].includes(k)))
        errors.push(`${w} contains an unknown field`);
      isoOk(r.asOf, w);
      urlOk(r.source, w);
      hostOk(r.source, WRITEUP_HOSTS, w);
    }
    if (spec.ptr != null) { // omitted ptr == null ptr: every consumer treats both as "not tracked"
      if (!VERDICTS.has(spec.ptr?.verdict)) errors.push(`specs.json: ${key} ptr.verdict "${spec.ptr?.verdict}" invalid`);
      if (typeof spec.ptr?.summary !== "string" || !spec.ptr.summary) errors.push(`specs.json: ${key} ptr.summary missing`);
      if (!Array.isArray(spec.ptr?.changes) || spec.ptr.changes.length === 0) errors.push(`specs.json: ${key} ptr.changes must be a non-empty array`);
      urlOk(spec.ptr.source, `specs.json: ${key} ptr.source`);
      hostOk(spec.ptr.source, WRITEUP_HOSTS, `specs.json: ${key} ptr.source`);
      // Provenance rule: every writeup is an attributed distillation — since verdicts
      // auto-confirm (no review gate), the attribution IS the honesty and is mandatory.
      if (!spec.ptr.source && !spec.ptr.sourceLabel) errors.push(`specs.json: ${key} writeup needs a source URL or sourceLabel`);
      // …and WHEN the source said it. Without a date, a read from three weeks ago is
      // presented exactly like last night's, and nothing on the page can age it: the
      // staleness banner reads metric/sim/dummy dates and never sees writeups at all.
      // It matters most for the unlinkable ones — a Discord post has no page to date, so
      // the person pasting it is the only possible source of the date, and by the time the
      // writeup lands the chance to record it is gone.
      // NB: `key` is the human-readable "Class / Spec"; the grandfather list is keyed on the
      // pipe form used everywhere else (snapshots, movement maps), so build it explicitly.
      if (spec.ptr.asOf != null) isoOk(spec.ptr.asOf, `specs.json: ${key} ptr.asOf`);
      else if (!UNDATED_WRITEUPS.has(`${spec.class}|${spec.spec}`)) {
        errors.push(`specs.json: ${key} writeup needs ptr.asOf (the date the SOURCE said it — the article's date, or the day you read the Discord post). Only a writeup listed in UNDATED_WRITEUPS may omit it; that list may only shrink, and it has been empty since the 12.2 open commit archived the 12.1 writeups`);
      }
    }
  }

  /* --- sim-tier uniformity across a source's fight profiles (2026-08-15) ---
     `fightLabels` (render.mjs) pools every DPS spec's fightProfile into ONE flat array and
     derives the ST/cleave/AoE strength labels and the row tag as within-role PERCENTILES.
     That pool carries no provenance, so it cannot tell one sim tier from another — and the
     tiers are not comparable: measured 2026-08-15, bloodmallet's Season-2 MID2 charts run a
     mean 1.79x its MID1 charts (range 1.114-2.563), varying by BOTH spec and target count.

     Merging a partial re-sim is therefore not "slightly stale data", it is a label that
     reports WHICH SPECS THE SOURCE HAS RE-SIMMED. Measured on the 14-of-27 roster available
     the day this landed: all 24 "strong" labels would go to the 14 re-simmed specs and none
     to the other 12, 21 of 26 specs would move a label, and two specs would publish as
     "Low-sims" purely for not having been re-simmed yet.

     The existing gates do not catch this. check-refresh's value-move guard measures the
     MAGNITUDE of a change and takes a human `value_move_ack` — so the night that ack is
     supplied for a legitimate wholesale tier adoption is exactly the night a partial merge
     would sail through. This check targets the mixing directly and takes no ack.

     Absent counts as its own value on purpose: today's 26 profiles predate the field, so a
     pool of all-untiered passes, an all-MID2 pool passes, and the mixed state fails. It also
     fails closed if a source stops publishing its tier mid-adoption. */
  /* Sources whose charts publish a sim tier, and which must therefore record it (checked
     per spec above). Kept per-SOURCE rather than blanket-required because "publishes no
     tier" stays a legitimate shape — admitting a tier-less fight-profile source is then a
     one-line reviewed edit here rather than a silent exemption. */
  const tiersBySource = new Map();
  for (const spec of specs) {
    const fp = spec.fightProfile;
    if (fp == null) continue;
    if (!tiersBySource.has(fp.source)) tiersBySource.set(fp.source, new Map());
    const seen = tiersBySource.get(fp.source);
    const tier = fp.tier ?? null;
    if (!seen.has(tier)) seen.set(tier, []);
    seen.get(tier).push(`${spec.class} ${spec.spec}`);
  }
  for (const [source, seen] of tiersBySource) {
    if (seen.size <= 1) continue;
    const groups = [...seen.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([tier, list]) => `${tier ?? "(no tier recorded)"} x${list.length} (e.g. ${list.slice(0, 3).join(", ")})`);
    errors.push(
      `specs.json: fightProfile pool for "${source}" mixes ${seen.size} sim tiers — ${groups.join(" | ")}. ` +
      `The build derives ST/cleave/AoE labels as within-role percentiles over this pool with no provenance key, ` +
      `so a mixed pool publishes "which specs were re-simmed" as if it were spec strength. ` +
      `Adopt a new tier WHOLESALE across every spec of this source, or not at all.`
    );
  }

  /* --- season-uniform metric rank pools (2026-08-25) ---
     metricRanks (render.mjs) groups by (role, bracket, name) with no date key, so a
     PARTIAL re-harvest of a family across a season boundary would rank old-season values
     against new-season values in one published list. The 08-25 Archon transition avoided
     that only by run discipline: the S2 raid tables came back 26-of-27 (no Fire Mage),
     and a naive merge would have left one Season-1 value ranked ~5/27 inside a Season-2
     pool — same shape as the sim-tier mixing above, and equally invisible to the
     magnitude-based value-move guard. Era-live rows in one rank pool must therefore sit
     on the same side of PHASES.liveSince; merge a family wholesale, hold it wholesale,
     or drop the unrefreshable rows — never mix. Wholesale holds pass (the whole pool
     stays on the old side). Limitation, accepted: pools wholly BEFORE liveSince may span
     older seasons undetected — PHASES records no historical boundaries, and such pools
     are frozen history that no longer refreshes. */
  if (PHASES.liveSince) {
    const rankPools = new Map();
    for (const spec of specs) {
      for (const m of spec.metrics ?? []) {
        if ((m.era ?? "live") !== "live" || m.asOf == null) continue;
        const key = `${spec.role}|${m.bracket}|${m.name}`;
        if (!rankPools.has(key)) rankPools.set(key, new Map());
        const sides = rankPools.get(key);
        const side = m.asOf >= PHASES.liveSince ? "current" : "pre";
        if (!sides.has(side)) sides.set(side, []);
        sides.get(side).push(`${spec.class} ${spec.spec} @${m.asOf}`);
      }
    }
    for (const [key, sides] of rankPools) {
      if (sides.size <= 1) continue;
      const pre = sides.get("pre"), cur = sides.get("current");
      errors.push(
        `specs.json: rank pool (${key}) mixes seasons — ${cur.length} row(s) on/after PHASES.liveSince ` +
        `(${PHASES.liveSince}) ranked against ${pre.length} from before it ` +
        `(${pre.slice(0, 4).join("; ")}${pre.length > 4 ? "; …" : ""}). ` +
        `Merge the family wholesale, hold it wholesale, or drop the unrefreshable rows — a mixed pool ` +
        `publishes a cross-season ranking no source ever made.`
      );
    }
  }

  /* --- single-partition leaderboard pools (2026-09-25, ahead of 12.1.5) ---
     The same rule one level down. A WCL leaderboard series keeps its name across a
     partition switch (expectedMetricName carries no partition), so a switch that lands some
     cuts on the new partition while sparse or failed cuts retain their old-partition
     rows would rank two patches' leaderboards in one published list. Merge a family
     wholesale, hold it wholesale, or drop the unrefreshable rows; never mix. */
  const partitionPools = new Map();
  for (const spec of specs) {
    for (const m of spec.metrics ?? []) {
      if (m.sample?.kind !== "leaderboard-entries") continue;
      const key = `${spec.role}|${m.bracket}|${m.name}`;
      if (!partitionPools.has(key)) partitionPools.set(key, new Map());
      const byPartition = partitionPools.get(key);
      if (!byPartition.has(m.sample.partition)) byPartition.set(m.sample.partition, []);
      byPartition.get(m.sample.partition).push(`${spec.class} ${spec.spec}`);
    }
  }
  for (const [key, byPartition] of partitionPools) {
    if (byPartition.size <= 1) continue;
    const groups = [...byPartition.entries()]
      .map(([partition, list]) => `partition ${partition} x${list.length} (e.g. ${list.slice(0, 3).join(", ")})`);
    errors.push(
      `specs.json: rank pool (${key}) mixes WCL partitions — ${groups.join(" | ")}. ` +
      `Merge the family wholesale, hold it wholesale, or drop the unrefreshable rows — a mixed pool ` +
      `publishes a cross-patch ranking no leaderboard ever made.`
    );
  }

  // --- community registry ---
  const specsByClass = new Map();
  for (const s of specs) {
    if (!specsByClass.has(s.class)) specsByClass.set(s.class, new Set());
    specsByClass.get(s.class).add(s.spec);
  }
  const seenClasses = new Set();
  for (const entry of community?.classes ?? []) {
    if (!entry.class) errors.push("community.json: class entry missing class name");
    if (seenClasses.has(entry.class)) errors.push(`community.json: duplicate class entry "${entry.class}"`);
    seenClasses.add(entry.class);
    if (!entry.discord?.name || !entry.discord?.url) errors.push(`community.json: ${entry.class} discord needs name + url`);
    urlOk(entry.discord?.url, `community.json: ${entry.class} discord url`);
    hostOk(entry.discord?.url, DISCORD_HOSTS, `community.json: ${entry.class} discord url`);
    for (const alt of entry.altDiscords ?? []) {
      if (!alt.name || !alt.url) errors.push(`community.json: ${entry.class} altDiscord needs name + url`);
      urlOk(alt.url, `community.json: ${entry.class} altDiscord "${alt.name}" url`);
      hostOk(alt.url, DISCORD_HOSTS, `community.json: ${entry.class} altDiscord "${alt.name}" url`);
    }
    for (const site of entry.sites ?? []) {
      urlOk(site.url, `community.json: ${entry.class} site "${site.name}" url`);
      hostOk(site.url, SITE_HOSTS, `community.json: ${entry.class} site "${site.name}"`);
    }
    const seenCreators = new Set();
    const classServers = new Set([entry.discord?.name, ...(entry.altDiscords ?? []).map(a => a.name)].filter(Boolean));
    for (const creator of entry.creators ?? []) {
      /* A server-marked Discord expert (owner decision 2026-12-06: Discord takes count when
         the class server itself marks the author as an expert) may have no public page at
         all, so `url` is optional for an entry carrying a `discordMark`, and required for
         every other entry as before. The mark records what the server shows: which of the
         class's registered servers, the role name, and the day it was read. */
      const mark = creator.discordMark;
      if (!creator.name || (!creator.url && mark == null)) errors.push(`community.json: ${entry.class} creator needs name + url (or a discordMark, for a Discord-only expert)`);
      if (mark != null) {
        if (typeof mark !== "object" || Array.isArray(mark)) errors.push(`community.json: ${entry.class} creator "${creator.name}" discordMark must be an object { server, role, verifiedDate }`);
        else {
          for (const k of Object.keys(mark)) if (!["server", "role", "verifiedDate"].includes(k)) errors.push(`community.json: ${entry.class} creator "${creator.name}" discordMark has unknown field "${k}"`);
          if (!classServers.has(mark.server)) errors.push(`community.json: ${entry.class} creator "${creator.name}" discordMark.server "${mark.server}" is not one of this class's registered servers (${[...classServers].join(", ")})`);
          if (typeof mark.role !== "string" || !mark.role.trim()) errors.push(`community.json: ${entry.class} creator "${creator.name}" discordMark needs the role name the server shows`);
          if (!mark.verifiedDate) errors.push(`community.json: ${entry.class} creator "${creator.name}" discordMark needs a verifiedDate`);
          isoOk(mark.verifiedDate, `community.json: ${entry.class} creator "${creator.name}" discordMark.verifiedDate`);
        }
        if (!creator.url && creator.transcribable !== false) errors.push(`community.json: ${entry.class} creator "${creator.name}" has no url, so it must be transcribable: false (there is no video lane to poll)`);
      }
      // Duplicate creators in one class would double-attribute takes (creatorScope below
      // keys on class|name) and double-render in the drawer.
      if (seenCreators.has(creator.name)) errors.push(`community.json: ${entry.class} has duplicate creator "${creator.name}"`);
      seenCreators.add(creator.name);
      if (creator.url != null) {
        urlOk(creator.url, `community.json: ${entry.class} creator "${creator.name}" url`);
        hostOk(creator.url, CREATOR_HOSTS, `community.json: ${entry.class} creator "${creator.name}" url`);
      }
      isoOk(creator.verifiedDate, `community.json: ${entry.class} creator "${creator.name}" verifiedDate`);
      if (workingWord(creator)) errors.push(`community.json: ${entry.class} creator "${creator.name}" prints the working note "${workingWord(creator)}" — ${NOTE_ELSEWHERE}`);
      // Optional spec scoping: a creator credible on only some of a class's specs.
      // Absent = whole class. Each listed spec must be a real spec of that class.
      if (creator.specs != null) {
        if (!Array.isArray(creator.specs) || creator.specs.length === 0) {
          errors.push(`community.json: ${entry.class} creator "${creator.name}" specs must be a non-empty array when present`);
        } else {
          for (const sp of creator.specs) {
            if (!specsByClass.get(entry.class)?.has(sp)) {
              errors.push(`community.json: ${entry.class} creator "${creator.name}" scoped to "${sp}" which is not a ${entry.class} spec`);
            }
          }
        }
      }
    }
    for (const site of entry.sites ?? []) {
      if (!site.name || !site.url) errors.push(`community.json: ${entry.class} site needs name + url`);
    }
  }
  // General-coverage creators (cross-class PTR news lane — e.g. izen). Deliberately a
  // SEPARATE list from classes[].creators: they are never per-spec take authorities
  // (the take-scope check below only reads classes[].creators, so a general creator
  // can't lend authority to a spec take by construction).
  const seenGeneral = new Set();
  for (const gc of community?.generalCreators ?? []) {
    if (!gc.name || !gc.url) errors.push(`community.json: generalCreators entry needs name + url`);
    if (seenGeneral.has(gc.name)) errors.push(`community.json: duplicate general creator "${gc.name}"`);
    seenGeneral.add(gc.name);
    urlOk(gc.url, `community.json: general creator "${gc.name}" url`);
    hostOk(gc.url, CREATOR_HOSTS, `community.json: general creator "${gc.name}" url`);
    isoOk(gc.verifiedDate, `community.json: general creator "${gc.name}" verifiedDate`);
    if (workingWord(gc)) errors.push(`community.json: general creator "${gc.name}" prints the working note "${workingWord(gc)}" — ${NOTE_ELSEWHERE}`);
  }

  // --- creator takes (qualitative layer) ---
  const specKeys = new Set(specs.map(s => `${s.class}|${s.spec}`));
  // Authority model: a take may only be attributed to a creator registered for that class
  // in community.json, and within their specs scope when one is declared.
  const creatorScope = new Map(); // "class|creator" -> specs[]|null (null = whole class)
  const discordMarked = new Set(); // "class|creator" whose server marks them as an expert
  for (const entry of community?.classes ?? [])
    for (const creator of entry.creators ?? []) {
      creatorScope.set(`${entry.class}|${creator.name}`, creator.specs ?? null);
      if (creator.discordMark != null) discordMarked.add(`${entry.class}|${creator.name}`);
    }
  // Since PROJECTION_VERSION v7 the take lane FEEDS THE MODEL (expertRead), so the fields
  // the estimator reads are gated like every other model input (2026-08-04 external audit:
  // a single-field sentiment mutation crossed tier boundaries with nothing failing red).
  const TAKE_SENTIMENTS = new Set(["buff", "nerf", "neutral", "mixed"]);
  const roleOf = new Map(specs.map(s => [`${s.class}|${s.spec}`, s.role]));
  const checkListPlace = (entry, lane) => {
    if (entry.listPlace == null) return;
    const where = `creator-takes.json: ${entry.creator} on ${entry.spec} ${entry.class} (${entry.date}) listPlace`, { place, of } = entry.listPlace;
    const role = roleOf.get(`${entry.class}|${entry.spec}`), peers = [...roleOf.values()].filter(r => r === role).length;
    if (!Number.isInteger(of) || typeof place !== "number" || !Number.isInteger(place * 2) || place < 1 || place > of) errors.push(`${where} must be { "place": 1 to of, "of": the number of specs ranked }`);
    else if (of > peers || of * 2 < peers) errors.push(`${where} ranks ${of} of the ${peers} ${role} specs: a list counts from half of the role on`);
    else if (LIST_WORDS[lane][listThird(entry.listPlace)] !== entry.sentiment) errors.push(`${where} is ${place} of ${of}, which reads "${LIST_WORDS[lane][listThird(entry.listPlace)]}", not "${entry.sentiment}"`);
  };
  const TAKE_BRACKETS = new Set(["raid", "mplus", "both"]);
  for (const take of creatorTakes?.takes ?? []) {
    if (!specKeys.has(`${take.class}|${take.spec}`)) errors.push(`creator-takes.json: take references unknown spec ${take.class} / ${take.spec}`);
    /* Discord takes (owner decision 2026-12-06). A post in a class Discord has no public
       page, so it is cited by `sourceLabel` ("<Who> (<Server> #channel) — Discord") with
       `via: "discord"` in place of a url. Only an author the class server itself marks as
       an expert may hold one: their community.json entry must carry a `discordMark`. The
       take then joins the forecast's expert panel exactly like a linked one (one vote per
       creator, corroboration-shrunk) and, like every take, never touches the consensus. */
    if (take.via != null) {
      if (take.via !== "discord") errors.push(`creator-takes.json: take for ${take.spec} via "${take.via}" invalid (only "discord", or omit for a linked take)`);
      else {
        if (take.url != null) errors.push(`creator-takes.json: Discord take for ${take.spec} carries a url — a Discord take is cited by sourceLabel only`);
        if (typeof take.sourceLabel !== "string" || !/^\S.* — Discord$/.test(take.sourceLabel)) errors.push(`creator-takes.json: Discord take for ${take.spec} needs sourceLabel "<Who> (<Server> #channel) — Discord"`);
        if (take.creator && take.class && !discordMarked.has(`${take.class}|${take.creator}`)) errors.push(`creator-takes.json: Discord take for ${take.class}/${take.spec} from "${take.creator}", whose ${take.class} community.json entry has no discordMark — only an author the class server marks as an expert may feed the forecast from Discord`);
      }
    } else if (take.sourceLabel != null) errors.push(`creator-takes.json: take for ${take.spec} has a sourceLabel but no via — sourceLabel is for via "discord" takes`);
    if (!take.creator || !take.claim || (!take.url && take.via !== "discord")) errors.push(`creator-takes.json: take for ${take.spec} needs creator + claim + url (or via "discord" + sourceLabel)`);
    if (take.creator && take.class) {
      const scopeKey = `${take.class}|${take.creator}`;
      if (!creatorScope.has(scopeKey)) errors.push(`creator-takes.json: "${take.creator}" has a ${take.class} take but no ${take.class} entry in community.json`);
      else { const scope = creatorScope.get(scopeKey); if (scope && !scope.includes(take.spec)) errors.push(`creator-takes.json: "${take.creator}" take for ${take.class}/${take.spec} is outside their declared specs scope [${scope.join(", ")}]`); }
    }
    if (!TAKE_SENTIMENTS.has(take.sentiment)) errors.push(`creator-takes.json: take for ${take.spec} sentiment "${take.sentiment}" invalid (buff|nerf|neutral|mixed) — it is a model input since v7`);
    checkListPlace(take, "takes");
    // patchContext carries BOTH the era gate (PHASES.ptr.marker match) and the bracket
    // scope heuristic; a take without one would silently vanish from the expert read.
    if (!take.patchContext || typeof take.patchContext !== "string") errors.push(`creator-takes.json: take for ${take.spec} needs a patchContext string (era-gates and bracket-scopes the expert read)`);
    if (take.bracket != null && !TAKE_BRACKETS.has(take.bracket)) errors.push(`creator-takes.json: take for ${take.spec} bracket "${take.bracket}" invalid (raid|mplus|both, or omit for the patchContext heuristic)`);
    if (take.superseded != null && typeof take.superseded !== "boolean") errors.push(`creator-takes.json: take for ${take.spec} superseded must be a boolean when present`);
    if (!take.date) errors.push(`creator-takes.json: take for ${take.spec} needs a date (orders the panel's newest read)`);
    isoOk(take.date, `creator-takes.json: take for ${take.spec} date`);
    if (take.url != null) {
      // Take URLs flow from untrusted transcripts through the nightly LLM into clickable
      // hrefs — https only AND a known citation host, so a smuggled URL fails CI.
      if (!httpsUrl(take.url)) errors.push(`creator-takes.json: take for ${take.spec} url must be https:// (got "${take.url}")`);
      else if (!TAKE_HOSTS.has(new URL(take.url).host)) errors.push(`creator-takes.json: take for ${take.spec} url host "${new URL(take.url).host}" not in the citation allowlist`);
    }
  }

  // Supersede and registry remarks have their own field, which no page prints (2026-12-25).
  for (const t of [...(creatorTakes?.takes ?? []), ...(creatorTakes?.metaNotes ?? [])])
    if (t.bookkeeping !== undefined && (typeof t.bookkeeping !== "string" || !t.bookkeeping.trim())) errors.push(`creator-takes.json: ${t.creator} on ${t.spec} (${t.date}) bookkeeping must be text, or left out`);

  // --- meta-outlook notes (general-creator qualitative layer) ---
  // INVERSE of the take authority model above: metaNotes may ONLY be authored by a
  // generalCreators entry (the cross-class PTR-news lane — e.g. izen). This keeps the
  // news-lane generalists firewalled out of the specialist take/consensus layers while
  // still surfacing their per-spec season/meta OUTLOOK opinion in a separate, clearly
  // labeled lane. A specialist take belongs in takes[] (class-scoped creator); a broad
  // "this spec looks good/bad for the season" read belongs here.
  const generalCreatorNames = new Set((community?.generalCreators ?? []).map(g => g.name));
  /* The firewall was only enforced in ONE direction (metaNotes must come FROM a general
     creator); nothing stopped a general creator from also holding specialist takes[].
     Found 2026-08-08 by a creator audit, after Dratnos was added to generalCreators while
     his Warrior takes stayed live — and `npm run validate` passed. That state double-counts
     one voice: once in the specialist panel and again among the creators who rank every
     spec. CLAUDE.md states the separation is "by construction"; this is the
     construction. Dual membership is now red in both directions. */
  for (const take of creatorTakes?.takes ?? []) {
    if (take.creator && generalCreatorNames.has(take.creator)) {
      errors.push(`creator-takes.json: take for ${take.spec} ${take.class} is attributed to "${take.creator}", who is a generalCreators entry — a creator may hold specialist takes[] OR cross-class metaNotes[], never both, or the projection counts one voice twice`);
    }
  }
  const META_SENTIMENTS = new Set(["positive", "negative", "neutral", "mixed"]);
  for (const note of creatorTakes?.metaNotes ?? []) {
    if (!specKeys.has(`${note.class}|${note.spec}`)) errors.push(`creator-takes.json: metaNote references unknown spec ${note.class} / ${note.spec}`);
    if (!note.creator || !note.note || !note.url) errors.push(`creator-takes.json: metaNote for ${note.spec} needs creator + note + url`);
    if (note.creator && !generalCreatorNames.has(note.creator)) errors.push(`creator-takes.json: metaNote creator "${note.creator}" must be a generalCreators entry — specialist per-spec takes belong in takes[], not metaNotes[]`);
    if (!META_SENTIMENTS.has(note.sentiment)) errors.push(`creator-takes.json: metaNote for ${note.spec} sentiment "${note.sentiment}" invalid (positive|negative|neutral|mixed)`);
    checkListPlace(note, "metaNotes");
    // date is MANDATORY, not optional: projectionFor picks the newest-dated metaNote to
    // drive the ±3 nudge, and an undated note would sort above every dated one.
    if (!note.date) errors.push(`creator-takes.json: metaNote for ${note.spec} needs a date (drives the projection's newest-read nudge)`);
    isoOk(note.date, `creator-takes.json: metaNote for ${note.spec} date`);
    if (note.url != null) {
      if (!httpsUrl(note.url)) errors.push(`creator-takes.json: metaNote for ${note.spec} url must be https:// (got "${note.url}")`);
      else if (!TAKE_HOSTS.has(new URL(note.url).host)) errors.push(`creator-takes.json: metaNote for ${note.spec} url host "${new URL(note.url).host}" not in the citation allowlist`);
    }
  }

  // --- PTR build feed ---
  const rosterNames = new Set(specs.map(s => `${s.spec} ${s.class}`));
  const classNames = new Set(specs.map(s => s.class));
  urlOk(ptrBuilds?.thread, "ptr-builds.json: thread");
  hostOk(ptrBuilds?.thread, BLIZZARD_FORUM_HOSTS, "ptr-builds.json: thread");
  for (const build of ptrBuilds?.builds ?? []) {
    if (build.date == null) errors.push("ptr-builds.json: build missing date");
    else isoOk(build.date, `ptr-builds.json: build date`);
    /* Entry kind (2026-08-02). The feed was built around official forum BUILD posts and
       required forumUrl on every entry — which made a PTR HOTFIX unaddable, because
       hotfixes are pushed between builds and the forum thread never carries them. They
       are real 12.1 tuning (Ride the Lightning +59%, Wowhead news=382321, 2026-07-31),
       so their absence was a coverage hole every gate reported as green. A hotfix cites
       the Wowhead round-up instead; each kind must carry the citation it actually has,
       and neither may be cited to a source it does not come from. */
    /* "patch-notes" (2026-08-07) is the consolidated launch notes — the authoritative
       statement of what actually ships, published as a standalone blue post rather than a
       reply in the PTR thread, so it legitimately has no forumPostNumber. It is NOT a
       build: its lines restate the whole patch as one paragraph per spec, which is why
       outlookFor excludes it from the tally (see the comment there). */
    const kind = build.kind ?? "build";
    if (kind !== "build" && kind !== "hotfix" && kind !== "patch-notes") {
      errors.push(`ptr-builds.json: entry ${build.date} has unknown kind "${build.kind}" (expected "build", "hotfix" or "patch-notes")`);
    }
    if (kind === "build" && !build.forumUrl) errors.push(`ptr-builds.json: build ${build.date} missing forumUrl`);
    if (kind === "patch-notes" && !build.forumUrl && !build.wowheadUrl) {
      errors.push(`ptr-builds.json: patch-notes ${build.date} needs a forumUrl or wowheadUrl — the notes are a published post and must be citable`);
    }
    /* Realm and patch attribution (2026-09-26). `realm` decides the drawer lane and the NEW
       badge's wording; see BUILD_REALM_REQUIRED_FROM above and buildRealmOf in render.mjs. */
    if (build.realm != null) {
      if (!BUILD_REALMS.includes(build.realm)) {
        errors.push(`ptr-builds.json: entry ${build.date} has unknown realm "${build.realm}" (expected ${BUILD_REALMS.map(r => `"${r}"`).join(" or ")})`);
      }
    } else if (typeof build.date === "string" && build.date >= BUILD_REALM_REQUIRED_FROM) {
      errors.push(kind === "patch-notes"
        ? `ptr-builds.json: patch-notes ${build.date} must record realm "live" — required on entries ` +
          `dated on or after ${BUILD_REALM_REQUIRED_FROM}. Patch notes are the shipped launch notes, ` +
          `so their realm is always "live"; it is recorded rather than implied so every new entry ` +
          `carries the field.`
        : `ptr-builds.json: ${kind} ${build.date} must record realm ("live" or "ptr") — required on ` +
          `entries dated on or after ${BUILD_REALM_REQUIRED_FROM}. The kind cannot say where this entry ` +
          `happened: a live class-tuning post is kind "build", and a PTR hotfix is kind "hotfix".`
      );
    }
    /* A PTR-realm entry from the same cutoff names the patch under test, so the ceiling
       below always has something to check. Until this rule the ceiling bound only entries
       that volunteered a `patch`, and early 12.1.5 notes logged in the ordinary PTR-build
       shape (no `patch`) validated and voted in the outlook tally (repair-round probe,
       2026-09-26). What it cannot catch: realm and patch are read off the post and asserted
       by whoever logs it, never inferred or verified, so validation checks the LABELS against
       the phase and never the content against the labels. Any mislabel to an accepted value
       passes with 0 errors and, outside patch notes, votes in the outlook tally — e.g. a PTR
       entry naming the live patch, a realm "live" entry with no patch (optional there) or
       naming the live patch, and, while a cycle is open, the cycle patch's consolidated notes
       logged as a PTR build. Patch notes are exempt: they must carry patch on every date, below. */
    if (kind !== "patch-notes" && build.realm === "ptr" && build.patch == null && typeof build.date === "string" && build.date >= BUILD_REALM_REQUIRED_FROM) {
      errors.push(
        `ptr-builds.json: ${kind} ${build.date} is realm "ptr" and must record patch — the patch ` +
        `under test, as a dotted version — required on PTR entries dated on or after ` +
        `${BUILD_REALM_REQUIRED_FROM}, so an entry for a patch that is not live yet cannot pass without naming it`
      );
    }
    /* Patch notes are the SHIPPED launch notes, so they are live by definition. The drawer
       keys its "Shipped in {patch}" blocks on kind, so a patch-notes entry marked ptr would
       render as shipped while claiming it is not. */
    if (kind === "patch-notes" && build.realm === "ptr") {
      errors.push(
        `ptr-builds.json: patch-notes ${build.date} carries realm "ptr" — patch notes are the shipped ` +
        `launch notes, so their realm is "live": recorded on every entry dated on or after ` +
        `${BUILD_REALM_REQUIRED_FROM}, omitted only on older ones, where the kind default reads live. ` +
        `PTR development notes are kind "build" with realm "ptr".`
      );
    }
    /* `patch` names the patch an entry belongs to; each patch-notes entry renders as its own
       "Shipped in {patch}" block, so it is required there (and on new PTR entries, above).
       ONE spelling per patch: the drawer groups Shipped blocks by the string, so "12.1" and
       "12.1.0" (equal to comparePatchVersions) would render as two blocks for one patch, and
       only one of them would carry the supersession note. A trailing ".0" past the minor
       version and leading zeros are refused; "12.0" stays valid, it IS the minor version.
       The ceiling applies to EVERY kind, not only patch-notes: the DISPLAYED live patch —
       normalize.mjs displayedLivePatch: a launched cycle's label, else livePatch, else
       liveLabel, which is what the "Live:" stamp names whenever it reads "Live:" — bounds
       any live-realm entry, so neither a patch's consolidated notes nor a live entry can
       name a patch before the site shows it live. A ptr-realm entry may name the upcoming patch only while a PTR
       cycle is open, and then no newer than the cycle's patch: PHASES.ptr.label (else its
       marker) with a trailing " PTR" stripped — the label reads "12.2 PTR" while the patch is
       on the PTR and "12.2" once it launches, and both mean patch 12.2, as in snapshot.mjs
       predictionSeason. The first draft of this rule tested the raw label, so the "12.2 PTR"
       convention matched no dotted version and every PTR entry of an open cycle was refused
       as if no cycle were open. Between cycles nothing may: an in-season patch on the PTR
       is not a cycle (12.1.5 was one until its launch, and has since been the displayed
       live patch that bounds live entries). An entry other than patch notes whose realm
       is unknown (a value outside BUILD_REALMS, or none where one is required) is not ceiling-checked: its lane
       cannot be told, and the realm error above already fires. Patch notes are always live,
       so they are checked either way; the spelling rule never depends on the realm. */
    if (build.patch != null && (typeof build.patch !== "string" || !PATCH_VERSION.test(build.patch))) {
      errors.push(`ptr-builds.json: entry ${build.date} patch must be a dotted version such as "12.1", got ${JSON.stringify(build.patch)}`);
    }
    const patchOk = typeof build.patch === "string" && PATCH_VERSION.test(build.patch);
    const livePatch = displayedLivePatch(PHASES);
    const cycleLabel = PHASES.ptr ? String(PHASES.ptr.label ?? PHASES.ptr.marker ?? "") : null;
    const cyclePatch = cycleLabel == null ? null : cycleLabel.replace(/\s*PTR$/i, "").trim();
    const laneUnknown = kind !== "patch-notes" && (build.realm != null
      ? !BUILD_REALMS.includes(build.realm)
      : typeof build.date === "string" && build.date >= BUILD_REALM_REQUIRED_FROM);
    if (patchOk) {
      const segs = build.patch.split(".");
      if (segs.some(s => s.length > 1 && s.startsWith("0")) || (segs.length > 2 && segs.at(-1) === "0")) {
        const nums = segs.map(Number);
        while (nums.length > 2 && nums.at(-1) === 0) nums.pop();
        errors.push(`ptr-builds.json: entry ${build.date} patch "${build.patch}" must be written "${nums.join(".")}" — one spelling per patch, or its notes render as two "Shipped in" blocks`);
      }
    }
    if (patchOk && !laneUnknown) {
      const ptrLane = buildRealmOf(build) === "ptr" && kind !== "patch-notes";
      if (ptrLane && cyclePatch != null && !PATCH_VERSION.test(cyclePatch)) {
        errors.push(
          `ptr-builds.json: ${kind} ${build.date} patch cannot be checked — a PTR cycle is open, but its ` +
          `label ${JSON.stringify(cycleLabel)} does not name a dotted version once a trailing " PTR" is ` +
          `stripped (expected e.g. "12.2 PTR" or "12.2")`
        );
      } else {
        const ceiling = ptrLane && cyclePatch != null ? cyclePatch : livePatch;
        if (!PATCH_VERSION.test(String(ceiling))) {
          errors.push(`ptr-builds.json: ${kind} ${build.date} patch cannot be checked — the displayed live patch "${ceiling}" is not a dotted version`);
        } else if (comparePatchVersions(build.patch, ceiling) > 0) {
          errors.push(kind === "patch-notes"
            ? `ptr-builds.json: patch-notes ${build.date} patch "${build.patch}" is newer than the displayed ` +
              `live patch "${livePatch}" — notes for a patch that is not live yet are recorded in the run ` +
              `report, never logged to the feed`
            : !ptrLane
              ? `ptr-builds.json: ${kind} ${build.date} patch "${build.patch}" is newer than the displayed live ` +
                `patch "${livePatch}" — a live entry cannot belong to a patch that is not live yet` +
                (cyclePatch != null && PATCH_VERSION.test(cyclePatch) && comparePatchVersions(build.patch, cyclePatch) <= 0
                  ? `; PTR material for the open cycle's patch "${cyclePatch}" is logged with realm "ptr"`
                  : `; material for a patch that is not live yet is recorded in the run report, never logged to the feed`)
              : cyclePatch == null
                ? `ptr-builds.json: ${kind} ${build.date} is realm "ptr" and its patch "${build.patch}" is newer ` +
                  `than the displayed live patch "${livePatch}", but no PTR cycle is open (PHASES.ptr is null) — ` +
                  `a PTR entry may name the upcoming patch only while a PTR cycle is open; material for a patch ` +
                  `that is not live yet is recorded in the run report, never logged to the feed`
                : `ptr-builds.json: ${kind} ${build.date} patch "${build.patch}" is newer than the open PTR cycle's ` +
                  `patch "${cyclePatch}"`
          );
        }
      }
    }
    if (kind === "patch-notes" && build.patch == null) {
      errors.push(`ptr-builds.json: patch-notes ${build.date} must record patch${PATCH_VERSION.test(String(livePatch)) ? ` (e.g. "${livePatch}")` : ", as a dotted version"} — each patch's notes render as their own "Shipped in {patch}" block`);
    }
    if (kind === "hotfix") {
      if (!build.wowheadUrl) errors.push(`ptr-builds.json: hotfix ${build.date} missing wowheadUrl — a hotfix has no forum post, so the Wowhead round-up is its citation`);
      if (build.forumUrl) errors.push(`ptr-builds.json: hotfix ${build.date} carries a forumUrl — hotfixes are not forum build posts and must not be cited as one`);
      if (build.forumPostNumber != null) errors.push(`ptr-builds.json: hotfix ${build.date} carries a forumPostNumber — there is no forum post to number`);
    }
    for (const u of ["forumUrl", "wowheadUrl", "icyveinsUrl"]) urlOk(build[u], `ptr-builds.json: build ${build.date} ${u}`);
    // The feed's canonical source is the official forum thread; the news links are
    // site-specific by definition — any other host means a fabricated citation.
    hostOk(build.forumUrl, BLIZZARD_FORUM_HOSTS, `ptr-builds.json: build ${build.date} forumUrl`);
    hostOk(build.wowheadUrl, WOWHEAD_HOSTS, `ptr-builds.json: build ${build.date} wowheadUrl`);
    hostOk(build.icyveinsUrl, ICYVEINS_HOSTS, `ptr-builds.json: build ${build.date} icyveinsUrl`);
    // Each entry must resolve against the roster ("Spec Class") or a class-wide prefix
    // ("Class (…)"), otherwise outlookFor silently never counts it.
    for (const e of build.specsAffected ?? []) {
      const classWide = [...classNames].some(c => e.startsWith(`${c} (`));
      if (!rosterNames.has(e) && !classWide) errors.push(`ptr-builds.json: build ${build.date} specsAffected "${e}" matches no roster spec or "Class (" prefix`);
    }
    // --- coverage gate (2026-08-01) ---
    // specsAffected and highlights are written independently, and nothing forced them to
    // agree. Build #1 recorded 39 affected specs but only 6 highlight lines, so 30 specs'
    // 12.1 changes reached no drawer and never entered the outlook tally — invisible for
    // six weeks, because every field was individually well-formed. Builds #6/#10/#11 had
    // the same shape. Rule: a spec named in specsAffected must actually receive a line.
    // Class-wide entries are exempt (they are scoped by membership, not by their own
    // line), and a build with no highlights at all is a legitimate no-tuning post.
    // Reachability is asked of specBuildChanges itself, never re-implemented here: the
    // drawer's rule includes class-wide lines scoped by build membership, and a gate with
    // its own copy of the rule would drift from the surface it is supposed to protect.
    if ((build.highlights ?? []).length) {
      const missing = (build.specsAffected ?? [])
        .filter(e => rosterNames.has(e))
        .filter(e => {
          const spec = specs.find(s => `${s.spec} ${s.class}` === e);
          /* Ask about THIS BUILD, not "any entry sharing its date" (audit 2026-08-14). The
             old form matched on `x.date === build.date`, so where two entries share a day —
             2026-07-31 carries three and 2026-07-08 two — a spec covered by one sibling
             satisfied the gate for the other, and an entry could name a spec it never
             touched. Passing a single-build feed keeps specBuildChanges' own routing
             (class-wide lines are still scoped by THIS build's membership) while making the
             question per-entry, which is what "specsAffected and highlights must agree"
             means. Verified to fire on nothing in the committed feed: 0 specs were being
             credited by a sibling, so this tightens the rule without moving today's result.
             If it ever does fire, check the DATA first — an entry naming a spec it has no
             line for is usually a mis-scoped specsAffected, not a gate that is too strict. */
          return spec && !specBuildChanges(spec, { builds: [build] }).length;
        });
      if (missing.length) {
        errors.push(`ptr-builds.json: build ${build.date} lists ${missing.length} spec(s) in specsAffected with no highlight line — they would reach no drawer: ${missing.slice(0, 6).join(", ")}${missing.length > 6 ? ", …" : ""}`);
      }
    }
  }

  // --- tier-set upkeep gate (2026-07-21) ---
  // The spec card's "Season 2 tier set" box renders spec.tierSet as fact; builds keep
  // revising set bonuses, and before this gate nothing forced the field to follow
  // (every card but one still showed the 06-18 datamine on 07-21). Rule: when a build's
  // highlights name a spec next to a set keyword, that spec's tierSet.asOf must be on
  // or after the build date. A re-verify that finds the wording unchanged still bumps
  // asOf with the build's source — cheap, and it keeps the card's "datamined <date>"
  // label honest. False positives only ever cost that same re-verify.
  // "class set" was added 2026-08-02: the 07-16 healer hotfix wrote the Preservation
  // Evoker 2-set change as "Class set triggers Living Flame at 100% value (was 150%)" —
  // no "tier", no piece count, no "bonus" — so it named a spec beside a real set
  // revision and the gate stayed green. Blizzard uses "class set" and "tier set"
  // interchangeably in blue posts, so match both rather than relying on the feed
  // normalising the wording.
  // The matching itself is newestSetLineDate, below: src/season-sets.mjs asks the same
  // question of next season's sets before a switch, and the two must not differ.
  const upkeepBuilds = tierSetUpkeepBuilds(ptrBuilds?.builds);
  for (const spec of specs) {
    const name = `${spec.spec} ${spec.class}`;
    const newest = newestSetLineDate(spec, upkeepBuilds);
    if (newest && !(spec.tierSet?.asOf >= newest)) {
      errors.push(`specs.json: ${name} tierSet.asOf ${spec.tierSet?.asOf ?? "(absent)"} predates the ${newest} build whose notes touched this tier set — update tierSet (set2/set4/asOf/source) alongside the build entry`);
    }
  }

  // --- history snapshots (movement baselines + the freshness heartbeat's proof of life) ---
  // The nightly agent's whole data/ tree travels to the publish job, so a snapshot it
  // wrote is committed like any data file. A future-dated snapshot would permanently
  // silence the staleness heartbeat (checkFreshness trusts historySnapshots[0].date)
  // and corrupt every movement baseline — reject it like any other future-dated claim.
  for (const snap of historySnapshots ?? []) {
    isoOk(snap?.date, "data/history: snapshot date");
    if (snap?.date == null) errors.push("data/history: snapshot missing its date field");
    if (snap?.specs == null || typeof snap.specs !== "object") errors.push(`data/history: snapshot ${snap?.date ?? "?"} has no specs state`);
  }

  // --- pending transcript queue (agent-maintained; ids reach the deterministic
  // fetch step's URLs, so the 11-char id shape is a hard requirement here) ---
  if (pendingTranscripts != null) {
    const vids = pendingTranscripts.videos;
    if (!Array.isArray(vids)) {
      errors.push("pending-transcripts.json: videos must be an array");
    } else {
      const seen = new Set();
      for (const v of vids) {
        const label = `pending-transcripts.json: video "${v?.id ?? "?"}"`;
        if (typeof v?.id !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(v.id)) errors.push(`${label} needs an 11-char YouTube id`);
        else if (seen.has(v.id)) errors.push(`${label} is queued twice`);
        else seen.add(v.id);
        if (typeof v?.creator !== "string" || !v.creator) errors.push(`${label} needs a creator`);
        if (typeof v?.title !== "string" || !v.title) errors.push(`${label} needs a title`);
        isoOk(v?.published, `${label} published`);
        isoOk(v?.queuedAt, `${label} queuedAt`);
      }
    }

    /* seen[] closes the OTHER half of the same problem (2026-08-08). skipped[] made
       "transcript read, nothing to distil" durable, but DISCOVERY still re-derived its
       seen-set by regex over log.md prose — which matched any 11-char token and had
       accumulated 231 ordinary English words ("residential", "substantial",
       "speculative") among 950 entries, making the set impossible to reconcile against
       anything. seen[] is the structured remainder: ids considered by an earlier run that
       carry no richer record. A distilled video is cited by its take's url, a verified
       reject lives in skipped[], a waiting one in videos[] — everything else belongs here,
       and the seen-set is now the union of those four with no prose involved. */
    const seenLane = pendingTranscripts.seen;
    if (seenLane != null) {
      if (!Array.isArray(seenLane)) {
        errors.push("pending-transcripts.json: seen must be an array of video ids");
      } else {
        const dupe = new Set();
        const queuedIds = new Set(Array.isArray(vids) ? vids.map(v => v?.id) : []);
        for (const id of seenLane) {
          if (typeof id !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(id)) {
            errors.push(`pending-transcripts.json: seen entry ${JSON.stringify(id)} is not an 11-char YouTube id`);
            continue;
          }
          if (dupe.has(id)) errors.push(`pending-transcripts.json: seen id "${id}" listed twice`);
          dupe.add(id);
          // A queued video is NOT done; listing it as seen would strand it in the queue.
          if (queuedIds.has(id)) errors.push(`pending-transcripts.json: "${id}" is both queued in videos[] and marked seen[]`);
        }
      }
    }

    // skipped[] is the durable record of videos whose transcript WAS read and which were
    // deliberately not distilled. Before it existed, "verified-skipped" lived only in
    // log.md prose, so every run re-derived its seen-set by regex and any miss re-queued
    // the video — Shadarek's comedy tier list came back three times (2026-07-31 fix).
    const skipped = pendingTranscripts.skipped;
    if (skipped != null) {
      if (!Array.isArray(skipped)) {
        errors.push("pending-transcripts.json: skipped must be an array");
      } else {
        const seenSkip = new Set();
        const queued = new Set(Array.isArray(vids) ? vids.map(v => v?.id) : []);
        for (const s of skipped) {
          const label = `pending-transcripts.json: skipped "${s?.id ?? "?"}"`;
          if (typeof s?.id !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(s.id)) errors.push(`${label} needs an 11-char YouTube id`);
          else if (seenSkip.has(s.id)) errors.push(`${label} is listed twice`);
          else seenSkip.add(s.id);
          if (queued.has(s.id)) errors.push(`${label} is both queued and skipped — it must be one or the other`);
          if (typeof s?.creator !== "string" || !s.creator) errors.push(`${label} needs a creator`);
          // the reason is the whole point: a bare id would be indistinguishable from a bug
          if (typeof s?.reason !== "string" || s.reason.length < 10) errors.push(`${label} needs a reason (why the transcript yielded nothing)`);
          isoOk(s?.verifiedAt, `${label} verifiedAt`);
        }
      }
    }

    /* ONE RECORD PER EXAMINED VIDEO (2026-08-21). The lanes are a PRECEDENCE LADDER, not
       a set of tags — the seen[] comment above already says so ("a distilled video is
       cited by its take's url, a verified reject lives in skipped[], a waiting one in
       videos[] — everything else belongs here"), but only the videos[] pairs were ever
       enforced. So an id could carry a redundant WEAKER record beside its richer one and
       the file would assert two different things about the same video: skipped[] says
       "transcript read, nothing to distil" while a take deep-links into it.
       Measured when this landed: SEVEN such ids — one skipped[]+seen[] (6MlSd4nBtrI),
       one distilled+skipped[] (aqe2LKeMIqQ, a take pulled from a long stream VOD whose
       remainder was later skipped), and five distilled+seen[] including okaZqAQVRN0,
       which carries 40 live metaNotes. None was caught, because `npm run validate`
       passed on every one of them — while watch-creators/SKILL.md already told readers
       validation "refuses to let an id sit in both lanes". This closes the gap between
       that promise and the code.
       Harmless to the seen-set union (the id is covered either way); the damage is a
       self-contradicting record and an unresolvable question about which lane is
       authoritative. Precedence: distilled > skipped[] > seen[]; videos[] is "waiting"
       and may not overlap any of them (its two pairs were already checked above). */
    const distilledIds = new Set();
    if (creatorTakes != null) {
      for (const m of JSON.stringify(creatorTakes).matchAll(/youtu\.be\/([A-Za-z0-9_-]{11})/g)) distilledIds.add(m[1]);
    }
    const idsOf = arr => new Set(Array.isArray(arr) ? arr.map(x => (typeof x === "string" ? x : x?.id)).filter(x => typeof x === "string") : []);
    const laneIds = {
      "videos[]": idsOf(pendingTranscripts.videos),
      "skipped[]": idsOf(pendingTranscripts.skipped),
      "seen[]": idsOf(pendingTranscripts.seen),
    };
    const RANK = { "a distilled take/metaNote url": 0, "skipped[]": 1, "seen[]": 2 };
    const collide = (aName, a, bName, b) => {
      for (const id of a) {
        if (!b.has(id)) continue;
        const keep = (RANK[aName] ?? 9) <= (RANK[bName] ?? 9) ? aName : bName;
        const drop = keep === aName ? bName : aName;
        errors.push(
          `pending-transcripts.json: "${id}" is recorded in ${aName} AND ${bName} — an examined video carries exactly ONE record, ` +
          `at its richest lane (distilled > skipped[] > seen[]). Keep ${keep}, drop ${drop}.`,
        );
      }
    };
    collide("skipped[]", laneIds["skipped[]"], "seen[]", laneIds["seen[]"]);
    collide("a distilled take/metaNote url", distilledIds, "skipped[]", laneIds["skipped[]"]);
    collide("a distilled take/metaNote url", distilledIds, "seen[]", laneIds["seen[]"]);
    collide("a distilled take/metaNote url", distilledIds, "videos[]", laneIds["videos[]"]);
  }

  /* --- the frozen forecast artifact (DECISION 2's render source) ---
     `frozenForecastActive` treats a wrong `kind` as "not a frozen forecast" — a gate, not
     an error — so a valid-JSON-but-wrong-shape artifact would silently disable the frozen
     lane post-flip and the column would quietly recompute off the settled consensus, the
     exact substitution this lane forbids. Shape errors must therefore be RED here, before
     any build can render from (or silently ignore) the file. Absent artifact stays valid:
     that is the whole pre-freeze history of the project. */
  if (frozenForecast != null) {
    const ff = frozenForecast, where = "data/forecasts/frozen-*.json";
    if (ff.kind !== "frozen-forecast") errors.push(`${where}: kind must be "frozen-forecast" (got ${JSON.stringify(ff.kind)}) — a mis-kinded artifact silently disables the frozen render lane`);
    isoOk(ff.date, `${where} date`);
    if (typeof ff.phase !== "string" || !ff.phase) errors.push(`${where}: needs a non-empty phase string — activation compares it against SNAPSHOT_PHASE`);
    if (!ff.cells || typeof ff.cells !== "object" || Array.isArray(ff.cells)) {
      errors.push(`${where}: needs a cells object keyed by "Class|Spec"`);
    } else {
      const specKeySet = new Set((specs ?? []).map(s => `${s.class}|${s.spec}`));
      for (const [key, cell] of Object.entries(ff.cells)) {
        if (!specKeySet.has(key)) errors.push(`${where}: cell "${key}" is not a roster spec`);
        // The unpublished models' cells (2026-12-04) are held to the same shape: the
        // report card grades them, so a malformed one would be a silent hole in that grade.
        for (const [label, host] of [["", cell], ...Object.keys(UNPUBLISHED_MODELS).map(name => [` ${name}`, cell?.[name]])]) {
          for (const bracket of ["raid", "mplus"]) {
            const c = host?.[bracket];
            if (c == null) continue;   // a declined bracket is an honest null
            if (typeof c.tier !== "string" || typeof c.score !== "number" || !Number.isFinite(c.score)) {
              errors.push(`${where}: cell "${key}"${label} ${bracket} must carry {tier: string, score: finite number} or null`);
            }
          }
        }
      }
      for (const name of Object.keys(UNPUBLISHED_MODELS)) {
        if (Object.values(ff.cells).some(cell => cell?.[name] != null) && !Number.isInteger(ff[`${name}ProjectionVersion`])) {
          errors.push(`${where}: ${name} cells need an integer ${name}ProjectionVersion — the report card grades them under it`);
        }
      }
      if (ff.listBenchmark != null) {
        const { version, targetSeason, cells } = ff.listBenchmark;
        const axis = ff.sourceReceipts?.scales;
        if (version !== 1 || !targetSeason || targetSeason !== ff.targetSeason || !axis?.consensus?.bands?.length
          || Object.keys(cells ?? {}).length !== Object.keys(ff.cells).length) {
          errors.push(`${where}: invalid list benchmark version, season, scale or roster`);
        } else {
          for (const key of Object.keys(ff.cells)) for (const bracket of BRACKETS) {
            const p = cells?.[key]?.[bracket];
            if (p === null) continue;
            if (!Number.isFinite(p?.score) || p.score < 0 || p.score > 100 || p.tier !== consensusTier(p.score, axis)
              || !Array.isArray(p.publishers) || !p.publishers.length || !p.publishers.every(id => typeof id === "string" && id)
              || new Set(p.publishers).size !== p.publishers.length) {
              errors.push(`${where}: invalid list benchmark for "${key}" ${bracket}, expected a prediction or explicit null`);
            }
          }
        }
      }
    }
  }

  errors.push(...validateKnownBugs(knownBugs, { specs, isoOk, urlOk, hostOk, ptrBuilds }));
  if (opts.fullRoster) {
    errors.push(...emptyConsensusErrors({ specs, sources, scales, seasonFinal }));
    const unfrozen = missingFreezeProblem(frozenForecast);
    if (unfrozen) errors.push(unfrozen);
  }
  return errors;
}

/* THE FORECAST OF THE CYCLE THAT JUST SHIPPED MUST BE ON FILE (2026-12-21, audit B5). The
   season switch moves SNAPSHOT_PHASE from "12.2-ptr" to "12.2-live". Without a freeze from
   the PTR phase the report card has nothing to grade and the page falls back to the forecast
   of the cycle before, and until this check nothing said so. An error, not a warning: only a
   reviewed edit can cause it, and it is caught while the switch commit is still a draft. */
export function missingFreezeProblem(frozenForecast, phase = SNAPSHOT_PHASE) {
  const [, patch] = /^(.+)-live$/.exec(phase) ?? [];
  if (!patch || frozenForecast?.phase === `${patch}-ptr`) return null;
  return `forecast: SNAPSHOT_PHASE is "${phase}" but no forecast of the ${patch} cycle was frozen (newest in data/forecasts/: ${frozenForecast ? `"${frozenForecast.phase}" of ${frozenForecast.date}` : "none"}). ` +
    `Run "node src/snapshot.mjs <date> --frozen" on the last commit before the launch label, with the date of its newest data/history file, and add its two files to the switch (docs/s3-flip-runbook.md)`;
}

/* A BRACKET WITH NO LETTER AT ALL (2026-12-21, audit B4). A list counts only when its pages
   describe the live season, and the frozen lane holds letters of the live season alone. So a
   season switch made before any outlet has published the new season empties the consensus, and
   until this check 80 dashes passed validation, the build and the nightly's gates. */
export function emptyConsensusErrors({ specs, sources, scales, seasonFinal }, liveSeason = PHASES.liveSeason) {
  const errors = [], lists = (sources ?? []).filter(s => s.kind === "tier-list" && isLiveEra(s));
  for (const bracket of ["raid", "mplus"]) {
    let lettered;
    try {
      lettered = (specs ?? []).some(s => consensusFor(s.ratings?.[bracket], lists, scales, bracket, liveSeason,
        frozenLettersFor(seasonFinal, `${s.class}|${s.spec}`, bracket, liveSeason)));
    } catch (error) {
      if (!/^(Unknown scale|Tier )/.test(error.message)) throw error;
      continue; // a tier outside its scale has its own error above
    }
    if (lettered) continue;
    const counts = lists.filter(s => sourceSeasonOk(s, bracket, liveSeason)).map(s => s.id);
    const shows = s => [...new Set((s.pages ?? []).filter(pg => !pg.ancillary && pg.bracket === bracket).map(pg => pg.seasonVerified ?? "unlabelled"))].join("/") || "no page";
    errors.push(`consensus: no spec has a ${bracket === "raid" ? "raid" : "Mythic+"} letter, so the whole column would publish as dashes. PHASES.liveSeason is "${liveSeason}", and ` +
      (counts.length ? `the list(s) that describe it (${counts.join(", ")}) have rated nobody` : "no tier list describes that season yet") +
      `. Seasons their pages show: ${lists.map(s => `${s.id} ${shows(s)}`).join(", ") || "none"}. If this is a season switch, wait until at least two lists publish the new season (docs/s3-flip-runbook.md)`);
  }
  return errors;
}

/* --- known bugs (owner decision 2026-12-06) ---
   data/known-bugs.json lists bugs reported in a spec's class or spec kit, shown in the spec
   drawer and as a BUG mark on the row. Display only: no forecast, consensus or tally reads
   it. Every entry says where it happens (realm + patch), when it was reported and by whom
   (`source` on a citation host, or `sourceLabel` "<Who> (<Server> #channel) — Discord"),
   and a fixed entry says when and where the fix was announced (an official post or round-up
   on a citation host), so a reader can check both ends. Optional file: absent = no bugs.
   `checkedThrough` (2026-12-08) is ptr-watch's receipt: the date of the newest patch-feed
   entry the open bugs were compared with. It may not run ahead of the feed, or an entry
   logged later would read as already compared and the digest would never ask for it. */
const BUG_FIELDS = new Set(["id", "class", "spec", "realm", "patch", "title", "detail", "reported", "source", "sourceLabel", "status", "fixed", "fixedSource"]);
export function validateKnownBugs(knownBugs, { specs, isoOk, urlOk, hostOk, ptrBuilds = null }) {
  const errors = [];
  if (knownBugs == null) return errors;
  const where = "known-bugs.json";
  if (!Array.isArray(knownBugs.bugs)) { errors.push(`${where}: needs a "bugs" array`); return errors; }
  if (knownBugs.checkedThrough != null) {
    const through = knownBugs.checkedThrough;
    isoOk(through, `${where}: checkedThrough`);
    const newest = (ptrBuilds?.builds ?? []).map(b => b?.date).filter(d => typeof d === "string" && ISO_DATE.test(d)).sort().at(-1) ?? null;
    if (typeof through === "string" && ISO_DATE.test(through) && newest !== null && through > newest) {
      errors.push(`${where}: checkedThrough ${through} is after the newest patch-feed entry (${newest}); it is the date of the newest entry the open bugs were compared with`);
    }
  }
  const specsOf = new Map();
  for (const s of specs ?? []) { if (!specsOf.has(s.class)) specsOf.set(s.class, new Set()); specsOf.get(s.class).add(s.spec); }
  const seen = new Set();
  for (const bug of knownBugs.bugs) {
    const id = bug?.id, w = `${where}: bug "${id}"`;
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(id)) { errors.push(`${where}: every bug needs an id of lowercase letters, digits and dashes (got ${JSON.stringify(id)})`); continue; }
    if (seen.has(id)) errors.push(`${where}: duplicate bug id "${id}"`);
    seen.add(id);
    for (const k of Object.keys(bug)) if (!BUG_FIELDS.has(k)) errors.push(`${w} has unknown field "${k}"`);
    if (!specsOf.has(bug.class)) errors.push(`${w} class "${bug.class}" is not a roster class`);
    else if (bug.spec != null && !specsOf.get(bug.class).has(bug.spec)) errors.push(`${w} spec "${bug.spec}" is not a ${bug.class} spec (omit spec for a class-wide bug)`);
    if (!BUILD_REALMS.includes(bug.realm)) errors.push(`${w} realm "${bug.realm}" invalid (live|ptr)`);
    if (typeof bug.patch !== "string" || !PATCH_VERSION.test(bug.patch)) errors.push(`${w} patch must be a dotted version like "12.2" (got ${JSON.stringify(bug.patch)})`);
    if (typeof bug.title !== "string" || !bug.title.trim() || bug.title.length > 160) errors.push(`${w} needs a title of 1-160 characters`);
    if (bug.detail != null && (typeof bug.detail !== "string" || bug.detail.length > 500)) errors.push(`${w} detail must be a string of at most 500 characters`);
    if (!bug.reported) errors.push(`${w} needs a reported date (the day the source reported it)`);
    isoOk(bug.reported, `${w} reported`);
    if (!bug.source === !bug.sourceLabel) errors.push(`${w} needs exactly one of source (a URL) or sourceLabel ("<Who> (<Server> #channel) — Discord")`);
    if (bug.source != null) { urlOk(bug.source, `${w} source`); hostOk(bug.source, WRITEUP_HOSTS, `${w} source`); }
    if (bug.sourceLabel != null && (typeof bug.sourceLabel !== "string" || !/^\S.* — Discord$/.test(bug.sourceLabel))) errors.push(`${w} sourceLabel must read "<Who> (<Server> #channel) — Discord"`);
    if (bug.status === "open") {
      if (bug.fixed != null || bug.fixedSource != null) errors.push(`${w} is open but carries fixed/fixedSource`);
    } else if (bug.status === "fixed") {
      if (!bug.fixed || !bug.fixedSource) errors.push(`${w} is fixed and needs fixed (date) + fixedSource (the post that announced the fix)`);
      isoOk(bug.fixed, `${w} fixed`);
      if (bug.fixed && bug.reported && bug.fixed < bug.reported) errors.push(`${w} fixed ${bug.fixed} is before reported ${bug.reported}`);
      urlOk(bug.fixedSource, `${w} fixedSource`);
      hostOk(bug.fixedSource, WRITEUP_HOSTS, `${w} fixedSource`);
    } else errors.push(`${w} status "${bug.status}" invalid (open|fixed)`);
  }
  return errors;
}

export const SET_KEYWORD = /\b(?:tier|class)[ -]sets?\b|\b[24][ -](?:set|piece)\b|\b[24]\s?pc\b|\bset bonus/i;
/* The date of the newest of these entries that touches this spec's set, "" when none does. */
export function newestSetLineDate(spec, builds) {
  // Both highlight conventions in the wild: the feed's "Spec Class — …" prefix and
  // the skill-documented "(Class — Spec)" suffix (em-dash or hyphen).
  const names = [`${spec.spec} ${spec.class}`, `(${spec.class} — ${spec.spec})`, `(${spec.class} - ${spec.spec})`];
  const newestNamed = builds
    .filter(b => (b.highlights ?? []).some(h => typeof h === "string" && names.some(n => h.includes(n)) && SET_KEYWORD.test(h)))
    .reduce((m, b) => (b.date > m ? b.date : m), "");
  /* CLASS-WIDE set lines count too (audit 2026-08-14). The matcher above only sees a
     spec's own NAME, but `specBuildChanges` also routes "Warrior (class-wide) — …" lines
     to every spec of the class, so a set bonus revised class-wide reached all three
     drawers while owing no `tierSet.asOf` upkeep from any of them. Rather than restate
     the routing rule here — it is subtle (a "Class (…)" line is only whole-class when it
     carries the class-wide sentinel; otherwise it is a HERO-TREE scope that attaches only
     where specsAffected names the spec) and a second copy would drift — ask
     specBuildChanges directly, so the gate sees exactly the lines the drawer shows.
     Latent when written: the feed carried 0 such lines, so this fires on nothing today. */
  const newestRouted = specBuildChanges(spec, { builds })
    .filter(b => (b.lines ?? []).some(l => l.classWide && SET_KEYWORD.test(l.text)))
    .reduce((m, b) => (b.date > m ? b.date : m), "");
  return newestRouted > newestNamed ? newestRouted : newestNamed;
}

/* The feed entries the tier-set upkeep gate reads (cycle-aware since the 12.2 open commit,
   2026-12-04; docs/122-ptr-cycle-runbook.md, "Class sets"). `spec.tierSet` is the LIVE
   season's set as fact. While a PTR cycle is open, a set line in a PTR-realm entry describes
   the NEXT season's bonuses, or PTR edits to the live ones that have not shipped, so it owes
   the live field no upkeep: those reads go in the cycle's writeup `set2`/`set4` and move to
   `tierSet` at the season flip. Before this, the gate counted every entry, and the first
   Eclipse development-notes post (92 set-keyword lines, counted 2026-12-05 UTC: Season 3
   class-set bonuses and 12.2 edits to the Season 2 ones) would have demanded 12.2 PTR
   bonuses in the live Season 2 field the night it was logged.
   Between cycles every dated entry counts, exactly as before, so once the flip sets
   `PHASES.ptr` back to null the closed cycle's set lines oblige `tierSet` again until the
   flip commit moves it to the new season's set. A live-realm entry always counts. */
export function tierSetUpkeepBuilds(builds, phases = PHASES) {
  const cycleOpen = openCycle(phases) != null;
  return (builds ?? []).filter(b => ISO_DATE.test(b?.date ?? "") && !(cycleOpen && buildRealmOf(b) === "ptr"));
}

export async function loadData(root) {
  const read = async name => JSON.parse(await readFile(path.join(root, "data", name), "utf8"));
  const [specs, sources, scales, community, ptrBuilds, creatorTakes] = await Promise.all([
    read("specs.json"), read("sources.json"), read("scales.json"),
    read("community.json"), read("ptr-builds.json"), read("creator-takes.json")
  ]);
  // History snapshots from data/history/, newest first. The cap bounds two consumers:
  // movement baselines (pickBaseline stops at the first DIFFERING snapshot, so any cap
  // ≥ a few days is plenty there) AND the drawer Timeline sparklines + the post-launch
  // forecast report card (historySeries), which want the WHOLE pre-launch window. At
  // daily cadence 120 covers ~4 months (the full 12.1-PTR → early-S2 horizon) without
  // truncating the Timeline as the season runs long. A missing directory means "no
  // history yet"; any OTHER failure (unreadable/corrupt JSON) throws — a corrupt history
  // file must error, not silently zero the movement feature.
  let historySnapshots = [];
  try {
    const dir = path.join(root, "data", "history");
    const files = (await readdir(dir)).filter(f => f.endsWith(".json")).sort().reverse().slice(0, 120);
    historySnapshots = await Promise.all(files.map(async f => JSON.parse(await readFile(path.join(dir, f), "utf8"))));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  // Transcript queue is optional (repos without the transcript lane), but corrupt
  // JSON must error, not silently drop the queue.
  let pendingTranscripts = null;
  try {
    pendingTranscripts = await read("pending-transcripts.json");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  // This ledger is presentation/provenance only; it never opens a forecast cycle.
  let officialNotes = null;
  try {
    officialNotes = await read("official-notes.json");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  let wclCoverage = null;
  try { wclCoverage = await read("wcl-coverage.json"); }
  catch (error) { if (error?.code !== "ENOENT") throw error; }
  // Known bugs (2026-12-06) are display-only and optional; corrupt JSON still errors.
  let knownBugs = null;
  try { knownBugs = await read("known-bugs.json"); }
  catch (error) { if (error?.code !== "ENOENT") throw error; }
  let creatorPredictions = null;
  try { creatorPredictions = await read("creator-predictions.json"); }
  catch (error) { if (error?.code !== "ENOENT") throw error; }
  // Frozen final-season letters (data/season-final.json). Optional — absent means no
  // outlet has moved ahead of the live season yet, which reproduces the pre-2026-08-09
  // consensus exactly. Corrupt JSON must error rather than silently un-freeze a source,
  // because the silent failure mode is a consensus that quietly loses a contributor.
  let seasonFinal = null;
  try {
    seasonFinal = await read("season-final.json");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  /* The frozen pre-launch forecast artifact (data/forecasts/frozen-<date>.json, written
     once by `snapshot.mjs --frozen`; Gate-0 immutable). DECISION 2: after the phase flip
     this file — not the live projection machinery — is the render source for the forecast
     column, so the page keeps showing the forecast that was actually declared instead of
     recomputing one off the settled consensus (measured: 37 of 80 letters would silently
     differ — a forecast that already knows the answer). buildPayload decides WHEN it
     applies (artifact phase vs SNAPSHOT_PHASE); this only loads it. Newest artifact wins
     if several exist. Absent dir/file → null (the whole pre-freeze history of the
     project); corrupt JSON throws — silently dropping the record would silently switch
     the column back to live recomputation, which is the exact failure this lane exists
     to prevent. */
  let frozenForecast = null;
  try {
    const fDir = path.join(root, "data", "forecasts");
    const newest = (await readdir(fDir)).filter(f => /^frozen-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1);
    if (newest) frozenForecast = JSON.parse(await readFile(path.join(fDir, newest), "utf8"));
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  // Historical ledgers are immutable, cycle-specific accounting evidence. Load only
  // the exact freeze match; never attach an earlier cycle's predictions to a new one.
  let sourcePredictions = null;
  try {
    const pDir = path.join(root, "data", "predictions");
    const ledgers = await Promise.all((await readdir(pDir)).filter(f => f.endsWith(".json")).sort()
      .map(async f => JSON.parse(await readFile(path.join(pDir, f), "utf8"))));
    const matches = ledgers.filter(l => l.forecastDate === frozenForecast?.date);
    if (matches.length > 1) throw new Error("source predictions: multiple ledgers name the same frozen forecast");
    sourcePredictions = matches[0] ?? null;
  } catch (error) { if (error?.code !== "ENOENT") throw error; }
  return { specs, sources, scales, community, ptrBuilds, creatorTakes,
           historySnapshot: historySnapshots[0] ?? null, historySnapshots, pendingTranscripts,
           seasonFinal, frozenForecast, officialNotes, wclCoverage, sourcePredictions, creatorPredictions, knownBugs };
}

/* SEASON-AHEAD BUT NEVER RE-MERGED — a WARNING, deliberately not an error (audit 2026-08-14).

   `seasonVerified` is a statement about the PAGE; the letters live in spec.ratings and are
   written by a separate merge step. When an outlet moves season, era-verify records the flip
   immediately — but if the merge cannot land, the registry says "this outlet describes the
   next season" while the stored letters are still last season's. consensusFor is protected
   from that split by the frozen lane; the FORECAST is not: nextPatchTierSources admits the
   outlet on the strength of the page, and ptrTierRead then reads last season's letters as a
   next-patch opinion at weight .30.

   The signature is exact and cheap to test: an outlet's stored letters being IDENTICAL to its
   own frozen final-season record on every spec, when a genuine re-merge moves 19-29 of 40.
   Measured 2026-08-14 across all six ahead source×bracket pairs — method/raid 28 moved,
   method/mplus 22, wowhead/raid 29, wowhead/mplus 19, icyveins/raid 23, and icyveins/mplus
   0 of 40. That one is the real thing: its S2 pages publish S+/B+ while the `icyveins` scale
   has five bands, so the merge is blocked pending an owner edit to scales.json (flip runbook
   step 3/4).

   WHY A WARNING. The condition is true right now, so an error would fail validate, the build
   and the nightly publish gate every night until the 08-18 re-merge — buying strictness by
   breaking the pipeline for four days. Promote it to an error once icyveins/mplus is clean;
   the check itself does not change, only the caller's reaction to it. */
const MIN_COMPARED = 10;
export function seasonLetterWarnings({ specs, sources, seasonFinal }, liveSeason = PHASES.liveSeason) {
  const warnings = [];
  for (const source of sources ?? []) {
    if (source.kind !== "tier-list" || !isLiveEra(source)) continue;
    for (const bracket of ["raid", "mplus"]) {
      if (aheadSeasonFor(source, bracket, liveSeason) == null) continue;
      const frozen = seasonFinal?.[liveSeason]?.[source.id]?.[bracket]?.letters;
      if (!frozen) continue; // nothing to compare against; the archive test covers absence
      let compared = 0, identical = 0;
      for (const spec of specs ?? []) {
        const was = frozen[`${spec.class}|${spec.spec}`];
        if (was === undefined) continue;
        compared++;
        if ((spec.ratings?.[bracket]?.[source.id] ?? null) === was) identical++;
      }
      if (compared >= MIN_COMPARED && identical === compared) {
        warnings.push(`${source.id}/${bracket}: page verifies as season-ahead, but all ${compared} stored letters are identical to its frozen ${liveSeason} record — the letters were never re-merged, so the 12.1 forecast is reading ${liveSeason} letters as a next-patch opinion`);
      }
    }
  }
  return warnings;
}

/* A key written twice in one object (audit 2026-12-21, A9). JSON.parse keeps the last value
   and says nothing, so a second "method" in a spec's ratings published a letter a reviewer
   reading the first one never saw. Only the raw text shows it. Expects text that already
   parses; compares decoded keys, so "\u006dethod" repeats "method". */
export function repeatedKeys(text) {
  const found = [], stack = [];
  for (const m of text.matchAll(/"[^"\\]*(?:\\.[^"\\]*)*"(\s*:)?|[{}[\],]/g)) {
    const top = stack.at(-1);
    if (m[0] === "{") stack.push({ keys: new Set(), at: null });
    else if (m[0] === "[") stack.push({ keys: null, at: 0 });
    else if (m[0] === "}" || m[0] === "]") stack.pop();
    else if (m[0] === ",") { if (!top.keys) top.at++; }
    else if (m[1] !== undefined) {
      const key = JSON.parse(m[0].slice(0, -m[1].length));
      top.at = key;
      if (top.keys.has(key)) found.push({ path: stack.map(f => f.at).join("."), line: text.slice(0, m.index).split("\n").length });
      top.keys.add(key);
    }
  }
  return found;
}

/** Repeated keys in every JSON file under data/, including the ones loadData never reads. */
export async function repeatedKeyErrors(root) {
  const files = (await readdir(path.join(root, "data"), { recursive: true })).filter(f => f.endsWith(".json")).sort();
  const errors = await Promise.all(files.map(async f => repeatedKeys(await readFile(path.join(root, "data", f), "utf8"))
    .map(k => `data/${f.replaceAll("\\", "/")} line ${k.line}: ${k.path} is written twice in one object; JSON keeps only the last value`)));
  return errors.flat();
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const data = await loadData(root);
  const errors = [...await repeatedKeyErrors(root), ...validateData(data, { fullRoster: true })];
  if (errors.length) {
    console.error(`✗ ${errors.length} validation error(s):`);
    for (const error of errors) console.error("  - " + error);
    process.exit(1);
  }
  const warnings = seasonLetterWarnings(data);
  for (const warning of warnings) console.warn("⚠ " + warning);
  console.log(`✓ data valid — ${data.specs.length} specs, ${data.specs.filter(s => s.ptr).length} PTR-tracked${warnings.length ? ` (${warnings.length} warning${warnings.length === 1 ? "" : "s"})` : ""}`);
}
