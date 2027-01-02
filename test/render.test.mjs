import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { expertRead, EXPERT_MIN, dataHealth, fightLabels, metricRanks, outlookFor as outlookForScoped, movementFor, projectionMovementFor, snapshotStateOf, pickBaseline, dummyDomeScores as dummyDomeScoresScoped, classifyHighlight, tallyText, projectionFor as projectionForScoped, ptrTierRead, historySeries, specBuildChanges, PROJECTION_VERSION, RANK_VERSION, CONSENSUS_VERSION } from "../src/render.mjs";
import { forecastScope, ptrMetricNamesFor, frozenForecastActive, phasePatch, SNAPSHOT_PHASE } from "../src/render.mjs";
import { BUILD_REALMS, buildRealmOf, feedEntryLabel, comparePatchVersions, PATCH_VERSION } from "../src/render.mjs";
import { retainedRatings, latestSpecTuning, eligibleWriteup } from "../src/render.mjs";
import { hasForecast, PROJECTION_MODELS, UNPUBLISHED_MODELS, SHADOW_PROJECTION_VERSION, TRIAL_PROJECTION_VERSION, RIVAL_PROJECTION_VERSION, FORMER_PROJECTION_VERSION, projections, publicationPayload, applyFrozenForecast } from "../src/render.mjs";
import { LIVE_SERIES, measuredField, normalPoint, normalShare, shownChance } from "../src/render.mjs";
import { PHASES } from "../src/normalize.mjs";
import { ARCHON_SERIES } from "../src/archon-capture.mjs";
import { STABLE_SERIES } from "../src/stable-metric-parsers.mjs";

/* The published model is v18; its cases are at the end of this file and pass V18, after those of
   v17, which it replaced. The fixtures below pin v15, which runs unpublished as the rival, so the
   wrapper defaults to it.
   v15 uses v14's D3 weights and keeps v13 as its unpublished shadow (render.mjs, the v15
   note). Fixtures that pin v13's exact arithmetic pass V13 on purpose: that arithmetic
   still runs every build. v14's own arithmetic has its tests at the end of this file. */
const V13 = PROJECTION_MODELS[13];
const V14 = PROJECTION_MODELS[14];
const V15 = PROJECTION_MODELS[15];
/* v15 does not read raid testing (2026-12-17). V16 is the same model with it,
   so a fixture about the raid term's arithmetic passes V16. */
const V16 = PROJECTION_MODELS[16];

/* The specialist-take lane is keyed on the CURRENT cycle's marker (PHASES.ptr) and is
   CLOSED between cycles: post-flip, ptr is null until the 12.2 thread appears, no take
   can read as future-era, and expertRead returns null for ANY input — the frozen
   forecast (B6) carries the pre-launch read through that window. The zone-56 M+ lookup
   dies with it (PTR_METRIC_NAMES derives from the marker); the raid testing key is a
   frozen data key and survives. Fixtures below derive their marker from PHASES so they
   exercise the full machinery whenever a cycle is open, and pin the documented
   closed-lane behaviour when it is not — the full assertions come back by themselves
   the day a 12.2 marker lands in PHASES.ptr. */
const CYCLE_OPEN = PHASES.ptr != null;
// Between cycles, the closed cycle whose series the data still holds (forecastScope storedMarker).
const MARKER = PHASES.ptr?.marker ?? `${PHASES.liveLabel} PTR`; // fixture text; matches nothing while closed

/* The fixtures below test the model's ARITHMETIC, not its evidence window. Since
   2026-12-01 an open cycle admits only its own evidence (PHASES.ptr.since: writeups and
   Dummy Dome rows dated on or after it, PTR-realm feed entries naming its patch, meta
   notes dated on or after it), and these fixtures are undated or dated in mid-2026 by
   design. So they run through wrappers that keep everything about the real scope (the
   marker, the series names) and drop only the window. Between cycles there is no window
   and the wrappers change nothing. The window has its own tests at the end of this file,
   which pass an explicit scope. */
const MODEL_SCOPE = { ...forecastScope(PHASES), cycle: null };
const outlookFor = (spec, ptrBuilds, takes = [], scope = MODEL_SCOPE) =>
  outlookForScoped(spec, ptrBuilds, takes, scope);
const projectionFor = (spec, bracket, scales, metaNotes = [], sources = [], takes = [], anchor = null, scope = MODEL_SCOPE, model = V15, average = null) =>
  projectionForScoped(spec, bracket, scales, metaNotes, sources, takes, anchor, scope, model, average);
const dummyDomeScores = (specs, scope = MODEL_SCOPE) => dummyDomeScoresScoped(specs, scope);
/* Series names come from the one name contract, keyed the way the model keys them: the
   open cycle's marker, else the closed cycle's stored one. A fixture that spelled
   "12.1 PTR …" out would stop resolving the day a 12.2 marker lands. The literal spelling
   is pinned once, in "the series-name contract" below. */
const NAMES = ptrMetricNamesFor(MARKER);
const RAID_TESTING = NAMES.raidTestingScore.DPS;
const dummyRowName = count => `Median raw DPS (${MARKER} Dummy Dome, ${count}T)`;

/* Stamp a fixture snapshot as current-version. An UNSTAMPED snapshot means version 1 —
   every snapshot written before the markers existed came from the v1 formulas — so a
   fixture that means "same version as now" has to say so, exactly like snapshot.mjs does.
   Tests that exercise the CROSS-version path deliberately skip this. */
const cur = snap => ({ ...snap, projectionVersion: PROJECTION_VERSION, rankVersion: RANK_VERSION,
  consensusVersion: CONSENSUS_VERSION });

test("specBuildChanges: spec lines by prefix, class-wide lines by build membership", () => {
  const builds = { builds: [
    { date: "2026-07-14", forumPostNumber: 14, forumUrl: "https://example.com/t/1/14",
      specsAffected: ["Havoc Demon Hunter", "Devourer Demon Hunter", "Demon Hunter (class-wide)", "Survival Hunter"],
      highlights: [
        "Havoc Demon Hunter Inertia effect now increases damage by 12% (was 18%).",
        "Devourer Demon Hunter Hungering Slash bug fixed.",
        "Demon Hunter (class-wide) Sigils radius increased.",
        "Survival Hunter Flamefang-Pitch removed."
      ] },
    { date: "2026-07-01", forumPostNumber: 9, forumUrl: "https://example.com/t/1/9",
      specsAffected: ["Havoc Demon Hunter"],
      highlights: ["Havoc Demon Hunter Blade Dance damage increased by 6%."] },
    { date: "2026-06-24", forumPostNumber: 5, specsAffected: ["Feral Druid"],
      highlights: ["Feral Druid energy regen up."] }
  ] };
  const havoc = specBuildChanges({ class: "Demon Hunter", spec: "Havoc" }, builds);
  assert.equal(havoc.length, 2); // the 06-24 build has no Demon Hunter lines and is omitted
  assert.deepEqual(havoc.map(b => b.date), ["2026-07-14", "2026-07-01"]); // newest first, per feed order
  assert.equal(havoc[0].forumPostNumber, 14);
  assert.equal(havoc[0].forumUrl, "https://example.com/t/1/14");

  // Rewritten 2026-07-24 (D6): this used to assert the class-wide line's ABSENCE. Five
  // real class-level highlights reached no drawer at all, and for nine spec-build pairs
  // the class line was the spec's only line, so the build's date vanished with it.
  // Spec lines lose their redundant prefix; class-wide lines keep their full text and
  // are flagged so the UI can mark them as scope, not spec-specific tuning.
  assert.deepEqual(havoc[0].lines, [
    { text: "Inertia effect now increases damage by 12% (was 18%).", classWide: false },
    { text: "Demon Hunter (class-wide) Sigils radius increased.", classWide: true }
  ]);

  // Still anchored: "Demon Hunter (class-wide)" must never leak into a Hunter spec, and
  // Survival's own line is unaffected by the neighbouring class.
  const survival = specBuildChanges({ class: "Hunter", spec: "Survival" }, builds);
  assert.deepEqual(survival.map(b => b.date), ["2026-07-14"]);
  assert.deepEqual(survival[0].lines, [{ text: "Flamefang-Pitch removed.", classWide: false }]);
  assert.ok(!survival[0].lines.some(l => /Sigils/.test(l.text)));
  assert.deepEqual(specBuildChanges({ class: "Warrior", spec: "Arms" }, builds), []);
});

test("specBuildChanges: a class-wide line reaches only the specs that build says it touched", () => {
  // The reason scoping is by specsAffected and not by matching "<Class> (" in the text:
  // "Death Knight (San'layn) …" would otherwise attach to Frost DK, which is not a
  // San'layn spec — and the build data already says so.
  const builds = { builds: [{
    date: "2026-07-21", forumPostNumber: 16,
    specsAffected: ["Blood Death Knight", "Unholy Death Knight"],
    highlights: ["Death Knight (San'layn) Blood-Soaked Ground now reduces physical damage taken by 8% (was 5%)."]
  }] };
  const blood = specBuildChanges({ class: "Death Knight", spec: "Blood" }, builds);
  assert.equal(blood.length, 1);
  assert.equal(blood[0].lines[0].classWide, true);
  assert.equal(blood[0].date, "2026-07-21"); // the build's DATE survives with it

  // Frost DK is omitted from specsAffected, so the line must not reach it
  assert.deepEqual(specBuildChanges({ class: "Death Knight", spec: "Frost" }, builds), []);
});

test("outlookFor: verdict wins; tuning-line balance covers writeup-less specs", () => {
  const builds = { builds: [{
    date: "2026-06-30",
    specsAffected: ["Feral Druid", "Mage (class-wide)", "Frost Death Knight"],
    highlights: [
      "Feral Druid — Blood Spattered increases Ferocious Bite damage by 8% (was 2%).",
      "Frost Death Knight — Obliterate damage reduced by 25%."
    ]
  }] };
  const positive = outlookFor({ class: "X", spec: "Y", ptr: { verdict: "Positive" } }, builds);
  assert.equal(positive.direction, "up");
  const feral = outlookFor({ class: "Druid", spec: "Feral", ptr: null }, builds);
  assert.equal(feral.direction, "up"); // buff line, no writeup
  assert.equal(feral.builds, 1);
  const frostDk = outlookFor({ class: "Death Knight", spec: "Frost", ptr: null }, builds);
  assert.equal(frostDk.direction, "down"); // nerf line
  assert.equal(outlookFor({ class: "Rogue", spec: "Outlaw", ptr: null }, builds), null); // untouched
});

test("outlookFor: no cross-class substring collisions (class-wide or prose mentions)", () => {
  // "Demon Hunter (class-wide)" must NOT count toward a Hunter spec, and a class-wide
  // Warrior line that names Arms in prose must NOT be tallied as an Arms nerf.
  const builds = { builds: [{
    date: "2026-06-30",
    specsAffected: ["Demon Hunter (class-wide)", "Warrior (class-wide)", "Arms Warrior"],
    highlights: [
      "Demon Hunter (class-wide) — Demon Hunters can now equip daggers.",
      "Warrior (class-wide) — Rend is now exclusive to Arms; its Rage cost is reduced to 10.",
      "Arms Warrior — Ignore Pain absorb increased by 25%."
    ]
  }] };
  // Beast Mastery Hunter is untouched — "Demon Hunter (class-wide)" must not match "Hunter".
  assert.equal(outlookFor({ class: "Hunter", spec: "Beast Mastery", ptr: null }, builds), null);
  // Arms: only the genuine "Arms Warrior — … increased" line counts (buff); the class-wide
  // "… reduced …" prose mention of Arms must be ignored → direction up, not flat.
  const arms = outlookFor({ class: "Warrior", spec: "Arms", ptr: null }, builds);
  assert.equal(arms.direction, "up");
  assert.deepEqual([arms.buffs, arms.nerfs], [1, 0]);
});

test("movementFor computes tier steps and rank deltas vs a snapshot", () => {
  const scales = { consensus: { bands: [{ tier: "S", min: 88 }, { tier: "A", min: 58 }, { tier: "B", min: 0 }] } };
  const specs = [{
    class: "C", spec: "S", role: "DPS",
    consensus: { raid: { tier: "A" }, mplus: { tier: "B" } },
    metrics: [{ source: "warcraftlogs", bracket: "raid", name: "Median rDPS", value: 1, rank: 2 }]
  }];
  const snap = cur({ date: "2026-06-24", specs: { "C|S": {
    consensus: { raid: "B", mplus: "B" }, ranks: { "warcraftlogs|raid|Median rDPS": 5 }
  } } });
  movementFor(specs, scales, snap);
  assert.deepEqual(specs[0].movement, { raid: { delta: 1, was: "B", since: "2026-06-24" } });
  assert.equal(specs[0].metrics[0].rankDelta, 3); // climbed 5 → 2
  // no snapshot → untouched
  const bare = [{ class: "C", spec: "S", consensus: {}, metrics: [] }];
  movementFor(bare, scales, null);
  assert.equal(bare[0].movement, undefined);
});

test("movementFor keys rank deltas by source, so same-name metrics don't collide", () => {
  const scales = { consensus: { bands: [{ tier: "S", min: 0 }] } };
  const specs = [{
    class: "C", spec: "S", role: "DPS", consensus: {},
    metrics: [
      { source: "warcraftlogs", bracket: "raid", name: "Median rDPS", value: 1, rank: 3 },
      { source: "simulationcraft", bracket: "raid", name: "Median rDPS", value: 2, rank: 1 }
    ]
  }];
  const snap = cur({ date: "2026-06-24", specs: { "C|S": { consensus: {}, ranks: {
    "warcraftlogs|raid|Median rDPS": 5, "simulationcraft|raid|Median rDPS": 1
  } } } });
  movementFor(specs, scales, snap);
  assert.equal(specs[0].metrics[0].rankDelta, 2);        // WCL 5 → 3 climbed 2
  assert.equal(specs[0].metrics[1].rankDelta, undefined); // SimC 1 → 1 unchanged, no false delta
});

test("snapshotStateOf round-trips into movementFor (shared key format cannot drift)", () => {
  const scales = { consensus: { bands: [{ tier: "S", min: 88 }, { tier: "A", min: 58 }, { tier: "B", min: 0 }] } };
  const spec = {
    class: "C", spec: "S", role: "DPS",
    consensus: { raid: { tier: "A" }, mplus: { tier: "B" } },
    metrics: [{ source: "warcraftlogs", bracket: "raid", name: "Median rDPS", value: 100, rank: 4 }],
    ptrDummy: { rank: 7, of: 23, score: 61, targets: { "1": 1 } }
  };
  // Snapshot the state exactly as snapshot.mjs would, then move the world and re-compare.
  const snap = cur({ date: "2026-07-01", specs: snapshotStateOf([spec]) });
  assert.equal(snap.specs["C|S"].ranks["warcraftlogs|raid|Median rDPS"], 4);
  assert.deepEqual(snap.specs["C|S"].dummy, { rank: 7, score: 61 });
  const moved = {
    ...spec,
    consensus: { raid: { tier: "S" }, mplus: { tier: "B" } },
    metrics: [{ source: "warcraftlogs", bracket: "raid", name: "Median rDPS", value: 120, rank: 1 }],
    ptrDummy: { rank: 3, of: 23, score: 74, targets: { "1": 1 } }
  };
  movementFor([moved], scales, snap);
  assert.deepEqual(moved.movement, { raid: { delta: 1, was: "A", since: "2026-07-01" } });
  assert.equal(moved.metrics[0].rankDelta, 3);
  assert.equal(moved.ptrDummy.rankDelta, 4); // climbed 7 → 3
  assert.equal(moved.ptrDummy.since, "2026-07-01");
});

test("pickBaseline skips snapshots identical to the present state (post-refresh snapshots)", () => {
  const spec = {
    class: "C", spec: "S", role: "DPS",
    consensus: { raid: { tier: "A" }, mplus: { tier: "B" } },
    metrics: [{ source: "x", bracket: "raid", name: "M", value: 1, rank: 2 }]
  };
  const identical = cur({ date: "2026-07-06", specs: snapshotStateOf([spec]) });       // the CI-rebuild case
  const older = cur({ date: "2026-07-04", specs: { "C|S": { consensus: { raid: "B", mplus: "B" }, ranks: { "x|raid|M": 5 } } } });
  // Newest matches current state → must fall through to the older, differing baseline.
  assert.equal(pickBaseline([spec], [identical, older]), older);
  // Only identical snapshots → no usable baseline (honest zero movement).
  assert.equal(pickBaseline([spec], [identical]), null);
  // No history at all.
  assert.equal(pickBaseline([spec], []), null);
  // An old snapshot that predates the dummy section is compared without it (not "different" by absence).
  const preDummySpec = { ...spec, ptrDummy: { rank: 5, of: 23, score: 50, targets: { "1": 1 } } };
  const preDummySnap = cur({ date: "2026-07-01", specs: snapshotStateOf([spec]) }); // no dummy stored
  assert.equal(pickBaseline([preDummySpec], [preDummySnap]), null, "dummy-only additions must not fake a baseline diff");
});

test("specBuildChanges: a hero-tree scope is not class-wide", () => {
  /* "Class (…)" was read as whole-class for ANY parenthetical, so a hero-tree line
     attached to specs that do not have that tree — the exact mis-attribution this
     function's comment claims to prevent. data/ptr-builds.json already carries the shape
     ("Warlock (Hellcaller hero talents)", "Death Knight (San'layn)"), so this was latent,
     not theoretical (audit 2026-07-25). */
  const builds = { builds: [{ date: "2026-06-30", forumPostNumber: 9,
    specsAffected: ["Warlock (Hellcaller hero talents)", "Affliction Warlock"],
    highlights: ["Warlock (Hellcaller hero talents) Wither ticks 10% faster."] }] };
  const linesFor = spec => specBuildChanges({ class: "Warlock", spec }, builds)[0]?.lines ?? [];

  assert.deepEqual(linesFor("Demonology"), [], "Demonology has no Hellcaller tree");
  assert.deepEqual(linesFor("Destruction"), [], "…nor Destruction");
  assert.deepEqual(linesFor("Affliction"), [
    { text: "Warlock (Hellcaller hero talents) Wither ticks 10% faster.", classWide: true }
  ], "…but a spec the build names outright still gets the line");

  // The genuine whole-class sentinels keep reaching every spec, named or not.
  const wide = { builds: [{ date: "2026-06-23", forumPostNumber: 8,
    specsAffected: ["Warlock (class-wide)"],
    highlights: ["Warlock (class-wide) Soulstone cooldown reduced."] }] };
  for (const spec of ["Affliction", "Demonology", "Destruction"]) {
    assert.equal(specBuildChanges({ class: "Warlock", spec }, wide)[0]?.lines.length, 1,
      `${spec} must still receive a real class-wide line`);
  }
  const allSpecs = { builds: [{ date: "2026-06-23", forumPostNumber: 8,
    specsAffected: ["Hunter (all specs)"], highlights: ["Hunter (all specs) Mark is single-target."] }] };
  assert.equal(specBuildChanges({ class: "Hunter", spec: "Survival" }, allSpecs)[0]?.lines.length, 1,
    "\"(all specs)\" is the same promise worded differently");
});

test("metricRanks ranks within (role, bracket, metric name), #1 = highest", () => {
  const m = (name, value, bracket = "raid") => ({ source: "x", bracket, name, value });
  const specs = [
    { class: "A", spec: "S1", role: "DPS", metrics: [m("Median rDPS", 100), m("Popularity", 5)] },
    { class: "B", spec: "S2", role: "DPS", metrics: [m("Median rDPS", 120), m("Popularity", 2)] },
    { class: "C", spec: "S3", role: "Healer", metrics: [m("Median rDPS", 90)] }, // different role: own group
  ];
  metricRanks(specs);
  assert.deepEqual([specs[1].metrics[0].rank, specs[1].metrics[0].of], [1, 2]);
  assert.deepEqual([specs[0].metrics[0].rank, specs[0].metrics[0].of], [2, 2]);
  assert.deepEqual([specs[0].metrics[1].rank], [1]); // popularity ranked separately
  assert.deepEqual([specs[2].metrics[0].rank, specs[2].metrics[0].of], [1, 1]);
});

test("classifyHighlight: resource terms invert direction; '(was N%)' idiom decides by value", () => {
  // plain stat direction
  assert.equal(classifyHighlight("Obliterate damage increased by 8%."), "buff");
  assert.equal(classifyHighlight("Kingsbane damage reduced by 15%."), "nerf");
  // resource/tempo inversion — the old word-count called both of these wrong
  assert.equal(classifyHighlight("Deathmark's cooldown has been reduced by 30 seconds."), "buff");
  assert.equal(classifyHighlight("Fan of Knives Energy cost increased by 5."), "nerf");
  // "X by N% (was M%)" — the verb lies, the values don't
  assert.equal(classifyHighlight("Deathmark increases the damage of your Rupture by 75% (was 100%)."), "nerf");
  assert.equal(classifyHighlight("Shrouded Suffocation increases Garrote damage by 30% (was 20%)."), "buff");
  assert.equal(classifyHighlight("Deal Fate now has a 60% chance to grant a combo point (was 100%)."), "nerf");
  // resource + (was) inversion: a longer cooldown is a nerf even though the value rose
  assert.equal(classifyHighlight("Vendetta cooldown increased to 3 minutes (was 2)."), "nerf");
  // no signal
  assert.equal(classifyHighlight("Poison Bomb's visual has been adjusted."), null);
});

test("classifyHighlight: plural resource terms count (audit 2026-07-24 C1)", () => {
  // The real 2026-07-14 Holy Priest line published as a NERF because the trailing "s"
  // killed the word boundary — both of its official lines are buffs.
  assert.equal(classifyHighlight("Flash Heal and Prayer of Healing mana costs reduced by 10%."), "buff");
  assert.equal(classifyHighlight("Rune Strike cooldowns reduced by 5s."), "buff");
  assert.equal(classifyHighlight("Arcane Blast now costs 20 Focus (was 25)."), "buff");
  // singular still behaves exactly as before
  assert.equal(classifyHighlight("Fan of Knives Energy cost increased by 5."), "nerf");
});

test("classifyHighlight: the '(was N <unit>)' idiom, decimals, and unit mismatch (audit L1 / 2026-07-24 C2)", () => {
  // reported by the 2026-07-23 audit, never actioned — a bare unit made the branch miss
  assert.equal(classifyHighlight("Cooldown now 90 sec (was 60 sec)."), "nerf");
  // the clause splitter must not split inside a decimal ("4.5 seconds")
  assert.equal(
    classifyHighlight("Blightburst now causes Putrefy to extend the duration of plagues by 3 seconds (was 4.5 seconds)."),
    "nerf");
  // a trailing phrase inside the paren is fine…
  assert.equal(classifyHighlight("Slayer Opportunist now grants 20% damage (was 10% each)."), "buff");
  // …but a SECOND number in it makes the comparison meaningless — skip, don't guess
  assert.equal(
    classifyHighlight("Star Cascade now has a 30% chance to launch a Starsurge at 50% effectiveness (was 40% at 70%)"),
    null);
  // disagreeing units are incomparable: this is a 3x buff, not a cut from 20 to 1
  assert.equal(classifyHighlight("Hogstrider now lasts 1 minute (was 20 seconds)."), null);
  // …while equivalent units still compare
  assert.equal(classifyHighlight("Cooldown now 90 sec (was 60 seconds)."), "nerf");
});

test("classifyHighlight: a resource DELTA is not a resource LEVEL", () => {
  // A bigger cooldown is a nerf; a bigger cooldown *reduction* is a buff. Both real lines.
  assert.equal(
    classifyHighlight("Scalecommander Wingleader now reduces Deep Breath cooldown by 1s per target struck (was 0.5s)."),
    "buff");
  assert.equal(
    classifyHighlight("Wildfire Shells now grants 5 seconds of Wildfire Bomb cooldown reduction (was 2 seconds)."),
    "buff");
  // the delta rule is scoped to resource clauses, so the plain higher-is-better reading
  // still wins where it is already correct
  assert.equal(
    classifyHighlight("Blood-Soaked Ground now reduces physical damage taken by 8% (was 5%)."),
    "buff");
  assert.equal(classifyHighlight("Deathmark increases the damage of your Rupture by 75% (was 100%)."), "nerf");
});

test("classifyHighlight: the size of a saving is an effect, so less of it is a nerf (audit 2026-12-25, B2)", () => {
  assert.equal(classifyHighlight("Blood Death Knight — Midnight Season 3 4-Set Bonus: the cooldown granted to Dancing Rune Weapon reduced to 1 second (was 2 seconds); San’layn: fixed an issue with its Haste bonus."), "nerf");
  assert.equal(classifyHighlight("The cooldown granted to Dancing Rune Weapon increased to 3 seconds (was 2 seconds)."), "buff");
  assert.equal(classifyHighlight("Cooldown reduction granted by Echo reduced to 1 second (was 2 seconds)."), "nerf");
  assert.equal(classifyHighlight("Echo's cooldown reduction increased to 3 seconds (was 2 seconds)."), "buff");
  assert.equal(classifyHighlight("Echo's cooldown reduction reduced by 50%."), "nerf");
  assert.equal(classifyHighlight("Echo now increases the cooldown recovery rate of Slam by 20%."), "buff");
  assert.equal(classifyHighlight("Cooldown recovery reduced to 10% (was 20%)."), "nerf");
  assert.equal(classifyHighlight("Echo now refunds 3 seconds of Slam's cooldown (was 5 seconds)."), "nerf");
  assert.equal(classifyHighlight("Echo now refunds 50% of Slam's cost (was 30%)."), "buff");
  assert.equal(classifyHighlight("30% of Slam's cost is refunded (was 50%)."), "nerf");
  // A saving with nothing said about its size, and a change to the cooldown itself, read as before.
  assert.equal(classifyHighlight("Slam's cooldown reduced by 5 seconds when refunded."), "buff");
  assert.equal(classifyHighlight("Echo no longer grants cooldown reduction."), "nerf");
  assert.equal(classifyHighlight("Slam's cooldown reduced to 10 seconds (was 12 seconds)."), "buff");
});

test("classifyHighlight: bug-fix notes are not tuning direction (audit 2026-07-24 N4)", () => {
  // Blizzard's fix notes are written with tuning verbs; a bare verb count reads them as
  // buffs. This one line published Brewmaster a full tier up in the 12.1 forecast.
  assert.equal(
    classifyHighlight("Brewmaster Monk — Fixed Flurry Strikes' Physical damage not being correctly increased by Bring Me Another or the Venomous Abyss 4-set bonus."),
    null);
  assert.equal(
    classifyHighlight("Arms Warrior Fixed an issue with the 2-set bonus causing Concussive Slam to trigger Mortal Wounds (bug fix)."),
    null);
  // a REAL change in its own sentence still scores, even when a fix rides along after it
  assert.equal(
    classifyHighlight("Restoration Druid — Regrowth healing reduced by 20%; fixed Abundance's bonus crit chance to Regrowth not working."),
    "nerf");
  assert.equal(
    classifyHighlight("Preservation Evoker — Fixed Consume Flame healing not being increased by Grace Period; Fluttering Seedlings healing is now also increased by Titan's Gift."),
    "buff");
});

