import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { savedScore, shownScore, scoreFor, consensusTier, consensusFor, isLiveEra, ptrTierSources, PHASES, sourceSeasonOk,
  seasonRank, aheadSeasonFor, nextPatchTierSources, frozenLettersFor,
  openCycle, cycleAdmits } from "../src/normalize.mjs";

const scales = {
  scales: {
    icyveins: { tiers: ["S", "A+", "A", "B", "C"], values: { S: 100, "A+": 82, A: 66, B: 48, C: 30 } },
    method: { tiers: ["S", "A", "B", "C"], values: { S: 100, A: 72, B: 48, C: 24 } }
  },
  consensus: {
    bands: [
      { tier: "S", min: 88 }, { tier: "A+", min: 74 }, { tier: "A", min: 58 },
      { tier: "B", min: 40 }, { tier: "C", min: 0 }
    ],
    spreadThreshold: 22
  }
};
const sources = [
  { id: "icyveins", name: "Icy Veins", kind: "tier-list", scale: "icyveins" },
  { id: "method", name: "Method", kind: "tier-list", scale: "method" },
  { id: "liquid", name: "Liquid Armory", kind: "reference" }
];

test("scoreFor maps tiers through the scale config", () => {
  assert.equal(scoreFor(scales, "icyveins", "S"), 100);
  assert.equal(scoreFor(scales, "icyveins", "A+"), 82);
  assert.equal(scoreFor(scales, "method", "A"), 72);
});

test("scoreFor returns null for missing ratings", () => {
  assert.equal(scoreFor(scales, "icyveins", null), null);
  assert.equal(scoreFor(scales, "icyveins", undefined), null);
  assert.equal(scoreFor(scales, "icyveins", "—"), null);
});

test("a printed score never crosses the band edge its exact mean missed, live or saved", () => {
  const { bands } = scales.consensus;
  for (const { min, tier } of bands.filter(b => b.min > 0)) {
    const below = bands[bands.findIndex(b => b.tier === tier) + 1].tier;
    assert.equal(shownScore(min - 0.5, scales), min - 1, `${below} just under ${tier}`);
    assert.equal(shownScore(min, scales), min);
    assert.equal(shownScore(min + 0.5, scales), min + 1, "ordinary rounding away from an edge");
    const saved = letter => ({ consensus: { raid: letter }, scores: { raid: min } });
    assert.equal(savedScore(saved(below), "raid", scales), min - 1, "an older snapshot's rounded score");
    assert.equal(savedScore(saved(tier), "raid", scales), min);
  }
  assert.equal(savedScore({ consensus: { raid: "S" }, scores: { raid: 12 } }, "raid", scales), 12, "never bent to fit a letter it does not match");
  assert.equal(savedScore({ consensus: { raid: null }, scores: { raid: null } }, "raid", scales), null);
});

test("scoreFor throws on unknown scale or tier", () => {
  assert.throws(() => scoreFor(scales, "nope", "S"), /Unknown scale/);
  assert.throws(() => scoreFor(scales, "method", "A+"), /not defined in scale/);
});

test("every tier of every scale round-trips through consensus bands to itself or an adjacent band", () => {
  // Single-source consensus should never wildly misplace a rating.
  for (const [, scale] of Object.entries(scales.scales)) {
    for (const tier of scale.tiers) {
      const band = consensusTier(scale.values[tier], scales);
      // A scale without A+ maps its A to A, S to S, etc.
      if (tier in scales.consensus.bands.map(b => b.tier)) {
        assert.equal(band, tier);
      }
    }
  }
  // Explicit round-trips for the icyveins scale (shares all consensus tier names):
  for (const tier of ["S", "A+", "A", "B", "C"]) {
    assert.equal(consensusTier(scales.scales.icyveins.values[tier], scales), tier);
  }
});

test("consensusFor averages sources and flags divergence", () => {
  const c = consensusFor({ icyveins: "A", method: "S" }, sources, scales);
  assert.equal(c.score, 83); // (66 + 100) / 2
  assert.equal(c.tier, "A+");
  assert.equal(c.spread, 34);
  assert.equal(c.diverges, true);
  assert.equal(c.perSource.length, 2);
});

