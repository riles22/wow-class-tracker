# refresh-metrics run log

Keep the newest ~20 entries. Prune only in a local or interactive run, and first move any lesson
that lives only in the entries being dropped into reference/ and its rule into SKILL.md in one line:
the nightly publishes data/, dist/ and these logs but never those files, so a nightly prune can
delete a rule but cannot save it. Pruned 2026-08-15 (these four logs held 64-78 entries each, and none had ever been pruned):
watch-creators had reached 270KB, over the Read tool's 262,144-byte gate, so a bare Read of it
returned NOTHING. Pruned again: refresh-metrics and watch-creators by the 2026-09-30
nightly, ptr-watch and refresh-tiers on 2026-10-06.
check-skill-logs.mjs warns, and the nightly digest names the log, once one passes 200,000
bytes in a Windows checkout.

This file holds NO machine state. The seen-set moved to structured data on 2026-08-08
(pending-transcripts.json seen[]/skipped[]/videos[] plus take urls) precisely because
regexing ids out of this prose absorbed 231 ordinary English words into a 950-entry set;
parse counts are logged "for the record" behind no gate. It is narrative memory, and it is
prunable. Durable RULES belong in SKILL.md, not here — the 2026-08-15 prune had to promote
~31KB of parser traps out of the prune range first, because they existed nowhere else.

Entries are sorted NEWEST FIRST by date. Two forms are in use ("- <date>" and "## <date>"),
they interleave, and refresh-tiers was chronologically scrambled before this prune — so sort
by parsed DATE, never by position. Never cite this file from anywhere else, by line NUMBER
or by phrase: a prune deletes both. On 2026-10-06 three files still pointed at refresh-tiers
entries pruned weeks earlier. A rule other files need goes in SKILL.md; when an entry's
history matters, cite the commit that added it.

## 2027-01-01T18:32:36.000Z — nightly agent notes

- 2027-01-01 nightly: SimC MID2_Raid HEAD 830674e611 (Last-Modified 2027-01-01, hotfix 2026-12-28) merged 24 DPS specs, largest move 1.3%. Bloodmallet unchanged since the 2026-12-30 re-sim: nothing merged; Devourer DH still held back (AoE targets up to +93.8%, past maxValueMovePct), for a person: approve with value_move_ack or wait for the next re-sim. Murlok 40/40 (2027-01-01). Mythicstats period 1096 40/40 success. WoWMeta unchanged (2026-09-15). WCL raid 360/360, M+ 320/320. Archon walled.
- Shown changes (src/shown-changes.mjs): consensus unchanged in both brackets; the 12.2 forecast M+ moved one letter from the refreshed live top-key inputs, Frost Death Knight A+ 87 -> S 88, and three scores inside their letters (Vengeance DH 77 -> 76, Brewmaster 64 -> 65, Assassination 78 -> 79). Raid forecast unchanged.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2027-01-01 (~15:08-15:10 UTC, local scheduled run) — Archon numbers and survivability · PTR testing pages not due

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 01-01; the Heroic numbers 12-31; the M+ score and M+ Popularity 01-01 for DPS and tanks and 12-31 for healers. Medians moved -0.1% to +0.2%. Largest: Discipline Mythic -4.5%, Guardian Mythic -1.8%, Frost Mage M+ score -0.6%. No value-move finding.
- Survivability (Mythic raid): 40 tiers read, 1 changed: Brewmaster A → B.
- Warcraft Logs PTR testing: skipped, because the last read was on 12-30 and the step runs at most every third day. Next due 2027-01-02.
- Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).

## 2026-12-31T18:09:59.000Z — nightly agent notes

- 2026-12-31 nightly: SimC MID2_Raid HEAD 4b93d5f3f9 (Last-Modified 2026-12-31, hotfix 2026-12-28) merged 24 DPS specs, largest move 10.5%. Bloodmallet unchanged since the 2026-12-30 re-sim: nothing merged; Devourer DH still held back (AoE targets up 67-94%, past maxValueMovePct), for a person: approve with value_move_ack or wait for the next re-sim. Murlok 40/40 (2026-12-31, new /rankings/specs/ URLs in the receipt). Mythicstats period 1096 40/40 success. WoWMeta unchanged (2026-09-15). WCL raid 360/360, M+ 320/320. Archon walled.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-31 (~15:27-15:30 UTC, local run) — Archon numbers and survivability · PTR testing pages not due

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-31; the Heroic numbers, the M+ score and M+ Popularity 12-30. Medians moved -0.1% to +0.3%. Largest: Vengeance Mythic +2.3%, Discipline Heroic +1.4%, Discipline Mythic -1.0%. No value-move finding.
- Survivability (Mythic raid): 40 tiers read, 2 changed: Devastation and Fury Warrior B → C.
- Warcraft Logs PTR testing: skipped, because the last read was on 12-30 and the step runs at most every third day. Next due 2027-01-02.
- Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. Murlok's rows are from 12-26, the last day its limit allows: the next nightly is the first with the collector for its new pages (merged 12-30). The manifest was left alone (partial run).

## 2026-12-30T18:02:10.000Z — nightly agent notes

- 2026-12-30 nightly: SimC MID2_Raid HEAD e25a00432c (Last-Modified 2026-12-30, hotfix 2026-12-28) merged 24 DPS specs, largest move 11.7%. Bloodmallet re-simmed all 24 charts 2026-12-30 on MID2: 23 merged; Devourer DH held back (AoE targets up 67-94%, past maxValueMovePct), for a person: approve with value_move_ack or wait for the next re-sim. Mythicstats period 1096 invalid (population unverified), held. Murlok DPS page 404, held. WoWMeta unchanged (2026-09-15). WCL raid 360/360, M+ 320/320. Archon walled.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok unreachable, bloodmallet partial, simulationcraft success, mythicstats parse_error, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-30 (~15:08-15:14 UTC, local run) — Archon numbers and survivability · PTR testing pages read, both held

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-30; the Heroic numbers, the M+ score and M+ Popularity 12-29. Medians moved 0.0% to +0.2%. Largest: Discipline Mythic +2.2%, Fire Mythic +1.2%, Preservation Heroic -1.0%. No value-move finding.
- Survivability (Mythic raid): 40 tiers read, 6 changed. Frost Mage B → C, Blood S → A, Brewmaster S → A, Protection Paladin A → B, Vengeance A → C, Guardian B → C. Most of yesterday's tank moves went back.
- Warcraft Logs PTR testing (last read 12-27, so due): four pages read as page text. Raid: "No data available in table" on Normal, Heroic and Mythic, because nobody has tested in the last week; held, and the rows of 12-18 stand. M+: 27 damage specs, 75 runs for the median spec in two weeks against the 85 it needs; held. Both registry entries carry today's date as the last read. No letter moved with this step.
- Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).

## 2026-12-29T18:20:01.000Z — nightly agent notes

- 2026-12-29 nightly: SimC MID2_Raid HEAD c48e56e447 (Last-Modified 2026-12-29) merged 24 DPS specs. Mythicstats period 1095: 39 rows applied, Outlaw Rogue retired by the collector. Murlok DPS page 404, held. WoWMeta unchanged (2026-09-15). Bloodmallet 22/24 identical, Ret and Sub error body, nothing merged. WCL raid 359/360 (Enhancement encounter 3455 future-timestamp cut), M+ 320/320. Archon walled.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok unreachable, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid partial, wcl-leaderboard-mplus success.

## 2026-12-29 (~15:08-15:14 UTC, local scheduled run) — Archon numbers and survivability

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-29; the Heroic numbers, the M+ score and M+ Popularity 12-28. Medians moved 0.0% to +0.4%. Largest: Survival Mythic +0.9%, Restoration Shaman Heroic and Augmentation Heroic 0.6% either way. No value-move finding.
- Survivability (Mythic raid): 40 tiers read, 6 changed. Blood B → S, Protection Warrior A → S, Protection Paladin C → A, Vengeance B → A, Guardian C → B, Destruction C → B. This list swings a lot for tanks: Blood and Protection Paladin went two steps up a day after going one or two down.
- Warcraft Logs PTR testing was not due (last read 2026-12-27; next 12-30). Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).