/* Audit 2026-12-21, A1 (older F40). The four real lines published wrong 12.2 arrows. */
test("classifyHighlight: a price is not an effect, and less of it is a buff", () => {
  assert.equal(classifyHighlight("Feral Druid — Midnight Season 3 2-Set Bonus: gaining a charge of Void Slash now requires spending 200 Energy (was 225)."), "buff");
  assert.equal(classifyHighlight("Colossus Smash now consumes 20 Rage (was 30)."), "buff");
  assert.equal(classifyHighlight("Swift Death now triggers every 4 casts (was 5)."), "buff");
  assert.equal(classifyHighlight("Tempest now requires 45 Maelstrom Weapon stacks (was 40)."), "nerf");
  // the number after a consuming verb's object is still an effect
  assert.equal(classifyHighlight("Unholy Death Knight — Midnight Season 3 2-Set Bonus: Soul Reaper now consumes Lesser Ghoul stacks to cast Putrefy at 50% effectiveness (was 100%)."), "nerf");
});

test("classifyHighlight: a developers' note explains a change and is not one", () => {
  const bm = "Beast Mastery Hunter — Midnight Season 3 2-Set Bonus: Void Nova damage increased by 50% (developers’ note: last week Void Nova’s damage was reduced and a bug (now fixed) made it trigger too often).";
  assert.equal(classifyHighlight(bm), "buff");
  assert.equal(classifyHighlight("Slam damage reduced by 5% (dev note: its damage was increased last week)."), "nerf");
  assert.equal(classifyHighlight("Slam's icon changed (developers' note: its damage was increased last week)."), null);
});

test("classifyHighlight: damage taken, penalties and removals run the other way", () => {
  assert.equal(classifyHighlight("Damage taken from Meteor reduced by 10%."), "buff");
  assert.equal(classifyHighlight("Shield Block now reduces damage taken by 25% (was 20%)."), "buff");
  assert.equal(classifyHighlight("Shield Block now reduces damage taken by 15% (was 20%)."), "nerf");
  assert.equal(classifyHighlight("Recklessness now increases your damage taken by 10%."), "nerf");
  assert.equal(classifyHighlight("Hunter's Mark increases damage taken by the target by 5%."), "buff");
  assert.equal(classifyHighlight("Mystic Vulnerability increases damage taken by 5%."), null, "whose damage is not stated");
  assert.equal(classifyHighlight("Calming Presence -10% damage taken (was 6%)."), null, "no verb: the sign would be a guess");
  assert.equal(classifyHighlight("The damage penalty on Cleave is reduced to 10% (was 20%)."), "buff");
  assert.equal(classifyHighlight("Chain Lightning’s damage falloff reduced to 5% (was 15%)."), "buff");
  assert.equal(classifyHighlight("Void Slash no longer increases damage dealt by Rake."), "nerf");
  assert.equal(classifyHighlight("Disorienting Strikes no longer reduces the cooldown of Killing Spree."), "nerf");
  assert.equal(classifyHighlight("Slam damage reduced by 5% but it no longer costs Rage."), "nerf", "the verb came before 'no longer'");
});

test("classifyHighlight: words that state no change of strength do not vote", () => {
  // a debuff on enemies, beside four real buffs in Feral's 2026-12-03 line
  assert.equal(classifyHighlight("Infected Wounds now causes Rake to also reduce all healing received by targets by 30% for 12 seconds."), null);
  assert.equal(classifyHighlight("Rake damage increased by 5%; Infected Wounds now causes Rake to also reduce all healing received by targets by 30%."), "buff");
  assert.equal(classifyHighlight("Ironbark increases healing received by the target by 20% (was 15%)."), "buff", "a friendly target's healing still counts");
  // Blizzard's own note under this one calls it a consistency change
  assert.equal(classifyHighlight("Assassination Rogue — Caustic Spatter damage is now increased by damage taken increase modifiers on the initial target (such as Chaos Brand), but not by those on additional targets."), null);
  assert.equal(classifyHighlight("Improved Voidform now makes Voidform instant cast rather than increasing Void Volley charges."), null);
  assert.equal(classifyHighlight("Corrected an issue where Maelstrom Supremacy did not increase the healing of Healing Surge."), null);
  // a redesign has nothing to compare with, unless it gives the old number
  assert.equal(classifyHighlight("Celestial Infusion redesigned – reduces your damage taken by 30% for 16 seconds."), null);
  assert.equal(classifyHighlight("Barrage redesigned – its damage is increased by 20% (was 10%)."), "buff");
});

test("a redesign casts no vote but still dates the spec's latest tuning", () => {
  const builds = { builds: [
    { date: "2026-12-15", kind: "build", realm: "ptr", patch: "12.2", specsAffected: ["Arms Warrior"],
      highlights: ["Arms Warrior — Overpower has been redesigned: it now increases Slam damage by 30%."] },
    { date: "2026-12-04", kind: "build", realm: "ptr", patch: "12.2", specsAffected: ["Arms Warrior"],
      highlights: ["Arms Warrior — Slam damage reduced by 25%."] }
  ] };
  const arms = outlookForScoped(ARMS(), builds, [], OPEN_122);
  assert.deepEqual([arms.buffs, arms.nerfs, arms.direction, arms.latestTuning], [0, 1, "down", "2026-12-15"]);
});

test("fightLabels: a spec with no comparable sims gets tag null, not 'Flexible'", () => {
  const specs = [
    mk("Full1", { "1": 100000, "3": 150000, "8": 300000 }),
    mk("Full2", { "1": 120000, "3": 160000, "8": 520000 }),
    mk("OnlyFive", { "5": 230000 }), // no canonical counts at all
  ];
  fightLabels(specs);
  assert.equal(specs[2].fightProfile.tag, null);
  assert.deepEqual(specs[2].fightProfile.labels, { st: null, cleave: null, aoe: null });
});

test("outlookFor: the writeup verdict always drives the arrow (auto-confirm policy)", () => {
  const builds = { builds: [{
    date: "2026-06-30",
    specsAffected: ["Outlaw Rogue"],
    highlights: ["Outlaw Rogue — Dispatch damage reduced by 10%."]
  }] };
  // Policy 2026-07-06: writeups are attributed distillations and count as confirmed on
  // landing — the verdict outranks the tuning-line balance, even against a nerf line,
  // and even if a legacy draft flag is somehow present.
  const withVerdict = outlookFor({ class: "Rogue", spec: "Outlaw", ptr: { verdict: "Positive" } }, builds);
  assert.equal(withVerdict.direction, "up");
  assert.match(withVerdict.basis, /PTR read: Positive/);
  const legacyDraft = outlookFor({ class: "Rogue", spec: "Outlaw", ptr: { verdict: "Positive", draft: true } }, builds);
  assert.equal(legacyDraft.direction, "up");
  // No writeup at all → the tuning balance still decides.
  const none = outlookFor({ class: "Rogue", spec: "Outlaw", ptr: null }, builds);
  assert.equal(none.direction, "down");
});

test("snapshot enrichment (scores/projection) never disturbs movement semantics", () => {
  const spec = {
    class: "X", spec: "A", role: "DPS",
    consensus: { raid: { tier: "A", score: 71 }, mplus: { tier: "B", score: 55 } },
    metrics: [{ source: "s", bracket: "raid", name: "m", rank: 2, value: 1, of: 5 }],
    projection: { raid: { tier: "A", score: 74, confidence: "high", basis: "x" }, mplus: null }
  };
  const now = snapshotStateOf([spec]);
  assert.equal(now["X|A"].scores.raid, 71, "enriched snapshot carries exact scores");
  assert.equal(now["X|A"].projection.raid.score, 74);
  assert.equal(now["X|A"].projection.raid.basis, undefined, "bulky basis strings stay out of history");
  // identical classic state but WILDLY different enrichment → still not a movement baseline
  const then = structuredClone(now);
  then["X|A"].scores = { raid: 5, mplus: 5 };
  then["X|A"].projection = { raid: { tier: "C", score: 5, confidence: "low" }, mplus: null };
  assert.equal(pickBaseline([spec], [{ date: "2026-07-01", specs: then }]), null,
    "scores/projection differences alone must not create a baseline (movement is tier/rank-grained)");
});

test("historySeries: tier-only history maps to band midpoints; enriched history is exact", () => {
  const scales = { consensus: { bands: [
    { tier: "S", min: 88 }, { tier: "A", min: 70 }, { tier: "B", min: 50 }, { tier: "C", min: 0 }
  ] } };
  const spec = { class: "X", spec: "A" };
  const snaps = [ // deliberately newest-first, as loadData returns them
    cur({ date: "2026-07-09", specs: { "X|A": { consensus: { raid: "A", mplus: "B" }, scores: { raid: 73, mplus: 51 },
      projection: { raid: { tier: "A", score: 80, confidence: "high" }, mplus: null } } } }),
    { date: "2026-07-01", specs: { "X|A": { consensus: { raid: "S", mplus: null }, ranks: {} } } } // pre-enrichment
  ];
  const h = historySeries([spec], scales, snaps);
  assert.deepEqual(h.dates, ["2026-07-01", "2026-07-09"], "series runs oldest → newest");
  assert.deepEqual(h.enriched, [false, true], "the UI needs the reconstruction boundary to draw honestly");
  assert.deepEqual(h.specs["X|A"].raid, [94, 73]); // S midpoint (88..100 → 94), then exact
  assert.deepEqual(h.specs["X|A"].mplus, [null, 51]); // unrated stays null, never guessed
  assert.deepEqual(h.specs["X|A"].projRaid, [null, 80]); // projection history starts at enrichment
});

const PROJ_SCALES = { consensus: { bands: [
  { tier: "S", min: 88 }, { tier: "A", min: 70 }, { tier: "B", min: 50 }, { tier: "C", min: 0 }
] } };

test("projectionFor: full-signal math is exact and transparent", () => {
  const spec = {
    class: "X", spec: "Full", role: "DPS",
    consensus: { raid: { score: 80 } },
    metrics: [{ bracket: "raid", name: RAID_TESTING, rank: 1, of: 27 }],
    ptrDummy: { score: 90 },
    // buffs/nerfs are part of the real outlook shape and, since v5, decide the shift's
    // MAGNITUDE. A bare {direction} is a shape outlookFor never emits for a verdict-less
    // spec: it always sets both counts, and derives "up" from buffs > nerfs.
    outlook: { direction: "up", buffs: 3, nerfs: 0 }
  };
  // Both notes are from the SAME (unnamed) creator, so since v6 they are one voice and
  // cannot corroborate each other — the nudge stays dormant. Kept as a fixture precisely
  // to pin that: before v6 the newest of these two moved the score by +3.
  const notes = [
    { class: "X", spec: "Full", creator: "solo", sentiment: "negative", date: "2026-07-01" },
    { class: "X", spec: "Full", creator: "solo", sentiment: "positive", date: "2026-07-08" }
  ];
  // A neutral take: the expert lane is PRESENT (a signal since v8) but directionless,
  // so the full-signal math below stays exactly the pre-take arithmetic.
  const takes = [{ class: "X", spec: "Full", creator: "watcher", sentiment: "neutral",
    date: "2026-07-20", patchContext: MARKER }];
  const p = projectionFor(spec, "raid", PROJ_SCALES, notes, [], takes, null, MODEL_SCOPE, V13);
  // v13: emp = (100*2 + 90*1)/3 = 96.67; base = (.35*80 + .45*96.67)/.80 = 89.375;
  // tally balance 3 → +10 (v9 scale), no nudge → 99.375 → 99
  assert.equal(p.score, 99);
  // v14: base = (.10*80 + .45*96.67)/.55 = 93.64, +10 → clamped at 100. No anchor here, so
  // the Dummy Dome is not recentred (the identity anchor, as for the testing term).
  assert.equal(projectionFor(spec, "raid", PROJ_SCALES, notes, [], takes, null, MODEL_SCOPE, V16).score, 100);
  // Published: no raid testing, so base = (.10*80 + .45*90)/.55 = 88.18, +10 → 98.
  assert.equal(projectionFor(spec, "raid", PROJ_SCALES, notes, [], takes).score, 98);
  assert.equal(p.tier, "S");
  // Cycle open: testing + dummy + outlook + expert = 4 of 4 signals. Closed: the take
  // lane cannot be consulted, so the same fixture honestly reads 3 of 4.
  assert.equal(p.confidence, CYCLE_OPEN ? "high" : "medium");
  assert.match(p.basis, /live baseline 80/);
  assert.match(p.basis, /raid-testing 100/); // not "pct" — recentred onto the letter axis, v12
  assert.match(p.basis, /Dummy Dome 90/);
  assert.match(p.basis, /outlook \+10/);
  assert.doesNotMatch(p.basis, /meta read/, "one creator is not corroboration");
});

test("projectionFor: prior-only, PTR-only, and no-data cases stay honest", () => {
  const priorOnly = projectionFor({ class:"X", spec:"P", role:"DPS", consensus:{ raid:{ score: 62 } } }, "raid", PROJ_SCALES);
  assert.equal(priorOnly.score, 62); // weights renormalize to the one component
  assert.equal(priorOnly.confidence, "prior-only");
  const tested = { class:"X", spec:"Q", role:"DPS", metrics: [{ bracket:"raid", name: RAID_TESTING, rank: 27, of: 27 }] };
  const ptrOnly = projectionFor(tested, "raid", PROJ_SCALES, [], [], [], null, MODEL_SCOPE, V16);
  assert.equal(projectionFor(tested, "raid", PROJ_SCALES), null, "raid testing alone gives the published model nothing to read");
  assert.equal(ptrOnly.score, 0); // bottom of the testing field, nothing else
  assert.equal(ptrOnly.confidence, "low");
  assert.equal(projectionFor({ class:"X", spec:"R", role:"DPS" }, "raid", PROJ_SCALES), null, "nothing to project from → null, not a guess");
});

test("projectionFor: meta nudge is bracket-scoped and skips superseded notes", () => {
  // Base 55 sits MID-band (B spans 50-69 in PROJ_SCALES) so the v6 within-tier bound is
  // not the thing being measured here — at 50 a downward nudge would hit the band floor
  // and this test would silently stop exercising bracket scoping at all.
  const spec = { class:"X", spec:"S", role:"DPS", consensus:{ raid:{score:55}, mplus:{score:55} } };
  // Each bracket gets its own CORROBORATED pair (v6), so bracket scoping is still what
  // is under test rather than the quorum rule.
  const notes = [
    { class:"X", spec:"S", creator:"a", sentiment:"positive", date:"2026-07-08", patchContext:"Season 2 PTR — raid testing outlook" },
    { class:"X", spec:"S", creator:"b", sentiment:"positive", date:"2026-07-07", patchContext:"Season 2 PTR — raid testing outlook" },
    { class:"X", spec:"S", creator:"a", sentiment:"negative", date:"2026-07-06", patchContext:"Season 2 PTR — M+ outlook" },
    { class:"X", spec:"S", creator:"b", sentiment:"negative", date:"2026-07-05", patchContext:"Season 2 PTR — M+ outlook" }
  ];
  // a raid read must never color the M+ projection, and vice versa
  assert.equal(projectionFor(spec, "raid", PROJ_SCALES, notes).score, 58);
  const mplus = projectionFor(spec, "mplus", PROJ_SCALES, notes);
  assert.equal(mplus.score, 52);
  assert.match(mplus.basis, /meta read −3/);
  // a retracted (superseded) note must not count toward the quorum — matches the drawer
  const sup = projectionFor(spec, "raid", PROJ_SCALES, [
    { class:"X", spec:"S", creator:"a", sentiment:"positive", date:"2026-07-09", superseded:true, patchContext:"raid outlook" },
    { class:"X", spec:"S", creator:"b", sentiment:"negative", date:"2026-07-05", patchContext:"raid outlook" },
    { class:"X", spec:"S", creator:"c", sentiment:"negative", date:"2026-07-04", patchContext:"raid outlook" }
  ]);
  assert.equal(sup.score, 52);
  // an UNDATED note is dropped outright, so it can neither win a sort nor pad a quorum
  const undated = projectionFor(spec, "raid", PROJ_SCALES, [
    { class:"X", spec:"S", creator:"a", sentiment:"positive", patchContext:"raid outlook" },
    { class:"X", spec:"S", creator:"b", sentiment:"negative", date:"2026-07-05", patchContext:"raid outlook" },
    { class:"X", spec:"S", creator:"c", sentiment:"negative", date:"2026-07-04", patchContext:"raid outlook" }
  ]);
  assert.equal(undated.score, 52, "undated note must not beat dated ones");
});

test("projectionFor: M+ uses the role's own zone-56 series; shifts clamp to 0–100", () => {
  const healer = {
    class:"X", spec:"H", role:"Healer",
    consensus: { mplus: { score: 4 } },
    metrics: [
      { bracket:"mplus", name: NAMES.mplusTesting.Healer, rank: 7, of: 7 },
      { bracket:"mplus", name: NAMES.mplusTesting.DPS, rank: 1, of: 27 } // wrong series — must be ignored for healers
    ],
    outlook: { direction: "down" }
  };
  // v13 reads every role's M+ series, so the role routing is tested on it; v14 reads DPS only.
  const p = projectionFor(healer, "mplus", PROJ_SCALES, [{ class:"X", spec:"H", sentiment:"negative", date:"2026-07-08" }], [], [], null, MODEL_SCOPE, V13);
  // emp = HPS pct 0 (last of 7); base = .55*4 + .45*0 = 2.2; −7 −3 → clamped at 0
  assert.equal(p.score, 0);
  assert.equal(p.tier, "C");
  const tank = {
    class:"X", spec:"T", role:"Tank",
    metrics: [{ bracket:"mplus", name: NAMES.mplusTesting.Tank, rank: 1, of: 6 }]
  };
  if (CYCLE_OPEN) {
    assert.equal(projectionFor(tank, "mplus", PROJ_SCALES, [], [], [], null, MODEL_SCOPE, V13).score, 100); // top of the tank field
  } else {
    // Between cycles PTR_METRIC_NAMES is null, so no zone-56 series can be looked up: a
    // spec whose ONLY input is a PTR M+ cut has nothing to project from — null, not a guess.
    assert.equal(projectionFor(tank, "mplus", PROJ_SCALES, [], [], [], null, MODEL_SCOPE, V13), null);
  }
  // v14 never reads the tank's M+ cut, open cycle or not: with nothing else it projects nothing.
  assert.equal(projectionFor(tank, "mplus", PROJ_SCALES), null);
});

const dd = (spec, targets, role = "DPS") => ({ class: "X", spec, role, ptrDummy: { source: "warcraftlogs", targets } });

test("dummyDomeScores: composite = mean within-role percentile; rank ties break deterministically", () => {
  const specs = [
    dd("Top",    { "1": 300, "5": 300 }),
    dd("Mid",    { "1": 200, "5": 200 }),
    dd("Bottom", { "1": 100, "5": 100 }),
  ];
  dummyDomeScores(specs);
  const by = n => specs.find(s => s.spec === n).ptrDummy;
  assert.equal(by("Top").score, 100);    // 100th pct at both counts
  assert.equal(by("Bottom").score, 0);   // 0th pct at both counts
  assert.equal(by("Mid").score, 50);
  assert.deepEqual([by("Top").rank, by("Top").of], [1, 3]);
  assert.deepEqual(by("Top").perCount, { "1": 100, "5": 100 });
});

test("dummyDomeScores: coverage floor — partial-coverage specs keep percentiles but get no rank", () => {
  const specs = [
    dd("Full1",   { "1": 300, "2": 300, "3": 300, "5": 300 }),
    dd("Full2",   { "1": 200, "2": 200, "3": 200, "5": 200 }),
    dd("Full3",   { "1": 150, "2": 150, "3": 150, "5": 150 }),
    dd("OneOnly", { "5": 999 }),                       // field max at 5T — omission must not rank it
    dd("TwoOnly", { "1": 250, "5": 250 }),             // 2 of 4 < floor(3)
  ];
  dummyDomeScores(specs);
  const by = n => specs.find(s => s.spec === n).ptrDummy;
  assert.equal(by("OneOnly").rank, undefined, "single-count spec must not receive a composite rank");
  assert.equal(by("OneOnly").score, undefined);
  assert.deepEqual(by("OneOnly").perCount, { "5": 100 }, "per-count percentile is still computed");
  assert.deepEqual(by("OneOnly").coverage, { have: 1, of: 4 });
  assert.equal(by("TwoOnly").rank, undefined, "2-of-4 coverage is below the floor");
  assert.equal(by("Full1").of, 3, "ranked field = only the specs meeting the floor");
});

test("dummyDomeScores: non-DPS specs are excluded from the field entirely", () => {
  const specs = [
    dd("D1", { "1": 300, "5": 300 }),
    dd("D2", { "1": 200, "5": 200 }),
    dd("Healy", { "1": 999, "5": 999 }, "Healer"),
  ];
  dummyDomeScores(specs);
  assert.equal(specs[2].ptrDummy.score, undefined, "healer must not be scored");
  assert.equal(specs[0].ptrDummy.of, 2, "field size excludes the healer");
  assert.equal(specs[0].ptrDummy.score, 100, "healer's big numbers must not deflate DPS percentiles");
});

const mk = (spec, targets) => ({
  class: "X", spec, role: "DPS",
  fightProfile: { source: "bloodmallet", asOf: "2026-07-01", targets }
});

test("fightLabels ranks ST/cleave/AoE within the DPS population and tags leanings", () => {
  const specs = [
    mk("StKing",   { "1": 130000, "3": 150000, "8": 180000 }), // best ST, worst AoE
    mk("AoeKing",  { "1": 100000, "3": 190000, "8": 520000 }), // worst ST, best AoE
    mk("Middle",   { "1": 115000, "3": 160000, "8": 300000 }),
    mk("Middle2",  { "1": 118000, "3": 165000, "8": 320000 }),
  ];
  fightLabels(specs);
  const by = n => specs.find(s => s.spec === n).fightProfile;
  assert.equal(by("StKing").labels.st, "strong");
  assert.equal(by("StKing").labels.aoe, "weak");
  assert.equal(by("StKing").tag, "ST-lean");
  assert.equal(by("AoeKing").labels.aoe, "strong");
  assert.equal(by("AoeKing").labels.st, "weak");
  assert.equal(by("AoeKing").tag, "AoE-lean");
  assert.ok(["Flexible", "All-round"].includes(by("Middle").tag));
});

test("fightLabels skips non-DPS and profile-less specs untouched", () => {
  const specs = [
    { class: "X", spec: "Healy", role: "Healer", fightProfile: { source: "bloodmallet", targets: { "1": 1 } } },
    { class: "X", spec: "NoData", role: "DPS" },
    mk("A", { "1": 100, "3": 150, "8": 200 }),
    mk("B", { "1": 110, "3": 160, "8": 210 }),
  ];
  fightLabels(specs);
  assert.equal(specs[0].fightProfile.labels, undefined, "healer must not be labeled");
  assert.equal(specs[1].fightProfile, undefined);
  assert.ok(specs[2].fightProfile.labels);
});

test("fightLabels uses canonical counts (1/3/8) — no cross-count mixing", () => {
  // A spec missing the canonical AoE count (8) gets a null AoE label rather than being
  // ranked on a lower-count sim against the field's 8-target values.
  const specs = [
    mk("Full1", { "1": 100000, "3": 150000, "8": 300000 }),
    mk("Full2", { "1": 120000, "3": 160000, "8": 520000 }),
    mk("No8",   { "1": 110000, "3": 155000, "5": 230000 }), // has 5T, not 8T
  ];
  fightLabels(specs);
  assert.equal(specs[2].fightProfile.metricsUsed.aoe, undefined, "no canonical 8T → no AoE metric");
  assert.equal(specs[2].fightProfile.labels.aoe, null, "no AoE label rather than a distorted one");
  assert.equal(specs[2].fightProfile.labels.st, "mid", "ST still labeled from its 1T value");
  // The two full specs are ranked only against each other's real 8T values.
  assert.equal(specs[1].fightProfile.labels.aoe, "strong");
  assert.equal(specs[0].fightProfile.labels.aoe, "weak");
});

test("projectionMovementFor narrates the forecast's own moves and never touches consensus movement", () => {
  const scales = { consensus: { bands: [
    { tier: "S", min: 85 }, { tier: "A", min: 60 }, { tier: "B", min: 40 }, { tier: "C", min: 0 }] } };
  const specs = [
    // projection moved B -> A, consensus stood still
    { class: "Monk", spec: "Brewmaster", consensus: { raid: { tier: "B" } },
      projection: { raid: { tier: "A", score: 64 }, mplus: { tier: "A", score: 66 } } },
    // consensus moved B -> A, projection stood still
    { class: "Mage", spec: "Frost", consensus: { raid: { tier: "A" } },
      projection: { raid: { tier: "B", score: 50 }, mplus: null } },
  ];
  const snapshot = cur({ date: "2026-07-23", specs: {
    "Monk|Brewmaster": { consensus: { raid: "B" }, projection: { raid: { tier: "B", score: 57 }, mplus: { tier: "A", score: 66 } } },
    "Mage|Frost": { consensus: { raid: "B" }, projection: { raid: { tier: "B", score: 50 }, mplus: null } },
  } });

  movementFor(specs, scales, snapshot);
  projectionMovementFor(specs, scales, snapshot);

  // the forecast's own move is now narrated, with its score delta for jitter disclosure
  assert.equal(specs[0].projMovement.raid.was, "B");
  assert.equal(specs[0].projMovement.raid.delta, 1);
  assert.equal(specs[0].projMovement.raid.scoreDelta, 7);
  assert.equal(specs[0].projMovement.mplus, undefined); // unchanged bracket stays silent
  // …and it did NOT invent a consensus move
  assert.equal(specs[0].movement, undefined);

  // the reverse spec: consensus moved, projection did not
  assert.equal(specs[1].movement.raid.was, "B");
  assert.equal(specs[1].projMovement, undefined);
});

test("projectionMovementFor is a no-op before projections() has run (ordering contract)", () => {
  // The first cut of this lived inside movementFor, which runs BEFORE projections() —
  // so spec.projection did not exist yet and it silently produced nothing (audit C3).
  const scales = { consensus: { bands: [{ tier: "A", min: 60 }, { tier: "B", min: 0 }] } };
  const specs = [{ class: "Monk", spec: "Brewmaster", consensus: { raid: { tier: "B" } } }]; // no .projection yet
  const snapshot = cur({ date: "2026-07-23", specs: {
    "Monk|Brewmaster": { consensus: { raid: "B" }, projection: { raid: { tier: "B", score: 57 }, mplus: null } } } });
  projectionMovementFor(specs, scales, snapshot);
  assert.equal(specs[0].projMovement, undefined);
  // Guard the guard: the same call WITH a projection present must narrate, or this test
  // would pass for any reason at all (it once did — the version gate, not the ordering,
  // was what made it green after the markers landed).
  const ready = [{ ...specs[0], projection: { raid: { tier: "A", score: 65 }, mplus: null } }];
  projectionMovementFor(ready, scales, snapshot);
  assert.equal(ready[0].projMovement.raid.was, "B", "the fixture must be capable of producing a move");
});

/* The version markers are load-bearing, not documentation. When PROJECTION_VERSION or
   RANK_VERSION is bumped, the recompute must NOT be published as movement — and the
   sections the bump does not invalidate must keep working. Both halves matter: the naive
   "skip mismatched snapshots" fix passes the first half and silently breaks the second,
   which is how the branch shipped 11 phantom forecast arrows while hiding 9 real
   consensus moves. */