test("consensusFor does not flag close agreement", () => {
  const c = consensusFor({ icyveins: "A+", method: "S" }, sources, scales);
  assert.equal(c.spread, 18);
  assert.equal(c.diverges, false);
});

test("single-source consensus never diverges", () => {
  const c = consensusFor({ icyveins: "B" }, sources, scales);
  assert.equal(c.tier, "B");
  assert.equal(c.diverges, false);
  assert.equal(c.spread, 0);
});

test("consensusFor returns null when nothing is rated", () => {
  assert.equal(consensusFor({}, sources, scales), null);
  assert.equal(consensusFor({ icyveins: null }, sources, scales), null);
  assert.equal(consensusFor(undefined, sources, scales), null);
});

test("reference-kind sources are excluded from consensus", () => {
  const c = consensusFor({ icyveins: "A", liquid: "S" }, sources, scales);
  assert.equal(c.perSource.length, 1);
  assert.equal(c.perSource[0].source, "icyveins");
});

/* ---- era gating: a PTR tier list is a real source that is NOT part of the live mean ---- */

const eraSources = [
  ...sources,
  { id: "icyveins-ptr", name: "Icy Veins (12.1 PTR)", kind: "tier-list", era: "ptr", scale: "icyveins" }
];

test("era:\"ptr\" tier lists are excluded from the live consensus", () => {
  const withPtr = consensusFor({ icyveins: "A", method: "S", "icyveins-ptr": "C" }, eraSources, scales);
  const without = consensusFor({ icyveins: "A", method: "S" }, eraSources, scales);
  // The PTR letter is stored and readable, but it moves neither the mean nor the spread.
  assert.equal(withPtr.score, without.score);
  assert.equal(withPtr.spread, without.spread);
  assert.equal(withPtr.diverges, without.diverges);
  assert.deepEqual(withPtr.perSource.map(p => p.source), ["icyveins", "method"]);
});

test("a spec rated ONLY by a PTR list has no live consensus at all", () => {
  // Not "C", not 0 — null. A 12.1 opinion is not evidence about the patch we are running.
  assert.equal(consensusFor({ "icyveins-ptr": "S" }, eraSources, scales), null);
});

test("era defaults to live when absent, so existing sources are untouched", () => {
  assert.equal(isLiveEra({ id: "icyveins", kind: "tier-list" }), true);
  assert.equal(isLiveEra({ id: "x", kind: "tier-list", era: "live" }), true);
  assert.equal(isLiveEra({ id: "x", kind: "tier-list", era: "ptr" }), false);
});

test("ptrTierSources returns era-gated tier lists only, in registry order", () => {
  assert.deepEqual(ptrTierSources(eraSources).map(s => s.id), ["icyveins-ptr"]);
  assert.deepEqual(ptrTierSources(sources), []);
  assert.deepEqual(ptrTierSources(undefined), []);
  // a metrics-kind source is not a tier list even if it were era-tagged
  assert.deepEqual(ptrTierSources([{ id: "m", kind: "metrics", era: "ptr" }]), []);
});

/* ---------- S2 transition Phase 1: the season-verified consensus rule ---------- */