## 2026-12-29 (~00:46-00:52 UTC, local run started by hand) — Archon numbers unchanged, 2 survivability tiers moved

- Archon: 9 pages, 0 metric rows written. Every series equals the stored one in value and parse count, although the pages say they were updated on 12-28 at 12:00 UTC.
- Survivability (Mythic raid): 40 tiers read, 2 changed. Frost Mage and Devastation C → B.
- Warcraft Logs PTR testing was not due (last read 2026-12-27; next 12-30). Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly, which had read them at about 21:10 UTC on 12-28, and were not touched. The manifest was left alone (partial run).

## 2026-12-28T21:10:42.000Z — nightly agent notes

- 2026-12-28 nightly: Mythicstats 40 rows (period 1095) applied from the collector, values unchanged (coverage 12-26, partial). Murlok 404 held (40 rows 12-26). SimC MID2_Raid new HEAD 5ed15ac26a, 24 specs merged as of 12-28. Bloodmallet 22/24 charts identical to the 12-23 pool, Retribution and Subtlety error bodies; nothing merged. WoWMeta 40 rows identical, date frozen at 09-15. WCL collector: raid 360 and M+ 320 rows success. Archon walled.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok unreachable, bloodmallet partial, simulationcraft success, mythicstats partial, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-28 (~15:58-16:10 UTC, local scheduled run) — Archon numbers and survivability

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-28; Heroic DPS and HPS 12-27; M+ score and M+ Popularity 12-27 (healer and tank rows 12-28). Medians moved -0.0% to +0.3%. Largest: Fire Mythic +1.7%, Protection Warrior Heroic +1.1%. No value-move finding.
- Survivability: 40 tiers read, 5 changed. Blood S → B, Protection Warrior S → A, Vengeance A → B, Protection Paladin B → C, Survival C → B. Brewmaster is alone in S among tanks.
- Warcraft Logs PTR testing was not due (last read 2026-12-27; next 12-30). Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).

## 2026-12-27T17:08:57.000Z — nightly agent notes

- 2026-12-27 nightly: Mythicstats 40 rows (period 1095) applied from the collector; Murlok receipt unreachable (DPS page HTTP 404), stored 40 rows of 12-26 kept; check-stable-metrics OK. WCL raid 360 and M+ 320 rows success, no retired rows. SimC MID2_Raid new HEAD c27c4a3e83 (Last-Modified 12-27), 24 specs merged, all moves under 0.6%. Bloodmallet 22/24 identical (Ret, Sub error body), nothing merged. WoWMeta 40 rows identical, snapshot 09-15. Archon walled.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok unreachable, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-27 (~15:27-15:35 UTC, local scheduled run) — Archon numbers and survivability; Warcraft Logs PTR testing read and held

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-27; Heroic DPS and HPS 12-26; M+ score and M+ Popularity 12-26 (healer rows 12-27). Medians moved +0.0% to +0.4%. Largest: Destruction Mythic +1.5%, Protection Paladin Heroic +1.0%. No value-move finding. Survivability: 40 tiers read, 0 changed.
- **Warcraft Logs PTR testing (four statistics pages, `get_page_text`, no challenge): both series held.** Normal, Heroic and Mythic raid each read "No data available in table" for the last week, so the raid rows of 2026-12-18 stand. M+ has 27 specs with a median of 52 runs in two weeks (85 needed), so there are still no M+ rows. Both entries are stamped 2026-12-27 as a held read; the next is due 2026-12-30.
- Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).

## 2026-12-26T16:41:21.000Z — nightly agent notes

- 2026-12-26 nightly (second run): Murlok 40 rows (12-26) and Mythicstats 40 rows (period 1095) applied from the collector; check-stable-metrics OK. WCL raid 360 and M+ 320 rows success (yesterday's two future-timestamp cuts cleared), no retired rows. SimC MID2_Raid HEAD 852a46667b unchanged, 24 specs identical. Bloodmallet 22/24 identical (Ret, Sub error body). WoWMeta 40 rows identical, snapshot 09-15. Archon walled.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-26 (~15:10 UTC, local scheduled run) — Archon numbers and survivability

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-26; Heroic DPS and HPS, M+ score and M+ Popularity 12-25 (tank M+ rows 12-26). Medians moved +0.0% to +0.5%. Largest: Brewmaster Heroic +1.3%, Outlaw Mythic +1.0%. No value-move finding. Survivability: 40 tiers read, 0 changed.
- Warcraft Logs PTR testing was not due (last read 2026-12-24; next 12-27). Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).
- Browser note: closing a tab in the middle of the lane made the next call name another tab as the only valid one. Reading the tab list again fixed it. Close the run's tabs after the last read.

## 2026-12-26T13:35:35.000Z — nightly agent notes

- 2026-12-26 nightly: Murlok 40 rows (12-26) and Mythicstats 40 rows (period 1095) applied from the collector; check-stable-metrics OK. SimC MID2_Raid HEAD 852a46667b, 24 DPS rows at 12-26. Bloodmallet 22/24 charts identical to stored (Ret, Sub error body). WoWMeta 40 rows identical, snapshot 09-15. WCL raid 360 rows success, M+ 318 rows partial (2 future-timestamp cuts). Archon walled.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus partial.

## 2026-12-25T17:27:23.000Z — nightly agent notes

- 2026-12-25 nightly: Murlok 40 rows (source date 12-25) and Mythicstats period 1095 40 rows (sum 99.9) applied from the collector receipts; check-stable-metrics OK. SimC HEAD 3071974863 (hotfix 2026-12-18), 24 rows at Last-Modified 12-25, max move 0.32%. Bloodmallet 22/24 unchanged since 12-23 (Ret Paladin, Sub Rogue error body, stored 12-16). WoWMeta unchanged (snapshotDate 2026-09-15). WCL collector success: raid 360, M+ 320 rows. Archon blocked.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-25 (~15:10 UTC, local scheduled run) — Archon numbers and survivability

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-25; Heroic DPS and HPS, M+ score and M+ Popularity 12-24 (healer M+ rows 12-25). Medians moved +0.0% to +0.6%. Largest: Augmentation Heroic +1.2%, Discipline Mythic HPS +1.1%, Elemental Mythic +0.8%. No value-move finding.
- Survivability: 10 of 40 changed, all one step up. A → S: Elemental, Enhancement, Brewmaster. B → A: Subtlety, Marksmanship, Windwalker, Restoration Shaman, Mistweaver, Restoration Druid, Preservation. It feeds no letter.
- Warcraft Logs PTR testing was not due (last read 2026-12-24; next 12-27). Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).

## 2026-12-24 (~21:45 UTC, second local run, started by hand) — Archon has not re-cut its numbers since the morning

- All seven number series and survivability equal the stored rows, parse counts included, so nothing was written and every `asOf` stands. `lastUpdated` reads 2026-12-24 on all nine pages, which is a page date.
- Warcraft Logs PTR testing was not due (last read 2026-12-24; next 12-27). Murlok, Mythicstats, Bloodmallet, WoWMeta, SimulationCraft and the live Warcraft Logs rows were refreshed by the nightly at 17:29 UTC and not touched. The manifest was left alone (partial run).

## 2026-12-24T17:29:15.000Z — nightly agent notes

- 2026-12-24 nightly: Murlok 40 rows (source date 12-24) and Mythicstats period 1095 40 rows (sum 100.1) applied from the collector receipts. SimC HEAD 40e422ee41 (hotfix 2026-12-18), 24 rows at Last-Modified 12-24. Bloodmallet 22/24 (Ret Paladin, Sub Rogue error body, stored 12-16). WoWMeta unchanged (snapshotDate 2026-09-15). WCL collector success: raid 360, M+ 320 rows. Archon blocked.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-24 (~14:50-15:10 UTC, local scheduled run) — Archon numbers and survivability; the PTR testing read is held again