test("a rank-version boundary suppresses rank arrows but still narrates consensus movement", () => {
  const scales = { consensus: { bands: [{ tier: "S", min: 88 }, { tier: "A", min: 58 }, { tier: "B", min: 0 }] } };
  const specs = () => [{
    class: "C", spec: "S", role: "DPS",
    consensus: { raid: { tier: "A" }, mplus: { tier: "B" } },
    metrics: [{ source: "wcl", bracket: "raid", name: "M", value: 1, rank: 2 }],
    ptrDummy: { rank: 3, of: 20, score: 70, targets: { "1": 1 } }
  }];
  const body = { "C|S": { consensus: { raid: "B", mplus: "B" }, ranks: { "wcl|raid|M": 5 }, dummy: { rank: 9, score: 40 } } };

  const sameVersion = movementFor(specs(), scales, cur({ date: "2026-07-23", specs: body }))[0];
  assert.deepEqual(sameVersion.movement, { raid: { delta: 1, was: "B", since: "2026-07-23" } });
  assert.equal(sameVersion.metrics[0].rankDelta, 3, "same version → rank arrows are real");
  assert.equal(sameVersion.ptrDummy.rankDelta, 6);

  // Rank v1, consensus current. The tier move is still true across the boundary; the rank move is not.
  const crossVersion = movementFor(specs(), scales,
    { date: "2026-07-23", specs: body, consensusVersion: CONSENSUS_VERSION })[0];
  assert.deepEqual(crossVersion.movement, { raid: { delta: 1, was: "B", since: "2026-07-23" } },
    "consensus tiers are version-independent — suppressing them would hide real movement");
  assert.equal(crossVersion.metrics[0].rankDelta, undefined, "a redefined rank is not a rank change");
  assert.equal(crossVersion.ptrDummy.rankDelta, undefined);
});

test("dataHealth surfaces a frozen TIER-LIST source (the WoWMeta blind spot)", async () => {
  const { dataHealth, tierListHealth } = await import("../src/render.mjs");
  // A live metric feed sets the frontier; the tier list behind it is the thing under test.
  const specs = [{ class: "C", spec: "S", role: "DPS",
    metrics: [{ source: "archon", bracket: "raid", name: "M", value: 1, asOf: "2026-07-31" }] }];

  // Healthy weekly cadence: 10 days behind the frontier must NOT flag (that false positive
  // is what makes a banner get ignored — tier lists move weekly-ish by design).
  const weekly = [{ id: "icyveins", name: "Icy Veins", kind: "tier-list", pages: [{ snapshot: "2026-07-21" }] }];
  assert.equal(dataHealth(specs, weekly).series.filter(s => s.kind === "tier-list").length, 0);

  // The real failure: a source frozen far behind the frontier is now visible.
  const frozen = [{ id: "wowmeta", name: "WoWMeta", kind: "tier-list", pages: [{ snapshot: "2026-03-23" }] }];
  const flagged = dataHealth(specs, frozen).series.filter(s => s.kind === "tier-list");
  assert.equal(flagged.length, 1, "a 130-day-old tier list must reach the banner");
  assert.equal(flagged[0].asOf, "2026-03-23");

  // A source is only as fresh as its LAGGIEST page (wowhead once left M+ Tank at 07-09).
  const laggy = [{ id: "wowhead", name: "Wowhead", kind: "tier-list",
    pages: [{ snapshot: "2026-07-31" }, { snapshot: "2026-07-31" }, { snapshot: "2026-06-01" }] }];
  assert.equal(tierListHealth(laggy)[0].asOf, "2026-06-01", "newest page must not mask a stalled one");
  // …but only a LETTER page can lag the list. An ancillary page feeds no letters
  // (2026-11-02: Archon's dormant per-boss pages dated its whole list 2026-08-18).
  const side = tierListHealth([{ id: "archon", name: "Archon", kind: "tier-list",
    pages: [{ snapshot: "2026-11-02" }, { snapshot: "2026-08-18", ancillary: true }] }])[0];
  assert.equal(side.asOf, "2026-11-02", "an ancillary page must not date the tier list");
  assert.equal(side.pages, 1);

  // Attestation: "published" is claimed only when EVERY page carries one. A mixed source
  // falls back to the weaker wording AND the older date rather than printing a
  // publication date it cannot vouch for.
  const mixed = tierListHealth([{ id: "m", name: "M", kind: "tier-list",
    pages: [{ published: "2026-07-20", snapshot: "2026-07-31" }, { snapshot: "2026-07-10" }] }])[0];
  assert.equal(mixed.attested, "self");
  assert.equal(mixed.asOf, "2026-07-10");
  const pub = tierListHealth([{ id: "p", name: "P", kind: "tier-list",
    pages: [{ published: "2026-07-20" }, { published: "2026-07-25" }] }])[0];
  assert.equal(pub.attested, "published");
  assert.equal(pub.asOf, "2026-07-20");

  // A source retyped away from tier-list drops off this path and uses the metric one.
  assert.deepEqual(tierListHealth([{ id: "wowmeta", kind: "metrics", pages: [{ snapshot: "2026-03-23" }] }]), []);
  // Still clock-free and still safe with no sources passed at all.
  assert.equal(dataHealth(specs).series.length, 0);
});

test("a consensus-composition boundary suppresses tier arrows but keeps ranks, dummy and the timeline", () => {
  // Why this exists: when a tier-list source leaves the consensus (WoWMeta retyped to
  // kind:"metrics" on 2026-07-31), every spec's mean recomposes at once. Narrating that as
  // spec movement would publish arrows for specs whose standing did not change at all.
  const scales = { consensus: { bands: [{ tier: "S", min: 85 }, { tier: "A", min: 60 }, { tier: "B", min: 0 }] } };
  const specs = () => [{
    class: "C", spec: "S", role: "DPS",
    consensus: { raid: { tier: "A" }, mplus: { tier: "B" } },
    metrics: [{ source: "wcl", bracket: "raid", name: "M", value: 1, rank: 2 }],
    ptrDummy: { rank: 3, of: 20, score: 70, targets: { "1": 1 } }
  }];
  const body = { "C|S": { consensus: { raid: "B", mplus: "B" }, ranks: { "wcl|raid|M": 5 }, dummy: { rank: 9, score: 40 } } };

  // Rank/projection current, consensus composition OLD → tier arrows drop, the rest survive.
  const crossConsensus = movementFor(specs(), scales,
    { date: "2026-07-23", specs: body, rankVersion: RANK_VERSION, projectionVersion: PROJECTION_VERSION })[0];
  assert.equal(crossConsensus.movement, undefined, "a recomposed consensus is not spec movement");
  assert.equal(crossConsensus.metrics[0].rankDelta, 3, "ranks are unaffected by a consensus recompose");
  assert.equal(crossConsensus.ptrDummy.rankDelta, 6, "dummy ranks are unaffected too");

  // Same composition → the tier arrow is real and must still narrate.
  assert.deepEqual(movementFor(specs(), scales, cur({ date: "2026-07-23", specs: body }))[0].movement,
    { raid: { delta: 1, was: "B", since: "2026-07-23" } });

  // Baseline selection must not treat a recomposed consensus as evidence of change...
  const consOnly = { date: "2026-07-22", specs: { "C|S": { consensus: { raid: "B", mplus: "B" }, ranks: { "wcl|raid|M": 2 } } },
    rankVersion: RANK_VERSION };
  assert.equal(pickBaseline(specs(), [consOnly]), null, "tier-only diff across the boundary is not a baseline");
  // ...but a genuine rank difference across the same boundary still is.
  const rankMoved = { date: "2026-07-22", specs: { "C|S": { consensus: { raid: "B", mplus: "B" }, ranks: { "wcl|raid|M": 5 } } },
    rankVersion: RANK_VERSION };
  assert.equal(pickBaseline(specs(), [rankMoved]), rankMoved);

  // The Timeline is source-derived, not formula-derived, so consensus points keep plotting.
  const series = historySeries(specs(), scales, [{ date: "2026-07-23", specs: body }]);
  assert.equal(series.specs["C|S"].raid.filter(v => v != null).length, 1,
    "consensus sparkline survives a composition boundary");
});

test("a rank-version boundary does not stop pickBaseline one snapshot short", () => {
  // The failure this pins: v1 ranks all read as "different", so the newest v1 snapshot looks
  // like a valid baseline and the walk stops there — reporting zero consensus movement for a
  // night that actually moved, while narrating the rank redefinition as change.
  const spec = {
    class: "C", spec: "S", role: "DPS",
    consensus: { raid: { tier: "A" }, mplus: { tier: "B" } },
    metrics: [{ source: "x", bracket: "raid", name: "M", value: 1, rank: 2 }]
  };
  const v1 = snap => ({ ...snap, consensusVersion: CONSENSUS_VERSION }); // rank-v1, consensus current
  const v1SameTiers = v1({ date: "2026-07-24", specs: { "C|S": { consensus: { raid: "A", mplus: "B" }, ranks: { "x|raid|M": 17 } } } });
  const v1RealMove  = v1({ date: "2026-07-23", specs: { "C|S": { consensus: { raid: "B", mplus: "B" }, ranks: { "x|raid|M": 17 } } } });
  assert.equal(pickBaseline([spec], [v1SameTiers, v1RealMove]), v1RealMove,
    "same tiers + differently-defined ranks is not a difference");
});

test("a projection-version boundary drops forecast arrows and un-splices the timeline", () => {
  const scales = { consensus: { bands: [{ tier: "S", min: 85 }, { tier: "A", min: 60 }, { tier: "B", min: 0 }] } };
  const spec = { class: "Monk", spec: "Brewmaster", consensus: { raid: { tier: "B" } },
    projection: { raid: { tier: "A", score: 64 }, mplus: null } };
  const body = { "Monk|Brewmaster": { consensus: { raid: "B" },
    scores: { raid: 55, mplus: null }, projection: { raid: { tier: "B", score: 52 }, mplus: null } } };

  const same = projectionMovementFor([{ ...spec }], scales, cur({ date: "2026-07-24", specs: body }))[0];
  assert.equal(same.projMovement.raid.was, "B");

  const across = projectionMovementFor([{ ...spec }], scales, { date: "2026-07-24", specs: body })[0];
  assert.equal(across.projMovement, undefined, "our own formula change is not a spec's movement");

  const oldBasis = { ...cur({ date: "2026-07-24", specs: body }), consensusVersion: CONSENSUS_VERSION - 1 };
  assert.equal(projectionMovementFor([{ ...spec }], scales, oldBasis)[0].projMovement, undefined,
    "switching the live raid difficulty also resets the forecast baseline");

  // …and the drawer sparkline must not splice the two formulas into one line.
  const h = historySeries([spec], scales, [{ date: "2026-07-24", specs: body }]);
  assert.deepEqual(h.specs["Monk|Brewmaster"].projRaid, [null], "a v1 projection point is a gap, not a step");
  assert.deepEqual(h.specs["Monk|Brewmaster"].raid, [55], "consensus scores come from the sources — never version-gated");
});

test("snapshot.mjs stamps the versions the readers gate on (writer/reader cannot drift)", async () => {
  // The round-trip test above calls snapshotStateOf directly, which does NOT stamp versions —
  // so it cannot see a drift in the one place that does. Assert against the real writer.
  const src = await readFile(new URL("../src/snapshot.mjs", import.meta.url), "utf8");
  for (const field of ["projectionVersion: PROJECTION_VERSION", "rankVersion: RANK_VERSION"]) {
    assert.ok(src.includes(field), `snapshot.mjs must stamp ${field} — unstamped snapshots read as v1 forever`);
  }
});

test("metricRanks: tied values share a rank (audit 2026-07-24, C6)", () => {
  const m = (name, value) => ({ source: "wcl", bracket: "raid", name, value });
  const specs = [
    { class: "C", spec: "A", role: "DPS", metrics: [m("Median rDPS", 100)] },
    { class: "C", spec: "B", role: "DPS", metrics: [m("Median rDPS", 100)] },
    { class: "C", spec: "C", role: "DPS", metrics: [m("Median rDPS", 100)] },
    { class: "C", spec: "D", role: "DPS", metrics: [m("Median rDPS", 90)] },
  ];
  metricRanks(specs);
  // three identical numbers cannot be #1/#2/#3 — that publishes an ordering the data
  // does not contain, and hands rankPct three different percentiles for one value
  assert.deepEqual(specs.slice(0, 3).map(s => s.metrics[0].rank), [1, 1, 1]);
  assert.equal(specs[3].metrics[0].rank, 4); // competition ranking: next rank skips
  assert.deepEqual(specs.map(s => s.metrics[0].of), [4, 4, 4, 4]);
});

test("projectionFor: a 'Mythic raid' meta note cannot nudge the M+ projection (audit C5)", () => {
  const scales = { consensus: { bands: [{ tier: "S", min: 85 }, { tier: "A", min: 60 }, { tier: "B", min: 0 }] } };
  const spec = { class: "Priest", spec: "Holy", role: "Healer",
    consensus: { raid: { score: 50 }, mplus: { score: 50 } }, metrics: [] };
  // A corroborated pair (v6) so the C5 leak, not the quorum rule, is what is under test.
  const pair = [
    { class: "Priest", spec: "Holy", creator: "izen", sentiment: "positive",
      date: "2026-07-20", patchContext: "Season 2 PTR — Mythic raid outlook" },
    { class: "Priest", spec: "Holy", creator: "other", sentiment: "positive",
      date: "2026-07-19", patchContext: "Season 2 PTR — Mythic raid outlook" }
  ];
  // "Mythic raid" used to match the M+ regex via its bare /mythic/ alternative
  const mplus = projectionFor(spec, "mplus", scales, pair);
  assert.ok(!/meta read/.test(mplus.basis), `M+ must not take a raid note: ${mplus.basis}`);
  const raid = projectionFor(spec, "raid", scales, pair);
  assert.match(raid.basis, /meta read \+3/);

  // an explicit bracket wins over the text heuristic
  const explicit = pair.map(n => ({ ...n, bracket: "mplus" }));
  assert.match(projectionFor(spec, "mplus", scales, explicit).basis, /meta read \+3/);
  assert.ok(!/meta read/.test(projectionFor(spec, "raid", scales, explicit).basis));
});

test("metricRanks: a tiny-n row keeps its value but earns no rank (audit 2026-07-24, D7)", () => {
  const m = (n, value) => ({ source: "wcl", bracket: "raid", name: "12.1 PTR raid testing score", value, n });
  const specs = [
    { class: "C", spec: "Big1", role: "DPS", metrics: [m(400, 100)] },
    { class: "C", spec: "Big2", role: "DPS", metrics: [m(120, 90)] },
    { class: "C", spec: "Thin", role: "DPS", metrics: [m(1, 999)] },   // one parse, highest value
    { class: "C", spec: "NoN", role: "DPS", metrics: [{ source: "sim", bracket: "raid", name: "Sim DPS", value: 5 }] },
  ];
  metricRanks(specs);
  // a single-parse median must not be published as #1 of the field…
  assert.equal(specs[2].metrics[0].rank, undefined);
  assert.equal(specs[2].metrics[0].of, undefined);
  assert.equal(specs[2].metrics[0].value, 999, "the measurement itself is still shown");
  // …and must not inflate `of` for the rows that do rank
  assert.deepEqual([specs[0].metrics[0].rank, specs[0].metrics[0].of], [1, 2]);
  assert.deepEqual([specs[1].metrics[0].rank, specs[1].metrics[0].of], [2, 2]);
  // a source that reports no sample size at all (sims, scores) is unaffected
  assert.equal(specs[3].metrics[0].rank, 1);

  // upsert safety: a row that used to rank and now falls below the floor loses its rank
  specs[0].metrics[0].n = 2;
  metricRanks(specs);
  assert.equal(specs[0].metrics[0].rank, undefined, "a stale rank must be cleared, not kept");
});

test("dataHealth stays clock-free and ships what the client needs to age it (audit C7)", () => {
  const mk = asOf => ({ metrics: [{ name: "A", asOf, source: "warcraftlogs" }, { name: "B", asOf, source: "robydoby" }] });
  const frozen = [mk("2026-06-01"), mk("2026-06-01")];
  const h = dataHealth(frozen);

  // Self-relative: everything stalled together, so every gap is 0 and `series` is empty.
  // That is the documented blind spot, and it is NOT closed here — closing it at build
  // time would bake the build date into dist and churn the artifact nightly.
  assert.equal(h.series.length, 0);

  // What IS shipped is the raw material for the browser to redo the comparison against
  // the reader's own clock: every series with its date and source, plus the threshold.
  assert.equal(h.all.length, 2);
  assert.equal(h.staleDays, 7);
  assert.deepEqual(h.all.map(s => s.source).sort(), ["robydoby", "warcraftlogs"]);
  const ref = "2026-07-25";
  const clientStale = h.all.filter(s => (Date.parse(ref) - Date.parse(s.asOf)) / 86400000 > h.staleDays);
  assert.equal(clientStale.length, 2, "the client can see what the build deliberately cannot");

  // A mixed state still resolves self-relatively at build time, sources intact. NOTE the
  // labels must differ: entries are keyed by (bracket, name) across all specs, keeping the
  // newest date per key — same-named metrics on two specs in one bracket collapse to one
  // entry, while the same name across BOTH brackets stays two (the Popularity mask fix).
  const mixed = dataHealth([
    { metrics: [{ name: "Fresh", asOf: "2026-07-25", source: "archon" }] },
    { metrics: [{ name: "Frozen", asOf: "2026-06-01", source: "warcraftlogs" }] },
  ]);
  assert.equal(mixed.latest, "2026-07-25");
  assert.equal(mixed.all.length, 2);
  assert.deepEqual(mixed.series.map(s => s.label), ["Frozen"]);
  assert.equal(mixed.oldest, "2026-06-01");
  assert.equal(mixed.series[0].source, "warcraftlogs");
});

test("dataHealth: a name shared across brackets cannot mask the other bracket's stall", () => {
  // The real case (2026-08-25): "Popularity" exists in raid AND M+. Name-only keying let
  // the fresh M+ rows set the family's newest date, hiding 27 raid rows 9 days stale.
  const h = dataHealth([
    { metrics: [{ name: "Popularity", bracket: "mplus", asOf: "2026-08-25", source: "archon" }] },
    { metrics: [{ name: "Popularity", bracket: "raid", asOf: "2026-08-16", source: "archon" }] },
  ]);
  assert.equal(h.all.length, 2, "two brackets must stay two series");
  assert.deepEqual(h.series.map(s => s.label), ["Popularity (raid)"],
    "the stale raid series must surface, bracket-qualified so the banner can tell them apart");
  // Bracket-unique names keep their bare label — banner text only changes where it was ambiguous.
  assert.ok(h.all.some(s => s.label === "Popularity (M+)"));
  const solo = dataHealth([{ metrics: [{ name: "M+ score (95th pct)", bracket: "mplus", asOf: "2026-08-25", source: "archon" }] }]);
  assert.deepEqual(solo.all.map(s => s.label), ["M+ score (95th pct)"]);
});

test("dataHealth splits Warcraft Logs' two pipelines, so fresh rows never join an outage clause", () => {
  // The banner groups by source. Warcraft Logs runs two independently-healthy feeds, and
  // once the reader's clock ages the FRESH one past the threshold too, source-only grouping
  // folds it into the outage clause and stamps it with the outage's date. Real shape:
  // rDPS/HPS frozen 2026-07-09, raw-DPS landing nightly, read on/after 2026-08-01.
  const h = dataHealth([{ metrics: [
    { name: "Median rDPS (Mythic, all bosses)", asOf: "2026-07-09", source: "warcraftlogs" },
    { name: "Median HPS (M+, all dungeons)", asOf: "2026-07-09", source: "warcraftlogs" },
    // The trap: a healer's DAMAGE row off the same rdps endpoint. /rDPS|HPS/ misses it.
    { name: "Median DPS (Mythic, healer)", asOf: "2026-07-09", source: "warcraftlogs" },
    { name: "12.1 PTR raid testing score (normalized)", asOf: "2026-07-09", source: "warcraftlogs" },
    { name: "Median raw DPS (12.1 PTR Dummy Dome, 1T)", asOf: "2026-07-24", source: "warcraftlogs" },
    { name: "Median raw DPS (12.1 PTR M+ keys, pooled)", asOf: "2026-07-24", source: "warcraftlogs" },
    { name: "Top-50 avg M+ rating (ceiling)", asOf: "2026-07-24", source: "murlok" },
  ] }]);

  const fam = Object.fromEntries(h.all.map(s => [s.label, s.family]));
  assert.equal(fam["Median DPS (Mythic, healer)"], "redistributed",
    "a healer damage row is the erroring family despite its name");
  assert.equal(fam["12.1 PTR raid testing score (normalized)"], "redistributed");
  assert.equal(fam["Median raw DPS (12.1 PTR Dummy Dome, 1T)"], "raw");
  assert.equal(fam["Top-50 avg M+ rating (ceiling)"], undefined,
    "single-pipeline sources carry no family, so they get no causal wording");

  // Replay the client's grouping at a date that ages BOTH families past the threshold.
  const ref = "2026-08-05";
  const stale = h.all.filter(s => (Date.parse(ref) - Date.parse(s.asOf)) / 86400000 > h.staleDays);
  assert.equal(stale.length, 7, "by August every row here is stale — that is the trigger");
  const groups = new Map();
  for (const s of stale) {
    const key = s.family ? `${s.source}|${s.family}` : s.source;
    const g = groups.get(key) || { n: 0, oldest: null };
    g.n++; if (!g.oldest || s.asOf < g.oldest) g.oldest = s.asOf;
    groups.set(key, g);
  }
  assert.deepEqual(groups.get("warcraftlogs|redistributed"), { n: 4, oldest: "2026-07-09" });
  assert.deepEqual(groups.get("warcraftlogs|raw"), { n: 2, oldest: "2026-07-24" },
    "the raw family keeps its own, later date instead of inheriting 2026-07-09");
});

test("dataHealth is a pure function of the data — identical input, identical output", () => {
  // build.mjs used to pass `new Date()` in, which made dist/index.html differ every night
  // even when nothing changed, and publish commits dist.
  const mk = asOf => ({ metrics: [{ name: "A", asOf, source: "warcraftlogs" }] });
  const a = dataHealth([mk("2026-06-01"), mk("2026-07-20")]);
  const b = dataHealth([mk("2026-06-01"), mk("2026-07-20")]);
  assert.deepEqual(a, b);
});

/* ---- external PTR tier list as a projection input (PROJECTION_VERSION 3) ---- */

const PTR_SRC = [
  { id: "icyveins", name: "Icy Veins", kind: "tier-list", scale: "icyveins" },
  { id: "icyveins-ptr", name: "Icy Veins (12.1 PTR)", kind: "tier-list", era: "ptr", scale: "icyveins-ptr",
    pages: [{ bracket: "mplus", role: "DPS" }, { bracket: "mplus", role: "Healer" }, { bracket: "mplus", role: "Tank" }] }
];
const PTR_PROJ_SCALES = {
  ...PROJ_SCALES,
  scales: {
    icyveins: { tiers: ["S", "A"], values: { S: 100, A: 66 } },
    "icyveins-ptr": { tiers: ["S", "A+", "A", "B+", "B", "C"], values: { S: 100, "A+": 82, A: 66, "B+": 57, B: 48, C: 30 } }
  }
};

test("ptrTierRead: reads era-gated lists only, and TBD stays absent rather than zero", () => {
  const spec = { ratings: { mplus: { icyveins: "S", "icyveins-ptr": "B+" } } };
  const r = ptrTierRead(spec, "mplus", PTR_SRC, PTR_PROJ_SCALES);
  assert.equal(r.score, 57);
  assert.equal(r.tiers, "B+");
  assert.equal(r.label, "Icy Veins (12.1 PTR)");
  // The live list's "S" is not read here even though it sits in the same ratings object.
  assert.notEqual(r.score, 100);
  // Upstream TBD is stored as an explicit null: missing evidence, NOT a bottom-tier verdict.
  const tbd = { ratings: { mplus: { "icyveins-ptr": null } } };
  assert.equal(ptrTierRead(tbd, "mplus", PTR_SRC, PTR_PROJ_SCALES), null);
  // No PTR raid list exists, so the raid bracket has no external read.
  assert.equal(ptrTierRead(spec, "raid", PTR_SRC, PTR_PROJ_SCALES), null);
});

test("projectionFor: the PTR tier list enters the base at its model weight (v13 .30, v14 .60) and is named in the basis", () => {
  const spec = {
    class: "X", spec: "P", role: "Healer",
    consensus: { mplus: { score: 60 } },
    ratings: { mplus: { "icyveins-ptr": "S" } }
  };
  // v13: base = (.35*60 + .30*100) / .65 = 78.46 → 78 (no empirical, no outlook, no note)
  assert.equal(projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], PTR_SRC, [], null, MODEL_SCOPE, V13).score, 78);
  const p = projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], PTR_SRC);
  // v14: base = (.10*60 + .60*100) / .70 = 94.29 → 94
  assert.equal(p.score, 94);
  assert.match(p.basis, /Icy Veins \(12\.1 PTR\) S \(100\)/);
  // Same spec with the PTR source withheld: prior only.
  const bare = projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], []);
  assert.equal(bare.score, 60);
  assert.doesNotMatch(bare.basis, /PTR\)/);
});

test("projectionFor: the bracket with no PTR list keeps its v2 math exactly", () => {
  // The real shape: an M+ letter exists, a raid one does not (Icy Veins publishes no PTR
  // raid list, and refresh-tiers is instructed never to invent one). The raid projection
  // must therefore be byte-identical to what it was before this input existed — that is
  // the property that let CONSENSUS_VERSION stay put and raid confidence stay unchanged.
  const spec = {
    class: "X", spec: "R", role: "DPS",
    consensus: { raid: { score: 50 }, mplus: { score: 50 } },
    ratings: { mplus: { "icyveins-ptr": "S" } }
  };
  const raidWith = projectionFor(spec, "raid", PTR_PROJ_SCALES, [], PTR_SRC);
  const raidWithout = projectionFor(spec, "raid", PTR_PROJ_SCALES, [], []);
  assert.deepEqual(raidWith, raidWithout, "no PTR raid list → the raid forecast is untouched");
  assert.doesNotMatch(raidWith.basis, /PTR\)/);

  const mplus = projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], PTR_SRC);
  assert.ok(mplus.score > 50, "M+ moves toward the PTR list's S");
});

test("confidence is a ratio against obtainable signals, not a raw count", () => {
  const base = { class: "X", spec: "C", consensus: { mplus: { score: 60 }, raid: { score: 60 } } };
  const tk = { class: "X", spec: "C", creator: "w", sentiment: "neutral",
    date: "2026-07-20", patchContext: MARKER };
  // Healer M+ under v13: obtainable = testing + outlook + takes + PTR list = 4 (no Dummy
  // Dome for healers). Closed cycle: the zone-56 lookup and the take lane are both
  // unreachable, so the same fixture presents outlook + PTR list = 2 of 4 — honestly "low".
  const healerSpec = {
    ...base, role: "Healer",
    metrics: [{ bracket: "mplus", name: NAMES.mplusTesting.Healer, rank: 1, of: 7 }],
    outlook: { direction: "up" },
    ratings: { mplus: { "icyveins-ptr": "A" } }
  };
  const healerAll = projectionFor(healerSpec, "mplus", PTR_PROJ_SCALES, [], PTR_SRC, [tk], null, MODEL_SCOPE, V13);
  assert.equal(healerAll.confidence, CYCLE_OPEN ? "high" : "low",
    "everything obtainable for a healer → high (2 of 4 → low while the cycle is closed)");
  // v14 never reads the M+ testing term for a healer, so it is not obtainable either:
  // outlook + takes + PTR list = 3. Closed cycle: outlook + PTR list = 2 of 3 → "medium".
  const healerV14 = projectionFor(healerSpec, "mplus", PTR_PROJ_SCALES, [], PTR_SRC, [tk]);
  assert.equal(healerV14.parts.obtainable, 3);
  assert.equal(healerV14.confidence, CYCLE_OPEN ? "high" : "medium");

  // One signal of three obtainable must stay "low" — strictly more than half for medium.
  const thin = projectionFor({ ...base, role: "Healer", outlook: { direction: "up" } },
    "raid", PTR_PROJ_SCALES, [], PTR_SRC);
  assert.equal(thin.confidence, "low", "1 of 3 obtainable is thin evidence, not medium");

  // DPS raid: obtainable = testing + outlook + takes + dummy = 4 (no PTR raid list
  // exists). The raid testing key is a frozen data key and survives the flip, so a
  // closed cycle loses only the take slot: 3 of 4 → medium.
  const dpsRaid = projectionFor({
    ...base, role: "DPS",
    metrics: [{ bracket: "raid", name: RAID_TESTING, rank: 1, of: 27 }],
    ptrDummy: { score: 90 }, outlook: { direction: "up" }
  }, "raid", PTR_PROJ_SCALES, [], PTR_SRC, [tk]);
  assert.equal(dpsRaid.confidence, CYCLE_OPEN ? "high" : "medium"); // 4 of 4 (3 of 4 closed)
});