test("a page that describes the wrong season drops its source from that bracket's consensus", () => {
  const scales = { consensus: { bands: [ { tier: "S", min: 88 }, { tier: "A", min: 58 }, { tier: "B", min: 0 } ], spreadThreshold: 40 },
    scales: { x: { tiers: ["S","A","B"], values: { S: 100, A: 70, B: 40 } } } };
  const sources = [
    { id: "one", name: "One", kind: "tier-list", scale: "x", pages: [{ bracket: "mplus", seasonVerified: "s1" }] },
    { id: "two", name: "Two", kind: "tier-list", scale: "x", pages: [{ bracket: "mplus", seasonVerified: "s2" }] },
  ];
  // Live season s2 (post-launch): the un-flipped S1 list is excluded — the consensus
  // shrinks to the outlets that updated rather than averaging two seasons (DECISION 1).
  const c = consensusFor({ one: "B", two: "S" }, sources, scales, "mplus", "s2");
  assert.equal(c.perSource.length, 1, "only the S2-verified source feeds the mean");
  assert.equal(c.perSource[0].source, "two");
  assert.equal(c.tier, "S");
  // The rule cuts BOTH ways: pre-launch (live season s1) an outlet that flipped EARLY
  // to S2 opinions is equally out — its letters describe a game nobody is playing yet.
  const pre = consensusFor({ one: "B", two: "S" }, sources, scales, "mplus", "s1");
  assert.equal(pre.perSource.length, 1);
  assert.equal(pre.perSource[0].source, "one");
  // Absent seasonVerified = never checked = assumed current: today nothing changes.
  const untagged = [{ id: "u", name: "U", kind: "tier-list", scale: "x", pages: [{ bracket: "mplus" }] }];
  assert.equal(consensusFor({ u: "A" }, untagged, scales, "mplus", "s2").perSource.length, 1);
});

test("sourceSeasonOk is bracket-scoped — an M+ flip does not vouch for the raid page", () => {
  const src = { pages: [
    { bracket: "mplus", seasonVerified: "s2" },
    { bracket: "raid", seasonVerified: "s1" },
  ] };
  assert.equal(sourceSeasonOk(src, "mplus", "s2"), true);
  assert.equal(sourceSeasonOk(src, "raid", "s2"), false);
  // No bracket given (registry-level question): any lagging page marks the source.
  assert.equal(sourceSeasonOk(src, null, "s2"), false);
});