- Archon: 9 pages, 200 metric rows. Mythic DPS and HPS and raid Popularity carry 12-24; Heroic DPS and HPS, M+ score and M+ Popularity 12-23 (healer Popularity 12-24). Medians moved +0.0% to +0.5%. Largest: Blood Heroic +1.4%, Protection Warrior Mythic +1.2%, Discipline Mythic HPS +1.1%. Survivability 0 of 40 changed. No value-move finding.
- **Warcraft Logs PTR testing** (due; last read 12-21): four ordinary loads, no challenge, 50th percentile, one week. Normal, Heroic and Mythic all say "No data available in table". M+ has 27 specs with 9 to 103 runs and a median of **36** (24 on 12-21) against the 85 it needs. `wcl-ptr-capture.mjs` wrote nothing, so the stored rows stand; both zone entries are stamped 2026-12-24. Next read due 12-27.
- Murlok, Mythicstats, Bloodmallet, WoWMeta and the live Warcraft Logs rows belong to the nightly and were not touched. The manifest was left alone (partial run).

## 2026-12-23T17:35:11.000Z — nightly agent notes

- 2026-12-23 nightly: Murlok 40 rows (source date 2026-12-23) applied from metrics-fetch/updates.json; Mythicstats period 1095 receipt invalid (top-2000 population not verified), nothing merged, period 1094 kept; check-stable-metrics OK. SimC MID2_Raid new run (Last-Modified 2026-12-23 07:51, HEAD 7518e1e78a, 12.1.7.71586 hotfix 2026-12-18): 24/24 merged at 2026-12-23, max move 0.12%.
- Bloodmallet: 20/24 charts re-simmed 2026-12-23 and merged (max move 7.5%); Marksmanship, Retribution, Subtlety and Enhancement error body 4/4 tries, kept at 2026-12-16 (mixed pool named in the manifest). WoWMeta snapshotDate 2026-09-15, 0/40 changed. WCL collector: raid success 360 rows, M+ partial 319 rows (Blood DK encounter 12993 'run timestamp in the future'), 0 retired; check-wcl-metrics OK. Archon numbers walled (403).
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats parse_error, wcl-leaderboard-raid success, wcl-leaderboard-mplus partial.

## 2026-12-23 (~16:05 UTC, local scheduled run) — Archon numbers

- Archon through the browser lane: all seven number series written, 200 rows. Medians: Mythic DPS +0.3% (largest move Outlaw +2.1%), Mythic HPS +0.1%, Heroic DPS +0.4%, Heroic HPS +0.2%, M+ score +0.1%. Survivability: 5 of 40 tiers changed (Elemental S → A, Assassination B → A, Restoration Shaman and Mistweaver A → B, Vengeance B → A). No value-move finding.
- Warcraft Logs PTR testing (step 9) not due: the zone-60 `snapshot` is 2026-12-21, so the next read is 12-24.
- Bloodmallet, Murlok, Mythicstats, SimC, WoWMeta and the WCL leaderboards belong to the nightly and were not repeated.

## 2026-12-22T17:43:15.000Z — nightly agent notes

- 2026-12-22 nightly (2nd): Murlok 40 rows (source date 2026-12-22) and Mythicstats period 1094 40 rows applied from metrics-fetch/updates.json; check-stable-metrics OK. SimC MID2_Raid new run (Last-Modified 2026-12-22 07:30, HEAD 518c670084, 12.1.7.71586 hotfix 2026-12-18): 24/24 merged at 2026-12-22, max move 0.11%. Bloodmallet 24/24 charts still 2026-12-16, nothing merged. WoWMeta snapshotDate 2026-09-15, 0/40 changed. WCL collector success: raid 360 rows, M+ 320 rows, 0 retired; check-wcl-metrics OK. Archon numbers walled (403).
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-22 (~15:15 UTC, local scheduled run) — Archon numbers

- Archon through the browser lane: all seven number series written, 200 rows. Mythic DPS/HPS and raid Popularity asOf 12-22, Heroic DPS/HPS 12-21, M+ score and M+ Popularity 12-21 (tanks 12-22). Medians -0.0% to +0.4%; largest moves Fire Mage Mythic +1.3%, Outlaw Heroic +0.8%, Guardian M+ score +0.7%, Holy Paladin Mythic HPS +0.4%. Survivability: 4 of 40 tiers changed, one step each (Elemental A → S; Vengeance and Protection Paladin A → B; Guardian B → C). No value-move finding.
- Warcraft Logs PTR testing (step 9) not due: the zone-60 `snapshot` is 2026-12-21, so the next read is 12-24.
- Bloodmallet, Murlok, Mythicstats, SimC, WoWMeta and the WCL leaderboards belong to the 12-22 nightly and were not repeated.

## 2026-12-22T06:32:42.000Z — nightly agent notes

- 2026-12-22 nightly: Murlok 40 rows (source date 2026-12-22) and Mythicstats period 1094 40 rows applied from metrics-fetch/updates.json; check-stable-metrics OK. SimC MID2_Raid unchanged (Last-Modified 2026-12-21, HEAD 75d9aed5ce, 12.1.7.71586): 24/24 identical, nothing merged. Bloodmallet 24/24 charts still 2026-12-16, identical, nothing merged. WoWMeta snapshotDate 2026-09-15, 0/40 changed. WCL collector success: raid 360 rows, M+ 320 rows, 0 retired; check-wcl-metrics OK. Archon numbers walled (403).
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-21T19:59:14.000Z — nightly agent notes

- 2026-12-21 nightly: Murlok 40 rows (source date 2026-12-21) and Mythicstats period 1094 40 rows applied from metrics-fetch/updates.json; check-stable-metrics OK. SimC MID2_Raid re-run of unchanged HEAD 75d9aed5ce (12.1.7.71586, hotfix 2026-12-18): 24 specs merged, max move 0.11%, asOf 2026-12-21 (Last-Modified). Bloodmallet 24/24 charts still 2026-12-16, identical, nothing merged. WoWMeta snapshotDate 2026-09-15, 0/40 changed. WCL collector success: raid 360 rows, M+ 320 rows, 0 retired; check-wcl-metrics OK. Archon numbers walled (403).
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-21 (~16:30 UTC, local scheduled run) — Archon numbers; WCL PTR testing held

