# refresh-tiers run log

Keep the newest ~20 entries. Prune only in a local or interactive run, and first move any lesson
that lives only in the entries being dropped into reference/ and its rule into SKILL.md in one line:
the nightly publishes data/, dist/ and these logs but never those files, so a nightly prune can
delete a rule but cannot save it. Pruned 2026-08-15 (these four logs held 64-78 entries each, and none had ever been pruned):
watch-creators had reached 270KB, over the Read tool's 262,144-byte gate, so a bare Read of it
returned NOTHING. Pruned again: refresh-metrics and watch-creators by the 2026-09-30
nightly, ptr-watch and refresh-tiers on 2026-10-06, and those two again on 2026-12-09
(to the entries dated 2026-12-02 on, after their lessons moved to SKILL.md).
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

- 2027-01-01 nightly: Method 2/2 pages HTTP 200, 80/80 letters, 0 changed, s2 unchanged, snapshots 2027-01-01. Icy Veins HTTP 403 on the first page (blocked). Wowhead 6/6 HTTP 202 AWS WAF challenge (blocked). Archon raid 403 Cloudflare / M+ human verification, agent fetches 403 (blocked). Desktop's 2027-01-01 IV/Wowhead/Archon reads held exactly. No tier movement.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2027-01-01 (~15:06-15:11 UTC, local scheduled run) — Icy Veins' Season 3 Mythic+ list is out and registered · six Archon raid letters confirmed, eight waiting

