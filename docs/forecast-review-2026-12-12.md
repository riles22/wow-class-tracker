# Forecast review · December 12, 2026

**Keep the current weights through the 12.2 freeze.** The published 12.1 forecast beat carrying the old tiers forward, but Wowhead alone got more main letters right. The strongest simple benchmark was the average of available next-season lists. Freeze a comparison against that blend alongside the existing v13 shadow. Reassess after both 12.2 checkpoints, especially if the blend wins on both main letters and exact tiers.

## What the 12.1 results establish

The [August 11 freeze](../data/forecasts/frozen-2026-08-11.json) covered 40 specs in raid and Mythic+. The targets were [September 1](../data/history/2026-09-01.json) and [September 15](../data/history/2026-09-15.json) publisher consensus. These scores measure agreement with those opinions. Each column counts matches out of 80. Main letters group A+ with A. Exact tiers keep them separate.

| Forecast | +14 main | +28 main | +14 exact | +28 exact |
|---|---:|---:|---:|---:|
| Carry forward | 27 | 27 | 17 | 17 |
| Published v13 | 40 | 41 | 33 | 33 |
| Wowhead at the same cutoff | 47 | 44 | 37 | 34 |
| Next-season lists alone, replay | 56 | 55 | 45 | 44 |
| v14 weights, replay | 52 | 53 | 45 | 46 |

The [source comparison](../data/predictions/s2.json) uses native main letters and maps exact tiers to the consensus scale. Icy Veins covered only Mythic+. Its 23/40 main letters at both checkpoints compare with v13's 21 and 23 on those same cells. The blend uses Wowhead in raid and averages Wowhead and Icy Veins scores in Mythic+.

**Publisher overlap matters.** Omitting those two publishers from the +28 answer leaves Method and Archon. Main-letter matches fall to 33 for v13, 40 for v14 and 41 for the blend. Confidence also needs caution. At both checkpoints v13 matched exactly on 5/16 low, 23/54 medium and 5/10 high cells. The labels describe available evidence. One season with correlated outcomes cannot establish probabilities.

## What changed

The [model](../src/render.mjs) normalizes weights over available inputs. In live consensus, testing and next-season list order, v13 uses 0.35, 0.45 and 0.30. Versions 14 and 15 use 0.10, 0.45 and 0.60, restrict Mythic+ testing to DPS and recenter Dummy Dome scores. Without testing or lists, live consensus supplies the whole base before adjustments. In the historical v14 replay, Wowhead alone supplied at least 89% of the base for 26 raid cells.

Replay used the freeze's recorded commit `397373b`, the saved consensus and outlook, and the original 12.1 marker and eligibility rules. It reproduced all 80 v13 scores, tiers and confidence labels before varying weights and testing rules.

A separate sensitivity check applied today's cycle rules to the June 18 opening and 14 archived PTR posts. Those rules exclude 19 undated writeups out of 31. With that common starting point, the v15 quorum and tuning cutoff changed 15 letters. Main-letter matches went from 54 to 53 at +14 and 55 to 52 at +28. Keep the safeguards to prevent unsupported changes. Their predictive value remains unproven until a new season settles.

## What changed on December 12