- Archon through the browser lane: all seven number series written. Mythic DPS/HPS and raid Popularity asOf 12-21, Heroic DPS/HPS 12-20, M+ score and M+ Popularity 12-20 (tanks 12-21). Medians -0.0% to +0.5%; largest moves Brewmaster Mythic +1.7%, Discipline Mythic HPS -1.5%, Protection Warrior Heroic +1.2%, Mistweaver Heroic HPS +0.7%, Survival M+ score +0.6%. Survivability: 40 tiers, 0 changed. No value-move or family-median finding.
- Warcraft Logs PTR testing (step 9, due: the zone-60 `snapshot` was 3 days old). Four ordinary loads in Brave, read with `get_page_text` (Heroic's empty table read with `find`), no challenge; the read pages said 50th Percentile and 1 Week. Normal, Heroic and Mythic all "No data available in table" this week. M+: 27 specs, 7 to 95 runs. `wcl-ptr-capture.mjs` exit 1, nothing written: raid held (0 of 27 specs with 10+ parses), M+ held (median spec 24 runs of 85; 22 on 12-18). Stored rows stand. Zone-60 and zone-64 `snapshot` 2026-12-21; next read due 12-24. No forecast letter moved from it.
- Bloodmallet, Murlok, Mythicstats, SimC, WoWMeta and the WCL leaderboards were read by the 12-20 nightly and were not repeated.

## 2026-12-20 (~17:10 UTC, local scheduled run) — Archon numbers

- Archon through the browser lane: all seven number series written. Mythic DPS/HPS and raid Popularity asOf 12-20, Heroic DPS/HPS 12-19, M+ score and M+ Popularity 12-19 (healers 12-20). Medians +0.1% to +0.6%; largest moves Blood Death Knight Heroic +1.4%, Protection Paladin Mythic +1.1%, Discipline Priest Mythic HPS +1.1% and Heroic HPS +0.5%, Destruction Warlock M+ score +0.6%. Survivability: 40 tiers, 3 changed (Survival Hunter B → C, Protection Paladin B → A, Guardian Druid C → B). No value-move or family-median finding.
- Warcraft Logs PTR testing (step 9) skipped: the zone-60 `snapshot` is 2 days old and rows are stored. Next read due 12-21.
- Bloodmallet, Murlok, Mythicstats, SimC, WoWMeta and the WCL leaderboards were read by today's nightly and were not repeated.

## 2026-12-20T15:51:47.000Z — nightly agent notes

- 2026-12-20 nightly: Murlok 40 rows (source date 2026-12-20) and Mythicstats period 1094 40 rows applied from metrics-fetch/updates.json; check-stable-metrics OK. SimC MID2_Raid new build HEAD 75d9aed5ce (12.1.7.71586, hotfix 2026-12-18): 24 specs merged, asOf 2026-12-20 (Last-Modified). Bloodmallet 24/24 charts still 2026-12-16, identical, nothing merged. WoWMeta snapshotDate 2026-09-15, 0/40 changed. WCL leaderboards: raid 360 / M+ 320 rows landed by the collector, retired 0. Archon blocked.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-19T15:38:58.000Z — nightly agent notes

- 2026-12-19 nightly: Murlok 40 rows (source date 12-19), Mythicstats period 1094 40 rows unchanged; check-stable-metrics passes. SimC new run HEAD 995ecb275d (hotfix 2026-12-18), 24 DPS rows merged at Last-Modified 2026-12-19, all moves under 0.5%. Bloodmallet 24/24 identical (12-16), partial. WoWMeta unchanged (09-15). WCL leaderboards success 360/320. Archon blocked.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-19 (~15:12 UTC, local scheduled run) — Archon numbers

- Archon through the browser lane: all seven number series written. Mythic DPS/HPS and raid Popularity asOf 12-19, Heroic DPS/HPS 12-18, M+ score and M+ Popularity 12-19 (healers 12-18). Medians +0.1% to +0.6%; largest moves Protection Warrior Mythic +1.1%, Blood Death Knight Heroic +1.1%, Subtlety Rogue M+ score +0.6%, Restoration Druid Heroic HPS +0.5%, Mistweaver Mythic HPS +0.4%. Survivability: 40 tiers, 1 changed (Elemental Shaman S → A). No value-move or family-median finding.
- Warcraft Logs PTR testing (step 9) skipped: the zone-60 `snapshot` is 1 day old and rows are stored. Next read due 12-21.
- Bloodmallet, Murlok, Mythicstats, SimC, WoWMeta and the WCL leaderboards were read by the 12-18 nightly and were not repeated.

## 2026-12-18T16:32:29.000Z — nightly agent notes

- 2026-12-18 nightly — Murlok 40 rows (source date 12-18) and Mythicstats period 1094 40 rows (sum 100.1, 0 retired) applied from the collector; check-stable-metrics passes. SimC new build 12.1.7.71535 (HEAD 5f60698efe) merged 24 rows, asOf 12-18 (Last-Modified). Bloodmallet 24/24 charts identical (12-16), nothing merged. WoWMeta 40/40 identical, snapshotDate 09-15. WCL leaderboards 360 raid + 320 M+ rows landed by the collector; check-wcl-metrics passes. Archon numbers walled, held. Robydoby not fetched (12.1 PTR sheets belong to the closed cycle).
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-18 (~15:40 UTC, local scheduled run) — Archon numbers; first 12.2 PTR raid testing rows

- Archon through the browser lane: all seven number series written. Mythic DPS/HPS and raid Popularity asOf 12-18, Heroic DPS/HPS, M+ score and M+ Popularity 12-17. Largest moves: Guardian Druid Mythic +2.4% and Heroic +1.7%, Discipline Priest Mythic HPS +0.9%, Restoration Druid Heroic HPS +0.7%, Windwalker M+ score +0.5%. Survivability: 40 tiers, 4 changed, all tanks one step up (Blood Death Knight A → S, Vengeance and Brewmaster B → A, Protection Paladin C → B). No value-move or family-median finding.
- Warcraft Logs PTR testing (browser lane step 9, read with `get_page_text`; four ordinary loads, no challenge; every page said 50th Percentile and 1 Week). No "12.2 PTR raid testing" row was stored yet, so the read ran although the zone-60 `snapshot` was a day old. Raid: Normal 27 specs (n 1 to 211), Heroic "No data available in table", Mythic 18 specs with 1 to 4 parses each. `wcl-ptr-capture.mjs` exit 0: 27 raid rows written from Normal alone; Heroic and Mythic left out (0 cuts of 10 or more parses, 4 needed). Outlaw Rogue has 1 parse and no rank. M+: 27 specs, held, the median spec has 22 runs this week of the 85 needed (20 on 12-17). Zone-60 and zone-64 `snapshot` 2026-12-18; next read is due 12-21.
- Bloodmallet, Murlok, Mythicstats, SimC, WoWMeta and the WCL leaderboards were read by the 12-17 nightly and were not repeated.

## 2026-12-17T16:57:35.000Z — nightly agent notes

- 2026-12-17 nightly: Murlok collector success, 40 rows, source date 2026-12-17, applied. Mythicstats collector partial on period 1094 (0 rows), stored period-1093 series retained.
- SimC MID2_Raid.txt Last-Modified 2026-12-17 07:34 GMT, header 12.1.7.71423 hotfix 2026-12-15, HEAD 32e64b4263 (was 6fb04ed143): 46 ranking lines, 24 DPS specs mapped, 23 values moved (all under 5%), merged with asOf 2026-12-17 (Last-Modified basis).
- Bloodmallet: 24/24 stored-pool charts HTTP 200, MID2, ptr "0", timestamps 2026-12-16, identical to stored on the stored target counts; nothing merged. WoWMeta: snapshotDate 2026-09-15, 40 rows identical; nothing merged.
- WCL collector: raid success 360 rows, M+ success 320 rows, 0 failed cuts, nothing retired; check-wcl-metrics passed. Archon numbers walled and held.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet success, simulationcraft success, mythicstats partial, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-17 (~15:35 UTC, local scheduled run) — Archon numbers only

- Archon through the browser lane: all seven number series written. Mythic DPS/HPS and raid Popularity asOf 12-17, Heroic DPS/HPS, M+ score and M+ Popularity 12-16. Largest moves: Protection Warrior Mythic +1.9%, Blood Death Knight Heroic +1.4%, Preservation Evoker Heroic HPS +1.1%, Survival Hunter M+ score +0.6%. Survivability: 40 tiers, 0 changed. No value-move or family-median finding.
- Not repeated: Murlok, Mythicstats, SimulationCraft, WoWMeta, Bloodmallet and the WCL leaderboards, all attempted by the 12-16 nightly.

## 2026-12-16T20:05:12.000Z — nightly agent notes

- 2026-12-16 nightly: Murlok 40 rows applied from the collector (source date 2026-12-16). Mythicstats invalid on period 1094 (population not verified), 0 rows, period-1093 series kept.
- SimC: new build HEAD 6fb04ed143 (hotfix 2026-12-15), Last-Modified 2026-12-16; 24 DPS specs merged at asOf 2026-12-16 (Outlaw -4.4%, the hunters and Frost Mage about +3%, the rest about +1%). Bloodmallet 24/24 charts identical (MID2, 2026-12-16). WoWMeta snapshotDate 2026-09-15, 40/40 identical. WCL: collector success, raid 360 / M+ 320 rows landed, check-wcl-metrics run. Archon numbers blocked.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet success, simulationcraft success, mythicstats parse_error, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-16 (~15:20 UTC, local scheduled run) — Archon numbers only

- Archon through the browser lane: all seven number series written. Mythic DPS/HPS and raid Popularity asOf 12-16, Heroic DPS/HPS, M+ score and M+ Popularity 12-15. Largest moves: Fire Mage Mythic +0.9%, Protection Warrior Heroic +0.6%, Restoration Druid M+ score -0.4%. Survivability: Preservation Evoker A → B. No value-move or family-median finding.
- Not repeated: Murlok, Mythicstats, SimulationCraft, WoWMeta, Bloodmallet and the WCL leaderboards, all attempted by the nightly nine hours earlier.

## 2026-12-16T05:52:14.000Z — nightly agent notes

- 2026-12-16 rerun: Murlok 40 rows applied from the collector (source date 2026-12-16); Mythicstats period 1094 HTTP 404 (pending), series kept.
- WoWMeta snapshotDate 2026-09-15, 40/40 identical, partial. SimC build HEAD 1b05a8134b unchanged, 24/24 identical. Bloodmallet 24/24 charts identical to the pool adopted at 04:54Z (MID2, 2026-12-16).
- WCL collector: raid 360 / M+ 320 rows landed, 0 retired. Archon numeric families blocked.
- Results: archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet success, simulationcraft success, mythicstats unreachable, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-16T04:54:50.000Z — nightly agent notes

- 2026-12-16 nightly: Bloodmallet re-sim adopted wholesale: 24/24 stored-pool charts dated 2026-12-16 (MID2, ptr "0"), after the 12.1.7 release date, so the hold lifted; max move 11.7%. Murlok 40 rows (source date 2026-12-16). Mythicstats period 1094 HTTP 404 (pending), series kept. SimC same build 1b05a8134b, 24 identical. WoWMeta snapshotDate 2026-09-15, 40 identical. WCL leaderboards 360 raid + 320 M+ rows from the collector. Archon numbers walled.
- Results: archon-encounters blocked, archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet success, simulationcraft success, mythicstats unreachable, wcl-leaderboard-raid success, wcl-leaderboard-mplus success.

## 2026-12-15T16:14:37.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
archon-encounters blocked, archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success

## 2026-12-15 (~15:45 UTC, local scheduled run) — Archon numbers only

- Archon through the browser lane: all seven number series written. Mythic DPS/HPS and raid Popularity asOf 12-15, Heroic DPS/HPS 12-14, M+ score and Popularity 12-14 (healers 12-15). Largest moves: Fire Mage Mythic +2.6%, Discipline Priest Mythic HPS -1.1%, Affliction Warlock M+ score +0.5%. Survivability: Elemental Shaman A → S, Brewmaster Monk C → B. No value-move or family-median finding.
- Not repeated: Murlok, Mythicstats, SimulationCraft, WoWMeta, Bloodmallet and the WCL leaderboards, all attempted by the nightly eight hours earlier. Bloodmallet still waits on Devourer's chart.

## 2026-12-15T07:59:02.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
archon-encounters blocked, archon-survivability blocked, archon-metrics blocked, archon-hps blocked, archon-heroic-dps blocked, archon-heroic-hps blocked, archon-mplus-score blocked, archon-popularity blocked, wowmeta partial, wcl-live-raid unreachable, wcl-live-mplus unreachable, murlok success, bloodmallet partial, simulationcraft success, mythicstats success, wcl-leaderboard-raid success, wcl-leaderboard-mplus success

## 2026-12-13 (UTC, targeted follow-up)

Checked the publisher data without advancing timestamps. All 40 WoWMeta all-key values and sample counts still match September 15. All 24 stored Bloodmallet charts match November 25 and predate December 1, so the pool stays on hold. Three other DPS charts are still unavailable. Recheck with `npm run sources:check -- --live`.

## 2026-12-12 (desktop follow-up, Mythic comparison and PTR review)

All nine Archon pages were available in the desktop browser with December 12 data. Checked separate Mythic and Heroic DPS and HPS, M+ score and both popularity series. No numeric values or sample counts changed. Survivability changed for Elemental (S to A), Assassination and Vengeance (both A to B). Mythic raid pages now carry both the throughput letters and their numeric series. The ancillary Heroic pages supply only the Heroic numbers.

## 2026-12-12 (interactive audit follow-up, targeted review)

- Rechecked the WoWMeta manifest and rankings independently. September 15 remains the source date. All 40 ratings and sample counts match at stored precision. Bloodmallet returned 24 MID2 live charts dated November 25 and no chart for Balance, Augmentation or Devastation. Kept the December 1 hold. The read-only WCL probe found no usable PTR boards across five candidate zones, so no testing rows were created.

## 2026-12-12 (nightly, ~03:45 UTC) — Murlok + Mythicstats applied; SimC new build merged; WoWMeta same; Bloodmallet held; WCL 360 + 320

- Murlok: collector success, 40 rows (27/7/6), source date 2026-12-12; applied; check-stable-metrics passes.
- Mythicstats: period 1093 now success (sum 100.4, 40 rows, 0 retired) after two invalid nights; applied.
- SimC: MID2_Raid.txt HTTP 200 (Last-Modified 2026-12-11 07:32 GMT), header 12.1.7.71319 hotfix 2026-12-10, HEAD 77b9685c99 (new; stored f4d8f8ceb4). 46 ranking lines, 24 specs mapped, 24 moved (max 0.09%); merged with asOf 2026-12-11 (Last-Modified basis).
- WoWMeta: snapshotDate 2026-09-15, rankings Last-Modified 2026-12-08, 40/40 identical; nothing merged.
- Bloodmallet: 24 MID2 charts (ptr "0") dated 2026-11-25, Balance/Augmentation/Devastation error body on 3 tries; 12.1.7 hold (2026-12-01) -> nothing merged.
- WCL: collector success, raid 360 / M+ 320 rows landed, 0 retired. Archon numbers: blocked.

## 2026-12-11 (nightly, ~04:00 UTC) — Murlok applied; SimC new build merged; Mythicstats invalid; WoWMeta same; Bloodmallet held; WCL 360 + 320

- Murlok: collector success, 40 rows (27/7/6), source date 2026-12-11; applied; check-stable-metrics passes.
- Mythicstats: /period/latest -> period 1093, collector `invalid` again ("top-2000 population could not be verified"), 0 rows; period-1092 series retained.
- SimC: MID2_Raid.txt HTTP 200 (1.44 MB, Last-Modified 2026-12-10 07:31 GMT), header 12.1.7.71319 hotfix 2026-12-09, HEAD f4d8f8ceb4 (new; stored was 99d9e8f40f). 46 ranking lines, 24 specs mapped, 24 values moved (largest 1.0%); merged with asOf 2026-12-10 (Last-Modified basis).
- WoWMeta: snapshotDate 2026-09-15, rankings Last-Modified 2026-12-08, 40/40 identical at stored precision; nothing merged.
- Bloodmallet: 24 MID2 charts (ptr "0") dated 2026-11-25, Balance/Augmentation/Devastation error body on 3 tries; 12.1.7 hold (2026-12-01) -> nothing merged.
- WCL: collector success, raid 360 / M+ 320 rows landed, 0 retired. Archon numbers: blocked (Cloudflare 403 / human verification).

## 2026-12-10 (nightly, ~01:10 UTC) — Murlok applied; SimC new build merged; Mythicstats invalid; WoWMeta same; Bloodmallet held; WCL 360 + 320

- Murlok: collector success, 40 rows (27/7/6), source date 2026-12-09; applied; check-stable-metrics passes.
- Mythicstats: /period/latest -> period 1093, collector `invalid` ("top-2000 population could not be verified"), 0 rows; the known first-receipt shape of a new period. Nothing merged; period-1092 series retained.
- SimC: MID2_Raid.txt HTTP 200 (1.45 MB, Last-Modified 2026-12-09 07:50 GMT), header 12.1.7.71319 hotfix 2026-12-07, HEAD 99d9e8f40f (new; stored was 2353129550). 46 ranking lines, 24 specs mapped, 24 values moved (none over 10%); merged with asOf 2026-12-09 (Last-Modified basis).
- WoWMeta: snapshotDate 2026-09-15, rankings Last-Modified 2026-12-08, 40/40 identical; nothing merged.
- Bloodmallet: 24 MID2 charts dated 2026-11-25, Balance/Augmentation/Devastation error body; 12.1.7 hold (2026-12-01) -> nothing merged.
- WCL: collector success, raid 360 / M+ 320 rows landed, 0 retired; check-wcl-metrics passes. Archon numbers: blocked (Cloudflare 403 / human verification).

## 2026-12-09 (local scheduled run, ~16:10 UTC) — Archon numbers via browser lane, all series written

- Archon (owner's Brave, nine ordinary page loads, `archon-capture.mjs` exit 0): 95th pct DPS (Mythic) 33 rows asOf 12-09, median +0.1%, largest +1.2% (Guardian Druid 155052 -> 156985); HPS (Mythic) 7 rows asOf 12-09, largest +0.2%; DPS (Heroic) 33 rows asOf 12-08 (Heroic pages' `lastUpdated` is still 12-08T12:00Z), largest +0.5%; HPS (Heroic) 7 rows asOf 12-08, largest +0.3%; M+ score 40 rows asOf 12-09, largest -0.3% (Survival Hunter 3762 -> 3749); raid Popularity 40 rows (largest 0.2 points), M+ Popularity 40 rows (0.1 points); parse counts changed on every row. Survivability (Mythic raid) 40 tiers, 3 changed (Windwalker B -> A, Assassination A -> B, Destruction B -> C). No `value move:` or `family median move:` line from check-refresh. Snapshots stamped on the three "Mythic rankings" pages and "Survivability tiers (Mythic raid)".
- Nothing else in this lane was refetched (Bloodmallet, Murlok, Mythicstats, SimC, WoWMeta and WCL are the nightly's).

## 2026-12-08 (nightly re-run, ~22:10 UTC) — Murlok/Mythicstats applied; SimC/WoWMeta unchanged; Bloodmallet held; WCL 360 + 320

- Stable collectors (22:05Z): Murlok success 40 rows (source 2026-12-08T18:10Z), Mythicstats period 1092 success 39 rows; updates.json (79 rows) applied; check-stable-metrics passes.
- WCL collector (22:03Z): verdict success, raid 360 / M+ 320 landed, retired 0; legacy aggregates unreachable; check-wcl-metrics passes.
- SimC MID2_Raid.txt: same build (HEAD 2353129550, hotfix 2026-12-05, Last-Modified 08 Dec 07:32 GMT) as the earlier 12-08 merge; 46 ranking lines, 24 specs, 0 diffs.
- WoWMeta: snapshotDate 2026-09-15, rankings Last-Modified 08 Dec 07:08 GMT; 40/40 identical to stored; nothing merged (partial, lagging date).
- Bloodmallet: 24 MID2 charts dated 2026-11-25, Balance/Augmentation/Devastation error body; 12.1.7 hold (0 on/after 2026-12-01); nothing merged.
- Archon: blocked (403 / human verification); numbers unchanged.

## 2026-12-08 (nightly re-run, ~21:55 UTC) — WoWMeta re-cut merged (lagging date); SimC new build; Mythicstats retired Devastation

- Murlok 40 (source 2026-12-08T18:10Z) and Mythicstats period 1092 (39 rows, sum 100.1; Devastation omitted and RETIRED under the 0.5-point bound, values moved so rows carry 2026-12-08) applied from collector updates; check-stable-metrics passes.
- WoWMeta: rankings file Last-Modified Tue 08 Dec 2026 07:08 GMT while manifest.json still says snapshotDate 2026-09-15 (completedAt 2026-09-15T14:25Z). All 40 lowerBound values changed (max move 11.5%) and every `numberOfCharacters` fell sharply (Guardian 96,640 -> 28,580; DPS block totalNumberOfCharacters 328,734). Merged 40 rows (27/7/6, whitelist dps/hps/tank, sortField lowerBound, All Keys, 1 dp) under the source's own 2026-09-15 per the 2026-08-04 rule; row stays partial. The n drop suggests a different population window upstream; worth a human look if it persists.
- SimC MID2_Raid.txt (www.simulationcraft.org, HTTP 200, 1.45 MB, Last-Modified 08 Dec 07:32 GMT): header 12.1.7.71319 Live (hotfix 2026-12-05, git build HEAD 2353129550, new vs b89849b9d6); baseline counter 45/45, DPS Ranking block 46 lines, 38 DPS profiles -> 24 specs (same set); merged at 2026-12-08 (Last-Modified basis), max move 7.5%.
- Bloodmallet: 24 MID2 charts (ptr "0") all dated 2026-11-25, before the 12.1.7 hold date 2026-12-01; Balance/Augmentation/Devastation error body on 3 of 3 tries. Nothing merged.
- WCL collector (21:46Z): raid 360 / M+ 320 success, landed, 0 retired; check-wcl-metrics passes. Archon numbers blocked (Cloudflare 403 / human verification).

## 2026-12-08 (local scheduled run, ~15:30 UTC) — Archon numbers via browser lane, all series written

- Archon (Brave, nine pages, no challenge): Mythic 95th DPS 33 rows asOf 12-08 (median +0.1%, largest +1.2% Fury Warrior), Mythic HPS 7 asOf 12-07 (+0.1%, largest +0.3% Holy Paladin), Heroic DPS 33 asOf 12-07 (+0.1%, largest +0.4% Brewmaster Monk), Heroic HPS 7 asOf 12-07 (+0.2%, largest +0.5% Restoration Druid), M+ score 40 asOf 12-08 / 12-07 by page (36 changed, largest +0.4% Balance Druid), Popularity raid 7 / M+ 5 changed (max 0.1 points), survivability 4 changed (Vengeance Demon Hunter B -> A; Windwalker, Subtlety, Marksmanship A -> B). No value-move or family-median findings. Manifest untouched (partial run).

## 2026-12-08 (nightly, ~03:00 UTC) — Murlok/Mythicstats applied; SimC 24 merged; Bloodmallet held; WCL 360 + 320

- Murlok 40 (source 2026-12-08) and Mythicstats period 1092 (40, sum 100, 0 retired, values unchanged so asOf held) applied from collector updates; check-stable-metrics passes. WCL collector success: raid 360, M+ 320, nothing retired; check-wcl-metrics passes.
- SimC MID2_Raid.txt: new build b89849b9d6 (12.1.7.71319, Last-Modified 07 Dec 07:30); 24 DPS specs merged at 2026-12-07 (max move 0.11%). Bloodmallet: 24 MID2 charts all dated 2026-11-25 (12.1.7 hold, 0 on/after 12-01), Balance/Augmentation/Devastation error body; nothing merged. WoWMeta snapshotDate 2026-09-15, 40/40 equal. Archon numbers blocked (Cloudflare 403).

## 2026-12-07 (local scheduled run, ~15:15 UTC) — Archon numbers via browser lane, all series written

- Archon (Brave, nine pages, no challenge): Mythic 95th DPS 33 rows asOf 12-07 (median +0.1%, largest +1.0% Fury Warrior), Mythic HPS 7 asOf 12-07 (+0.2%, largest +0.4% Discipline Priest), Heroic DPS 33 asOf 12-06 (+0.1%, largest +0.4% Vengeance DH), Heroic HPS 7 asOf 12-06 (+0.1%, largest +0.3% Restoration Shaman), M+ score 40 asOf 12-07 (32 changed, largest -0.5% Outlaw Rogue), Popularity raid 14 / M+ 12 changed (max 0.2 points), survivability 4 changed (Windwalker, Subtlety, Marksmanship B -> A; Destruction C -> B). No value-move or family-median findings. Manifest untouched (partial run).

## 2026-12-06 (nightly, ~18:58 UTC) — Murlok/Mythicstats applied; SimC 24 merged; Bloodmallet held; WCL 360 + 320

- Murlok (40, source date 12-06) and Mythicstats (period 1092, 40, sum 100, 0 retired) applied from the collector; check-stable-metrics passes.
- SimC MID2_Raid.txt: new build 4671ac683d (12.1.7.71319, hotfix 2026-12-05, Last-Modified 06 Dec 07:47); 24 DPS specs, all moved (max 1.71% Shadow Priest), merged at 2026-12-06.
- Bloodmallet: 24 MID2 charts still dated 2026-11-25, equal stored; 12.1.7 hold (0 of 24 on/after 12-01), nothing merged; Balance/Augmentation/Devastation error body.
- WoWMeta: snapshotDate 2026-09-15, 0 of 40 differ; nothing merged (partial). Archon numbers blocked (Cloudflare). WCL leaderboards: raid 360 / M+ 320 landed by the collector, no retirements; legacy aggregates unreachable.

## 2026-12-06 (local scheduled run, ~15:15 UTC) — Archon numbers via browser lane, all series written

- Archon (owner's Brave, archon-capture.mjs): Mythic DPS 33 rows asOf 2026-12-06 (median +0.1%, largest -0.9% Fire Mage), Mythic HPS 7 (2026-12-06), Heroic DPS 33 and HPS 7 (2026-12-05), M+ score 40 (DPS/Tank 2026-12-05, Healer 2026-12-06; largest -1.0% Augmentation), raid and M+ Popularity 40 each (largest 0.2 points), survivability 40 tiers asOf 2026-12-06 with 5 changes (Preservation B->A, Mistweaver B->A, Holy Paladin C->B, Guardian B->C, Protection Paladin B->C). No value-move or family-median finding. Manifest left alone (partial run). Nothing else in scope (Bloodmallet/Murlok/Mythicstats/WCL are the nightly's).

## 2026-12-05 (nightly re-run, ~20:35 UTC) — Murlok/Mythicstats applied; SimC unchanged build; Bloodmallet held; WCL 360 + 320

- Murlok 40 (source 2026-12-05) and Mythicstats period 1092 (40, sum 100.1, 0 retired) applied from collector updates; check-stable-metrics passes. WCL collector success: raid 360, M+ 320, nothing retired; check-wcl-metrics passes. SimC MID2_Raid build 52452189dc unchanged, 24/24 equal. Bloodmallet 24 MID2 charts dated 2026-11-25 (12.1.7 hold, 0 on/after 12-01), values equal stored, Balance/Augmentation/Devastation error body; nothing merged. WoWMeta snapshotDate 2026-09-15, 40/40 equal. Archon numbers blocked.

## 2026-12-05 (nightly, ~19:00 UTC) — Murlok/Mythicstats applied; SimC unchanged build; Bloodmallet held; WCL 360 + 320

- metrics-fetch: Murlok success 40 rows (source 2026-12-05), Mythicstats period 1092 success 40 rows (sum 100.1, 0 retired); updates.json (80 rows) applied; check-stable-metrics passes.
- WCL collector (attempted 18:55Z): raid 360/360 success (zone 53 p2), M+ 320/320 (zone 55 p1, +10); nothing retired; check-wcl-metrics passes.
- SimC MID2_Raid.txt: build 52452189dc (already merged), 24/24 equal stored. Bloodmallet: 24 MID2 charts dated 2026-11-25 (hold date 2026-12-01: 0 on/after) → held; Balance/Augmentation/Devastation error body. WoWMeta snapshotDate 2026-09-15, 0/40 differ. Archon blocked.

## 2026-12-05 (nightly, ~18:00 UTC) — Murlok/Mythicstats applied; SimC unchanged build; Bloodmallet held; WCL 360 + 320

- metrics-fetch: Murlok success 40 rows (source 2026-12-05), Mythicstats period 1092 success 40 rows (sum 100.1, 0 retired); updates.json (80 rows) applied; check-stable-metrics passes.
- WCL collector (attempted 17:58Z): raid 360/360 cuts success (zone 53 p2), M+ 320/320 (zone 55 p1, +10); nothing retired; check-wcl-metrics passes.
- SimC MID2_Raid.txt: build 52452189dc (same as the earlier 12-05 merge), 24/24 best-variant values equal stored; nothing merged.
- Bloodmallet: 24 MID2 charts all dated 2026-11-25 (12.1.7 hold date 2026-12-01: 0 on/after, 24 before) → held; Balance, Augmentation, Devastation error body after 3 tries.
- WoWMeta: snapshotDate 2026-09-15, rankings Last-Modified 2026-10-20, 0 of 40 differ. Archon: Cloudflare 403 / human verification, nothing parsed.

- 2026-12-05 (nightly, ~16:50 UTC) · Murlok collector success, 40 rows at source date 12-05, applied. Mythicstats collector success (period 1092, sum 100.1, 0 retired), 40 rows applied. **SimC new run** (MID2_Raid.txt 12.1.7.71319, hotfix 2026-12-05, HEAD 52452189dc, Last-Modified 12-05 07:43): 24 DPS specs merged asOf 12-05, max move 0.11% (Arms). Bloodmallet: 24 MID2 charts still 11-25, 12.1.7 hold keeps the pool; Balance/Augmentation/Devastation error body. WoWMeta snapshotDate 09-15, 0/40 differ. WCL collector: raid 360 + M+ 320 landed, nothing retired. Archon blocked.
- 2026-12-05 (local scheduled run, ~15:10 UTC) · Archon browser lane (Brave) read all nine pages with no challenge. Mythic 95th DPS 33 rows asOf 12-04 (median +0.1%, largest +0.9% Protection Warrior), Mythic HPS 7 asOf 12-05 (+0.2%, largest +0.3% Mistweaver Monk), Heroic DPS 33 asOf 12-04 (+0.2%, largest +0.7% Fury Warrior), Heroic HPS 7 asOf 12-04 (+0.3%, largest +0.4% Mistweaver Monk), M+ score 40 asOf 12-05/12-04 (30 changed, largest -0.6% Outlaw Rogue), raid Popularity 40 (12 changed, largest 0.3 pts Blood DK), M+ Popularity 40 (11 changed, largest 0.1), survivability 40 tiers with 6 changes (Subtlety Rogue, Windwalker Monk, Marksmanship Hunter A -> B; Destruction Warlock B -> C; Vengeance DH and Protection Paladin C -> B). No value-move or family-median finding. Bloodmallet/SimC/WoWMeta/WCL/Murlok/Mythicstats not re-read here. Partial run, manifest left alone.
- 2026-12-04 (nightly, ~19:30 UTC) · Murlok collector success, 40 rows at source date 12-04, applied. Mythicstats collector invalid (period 1092, "top-2000 population could not be verified"), held. **SimC: new 12.1.7 run** (MID2_Raid.txt 12.1.7.71263, hotfix 2026-12-03, HEAD e6800e2f20, Last-Modified 12-04 07:49) with a DPS Ranking block: 24 DPS specs merged asOf 12-04, max move +1.5% Frost Mage, -1.2% Shadow Priest. Bloodmallet: 24 MID2 charts still dated 11-25 (identical), 12.1.7 hold (release 12-01) keeps the pool; Balance/Augmentation/Devastation error body. WoWMeta snapshotDate 09-15, 0/40 differ. WCL collector: raid 360 + M+ 320 landed. Archon blocked.
- 2026-12-04 (local scheduled run, ~15:10 UTC) · Archon browser lane (Brave) read all nine pages with no challenge. Mythic 95th DPS 33 rows asOf 12-03 (median +0.3%, largest +1.5% Survival Hunter), Mythic HPS 7 asOf 12-04 (+0.1%, largest -1.0% Discipline Priest), Heroic DPS 33 asOf 12-03 (+0.2%, largest +1.0% Outlaw Rogue), Heroic HPS 7 asOf 12-03 (+0.2%, largest +0.4% Holy Paladin), M+ score 40 asOf 12-03/12-04 (29 changed, largest +0.6% Outlaw Rogue), raid Popularity 40 (15 changed, largest 0.3 pts Holy Priest), M+ Popularity 40 (10 changed, largest 0.2), survivability 40 tiers with 2 changes (Preservation Evoker A -> B; Holy Paladin B -> C). No value-move or family-median finding. Bloodmallet/SimC/WoWMeta/WCL/Murlok/Mythicstats not re-read here. Partial run, manifest left alone.

- 2026-12-03 (local scheduled run, ~16:00 UTC) · Archon browser lane (Brave) read all nine pages with no challenge. Mythic 95th DPS 33 rows asOf 12-03 (median +0.2%, largest +1.0% Feral Druid), Mythic HPS 7 (+0.4%, largest +0.8% Discipline Priest), Heroic DPS 33 asOf 12-02 (+0.2%, largest +1.0% Guardian Druid), Heroic HPS 7 (+0.1%, largest +0.5% Holy Priest), M+ score 40 asOf 12-03 (25 changed, largest -0.5% Assassination Rogue), raid Popularity 40 (9 changed, largest 0.1 pts), M+ Popularity 40 (6 changed, largest 0.1), survivability 40 tiers asOf 12-03 with 5 changes (Elemental and Enhancement Shaman S -> A; Feral Druid B -> C; Brewmaster Monk A -> B; Vengeance DH B -> C). No value-move or family-median finding. Bloodmallet/SimC/WoWMeta/WCL/Murlok/Mythicstats not re-read here. Partial run, manifest left alone.

- 2026-12-03 (nightly, ~13:00 UTC) · WCL collector raid 360 / M+ 320 landed (success, nothing retired); check-wcl-metrics passes. Murlok 40 rows (source <time> 12-03) applied; Mythicstats receipt **invalid** (/period/latest -> 1092, HTTP 200, "top-2000 population could not be verified"), 0 rows, series retained -> parse_error; check-stable-metrics passes. Bloodmallet 24/24 MID2 identical at 11-25 (Balance/Aug/Dev error body); 12.1.7 hold 12-01, 0/24 on/after -> held, partial. SimC: HTML unchanged (12.1.5.70783, 261a211590, 11-18); MID2_Raid.txt is a 272-byte stub of a 12.1.7.71263 run (HEAD 97d849844a) with no ranking -> partial (a 12.1.7 re-sim is in progress upstream). WoWMeta snapshotDate 09-15, 40/40 identical -> partial. Archon numbers blocked (Cloudflare).

- 2026-12-02 (local scheduled run, ~15:30 UTC) · Archon browser lane (Brave) read all nine pages with no challenge. Mythic 95th DPS 33 rows asOf 12-02 (median +0.1%, largest -0.8% Fury Warrior), Mythic HPS 7 (-0.0%, largest +0.2%), Heroic DPS 33 asOf 12-01 (+0.2%, largest +0.5%), Heroic HPS 7 (+0.2%), M+ score 40 asOf 12-02 (28 changed, largest -0.5% Feral), raid Popularity 40 (11 changed, largest 0.4 pts Brewmaster), M+ Popularity 40 (9 changed, largest 0.1), survivability 40 tiers asOf 12-02 with 6 changes (Fire Mage, Elemental and Enhancement Shaman A -> S; Guardian Druid and Vengeance DH A -> B; Protection Paladin A -> C). No value-move or family-median finding. Bloodmallet/SimC/WoWMeta/WCL/Murlok/Mythicstats not re-read here. Partial run, manifest left alone.

- 2026-12-02 (nightly re-run, ~08:20 UTC) · WCL collector raid 360 / M+ 320 landed (success, nothing retired); check-wcl-metrics passes. Murlok 40 rows (source <time> 12-02) applied; Mythicstats pending (/period/latest -> 1092, HTTP 404), series retained; check-stable-metrics passes. Bloodmallet 24/24 MID2 identical at 11-25 (Balance/Aug/Dev error body); 12.1.7 hold 12-01, 0/24 on/after -> held, partial. SimC MID2_Raid.txt unchanged (LM 11-18, HEAD 261a211590) -> partial. WoWMeta snapshotDate 09-15, 0/40 diffs -> partial. Archon blocked.

- 2026-12-02 (nightly, ~03:20 UTC) · WCL collector raid 360 / M+ 320 landed (success, nothing retired); check-wcl-metrics passes. Murlok 40 rows (source 12-01) + Mythicstats period 1091 40 rows (role totals 24.9/35.1/20/20; 20 changed rows dated 12-02, coverage 11-30 -> partial) applied from metrics-fetch/updates.json; check-stable-metrics passes. Bloodmallet 24/24 MID2 identical at 11-25 (Balance/Aug/Dev still error); 12.1.7 hold date 12-01 now in force, 0/24 charts on/after it -> held, partial. SimC MID2_Raid.txt unchanged (LM 11-18, HEAD 261a211590) -> partial. WoWMeta snapshotDate 09-15, 0/40 diffs -> partial. Archon blocked.

- 2026-12-01 (local scheduled run, ~15:10 UTC) · Archon browser lane (Brave) read all nine pages with no challenge. Mythic 95th DPS 33 rows asOf 12-01 (median +0.1%, largest +0.8% Fury), Mythic HPS 7 (+0.0%), Heroic DPS 33 asOf 11-30 (+0.1%), Heroic HPS 7 (+0.0%), M+ score 40 asOf 12-01 (29 changed, largest +0.2%), raid Popularity 40 (10 changed, largest 0.2 pts), M+ Popularity 40 (4 changed), survivability 40 tiers re-dated 12-01 with 0 changes. No value-move or family-median finding. Bloodmallet/SimC/WoWMeta/WCL/Murlok not re-read here. Partial run, manifest left alone.
- 2026-11-30 (nightly, ~23:45 UTC) · WCL collector raid 360 / M+ 320 landed (success, nothing retired); check-wcl-metrics passes. Murlok 40 rows (source 11-30) + Mythicstats period 1091 40 rows (role totals 25.3/34.7/20/20) applied from metrics-fetch/updates.json; check-stable-metrics passes. Bloodmallet 24/24 MID2 identical at 11-25 (Balance/Aug/Dev still error) -> partial; the 12.1.7 hold date (LABEL_FLIP_DUE 12-01) not yet reached. SimC MID2_Raid.txt unchanged (LM 11-18, HEAD 261a211590) -> partial. WoWMeta snapshotDate 09-15, 0/40 diffs -> partial. Archon blocked.
- 2026-11-30 (local scheduled run, ~15:00 UTC) · Archon browser lane (Brave) read all nine pages with no challenge; `lastUpdated` 11-30. Every Mythic/Heroic DPS+HPS, M+ score and Popularity number identical to stored, so those rows keep asOf 11-29. Survivability 40 tiers re-dated 11-30 with 3 changes: Vengeance DH B->A, Guardian Druid B->A, Protection Paladin C->A. No value-move or family-median finding. Bloodmallet/SimC/WoWMeta/WCL/Murlok not re-read here (nightly 11-29 covered them). Partial run, manifest left alone.


## Pruned 2026-12-08 (interactive session)

Entries older than the 2026-11-30 local scheduled run were removed here, per this file's own
"keep the newest ~20" rule: the file had reached **238,831 bytes** in a Windows checkout,
inside 25 KB of the Read tool's 262,144-byte gate. 132 entries -> 20.
The pruned range (the 2026-09-15 nightly to the 2026-11-30 attended run) was read in full for
durable lessons first, and the ones that lived nowhere else moved into SKILL.md in the same
commit, under "Lessons promoted from `log.md` (2026-12-08 prune)": the SimC host, ranking-line
shape, progress lines and stub, and the two `asOf` bases on record; the 2026-10-28 Bloodmallet
mid re-sim hold and the nights that merged instead; WoWMeta's `block.rankings`; Mythicstats'
weekly `invalid` receipt and printed zeros; Murlok's "Source date regressed"; how to read a
Warcraft Logs receipt; and judging Archon by body on the runner. Three stale counts in SKILL.md
were corrected with them (the SimC and Bloodmallet pools are 24 since Feral rejoined, and
Archon's non-numeric manifest keys). Two questions the range raised have no recorded owner
decision and are stated as open there: which date SimC rows carry, and whether a mid re-sim
outside a patch hold holds the Bloodmallet pool. The rest was run narrative.

## Pruned 2026-09-30 (nightly)

Entries older than 2026-09-14 were removed here, per this file's own "keep the newest ~20"
rule: with tonight's entry the file had reached **237,605 bytes**, inside 25 KB of the Read
tool's 262,144-byte gate that made this log unreadable once before. 46 entries -> 20.
The pruned range was scanned for durable lessons first and held none that is not already in
SKILL.md: its ⚠️ notes were the Murlok `<a>`-attribute-order trap and the
`<time datetime>`-over-rendered-date rule (both in the Murlok recipe, and both moot agent-side
now that Murlok is collected deterministically), the Bloodmallet wholesale-hold reasoning (in
the Bloodmallet recipe), and the Mythicstats chart-departure case (the retirement rule, in the
Mythicstats recipe). The rest was run narrative.