/* ---- classifyHighlight unanimity (PROJECTION_VERSION 4) ---- */

test("classifyHighlight: a line mixing a buff and a nerf is ambiguous, not the first clause", () => {
  // The real shape that motivated this: one consolidated per-spec line carrying both.
  const mixed = "Elemental Shaman Lava Burst damage increased by 30%; Ascendance now increases the damage of Elemental Overload by 30% (was 75%).";
  assert.equal(classifyHighlight(mixed), null);
  // Order must not matter — first-clause-wins would have returned "nerf" for this one.
  const flipped = "Elemental Shaman Ascendance now increases the damage of Elemental Overload by 30% (was 75%); Lava Burst damage increased by 30%.";
  assert.equal(classifyHighlight(flipped), null);
});

test("classifyHighlight: single-direction lines are unchanged, however many clauses", () => {
  assert.equal(classifyHighlight("Fire Mage Pyroblast damage increased by 15%, Flamestrike damage increased by 15%, and Scorch damage increased by 10%."), "buff");
  assert.equal(classifyHighlight("Frost Death Knight All ability damage reduced by 10%; melee damage reduced by 20%; Obliterate damage reduced by 10%."), "nerf");
  assert.equal(classifyHighlight("Guardian Druid All damage increased by 8%."), "buff");
  assert.equal(classifyHighlight("Some spec — a purely descriptive line with no tuning verb at all."), null);
});

test("classifyHighlight: resource inversion and the (was N) idiom still decide, and still agree", () => {
  // A cooldown REDUCTION is a buff; pairing it with another buff must stay unanimous.
  assert.equal(classifyHighlight("Guardian Druid Lunation reduces Lunar Beam's cooldown by 20 seconds (was 3 seconds per Arcane ability)."), "buff");
  assert.equal(classifyHighlight("Sigil of Chains cooldown reduced to 60 seconds (was 90 seconds), and Roaring Fire damage increased by 10%."), "buff");
  // Bug-fix sentences are dropped before scoring, so they cannot create false ambiguity.
  assert.equal(classifyHighlight("Fixed an issue where Wild Guardian was not correctly increasing Thrash and Mangle damage. All damage increased by 8%."), "buff");
});

/* ---- outlook shift v5: magnitude scaling + undated verdicts (audit P1) ---- */

const shiftSpec = (over = {}) => ({
  class: "X", spec: "S", role: "Healer",
  consensus: { raid: { score: 60 } }, ...over
});
const shiftOf = spec => projectionFor(spec, "raid", PTR_PROJ_SCALES, [], []).score - 60;

test("shift scales with tally strength: one line is not worth five", () => {
  const t = (b, n) => shiftSpec({ outlook: { direction: b > n ? "up" : "down", buffs: b, nerfs: n } });
  assert.equal(shiftOf(t(1, 0)), 4, "a single buff line earns +4 (v9 scale), not the cap");
  assert.equal(shiftOf(t(2, 0)), 7);
  assert.equal(shiftOf(t(3, 0)), 10, "three or more saturates at +10");
  assert.equal(shiftOf(t(5, 0)), 10);
  assert.equal(shiftOf(t(0, 1)), -4, "and symmetrically downward");
  assert.equal(shiftOf(t(4, 1)), 10, "balance 3 saturates");
  // The defect v5 fixed: a flat cap whatever the balance. v9 rescaled 3/5/7 → 4/7/10.
});

test("a DATED verdict still earns the full shift regardless of line count", () => {
  const s = shiftSpec({
    outlook: { direction: "up", buffs: 1, nerfs: 0 },
    ptr: { verdict: "Positive", asOf: "2026-07-30", source: "https://www.wowhead.com/news=1" }
  });
  assert.equal(shiftOf(s), 10, "a whole-spec read is not a line count");
});

test("an UNDATED verdict contributes no shift at all", () => {
  const undated = shiftSpec({
    outlook: { direction: "down", buffs: 0, nerfs: 0 },
    ptr: { verdict: "Negative", source: "https://www.wowhead.com/news=1" }
  });
  assert.equal(shiftOf(undated), 0, "an unfalsifiable read must not move the forecast");
  // …and it must not fall back to the tally either: 13 of 19 undated verdicts are
  // "Mixed", so a fallback would manufacture direction for specs whose cited read says
  // the changes cut both ways.
  const undatedMixed = shiftSpec({
    outlook: { direction: "flat", buffs: 4, nerfs: 0 },
    ptr: { verdict: "Mixed", source: "https://www.wowhead.com/news=1" }
  });
  assert.equal(shiftOf(undatedMixed), 0, "a strong tally must not override an undated Mixed read");
});

test("v5 leaves the verdict-less path driven purely by its own tally", () => {
  const none = shiftSpec({ outlook: { direction: "up", buffs: 2, nerfs: 0 } });
  assert.equal(shiftOf(none), 7);
  const flat = shiftSpec({ outlook: { direction: "flat", buffs: 1, nerfs: 1 } });
  assert.equal(shiftOf(flat), 0, "a balanced tally is flat, and flat is zero at any magnitude");
});

/* ---- meta nudge v6: corroboration + within-tier bound (audit P3) ---- */

const NUDGE_SCALES = { consensus: { bands: [
  { tier: "S", min: 88 }, { tier: "A+", min: 74 }, { tier: "A", min: 58 },
  { tier: "B", min: 40 }, { tier: "C", min: 0 }
] } };
// Base 86 with no shift: sits 2 points under the S edge, so an unbounded +3 would promote
// it — the exact Devourer shape that motivated the bound.
const nudgeSpec = { class: "X", spec: "N", role: "Healer", consensus: { raid: { score: 86 } } };
const note = (creator, sentiment, date, over = {}) =>
  ({ class: "X", spec: "N", creator, sentiment, date, bracket: "both", ...over });

test("nudge: a lone creator no longer moves anything", () => {
  const p = projectionFor(nudgeSpec, "raid", NUDGE_SCALES, [note("solo", "positive", "2026-07-30")], []);
  assert.equal(p.score, 86, "one voice does not even move the score");
  assert.equal(p.tier, "A+");
  assert.doesNotMatch(p.basis, /meta read/);
});

/* THE REACTIVATION PATH. This is the code that switches itself on the first time a second
   general creator is registered, potentially months from now and unattended. It is pinned
   here so it can never fire unseen. */
test("nudge: two agreeing creators reactivate it — score moves, tier does NOT", () => {
  const p = projectionFor(nudgeSpec, "raid", NUDGE_SCALES,
    [note("izen", "positive", "2026-07-30"), note("second", "positive", "2026-07-29")], []);
  assert.equal(p.tier, "A+", "the bound holds: a nudge may not promote into S");
  assert.equal(p.score, 87, "clamped to the top of the evidence band, not 89");
  assert.match(p.basis, /meta read \+3 \(2 creators agree, within-tier only\)/);
});

test("nudge: disagreement is not evidence of a direction", () => {
  const p = projectionFor(nudgeSpec, "raid", NUDGE_SCALES,
    [note("izen", "positive", "2026-07-30"), note("second", "negative", "2026-07-29")], []);
  assert.equal(p.score, 86);
  assert.doesNotMatch(p.basis, /meta read/);
});

test("nudge: one creator's two notes are one voice, not corroboration", () => {
  // Newest-per-creator, so a prolific creator cannot corroborate themselves.
  const p = projectionFor(nudgeSpec, "raid", NUDGE_SCALES,
    [note("izen", "positive", "2026-07-30"), note("izen", "positive", "2026-07-20")], []);
  assert.equal(p.score, 86);
  assert.doesNotMatch(p.basis, /meta read/);
});

test("nudge: downward is bounded by the band FLOOR, symmetrically", () => {
  const low = { class: "X", spec: "N", role: "Healer", consensus: { raid: { score: 75 } } };
  const p = projectionFor(low, "raid", NUDGE_SCALES,
    [note("izen", "negative", "2026-07-30"), note("second", "negative", "2026-07-29")], []);
  assert.equal(p.tier, "A+", "must not demote out of the band evidence chose");
  assert.equal(p.score, 74, "clamped to the band floor, not 72");
});

test("nudge: a superseded or off-bracket read does not count toward the quorum", () => {
  const p = projectionFor(nudgeSpec, "raid", NUDGE_SCALES, [
    note("izen", "positive", "2026-07-30"),
    note("second", "positive", "2026-07-29", { superseded: true }),
    note("third", "positive", "2026-07-28", { bracket: "mplus" })
  ], []);
  assert.equal(p.score, 86, "one eligible voice remains, so no quorum");
  assert.doesNotMatch(p.basis, /meta read/);
});

/* ---------- v7: the specialist creator takes enter the model ---------- */

const TK = (creator, sentiment, date = "2026-07-20", extra = {}) =>
  ({ class: "X", spec: "E", creator, sentiment, date, patchContext: MARKER, ...extra });
const ESPEC = { class: "X", spec: "E" };

test("expertRead: corroboration outranks a single loud voice", () => {
  // The exact inversion this estimator exists to prevent. Raw net sentiment says the
  // lone creator (+1.00) is a stronger read than five agreeing ones (+0.60); shrinkage
  // by n/(n+2) flips that ordering, which is what "they are experts" has to mean.
  const lone = expertRead(ESPEC, [TK("solo", "buff")]);
  const panel = expertRead(ESPEC, [
    TK("a", "buff"), TK("b", "buff"), TK("c", "buff"), TK("d", "buff"), TK("e", "neutral")
  ]);
  if (!CYCLE_OPEN) {
    // Closed lane: no take is future-era, so NO panel exists — not a weaker one.
    assert.equal(lone, null);
    assert.equal(panel, null);
    return;
  }
  assert.equal(lone.raw, 1, "raw sentiment rates the lone voice highest");
  assert.ok(panel.raw < lone.raw, "…and the panel lower, because one member abstained");
  assert.ok(panel.shrunk > lone.shrunk, "shrunk, five creators outweigh one");
  assert.equal(lone.creators, 1);
  assert.equal(panel.creators, 5);
});

test("expertRead: one prolific creator is one vote, not eight", () => {
  const prolific = expertRead(ESPEC, Array.from({ length: 8 }, () => TK("loud", "buff")));
  const single = expertRead(ESPEC, [TK("loud", "buff")]);
  if (!CYCLE_OPEN) {
    // Closed lane: eight in-cycle takes are as inert as one — nothing is future-era.
    assert.equal(prolific, null);
    assert.equal(single, null);
    return;
  }
  assert.equal(prolific.shrunk, single.shrunk, "averaging within creator first");
  assert.equal(prolific.creators, 1);
  assert.equal(prolific.takes, 8, "take count is still reported honestly");
});

test("expertRead: superseded and live-era takes are excluded", () => {
  assert.equal(expertRead(ESPEC, [TK("a", "buff", "2026-07-20", { superseded: true })]), null);
  assert.equal(expertRead(ESPEC, [TK("a", "buff", "2026-07-20", { patchContext: "12.0.7 live" })]), null);
  assert.equal(expertRead(ESPEC, []), null, "no takes → no read, never a zero");
  // A creator holding two opposing claims averages to zero rather than the newer winning:
  // `superseded` is the curator's tool for retraction and code must not second-guess it.
  const opposed = expertRead(ESPEC, [TK("k", "nerf", "2026-07-27"), TK("k", "buff", "2026-08-01")]);
  if (CYCLE_OPEN) assert.equal(opposed.shrunk, 0);
  else assert.equal(opposed, null); // closed lane: the pair is not read at all
});

test("outlookFor: experts set the direction only when no writeup exists", () => {
  const builds = { builds: [{ date: "2026-07-01", specsAffected: ["E X"],
    highlights: ["E X — All damage increased by 10%."] }] };     // tally says up
  const bearish = [TK("a", "nerf"), TK("b", "nerf"), TK("c", "nerf")];
  const noWriteup = outlookFor({ ...ESPEC, ptr: null }, builds, bearish);
  if (CYCLE_OPEN) {
    assert.equal(noWriteup.direction, "down", "the expert panel overrides a positive tally");
    assert.equal(noWriteup.source, "expert");
    assert.match(noWriteup.basis, /expert takes/);
  } else {
    // Closed lane: the panel is unreadable, so the ladder falls through to the tally.
    assert.equal(noWriteup.direction, "up");
    assert.equal(noWriteup.source, "tally");
  }
  const withWriteup = outlookFor({ ...ESPEC, ptr: { verdict: "Positive" } }, builds, bearish);
  assert.equal(withWriteup.direction, "up", "a writeup still outranks the takes");
  assert.equal(withWriteup.source, "verdict");
});

test("outlookFor: a split or barely-there panel falls through to the tally", () => {
  const builds = { builds: [{ date: "2026-07-01", specsAffected: ["E X"],
    highlights: ["E X — All damage increased by 10%."] }] };
  const split = outlookFor({ ...ESPEC, ptr: null }, builds, [TK("a", "buff"), TK("b", "nerf")]);
  assert.equal(split.source, "tally", "net zero is not a direction");
  assert.equal(split.direction, "up");
  // One creator, one buff → shrunk .33, comfortably over the floor; one creator whose own
  // claims mostly abstain lands under it and must not steer. (Closed lane: no read at
  // all — the same fall-through, for the stronger reason.)
  const weakRead = expertRead(ESPEC, [TK("a", "buff"), TK("a", "neutral"),
    TK("a", "neutral"), TK("a", "neutral")]);
  if (CYCLE_OPEN) assert.ok(Math.abs(weakRead.shrunk) < EXPERT_MIN);
  else assert.equal(weakRead, null);
  const weak = outlookFor({ ...ESPEC, ptr: null }, builds,
    [TK("a", "buff"), TK("a", "neutral"), TK("a", "neutral"), TK("a", "neutral")]);
  assert.equal(weak.source, "tally");
});

test("projectionFor: the expert read either decides or adjusts, never both", () => {
  const base = {
    class: "X", spec: "E", role: "DPS",
    consensus: { raid: { score: 80 } },
    metrics: [{ bracket: "raid", name: RAID_TESTING, rank: 1, of: 27 }],
    ptrDummy: { score: 90 }
  };
  // Expert-driven: magnitude scales with the shrunk strength instead of the line count,
  // and stays under a dated verdict's flat 10 no matter how large the panel. Since v8 the
  // panel is computed from the TAKES themselves (bracket-scoped), never read off outlook.
  // Two creators, each averaging +0.5 → raw .5, shrunk .5·(2/4) = .25.
  const panel = [TK("a", "buff"), TK("a", "neutral"), TK("b", "buff"), TK("b", "neutral")];
  // v13's arithmetic pinned (the expert ladder is model-independent; the base is not).
  const decided = projectionFor(
    { ...base, ptr: null, outlook: { direction: "up", source: "expert", buffs: 5, nerfs: 0 } },
    "raid", PROJ_SCALES, [], [], panel, null, MODEL_SCOPE, V13);
  // Closed lane: the panel is silent, so the direction falls to the tally and its
  // balance-5 magnitude (+10) applies instead of the panel-scaled +4.
  assert.equal(decided.score, CYCLE_OPEN ? 93 : 99,
    CYCLE_OPEN ? "base 89.375 + round(2 + 7*.25) = +4 → 93" : "base 89.375 + tally +10 → 99");
  // Writeup present: the same lane only adjusts. Nine unanimous nerf creators →
  // shrunk −(9/11) = −.818 → adj round(6·−.818) = −5; evidence 99 (S) − 5 = 94, still S —
  // quorum permits ONE band crossing but the S floor is not breached here.
  const bearish = ["a","b","c","d","e","f","g","h","i"].map(c => TK(c, "nerf"));
  const adjusted = projectionFor(
    { ...base, ptr: { verdict: "Positive", asOf: "2026-07-01" },
      outlook: { direction: "up", source: "verdict", buffs: 5, nerfs: 0 } },
    "raid", PROJ_SCALES, [], [], bearish, null, MODEL_SCOPE, V13);
  assert.equal(adjusted.tier, "S", "the letter holds when the adjustment stays inside the band");
  if (CYCLE_OPEN) {
    assert.equal(adjusted.score, 94);
    assert.ok(adjusted.score < 99, "…but the score still moves, so ordering stays informative");
  } else {
    assert.equal(adjusted.score, 99, "closed lane: nine nerf takes adjust nothing");
  }
});

/* ---------- 2026-08-03 external audit: input validity, confidence, quorum ---------- */

test("dummyDomeScores: the support spec is not measurable in a dummy room", () => {
  // Augmentation's own damage is intentionally low because its contribution is buffing
  // allies, and a dummy room has no allies. Scoring it as ordinary DPS put the same rDPS
  // statistic that ranks it 2/27 in live raid at 19/19 here, and that composite was the
  // ENTIRE PTR empirical term for its raid forecast.
  const mk = (cls, spec, role, v) => ({ class: cls, spec, role,
    ptrDummy: { targets: { "1": v, "2": v, "3": v } } });
  const specs = [
    mk("Evoker", "Augmentation", "DPS", 79755),   // support: far below the field
    mk("Mage", "Arcane", "DPS", 200000),
    mk("Rogue", "Outlaw", "DPS", 150000),
    mk("Hunter", "Survival", "DPS", 126678)
  ];
  dummyDomeScores(specs);
  const aug = specs[0];
  assert.equal(aug.ptrDummy.score, undefined, "no composite for a support spec");
  assert.equal(aug.ptrDummy.rank, undefined, "…and no rank");
  // It must also leave the percentile DENOMINATOR: its outlier low value was depressing
  // every other spec's field position, not just producing a wrong number for itself.
  assert.equal(specs[3].ptrDummy.perCount["1"], 0,
    "the real field's bottom spec sits at the bottom, not lifted by an excluded outlier");
  assert.equal(specs[1].ptrDummy.score, 100, "and the top of the real field is still 100");
});

test("projectionFor: an outlook the model refused to apply is not counted as evidence", () => {
  const base = {
    class: "X", spec: "C", role: "DPS",
    consensus: { raid: { score: 60 } },
    metrics: [{ bracket: "raid", name: RAID_TESTING, rank: 5, of: 27 }],
    outlook: { direction: "down", buffs: 0, nerfs: 2 }
  };
  // An UNDATED verdict contributes no shift (v5) — so it must not count toward confidence
  // either. The model cannot decline to trust a read and cite it as evidence at once.
  // A neutral take fills the expert slot so the band boundary still separates the two.
  const tk = [{ class: "X", spec: "C", creator: "w", sentiment: "neutral",
    date: "2026-07-20", patchContext: MARKER }];
  const undated = projectionFor({ ...base, ptr: { verdict: "Negative" } }, "raid", PROJ_SCALES, [], [], tk, null, MODEL_SCOPE, V16);
  const dated = projectionFor({ ...base, ptr: { verdict: "Negative", asOf: "2026-07-01" } }, "raid", PROJ_SCALES, [], [], tk, null, MODEL_SCOPE, V16);
  assert.equal(undated.parts.signals, dated.parts.signals - 1,
    "the dated verdict is evidence; the undated one the model ignored is not");
  assert.ok(["low", "medium"].includes(undated.confidence));
  if (CYCLE_OPEN) assert.notEqual(undated.confidence, dated.confidence);
  // Closed lane: the neutral take cannot fill the expert slot, so both cells sit a
  // signal lower and read "low" — the signals-off-by-one assertion above still carries
  // the invariant; the band boundary just no longer separates the two tags.
  else assert.equal(dated.confidence, "low");
  assert.match(undated.basis, /outlook 0/, "and it applied nothing, as v5 requires");
});

test("projectionFor: the meta nudge counts only the creators that actually agreed", () => {
  const spec = { class: "X", spec: "Q", role: "DPS", consensus: { raid: { score: 60 } },
    outlook: { direction: "flat", buffs: 1, nerfs: 1 } };
  // Two positives and one Mixed: the nudge fires (two agree, nobody dissents) but the
  // basis must say two, not three. An abstention is not a vote in either direction.
  const notes = [
    { class: "X", spec: "Q", creator: "a", sentiment: "positive", date: "2026-07-01" },
    { class: "X", spec: "Q", creator: "b", sentiment: "positive", date: "2026-07-02" },
    { class: "X", spec: "Q", creator: "c", sentiment: "mixed", date: "2026-07-03" }
  ];
  const p = projectionFor(spec, "raid", PROJ_SCALES, notes);
  assert.match(p.basis, /meta read \+3 \(2 creators agree/,
    "the count describes the agreeing set, not the whole lane");
});

/* REPLACES "a publisher publishing twice has its combined share disclosed" (2026-08-09).
   The old clause only fired when a PTR list's id EXTENDED a live list's id, so it could
   only ever catch icyveins/icyveins-ptr — it said nothing on raid, and nothing at all once
   Wowhead began feeding the next-patch term under its own id. It was also wrong where it
   did speak: 35% claimed for Icy Veins on every M+ cell against a measured 22%. The share
   is now derived from what the consensus ACTUALLY averaged and stated on every cell. */
test("projectionFor: the biggest single publisher's effective share is disclosed in the basis", () => {
  const spec = { class: "X", spec: "P", role: "DPS",
    consensus: { mplus: { score: 60, perSource: [{ source: "icyveins" }, { source: "method" }] } },
    ratings: { mplus: { icyveins: "A", "icyveins-ptr": "S", method: "A" } } };
  const sources = [
    { id: "icyveins", kind: "tier-list", name: "Icy Veins", scale: "icyveins", pages: [{ bracket: "mplus" }] },
    { id: "method", kind: "tier-list", name: "Method", scale: "icyveins", pages: [{ bracket: "mplus" }] },
    { id: "icyveins-ptr", kind: "tier-list", era: "ptr", name: "Icy Veins (12.1 PTR)",
      scale: "icyveins-ptr", pages: [{ bracket: "mplus" }] }
  ];
  const p = projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], sources);
  assert.match(p.basis, /biggest single input: Icy Veins ~\d/,
    "a forecast's dominant outlet is named, not left to be derived from the weights");
  assert.equal(p.parts.topPublisher, "icyveins");
  // Icy Veins holds half the prior slice AND the whole next-patch term; Method holds half
  // the prior slice only. The outlet name, not the source id, is what a reader sees.
  const method = p.parts.publisherShares.find(s => s.publisher === "method");
  assert.ok(p.parts.topPublisherPct > method.pct * 2, "the twin publisher outweighs the single-product one");
});

/* An "s2" page is AHEAD only while the live season sits below it on the declared
   timeline — after the flip nothing outranks s2, so no live outlet can feed the
   next-patch term at all (only era:"ptr" products can, until their 08-18 retirement).
   The two fixtures below use this to keep exercising the perSource/publisher mechanics
   in both states while asserting the term composition each state honestly has. */
const S2_IS_AHEAD = PHASES.seasonOrder.indexOf("s2") > PHASES.seasonOrder.indexOf(PHASES.liveSeason);

test("projectionFor: the prior slice's divisor is the consensus perSource count, frozen contributors included", () => {
  // THE A x B COMPOSITION REGRESSION. Deriving eligibility from the registry instead of
  // from perSource divides the prior by the number of season-current sources, which
  // undercounts whenever a FROZEN contributor is in the mean — measured at Wowhead 46%
  // where the truth was 59.6%. The frozen contributor is invisible to any registry filter,
  // so this must read the consensus itself.
  const mkSpec = perSource => ({ class: "X", spec: "P", role: "DPS",
    consensus: { raid: { score: 60, perSource } },
    ratings: { raid: { wowhead: "S", icyveins: "A" } } });
  const sources = [
    { id: "icyveins", kind: "tier-list", name: "Icy Veins", scale: "icyveins", pages: [{ bracket: "raid", seasonVerified: "s1" }] },
    { id: "wowhead", kind: "tier-list", name: "Wowhead", scale: "icyveins", pages: [{ bracket: "raid", seasonVerified: "s2" }] }
  ];
  // Two contributors, one of them frozen: Wowhead takes half the prior slice AND (while
  // its s2 pages are still ahead of the live season) all of the next-patch term.
  const both = projectionFor(mkSpec([{ source: "icyveins" }, { source: "wowhead", lane: "frozen" }]),
    "raid", PTR_PROJ_SCALES, [], sources);
  // One contributor: Wowhead takes the WHOLE prior slice, so its share must be strictly higher.
  const solo = projectionFor(mkSpec([{ source: "wowhead", lane: "frozen" }]),
    "raid", PTR_PROJ_SCALES, [], sources);
  if (S2_IS_AHEAD) {
    assert.equal(both.parts.topPublisher, "wowhead");
  } else {
    // Post-flip the s2 pages ARE the live season: no next-patch term exists, so the
    // forecast is the prior slice alone and the two contributors split it evenly.
    assert.equal(both.parts.ptrListCount, null, "nothing is ahead of the live season");
    const w = both.parts.publisherShares.find(s => s.publisher === "wowhead");
    const i = both.parts.publisherShares.find(s => s.publisher === "icyveins");
    assert.equal(w.pct, i.pct, "an even perSource split divides the prior slice evenly");
  }
  assert.ok(solo.parts.topPublisherPct > both.parts.topPublisherPct,
    "a smaller consensus concentrates the prior slice, and the disclosure must track it");
  assert.equal(solo.parts.topPublisher, "wowhead", "the sole contributor holds the whole prior slice");
  const shares = both.parts.publisherShares.reduce((n, s) => n + s.pct, 0);
  assert.ok(Math.abs(shares - 100) < 0.5, `publisher shares must account for the whole forecast, got ${shares}`);
});

test("projectionFor: the next-patch term is divided by PUBLISHER, not by source id", () => {
  // When Icy Veins' own live pages flip, the set becomes [icyveins, icyveins-ptr, wowhead]
  // and a naive per-source mean hands Icy Veins two of three votes while it disagrees with
  // itself (its live list says A, its PTR list says S).
  const spec = { class: "X", spec: "P", role: "DPS",
    consensus: { mplus: { score: 60, perSource: [] } },
    ratings: { mplus: { icyveins: "A", "icyveins-ptr": "S", wowhead: "A" } } };
  const sources = [
    { id: "icyveins", kind: "tier-list", name: "Icy Veins", scale: "icyveins", pages: [{ bracket: "mplus", seasonVerified: "s2" }] },
    { id: "icyveins-ptr", kind: "tier-list", era: "ptr", name: "Icy Veins (12.1 PTR)", scale: "icyveins-ptr", pages: [{ bracket: "mplus" }] },
    { id: "wowhead", kind: "tier-list", name: "Wowhead", scale: "icyveins", pages: [{ bracket: "mplus", seasonVerified: "s2" }] }
  ];
  const p = projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], sources);
  if (S2_IS_AHEAD) {
    assert.equal(p.parts.ptrListCount, 2, "two publishers, not three sources");
    assert.deepEqual([...p.parts.ptrListPublishers].sort(), ["icyveins", "wowhead"]);
  } else {
    // Post-flip the two live outlets' s2 pages describe the RUNNING season and re-enter
    // the consensus; only the era:"ptr" product still occupies the next-patch term (its
    // retirement is a separate 08-18 one-shot — see the runbook, B3). Still divided by
    // publisher: one publisher, however many products.
    assert.equal(p.parts.ptrListCount, 1, "only the era:'ptr' product remains next-patch");
    assert.deepEqual(p.parts.ptrListPublishers, ["icyveins"]);
  }
});