In the [initial model update](https://github.com/riles22/wow-class-tracker/commit/d58cb4bbc1c5541ad5d2f1618449861125fba272), three 12.2 forecasts dropped from A+ to A. They are Unholy Death Knight in Mythic+, Restoration Druid in raid and Subtlety Rogue in raid. All 80 live grades and all 80 shadow forecasts stayed the same. The [end-of-day snapshot](../data/history/2026-12-12.json) also includes the later source and PTR changes below.

- DPS requires three distinct creators with a directional opinion in the same bracket before their opinions can move a grade. Multiple claims by one creator count once. The one-creator rule remains for tanks and healers.
- After spec-specific PTR tuning, older writeups, specialist takes and general opinions remain visible with dates but lose their vote. Same-day opinions stay because the stored dates cannot establish order. Mixed tuning can reset evidence without casting a directional vote.
- Confidence counts available types of evidence, counting an expert-driven direction once. With no PTR measurements or outside lists, all 80 cells currently have low confidence. A set review alone contributes no vote. Show the dots as evidence coverage and reserve accuracy estimates for a larger sample of settled seasons.

## Source decisions

**Keep Method with its original publication dates.** The [raid list](https://www.method.gg/guides/tier-list/raiding) from August 10 includes Vengeance at B. The [Mythic+ list](https://www.method.gg/guides/tier-list/mythic-plus) from October 14 has six S grades. Both pages still matched all 80 stored entries. The December check confirms that these are the published letters. It does not establish a December editorial reassessment.

To measure the effect of dropping a source, remove its ratings from a fresh copy of [the roster](../data/specs.json) and rebuild with v15. Each number below counts changed tiers out of 40. Sensitivity measures influence, independent of whether those changes would improve accuracy.

| Source removed | Raid live | Raid forecast | Mythic+ live | Mythic+ forecast |
|---|---:|---:|---:|---:|
| Method | 8 | 15 | 4 | 5 |
| Icy Veins | 10 | 6 | 7 | 11 |
| Archon | 11 | 8 | 6 | 9 |
| Wowhead | 7 | 10 | 6 | 3 |

**Archon returned to Mythic raid throughput on December 12.** The December 12 Mythic sample covers 27 DPS, seven healers and six tanks, with minima of 383, 562 and 1,895 parses respectively. DPS had 274,519 parses in total and a median of 8,950. The December 11 Heroic DPS sample had 1,524,714 parses and a median of 38,893. The dates differ by one day.

The desktop follow-up compared all 40 letter pairs from the same December 12 capture with [the capture tool](../src/archon-capture.mjs). Heroic reproduced all 40 stored letters. Mythic changed nine DPS, five healers and four tanks. Vengeance went from C to A and Augmentation from B to S, the only two-step moves. Consensus v7 resets movement comparisons. Heroic and Mythic numbers remain separate.

Eight live raid grades moved. Blood went from S to A+. Balance, Restoration Druid and Devastation rose from A to A+. Fire and Fury rose from C to B. Brewmaster and Holy Paladin fell from A to B. The change also moved six raid forecast tiers. No Mythic+ tiers, numeric values or sample counts changed in the comparison. A separate refresh of survivability lowered Elemental from S to A and Assassination and Vengeance from A to B.

**Keep the two metrics warnings open.** [WoWMeta's manifest](https://data.wowmeta.com/manifest.json) still gives September 15. All 40 [ratings and sample counts](https://data.wowmeta.com/rankings/midnight/mplus/all/0.json) matched at stored precision. Bloodmallet returned 24 live MID2 profiles dated November 25, before the December 1 patch. Balance, Augmentation and Devastation had no charts. Retain the existing pool until the refreshed profiles pass the patch and season checks together.

## PTR coverage and daily checks

The [Unholy](https://www.wowhead.com/news=384206/interesting-but-bugged-unholy-death-knight-patch-12-2-tier-set-review) and [Survival](https://www.wowhead.com/news=384205/lackluster-gameplay-implications-survival-patch-12-2-tier-set-review) articles assess bonuses. Two new Unholy issues are in the [bug ledger](../data/known-bugs.json). The [official thread](https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748) still ended at post 9.

Before the desktop follow-up, 39 specs lacked a current whole-spec writeup, 37 lacked a set review and 28 in each bracket lacked a current specialist take. Of the 26 missing a writeup and both bracket opinions, start with **Unholy Death Knight, Restoration Druid and Subtlety Rogue**. Their forecast tiers changed in this review. Next, revisit specs whose opinions predate tuning.

The [WCL probe](../src/wcl-probe.mjs) found no usable PTR board in the five candidate zones. The desktop pass added ten signed set reviews and [Seiryoku's Windwalker assessment](https://us.forums.blizzard.com/en/wow/t/windwalker-feedback-ptr-12-3/2442559). That assessment alone moved Windwalker's raid forecast from A to A+, with confidence still low. As of the desktop commit, 38 specs lacked a full writeup and 26 lacked a set review. The six queued videos and two new raid tests await the nightly transcript pass. Recheck testing when a board becomes available and verify its season, bracket and sample before enabling collection.

Run `npm run coverage` for the latest gaps and `npm run audit:creators -- --strict` for creator checks. Sha's December 7 Brewmaster defensive analysis and December 10 damage read cover different claims. Keep both and leave the earlier replaced Mythic+ take superseded.

The latest 30 committed nightly manifests all reported blocked Icy Veins, Wowhead and Archon tier reads. The desktop pass supplies those updates. The heartbeat now checks each publication independently at 26 hours. The digest carries net changes since the prior successful delivery across both jobs.