test("PHASES is the single era vocabulary and carries the current cycle", () => {
  // Pinning today's values, so the launch flip is a deliberate edit that fails this
  // test and updates it in the same commit — the same pattern as SNAPSHOT_PHASE.
  assert.equal(PHASES.liveSeason, "s2");     // flipped 2026-08-18 — Season 2 is live
  assert.equal(PHASES.liveLabel, "12.1");
  /* The 12.2 "Eclipse" cycle is OPEN (the open commit, docs/122-ptr-cycle-runbook.md
     Phase 2). Between cycles this lane was NULL — 2026-08-18 to the open — and the take/era
     machinery read as closed while the frozen 12.1 forecast carried the pre-launch read.
     `since` is the creation date of Blizzard's first Eclipse development-notes post (topic
     2437748, 2026-12-03T17:52Z); every forecast input is windowed on it, so it is pinned
     literally beside the marker, which is a data key for the whole cycle. */
  assert.deepEqual(PHASES.ptr, { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" });
  /* The in-season patch (12.1.7 inside Season 2), set by its launch commit: display-only on
     the page, where three build-time era tokens read it and nothing else (off the page,
     validate.mjs's feed patch ceiling and the label-flip gate). A literal pin for the same reason
     as the lines around it — any later edit to it is deliberate and fails here first. */
  assert.deepEqual(PHASES.livePatch, { label: "12.1.7", since: "2026-12-01" });
  /* The chip names the open cycle, "12.2 PTR — ECLIPSE" (owner decision 6, 2026-12-01). */
  assert.equal(PHASES.patchName, "Eclipse");
  /* liveSince is the flip date (2026-08-19 audit, B2): drawer metric rows older than it
     get a visible previous-season tag. It must move WITH liveSeason at every flip, so it
     is pinned here beside it — the flip edit updates both or fails this test. */
  assert.equal(PHASES.liveSince, "2026-08-18");
  assert.match(PHASES.liveSince, /^\d{4}-\d{2}-\d{2}$/);
  /* Shape, not value: a livePatch belongs to ONE season and must postdate its opening.
     The next season's flip moves liveSince forward, so a livePatch left set would put
     "12.1.5" on the next season's chip while the label-flip gate stayed silent. This reds
     that flip commit until livePatch goes back to null (2026-09-26 review finding). */
  assert.ok(PHASES.livePatch === null ||
    (/^\d{4}-\d{2}-\d{2}$/.test(PHASES.livePatch.since) && PHASES.livePatch.since > PHASES.liveSince),
    `PHASES.livePatch ${JSON.stringify(PHASES.livePatch)} must be null or dated after liveSince ${PHASES.liveSince} — reset it to null at every season flip`);
  /* DECISION 3 as amended 2026-08-12: the sunset happens AT the flip, so ptrSunset is
     dead weight — the FIELD is deleted, not set false. Assert absence, so resurrecting
     it is a deliberate edit that fails here first. */
  assert.ok(!("ptrSunset" in PHASES), "ptrSunset was deleted at the flip (DECISION 3 amendment) — do not resurrect it");
});

/* The launch date must be a real day that has already happened (2026-09-26 review
   finding). The 12.1.5 launch branch was pre-staged before Blizzard announced the release
   date, so it carried a far-future placeholder `since` plus a marker comment beside it in
   src/normalize.mjs, both replaced on launch morning (docs/1215-launch-runbook.md, B5).
   Nothing else reds if that edit is skipped: the chip already reads 12.1.5 and the
   label-flip gate is silent, while the two skills that read `since` (the refresh-metrics
   Bloodmallet adoption hold and the watch-creators live-framing rule) would wait for the
   placeholder year. This makes CI and the nightly's `npm test` red instead. The marker is
   assembled at run time so this file never contains it: B5's leftover check and the
   runbook's `git grep` both scan this file and must find nothing here. */
test("PHASES.livePatch.since is a real ISO date no later than today (UTC), with no placeholder marker left in normalize.mjs", () => {
  const marker = ["FIX", "TURE"].join("");
  const src = readFileSync(new URL("../src/normalize.mjs", import.meta.url), "utf8");
  assert.ok(!src.includes(marker),
    `src/normalize.mjs still carries a ${marker} marker: the pre-staged placeholder comment beside PHASES.livePatch ` +
    `and its placeholder date are replaced together on launch morning (docs/1215-launch-runbook.md, B5)`);
  if (PHASES.livePatch == null) return; // no in-season patch recorded: nothing to date
  const since = PHASES.livePatch.since;
  const iso = typeof since === "string" && /^\d{4}-\d{2}-\d{2}$/.test(since);
  const [y, m, d] = iso ? since.split("-").map(Number) : [];
  assert.ok(iso && new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10) === since,
    `PHASES.livePatch.since must be a real calendar date written YYYY-MM-DD, got ${JSON.stringify(since)}`);
  const today = new Date().toISOString().slice(0, 10);
  assert.ok(since <= today,
    `PHASES.livePatch.since ${since} is later than today (${today} UTC). A future date is always wrong: livePatch ` +
    `is set by the launch commit once the patch is already live, so since records a day that has happened. A future ` +
    `value can only be a placeholder or a typo, and the skills that read it (the refresh-metrics Bloodmallet adoption ` +
    `hold, the watch-creators live-framing rule) would wait for that date with no other gate objecting. Set it to the ` +
    `real US release date (docs/1215-launch-runbook.md, B5).`);
});

/* ---- the season-ahead predicate + the frozen lane (2026-08-09) ---------------------
   Wowhead published its Season-2 lists before Season 2 existed, which the pipeline had no
   vocabulary for: seasons were only ever compared for EQUALITY, so "behind" and "ahead"
   were the same fact. These pin both directions. */

const aheadScales = {
  scales: { s: { tiers: ["S", "A", "B"], values: { S: 100, A: 70, B: 40 } } },
  consensus: { bands: [{ tier: "S", min: 88 }, { tier: "A", min: 58 }, { tier: "B", min: 0 }], spreadThreshold: 22 }
};
const mk = (id, pages, extra = {}) => ({ id, name: id, kind: "tier-list", scale: "s", pages, ...extra });

test("seasonRank orders the declared seasons and refuses an unknown id", () => {
  assert.equal(seasonRank("s1"), 0);
  assert.equal(seasonRank("s2"), 1);
  assert.equal(seasonRank("s3"), 2, "s3 was declared on 2026-12-01, ahead of the 12.2 cycle");
  assert.equal(seasonRank("s99"), null, "an undeclared season must not sort — it must be visible as unknown");
  // Declared, never string-compared: "s10" would sort below "s2" lexically.
  assert.equal(seasonRank("s10", ["s1", "s2", "s10"]), 2);
});

test("aheadSeasonFor is bracket-scoped: an M+-only flip is a next-patch opinion in M+ and nothing in raid", () => {
  const src = mk("w", [{ bracket: "mplus", seasonVerified: "s2" }, { bracket: "raid", seasonVerified: "s1" }]);
  assert.equal(aheadSeasonFor(src, "mplus", "s1"), "s2");
  assert.equal(aheadSeasonFor(src, "raid", "s1"), null);
  // ...and the same source is still a normal consensus member in the bracket it has not flipped.
  assert.equal(sourceSeasonOk(src, "raid", "s1"), true);
  assert.equal(sourceSeasonOk(src, "mplus", "s1"), false);
});

test("aheadSeasonFor refuses a half-flipped bracket rather than mixing two seasons in one term", () => {
  // raid DPS has flipped, raid Healer has not: the outlet is mid-rebuild.
  const src = mk("w", [
    { bracket: "raid", role: "DPS", seasonVerified: "s2" },
    { bracket: "raid", role: "Healer", seasonVerified: "s1" }
  ]);
  assert.equal(aheadSeasonFor(src, "raid", "s1"), null, "half-flipped is not an ahead opinion");
  assert.equal(sourceSeasonOk(src, "raid", "s1"), false, "and it is out of the consensus too — it goes dark, never mixed");
});

/* ---- ancillary pages and the season gate (2026-08-19 audit, C1) --------------------
   Pages marked `ancillary: true` feed encounter-tiers/metrics, never the letter
   consensus — so they must not gate it. At the S2 transition Archon's retired S1
   per-dungeon page (un-reverifiable upstream) kept the outlet's fully S2-verified M+
   tier lists dark for weeks. These pin the exclusion in BOTH predicates, because
   sourceSeasonOk and aheadSeasonFor must read the same page set or the structural
   consensus/forecast mutual exclusion breaks. */

test("an ancillary page's season does not darken the bracket's consensus", () => {
  // The Archon shape at the S2 transition: main M+ pages verified s2, the retired
  // per-dungeon encounter page still s1.
  const src = mk("a", [
    { bracket: "mplus", role: "DPS", seasonVerified: "s2" },
    { bracket: "mplus", role: "Healer", seasonVerified: "s2" },
    { bracket: "mplus", role: "All", seasonVerified: "s1", ancillary: true },
  ]);
  assert.equal(sourceSeasonOk(src, "mplus", "s2"), true,
    "a page that feeds no letters must not keep verified letters out of the consensus");
  // ...while a MAIN page at the wrong season still darkens the bracket, exactly as before.
  const lagging = mk("a", [
    { bracket: "mplus", role: "DPS", seasonVerified: "s1" },
    { bracket: "mplus", role: "All", seasonVerified: "s1", ancillary: true },
  ]);
  assert.equal(sourceSeasonOk(lagging, "mplus", "s2"), false);
});

test("aheadSeasonFor ignores ancillary pages the same way — same page set, both predicates", () => {
  // Main pages ahead, ancillary page still on the live season: the outlet IS ahead.
  const src = mk("w", [
    { bracket: "mplus", seasonVerified: "s2" },
    { bracket: "mplus", role: "All", seasonVerified: "s1", ancillary: true },
  ]);
  assert.equal(aheadSeasonFor(src, "mplus", "s1"), "s2",
    "an ancillary page must not read as a mid-rebuild split");
  // And an UNLABELLED ancillary page does not trip the half-labelled throw.
  const halfLabelled = mk("w", [
    { bracket: "mplus", seasonVerified: "s2" },
    { bracket: "mplus", role: "All", ancillary: true },
  ]);
  assert.equal(aheadSeasonFor(halfLabelled, "mplus", "s1"), "s2");
});

test("a partially-labelled bracket is an error, not a silent not-ahead", () => {
  // seasonVerified is agent-writable; an unwritten field must never be a silent switch
  // over a third of every raid forecast.
  const src = mk("w", [{ bracket: "raid", seasonVerified: "s2" }, { bracket: "raid" }]);
  assert.throws(() => aheadSeasonFor(src, "raid", "s1"), /mixes season-verified and unverified/);
  // Absent on EVERY page is different: "never checked" is read as current.
  assert.equal(aheadSeasonFor(mk("u", [{ bracket: "raid" }]), "raid", "s1"), null);
});

test("aheadSeasonFor refuses an unknown season rather than sorting it last", () => {
  assert.throws(() => aheadSeasonFor(mk("w", [{ bracket: "raid", seasonVerified: "s9" }]), "raid", "s1"),
    /unknown season "s9"/);
});

test("a source is never both a consensus member and a next-patch input", () => {
  // Exhaustive over every labelling a two-page source can carry, in both brackets, at
  // both live seasons. Mutual exclusion is structural (aheadSeasonFor requires exactly
  // the condition that makes sourceSeasonOk false) — this pins it against future edits.
  const labels = ["s1", "s2", undefined];
  let checked = 0;
  for (const raid of labels) for (const mplus of labels) for (const live of ["s1", "s2"]) {
    const src = mk("w", [
      { bracket: "raid", ...(raid ? { seasonVerified: raid } : {}) },
      { bracket: "mplus", ...(mplus ? { seasonVerified: mplus } : {}) }
    ]);
    for (const bracket of ["raid", "mplus"]) {
      const inConsensus = sourceSeasonOk(src, bracket, live);
      const inNextPatch = nextPatchTierSources([src], bracket, live).length > 0;
      assert.ok(!(inConsensus && inNextPatch),
        "double-counted: raid=" + raid + " mplus=" + mplus + " live=" + live + " bracket=" + bracket);
      checked++;
    }
  }
  assert.equal(checked, 36);
});

test("at liveSeason s2 a season-ahead source re-enters the consensus and leaves the next-patch term", () => {
  const src = mk("w", [{ bracket: "raid", seasonVerified: "s2" }]);
  assert.equal(nextPatchTierSources([src], "raid", "s1").length, 1);
  assert.equal(sourceSeasonOk(src, "raid", "s1"), false);
  // The whole point of keying on season rather than era: the flip needs no owner action.
  assert.equal(nextPatchTierSources([src], "raid", "s2").length, 0);
  assert.equal(sourceSeasonOk(src, "raid", "s2"), true);
});

test("an era:ptr list stays a next-patch input regardless of season", () => {
  const ptr = mk("x-ptr", [{ bracket: "mplus", seasonVerified: "s2" }], { era: "ptr" });
  assert.equal(nextPatchTierSources([ptr], "mplus", "s1").length, 1);
  // NOTE: era:"ptr" does NOT self-repair at the flip — it still occupies the next-patch
  // slot while describing the season we are running. That is the documented 08-18 one-shot
  // (retype or merge icyveins-ptr); this test states the behaviour so the flip cannot
  // silently inherit it.
  assert.equal(nextPatchTierSources([ptr], "mplus", "s2").length, 1);
});

test("the declared seasons: s3 (12.2) is known ahead of its cycle, and liveSeason has not moved", () => {
  /* A literal pin, like the PHASES pin above: appending a season is a deliberate edit that
     fails here first. "s3" went in on 2026-12-01, before the 12.2 cycle and before Season 3,
     for two readers that need the id early: validation accepts `seasonVerified: "s3"` only
     once it is declared (an outlet that publishes Season 3 early must be recordable as
     ahead, not fail the night), and the 12.2 forecast's target season is found by label
     (snapshot.mjs predictionSeason). Declaring it moves nothing: liveSeason is still "s2",
     and every reader keys on liveSeason's own position, never on the last entry. */
  assert.deepEqual(PHASES.seasonOrder, ["s1", "s2", "s3"]);
  assert.deepEqual(PHASES.seasonLabels, { s1: "12.0.7", s2: "12.1", s3: "12.2" });
  assert.equal(seasonRank(PHASES.liveSeason), 1, "declaring the next season must not move the live one");
  // No registry page verifies s3 yet, so nothing is ahead and nothing leaves the consensus.
  const ahead = mk("w", [{ bracket: "raid", seasonVerified: "s3" }]);
  assert.equal(aheadSeasonFor(ahead, "raid"), "s3", "an early Season 3 page reads as ahead of the live season");
  assert.equal(sourceSeasonOk(ahead, "raid"), false);
});

test("openCycle and cycleAdmits: no cycle admits everything, an open cycle only its own dates", () => {
  // Between cycles: null, and nothing is scoped. This is what keeps the page unchanged
  // while PHASES.ptr is null.
  assert.equal(openCycle({ ...PHASES, ptr: null }), null);
  for (const date of ["2026-08-10", "2031-01-01", undefined, null]) assert.equal(cycleAdmits(null, date), true);

  // An open cycle: marker, patch (the label with " PTR" stripped, before and after launch
  // drops the suffix) and the recorded start date.
  const onPtr = openCycle({ ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } });
  assert.deepEqual(onPtr, { marker: "12.2 PTR", patch: "12.2", since: "2026-12-03" });
  assert.equal(openCycle({ ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2", since: "2026-12-03" } }).patch, "12.2");
  assert.equal(openCycle({ ...PHASES, ptr: { marker: "12.2 PTR", since: "2026-12-03" } }).patch, "12.2",
    "a missing label falls back to the marker, as validate.mjs's cycle patch does");
  assert.equal(cycleAdmits(onPtr, "2026-12-03"), true, "the opening day is inside the cycle");
  assert.equal(cycleAdmits(onPtr, "2026-12-04T10:00:00Z"), true, "a timestamp is read by its date");
  assert.equal(cycleAdmits(onPtr, "2026-12-02"), false);
  assert.equal(cycleAdmits(onPtr, "2026-08-10"), false, "a closed cycle's evidence is not this cycle's");

  // Fail closed, both ways: undated evidence, and a cycle with no usable start date.
  for (const date of [undefined, null, "", 20261204]) assert.equal(cycleAdmits(onPtr, date), false);
  for (const since of [undefined, null, "Dec 3", "2026-13-45", 20261203]) {
    const cycle = openCycle({ ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2 PTR", since } });
    assert.equal(cycle.since, null, `since ${JSON.stringify(since)} is not a date`);
    assert.equal(cycleAdmits(cycle, "2031-01-01"), false, "a cycle with no start date admits nothing");
  }
});

test("an open cycle records the date it opened", () => {
  /* Inert while PHASES.ptr is null. The commit that opens a cycle sets `since` to the date
     of Blizzard's first development-notes post for it; without one the forecast admits no
     dated evidence for the whole cycle (cycleAdmits fails closed), which is safe and
     silent, so this is where it is made loud. Not in the future: evidence cannot predate
     the day it is read. */
  if (PHASES.ptr == null) return;
  assert.match(String(PHASES.ptr.since), /^\d{4}-\d{2}-\d{2}$/, "PHASES.ptr.since must be the ISO date the cycle opened");
  assert.equal(openCycle().since, PHASES.ptr.since);
  assert.ok(PHASES.ptr.since <= new Date().toISOString().slice(0, 10), "the cycle cannot have opened after today");
  assert.ok(PHASES.ptr.since > PHASES.liveSince, "a cycle opens after the season it follows went live");
});

test("PHASES.seasonOrder contains liveSeason and every season the labels declare", () => {
  assert.ok(PHASES.seasonOrder.includes(PHASES.liveSeason));
  for (const season of Object.keys(PHASES.seasonLabels)) assert.ok(PHASES.seasonOrder.includes(season), season);
  // The live label must be the live season's own label, or a next-season column would
  // inherit the wrong patch string.
  assert.equal(PHASES.liveLabel, PHASES.seasonLabels[PHASES.liveSeason]);
});

test("a season-ahead source contributes its frozen final-season letters instead of dropping out", () => {
  const srcs = [mk("a", [{ bracket: "raid", seasonVerified: "s1" }]), mk("w", [{ bracket: "raid", seasonVerified: "s2" }])];
  const ratings = { a: "A", w: "S" };  // w's CURRENT letter describes s2 and must not be used
  const without = consensusFor(ratings, srcs, aheadScales, "raid", "s1");
  assert.equal(without.perSource.length, 1, "no archive -> the outlet simply drops out, as before");

  const frozen = { w: { tier: "B", frozenAt: "2026-08-08" } };
  const withFrozen = consensusFor(ratings, srcs, aheadScales, "raid", "s1", frozen);
  assert.equal(withFrozen.perSource.length, 2);
  assert.equal(withFrozen.frozenCount, 1);
  const w = withFrozen.perSource.find(p => p.source === "w");
  assert.equal(w.tier, "B", "the FROZEN letter, never the live s2 one");
  assert.equal(w.lane, "frozen");
  assert.equal(w.frozenAsOf, "2026-08-08");
  assert.equal(withFrozen.perSource.find(p => p.source === "a").lane, undefined, "live contributors carry no lane key");
  assert.equal(withFrozen.score, 55);  // (70 + 40) / 2
});

test("the frozen lane is never consulted for a source that still describes the live season", () => {
  const srcs = [mk("a", [{ bracket: "raid", seasonVerified: "s1" }])];
  const c = consensusFor({ a: "A" }, srcs, aheadScales, "raid", "s1", { a: { tier: "B", frozenAt: "2020-01-01" } });
  assert.equal(c.perSource[0].tier, "A", "a live source uses its live letter even if an archive record exists");
  assert.equal(c.frozenCount, 0);
});

test("the frozen lane goes cold by itself when liveSeason advances", () => {
  const srcs = [mk("w", [{ bracket: "raid", seasonVerified: "s2" }])];
  const archive = { s1: { w: { raid: { frozenAt: "2026-08-08", letters: { "Death Knight|Blood": "B" } } } } };
  // At s1 the record is found and used...
  assert.deepEqual(frozenLettersFor(archive, "Death Knight|Blood", "raid", "s1"), { w: { tier: "B", frozenAt: "2026-08-08" } });
  // ...and at s2 the lookup lands on a season that does not exist, so nothing is consulted.
  assert.equal(frozenLettersFor(archive, "Death Knight|Blood", "raid", "s2"), null);
  const at2 = consensusFor({ w: "S" }, srcs, aheadScales, "raid", "s2", frozenLettersFor(archive, "Death Knight|Blood", "raid", "s2"));
  assert.equal(at2.perSource[0].tier, "S", "post-flip the outlet is simply live again");
  assert.equal(at2.frozenCount, 0);
});

test("the frozen lane is bracket-scoped and a missing letter degrades to the live-only mean", () => {
  const srcs = [mk("a", [{ bracket: "raid", seasonVerified: "s1" }]),
                mk("w", [{ bracket: "raid", seasonVerified: "s2" }])];
  // Archive holds M+ only: raid must not borrow it.
  const archive = { s1: { w: { mplus: { frozenAt: "2026-08-08", letters: { "X|Y": "B" } } } } };
  assert.equal(frozenLettersFor(archive, "X|Y", "raid", "s1"), null);
  const c = consensusFor({ a: "A", w: "S" }, srcs, aheadScales, "raid", "s1", frozenLettersFor(archive, "X|Y", "raid", "s1"));
  assert.equal(c.perSource.length, 1, "no raid record -> the live-only mean, never an invented letter");
  assert.equal(c.frozenCount, 0);
});

test("consensusFor with no frozen argument is unchanged from before the lane existed", () => {
  const srcs = [mk("a", [{ bracket: "raid" }]), mk("b", [{ bracket: "raid" }])];
  const c = consensusFor({ a: "S", b: "B" }, srcs, aheadScales, "raid", "s1");
  assert.equal(c.tier, "A");
  assert.equal(c.score, 70);
  assert.equal(c.spread, 60);
  assert.equal(c.frozenCount, 0);
  assert.ok(c.perSource.every(p => p.lane === undefined));
});