test("dummyDomeScores: tie-aware midranks, and thin cuts do not vote", () => {
  // An all-tied field used to map every spec to 0 — the BOTTOM of the scale — while
  // ranking them all #1. A tie means the median, not last place.
  const tied = ["a", "b", "c"].map(k => ({ class: "C", spec: k, role: "DPS",
    ptrDummy: { targets: { "1": 100, "2": 100 } } }));
  dummyDomeScores(tied);
  assert.equal(tied[0].ptrDummy.perCount["1"], 50, "a fully tied field sits at the median");
  assert.equal(tied[0].ptrDummy.score, 50);

  // A cut backed by fewer than MIN_RANK_N parses still displays (honest against its own
  // field) but must not vote in the headline composite — the guard every other metric has.
  const mk = (spec, v, n1) => ({ class: "C", spec, role: "DPS",
    ptrDummy: { targets: { "1": v, "2": v, "3": v } },
    metrics: [{ name: dummyRowName(1), n: n1 },
              { name: dummyRowName(2), n: 50 },
              { name: dummyRowName(3), n: 50 }] });
  const field = [mk("x", 100, 1), mk("y", 200, 50), mk("z", 300, 50)];
  dummyDomeScores(field);
  assert.deepEqual(field[0].ptrDummy.coverage.thin, [1], "the n=1 cut is named as thin");
  assert.equal(field[0].ptrDummy.coverage.have, 2, "…and excluded from the voting set");
  assert.ok(field[0].ptrDummy.perCount["1"] != null, "but still shown");
  assert.equal(field[1].ptrDummy.coverage.thin, undefined, "well-sampled specs are untouched");
});

/* ---------- v8 (2026-08-04 external audit): bracket scope, clean field, honest tags ---------- */

test("expertRead: takes are bracket-scoped — explicit field first, then patchContext", () => {
  const all = [
    TK("a", "nerf", "2026-07-20", { patchContext: `${MARKER} — Season 2 M+ healer tier list` }),
    TK("b", "buff", "2026-07-20", { patchContext: `${MARKER} — heroic raid week impressions` }),
    TK("c", "buff", "2026-07-20", { patchContext: `${MARKER} — Season 2 main-choice review` })
  ];
  const explicit = TK("d", "nerf", "2026-07-20", { patchContext: `${MARKER} — M+ tier list`, bracket: "raid" });
  const both = TK("e", "buff", "2026-07-20", { patchContext: `${MARKER} — M+ rankings`, bracket: "both" });
  if (!CYCLE_OPEN) {
    // Closed lane: the era gate sits BEFORE bracket scoping, so no call reads anything —
    // an explicit bracket field cannot resurrect an off-cycle take.
    assert.equal(expertRead(ESPEC, all), null);
    assert.equal(expertRead(ESPEC, all, "raid"), null);
    assert.equal(expertRead(ESPEC, [explicit], "raid"), null);
    assert.equal(expertRead(ESPEC, [both], "raid"), null);
    return;
  }
  // Unscoped call (the whole-spec arrow): everyone is heard, as before.
  assert.equal(expertRead(ESPEC, all).creators, 3);
  // Bracket calls: the M+ tier-list read never reaches raid, and vice versa. A context
  // naming neither bracket is a whole-spec read and applies to both.
  const raid = expertRead(ESPEC, all, "raid");
  assert.equal(raid.creators, 2, "raid = raid-scoped + unscoped");
  assert.ok(raid.shrunk > 0, "without the M+ nerf the raid read is positive");
  assert.equal(expertRead(ESPEC, all, "mplus").creators, 2, "mplus = M+-scoped + unscoped");
  // An explicit bracket field beats the text heuristic outright.
  assert.equal(expertRead(ESPEC, [explicit], "raid").creators, 1);
  assert.equal(expertRead(ESPEC, [explicit], "mplus"), null);
  assert.equal(expertRead(ESPEC, [both], "raid").creators, 1, '"both" applies everywhere');
});

test("projectionFor: an M+ tier-list read no longer moves the raid forecast", () => {
  // The Mistweaver shape from the audit: a dated Mixed writeup, and every directional
  // take scoped to M+ tier lists. v7 pooled them into both brackets; the raid cell must
  // now stay on its own evidence.
  const spec = {
    class: "X", spec: "E", role: "Healer",
    consensus: { raid: { score: 90 }, mplus: { score: 90 } },
    ptr: { verdict: "Mixed", asOf: "2026-07-01" },
    outlook: { direction: "flat", source: "verdict", buffs: 0, nerfs: 0, builds: 1 }
  };
  const takes = [
    TK("a", "nerf", "2026-07-20", { patchContext: `${MARKER} — Season 2 M+ healer tier list` }),
    TK("b", "nerf", "2026-07-21", { patchContext: `${MARKER} — M+ healer rankings` }),
    TK("c", "nerf", "2026-07-22", { patchContext: `${MARKER} — dungeon tier list` })
  ];
  const raid = projectionFor(spec, "raid", PROJ_SCALES, [], [], takes);
  const mplus = projectionFor(spec, "mplus", PROJ_SCALES, [], [], takes);
  assert.equal(raid.parts.expertShrunk, null, "no raid-scoped takes → no raid panel");
  assert.equal(raid.score, 90, "the raid score stays on its evidence");
  if (!CYCLE_OPEN) {
    // Closed lane: the M+ cell cannot hear them either — both brackets sit on evidence.
    assert.equal(mplus.parts.expertShrunk, null);
    assert.equal(mplus.score, 90);
    assert.equal(mplus.tier, "S");
    return;
  }
  assert.ok(mplus.parts.expertShrunk < 0, "the M+ cell still hears them");
  assert.ok(mplus.score < 90);
  // v9: three shrunk creators are a QUORUM and the letter is allowed to follow, disclosed
  // by name. v10: this fixture carries no metrics and no sources, so it has no PTR
  // empirical term and no PTR list — the case where the expert ceiling doubles to ±12.
  // shrunk −.6 → adj −7 (was −4), so 90 (S, floor 88) lands at 83 rather than 86. Still
  // exactly ONE band edge: the quorum floor is the next band down, not two.
  assert.equal(mplus.tier, "A", "a ≥3-creator panel may move the letter one band");
  assert.equal(mplus.score, 83);
  assert.match(mplus.basis, /expert quorum \(3 creators\) moved the letter S→A/);
});

test("projectionFor: a cell the expert lane moved can never read prior-only", () => {
  // The exact v7 defect: no testing, no dummy, no PTR list, an UNDATED verdict — and an
  // expert adjustment applied anyway. Five real cells published "prior-only" (defined as
  // "no PTR evidence") with a score that differed from the prior. The lane that moved
  // the number counts as the evidence it is.
  const spec = {
    class: "X", spec: "E", role: "Healer",
    consensus: { raid: { score: 90 } },
    ptr: { verdict: "Positive" }, // undated → no shift; present → the adjust path
    outlook: { direction: "up", source: "verdict", buffs: 0, nerfs: 0, builds: 1 }
  };
  const p = projectionFor(spec, "raid", PROJ_SCALES, [], [], [TK("a", "nerf"), TK("b", "nerf")]);
  if (!CYCLE_OPEN) {
    // Closed lane: NOTHING was consulted (the undated verdict is refused, the takes are
    // unreadable), so this really is the prior — and "prior-only" is then the honest tag.
    assert.equal(p.score, p.parts.prior);
    assert.equal(p.confidence, "prior-only");
    assert.equal(p.parts.signals, 0);
    return;
  }
  assert.notEqual(p.score, p.parts.prior, "the panel moved the score");
  assert.equal(p.confidence, "low", "…so the tag says evidence exists, not prior-only");
  assert.equal(p.parts.signals, 1);
});

test("projectionFor: when the expert panel drives, it is one signal, not two", () => {
  // The panel filling the direction must not count under both the outlook slot and the
  // expert slot — that would let one lane vouch for itself twice.
  const spec = {
    class: "X", spec: "E", role: "Healer",
    consensus: { raid: { score: 60 } },
    outlook: { direction: "up", source: "expert", buffs: 0, nerfs: 0, builds: 1 }
  };
  const driven = projectionFor(spec, "raid", PROJ_SCALES, [], [],
    [TK("a", "buff"), TK("b", "buff")]);
  assert.equal(driven.parts.signals, 1);
  if (CYCLE_OPEN) assert.match(driven.basis, /expert panel/);
  else {
    // Closed lane: the one signal is the (flat) tally outlook, not a panel — the panel
    // cannot drive, and the basis must not claim it did.
    assert.match(driven.basis, /outlook 0/);
    assert.doesNotMatch(driven.basis, /expert panel/);
  }
});

test("dummyDomeScores: a thin cut leaves everyone else's denominator", () => {
  const mk = (spec, targets, thinAt1 = false) => ({ class: "T", spec, role: "DPS",
    ptrDummy: { targets },
    metrics: thinAt1 ? [{ name: dummyRowName(1), n: 3 }] : [] });
  const specs = [
    mk("A", { "1": 300, "2": 300, "3": 300 }),
    mk("B", { "1": 200, "2": 200, "3": 200 }),
    mk("C", { "1": 100, "2": 100, "3": 100 }),
    mk("D", { "1": 50,  "2": 150, "3": 150 }, true), // thin at 1T, far below the field
    mk("E", { "1": 999, "2": 250, "3": 250 }, true)  // thin at 1T, above the whole field
  ];
  dummyDomeScores(specs);
  const [, , C, D, E] = specs;
  // v7 kept D's two-parse 50 in the field, so C read 33rd percentile at 1T instead of
  // last. The clean field's bottom must sit at 0 with no thin outlier beneath it.
  assert.equal(C.ptrDummy.perCount["1"], 0, "the clean bottom sits at the bottom");
  // The thin cuts themselves still display, judged against the clean field…
  assert.equal(D.ptrDummy.perCount["1"], 0);
  assert.deepEqual(D.ptrDummy.coverage.thin, [1]);
  // …and a thin value above the whole clean field maps to 100, never past it (it is not
  // a member of the field it is compared against).
  assert.equal(E.ptrDummy.perCount["1"], 100);
});

/* ---------- v9 (owner reweight): quorum band-crossing boundaries ---------- */

test("expert quorum: three shrunk creators may cross ONE band edge — never two, and two creators never cross", () => {
  // NUDGE_SCALES bands: S 88 / A+ 74 / A 58 / B 40 / C 0. Evidence 86 sits in A+.
  const spec = { class: "X", spec: "E", role: "Healer", consensus: { raid: { score: 86 } },
    outlook: { direction: "flat", source: "verdict", buffs: 0, nerfs: 0, builds: 1 },
    ptr: { verdict: "Mixed", asOf: "2026-07-01" } };
  // These fixtures are healer-raid with no metrics and no sources, i.e. no PTR empirical
  // term and no PTR list — the v10 case where the expert ceiling doubles to ±12. The
  // band discipline asserted below is unchanged; only the reach of the term grew.
  // NOTE (v11): healers and tanks no longer need a quorum to cross an edge, so the
  // "two creators stay within-tier" property below holds for them only because the
  // arithmetic does not reach the edge. The rule itself is asserted per-role in
  // "expert quorum is role-scoped" further down; do not read this block as the guarantee.
  // Two creators, unanimous: shrunk −.5 → adj −6 → 80, inside A+ — no quorum, floor 74 anyway.
  const duo = projectionFor(spec, "raid", NUDGE_SCALES, [], [], [TK("a", "nerf"), TK("b", "nerf")]);
  const low = { ...spec, consensus: { raid: { score: 75 } } };
  const octet = ["a","b","c","d","e","f","g","h"].map(c => TK(c, "nerf"));
  const crossed = projectionFor(low, "raid", NUDGE_SCALES, [], [], octet);
  const floorSpec = { ...spec, consensus: { raid: { score: 74 } } };
  const clamped = projectionFor(floorSpec, "raid", NUDGE_SCALES, [], [], octet);
  if (!CYCLE_OPEN) {
    // Closed lane: no panel of any size exists, so no adjustment and no crossing —
    // every score IS its evidence score and every letter holds.
    assert.equal(duo.score, 86);
    assert.equal(duo.tier, "A+");
    assert.equal(crossed.score, 75);
    assert.equal(crossed.tier, "A+");
    assert.doesNotMatch(crossed.basis, /expert quorum/);
    assert.equal(clamped.score, 74);
    return;
  }
  assert.equal(duo.tier, "A+", "two voices stay within-tier by construction");
  assert.equal(duo.score, 80);
  // Eight unanimous nerf creators: shrunk −.8 → adj −10. From 75 (A+ floor 74) that is
  // 65 → A. One edge, disclosed.
  assert.equal(crossed.tier, "A", "quorum crosses the A+/A edge");
  assert.equal(crossed.score, 65);
  assert.match(crossed.basis, /expert quorum \(8 creators\) moved the letter A\+→A/);
  // The SAME panel from a score just above a floor cannot skip TWO bands: 74 − 5 = 69
  // would land in A regardless, but a hypothetical bigger adj is clamped at the band
  // below's floor (58), never into B.
  assert.equal(clamped.tier, "A", "one edge at most");
  assert.ok(clamped.score >= 58, "clamped inside the adjacent band, never beyond it");
});

test("expert quorum: the meta nudge stays inside the band the expert term chose", () => {
  // Evidence 75 (A+), quorum panel drags to 65 (A, ceiling 73 — v10 cap ±12, see above).
  // A corroborated +3 nudge then applies WITHIN A: 68, not back across the edge into A+.
  const spec = { class: "X", spec: "E", role: "Healer", consensus: { raid: { score: 75 } },
    outlook: { direction: "flat", source: "verdict", buffs: 0, nerfs: 0, builds: 1 },
    ptr: { verdict: "Mixed", asOf: "2026-07-01" } };
  const octet = ["a","b","c","d","e","f","g","h"].map(c => TK(c, "nerf"));
  const notes = [
    { class: "X", spec: "E", creator: "gc1", sentiment: "positive", date: "2026-07-30", bracket: "both" },
    { class: "X", spec: "E", creator: "gc2", sentiment: "positive", date: "2026-07-29", bracket: "both" }
  ];
  const p = projectionFor(spec, "raid", NUDGE_SCALES, notes, [], octet);
  if (CYCLE_OPEN) {
    assert.equal(p.tier, "A");
    assert.equal(p.score, 68, "nudge applies inside A, never re-crosses the edge");
  } else {
    // Closed lane: no panel drags the score, so the evidence stays in A+ and the same
    // corroborated nudge applies inside THAT band instead — the sequencing rule holds
    // whichever band the expert term did (or could not) choose.
    assert.equal(p.tier, "A+");
    assert.equal(p.score, 78, "nudge applies inside the evidence band when no panel moved it");
  }
});

/* v11 (2026-08-07, Riley): the quorum requirement is REMOVED for healers and tanks, so a
   single creator may move their published letter; DPS still needs EXPERT_QUORUM. This is a
   deliberate reversal of the v6 single-source bound in that scope — the roles whose raid
   cells hold no PTR empirical evidence at all, where specialists are the only 12.1-aware
   input and the quorum bound meant it could never reach the letter. Pinned per-role here
   because the older quorum test uses healer fixtures and can no longer carry the rule. */
test("expert quorum is role-scoped: one creator moves a healer/tank letter, never a DPS one", () => {
  // Evidence 75 sits just above the A+ floor (74). A single creator shrinks to ±.333,
  // so the v10 ceiling asks for round(12 × .333) = 4 — enough to cross into A at 71.
  const base = { class: "X", spec: "E", consensus: { raid: { score: 75 } },
    outlook: { direction: "flat", source: "verdict", buffs: 0, nerfs: 0, builds: 1 },
    ptr: { verdict: "Mixed", asOf: "2026-07-01" } };
  const solo = [TK("only-voice", "nerf")];

  if (!CYCLE_OPEN) {
    // Closed lane: the v11 exception has nothing to except — no role hears a take, so
    // every letter holds on its evidence. The per-role rule is dormant, not repealed;
    // it re-arms with the 12.2 marker.
    for (const role of ["Healer", "Tank", "DPS"]) {
      const p = projectionFor({ ...base, role }, "raid", NUDGE_SCALES, [], [], solo);
      assert.equal(p.parts.expertCreators, null, `${role}: no readable take, no panel`);
      assert.equal(p.parts.expertQuorum, false);
      assert.equal(p.tier, "A+", `${role}: the evidence letter holds`);
      assert.equal(p.score, 75);
    }
    return;
  }

  for (const role of ["Healer", "Tank"]) {
    const p = projectionFor({ ...base, role }, "raid", NUDGE_SCALES, [], [], solo);
    assert.equal(p.parts.expertCreators, 1);
    assert.equal(p.parts.expertQuorum, true, `${role}: one creator now counts as quorum`);
    assert.equal(p.tier, "A", `${role}: a lone specialist may move the letter`);
    assert.ok(p.score >= 58, `${role}: still clamped inside the ADJACENT band, never two`);
  }

  // DPS is untouched: same panel, same numbers, but the letter must hold.
  const dps = projectionFor({ ...base, role: "DPS" }, "raid", NUDGE_SCALES, [], [], solo);
  assert.equal(dps.parts.expertCreators, 1);
  assert.equal(dps.parts.expertQuorum, false, "DPS still requires EXPERT_QUORUM creators");
  assert.equal(dps.tier, "A+", "one DPS voice cannot move a published letter");
});

/* ---- the frozen-forecast render lane (DECISION 2, 2026-08-12) --------------------- */

test("frozenForecastActive: inert pre-flip, active in the grading window, stands down for the next cycle", async () => {
  const { frozenForecastActive } = await import("../src/render.mjs");
  const artifact = { kind: "frozen-forecast", phase: "12.1-ptr", date: "2026-08-11", cells: {} };

  // pre-flip: the running phase is still the artifact's phase — live machinery renders
  for (const ptr of [{ marker: "12.1 PTR", label: "12.1 PTR" }, { marker: "12.1 PTR" }])
    assert.equal(frozenForecastActive(artifact, { snapshotPhase: "12.1-ptr", ptr }), false);
  // launch week (owner decision 2026-12-25): the label says the patch is out, the season has not switched
  assert.equal(frozenForecastActive(artifact, { snapshotPhase: "12.1-ptr", ptr: { marker: "12.1 PTR", label: "12.1" } }), true);
  assert.equal(frozenForecastActive(artifact, { snapshotPhase: "12.2-ptr", ptr: { marker: "12.2 PTR", label: "12.2" } }), false, "a missed freeze never brings back the last cycle's");
  // post-flip grading window: phase moved on, no new PTR cycle — the artifact IS the column
  assert.equal(frozenForecastActive(artifact, { snapshotPhase: "12.1-s2", ptr: null }), true);
  // next cycle opens: a 12.2 PTR exists, so live projections return — without this the
  // 12.2 freeze would capture the OLD artifact's cells instead of the live forecasts
  assert.equal(frozenForecastActive(artifact, { snapshotPhase: "12.1-s2", ptr: { marker: "12.2 PTR", label: "12.2 PTR" } }), false);
  // never on garbage
  assert.equal(frozenForecastActive(null, { snapshotPhase: "12.1-s2", ptr: null }), false);
  assert.equal(frozenForecastActive({ kind: "snapshot", phase: "12.1-ptr" }, { snapshotPhase: "12.1-s2", ptr: null }), false);
});

test("applyFrozenForecast substitutes wholesale, stamps provenance, and never invents a forecast", async () => {
  const { applyFrozenForecast } = await import("../src/render.mjs");
  const artifact = { kind: "frozen-forecast", phase: "12.1-ptr", date: "2026-08-11", cells: {
    "Rogue|Outlaw": {
      raid: { tier: "A", score: 70, confidence: "medium", basis: "prior .55 · testing .45" },
      mplus: null
    }
  } };
  const specs = [
    { class: "Rogue", spec: "Outlaw",
      projection: { raid: { tier: "S", score: 95, basis: "live recomputation" }, mplus: { tier: "S", score: 95 } },
      projMovement: { raid: { dir: 1 } } },
    { class: "Mage", spec: "Fire",
      projection: { raid: { tier: "B", score: 50 }, mplus: { tier: "B", score: 50 } } },
  ];
  applyFrozenForecast(specs, artifact);

  // the covered spec renders the DECLARED cell, not the recomputation
  assert.equal(specs[0].projection.raid.tier, "A");
  assert.equal(specs[0].projection.raid.score, 70);
  assert.equal(specs[0].projection.raid.frozen, true);
  assert.match(specs[0].projection.raid.basis, /^Saved on 2026-08-11, before release — /);
  assert.match(specs[0].projection.raid.basis, /prior \.55/); // the original basis survives as the tail
  // a bracket the artifact declined stays declined — no fresh number invented
  assert.equal(specs[0].projection.mplus, null);
  // a spec absent from the artifact loses its forecast entirely rather than showing a live one
  assert.equal(specs[1].projection, null);
  // movement of a frozen record is a category error
  assert.equal("projMovement" in specs[0], false);
});

/* ── Invariants that shipped with no test, added by the 2026-08-14 audit ──────────────
   Both were fixes whose whole point is that they change published numbers, yet reverting
   either kept the suite green. Appended at the END of this file on purpose: the pre-staged
   flip patch (docs/s2-flip-test-patch.diff) carries hunks through ~:1598 and inserting near
   them breaks `git apply`. Keep new tests down here. */

test("empiricalAnchors is load-bearing: the v12 percentile recentring cannot be silently dropped", async () => {
  const { empiricalAnchors, projectionFor } = await import("../src/render.mjs");
  const { loadData } = await import("../src/validate.mjs");
  const { buildPayload } = await import("../src/render.mjs");
  const path = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = path.default.resolve(path.default.dirname(fileURLToPath(import.meta.url)), "..");

  const data = await loadData(root);
  const payload = buildPayload(data);
  const anchors = empiricalAnchors(payload.specs);

  // 1. The anchor IS the bracket's live consensus mean — derived per build, never a constant.
  for (const bracket of ["raid", "mplus"]) {
    const scores = payload.specs.map(s => s.consensus?.[bracket]?.score).filter(v => v != null);
    if (!scores.length) { assert.equal(anchors[bracket], null); continue; }
    const mean = scores.reduce((a, c) => a + c, 0) / scores.length;
    assert.ok(Math.abs(anchors[bracket] - mean) < 1e-9, `${bracket} anchor must equal the consensus mean`);
  }
  // 2. Non-vacuity: rankPct's mean is 50 by construction, so an anchor AT 50 would make the shift a
  //    no-op. The whole v12 finding was that it is not 50. The day's letters set it, so a mean near 50
  //    is a day this test can prove nothing, never a failure (2026-12-26).
  const shifts = Object.values(anchors).some(a => a != null && Math.abs(a - 50) > 2);

  // 3. The plumbing is real: dropping the anchor must move published scores. This is what
  //    reverting the fix looks like, and before this test it moved 39 scores in silence.
  const metaNotes = data.creatorTakes?.metaNotes ?? [];
  const takes = data.creatorTakes?.takes ?? [];
  const averages = Object.fromEntries(["DPS", "Healer", "Tank"].map(role => [role, empiricalAnchors(payload.specs.filter(s => s.role === role))]));
  const published = (spec, bracket, anchor) => projectionFor(spec, bracket, data.scales, metaNotes, data.sources, takes, anchor,
    MODEL_SCOPE, PROJECTION_MODELS[PROJECTION_VERSION], averages[spec.role][bracket]);
  let changed = 0, withPercentile = 0;
  for (const spec of payload.specs) {
    for (const bracket of ["raid", "mplus"]) {
      const withAnchor = published(spec, bracket, anchors[bracket]);
      const without = published(spec, bracket, null);
      if (withAnchor?.score !== without?.score) changed++;
      if (withAnchor?.parts?.testing != null) withPercentile++;
    }
  }
  /* Only meaningful while a PTR cycle is open. The anchor recentres the PTR EMPIRICAL
     percentile term, and at the phase flip those series retire with PHASES.ptr — so
     post-flip there is legitimately nothing to shift and `changed` is 0. Verified in the
     2026-08-14 flip dry run, where an unguarded version of this assertion was one of five
     reds at the flip state. Guard, don't weaken: while a cycle IS open this must hold. */
  /* Assertions 3 and 4 are only meaningful while a PTR cycle is open. The anchor recentres
     the PTR EMPIRICAL percentile term, and at the phase flip those series retire with
     PHASES.ptr — so post-flip there is legitimately nothing to shift (`changed` is 0) and
     the published projection comes from the frozen artifact rather than this computation.
     Verified in the 2026-08-14 flip dry run, where an unguarded version of this was one of
     five reds at the flip state. Guard, don't weaken: while a cycle IS open, both must hold. */
  const { PHASES } = await import("../src/normalize.mjs");
  if (PHASES.ptr && shifts) {
    /* A cycle that has just opened holds no testing series yet (they are keyed by its
       marker), so there is no percentile to recentre and nothing may move. The assertion
       re-arms on the first cell that carries one (2026-12-01). */
    if (withPercentile === 0) {
      assert.equal(changed, 0, "no cell carries a percentile term, yet removing the anchor moved a score");
    } else {
      assert.ok(changed > 0, "removing the anchor changed no projection score — the recentring is not wired in");
    }

    /* 4. And the BUILT payload must be the anchored computation, not the unanchored one.
       Without this, a revert that leaves projectionFor intact but makes projections() pass
       null would still satisfy assertion 3 — the plumbing test would pass while every
       published number silently reverted to the v11 values. */
    let matchesAnchored = 0, matchesUnanchored = 0;
    for (const spec of payload.specs) {
      for (const bracket of ["raid", "mplus"]) {
        const built = spec.projection?.[bracket]?.score;
        if (built == null) continue;
        const anchored = published(spec, bracket, anchors[bracket])?.score;
        const unanchored = published(spec, bracket, null)?.score;
        if (built === anchored) matchesAnchored++;
        if (anchored !== unanchored && built === unanchored) matchesUnanchored++;
      }
    }
    assert.ok(matchesAnchored > 0, "no published projection matched the anchored computation");
    assert.equal(matchesUnanchored, 0,
      "a published projection matched the UNANCHORED value — projections() is not passing the anchor through");
  }
});

test("the outlook tally excludes kind:\"patch-notes\" — the launch notes must not vote", () => {
  const spec = { class: "Priest", spec: "Holy", ptr: null };
  const build = {
    date: "2026-07-14", forumPostNumber: 14, specsAffected: ["Holy Priest"],
    highlights: ["Holy Priest Heal healing increased by 20%."],
  };
  /* One paragraph restating the patch — the real shape. Counting it would both double-count
     the build above and, as measured on the real Holy Priest line, classify as a NERF off the
     mana clause while the spec was buffed. */
  const notes = {
    date: "2026-08-11", kind: "patch-notes", forumPostNumber: 20, specsAffected: ["Holy Priest"],
    highlights: ["Holy Priest All healing increased by 16% and mana costs reduced by 30%."],
  };

  const buildOnly = outlookFor(spec, { builds: [build] });
  const withNotes = outlookFor(spec, { builds: [notes, build] });
  assert.deepEqual(withNotes, buildOnly,
    "adding a patch-notes entry changed the outlook — it must be excluded from the tally");

  // And a patch-notes entry ALONE leaves the tally with nothing to count.
  const notesOnly = outlookFor(spec, { builds: [notes] });
  assert.notEqual(notesOnly?.direction, "up",
    "patch notes alone must not produce a tuning direction");
});