- **Icy Veins' Season 3 list (`icyveins-ptr`, by Petko):** the three PTR pages now name "Patch 12.2 / Season 3", with their own date 2026-12-20. On 12-31 they still described Season 2. `look` passed all three, and `register` added the reviewed entry (owner decision 2026-12-25): 40 rows, 35 letters, five specs held back by the author and stored as null (Fire, Fury, Marksmanship, Holy Priest, Vengeance). It feeds the 12.2 M+ forecast and never the live consensus. From the next run on it is read with `look`, `check`, `apply-ratings` and `stamp-sources`.
- The page date is two days before the December 22 build, and the same five specs stand outside the tiers in Petko's video list of 12-27.
- **What it moved (12.2 forecast, M+):** 14 letters, all up. Unholy A 70 → A+ 84, Balance A 67 → A+ 77, Guardian A 61 → A+ 77, Restoration Druid A 64 → A+ 79, Augmentation A 73 → A+ 85, Discipline A 69 → A+ 81, Enhancement A 72 → A+ 86, Holy Paladin A+ 82 → S 91, Protection Warrior A+ 85 → S 91; Devastation, Frost Mage, Brewmaster, Demonology and Destruction B → A. Enhancement's score also holds izen's new note.
- Icy Veins live (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30.
- Wowhead (signed-in browser): 6 pages, 80 rows, 0 changed. Page dates: raid DPS and tanks 12-02, raid healers 11-03, M+ DPS 10-22, healers 10-13, tanks 10-23. No challenge.
- Archon (signed-in browser): 9 pages, no challenge. Raid letters come from data cut on 01-01; M+ DPS and tanks from 01-01, M+ healers from 12-31. M+ unchanged. **All six raid letters that waited since 12-31 are confirmed:** Augmentation, Devastation, Arms and Havoc S → A, Protection Warrior A → S, Vengeance B → A. Eight new ones wait for a second cut: Demonology, Shadow and Windwalker S → A, Enhancement, Arcane and Unholy A → B, Holy Paladin and Discipline B → C.
- `npm run gates:local` passed after each site; `freeze-season` had nothing to freeze.
- Shown, 12.2 forecast for raid: Vengeance B 56 → A 59, Protection Paladin A 73 → A+ 74, Subtlety A+ 74 → A 73, all from the Archon letters.
- Shown, raid consensus: Havoc A 62 → B 55, Devastation A+ 77 → A 70, Arms S 88 → A+ 81; inside a letter Vengeance 49 → 55, Augmentation 56 → 49, Protection Warrior 60 → 67. The M+ consensus did not move.
- **For a person:** `SOURCES.md` ("Next-season tier lists") still says the list is waiting. That is a docs edit, so it needs a pull request.

## 2026-12-31T18:09:59.000Z — nightly agent notes

- 2026-12-31 nightly: Method 2/2 pages HTTP 200, 80/80 letters, 0 changed, s2 unchanged, snapshots 2026-12-31. Icy Veins HTTP 403 on the first page (blocked). Wowhead 6/6 HTTP 202 AWS WAF challenge (blocked). Archon raid 403 Cloudflare / M+ human verification (blocked). Desktop's 2026-12-31 IV/Wowhead/Archon reads held exactly. No tier movement.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-31 (~15:24-15:30 UTC, local run) — Icy Veins, Wowhead and Archon read · no letter changed · six Archon raid letters waiting

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. The 12.2 PTR pages still describe Season 2 (page date 2026-08-09), so nothing was loaded.
- Wowhead (signed-in browser): 6 pages, 80 rows, 0 changed. Page dates: raid DPS and tanks 12-02, raid healers 11-03, M+ DPS 10-22, healers 10-13, tanks 10-23. No challenge.
- Archon (signed-in browser): 9 pages, no challenge. Raid letters come from data cut on 12-31, M+ letters from 12-30. M+ unchanged. **Six raid letters wait for a second cut:** Augmentation, Devastation, Arms and Havoc S → A, Protection Warrior A → S, Vengeance B → A. Arms and Havoc had waited before and were back at S on 12-30.
- `npm run gates:local` passed after each site; `freeze-season` had nothing to freeze.
- Shown: neither consensus moved, raid or M+.

## 2026-12-30T18:02:10.000Z — nightly agent notes

- 2026-12-30 nightly: Method 2/2 pages HTTP 200, 80/80 letters, 0 changed, s2 unchanged, snapshots 2026-12-30. Icy Veins HTTP 403 on the first page (blocked). Wowhead 6/6 HTTP 202 AWS WAF challenge (blocked). Archon raid 403 Cloudflare / M+ human verification (blocked). Desktop's 2026-12-30 IV/Wowhead/Archon reads held exactly. No tier movement.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-30 (~15:07-15:14 UTC, local run) — Icy Veins, Wowhead and Archon read · Devourer's raid letter S → A · no letter waiting

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. The 12.2 PTR pages still describe Season 2 (page date 2026-08-09), so nothing was loaded.
- Wowhead (signed-in browser): 6 pages, 80 rows, 0 changed. Page dates: raid DPS and tanks 12-02, raid healers 11-03, M+ DPS 10-22, healers 10-13, tanks 10-23. No challenge.
- Archon (signed-in browser): 9 pages, no challenge. Raid letters come from data cut on 12-30, M+ letters from 12-29. **Devourer raid S → A**, confirmed by a second cut (first seen 12-28).
- The other five waiting raid letters did not hold: Arms and Havoc are back at S, Mistweaver at A, Holy Paladin and Discipline at B, which are the stored letters. Nothing is waiting now. The two-read rule kept five one-day swings off the page.
- `npm run gates:local` passed after each site; `freeze-season` had nothing to freeze.
- Shown: raid consensus, Devourer 73 → 66, still A. The M+ consensus did not move.

## 2026-12-29T18:20:01.000Z — nightly agent notes

- 2026-12-29 nightly: Method 2/2 pages HTTP 200, 80/80 letters, 0 changed, s2 unchanged, snapshots 2026-12-29. Icy Veins HTTP 403 on the first page (blocked). Wowhead 6/6 HTTP 202 AWS WAF challenge (blocked). Archon raid 403 Cloudflare / M+ human verification (blocked). Desktop's 2026-12-29 IV/Wowhead/Archon reads held exactly. No tier movement.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-29 (~15:07-15:14 UTC, local scheduled run) — Icy Veins, Wowhead and Archon read · no stored letter changed · 6 Archon letters waiting

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. The 12.2 PTR pages still describe Season 2 (page date 2026-08-09), so nothing was loaded.
- Wowhead (Brave): 6 pages, 80 rows, 0 changed. Page dates: raid DPS and tanks 12-02, raid healers 11-03, M+ DPS 10-22, healers 10-13, tanks 10-23. No challenge.
- Archon (Brave): 9 pages, no challenge. Raid letters come from data cut on 12-29, M+ letters from 12-28. No stored letter changed. Six raid letters wait for a second read: Arms and Devourer S → A, Holy Paladin and Discipline B → C (first seen 12-28); Havoc S → A and Mistweaver A → B (first seen today).
- The four from 12-28 did not confirm today. They were stored before the `cut` rule landed that night, so there was no older cut to compare; today's read recorded one. They can count from Archon's next new cut, normally on 12-30.
- `npm run gates:local` passed with all ten keys; `freeze-season` had nothing to freeze.
- Shown: the live consensus did not move in either bracket.

## 2026-12-29 (~00:44-00:52 UTC, local run started by hand) — Icy Veins and Wowhead unchanged · Archon's raid letters read but not merged

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. Wowhead (Brave): 6 pages, 80 rows, 0 changed, page dates equal to the stored `published`. No challenge on either.
- **Archon (Brave, nine pages, no challenge): the letters were not merged, on purpose.** The checker found every raid and M+ value and parse count equal to the stored rows: Archon had not re-cut its data since this morning's read (~15:58 UTC on 12-28). The date had rolled over in UTC, so `apply-ratings` would have taken the second look at the same numbers for "two different days" and confirmed the four held letters.
- **Still waiting in `pendingRatings`** (seen 2026-12-28): Devourer and Arms S → A, Holy Paladin and Discipline B → C. The page still shows all four. The next read of a new cut confirms or drops them. The 36 other raid letters and all 40 M+ letters equal the stored ones. The six letter pages keep their 12-28 `snapshot`.
- Consensus: no change in either bracket. `freeze-season` had nothing to freeze. No list describes Season 3 yet: Icy Veins' PTR address still serves the old Season 2 page (page date 2026-08-09). Nothing is queued for recovery.

## 2026-12-28T21:10:42.000Z — nightly agent notes

- 2026-12-28 nightly: Method via tier-pages fetch 200, raid 40/40 and M+ 40/40, 0 moves, s2, snapshots stamped 12-28. Icy Veins first page HTTP 403 (read ended, blocked). Wowhead six pages HTTP 202 AWS WAF challenge (blocked). Archon raid and M+ routes 403 / human verification (blocked). Desktop 12-28 letters, dates and pendingRatings kept exactly. Consensus unchanged (shown-changes: no change in either bracket or the forecast).
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-28 (~15:55-16:35 UTC, local scheduled run) — Icy Veins, Wowhead and Archon read; 12 Archon raid DPS letters confirmed, 4 letters newly held

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. Wowhead (Brave): 6 pages, 80 rows, 0 changed, page dates equal to the stored `published`. No challenge on either.
- **Archon (Brave, nine pages, no challenge): 12 of the 13 raid DPS letters held on 12-27 were read again and now count.** S → A: Affliction, Assassination, Frost Mage, Unholy, Arcane, Enhancement. A → B: Survival, Fury, Elemental, Feral. B → C: Outlaw, Beast Mastery. The thirteenth, Fire, is back in S and was dropped.
- **Four new raid letters wait in `pendingRatings`** (seen 2026-12-28): Devourer and Arms S → A, Holy Paladin and Discipline B → C. Holy Paladin and Discipline were confirmed one letter higher, at B, only on 12-26. Tomorrow's read confirms or drops them.
- Consensus, raid: Arcane S 88 → A+ 81, Assassination A+ 75 → A 68, and Feral, Survival, Beast Mastery and Outlaw B → C (45, 45, 40 and 45 to 39, 39, 34 and 39). Six more scores fell inside their letters. M+: no change.
- Our 12.2 forecast moved with the new letters and with Petko's list (watch-creators log). Raid, 7 letters: Balance, Augmentation, Devastation, Marksmanship and Frost Mage A+ → A; Windwalker and Destruction A → B. M+, 8 letters: Restoration Druid and Shadow B → A, Protection Paladin and Assassination A → A+; Devastation, Survival, Brewmaster and Windwalker A → B.
- Method was not re-read: the nightly read it on 12-27 and nothing is queued for recovery. `freeze-season` had nothing to freeze. No list describes Season 3 yet: Icy Veins' PTR address still serves the old Season 2 page (page date 2026-08-09).

## 2026-12-27T17:08:57.000Z — nightly agent notes

- 2026-12-27 nightly: Method via tier-pages fetch 200, raid 40/40 and M+ 40/40, 0 moves, s2, snapshots stamped 12-27. Icy Veins first page HTTP 403 (read ended, blocked). Wowhead six pages HTTP 202 AWS WAF challenge (blocked). Archon raid and M+ routes 403 / human verification (blocked). Desktop's 12-27 letters, dates and pendingRatings kept exactly. Consensus unchanged.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-27 (~15:25-15:40 UTC, local scheduled run) — Icy Veins, Wowhead and Archon read; 4 Archon raid tank letters confirmed, 13 raid DPS letters held

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. Wowhead (Brave): 6 pages, 80 rows, 0 changed, page dates equal to the stored `published`. No challenge on either.
- **Archon (Brave, nine pages, no challenge): the four raid tank letters held on 12-26 were read again and now count:** Protection Warrior S → A, Vengeance, Guardian and Blood A → B.
- **Thirteen raid DPS letters differ and wait in `pendingRatings`** (seen 2026-12-27). S → A: Affliction, Assassination, Fire, Frost Mage, Unholy, Arcane, Enhancement. A → B: Survival, Fury, Elemental, Feral. B → C: Outlaw, Beast Mastery. Every one moves down one letter while Archon's Mythic DPS numbers barely moved (median +0.2%), so its band edges moved, not the specs. Tomorrow's read confirms or drops them.
- Consensus, raid: Blood S 91 → A+ 85; Vengeance B 55 → 49, Guardian A 70 → 64 and Protection Warrior A 67 → 60 inside their letters. M+: no change.
- Our 12.2 forecast, raid: Vengeance A 61 → B 56, Brewmaster A+ 75 → A 72, Protection Paladin A+ 74 → A 73, Affliction S 88 → A+ 87. Five more raid scores and seven M+ scores moved inside their letters.
- Method was not re-read: the nightly read it on 12-26 and nothing is queued for recovery. `freeze-season` had nothing to freeze. No list describes Season 3 yet: Icy Veins' PTR address still serves the old Season 2 page (page date 2026-08-09).

## 2026-12-26T16:41:21.000Z — nightly agent notes

- 2026-12-26 nightly (second run): Method via tier-pages fetch 200, raid 40/40 and M+ 40/40, 0 moves, s2, snapshots already 12-26. Icy Veins first page HTTP 403 (read ended, blocked). Wowhead six pages HTTP 202 AWS WAF challenge (blocked). Archon raid and M+ routes 403 / human verification (blocked). Desktop's 12-26 letters, dates and pendingRatings kept exactly. Consensus unchanged.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-26 (~15:05-15:35 UTC, local scheduled run) — Icy Veins, Wowhead and Archon read; 3 Archon raid healer letters confirmed, 4 raid tank letters held

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. Wowhead (Brave): 6 pages, 80 rows, 0 changed, page dates equal to the stored `published`. No challenge on either.
- **Archon (Brave, nine pages, no challenge): the three raid healer letters held on 12-25 were read again and now count:** Mistweaver B → A, Discipline C → B, Holy Paladin C → B.
- **Four raid tank letters differ and wait in `pendingRatings`** (seen 2026-12-26): Protection Warrior S → A, Vengeance, Guardian and Blood A → B. Protection Paladin is alone in S. Tomorrow's read confirms or drops them.
- Consensus, raid: Holy Paladin B 56 → A 62, Discipline A 72 → A+ 78, Mistweaver B 49 → 55. M+: no change.
- Our 12.2 forecast, raid (from the healer letters and the new creator reads): Holy Priest B 56 → A 59, Restoration Shaman A 71 → A+ 74, Affliction A+ 87 → S 88. M+: Guardian A+ 80 → A 72.
- Method was not re-read: the nightly read it today and nothing of it is queued for recovery. `freeze-season` had nothing to freeze. No list describes Season 3 yet.

## 2026-12-26T13:35:35.000Z — nightly agent notes

- 2026-12-26 nightly: Method via tier-pages fetch 200, raid 40/40 and M+ 40/40, 0 moves, s2, snapshots 12-25 -> 12-26. Icy Veins first page HTTP 403 (read ended, blocked). Wowhead six pages HTTP 202 AWS WAF challenge (blocked). Archon raid and M+ routes 403 / human verification (blocked). Consensus unchanged.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-25T17:27:23.000Z — nightly agent notes

- 2026-12-25 nightly: Method via tier-pages fetch 200, raid 40/40 and M+ 40/40, 0 moves, s2, snapshots 12-24 -> 12-25. Icy Veins first page HTTP 403 (read ended), Wowhead 6/6 HTTP 202 WAF, Archon raid and M+ 403 (source-health receipt agrees): all held exactly as today's local run left them. No seasonVerified change, so no freeze needed.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-25 (~15:05-15:25 UTC, local scheduled run) — Icy Veins, Wowhead and Archon read; 0 letters changed, 3 Archon raid letters held

- Icy Veins (curl, home connection): 6 pages, 80 rows, 0 changed, page dates still 2026-11-30. Wowhead (Brave): 6 pages, 80 rows, 0 changed, page dates equal to the stored `published`. No challenge on either.
- **Archon (Brave, nine pages, no challenge): three raid healer letters differ and wait in `pendingRatings`** (seen 2026-12-25): Mistweaver B → A, Discipline C → B, Holy Paladin C → B. Every other letter is unchanged. Tomorrow's read confirms or drops them.
- Consensus: no change in raid or M+. Our 12.2 forecast, raid: Frost Mage A 73 → A+ 74; two scores moved a point inside their letter. M+: three scores moved a point.
- Method was not re-read: `source-reliability.mjs` lists nothing to recover. `freeze-season` had nothing to freeze. No list describes Season 3 yet.

## 2026-12-24 (~21:40-21:50 UTC, second local run, started by hand) — Icy Veins, Wowhead and Archon read again; 0 letters changed

- Icy Veins (six pages, page dates 2026-11-30), Wowhead (six pages, page dates equal to the stored `published`) and Archon (nine pages): 240 letters, 0 changed, no challenge anywhere. All 18 tier-list pages were already dated 2026-12-24.
- No `pendingRatings` are open. `source-reliability.mjs` lists nothing to recover, so Method was not re-read. `freeze-season` had nothing to freeze. No list describes Season 3 yet.
- First run on `tier-pages.mjs`. It refused a Wowhead capture whose `capturedAt` had been typed a few minutes ahead of the clock; the time now comes from `date -u`, and the page hashes matched.

## 2026-12-24T17:29:15.000Z — nightly agent notes

- 2026-12-24 nightly: Method curl 200, raid 40/40 and M+ 40/40, 0 moves, s2, snapshots to 12-24. Icy Veins 6/6 HTTP 403, Wowhead 6/6 HTTP 202 WAF, Archon raid and M+ 403: all held exactly as today's local run left them. No seasonVerified change, so no freeze needed.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-24 (~14:45-15:10 UTC, local scheduled run) — Icy Veins, Wowhead and Archon read; Archon's 11 raid moves confirmed

- Icy Veins 6 pages, 80 rows, 0 letters changed; the pages still say 2026-11-30. Wowhead 6 pages, raid 40/40 and M+ 40/40, 0 changed, page dates equal to the stored `published`. No challenge on either.
- **Archon: the second day's read agreed, so 11 raid letters landed** under the two-read rule: Fire, Frost Mage, Arcane, Assassination, Unholy and Enhancement A→S; Fury, Feral and Elemental B→A; Outlaw and Beast Mastery C→B. All one step. No `pendingRatings` are left. M+ letters, tanks, healers and survivability: 0 changed.
- Consensus moves from it (raid): Arcane A+→S, Assassination A→A+, Feral, Beast Mastery and Outlaw C→B. The other six moved inside their letter.
- Method was not re-read: `source-reliability.mjs` lists nothing to recover. No list describes Season 3 yet.

## 2026-12-23T17:35:11.000Z — nightly agent notes

- 2026-12-23 nightly: Method raid 40/40 + M+ 40/40 (curl, HTTP 200), Midnight Season 2 body, 0 moves, snapshot 2026-12-22 -> 2026-12-23, published unchanged (raid 2026-08-10, M+ 2026-10-14). Icy Veins 6/6 HTTP 403, Wowhead 6/6 HTTP 202 WAF challenge, Archon HTTP 403 (and source-health blocked): letters, snapshots (2026-12-23 from the local browser run), published and seasonVerified untouched. No seasonVerified change. No 12.2/Season 3 tier list seen.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-23 (~16:00 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 1 raid letter confirmed, 11 held for a second read

- Icy Veins (curl, home connection): six pages HTTP 200, 80 letters, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-23, `published` unchanged.
- Wowhead (Brave, ordinary loads): six pages, 80 letters, page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-23.
- Archon (Brave, nine pages, no challenge; Mythic raid `lastUpdated` 12-23, M+ and Heroic 12-22; the M+ pages show Season 2): raid Survival Hunter B → A had its second read and is stored. Eleven more raid letters differ and wait in `pendingRatings` (seen 2026-12-23): Fire, Frost Mage, Arcane, Assassination, Unholy and Enhancement A → S; Fury, Elemental and Feral B → A; Outlaw and Beast Mastery C → B. All eleven move up one place, on the day after a weekly reset, while the Mythic DPS median moved only 0.3%: a cut-off shift is likelier than eleven specs gaining at once. A read on a later UTC day settles them. No M+ letter differs.
- `freeze-season` had nothing to freeze. No 12.2 or Season 3 tier list seen. Method was read by the 12-22 nightly and was not repeated.

## 2026-12-22T17:43:15.000Z — nightly agent notes

- 2026-12-22 nightly (2nd): Method raid 40/40 + M+ 40/40 (curl, HTTP 200), Midnight Season 2 body, 0 moves, snapshot 2026-12-22, published unchanged (raid 2026-08-10, M+ 2026-10-14). Icy Veins 6/6 HTTP 403, Wowhead 6/6 HTTP 202 WAF challenge, Archon 9/9 HTTP 403: letters, snapshots (2026-12-22 from the local browser run), published and seasonVerified untouched. No seasonVerified change. No 12.2/Season 3 tier list seen.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-22 (~15:15 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 1 raid letter, held for a second read

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 unique, 80 non-null, Devourer present, titles 12.1.7 and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-22, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-22.
- Archon (Brave, nine pages, no challenge, every hash accepted; Mythic raid and M+ tank `lastUpdated` 12-22, M+ DPS and healer and the Heroic pages 12-21; the M+ pages show Season 2): 1 of 80 letters differs, raid Survival Hunter B → A. First run under the two-read rule: B stays and the A waits in `pendingRatings` (seen 2026-12-22). A read on a later UTC day settles it. No stored letter changed, no `seasonVerified` change, and freeze-season had nothing to freeze.
- Method was read by the 12-22 nightly and was not repeated.

## 2026-12-22T06:32:42.000Z — nightly agent notes

- 2026-12-22 nightly: Method raid 40/40 + M+ 40/40 (curl, HTTP 200), Midnight Season 2 body, 0 moves, snapshot 2026-12-22, published unchanged (raid 2026-08-10, M+ 2026-10-14). Icy Veins 6/6 HTTP 403, Wowhead 6/6 HTTP 202 WAF challenge, Archon 403 on both brackets: letters, snapshots (2026-12-21 from the local run), published and seasonVerified untouched. No seasonVerified change.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-21T19:59:14.000Z — nightly agent notes

- 2026-12-21 nightly: Method raid 40/40 + M+ 40/40 (curl, HTTP 200), Midnight Season 2 body, 0 moves, snapshot 2026-12-21, published unchanged (raid 2026-08-10, M+ 2026-10-14). Icy Veins 6/6 HTTP 403, Wowhead 6/6 HTTP 202 WAF challenge, Archon 403 on both brackets: letters, snapshots (2026-12-21 from the local run), published and seasonVerified untouched. No seasonVerified change.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-21 (~16:20 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 16 raid letters, all one step

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 unique, 80 non-null, Devourer present, titles "(12.1.7)" and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-21, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-21.
- Archon (Brave, nine pages, every hash accepted; raid `lastUpdated` 12-21, M+ DPS and healer 12-20, M+ tank 12-21): 16 raid letters moved one step, 0 two-step. DPS down: Assassination, Frost Mage, Enhancement, Unholy, Arcane S → A; Survival, Fury, Elemental, Feral, Destruction A → B; Beast Mastery, Outlaw B → C. Tanks up: Protection Warrior A → S; Vengeance, Guardian, Blood B → A. Raid healers and all M+ letters unchanged. Churn line `archon:raid 16 (0 two-step)`, no anomaly finding. Eight raid consensus letters follow (Blood A+ → S; Arcane S → A+; Assassination A+ → A; Destruction A → B; Feral, Beast Mastery, Survival, Outlaw B → C). No `seasonVerified` change; freeze-season had nothing to freeze.

## 2026-12-20 (~17:10 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 16 raid letters, all one step

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 unique, 80 non-null, Devourer present, titles "(12.1.7)" and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-20, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-20.
- Archon (same Brave, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted): 80/80 letters, 16 changed, all raid and all one step. Up: Havoc, Augmentation, Assassination, Enhancement, Unholy, Arcane and Frost Mage A → S; Survival, Fury, Feral, Elemental and Destruction B → A; Beast Mastery and Outlaw C → B. Down: Protection Warrior S → A, Vengeance A → B. The Mythic numbers behind them moved at most 1.1% (median +0.4%), so this is the raid DPS list re-cutting its bands (19 of 27 specs now sit in S), not a change in strength. M+ 0 changed. Churn raid 16 of 25 allowed, no two-step, no movement finding. Eight raid consensus letters moved one step with it. Ten snapshots stamped as the checker listed. Raid pages carry no "Season N" cue; era from the Midnight titles and the full Season 2 roster. `lastUpdated` 12-20 on the Mythic raid and M+ healer pages, 12-19 on the M+ DPS and tank and Heroic pages.
- Method was read by today's nightly (~16:05 UTC) and was not repeated; the recovery queue is empty.

## 2026-12-20T15:51:47.000Z — nightly agent notes

- 2026-12-20 nightly: Method raid 40/40 + M+ 40/40 (curl, HTTP 200), Midnight Season 2, 0 moves, snapshot 2026-12-20, published unchanged (raid 2026-08-10, M+ 2026-10-14). Icy Veins 6/6 HTTP 403, Wowhead 6/6 HTTP 202 WAF challenge, Archon 403/human-verification: letters, snapshots, published and seasonVerified untouched. No seasonVerified change.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-19T15:38:58.000Z — nightly agent notes

- 2026-12-19 nightly: Method 80/80 rows (raid 40, M+ 40, Devourer present, no duplicates), curl transport, 0 letter changes, snapshot -> 2026-12-19, page dates unchanged (raid 10 Aug, M+ 14 Oct). Icy Veins 403 Cloudflare, Wowhead 202 AWS WAF, Archon 403/human verification: letters and dates held from today's desktop run. No seasonVerified change.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-19 (~15:12 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 2 raid tank letters down

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 unique, 80 non-null, Devourer present, titles "(12.1.7)" and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-19, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-19.
- Archon (same Brave, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted): 80/80 letters, 2 changed, both one step: raid Guardian Druid and Blood Death Knight A → B. The same two went A → B on 12-17 and back on 12-18, while their Mythic numbers rose, so this is the band edge moving. M+ 0 changed. Churn raid 2, no two-step, no movement finding. Ten snapshots stamped as the checker listed. Raid pages carry no "Season N" cue; era from the Midnight titles and the full Season 2 roster. `lastUpdated` 12-19 on the Mythic raid and M+ DPS and tank pages, 12-18 on the M+ healer and Heroic pages.
- Method was read by the nightly (12-18 ~16:35 UTC) and was not repeated; the recovery queue was empty.

## 2026-12-18T16:32:29.000Z — nightly agent notes

- 2026-12-18 nightly — Method (curl) 80/80, 0 changed, Season 2 bodies, page dates 08-10 and 10-14; snapshot moved to 12-18. Icy Veins 6x HTTP 403 Cloudflare, Wowhead 6x HTTP 202 AWS WAF, Archon walled (source-health 403/human-verification, one agent curl 403): all held exactly as committed from today's desktop run. No seasonVerified change, so no freeze needed.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-18 (~15:35 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 7 tank letters back up

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 unique, 80 non-null, Devourer present, titles "(12.1.7)" and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-18, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-18.
- Archon (same Brave, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted): 80/80 letters, 7 changed, every one a single step up and every one a tank. Raid: Guardian Druid and Blood Death Knight B → A. M+: Guardian A → S; Protection Paladin, Vengeance, Protection Warrior and Brewmaster C → B. All seven undo a step from yesterday's read; the M+ DPS steps down from yesterday stand. Churn raid 2, M+ 5, no two-step, no movement finding. Ten snapshots stamped as the checker listed. Raid pages carry no "Season N" cue; era from the Midnight titles and the full Season 2 roster. `lastUpdated` 12-18 on the Mythic raid pages, 12-17 on the M+ and Heroic pages.
- Method was read by the nightly (12-17 ~17:00 UTC) and was not repeated; the recovery queue was empty.

## 2026-12-17T16:57:35.000Z — nightly agent notes

- 2026-12-17 nightly: Method both pages HTTP 200 via curl, raid 40/40 and M+ 40/40 unique specs (raid S6/A11/B17/C6, M+ S6/A12/B18/C4), Devourer present, Season 2 bodies, 0 letter changes; Last Updated 10 Aug (raid) / 14 Oct (M+) match stored published; snapshot 2026-12-17.
- Icy Veins: all six pages HTTP 403 (0 tier-list-entry). Wowhead: all six HTTP 202 AWS WAF challenge. Archon: source-health receipt plus one ordinary curl walled. All held exactly as the 2026-12-17 desktop run left them.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-17 (~15:30 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 18 letter changes

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 unique, 80 non-null, Devourer present, titles "(12.1.7)" and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-17, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-17.
- Archon (same Brave, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted): 80/80 letters, 18 changed, every one a single step down. Raid tanks: Guardian Druid and Blood Death Knight A → B. M+ DPS: Enhancement, Unholy, Windwalker and Feral A → B; Beast Mastery, Fury, Outlaw, Shadow, Marksmanship, Balance and Fire B → C. M+ tanks: Guardian S → A; Protection Paladin, Vengeance, Protection Warrior and Brewmaster B → C. The M+ scores behind them moved at most 0.6%, so this looks like the `this-week` list re-cutting its bands, not a change in strength. Churn raid 2, M+ 16, no two-step, no movement finding. Ten snapshots stamped as the checker listed. Raid pages carry no "Season N" cue; era from the Midnight titles and full Season 2 roster.
- Method was read by the nightly (12-16 ~20:20 UTC) and was not repeated; the recovery queue was empty.

## 2026-12-16T20:05:12.000Z — nightly agent notes

- 2026-12-16 nightly (~20:20Z): Method both pages HTTP 200 via curl, raid 40/40 and M+ 40/40, Midnight Season 2 body, Devourer present, 0 letter changes; Last Updated lines 14 Oct (M+) and 10 Aug (raid) unchanged.
- Icy Veins: all six pages HTTP 403 (0 tier-list-entry). Wowhead: all six HTTP 202 AWS WAF challenge. Archon: source-health receipt blocked on both routes, one agent curl HTTP 403. All three held exactly as committed (desktop run snapshots 2026-12-16).
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-16 (~15:10 UTC, local scheduled run) — Icy Veins, Wowhead and Archon letters unchanged

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 rows, 80 non-null, Devourer present, titles "(12.1.7)" and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-16, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-16.
- Archon (same Brave, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted): 80/80 letters, 0 changed. Ten snapshots stamped as the checker listed. Raid pages carry no "Season N" cue; era from the Midnight titles and the full Season 2 roster.
- Method was read by the nightly nine hours earlier and was not repeated.

## 2026-12-16T05:52:14.000Z — nightly agent notes

- 2026-12-16 rerun: Method raid 40/40, M+ 40/40 (curl, HTTP 200, bodies Midnight Season 2), 0 moves, published 2026-08-10/2026-10-14 unchanged, nothing written.
- Icy Veins 6/6 HTTP 403 Cloudflare; Wowhead 6/6 HTTP 202 AWS WAF; Archon HTTP 403 Cloudflare. All left as committed.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-16T04:54:50.000Z — nightly agent notes

- 2026-12-16 nightly: Method curl 200 on both pages, raid 40/40 and M+ 40/40, era s2 from the bodies, 0 letter changes, snapshots -> 2026-12-16. Icy Veins 403 Cloudflare on all six; Wowhead 202 AWS WAF on all six; Archon 403 Cloudflare (raid and M+). Those stay at the 12-15 local browser read.
- Results: icyveins blocked, method success, wowhead blocked, archon-tiers blocked.

## 2026-12-15T16:14:37.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
icyveins blocked, method success, wowhead blocked, archon-tiers blocked

## 2026-12-15 (~15:45 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon 2 letter changes

- Icy Veins (curl, home connection): six pages HTTP 200, one table each, 27/7/6 per bracket, 80 unique, 80 non-null, Devourer present, titles "(12.1.7)" and Season 2 bodies, `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` 2026-12-15, `published` unchanged.
- Wowhead (Brave, `navigator.brave` object, ordinary loads): one `[tier-list=rows]` block per page, 80 unique, titles Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` 2026-12-15.
- Archon (same Brave, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted): 80/80 letters, 2 changed: raid Fire Mage B → A, M+ Devourer Demon Hunter S → A. Ten snapshots stamped as the checker listed. Churn raid 1, M+ 1, no two-step. Raid pages carry no "Season N" cue; era from the Midnight titles and full Season 2 roster.
- Method was read by the nightly eight hours earlier and was not repeated.

## 2026-12-15T07:59:02.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
icyveins blocked, method success, wowhead blocked, archon-tiers blocked

## 2026-12-14 (local follow-up) — Archon M+ hold cleared after #177

Rechecked the 15:22 UTC Brave capture through archon-capture. All nine page hashes passed and the letter file matched the morning output byte for byte. Replayed only the three Season 2 M+ score lists (27 DPS, 7 healers, 6 tanks, upstream 12-13). The seven changes recorded below now apply. All three snapshots reflect the 12-14 read. No new fetch, metric change or nightly manifest rewrite.

## 2026-12-14 (~15:20 UTC, local scheduled run) — Icy Veins and Wowhead unchanged; Archon raid read, Archon M+ letters held

- Icy Veins (curl, home connection): six pages HTTP 200, 27/7/6 per bracket, 80 rows, 80 non-null, Devourer present, titles "(12.1.7)", `dateModified` 2026-11-30 on all six. 0 letter changes; `snapshot` stamped 2026-12-14, `published` unchanged.
- Wowhead (Brave via Claude in Chrome, ordinary loads): one `[tier-list=rows]` block per page, 80 rows, titles name Midnight Season 2. Page dates 12-02 / 11-03 / 12-02 (raid) and 10-22 / 10-13 / 10-23 (M+), equal to stored. 0 letter changes; `snapshot` stamped 2026-12-14.
- Archon (Brave, nine pages, no challenge): `archon-capture.mjs` exit 0 after one transcription fix (my copy of the Heroic DPS page's survivability line failed its hash; corrected from the read). Raid letters merged: Augmentation Evoker S → A, Blood Death Knight B → A. **M+ letters held**: 7 changes (Guardian A → S; Protection Paladin, Vengeance, Protection Warrior, Brewmaster C → B; Mistweaver and Restoration Druid B → C) put Brewmaster's M+ mean at exactly 57.5, and the build test "a cycle that opens with no evidence of its own forecasts the live consensus" failed (forecast A, consensus B): its half-point guard reads the payload's already-rounded score. A test bug, not a data fault; an unattended run cannot edit the test, so the stored M+ letters and their 12-13 snapshots stand until it is fixed. Numbers, popularity and survivability merged (Mythic asOf 12-14, Heroic and M+ 12-13); no value-move findings.

## 2026-12-13 (~15:15 UTC, local scheduled run) — Icy Veins verified unchanged; browser lane not re-run

- Icy Veins: all six pages HTTP 200 to curl; `dateModified` 2026-11-30 on each, the same as stored `published`. The 05:06Z local run already merged these pages with today's `snapshot`, so nothing was re-merged or restamped. Browser lane (Wowhead, Archon) not re-run: its pages were read and stamped 2026-12-13 by that run ten hours earlier. Archon's ancillary numbers stay at 2026-12-12.

## 2026-12-13 UTC — desktop recovery

All six Icy Veins Season 2 pages loaded locally. Checked the full rosters of 27 DPS, seven healers and six tanks per bracket, including Devourer, and all 80 grades matched. The page dates remain November 30. The nightly manifest retains its original outcome.

In Brave, checked all six Wowhead Season 2 tier tables and all six Archon tables. The visible Archon Mythic throughput and Mythic+ score groups were captured with icon labels and checked with the registered URL and a browser-side checksum for each list using archon-capture. All 160 grades matched. Only primary list verification dates advanced. No Archon numbers or ancillary pages were refreshed.

## 2026-12-13 (UTC, targeted follow-up)

Method's raid and Mythic+ lists still show August 10 and October 14 respectively. Omitting one list at a time would change 10 raid grades and four Mythic+ grades across 12 specs. Left all votes and weights in place and added the comparison to the daily freshness summary.

## 2026-12-12 (desktop follow-up, Mythic comparison and PTR review)

All six Icy Veins pages returned the 12.1.7 Season 2 lists dated November 30. All 80 letters matched. The six Wowhead lists also matched all 80 letters with no publication date changes. In the owner's browser all nine Archon pages had usable data. The 40 Heroic pairs and 40 M+ letters matched the registry. After comparing all roles we restored Mythic throughput for raid letters. Eighteen letters changed (nine DPS, five healers, four tanks), including two two-step moves. Eight live raid grades and six raid forecast tiers moved from the source change. Consensus v7 resets the comparison baseline. See [the paired review](../../../docs/forecast-review-2026-12-12.md#source-decisions).

## 2026-12-12 (interactive audit follow-up, targeted review)

- Rechecked both Method pages. All 80 grades matched, including six S grades for Mythic+ and a B for Vengeance in raid. Replaced stale descriptive claims without changing grades or publication dates. The stored December 12 Mythic metrics cover all 27 DPS. Keep Heroic letters until the separate Mythic throughput capture and registry migration are reviewed.

## 2026-12-12 (local scheduled run, ~17:45 UTC) — IV 80/80, Wowhead 80/80, 0 moves; Archon 80/80, 9 letter moves + numbers

- Icy Veins (curl from home, browser UA + Accept + Accept-Language, HTTP 200 all six; entry counts 64/44/43/64/44/43 before parsing): 27/7/6 raid, 27/7/6 M+, 80 non-null, 80 unique, 0 unmatched, no duplicates, one `<table class="tier-list">` per page, Devourer present; titles "Midnight (12.1.7)" / "Patch 12.1.7 / Midnight", Season 2 bodies; dateModified 2026-11-30 on all six (published unchanged); 0 of 80 letters changed, so no apply; snapshots to 12-12.
- Wowhead (owner's Brave by device id, `navigator.brave` object, ordinary loads, one `[tier-list=rows]` block per page, parsed in-page after unescaping): 27/7/6/27/7/6 = 80, 0 unmatched, no duplicates, all "Midnight Season 2" titles; dateModified unchanged (raid DPS/Tank 12-02, raid Healer 11-03, M+ DPS 10-22, Healer 10-13, Tank 10-23); 0 letters changed; snapshots to 12-12.
- Archon (same Brave, nine pages, no challenge; snippet stored in the site's localStorage and run with eval on each page, removed afterwards; capture read back through a `<pre>` and `get_page_text`; `archon-capture.mjs` exit 0, every hash accepted): letters 80/80, 9 changed — raid Feral Druid B -> C, Guardian Druid A -> B, Vengeance DH B -> C; M+ healer list (this-week cut, lastUpdated 12-12, a Saturday) Restoration Shaman B -> A and Discipline Priest, Holy Priest, Preservation Evoker, Mistweaver Monk, Restoration Druid C -> B. Churn archon:raid 3, archon:mplus 6 (0 two-step). `lastUpdated` 2026-12-11T12:00Z on the Heroic raid pages and M+ DPS/Tank, 2026-12-12T12:00Z on M+ Healer and the three Mythic pages. Numbers: all seven series written (largest moves: Mythic DPS +1.2% Guardian Druid, Mythic HPS -0.3% Discipline Priest, Heroic DPS +0.8% Vengeance DH, Heroic HPS +0.3% Preservation Evoker, M+ score +0.6% Restoration Shaman, popularity 0.2 points). Survivability 4 changed (Assassination B -> A; Survival, Affliction, Windwalker A -> B). No value-move or family-median finding. Ten registry snapshots to 12-12. No seasonVerified changed; freeze-season had nothing to freeze.

## 2026-12-12 (nightly, ~03:45 UTC) — Method 80/80, 0 moves; IV / Wowhead / Archon blocked

- Method (browser-header curl, HTTP 200): raid 40/40 unique (S6 A11 B17 C6), M+ 40/40 unique (S6 A12 B18 C4; 8 dungeon entries rejected by roster match); Devourer in both; bodies rank Midnight Season 2 (meta tags still say TWW S3); self-dated 2026-08-10 / 2026-10-14; 0 moves; snapshots -> 2026-12-12.
- Icy Veins: HTTP 403 Cloudflare (5.5 KB, 0 tier-list-entry). Wowhead: HTTP 202 AWS WAF (2.0 KB, no tier-list block). Archon: HTTP 403 Cloudflare (raid) / human verification (M+, collector). Nothing changed for any of them.

## 2026-12-11 (local scheduled run, ~15:30 UTC) — IV 80/80, Wowhead 80/80, Archon 80/80; 0 letter moves

- Icy Veins (curl from home, browser UA + Accept + Accept-Language, HTTP 200 all six; entry counts 64/44/43/64/44/43 before parsing): 27/7/6 raid, 27/7/6 M+, 80 non-null, 80 unique, 0 unmatched, one `<table class="tier-list">` per page, Devourer present; titles "Midnight (12.1.7)" / "Patch 12.1.7 / Midnight", Season 2 bodies; dateModified 2026-11-30 on all six (published unchanged); 0 of 80 letters changed, so no apply; snapshots to 12-11.
- Wowhead (owner's Brave by device id, `navigator.brave` object, ordinary loads, one `[tier-list=rows]` block per page, parsed in-page after unescaping): 27/7/6/27/7/6 = 80, 0 unmatched, all "Midnight Season 2" titles; dateModified unchanged (raid DPS/Tank 12-02, raid Healer 11-03, M+ DPS 10-22, Healer 10-13, Tank 10-23); 0 letters changed; snapshots to 12-11.
- Archon (same Brave, nine pages, no challenge; snippet stored once in the site's localStorage and run with eval on each page, removed afterwards; capture read back through a `<pre>` and `get_page_text`; `archon-capture.mjs` exit 0, every hash accepted): letters 80/80, 0 changed. `lastUpdated` 2026-12-10T12:00Z on the Heroic raid pages and M+ DPS/Healer, 2026-12-11T12:00Z on M+ Tank and the three Mythic pages. Numbers: all seven series written (largest moves: Mythic DPS -1.5% Fire Mage, Mythic HPS -1.9% Discipline Priest, Heroic DPS +0.9% Feral Druid, M+ score +0.5% Frost DK, popularity 0.2 points). Survivability 3 changed (Elemental Shaman A -> S, Fire Mage S -> A, Vengeance Demon Hunter B -> A). No value-move or family-median finding; churn "no letter changed". Ten registry snapshots to 12-11. No seasonVerified changed; freeze-season had nothing to freeze.

## 2026-12-11 (nightly, ~04:00 UTC) — Method 80/80, 0 moves; IV / Wowhead / Archon blocked

- Method (browser-header curl, HTTP 200 both): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4; 8 dungeon entries rejected by roster match); Devourer in both; bodies rank Midnight Season 2 (the "Season 3" strings are the known stale TWW meta description). 0 letter moves. Self-dates unchanged (raid "Last Updated 10th August 2026", M+ 14th October 2026); snapshot -> 2026-12-11.
- Icy Veins raid DPS: HTTP 403 (5.5 KB Cloudflare, 0 tier-list-entry). Wowhead raid DPS: HTTP 202 (2.0 KB WAF challenge). Archon heroic raid DPS: HTTP 403 (5.6 KB); source-health saw the M+ human-verification page. All three left exactly as the 12-10 local run stored them.

## 2026-12-10 (local scheduled run, ~15:30 UTC) — IV 80/80, Wowhead 80/80, Archon 80/80; 3 Archon letter moves

- Icy Veins (curl from home, browser UA + Accept + Accept-Language, HTTP 200 all six): 27/7/6 raid, 27/7/6 M+, 80 non-null, 80 unique, 0 unmatched, one `<table class="tier-list">` per page, Devourer present; titles "Midnight (12.1.7)" / "Patch 12.1.7 / Midnight", Season 2 bodies; dateModified 2026-11-30 on all six (published unchanged); 0 of 80 letters changed, so no apply; snapshots to 12-10.
- Wowhead (owner's Brave by device id, `navigator.brave` object, ordinary loads, one `[tier-list=rows]` block per page, parsed in-page after unescaping; the parser was kept in `sessionStorage` and reproduced the first page exactly): 27/7/6/27/7/6 = 80, 0 unmatched, all "Midnight Season 2" titles; dateModified unchanged (raid DPS/Tank 12-02, raid Healer 11-03, M+ DPS 10-22, Healer 10-13, Tank 10-23); 0 letters changed; snapshots to 12-10.
- Archon (same Brave, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted; capture read back through a `<pre>` written into the run's own tab and `get_page_text`): letters 80/80, 3 changed (raid DPS Assassination Rogue A -> B; raid Tank Guardian Druid B -> A, Vengeance Demon Hunter C -> B); churn archon:raid 3 (0 two-step). `lastUpdated` 2026-12-09T12:00Z on the Heroic raid DPS page, 2026-12-10T12:00Z on the other eight. Numbers: all seven series written, largest move +1.8% (Survival Hunter Mythic DPS); survivability 1 changed (Vengeance Demon Hunter A -> B). No value-move or family-median finding. Ten registry snapshots to 12-10. No seasonVerified changed; freeze-season had nothing to freeze.

## 2026-12-10 (nightly, ~01:10 UTC) — Method 80/80, 0 moves; IV / Wowhead / Archon blocked

- Method (browser-header curl, HTTP 200 both): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4; 8 dungeon entries rejected by roster match); Devourer in both; bodies rank Midnight Season 2. 0 letter moves. Self-dates unchanged (raid "Last Updated 10th August 2026", M+ 14th October 2026); snapshot -> 2026-12-10.
- Icy Veins raid DPS: HTTP 403 (5.6 KB Cloudflare). Wowhead raid DPS: HTTP 202 (2.0 KB WAF challenge). Archon heroic raid DPS: HTTP 403 (5.6 KB); source-health also saw the M+ human-verification page. All three left exactly as the 12-09 local run stored them.

## 2026-12-09 (local scheduled run, ~16:00 UTC) — IV 80/80, Wowhead 80/80, Archon 80/80; 3 Archon letter moves

- Icy Veins (curl from home, browser UA + Accept + Accept-Language, HTTP 200 all six): 27/7/6 raid, 27/7/6 M+, 80 non-null, 0 unmatched, one `<table class="tier-list">` per page, Devourer present; titles "Midnight (12.1.7)" / "Patch 12.1.7 / Midnight", Season 2 bodies; dateModified 2026-11-30 on all six (published unchanged); 0 of 80 letters changed; snapshots to 12-09.
- Archon (owner's Brave by device id, `navigator.brave` object, ordinary loads, nine pages, no challenge; `archon-capture.mjs` exit 0, every hash accepted): letters 80/80, 3 changed, all M+ healer (Restoration Shaman A -> B, Discipline Priest B -> C, Holy Priest B -> C); churn archon:mplus 3 (0 two-step). `lastUpdated` 2026-12-08T12:00Z on the three Heroic raid pages, 2026-12-09T12:00Z on the M+ and Mythic pages. Raid pages name "12.1.5" in their body (the partition), M+ pages "Season 2". Six letter snapshots to 12-09.
- Wowhead (same Brave, ordinary loads, one `[tier-list=rows]` block per page, parsed in-page after unescaping): 27/7/6/27/7/6 = 80, all "Midnight Season 2" titles; dateModified unchanged (raid DPS/Tank 12-02, raid Healer 11-03, M+ DPS 10-22, Healer 10-13, Tank 10-23); 0 letters changed; snapshots to 12-09.
- Method not re-read (the nightly's lane). Transport note: the JS tool truncates near 1,000 characters, so each capture was stored on `window` and read in 900-character slices; the capture expression was kept in `sessionStorage` and run with `eval` on each page of the same origin, which reproduced the first page's output exactly.

## 2026-12-08 (nightly re-run, ~22:10 UTC) — Method 80/80, 0 moves; IV / Wowhead / Archon blocked

- Method (curl, browser headers): raid 40/40 (S6 A11 B17 C6, Last Updated 10 Aug 2026), M+ 40/40 (S6 A12 B18 C4, 8 dungeon entries rejected by roster match, Last Updated 14 Oct 2026); Devourer present; bodies rank Midnight Season 2; 0 letter moves, nothing applied, snapshot already 2026-12-08.
- Icy Veins raid DPS 403 (2.9 KB, 0 tier-list-entry), Wowhead raid DPS 403 (919 bytes), Archon heroic raid DPS 403 (no __NEXT_DATA__); collectors agree. Letters and dates unchanged.

## 2026-12-08 (nightly re-run, ~21:55 UTC) — Method 80/80, 0 moves; IV / Wowhead / Archon blocked

- Method (curl, browser headers, HTTP 200): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4; 8 dungeon-block entries rejected by roster match), `div.tier__tier` + `data-original-title` looked up whole; body ranks "Midnight Season 2", Devourer present; page self-dates unchanged (raid Last Updated 10 Aug 2026, M+ 14 Oct 2026). 0 letter moves; snapshot already 2026-12-08.
- Icy Veins raid DPS: HTTP 403 Cloudflare (5.5 KB, 0 tier-list-entry); published-evidence collector 403 on all six. Wowhead raid DPS: HTTP 202 AWS WAF (2,020 bytes). Archon heroic raid DPS: HTTP 403 Cloudflare; source-health collector also 403 raid / human-verification M+. All three keep the letters and dates the earlier local browser run stored; nothing written.

## 2026-12-08 (local scheduled run, ~15:10 UTC) — IV 80/80, Wowhead 80/80, Archon 80/80; 4 Archon letter moves

- Icy Veins (curl from home, browser UA + Accept + Accept-Language, HTTP 200 all six): 27/7/6 raid, 27/7/6 M+, 80 non-null, 0 unmatched, one `<table class="tier-list">` per page, Devourer present; titles "Midnight (12.1.7)" / "Patch 12.1.7 / Midnight", Season 2 bodies; dateModified 2026-11-30 on all six (published unchanged); 0 of 80 letters changed; snapshots to 12-08.
- Wowhead (owner's Brave via Claude in Chrome, ordinary loads, one [tier-list=rows] block per page): 27/7/6/27/7/6 = 80, all "Midnight Season 2" titles; dateModified unchanged (raid DPS/Tank 12-02, raid Healer 11-03, M+ DPS 10-22, Healer 10-13, Tank 10-23); 0 letters changed; snapshots to 12-08.
- Archon (same browser, archon-capture.mjs, all nine hashes verified, no challenge): raid DPS 1 changed (Feral Druid C -> B), raid Tank 2 (Guardian Druid A -> B, Vengeance Demon Hunter B -> C, both back to their 12-06 letters), M+ DPS 1 (Devourer Demon Hunter A -> S, likewise back); churn archon:raid 3, archon:mplus 1 (0 two-step); lastUpdated 2026-12-07 (Heroic raid, M+ Healer, Mythic Healer) and 2026-12-08 (M+ DPS/Tank, Mythic DPS/Tank). Raid pages carry no "Season N" cue in the body text (title "Midnight", Ula'tek named); M+ pages read "Season 2". No seasonVerified changed; freeze-season had nothing to freeze.

## 2026-12-08 (nightly, ~03:00 UTC) — Method 0 moves; IV/Wowhead/Archon blocked

- Method (browser-header curl, HTTP 200): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4), Devourer A in both, 0 moves; page dates unchanged (raid 2026-08-10, M+ 2026-10-14); snapshot -> 2026-12-08. Icy Veins 403 Cloudflare (5.6 KB), Wowhead 202 AWS WAF (2,020 B), Archon 403 Cloudflare: all left as the 2026-12-07 local run stored them.

## 2026-12-07 (local scheduled run, ~15:15 UTC) — IV 80/80, Wowhead 80/80, Archon 80/80; 3 Archon letter moves

- Icy Veins (curl, browser headers, all six 200): 80/80 rows, 80 non-null, Devourer present, titles "Midnight (12.1.7)" / "Patch 12.1.7", Season 2 body; dateModified 2026-11-30 on all six (unchanged); 0 of 80 letters changed; snapshots to 12-07, published unchanged.
- Wowhead (Brave via Claude in Chrome, WH.markup [tier-list=rows], one block per page): 27/7/6/27/7/6 = 80, all "Midnight Season 2" titles; dateModified unchanged (raid DPS/Tank 12-02, raid Healer 11-03, M+ DPS 10-22, Healer 10-13, Tank 10-23); 0 letters changed; snapshots to 12-07.
- Archon (same browser, archon-capture.mjs, all nine hashes verified, no challenge): raid Tank 2 changed (Guardian Druid B -> A, Vengeance Demon Hunter C -> B), M+ DPS 1 (Devourer Demon Hunter S -> A); churn archon:raid 2, archon:mplus 1 (0 two-step); lastUpdated 2026-12-06 (Heroic raid) and 2026-12-07 (M+ and Mythic pages). Transport note: the javascript tool truncates output near 1,000 characters, so each capture was read as window.__s slices of 950.

## 2026-12-06 (nightly, ~18:58 UTC) — Method 0 moves; Icy Veins / Wowhead / Archon blocked

- Method (curl, browser headers): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4), Devourer present, Midnight Season 2 body; 0 of 80 letters changed; snapshots to 12-06, published unchanged (M+ 2026-10-14, raid 2026-08-10).
- Icy Veins 403 on all six (collector and my curl). Wowhead 202 AWS WAF on all six. Archon Cloudflare 403 / human verification. Nothing parsed; stored letters and dates from the 12-06 local run held.

## 2026-12-06 (local scheduled run, ~15:10 UTC) — IV 80/80, Wowhead 80/80, Archon 80/80; 3 Archon M+ letter moves

- Icy Veins (curl from home, browser UA + Accept + Accept-Language, HTTP 200 all six): 27/7/6 raid, 27/7/6 M+, all non-null, 0 unmatched, Devourer present; titles "Midnight (12.1.7)" / "Patch 12.1.7 / Midnight", s2; dateModified 2026-11-30 on all six (published unchanged); 0 letter moves; snapshot 2026-12-06.
- Wowhead (owner's Brave via Claude in Chrome, ordinary loads, one [tier-list=rows] block per page): 80/80, 0 moves; titles "Midnight Season 2"; dateModified 2026-12-02 / 11-03 / 12-02 / 10-22 / 10-13 / 10-23 local dates, equal to stored published; snapshot 2026-12-06.
- Archon (same browser, archon-capture.mjs, all nine hashes verified): letters raid 0 changed; M+ DPS 3 changed (Survival Hunter, Demonology Warlock, Augmentation Evoker A -> B), churn archon:mplus 3 (0 two-step); lastUpdated 2026-12-05 (Heroic raid, M+ DPS/Tank) and 2026-12-06 (M+ Healer, Mythic pages). No challenge on any page.

## 2026-12-05 (nightly re-run, ~20:35 UTC) — Method 0 moves; Icy Veins / Wowhead / Archon blocked

- Method (browser-header curl, HTTP 200 both): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4), Devourer A/A, bodies Midnight Season 2; 0 moves; Last Updated 10 Aug / 14 Oct 2026 as stored. Icy Veins 403 Cloudflare, Wowhead 202 AWS WAF, Archon 403 Cloudflare (collector also blocked): nothing parsed, letters and dates unchanged.

## 2026-12-05 (nightly, ~19:00 UTC) — Method 0 moves; Icy Veins / Wowhead / Archon blocked

- Method (browser-header curl, HTTP 200): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4, 8 dungeon names rejected by roster match), Devourer A/A, bodies rank Season 2; 0 moves; Last Updated raid 10 Aug, M+ 14 Oct (unchanged). Icy Veins 403 "Just a moment...", Wowhead 202 WAF, Archon 403 Cloudflare: nothing parsed, letters and dates unchanged.

## 2026-12-05 (nightly, ~18:00 UTC) — Method 0 moves; Icy Veins, Wowhead, Archon blocked

- Method (browser-header curl, HTTP 200): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4); bodies Midnight Season 2, Devourer present; 0 letter changes; page dates raid 2026-08-10, M+ 2026-10-14. Not re-applied (no change; snapshot already 12-05).
- Icy Veins raid DPS: HTTP 403 "Just a moment..." (5,552 bytes). Wowhead raid DPS: HTTP 202 WAF (2,020 bytes). Archon heroic healer raid: HTTP 403 Cloudflare (5,655 bytes). Nothing parsed; letters and dates unchanged.

## 2026-12-05 (nightly, ~16:50 UTC) — Method 80/80, 0 moves; IV/Wowhead/Archon blocked

- Method (curl, browser UA): raid 40/40 S6 A11 B17 C6, M+ 40/40 S6 A12 B18 C4 (8 dungeon names rejected by roster match); bodies Midnight Season 2, Devourer present; 0 changes; snapshot 12-05; published unchanged (10-14 / 08-10).
- Icy Veins 403 Cloudflare, Wowhead 202 AWS WAF, Archon 403 Cloudflare (+ human verification per source-health). Nothing parsed; letters and the 12-05 local-run dates unchanged.

## 2026-12-05 (local scheduled run, ~15:10 UTC) — IV 80/80, Wowhead 80/80, Archon 80/80; 0 letter moves

- Icy Veins (home curl, browser headers): 6 pages 200, one tier-list table each (27/7/6 per bracket), 80 non-null, 0 unmatched, Devourer present, Season 2 cue; titles still "Midnight (12.1.7)" / "Patch 12.1.7"; dateModified 2026-11-30 on all six = stored published; 0 letter moves; snapshot -> 12-05.
- Wowhead (Brave, navigator.brave object; `[tier-list=rows]` from the page HTML after unescaping `\/`, block end found at the next `[/tier-list`): 6 pages, one block each, 80/80, titles Midnight Season 2; dateModified raid 12-02/11-03/12-02, M+ 10-22/10-13/10-23 = stored published; 0 letter moves; snapshot -> 12-05.
- Archon (Brave, `src/archon-capture.mjs` snippet, no challenge, output written to a `<pre>` and read with get_page_text): 9 pages; lastUpdated 12-04 except M+ DPS and Mythic raid healer 12-05; checker exit 0, all nine hashes verified. 0 letter changes in both brackets (the Feral/Guardian/Vengeance raid letters held at the 12-04 values). 10 snapshot stamps -> 12-05 as the checker listed.
- check-refresh --manifest after each site: source churn vs HEAD "no letter changed"; only the expected stale-startedAt failure. 0 seasonVerified changes; freeze-season: nothing to freeze. Method not re-read (the nightly reads it).

## 2026-12-04 (nightly, ~19:30 UTC) — Method 80/80, 0 moves; IV/Wowhead/Archon blocked

- Method (browser-header curl, HTTP 200): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4); bodies rank Midnight Season 2 (meta tags still say TWW Season 3, body wins), Devourer present; 0 letter changes; snapshot 12-04; page dates M+ 2026-10-14, raid 2026-08-10.
- Icy Veins 403 Cloudflare, Wowhead 202 AWS WAF, Archon 403 Cloudflare / human verification: nothing parsed, letters and dates from the 12-04 local run unchanged.

## 2026-12-04 (local scheduled run, ~15:10 UTC) — IV 80/80, Wowhead 80/80 (0 moves each); Archon 80/80, 3 raid letter moves

- Icy Veins (home curl, browser headers): 6 pages 200, one tier-list table each, 80 non-null, Devourer present, Season 2 cue; titles still "Midnight (12.1.7)" / "Patch 12.1.7"; dateModified 2026-11-30 on all six = stored published; 0 letter moves; snapshot -> 12-04.
- Wowhead (Brave, navigator.brave object; `[tier-list=rows]` from the page HTML after unescaping `\/`): 6 pages, one block each, 80/80, titles Midnight Season 2; dateModified raid 12-02/11-03/12-02, M+ 10-22/10-13/10-23 = stored published; 0 letter moves; snapshot -> 12-04.
- Archon (Brave, `src/archon-capture.mjs` snippet, no challenge): 9 pages; lastUpdated 12-03 except M+ healer and Mythic raid healer 12-04; checker exit 0, all nine hashes verified. Raid letters: Feral Druid B -> C, Guardian Druid A -> B, Vengeance Demon Hunter B -> C (exactly reverses the 12-03 local run's three moves); M+ 0 changes. 10 snapshot stamps -> 12-04 as the checker listed. Raid pages carry no "Season N" cue (M+ pages read "Season 2"); era from the Midnight titles and the full S2 roster.
- Transport note: instead of 900-character javascript_tool slices, each page's snippet result was written into the tab's body as a `<pre>` and read whole with get_page_text (one call per page; the tab was this run's own and was closed after).
- check-refresh --manifest after each site: source churn vs HEAD archon:raid 3 (0 two-step); only the expected stale-startedAt failure. 0 seasonVerified changes; freeze-season: nothing to freeze. Method not re-read (the nightly reads it).

## 2026-12-03 (local scheduled run, ~16:00 UTC) — IV 80/80, Wowhead 80/80 (0 moves each); Archon 80/80, 3 raid letter moves

- Icy Veins (home curl, browser headers): 6 pages 200, one tier-list table each, 80 non-null, Devourer present, Season 2 cue; titles still "Midnight (12.1.7)" / "Patch 12.1.7"; dateModified 2026-11-30 on all six = stored published; 0 letter moves; snapshot -> 12-03.
- Archon (Brave, navigator.brave object; `src/archon-capture.mjs` snippet, no challenge): 9 pages, Heroic raid lastUpdated 12-02, Mythic raid and M+ 12-03; checker exit 0. Raid letters: Feral Druid C -> B, Guardian Druid B -> A, Vengeance Demon Hunter C -> B; M+ 0 changes. 10 snapshot stamps -> 12-03 as the checker listed. Raid pages carry no "Season N" text cue (M+ pages read "Season 2"); era from the Midnight titles and the full S2 roster, as on 12-01/02.
- The javascript_tool cuts its output at about 1,000 characters, so each page's snippet result was stored on `window` as a JSON string and read back in 900-character slices; all nine hashes verified in the checker.
- Wowhead (Brave, `[tier-list=rows]` from the page HTML after unescaping `\/`): 6 pages, one block each, 80/80, titles Midnight Season 2. **Raid DPS and raid Tank now self-date 2026-12-02** (dateModified 12-02T19:15 and 20:57 -06:00; stored published was 10-12 on both) with 0 letter changes on either; `published` -> 12-02 on those two. Raid healer 11-03, M+ 10-22/10-13/10-23 = stored. snapshot -> 12-03.
- check-refresh --manifest passed after each site: source churn vs HEAD archon:raid 3 (0 two-step); 0 consensus tier moves. 0 seasonVerified changes; freeze-season: nothing to freeze. Method not re-read (nightly 13:00 read it, 0 moves).

- 2026-12-03 (nightly, ~13:00 UTC) · Method both pages HTTP 200 (browser-header curl): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4; 8 dungeon names rejected by roster match); Devourer present; bodies Midnight Season 2; 0 letter changes; snapshot -> 12-03; page dates M+ 2026-10-14, raid 2026-08-10. Icy Veins raid DPS 403 Cloudflare (5,859 B), Wowhead raid DPS 202 AWS WAF (2,020 B), Archon heroic healer raid 403 Cloudflare (5,954 B; source-health also blocked) -> blocked, unchanged (last read by the 12-02 local run). Churn gate: no letter changed.

## 2026-12-02 (local scheduled run, ~15:30 UTC) — IV 80/80, Wowhead 80/80 (0 moves each); Archon 80/80, 4 raid letter moves

- Icy Veins (home curl, browser headers): 6 pages 200, one tier-list table each, 80 non-null, Devourer present, Season 2 cue; titles still "Midnight (12.1.7)" / "Patch 12.1.7"; dateModified 2026-11-30 on all six = stored published; 0 letter moves; snapshot -> 12-02.
- Archon (Brave, navigator.brave object; `src/archon-capture.mjs` snippet, no challenge): 9 pages, Heroic raid lastUpdated 12-01, Mythic raid and M+ 12-02; checker exit 0. Raid letters: Augmentation Evoker A -> B, Protection Paladin A -> S, Blood Death Knight B -> A, Brewmaster Monk C -> B; M+ 0 changes. 10 snapshot stamps -> 12-02 as the checker listed. Raid pages carry no "Season N" text cue (M+ pages read "Season 2"); era taken from the Midnight titles and the full S2 roster, as on 12-01.
- Wowhead (Brave, `[tier-list=rows]` from the page scripts): 6 pages, one block each, 80/80, titles Midnight Season 2; dateModified raid 10-12/11-03/10-12, M+ 10-22/10-13/10-23 = stored published; 0 letter moves; snapshot -> 12-02.
- check-refresh --manifest passed: source churn vs HEAD archon:raid 4 (0 two-step); movement 3 consensus tier moves (0 of two bands). 0 seasonVerified changes; freeze-season: nothing to freeze. Method not re-read (nightly 08:20 read it, 0 moves).

- 2026-12-02 (nightly re-run, ~08:20 UTC) · Method (curl, HTTP 200): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4), body s2 (meta tags still TWW S3), Devourer present, 0 letter changes; page dates M+ 10-14, raid 08-10; snapshot already 12-02. Icy Veins Cloudflare 403, Wowhead AWS WAF 202, Archon Cloudflare 403 (+ human verification per source-health): nothing parsed, letters and dates kept. 0 seasonVerified changes.

- 2026-12-02 (nightly, ~03:20 UTC) · Method (curl, HTTP 200): raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4), s2, Devourer present, 0 letter changes; page dates M+ 10-14, raid 08-10; snapshot -> 12-02. Icy Veins 6/6 Cloudflare 403, Wowhead 6/6 AWS WAF 202, Archon Cloudflare 403 / human verification: nothing parsed, letters and dates kept. 0 seasonVerified changes (freeze-season not needed).

## 2026-12-02 (nightly re-run, ~04:30 UTC) — Method 80/80 (0 moves); IV, Wowhead, Archon blocked

- Method curl 200: raid 40/40 (S6 A11 B17 C6), M+ 40/40 (S6 A12 B18 C4), Season 2, Devourer present, 0 changes; page dates 08-10 / 10-14 unchanged. Icy Veins 403 Cloudflare, Wowhead 202 AWS WAF, Archon 403 Cloudflare: not solved, nothing changed.

## Pruned 2026-12-09 (interactive session)

Entries dated before 2026-12-02 were removed here, per this file's own "keep the newest ~20"
rule: the file had reached **194,540 bytes** in a Windows checkout, within 6 KB of the
200,000-byte warning line in `src/check-skill-logs.mjs`. 154 entries -> 21. The pruned range
(the 2026-09-18 nightly to the 2026-12-01 local run) was read for durable lessons first, and
the ones that lived nowhere else moved into SKILL.md in the same commit, under "Lessons
promoted from `log.md` (2026-12-09 prune)": Wowhead's PTR switcher and other site furniture, a
spec listed twice on one page, Wowhead's WAF answering 202, an in-season patch's release date,
Archon's `this-week` M+ cut, and a page with several Wowhead blocks. The browser lane's
read-back trap (a `javascript_tool` call running on the page before, and the tool's ~1,000
character output limit) went into the local-run skill's browser lane. The 2026-10-06 prune
before this one moved its own lessons under "Lessons promoted from `log.md` (2026-10-06
prune)". The rest was run narrative.