test("buildRealmOf: an explicit realm wins; otherwise build → ptr and anything else → live", () => {
  assert.deepEqual([...BUILD_REALMS], ["live", "ptr"]);
  assert.equal(buildRealmOf({}), "ptr");
  assert.equal(buildRealmOf({ kind: "build" }), "ptr");
  assert.equal(buildRealmOf({ kind: "hotfix" }), "live");
  assert.equal(buildRealmOf({ kind: "patch-notes" }), "live");
  // the two misfiling shapes the explicit field exists for
  assert.equal(buildRealmOf({ kind: "build", realm: "live" }), "live");
  assert.equal(buildRealmOf({ kind: "hotfix", realm: "ptr" }), "ptr");
});

test("feedEntryLabel names an entry by kind AND realm", () => {
  assert.equal(feedEntryLabel({ kind: "build" }), "PTR development notes");
  assert.equal(feedEntryLabel({ kind: "build", realm: "live" }), "live class tuning");
  assert.equal(feedEntryLabel({ kind: "hotfix" }), "live hotfix");
  assert.equal(feedEntryLabel({ kind: "hotfix", realm: "ptr" }), "PTR hotfix");
  assert.equal(feedEntryLabel({ kind: "patch-notes", patch: "12.1" }), "official 12.1 patch notes");
  assert.equal(feedEntryLabel({ kind: "patch-notes" }), "official patch notes");
});

test("comparePatchVersions orders dotted versions numerically, not as strings", () => {
  assert.equal(comparePatchVersions("12.1", "12.1"), 0);
  assert.equal(comparePatchVersions("12.1", "12.1.0"), 0);
  assert.equal(comparePatchVersions("12.1", "12.1.5"), -1);
  assert.equal(comparePatchVersions("12.1.5", "12.1"), 1);
  assert.equal(comparePatchVersions("12.10", "12.9"), 1, "a string compare gets this one wrong");
  assert.equal(comparePatchVersions("12.1.5", "12.2"), -1);
  assert.ok(PATCH_VERSION.test("12.1") && PATCH_VERSION.test("12.1.5"));
  assert.ok(!PATCH_VERSION.test("12") && !PATCH_VERSION.test("Patch 12.1") && !PATCH_VERSION.test("12.1a"));
});

test("specBuildChanges carries realm (explicit or kind default) and patch through to the drawer", () => {
  const spec = { class: "Shaman", spec: "Elemental" };
  const line = "Elemental Shaman Lava Burst damage increased by 5%.";
  const feed = { builds: [
    { date: "2026-09-18", kind: "build", realm: "live", forumUrl: "https://example.com/t/2/1", specsAffected: ["Elemental Shaman"], highlights: [line] },
    { date: "2026-08-06", kind: "patch-notes", patch: "12.1", forumUrl: "https://example.com/t/3/1", specsAffected: ["Elemental Shaman"], highlights: [line] },
    { date: "2026-07-31", kind: "hotfix", realm: "ptr", wowheadUrl: "https://www.wowhead.com/news=1", specsAffected: ["Elemental Shaman"], highlights: [line] },
    { date: "2026-07-14", forumPostNumber: 14, forumUrl: "https://example.com/t/1/14", specsAffected: ["Elemental Shaman"], highlights: [line] },
    { date: "2026-09-24", kind: "hotfix", wowheadUrl: "https://www.wowhead.com/news=2", specsAffected: ["Elemental Shaman"], highlights: [line] },
  ] };
  const out = specBuildChanges(spec, feed);
  assert.deepEqual(out.map(b => [b.date, b.kind, b.realm, b.patch]), [
    ["2026-09-18", "build", "live", undefined],
    ["2026-08-06", "patch-notes", "live", "12.1"],
    ["2026-07-31", "hotfix", "ptr", undefined],
    ["2026-07-14", "build", "ptr", undefined],
    ["2026-09-24", "hotfix", "live", undefined],
  ]);
  // patch is only present when the entry records one — no invented key
  assert.ok(!("patch" in out[0]));
});

test("realm is presentation only: the outlook tally is unchanged by it", () => {
  const spec = { class: "Priest", spec: "Holy", ptr: null };
  const entries = [
    { date: "2026-09-18", kind: "build", forumUrl: "https://example.com/t/2/1", specsAffected: ["Holy Priest"], highlights: ["Holy Priest Heal healing increased by 20%."] },
    { date: "2026-07-16", kind: "hotfix", wowheadUrl: "https://www.wowhead.com/news=1", specsAffected: ["Holy Priest"], highlights: ["Holy Priest Renew healing increased by 10%."] },
  ];
  const before = outlookFor(spec, { builds: entries });
  const after = outlookFor(spec, { builds: [{ ...entries[0], realm: "live" }, { ...entries[1], realm: "ptr" }] });
  assert.deepEqual(after, before);
});

/* retainedRatings (audit 2026-10-04, F13): the older lists the page names above the grid,
   with each one's share of the consensus. Three specs, one per role, so a role-scoped page
   reaches exactly one of them. A "~" marks a frozen-lane contributor. */
const RETAINED_PHASES = { liveSeason: "s2", liveSince: "2026-08-18" };
const perSourceOf = ids => ({ perSource: ids.map(id => id.startsWith("~") ? { source: id.slice(1), lane: "frozen" } : { source: id }) });
const roleTrio = ids => ["DPS", "Healer", "Tank"].map(role =>
  ({ class: "C", spec: role, role, consensus: { raid: perSourceOf(ids), mplus: perSourceOf(ids) } }));
const listPage = (bracket, role, snapshot, extra = {}) =>
  ({ bracket, role, url: `https://example.com/${bracket}/${role}`, snapshot, seasonVerified: "s2", ...extra });
const tierList = (id, ...pages) => ({ id, name: id.toUpperCase(), kind: "tier-list", pages });

test("retainedRatings: a list the last refresh could not re-read is named with its share of every mean", () => {
  const specs = roleTrio(["a", "b", "c", "d"]);
  const sources = [
    tierList("a", listPage("raid", "All", "2026-10-06"), listPage("mplus", "All", "2026-10-06")),
    tierList("d", listPage("raid", "All", "2026-08-25"), listPage("mplus", "All", "2026-08-25")),
  ];
  const all = { cells: 3, of: 3, minShare: 0.25, maxShare: 0.25 };
  assert.deepEqual(retainedRatings(specs, sources, "2026-10-06", RETAINED_PHASES), [
    { source: "d", name: "D", kind: "verified", dates: ["2026-08-25"], brackets: { raid: all, mplus: all } },
  ]);
  // by default "older" means older than the newest snapshot in the registry
  assert.deepEqual(retainedRatings(specs, sources, undefined, RETAINED_PHASES),
    retainedRatings(specs, sources, "2026-10-06", RETAINED_PHASES));
});

test("retainedRatings: a list dated before the live season opened is a pre-season read, scoped to its page", () => {
  const specs = roleTrio(["a", "b", "c", "d"]);
  const sources = [
    // Method's shape on 2026-10-06: the raid list self-dated before launch, the M+ list rebuilt since
    tierList("b", listPage("raid", "All", "2026-10-06", { published: "2026-08-10" }),
      listPage("mplus", "All", "2026-10-06", { published: "2026-10-05" })),
    // one role's page is old and another's is not: only the old page's cells count
    tierList("c", listPage("raid", "DPS", "2026-10-06", { published: "2026-09-01" }),
      listPage("raid", "Tank", "2026-10-06", { published: "2026-08-12" })),
  ];
  assert.deepEqual(retainedRatings(specs, sources, "2026-10-06", RETAINED_PHASES), [
    { source: "b", name: "B", kind: "published", dates: ["2026-08-10"],
      brackets: { raid: { cells: 3, of: 3, minShare: 0.25, maxShare: 0.25 } } },
    { source: "c", name: "C", kind: "published", dates: ["2026-08-12"],
      brackets: { raid: { cells: 1, of: 3, minShare: 0.25, maxShare: 0.25 } } },
  ]);
});

test("retainedRatings: a share counts the frozen lane, and only pages behind a live-lane letter are named", () => {
  const specs = roleTrio(["a", "b", "d", "~e"]);
  specs[2].consensus.raid = perSourceOf(["a", "b", "d"]); // the Tank raid mean averages three lists
  const sources = [
    // an old ancillary page feeds no letter, so it explains nothing
    tierList("a", listPage("raid", "All", "2026-10-06"), listPage("raid", "All", "2026-08-01", { ancillary: true }),
      listPage("mplus", "All", "2026-10-06")),
    tierList("d", listPage("raid", "All", "2026-08-25"), listPage("mplus", "All", "2026-10-06")),
    // e reaches the means only through the frozen lane, which has its own disclosure
    tierList("e", listPage("raid", "All", "2026-08-01"), listPage("mplus", "All", "2026-08-01")),
    // f describes another season, so no live mean carries it
    tierList("f", listPage("raid", "All", "2026-08-01", { seasonVerified: "s1" })),
  ];
  assert.deepEqual(retainedRatings(specs, sources, "2026-10-06", RETAINED_PHASES), [
    { source: "d", name: "D", kind: "verified", dates: ["2026-08-25"],
      brackets: { raid: { cells: 3, of: 3, minShare: 0.25, maxShare: 1 / 3 } } },
  ]);
  // with no newest snapshot and no season start, nothing can be called old
  assert.deepEqual(retainedRatings(specs, sources, null, { liveSeason: "s2", liveSince: null }), []);
});

test("retainedRatings: a page never season-checked feeds the mean, so it is named like any other", () => {
  // consensusFor reads an absent seasonVerified as current; a filter on the field here
  // would leave this list's letters in every mean and off the note
  const specs = roleTrio(["a", "g"]);
  const unchecked = { seasonVerified: undefined };
  const sources = [
    tierList("a", listPage("raid", "All", "2026-10-06"), listPage("mplus", "All", "2026-10-06")),
    tierList("g", listPage("raid", "All", "2026-09-01", unchecked), listPage("mplus", "All", "2026-10-06", unchecked)),
  ];
  assert.deepEqual(retainedRatings(specs, sources, "2026-10-06", RETAINED_PHASES), [
    { source: "g", name: "G", kind: "verified", dates: ["2026-09-01"],
      brackets: { raid: { cells: 3, of: 3, minShare: 0.5, maxShare: 0.5 } } },
  ]);
});

/* ---- the open cycle's evidence window (2026-12-01, audit 2026-10-04 F8) -------------
   Opening a cycle used to re-arm the forecast on the previous cycle's evidence. Each lane
   now answers to the cycle that is open. These tests pass their scope explicitly, so they
   say the same thing whether or not PHASES.ptr is set. */
const CYCLE_122 = { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" };
const OPEN_122 = forecastScope({ ...PHASES, ptr: CYCLE_122 });
const NO_SINCE_122 = forecastScope({ ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2 PTR" } });
const CLOSED_SCOPE = forecastScope({ ...PHASES, ptr: null });

test("the series-name contract: one marker spells every PTR series", () => {
  const n = ptrMetricNamesFor("12.1 PTR");
  assert.equal(n.raidTestingScore.DPS, "12.1 PTR raid testing score (normalized)");
  assert.equal(n.raidTestingScore.Healer, n.raidTestingScore.DPS, "one raid series, all roles");
  assert.equal(n.mplusTesting.DPS, "Median rDPS (12.1 PTR M+ testing)");
  assert.equal(n.mplusTesting.Tank, "Median rDPS (12.1 PTR M+ testing, tank)");
  assert.equal(n.mplusTesting.Healer, "Median HPS (12.1 PTR M+ testing)");
  assert.equal(n.dummy1T.DPS, "Median raw DPS (12.1 PTR Dummy Dome, 1T)");
  assert.equal(ptrMetricNamesFor("12.2 PTR").raidTestingScore.Tank, "12.2 PTR raid testing score (normalized)");
  assert.equal(ptrMetricNamesFor(null), null, "no marker, no keys");
});

test("forecastScope: closed reads the stored cycle's series and filters nothing; open reads its own cycle", () => {
  assert.deepEqual(CLOSED_SCOPE,
    { marker: null, cycle: null, names: null, storedMarker: `${PHASES.liveLabel} PTR` });
  assert.equal(OPEN_122.marker, "12.2 PTR");
  assert.deepEqual(OPEN_122.cycle, { marker: "12.2 PTR", patch: "12.2", since: "2026-12-03" });
  assert.equal(OPEN_122.storedMarker, "12.2 PTR", "an open cycle looks up its own series");
  assert.equal(OPEN_122.names.mplusTesting.DPS, "Median DPS (12.2 PTR M+ testing)");
  // the label drops " PTR" at launch; the cycle is still the same patch
  assert.equal(forecastScope({ ...PHASES, ptr: { ...CYCLE_122, label: "12.2" } }).cycle.patch, "12.2");
  // a cycle with no recorded start has no window anything can be shown to fall inside
  assert.equal(NO_SINCE_122.cycle.since, null);
});

const WINDOW_BUILDS = { builds: [
  { date: "2026-12-04", kind: "build", realm: "ptr", patch: "12.2", forumPostNumber: 2,
    specsAffected: ["Arms Warrior"], highlights: ["Arms Warrior Mortal Strike damage increased by 10%."] },
  // a PTR build of another patch that happens to fall inside the window
  { date: "2026-12-05", kind: "build", realm: "ptr", patch: "12.1.7", forumPostNumber: 9,
    specsAffected: ["Arms Warrior"], highlights: ["Arms Warrior Slam damage reduced by 5%."] },
  // live Season 2 tuning: real, but not about the coming patch
  { date: "2026-12-04", kind: "build", realm: "live", forumPostNumber: 5,
    specsAffected: ["Arms Warrior"], highlights: ["Arms Warrior Execute damage reduced by 8%."] },
  // the closed cycle's PTR builds: kind default realm, no patch recorded
  { date: "2026-07-01", forumPostNumber: 4,
    specsAffected: ["Arms Warrior"], highlights: ["Arms Warrior Overpower damage reduced by 10%."] },
  { date: "2026-08-07", kind: "patch-notes", patch: "12.1",
    specsAffected: ["Arms Warrior"], highlights: ["Arms Warrior Mortal Strike damage increased by 4%."] }
] };
const ARMS = extra => ({ class: "Warrior", spec: "Arms", role: "DPS", ...extra });

// Small historical fixtures so the 12.2 regressions remain testable as the feed grows.
const opinion = (spec, creator, extra = {}) => ({
  class: spec.class, spec: spec.spec, creator, sentiment: "buff", bracket: "raid",
  date: "2026-12-10", patchContext: "12.2 PTR", ...extra
});
const cyclePost = (name, line, date = "2026-12-10") => ({
  kind: "build", realm: "ptr", patch: "12.2", date, specsAffected: [name], highlights: [`${name} — ${line}`]
});

test("v15 uses the same three distinct DPS votes per bracket with and without a writeup", () => {
  const feed = { builds: [cyclePost("Arms Warrior", "Season 3 class set (new design): damage increased by 15%.")] };
  const base = ARMS({ consensus: { raid: { score: 72 }, mplus: { score: 72 } } });
  const read = (takes, extra = {}) => {
    const s = { ...base, ...extra };
    s.outlook = outlookForScoped(s, feed, takes, OPEN_122);
    projections([s], NUDGE_SCALES, { takes }, [], OPEN_122);
    return s;
  };
  const a = opinion(base, "a"), b = opinion(base, "b"), c = opinion(base, "c");
  for (const ptr of [null, { asOf: "2026-12-10", verdict: "Mixed" }]) {
    for (const panel of [[a], [a, b], [a, b, a], [a, b, { ...c, bracket: "mplus" }],
      [a, b, { ...c, sentiment: "neutral" }], [a, b, { ...c, superseded: true }]]) {
      const { outlook, rivalProjection: { raid } } = read(panel, { ptr });
      assert.equal(outlook.direction, "flat");
      assert.equal(raid.parts.expertQuorum, false);
      assert.equal(raid.parts.shift, 0);
      assert.deepEqual([raid.tier, raid.score], ["A", 73], "the adjustment stops at the edge");
      assert.match(raid.basis, /within-tier only/);
    }
    const s = read([a, b, c], { ptr });
    assert.equal(s.outlook.direction, ptr ? "flat" : "up");
    assert.equal(s.rivalProjection.raid.parts.expertQuorum, true);
    assert.equal(s.rivalProjection.raid.tier, "A+");
    assert.equal(s.rivalProjection.mplus.tier, "A", "a raid panel cannot set M+ direction");
  }
  for (const role of ["Healer", "Tank"]) {
    const s = read([a], { role });
    assert.equal(s.outlook.source, "expert");
    assert.equal(s.rivalProjection.raid.tier, "A+", "one current non-DPS creator may cross");
  }
  const split = read([a, b, c, ...[a, b, c].map(t => ({ ...t, bracket: "mplus", sentiment: "nerf" }))]);
  assert.equal(split.outlook.source, "tally");
  assert.ok(split.rivalProjection.raid.parts.shift > 0 && split.rivalProjection.mplus.parts.shift < 0,
    "opposing qualified panels still drive their own brackets");
});

test("v15 retires views overtaken by 12.2 tuning and preserves the historical shadow", () => {
  for (const [spec, cls, role, bracket, prior, expected, line] of [
    ["Unholy", "Death Knight", "DPS", "mplus", 70, 63, "Putrefy at 50% effectiveness (was 100%)."],
    ["Subtlety", "Rogue", "DPS", "raid", 73, 69, "All damage reduced by 13%."],
    ["Restoration", "Druid", "Healer", "raid", 71, 67, "All spell and ability healing reduced by 4%."]
  ]) {
    const s = { spec, class: cls, role, consensus: { [bracket]: { score: prior } } };
    const name = `${spec} ${cls}`;
    const feed = { builds: [cyclePost(name, line)] };
    if (spec === "Unholy") feed.builds.unshift(cyclePost(name, "Area damage reduced beyond 8 targets.", "2026-12-08"));
    const takes = [opinion(s, "specialist", { bracket, date: "2026-12-09" })];
    s.outlook = outlookForScoped(s, feed, takes, OPEN_122);
    assert.equal(s.outlook.direction, "down");
    assert.equal(s.outlook.latestTuning, "2026-12-10");
    projections([s], NUDGE_SCALES, { takes }, [], OPEN_122);
    const p = s.rivalProjection[bracket], shadow = s.shadowProjection[bracket], former = s.formerProjection[bracket], now = s.projection[bracket];
    assert.deepEqual([former.parts.panelCreators, hasForecast(former, 17)], [0, false], "v17 drops the overtaken view too, and then has nothing to print");
    assert.match(former.basis, /opinions before 2026-12-10 excluded/);
    assert.deepEqual([now.parts.aged, hasForecast(now)], [1, true], "the published model counts it as half a voice instead");
    assert.match(now.basis, /one read is from before the 2026-12-10 tuning and counts for less/);
    assert.deepEqual([p.tier, p.score, p.parts.expertCreators], ["A", expected, null]);
    assert.match(p.basis, /opinions before 2026-12-10 excluded/);
    assert.deepEqual([shadow.tier, shadow.score], ["A+", prior + 4]);
    assert.equal(takes[0].date, "2026-12-09");
  }
});

test("v15 uses the same tuning cutoff for takes, writeups and meta notes and keeps same-day evidence", () => {
  const mixed = cyclePost("Arms Warrior", "All damage reduced by 5%; Execute damage increased by 10%.");
  const feed = { builds: [...WINDOW_BUILDS.builds, mixed,
    cyclePost("Fury Warrior", "Damage reduced by 10%.", "2026-12-11"),
    cyclePost("Arms Warrior", "Fixed an issue that increased damage.", "2026-12-12"),
    cyclePost("Arms Warrior", "Season 3 class set (new design): damage increased by 15%.", "2026-12-13")] };
  assert.equal(latestSpecTuning(ARMS(), WINDOW_BUILDS, OPEN_122), "2026-12-04");
  assert.equal(latestSpecTuning(ARMS(), feed, CLOSED_SCOPE), null);
  const cutoff = latestSpecTuning(ARMS(), feed, OPEN_122);
  assert.equal(cutoff, "2026-12-10", "mixed changes date the tuning but have no directional vote");
  for (const date of ["2026-12-09", "2026-12-10"]) {
    const current = date === cutoff;
    const s = ARMS({ ptr: { asOf: date, verdict: "Negative" }, consensus: { raid: { score: 70 } } });
    const takes = [opinion(s, "specialist", { date })];
    const metaNotes = ["first", "second"].map(creator => opinion(s, creator, { date, sentiment: "positive" }));
    assert.equal(Boolean(eligibleWriteup(s, OPEN_122, cutoff)), current);
    assert.equal(Boolean(expertRead(s, takes, "raid", OPEN_122, cutoff)), current);
    s.outlook = outlookForScoped(s, feed, takes, OPEN_122);
    assert.equal(s.outlook.direction, current ? "down" : "up");
    projections([s], NUDGE_SCALES, { takes, metaNotes }, [], OPEN_122);
    const p = s.rivalProjection.raid.parts, former = s.formerProjection.raid.parts, now = s.projection.raid.parts;
    assert.deepEqual([p.shift, p.expertCreators, p.nudgeRequested], current ? [-10, 1, 3] : [4, null, 0]);
    assert.deepEqual([former.generalCreators, former.panelCreators], current ? [2, 1] : [0, 0], "and v17 reads the same evidence");
    assert.deepEqual([now.voices, now.aged], [{ general: 2, panel: 1 }, current ? 0 : 3], "the published model hears all three on both dates, and half of each before the cutoff");
    assert.equal(s.shadowProjection.raid.parts.shift, -10);
    assert.equal(s.shadowProjection.raid.parts.nudgeRequested, 3);
  }
});

test("evidence window: the tally reads only the open cycle's PTR builds", () => {
  const closed = outlookForScoped(ARMS(), WINDOW_BUILDS, [], CLOSED_SCOPE);
  assert.deepEqual([closed.buffs, closed.nerfs, closed.direction], [1, 3, "down"],
    "between cycles every build and live entry counts, patch notes excepted");
  const open = outlookForScoped(ARMS(), WINDOW_BUILDS, [], OPEN_122);
  assert.deepEqual([open.buffs, open.nerfs, open.direction, open.builds], [1, 0, "up", 1],
    "the 12.2 PTR build is the only vote");
  // the same feed with no 12.2 entry has nothing to say about 12.2
  const none = { builds: WINDOW_BUILDS.builds.slice(1) };
  assert.equal(outlookForScoped(ARMS(), none, [], OPEN_122), null);
  // an entry is placed by its realm and patch, not by its date: no `since` is needed
  assert.equal(outlookForScoped(ARMS(), WINDOW_BUILDS, [], NO_SINCE_122).buffs, 1);
});

/* A cycle's first notes publish next season's class sets; the feed logs each verbatim after
   "Season N class set (new design):". Eclipse post 1 did, and on 2026-12-05 the tally read
   set text as buffs and lifted 7 specs' forecast letters (Frost DK's only line is its set). */
const SET_BUILDS = { builds: [
  { date: "2026-12-04", kind: "build", realm: "ptr", patch: "12.2", forumPostNumber: 6,
    specsAffected: ["Fire Mage"],
    highlights: ["Fire Mage — Midnight Season 3 4-Set Bonus: Meteor damage reduced by 50%."] },
  { date: "2026-12-03", kind: "build", realm: "ptr", patch: "12.2", forumPostNumber: 1,
    specsAffected: ["Frost Death Knight", "Arms Warrior", "Fire Mage"],
    highlights: [
      "Frost Death Knight — Season 3 class set (new design): 2-Set Bonus: Consuming Killing Machine reduces the cooldown of Empower Rune Weapon by 1.0 seconds. 4-Set Bonus: Howling Blast damage increased by 30%.",
      "Arms Warrior — Mortal Strike damage reduced by 10%. Season 3 class set (new design): 2-Set Bonus: Execute deals 30% increased damage.",
      "Fire Mage — Season 3 class set (new design): 2-Set Bonus: Meteor deals 20% increased damage."
    ] }
] };

test("the tally skips a new set's description but counts a change to a set", () => {
  const [dkLine, armsLine] = SET_BUILDS.builds[1].highlights;
  // the hazard: set text alone reads as a buff, and after the cut it says nothing
  assert.equal(classifyHighlight(dkLine), "buff");
  assert.equal(classifyHighlight(tallyText(dkLine)), null);
  assert.equal(tallyText(armsLine), "Arms Warrior — Mortal Strike damage reduced by 10%.");
  assert.equal(tallyText("Arms Warrior — Slam damage increased by 5%."), "Arms Warrior — Slam damage increased by 5%.",
    "a line with no marker is scored whole");
  const dk = outlookForScoped({ class: "Death Knight", spec: "Frost", role: "DPS" }, SET_BUILDS, [], OPEN_122);
  assert.deepEqual([dk.buffs, dk.nerfs, dk.direction], [0, 0, "flat"], "named in the notes, no tuning: flat");
  // class changes before the marker still vote
  const arms = outlookForScoped(ARMS(), SET_BUILDS, [], OPEN_122);
  assert.deepEqual([arms.buffs, arms.nerfs, arms.direction], [0, 1, "down"]);
  // a later change TO a set carries no "(new design)" marker and votes like any line
  const fire = outlookForScoped({ class: "Mage", spec: "Fire", role: "DPS" }, SET_BUILDS, [], OPEN_122);
  assert.deepEqual([fire.buffs, fire.nerfs, fire.direction], [0, 1, "down"]);
});

test("evidence window: the drawer's PTR list holds the open cycle's builds; live entries and patch notes stay", () => {
  const all = specBuildChanges(ARMS(), WINDOW_BUILDS);
  assert.equal(all.length, 5, "no cycle passed (validate.mjs's gates): every entry is read");
  const open = specBuildChanges(ARMS(), WINDOW_BUILDS, OPEN_122.cycle);
  assert.deepEqual(open.map(e => [e.date, e.realm, e.kind]), [
    ["2026-12-04", "ptr", "build"],
    ["2026-12-04", "live", "build"],
    ["2026-08-07", "live", "patch-notes"]
  ]);
});

test("evidence window: a writeup counts only when it is dated inside the open cycle", () => {
  const feed = { builds: [{ date: "2026-07-01", specsAffected: [], highlights: [] }] };
  const writeup = asOf => ARMS({ ptr: { verdict: "Positive", ...(asOf ? { asOf } : {}) } });
  for (const asOf of ["2026-08-09", null]) {
    assert.equal(outlookForScoped(writeup(asOf), feed, [], CLOSED_SCOPE).source, "verdict",
      "between cycles the stored writeup still sets the arrow");
    assert.equal(outlookForScoped(writeup(asOf), feed, [], OPEN_122), null,
      `a writeup dated ${asOf ?? "nowhere"} says nothing about 12.2`);
  }
  for (const asOf of ["2026-12-03", "2026-12-20"]) {
    const o = outlookForScoped(writeup(asOf), feed, [], OPEN_122);
    assert.deepEqual([o.direction, o.source], ["up", "verdict"], `${asOf} is inside the window`);
  }
  assert.equal(outlookForScoped(writeup("2026-12-20"), feed, [], NO_SINCE_122), null,
    "with no recorded start, nothing can be shown to belong to the cycle");

  // and so the projection, fed the arrow the same scope produced (as buildPayload feeds it)
  const cell = asOf => {
    const spec = { ...writeup(asOf), consensus: { raid: { score: 60 } } };
    const outlook = outlookForScoped(spec, feed, [], OPEN_122);
    return projectionForScoped(outlook ? { ...spec, outlook } : spec, "raid", PROJ_SCALES, [], [], [], null, OPEN_122, V15);
  };
  assert.equal(cell("2026-12-20").parts.shift, 10, "a dated verdict of this cycle earns the full shift");
  assert.equal(cell("2026-08-09").score, 60);
  assert.equal(cell("2026-08-09").parts.shift, 0);
  assert.equal(cell("2026-08-09").confidence, "prior-only");
});

test("evidence window: Dummy Dome rows of a closed cycle are neither scored nor read", () => {
  const row = (spec, v, asOf) => ({ class: "X", spec, role: "DPS",
    ptrDummy: { source: "warcraftlogs", ...(asOf ? { asOf } : {}), targets: { "1": v, "5": v } } });
  const mixed = () => [row("New1", 300, "2026-12-04"), row("New2", 100, "2026-12-10"),
    row("Old", 999, "2026-08-10"), row("Undated", 999, null)];
  const open = dummyDomeScoresScoped(mixed(), OPEN_122);
  const by = (specs, n) => specs.find(s => s.spec === n).ptrDummy;
  assert.equal(by(open, "New1").score, 100);
  assert.equal(by(open, "New1").of, 2, "the field is the open cycle's rows only");
  assert.equal(by(open, "New2").score, 0, "the closed cycle's bigger numbers do not set the scale");
  for (const n of ["Old", "Undated"]) {
    assert.equal(by(open, n).score, undefined, `${n}: no composite`);
    assert.equal(by(open, n).perCount, undefined, `${n}: no percentile`);
    assert.equal(by(open, n).targets["1"], 999, `${n}: the raw medians are untouched`);
  }
  assert.equal(by(dummyDomeScoresScoped(mixed(), CLOSED_SCOPE), "Old").of, 4, "between cycles all four are one field");
  assert.equal(by(dummyDomeScoresScoped(mixed(), NO_SINCE_122), "New1").score, undefined);

  // projectionFor refuses a stale composite even if one is still on the row
  const cell = asOf => projectionForScoped({ class: "X", spec: "D", role: "DPS",
    consensus: { raid: { score: 60 } }, ptrDummy: { score: 90, asOf } },
    "raid", PROJ_SCALES, [], [], [], null, OPEN_122, PROJECTION_MODELS[17]);
  assert.equal(cell("2026-08-10").parts.dummy, null);
  assert.equal(cell("2026-08-10").score, 60);
  assert.equal(cell("2026-12-04").parts.dummy, 90);
});

test("evidence window: the testing series are keyed by the open cycle's marker", () => {
  const spec = name => ({ class: "X", spec: "T", role: "DPS", consensus: { raid: { score: 60 } },
    metrics: [{ bracket: "raid", name, rank: 1, of: 27 }] });
  const read = (name, scope) => projectionForScoped(spec(name), "raid", PROJ_SCALES, [], [], [], null, scope, V16);
  assert.equal(read("12.1 PTR raid testing score (normalized)", OPEN_122).parts.testing, null,
    "the closed cycle's raid score is not a 12.2 measurement");
  assert.equal(read("12.2 PTR raid testing score (normalized)", OPEN_122).parts.testing, 100);
  if (PHASES.liveLabel === "12.1") {
    assert.equal(read("12.1 PTR raid testing score (normalized)", CLOSED_SCOPE).parts.testing, 100,
      "between cycles the stored key still resolves, as the literal it replaced did");
  }
});

test("evidence window: a meta read counts only when dated inside the open cycle and naming it; takes are keyed by marker, not date", () => {
  const spec = { class: "X", spec: "N", role: "DPS", consensus: { raid: { score: 60 } } };
  const notes = (date, contexts) => ["a", "b"].map((creator, i) =>
    ({ class: "X", spec: "N", creator, sentiment: "positive", date, patchContext: contexts[i] }));
  const NAMED = ["12.2 PTR — raid outlook", "12.2 PTR — raid outlook"];
  const LIVE = ["Season 2 live — raid outlook", "Season 2 live — raid outlook"];
  const nudge = (date, scope, contexts = NAMED, model = V15) =>
    projectionForScoped(spec, "raid", PROJ_SCALES, notes(date, contexts), [], [], null, scope, model).parts.nudgeRequested;
  assert.equal(nudge("2026-11-24", CLOSED_SCOPE), 3, "between cycles two agreeing creators nudge");
  assert.equal(nudge("2026-11-24", CLOSED_SCOPE, LIVE), 3, "and no marker is asked for");
  assert.equal(nudge("2026-11-24", OPEN_122), 0, "a read from before the cycle opened is not a read of 12.2");
  assert.equal(nudge("2026-12-03", OPEN_122), 3);
  assert.equal(nudge("2026-12-20", NO_SINCE_122), 0);
  // Owner decision 2026-12-04: inside the window the read must also name the cycle.
  assert.equal(nudge("2026-12-03", OPEN_122, LIVE), 0, "a live-season read dated in the window is not a read of 12.2");
  assert.equal(nudge("2026-12-03", OPEN_122, ["12.1 PTR — raid outlook", "12.1 PTR — raid outlook"]), 0,
    "nor is a closed cycle's");
  assert.equal(nudge("2026-12-03", OPEN_122, [undefined, undefined]), 0, "a note with no patchContext names nothing");
  assert.equal(nudge("2026-12-03", OPEN_122, [NAMED[0], LIVE[1]]), 0,
    "one creator naming the cycle is one voice: the quorum counts only notes that name it");
  assert.equal(nudge("2026-12-03", forecastScope({ ...PHASES, ptr: { label: "12.2 PTR", since: "2026-12-03" } })), 0,
    "a cycle with no marker admits no meta read");
  assert.equal(nudge("2026-12-03", OPEN_122, LIVE, V13), 0, "the v13 shadow reads the same evidence");
  assert.equal(nudge("2026-12-03", OPEN_122, NAMED, V13), 3);

  // A take framed for the coming patch before the cycle opened joins the panel once the
  // marker is set: the lane is keyed on patchContext, deliberately not on the date.
  const take = { class: "X", spec: "N", creator: "early", sentiment: "buff",
    date: "2026-11-20", patchContext: "12.2 PTR first look" };
  assert.equal(expertRead(spec, [take], null, OPEN_122)?.creators, 1);
  assert.equal(expertRead(spec, [{ ...take, patchContext: "12.1 PTR" }], null, OPEN_122), null,
    "a closed cycle's take does not");
  assert.equal(expertRead(spec, [take], null, CLOSED_SCOPE), null, "and between cycles the lane is closed");
});

test("frozenForecastActive: an artifact renders only while the running phase belongs to its own patch", () => {
  /* The stale-artifact guard (docs/s2-flip-runbook.md, "12.2-cycle note"). After the 12.2
     flip the 12.2 cycle's own artifact is the forecast column. If that freeze was missed,
     the newest artifact on disk is still 12.1's, and "phase moved on, no cycle open" was
     true of it too: it would have become the forecast column again, a 12.1 forecast in a
     Season 3 column. An artifact answers to its patch's phases and no other. */
  const of121 = { kind: "frozen-forecast", phase: "12.1-ptr", date: "2026-08-11", cells: {} };
  const of122 = { kind: "frozen-forecast", phase: "12.2-ptr", date: "2027-01-01", cells: {} };
  assert.equal(frozenForecastActive(of121, { snapshotPhase: "12.1-live", ptr: null }), true);
  assert.equal(frozenForecastActive(of121, { snapshotPhase: "12.2-ptr", ptr: null }), false);
  assert.equal(frozenForecastActive(of121, { snapshotPhase: "12.2-live", ptr: null }), false,
    "a missed 12.2 freeze must not bring the 12.1 forecast back");
  assert.equal(frozenForecastActive(of122, { snapshotPhase: "12.2-live", ptr: null }), true);
  assert.equal(frozenForecastActive(of122, { snapshotPhase: "12.2-ptr", ptr: null }), false, "its own running phase");
  assert.equal(frozenForecastActive({ kind: "frozen-forecast", date: "2026-08-11", cells: {} },
    { snapshotPhase: "12.1-live", ptr: null }), false, "an artifact that names no phase belongs to none");
  assert.deepEqual(["12.1-ptr", "12.1-live", "12.2-ptr", "", null].map(phasePatch), ["12.1", "12.1", "12.2", "", ""]);
  // today's pair: the real phase and the 12.1 artifact's phase are the same patch
  assert.equal(phasePatch(SNAPSHOT_PHASE), phasePatch(`${phasePatch(SNAPSHOT_PHASE)}-ptr`));
});

/* ---- v14 (D3) and its v13 shadow (2026-12-04; audit 2026-10-04 F34, F36) ---- */

test("v18 is published beside v17, v15, v13 and v16, in one frozen model table; the older ones keep the D3 weights", () => {
  assert.deepEqual([PROJECTION_VERSION, FORMER_PROJECTION_VERSION, RIVAL_PROJECTION_VERSION], [18, 17, 15]);
  assert.deepEqual({ ...UNPUBLISHED_MODELS }, { shadow: 13, trial: 16, rival: 15, former: 17 }, "what 12.2 grades beside the published forecast");
  const published = PROJECTION_MODELS[PROJECTION_VERSION];
  assert.equal(published.weights, undefined, "v18 has matches, not weights");
  assert.ok([published, published.measured, ...Object.values(published.measured).filter(v => typeof v === "object")].every(Object.isFrozen), "the matches are code, never mutable state");
  for (const model of [PROJECTION_MODELS[FORMER_PROJECTION_VERSION], V15]) {
    assert.ok(Object.isFrozen(model) && model.currentOpinions);
    assert.deepEqual(model.weights, V14.weights);
  }
  assert.equal(SHADOW_PROJECTION_VERSION, 13);
  assert.deepEqual({ ...V14.weights }, { prior: 0.10, empirical: 0.45, list: 0.60 });
  assert.deepEqual({ ...V13.weights }, { prior: 0.35, empirical: 0.45, list: 0.30 });
  assert.deepEqual([...V14.mplusTestingRoles], ["DPS"]);
  assert.equal(V13.mplusTestingRoles, null);
  assert.equal(V14.recentreDummy, true);
  assert.equal(V13.recentreDummy, false);
  assert.ok(Object.isFrozen(V14) && Object.isFrozen(V14.weights) && Object.isFrozen(V13.weights),
    "the weights are code, never mutable state");
  const spec = { class: "X", spec: "W", role: "DPS", consensus: { raid: { score: 60 } }, ptrDummy: { score: 80 } };
  assert.deepEqual(projectionFor(spec, "raid", PROJ_SCALES, [], [], [], 62),
    projectionFor(spec, "raid", PROJ_SCALES, [], [], [], 62, MODEL_SCOPE, V15), "this file's default model is v15");
});

test("v14 reads the M+ testing percentile for DPS only; the raid testing term keeps every role", () => {
  // A scope whose series names resolve (a marker), with no evidence window.
  const scope = { ...forecastScope({ ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } }), cycle: null };
  const names = ptrMetricNamesFor("12.2 PTR");
  for (const role of ["DPS", "Healer", "Tank"]) {
    const spec = { class: "X", spec: role, role, consensus: { mplus: { score: 60 }, raid: { score: 60 } },
      metrics: [
        { bracket: "mplus", name: names.mplusTesting[role], rank: 1, of: 7 },
        { bracket: "raid", name: names.raidTestingScore[role], rank: 1, of: 7 }
      ] };
    const m13 = projectionFor(spec, "mplus", PROJ_SCALES, [], [], [], null, scope, V13);
    const m14 = projectionFor(spec, "mplus", PROJ_SCALES, [], [], [], null, scope, V14);
    assert.equal(m13.parts.testing, 100, `${role}: v13 reads the M+ testing term`);
    assert.equal(m13.parts.testingEligible, true);
    if (role === "DPS") {
      assert.equal(m14.parts.testing, 100, "DPS: v14 reads it too");
      assert.equal(m14.parts.testingEligible, true);
    } else {
      assert.equal(m14.parts.testing, null, `${role}: v14 refuses the M+ testing term`);
      assert.equal(m14.parts.testingEligible, false, "…and records the refusal, so null is not read as 'no series'");
      assert.equal(m14.score, 60, "with nothing else in the blend the prior is the whole base");
      assert.equal(m14.confidence, "prior-only");
      assert.doesNotMatch(m14.basis, /M\+ testing/);
    }
    const r14 = projectionFor(spec, "raid", PROJ_SCALES, [], [], [], null, scope, V14);
    assert.equal(r14.parts.testing, 100, `${role}: D3 does not touch the raid term`);
  }
});

test("v14 recentres the Dummy Dome composite onto the bracket anchor, as v12 did the testing term (F36)", () => {
  const spec = { class: "X", spec: "D", role: "DPS", consensus: { raid: { score: 62 } }, ptrDummy: { score: 50 } };
  const v13 = projectionFor(spec, "raid", PROJ_SCALES, [], [], [], 62, MODEL_SCOPE, V13);
  const v14 = projectionFor(spec, "raid", PROJ_SCALES, [], [], [], 62);
  assert.equal(v13.parts.dummy, 50, "v13 leaves the composite on its percentile axis");
  assert.equal(v14.parts.dummy, 62, "a field-median composite lands on the anchor: the field's mean letter score");
  assert.equal(v14.score, 62, "(.10*62 + .45*62) / .55");
  assert.equal(v13.score, 55, "(.35*62 + .45*50) / .80 = 55.25: the mean-50 drag F36 named");
  assert.match(v14.basis, /Dummy Dome 62/);
  // No dataset, no axis: the identity anchor, exactly as for the testing term.
  assert.equal(projectionFor(spec, "raid", PROJ_SCALES, [], [], [], null).parts.dummy, 50);
});

test("v14 weights the publisher shares it discloses", () => {
  const sources = [
    { id: "icyveins", name: "Icy Veins", kind: "tier-list", scale: "icyveins" },
    { id: "wowhead-ptr", name: "Wowhead (PTR)", kind: "tier-list", era: "ptr", scale: "icyveins-ptr",
      pages: [{ bracket: "mplus", role: "DPS" }] }
  ];
  const spec = { class: "X", spec: "Q", role: "DPS",
    consensus: { mplus: { score: 60, perSource: [{ source: "icyveins" }] } },
    ratings: { mplus: { "wowhead-ptr": "S" } } };
  const share = (p, pub) => p.parts.publisherShares.find(x => x.publisher === pub).pct;
  const v14 = projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], sources);
  const v13 = projectionFor(spec, "mplus", PTR_PROJ_SCALES, [], sources, [], null, MODEL_SCOPE, V13);
  assert.equal(share(v14, "wowhead"), 85.7, ".60 / .70");
  assert.equal(share(v14, "icyveins"), 14.3, ".10 / .70");
  assert.equal(share(v13, "wowhead"), 46.2, ".30 / .65");
});

test("no published model reads raid testing; the trial is v15 with it", () => {
  assert.equal(TRIAL_PROJECTION_VERSION, 16);
  assert.equal(PROJECTION_MODELS[PROJECTION_VERSION].raidTesting, false);
  const { version: _p, raidTesting, ...rival } = V15;
  const { version: _t, ...trial } = V16;
  assert.equal(raidTesting, false);
  assert.deepEqual(trial, rival, "only the raid term may separate them, or the trial grades something else");
  const spec = rank => ({ class: "X", spec: "S", role: "DPS", consensus: { raid: { score: 62 }, mplus: { score: 62 } },
    metrics: rank ? [{ bracket: "raid", name: RAID_TESTING, rank, of: 27 }] : [] });
  const run = rank => { const s = [spec(rank)]; projections(s, PROJ_SCALES, null, [], MODEL_SCOPE); return s[0]; };
  const [none, top, bottom] = [run(null), run(1), run(27)];
  for (const lane of ["projection", "formerProjection"]) {
    assert.deepEqual(top[lane].raid, none[lane].raid, lane);
    assert.deepEqual(bottom[lane].raid, none[lane].raid, lane);
  }
  assert.equal(top.formerProjection.raid.parts.testing, null);
  assert.equal(top.formerProjection.raid.parts.testingEligible, false, "refused, not missing");
  assert.equal(top.formerProjection.raid.confidence, "prior-only", "a number the model refuses is not evidence for it");
  assert.equal(top.projection.raid.confidence, "none");
  assert.ok(top.trialProjection.raid.score > bottom.trialProjection.raid.score, "the trial does read it");
  assert.deepEqual(top.trialProjection.mplus.score, top.rivalProjection.mplus.score, "M+ is untouched");
  const state = snapshotStateOf([top])["X|S"];
  assert.equal(state.trialProjection.raid.score, top.trialProjection.raid.score, "recorded for the report card");
  assert.equal("trialProjection" in publicationPayload({ specs: [top], community: null, creatorTakes: null }).specs[0], false, "never on the page");
});

/* v17 (2026-12-21): published for two days, unpublished since v18. Every expected number is worked
   by hand from the weights in the model's own row, with a role average of 60. */
const V17 = PROJECTION_MODELS[17];
const rivalCell = (over = {}, { notes = [], takes = [], average = 60 } = {}) => {
  const s = { class: "X", spec: "S", role: "DPS", consensus: { raid: { score: 90 } },
    outlook: { direction: "flat", source: "tally", buffs: 0, nerfs: 0, builds: 1 }, ...over };
  return projectionFor(s, "raid", NUDGE_SCALES, notes.map(n => ({ class: "X", spec: "S", bracket: "raid", date: "2026-12-10", patchContext: "12.2 PTR", ...n })),
    [], takes.map(t => opinion(s, t[0], { sentiment: t[1] })), null, { ...OPEN_122, cycle: null }, V17, average);
};

test("v17: last season's letter never takes the weight that missing evidence leaves", () => {
  assert.deepEqual(V17.weights, V14.weights, "the weights are v14's, unchanged");
  assert.ok(Object.isFrozen(V17) && Object.isFrozen(V17.pooled) && Object.isFrozen(V17.pooled.panelQuorum));
  const bare = rivalCell();
  assert.equal(bare.score, 64, "(90 × .10 + 60 × .70) / .80 = 63.75; v15 says 90 here");
  assert.equal(bare.confidence, "prior-only");
  assert.deepEqual([bare.parts.priorPct, bare.parts.roleAveragePct, bare.parts.evidenceWeight], [13, 88, 0]);
  assert.equal(projectionFor({ class: "X", spec: "S", role: "DPS", consensus: { raid: { score: 90 } } }, "raid", NUDGE_SCALES).score, 90);
  assert.equal(rivalCell({}, { average: null }).score, 90, "with no average to lean on, the live grade is all there is");
  assert.equal(rivalCell({ consensus: {} }), null, "nothing about this spec at all: no letter");
});

test("v17: creators who rank every spec are an input, and one voice counts for half", () => {
  const one = rivalCell({}, { notes: [{ creator: "a", sentiment: "positive" }] });
  assert.equal(one.score, 72, "(90×.10 + 82×.30 + 60×.40) / .80");
  assert.deepEqual([one.confidence, one.parts.general, one.parts.generalCreators, one.parts.evidenceWeight], ["low", 82, 1, 0.3]);
  const two = rivalCell({}, { notes: [{ creator: "a", sentiment: "positive" }, { creator: "b", sentiment: "positive" }] });
  assert.equal(two.score, 75, "(90×.10 + 82×.40 + 60×.30) / .80 = 74.75");
  const split = rivalCell({}, { notes: [{ creator: "a", sentiment: "positive" }, { creator: "b", sentiment: "negative" }] });
  assert.equal(split.score, 64, "opposite reads cancel to the average");
  const neutral = rivalCell({}, { notes: [{ creator: "a", sentiment: "neutral" }] });
  assert.deepEqual([neutral.score, neutral.confidence], [64, "low"], "'average' is a read, so it is evidence");
  const changed = rivalCell({}, { notes: [{ creator: "a", sentiment: "positive", date: "2026-12-05" }, { creator: "a", sentiment: "negative" }] });
  assert.equal(changed.parts.general, 38, "a creator's newest read is the one that counts");
});

test("v17: class specialists count as a panel of three, or one for a healer", () => {
  const two = rivalCell({}, { takes: [["a", "buff"], ["b", "buff"]] });
  assert.deepEqual([two.score, two.parts.panel, two.parts.panelCreators, two.confidence], [64, null, 2, "prior-only"]);
  const three = rivalCell({}, { takes: [["a", "buff"], ["b", "buff"], ["c", "buff"]] });
  assert.deepEqual([three.score, three.parts.panel, three.confidence], [72, 82, "low"]);
  assert.equal(rivalCell({ role: "Tank" }, { takes: [["a", "nerf"]] }).parts.panel, null);
  assert.equal(rivalCell({ role: "Healer" }, { takes: [["a", "nerf"]] }).parts.panel, 38);
});

test("v17: evidence displaces the average, and the verdict and line tally add nothing", () => {
  const dummy = rivalCell({ ptrDummy: { score: 80 } });
  assert.deepEqual([dummy.score, dummy.confidence], [75, "medium"], "(90×.10 + 80×.45 + 60×.25) / .80");
  const loud = rivalCell({ ptrDummy: { score: 80 }, ptr: { asOf: "2026-12-10", verdict: "Negative" },
    outlook: { direction: "down", source: "verdict", buffs: 0, nerfs: 6, builds: 3 } });
  assert.equal(loud.score, dummy.score, "shown to the reader, not scored");
  // The season's list and the tests together carry more than .80, so nothing is left to fill.
  const sources = [{ id: "icyveins-ptr", name: "Icy Veins (PTR)", kind: "tier-list", scale: "icyveins-ptr", era: "ptr" }];
  const full = projectionFor({ class: "X", spec: "S", role: "DPS", consensus: { mplus: { score: 60, perSource: [{ source: "icyveins" }] } },
    ptrDummy: { score: 80 }, ratings: { mplus: { "icyveins-ptr": "A+" } } }, "mplus", PTR_PROJ_SCALES, [], sources, [], null, MODEL_SCOPE, V17, 50);
  assert.equal(full.score, 79, "(60×.10 + 80×.45 + 82×.60) / 1.15 = 79.3; the average has faded out");
  assert.deepEqual([full.confidence, full.parts.roleAveragePct], ["high", 0]);
  assert.equal(full.parts.publisherShares.find(p => p.publisher === "icyveins").pct, 60.9, ".10 and .60 of 1.15, both Icy Veins");
});

/* v18 (2026-12-23): the published model. A read whose match with settled lists is r weighs
   r²/(1−r²) against a role average that weighs 1. Its size z is in spreads, and a spread is 15
   points. For one read alone that gives 60 + 15·r·z before the stretch and 60 + 15·z·√r after it.
   Every expected number below is worked from that rule, not copied from the code. */
const V18 = PROJECTION_MODELS[18];
const newCell = (over = {}, { notes = [], takes = [], average = 60, bracket = "raid", sources = [], scales = NUDGE_SCALES, field = null } = {}) => {
  const s = { class: "X", spec: "S", role: "DPS", ...over };
  const said = ([creator, sentiment, more]) => opinion(s, creator, { sentiment, bracket, ...more });
  return projectionForScoped(s, bracket, scales, notes.map(said), sources, takes.map(said), null, OPEN_122, V18, average, field);
};
const fieldOf = (specs, takes = [], scope = OPEN_122) => measuredField(specs, { takes, scope, model: V18 });

test("v18: a creator who ranks every spec moves a forecast by what such reads have been worth", () => {
  const strong = newCell({}, { notes: [["a", "positive"]] });
  assert.deepEqual([strong.tier, strong.score, strong.confidence], ["A", 72, "low"], "60 + 15 × 1.333 × √.35 = 71.8");
  assert.deepEqual([strong.parts.roleAverage, strong.parts.points, strong.parts.voices, strong.parts.match], [60, { general: 12 }, { general: 1 }, 0.35]);
  assert.ok(Math.abs(strong.parts.evidenceWeight - 0.35 ** 2) < 0.001, "12% of the forecast: the role average is the other 88%");
  assert.equal(strong.basis, "role average 60 · creators who compare classes +12 (1 creator)");
  assert.equal(newCell({}, { notes: [["a", "negative"]] }).score, 48);
  assert.match(newCell({}, { notes: [["a", "negative"]] }).basis, /compare classes −12 /);
  const average = newCell({}, { notes: [["a", "neutral"]] });
  assert.deepEqual([average.score, average.confidence, average.parts.points], [60, "low", { general: 0 }], "'average' is a read, so it is evidence");
  assert.equal(newCell({}, { notes: [["a", "positive"], ["b", "positive"]] }).score, 72, "a second voice adds little: 72.4");
  assert.equal(newCell({}, { notes: [["a", "positive"], ["b", "positive"], ["c", "positive"]] }).score, 73);
  assert.equal(newCell({}, { notes: [["a", "positive"], ["b", "negative"]] }).score, 60, "opposite reads cancel to the average");
  assert.equal(newCell({}, { notes: [["a", "positive"]], average: 70 }).score, 82, "every role starts from its own average");
  assert.equal(newCell({}, { notes: [["a", "positive"]], average: null }), null, "with no average anywhere there is no number to give");
});

test("v18: one creator is one voice, and their newest video of this cycle speaks for them", () => {
  const changed = newCell({}, { notes: [["a", "positive", { date: "2026-12-05" }], ["a", "negative"]] });
  assert.deepEqual([changed.score, changed.parts.voices], [48, { general: 1 }]);
  const both = newCell({}, { notes: [["a", "positive"], ["a", "negative"]] });
  assert.deepEqual([both.score, both.parts.voices], [60, { general: 1 }], "two claims of one day are averaged");
  for (const [why, more] of [["superseded", { superseded: true }], ["the live season", { patchContext: "Season 2 live" }],
    ["the closed cycle", { patchContext: "12.1 PTR" }], ["before the cycle opened", { date: "2026-12-02" }]]) {
    const cell = newCell({}, { notes: [["a", "positive", more]], takes: [["b", "buff", more]] });
    assert.deepEqual([cell.confidence, cell.score, cell.parts.points], ["none", 60, {}], why);
  }
});

test("v18: a read from before the spec's latest tuning counts as half a voice and says it counts for less", () => {
  const tuned = { outlook: { latestTuning: "2026-12-12" } };
  const old = newCell(tuned, { notes: [["a", "positive"]] });
  assert.deepEqual([old.score, old.parts.points, old.parts.aged, old.parts.match], [71, { general: 11 }, 1, 0.303], "half a voice: 60 + 15 × 1.333 × √.303 = 71.0");
  assert.match(old.basis, / · one read is from before the 2026-12-12 tuning and counts for less$/);
  // Half a voice is not half the effect: what each keeps of the weight a current read has beside the average.
  const kept = said => { const weight = over => { const r2 = newCell(over, said).parts.match ** 2; return r2 / (1 - r2); }; return Math.round(100 * weight(tuned) / weight({})); };
  assert.deepEqual([kept({ notes: [["a", "positive"]] }), kept({ takes: [["a", "buff"]] })], [72, 49], "a ranking creator keeps 72%, a specialist about half");
  assert.equal(newCell({ outlook: { latestTuning: "2026-12-10" } }, { notes: [["a", "positive"]] }).parts.aged, 0, "a read of the same day is current");
  const mixed = newCell(tuned, { notes: [["a", "positive", { date: "2026-12-12" }], ["b", "negative"]] });
  assert.deepEqual([mixed.score, mixed.parts.aged], [64, 1], "the current read outweighs the overtaken one");
  assert.match(newCell(tuned, { notes: [["a", "positive"], ["b", "positive"]] }).basis, /2 reads are from before the 2026-12-12 tuning and count for less$/);
});

test("v18: class specialists count by their number, tanks only as three", () => {
  const panel = (n, over = {}) => newCell(over, { takes: Array.from({ length: n }, (_, i) => [`c${i}`, "buff"]) });
  assert.deepEqual([1, 4, 6, 9].map(n => panel(n).score), [69, 73, 73, 73], "60 + 20·√(.20·√n), held at a match of .45");
  assert.deepEqual([panel(1).parts.points, panel(1).parts.voices, panel(9).parts.match], [{ panel: 9 }, { panel: 1 }, 0.45]);
  assert.deepEqual([panel(2, { role: "Tank" }).confidence, panel(3, { role: "Tank" }).score], ["none", 72]);
  // The card shows the takes of one or two tank specialists, so the forecast says why it leaves them out.
  assert.equal(panel(2, { role: "Tank" }).basis, "role average 60 · 2 class specialists, too few to count (a tank needs 3)");
  assert.match(panel(1, { role: "Tank" }).basis, / · 1 class specialist, too few to count /);
  assert.doesNotMatch(panel(3, { role: "Tank" }).basis + panel(1).basis + newCell().basis, /too few/);
  const together = newCell({}, { notes: [["a", "positive"]], takes: [["b", "buff"]] });
  assert.deepEqual([together.score, together.parts.points], [76, { general: 10, panel: 6 }], "10.8 and 5.6 print as 10 and 6, so that they add up to 76");
});

test("v18: a class creator who has judged half of the healers ranks healers; no other role works that way", () => {
  const roster = role => ["H1", "H2", "H3", "H4"].map(spec => ({ class: "X", spec, role }));
  const takesOn = (specs, creator, bracket = "raid") => specs.map(s => opinion(s, creator, { bracket }));
  const healers = roster("Healer");
  const takes = [...takesOn(healers.slice(0, 1), "wide"), ...takesOn(healers.slice(1, 2), "wide", "mplus"), ...takesOn(healers.slice(0, 1), "narrow")];
  const field = fieldOf(healers, takes);
  assert.deepEqual([...field.rankers], ["Healer|wide"], "two of four, over both brackets together");
  const cell = projectionForScoped(healers[0], "raid", NUDGE_SCALES, [], [], takes, null, OPEN_122, V18, 60, field);
  assert.deepEqual(cell.parts.voices, { general: 1, panel: 1 });
  const dps = roster("DPS");
  assert.equal(fieldOf(dps, takesOn(dps, "wide")).rankers.size, 0);
});

test("v18: a creator's read of the other bracket stands in only for a damage spec nobody ranked in this one", () => {
  const elsewhere = ["a", "positive", { bracket: "mplus" }];
  const lent = newCell({}, { notes: [elsewhere] });
  assert.deepEqual([lent.score, lent.parts.points], [68, { other: 8 }]);
  assert.match(lent.basis, /creators' M\+ read \+8 \(1 creator\)/);
  assert.deepEqual(newCell({}, { notes: [elsewhere, ["b", "neutral"]] }).parts.points, { general: 0 });
  assert.equal(newCell({ role: "Healer" }, { notes: [elsewhere] }).confidence, "none");
});

test("v18: next-season lists lead, and the person who wrote one is not heard twice", () => {
  const list = (id, pages) => ({ id, name: id, kind: "tier-list", scale: "icyveins-ptr", era: "ptr", pages });
  const rated = { ratings: { mplus: { "icyveins-ptr": "A+", "wowhead-ptr": "A+" } } };
  const cell = (sources, notes = []) => newCell(rated, { bracket: "mplus", scales: PTR_PROJ_SCALES, sources, notes });
  const one = cell([list("icyveins-ptr")]), two = cell([list("icyveins-ptr"), list("wowhead-ptr")]);
  assert.deepEqual([one.score, one.confidence, one.parts.ptrListPublishers], [76, "medium", ["icyveins"]], "82 is 1.467 spreads up: 60 + 22 × √.55");
  assert.deepEqual([two.score, two.confidence, two.parts.ptrListCount], [77, "medium", 2]);
  const pages = role => [{ bracket: "mplus", role, author: "Petko" }], petko = ["Petko", "positive"];
  for (const role of ["DPS", "All"]) assert.deepEqual(cell([list("icyveins-ptr", pages(role))], [petko]).parts.points, { ptrList: 16 }, role);
  assert.deepEqual(cell([list("icyveins-ptr", pages("DPS"))], [petko, ["b", "positive"]]).parts.voices, { general: 1 }, "someone else's read still counts");
  assert.deepEqual(cell([list("icyveins-ptr", pages("Healer"))], [petko]).parts.voices, { general: 1 }, "a page for another role says nothing about this one");
  assert.deepEqual(cell([{ ...list("icyveins-ptr", pages("DPS")), kind: "metrics" }], [petko]).parts.voices, { general: 1 }, "nor does a page the forecast does not read");
  const own = more => newCell(rated, { bracket: "mplus", scales: PTR_PROJ_SCALES, sources: [list("icyveins-ptr", pages("DPS"))], ...more }).parts;
  assert.deepEqual(own({ takes: [["Petko", "buff"], ["b", "buff"]] }).voices, { panel: 1 }, "nor is the writer a class specialist beside the list");
  assert.deepEqual(own({ notes: [["Petko", "positive", { bracket: "raid" }]] }).points, { ptrList: 16 }, "nor lent from the other bracket");
});

/* Owner decision 2027-01-01: a list that one person writes names that person. A live site's page becomes a
   next-season list the night a refresh reads the new season on it, so nobody switches this rule on. */
const AHEAD = PHASES.seasonOrder[PHASES.seasonOrder.indexOf(PHASES.liveSeason) + 1];
test("v18: the writer of a live site's list stands aside once that list is on the next season", { skip: !AHEAD && "no later season is declared" }, () => {
  const site = (season, author) => [{ id: "site", name: "Site", kind: "tier-list", scale: "icyveins",
    pages: ["DPS", "Healer", "Tank"].map(role => ({ bracket: "mplus", role, seasonVerified: season, author: role === "Healer" ? undefined : author })) }];
  const parts = (sources, { role = "DPS", letter = "A", ...said }) =>
    newCell({ role, ratings: { mplus: { site: letter } } }, { bracket: "mplus", scales: PTR_PROJ_SCALES, sources, ...said }).parts;
  const notes = [["Writer", "positive"], ["Other", "positive"]], takes = [["Writer", "buff"], ["Other", "buff"], ["Third", "buff"]];
  const named = site(AHEAD, "Writer"), before = parts(site(PHASES.liveSeason, "Writer"), { notes }), after = parts(named, { notes });
  assert.deepEqual([before.ptrListCount, before.voices], [null, { general: 2 }], "on the live season the list feeds no forecast, so both people count");
  assert.deepEqual([after.ptrListPublishers, after.voices], [["site"], { general: 1 }], "then the list speaks for its writer, and the other person still counts");
  assert.deepEqual(parts(site(AHEAD), { notes }).voices, { general: 2 }, "a page that names nobody silences nobody");
  assert.deepEqual(parts(named, { notes, letter: null }).voices, { general: 2 }, "nor does a list without a letter for this spec");
  assert.deepEqual(parts(named, { notes, role: "Healer" }).voices, { general: 2 }, "nor a page the writer did not write");
  // Class specialists too. A tank needs three of them, and the list's writer is not one of the three.
  assert.deepEqual([parts(named, { takes }), parts(site(AHEAD), { takes, role: "Tank" }), parts(named, { takes, role: "Tank" })].map(p => p.voices), [{ panel: 2 }, { panel: 3 }, {}]);
});

test("v18: M+ test logs count by how many the spec itself has, for damage specs only", () => {
  const names = ptrMetricNamesFor("12.2 PTR").mplusTesting;
  const cell = (n, rank = 1, role = "DPS", bracket = "mplus") => newCell({ role, metrics: [{ bracket: "mplus", name: names[role], rank, of: 27, n }] }, { bracket });
  assert.deepEqual([20, 60, 540].map(n => cell(n).score), [78, 81, 84], "first place is 2.054 spreads up, held short of infinity");
  assert.deepEqual([cell(60).confidence, cell(540).confidence], ["low", "medium"]);
  assert.deepEqual([cell(60, 14).score, cell(60, 27).score], [60, 39]);
  for (const none of [cell(undefined), cell(60, 1, "Healer"), cell(60, 1, "Tank"), cell(60, 1, "DPS", "raid")]) assert.equal(none.confidence, "none");
  assert.equal(newCell({ metrics: [{ bracket: "mplus", name: ptrMetricNamesFor("12.1 PTR").mplusTesting.DPS, rank: 1, of: 27, n: 60 }] }, { bracket: "mplus" }).confidence, "none", "the closed cycle's logs");
  const rated = { ratings: { mplus: { "icyveins-ptr": "A+", "wowhead-ptr": "A+" } }, metrics: [{ bracket: "mplus", name: names.DPS, rank: 1, of: 27, n: 540 }] };
  const sources = ["icyveins-ptr", "wowhead-ptr"].map(id => ({ id, name: id, kind: "tier-list", scale: "icyveins-ptr", era: "ptr" }));
  const strong = newCell(rated, { bracket: "mplus", scales: PTR_PROJ_SCALES, sources });
  assert.deepEqual([strong.score, strong.confidence], [87, "high"], "two lists and plenty of logs are the strongest evidence there is");
});

test("v18: today's standing is the top-key ratings in M+ and the live lists for raid tanks, and nothing else", () => {
  const [murlok, archon] = LIVE_SERIES.keys;
  const row = ({ source, name }, value) => ({ bracket: "mplus", source, name, value });
  const peers = (role, metrics = i => [row(murlok, 3000 + 10 * i), row(archon, 200 + i)]) => [0, 1, 2, 3].map(i => ({ class: "X", spec: `P${i}`, role,
    metrics: metrics(i), consensus: { raid: { score: [40, 60, 80, null][i] } } }));
  const cell = (specs, i, bracket = "mplus", role = specs[i].role) => projectionForScoped(specs[i], bracket, NUDGE_SCALES, [], [], [], null, OPEN_122, PROJECTION_MODELS[18], 60, fieldOf(specs));
  for (const [role, score] of [["DPS", 72], ["Healer", 73], ["Tank", 71]]) {
    const top = cell(peers(role), 3);
    assert.deepEqual([top.score, top.confidence, Object.keys(top.parts.points)], [score, "prior-only", ["keys"]], role);
    assert.equal(hasForecast(top), true, "live standing is something to go on, and the page says what it is");
  }
  assert.equal(cell(peers("DPS", i => [row(murlok, 3000 + 10 * i)]), 3).score, 71, "one of the two ratings is enough");
  assert.equal(cell(peers("DPS", i => i < 2 ? [row(murlok, 3000 + 10 * i)] : []), 1).confidence, "none", "two specs are not a field");
  assert.equal(cell(peers("DPS", () => [row(murlok, 3000)]), 1).confidence, "none", "nor are four equal ones");
  const tanks = peers("Tank");
  assert.deepEqual([0, 1, 2, 3].map(i => cell(tanks, i, "raid").score), [51, 60, 69, 60]);
  assert.deepEqual([cell(tanks, 2, "raid").confidence, cell(tanks, 3, "raid").confidence], ["prior-only", "none"], "a tank with no live grade has no standing");
  // A frozen forecast keeps this text for months, so it names the season it read and never says "today".
  const season = `Season ${PHASES.seasonOrder.indexOf(PHASES.liveSeason) + 1}`;
  assert.equal(cell(peers("DPS"), 3).basis, `role average 60 · ${season} top-key ratings +12`);
  assert.equal(cell(tanks, 2, "raid").basis, `role average 60 · ${season} tier lists +9`);
  for (const role of ["DPS", "Healer"]) assert.equal(cell(peers(role), 2, "raid").confidence, "none", `${role}: last season's raid letters carry nothing over`);
  // Byte for byte what the collectors store: a renamed series would silently blank this input.
  assert.equal(murlok.name, STABLE_SERIES.murlok.name);
  assert.ok(ARCHON_SERIES.some(s => s.bracket === "mplus" && s.name === archon.name));
  assert.ok(ARCHON_SERIES.some(s => s.bracket === "raid" && s.name === LIVE_SERIES.raidShare.name));
});

/* Pairs of specs with the same live popularity, one with twice the raid test logs its popularity
   predicts and one with half. The fitted line then runs through the middle of every pair. */
test("v18: raid testing interest is the count of logs against live popularity; the scores are never read", () => {
  const field = (pairs, name = ptrMetricNamesFor("12.2 PTR").raidTestingScore.DPS, rank = () => 1) => {
    const specs = Array.from({ length: pairs * 2 }, (_, i) => ({ class: "X", spec: `R${i}`, role: "DPS", metrics: [
      { bracket: "raid", source: LIVE_SERIES.raidShare.source, name: LIVE_SERIES.raidShare.name, value: 1 + Math.floor(i / 2) },
      { bracket: "raid", source: "warcraftlogs", name, value: rank(i), rank: rank(i), of: pairs * 2, n: 16 * (1 + Math.floor(i / 2)) * (i % 2 ? 2 : 0.5) }] }));
    return { specs, field: fieldOf(specs) };
  };
  const cell = ({ specs, field }, i, bracket = "raid") => projectionForScoped(specs[i], bracket, NUDGE_SCALES, [], [], [], null, OPEN_122, V18, 60, field);
  const eight = field(8);
  assert.deepEqual([cell(eight, 0).score, cell(eight, 1).score], [53, 67], "one spread each way: 60 ± 15 × √.20");
  assert.deepEqual([cell(eight, 1).parts.points, cell(eight, 1).confidence], [{ interest: 7 }, "low"]);
  assert.equal(cell(eight, 1, "mplus").confidence, "none", "it is a raid read");
  assert.deepEqual(cell(field(8, undefined, i => 16 - i), 1), cell(eight, 1), "how well a spec scored changes nothing");
  assert.equal(field(7).field.interest.size, 0, "fourteen specs are too few to say what popularity predicts");
  assert.equal(field(8, "12.1 PTR raid testing score (normalized)").field.interest.size, 0, "the closed cycle's logs");
});

test("v18: the parts always add up to the score, whatever is in it and wherever it is clamped", () => {
  const names = ptrMetricNamesFor("12.2 PTR").mplusTesting, sources = [{ id: "icyveins-ptr", name: "Icy Veins (PTR)", kind: "tier-list", scale: "icyveins-ptr", era: "ptr" }];
  let cells = 0;
  for (const average of [3.4, 41.37, 60.5, 68.9, 97.2]) for (const sentiment of ["positive", "neutral", "negative"]) for (const rank of [null, 1, 9, 27]) for (const tier of [null, "S", "B+", "C"]) {
    const s = newCell({ ratings: { mplus: { "icyveins-ptr": tier } }, metrics: rank ? [{ bracket: "mplus", name: names.DPS, rank, of: 27, n: 85 }] : [] },
      { bracket: "mplus", average, scales: PTR_PROJ_SCALES, sources, notes: [["a", sentiment], ["b", "positive"]], takes: [["c", "nerf"]] });
    const sum = Object.values(s.parts.points).reduce((a, b) => a + b, s.parts.roleAverage);
    assert.equal(sum, s.score, JSON.stringify(s.parts));
    assert.ok(s.score >= 0 && s.score <= 100 && !Object.values(s.parts.points).some(v => Object.is(v, -0)));
    cells++;
  }
  assert.equal(cells, 240);
});

test("v18: the chance of S or A comes from the estimate before the stretch, beside what the role gives anyone", () => {
  const near = (value, wanted, why) => assert.ok(Math.abs(value - wanted) <= 0.0011, `${why}: ${value}, not ${wanted}`);
  const strong = newCell({}, { notes: [["a", "positive"]] }).parts;
  near(strong.chance, 0.698, "67 before the stretch, with 18.3 points of doubt around it");
  near(strong.typical, 0.551, "a spec nobody knows anything about, in a role that averages 60");
  near(newCell({}, { notes: [["a", "negative"]] }).parts.chance, 0.403, "53 before the stretch");
  const none = newCell();
  assert.deepEqual([none.parts.chance, none.confidence, none.score, none.basis], [null, "none", 60, "role average 60"], "no input, no chance");
  assert.equal(snapshotStateOf([{ class: "X", spec: "S", projection: { raid: newCell({}, { notes: [["a", "positive"]] }), mplus: none } }])["X|S"].projection.raid.chance, strong.chance,
    "the snapshot keeps what was said, so that it can be graded");
  const state = snapshotStateOf([{ class: "X", spec: "S", projection: { raid: newCell({}, { notes: [["a", "positive"]] }), mplus: none } }])["X|S"].projection;
  assert.equal(state.raid.typical, strong.typical, "and the chance it is graded against");
  assert.deepEqual(Object.keys(state.mplus), ["tier", "score", "confidence"], "a cell that printed no chance saves neither");
  assert.deepEqual([null, 0, 0.374, 0.376, 0.5, 0.93, 1].map(shownChance), [null, 5, 35, 40, 50, 95, 95], "printed to the nearest 5, never as a certainty");
});

test("normalShare and normalPoint are the normal curve and its inverse", () => {
  const near = (value, wanted, slack) => assert.ok(Math.abs(value - wanted) < slack, `${value}, not ${wanted}`);
  for (const [x, share] of [[0, 0.5], [1.96, 0.975002], [-1, 0.158655], [2.5, 0.99379]]) near(normalShare(x), share, 1e-6);
  for (const [share, x] of [[0.5, 0], [0.975, 1.959964], [0.025, -1.959964], [0.158655, -1]]) near(normalPoint(share), x, 1e-5);
  for (let share = 0.02; share <= 0.98; share += 0.04) near(normalShare(normalPoint(share)), share, 1e-6);
  assert.deepEqual([normalPoint(0), normalPoint(1)], [normalPoint(0.02), normalPoint(0.98)], "first and last place stay finite");
});

test("projections() runs every model; the unpublished ones reach snapshots and never the page: the shadow reaches snapshots and never the page", () => {
  const specs = [{ class: "X", spec: "S", role: "DPS",
    consensus: { raid: { score: 62 }, mplus: { score: 62 } }, ptrDummy: { score: 90 } }];
  projections(specs, PROJ_SCALES, null, [], MODEL_SCOPE);
  const [s] = specs;
  // the anchor projections() passes is the fixture's own consensus mean, 62, and so is its role's
  assert.deepEqual(s.formerProjection.raid, projectionFor(s, "raid", PROJ_SCALES, [], [], [], 62, MODEL_SCOPE, V17, 62));
  assert.deepEqual(s.projection.raid, projectionFor(s, "raid", PROJ_SCALES, [], [], [], 62, MODEL_SCOPE, V18, 62));
  assert.deepEqual(s.shadowProjection.raid, projectionFor(s, "raid", PROJ_SCALES, [], [], [], 62, MODEL_SCOPE, V13));
  assert.equal(new Set([s.projection, s.formerProjection, s.shadowProjection].map(p => p.raid.score)).size, 3, "the fixture must tell the models apart");
  const state = snapshotStateOf(specs)["X|S"];
  const slim = p => ({ tier: p.tier, score: p.score, confidence: p.confidence });
  assert.deepEqual(state.formerProjection.raid, slim(s.formerProjection.raid));
  assert.deepEqual(state.projection.raid, slim(s.projection.raid));
  assert.deepEqual(state.shadowProjection.raid, slim(s.shadowProjection.raid));
  const page = publicationPayload({ specs, community: null, creatorTakes: null });
  assert.equal("shadowProjection" in page.specs[0], false, "the shadow is unpublished");
  assert.deepEqual(page.specs[0].projection, s.projection);
  assert.ok(specs[0].shadowProjection, "stripping copies: the build's own specs keep the shadow for snapshot.mjs");
  // The rival (v15) travels the same road.
  assert.deepEqual(s.rivalProjection.raid, projectionFor(s, "raid", PROJ_SCALES, [], [], [], 62, MODEL_SCOPE, V15));
  assert.deepEqual(state.rivalProjection.raid, slim(s.rivalProjection.raid));
  assert.equal("rivalProjection" in page.specs[0], false, "the rival is unpublished");
  for (const name of Object.keys(UNPUBLISHED_MODELS)) {
    assert.ok(state[`${name}Projection`], `${name}: every unpublished model reaches the snapshot`);
    assert.equal(`${name}Projection` in page.specs[0], false, `${name}: and none the page`);
  }
});

/* A cell with nothing to go on is its role's average. It is graded, never printed, so it cannot
   draw an arrow or a point on the Timeline either. For v18 that cell is "none"; for v17 it was
   "prior-only", which in v18 has live standing behind it and is printed. */
test("a cell with nothing to go on is not a forecast: no letter, no arrow, no Timeline point", () => {
  const cell = (tier, score, confidence) => ({ tier, score, confidence });
  const none = cell("A", 64, "none"), standing = cell("A", 64, "prior-only"), read = cell("A+", 75, "low");
  assert.deepEqual([hasForecast(none), hasForecast(read), hasForecast(null), hasForecast({ tier: null, score: 1 })], [false, true, false, false]);
  assert.deepEqual([18, 17, 13].map(version => hasForecast(standing, version)), [true, false, true],
    "v18 has live standing there, v17 had nothing and printed none, and v13 printed its evidence-free cells");
  assert.equal(hasForecast({ ...standing, parts: { evidenceWeight: 0 } }, 13), false, "a built cell says so itself");
  assert.equal(hasForecast(rivalCell(), 17), false);
  assert.equal(hasForecast(newCell()), false);
  assert.equal(hasForecast(rivalCell({}, { notes: [{ creator: "a", sentiment: "neutral" }] })), true);

  const moved = (was, now) => {
    const spec = { class: "X", spec: "H", projection: { raid: now, mplus: null } };
    projectionMovementFor([spec], NUDGE_SCALES, cur({ date: "2026-12-20", specs: { "X|H": { consensus: { raid: "A" }, projection: { raid: was, mplus: null } } } }));
    return spec.projMovement?.raid?.was ?? null;
  };
  assert.equal(moved(cell("A", 64, "low"), read), "A");
  assert.equal(moved(none, read), null, "the first evidence is not a climb from a letter nobody saw");
  assert.equal(moved(read, none), null);

  const line = (version, asked, raid = none) => historySeries([{ class: "X", spec: "H" }], NUDGE_SCALES, [{ date: "2026-12-20", projectionVersion: version,
    specs: { "X|H": { scores: { raid: 60, mplus: 60 }, projection: { raid, mplus: read } } } }], asked).specs["X|H"];
  assert.deepEqual([line(18, 18).projRaid, line(18, 18).projMplus], [[null], [75]]);
  assert.deepEqual(line(18, 18, standing).projRaid, [64], "live standing is something to go on");
  assert.deepEqual([line(17, 17, standing).projRaid, line(13, 13, standing).projRaid], [[null], [64]], "an older record keeps the line it published");
  assert.deepEqual(line(17, 18).projMplus, [null], "and v17's line is not spliced into v18's");
});

test("applyFrozenForecast: the shadow beside a frozen column is the artifact's own, or none", () => {
  const live = () => [{ class: "X", spec: "S", projection: { raid: { tier: "A", score: 72 }, mplus: null },
    shadowProjection: { raid: { tier: "B", score: 55 }, mplus: null }, trialProjection: { raid: { tier: "C", score: 30 }, mplus: null },
    rivalProjection: { raid: { tier: "C", score: 31 }, mplus: null }, formerProjection: { raid: { tier: "C", score: 32 }, mplus: null } }];
  const bare = applyFrozenForecast(live(), { date: "2026-08-11", cells: { "X|S": { raid: { tier: "S", score: 90 }, mplus: null } } });
  assert.equal("shadowProjection" in bare[0], false, "a shadow computed today must not sit beside a frozen forecast");
  assert.equal("trialProjection" in bare[0], false, "nor a trial");
  assert.equal("rivalProjection" in bare[0], false, "nor the rival");
  assert.equal("formerProjection" in bare[0], false, "nor the former model");
  const withRival = applyFrozenForecast(live(), { date: "2027-01-01", cells: { "X|S": {
    raid: { tier: "S", score: 90 }, mplus: null, rival: { raid: { tier: "B", score: 50 }, mplus: null }, former: { raid: { tier: "A", score: 65 }, mplus: null } } } });
  assert.deepEqual(withRival[0].rivalProjection, { raid: { tier: "B", score: 50 }, mplus: null });
  assert.deepEqual(withRival[0].formerProjection, { raid: { tier: "A", score: 65 }, mplus: null });
  const withShadow = applyFrozenForecast(live(), { date: "2027-01-01", cells: { "X|S": {
    raid: { tier: "S", score: 90 }, mplus: null, shadow: { raid: { tier: "A", score: 80 }, mplus: null } } } });
  assert.deepEqual(withShadow[0].shadowProjection, { raid: { tier: "A", score: 80 }, mplus: null });
  assert.equal(withShadow[0].projection.raid.tier, "S");
});

test("historySeries compares history against the version the page renders, not the code constant", () => {
  const scales = { consensus: { bands: [{ tier: "S", min: 88 }, { tier: "A", min: 58 }, { tier: "C", min: 0 }] } };
  const spec = { class: "X", spec: "H" };
  const snaps = [{ date: "2026-08-10", projectionVersion: 13,
    specs: { "X|H": { scores: { raid: 60, mplus: 60 }, projection: { raid: { tier: "A", score: 70 }, mplus: null } } } }];
  assert.deepEqual(historySeries([spec], scales, snaps, 13).specs["X|H"].projRaid, [70],
    "a v13 frozen column keeps its v13 Timeline line after the v14 bump");
  assert.deepEqual(historySeries([spec], scales, snaps).specs["X|H"].projRaid, [null],
    "against the live v14 computation the same point is another formula: a gap, not a splice");
});

/* 2026-12-25: snapshots began to save the chance a spec has with no evidence. A field that older
   files lack must never read as movement or restart a line. */
test("a saved no-evidence chance is never movement", () => {
  const spec = { class: "C", spec: "S", role: "DPS", consensus: { raid: { tier: "A", score: 60 }, mplus: { tier: "B", score: 50 } },
    projection: { raid: { tier: "A", score: 61, confidence: "low", parts: { chance: 0.6, typical: 0.5, evidenceWeight: 0.3 } }, mplus: null } };
  const now = snapshotStateOf([spec]), before = structuredClone(now);
  assert.equal(now["C|S"].projection.raid.typical, 0.5);
  delete before["C|S"].projection.raid.typical;
  const saved = (date, specs) => ({ date, projectionVersion: PROJECTION_VERSION, rankVersion: RANK_VERSION, consensusVersion: CONSENSUS_VERSION, specs });
  const old = saved("2026-12-24", before), today = saved("2026-12-25", now);
  assert.equal(pickBaseline([spec], [old]), null, "a file without the field is the same state");
  const [moved] = projectionMovementFor(movementFor([structuredClone(spec)], PROJ_SCALES, old), PROJ_SCALES, old);
  assert.deepEqual([moved.movement, moved.projMovement], [undefined, undefined]);
  const series = historySeries([spec], PROJ_SCALES, [old, today]);
  assert.deepEqual(series.restarts, []);
  assert.deepEqual(series.specs["C|S"].projRaid, [61, 61], "the forecast line runs through the change");
});
