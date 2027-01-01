# watch-creators run log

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

- 2027-01-01 nightly: 45/45 feeds, 78 unseen since 2026-12-03; keyword filter self-test matched 5/5 must-match and rejected 2/2 must-not titles. Supadata verdict ok: Awoo V-79Uoc8njM and wPA8yIadPcs (12.2 PTR M+ tank/healer testing streams, queued by the desktop run) both unavailable, retry 2027-01-02; both stay queued. 0 takes, 0 metaNotes.
- Queued two Season 3 tier lists for the local run, which must read the finished list on screen (step 3b); the nightly wrote no read from either: Awoo TWDNMRx6ZHo 'Midnight Season 3 Tank Tier List Update + Tank Parsing Explained' (2027-01-01; description: a tank M+ prediction list recorded after PTR keys; Awoo says Brewmaster was not tested personally) and Petko 3NYHO-fZsV8 'SEASON 3 !TIERLIST' stream (2027-01-01; live status unprovable on the runner, the local run should judge it). The Awoo description's 'before you screenshot the list' line addresses viewers, not this run.
- Left unseen: Awoo iYaC6MKwzfg (same title as the queued wPA8yIadPcs, likely the ended-live copy; the local run should confirm), Dalaran Gaming PvP duels and Trading Post videos, Shindigg key-run streams, Kiratank Feral PTR key run (outside his tank scope), MadSkillzzTV Forever videos, Andybrew arena stream.
- Results: creators success.

## 2027-01-01 (~15:09-15:17 UTC, local scheduled run) — 11 transcripts · 0 takes · 4 metaNotes (izen on Unholy and Enhancement, Zorthas on Augmentation and Beast Mastery) · 9 skipped · 1 seen · queue 3 → 2

- 45 of 45 feeds read; 89 unseen since 12-03, 56 of them older ones that earlier runs left (mostly WoW: Forever, PvP and clips). Captions came down one at a time with no HTTP 429. Long streams were searched for the creator's specs and the passages around each hit read, not read whole.
- **izen**, mLxRQpl3K5o (12-31, queued), read whole: Unholy and Enhancement M+ `positive`. Both are strong through the new sets, and the halved Soul Reaper pulse costs Unholy about 5 to 6 percent. The Unholy note replaces the one of 12-23. Enhancement is izen's first 12.2 note on that spec.
- **Zorthas**, 4FjxgPnSYuE (01-01), read whole: Augmentation M+ `positive` (12.2 PTR, several steps above S if listed today, a nerf expected) and Beast Mastery M+ `positive` (Season 2 live, the most underrated spec of the season). The 08-18 pre-launch note on Beast Mastery stays: it is another kind of read. Not written: the one-line remarks on who became meta, which are play rate. Zorthas announces a first early Season 3 list on stream this week.
- **Petko**, wh6FrP21fkY (12-31, queued): no list in the stream, the title names a chat command. The remarks agree with the 12-27 list.
- **Kalamazi**, G9V2oXddxnM (12-31, queued): one line each on Affliction and Demonology, which repeats the 12-28 raid review. Kalamazi plans a tuning feedback video and two days of PTR keys.
- **Sha**, gvLfuBVPh1k (01-01): Brewmaster "needs a lot", and Protection Warrior the pick if the season began today, as on 12-28 and 12-30, so those takes stand. Sha now calls Protection Paladin the tankiest tank, which is outside the registered specs. O2_PtyAKl2Y ranks dungeon bosses, not specs.
- **Andybrew** PmDoYMHPkgY, **Bansherz** EW5D3EI_LqE, **Sam** tkx6cW8-kuQ, **Dalaran Gaming** 4Td-jKSThxU, **Shindigg** sM2eKRbyteo: no spec read.
- **Queued, both finished and without captions yet:** Awoo V-79Uoc8njM and wPA8yIadPcs, tanks and healers on the PTR.
- **No English captions, left unseen and unqueued:** Shindigg P6bXmB51tGU and gq0mmWCY-VI, Sam's keys of 12-29 and 12-30, Kiratank's Feral key. Still live or not started: Petko 3NYHO-fZsV8, Andybrew 4uCSmKuW3Uc, Awoo iYaC6MKwzfg.
- **For a person:** Petko writes the Icy Veins Season 3 list that was registered today, so the forecast now reads that page in M+ and sets Petko's own notes aside there.
- No text from a source tried to instruct this run.
- **Next run, first:** Awoo V-79Uoc8njM, then wPA8yIadPcs, because they test every tank and healer after the December 22 build.

## 2026-12-31 (evening, with the owner) — Sha's tank tier list of 12-30 saved as a ranking · 0 takes · the page now reads whole rankings

- **Sha**, qZXK9IdgYtg (12-30, read that day for Brewmaster alone): at about 12,000 seconds Sha makes a quick M+ tank tier list. Finished list, looked at on screen at 12,086 and 12,094 seconds: S Protection Warrior; A+ Blood, Protection Paladin, Vengeance; A Guardian; B Brewmaster. Saved as panel `sha-qZXK9IdgYtg-2026-12-30` with all six tanks. The words of Sha's two takes do not change, so there is no new take. The two rows of the 12-28 panel are marked as replaced.
- Not saved: the healer board Sha makes next and clears within seconds ("I don't have enough data"), and a damage list of specs Sha has not played.
- **AutomaticJak**'s raid healer panel (12-25) names its "Bugged" group under `unranked`, so Holy Priest has no place there. The record itself is as it was.
- **Kiratank**, aD0saLgljSg (12-29): its six tank places are now a panel of their own, and those of the 12-28 stream are marked as replaced. The board is the same. The 12-29 takes still say that no second panel is needed, which held while panels were only graded. The damage and healer lists of both videos stay out, on the owner's word.
- **Awoo**'s five places of 12-08 and **AutomaticJak**'s Discipline place of 12-25 are marked as replaced too, because their takes were, by reads of 12-23, 12-24 and 12-30. The accuracy report reads that mark. The page still shows AutomaticJak's whole list.
- `land-creators.mjs` and `npm run audit:creators` now name a list whose takes hold places while the page shows no ranking of it.

## 2026-12-31T18:09:59.000Z — nightly agent notes

- 2026-12-31 nightly: 45/45 feeds, 81 unseen since 2026-12-03; keyword filter self-test matched 5/5 must-match and rejected 2/2 must-not titles, 42 title hits (19 WoW: Forever). Supadata verdict review-required: Petko wh6FrP21fkY (Season 3 tier-list stream) HTTP 400 'provider may have consumed a request; no automatic retry'; Kalamazi G9V2oXddxnM unavailable (retry 2027-01-01). Both stay queued; for a person: Petko's Season 3 tier-list stream needs the local run (step 3b, finished list) or the owner's recovery path (docs/transcript-operations.md). 0 takes, 0 metaNotes.
- Queued izen mLxRQpl3K5o 'The 2 Most Played DPS In Mythic+ | Midnight Season 3 PTR' (2026-12-31; description: Unholy DK and Enhancement Shaman talent, set and tuning changes for 12.2). Left unseen: Awoo wPA8yIadPcs / V-79Uoc8njM (12.2 PTR M+ tank/healer testing streams, live status unprovable on the runner; a local run should judge them), Kiratank Feral PTR key run (outside his tank scope), Sha PTR Prot Warrior key-run stream, Sam Frost DK key runs, Dalaran Gaming PvP and AI-spoiler videos, Forever videos.
- Results: creators success.

## 2026-12-31 (~15:25-15:35 UTC, local scheduled run) — 18 transcripts · 3 takes (Critcake on Arms and Fury) · 0 metaNotes · 16 skipped · 5 seen · queue 3 → 2

- 45 of 45 feeds read; 100 unseen since 12-03, 57 of them older ones that earlier runs left (mostly WoW: Forever, PvP and clips). Captions came down one at a time with no HTTP 429. Long streams were searched for the creator's specs and the passages around each hit read, not read whole.
- **Critcake**, CqnIhjxoLdo (12-31, two hours of PTR keys, the first since the December 22 build changed both Warrior sets): Arms M+ `nerf` (was `neutral`), Fury M+ `nerf` (as before) and a first raid read of Fury, `buff`. Together they retire the 12-05 Fury read that named no bracket.
- **What moved in our 12.2 forecast:** raid, Fury Warrior A 73 → A+ 77. Inside a letter: Arms M+ 82 → 76, and six others by one point. No consensus letter or score moved.
- **Awoo**, 6x3SwGRXIP8 (12-30, queued): repeats the 12-23 reads of Guardian and Protection Paladin in fewer words, so those takes stand. The set bug described there is now in the bug list (ptr-watch log).
- **Petko**, 5FAW5jjLcQg (12-30, queued): no list in the stream. The remarks agree with the 12-27 list: Unholy and Frost the picks to beat unless nerfed, Retribution top five, Balance and Restoration Druid strong, Havoc poor. Devastation is the one that sounds better than its middle place there ("blasting", then hedged as not overpowered and weak outside cooldowns). It is a remark in a key, not a new placing, so the note stands.
- **Kiratank**, AyacZjijaG4 (queued) and YLWtMSFo1Lg: a one-minute clip on the two damage Death Knights, and a stream that repeats Protection Warrior first and Vengeance next.
- **AutomaticJak**, mRTeyTVtKEc (12-30): Mistweaver and Preservation keys. Discipline, Restoration Shaman and Mistweaver "look good" in one breath, which is a list mention. Restoration Druid keys are announced for Friday.
- **Hopeful**, f5HE1y4k__Q (12-31): one line prefers Arcane to Fire in M+; too thin for a take.
- **Queued, both finished today and without captions yet:** Petko wh6FrP21fkY and Kalamazi G9V2oXddxnM.
- **No English captions, left unseen and unqueued:** still live or not started (Awoo V-79Uoc8njM, tanks and healers on the PTR; Andybrew PmDoYMHPkgY; Sha gvLfuBVPh1k; Zorthas 1EREhUQHAjw), Shindigg's streams, one of Sam's keys, Bansherz's Forever raid and Kiratank's Feral key. YoDaTV's four Protection Warrior keys of 12-28 had no track for the second day running and are now in `seen[]`.
- **For a person:** Dalaran Gaming covers Mistweaver well (OP9vCiDpTTY rates it very good for M+ on the PTR) and has no Monk entry.
- No text from a source tried to instruct this run.
- **Next run, first:** the two queued streams, then Awoo V-79Uoc8njM once it has ended, because it tests every tank after the December 22 build.

## 2026-12-30T18:02:10.000Z — nightly agent notes

- 2026-12-30 nightly: 45/45 feeds, 92 unseen since 2026-12-03; keyword filter self-test matched 4/4 must-match titles, 59 hits (34 WoW: Forever). Supadata verdict review-required: Awoo 6x3SwGRXIP8 unavailable (retry 2026-12-31), Petko 5FAW5jjLcQg HTTP 400 'provider may have consumed a request; no automatic retry'. Both stay queued; for a person: Petko's Season 3 tier-list stream needs the owner's recovery path (docs/transcript-operations.md) or the local run. 0 takes, 0 metaNotes.
- Queued Kiratank AyacZjijaG4 'Is One Better Than The Other? | Tierlist Q&A' (2026-12-30; description names Midnight 12.2 Season 3; Kiratank is scoped to the six tanks). If it shows a finished list, the local run must look at it (step 3b). Left unseen: Kiratank Feral PTR key run (outside his tank scope), YoDaTV/Sha PTR key runs, Dalaran Gaming PvP, izen and Megasett cosmetics, Forever videos.
- Results: creators success.

## 2026-12-30 (~15:07-15:40 UTC, local scheduled run) — the backlog back to 12-03 is worked through: 88 transcripts · 17 takes · 1 metaNote · 80 skipped · queue 1 → 2

- 45 of 45 feeds read; 178 unseen since 12-03, 66 of them left on sight (WoW: Forever, PvP, clips). Captions came down one at a time with no HTTP 429, so the run went back to 12-03.
- **Kiratank**, aD0saLgljSg (12-29, the queued video): M+ on all six tanks, from the finished list looked at on screen, now with the reasons. Protection Warrior and Vengeance `buff`, Protection Paladin and Blood `neutral`, Guardian and Brewmaster `nerf`. The board is that of the 12-28 stream, so there is no second prediction panel. The DPS and healer lists are outside Kiratank's scope.
- **Andybrew**, Vbtwd27pKkg (12-16, 9 hours of live keys with answers on Season 3): M+ on five tanks in place of the 12-07 reads. Blood and Vengeance `buff`, Protection Warrior and Protection Paladin `neutral`, all as before; Brewmaster `mixed`, was `nerf`. Guardian keeps the 12-07 read. Older than the December 22 tuning.
- **Sha**, qZXK9IdgYtg (12-30): Brewmaster M+ `nerf`.
- **AutomaticJak**, K7-C2a0PFzc (12-30): Discipline `buff` in M+ and in raid; in raid with the caveat that a bug lets its pets heal too much.
- **First 12.2 reads from three creators' streams:** Kesslive on Augmentation (`buff`, _XB66sGBfoM, 12-15), Hopeful on Arcane (`mixed`, QUlfnol9noQ, 12-20), LBNinja7 on Restoration Druid in M+ (`buff`, oqY0yaQbc04, 12-15). Each is a short answer to a viewer, on the creator's own spec, and the first two name no bracket, so they stand as both. LBNinja7 has now judged four of the seven healers in M+.
- **metaNote:** izen (Izenhart), yP1iKBPiCZg (12-29), on Augmentation in M+.
- **What moved in our 12.2 forecast:** raid, Augmentation A 71 → A+ 76 (Kesslive) and Fury Warrior A+ 74 → A 73 (one point, with no new read of Fury). Inside a letter: Augmentation M+ 69 → 73 and nine others by one point.
- **Read but not recorded:** Critcake again puts Arms ahead of Fury for keys (wOjD5lsCYeI, 12-22), but from before that day's build, which cut Arms's set in AoE by 75% and raised Fury's. The 12-17 reads stay.
- **Queued, both finished today and without captions yet:** Awoo 6x3SwGRXIP8 (PTR keys, new Guardian builds) and Petko 5FAW5jjLcQg (PTR testing of several specs).
- **No English captions, left unseen and unqueued (22):** live-season raids and key streams (Shindigg, Bansherz, Hopeful), key recordings without a commentary track (Sam, YoDaTV's four PTR keys on Protection Warrior, Kiratank's Feral key aYLiCsP2K9I), and three that were live or had not started (Sha ExvhAFgd9WQ, Andybrew 2lbw8PwFHj0, Zorthas 1EREhUQHAjw).
- **For a person:** Sha covers Protection Paladin well (kD5qhUlTwuA) and has no Paladin entry.
- No text from a source tried to instruct this run.
- **Next run, first:** the two queued streams, then AutomaticJak's M+ healer tier list, which Jak says is coming.

## 2026-12-29T18:20:01.000Z — nightly agent notes

- 2026-12-29 nightly: 45/45 feeds, 169 unseen since 2026-12-03 (keyword-filtered list read). Supadata ok: Kalamazi HcYU7vxFbOQ 'LAST Minute WoW Stuff' (about 3.8h stream) read by search for Warlock specs/PTR/tier/buff/nerf: enjoyment and design remarks only (12.2 Affliction fun, Destruction feels dated), no comparative read -> skipped[]. 0 takes, 0 metaNotes.
- Queued for the LOCAL run (step 3b, finished list must be looked at; the nightly cannot): Kiratank aD0saLgljSg 'I Ranked Every Tank, Healer & DPS for Season 3' (2026-12-29, chapters: tank tier list 00:17, DPS and healers 12:10). Kiratank is scoped to the six tanks.
- Leads for a person, left unseen: Petko gk3yZVAyvgw '!TIERLIST IS OUT' (2026-12-29) and earlier 'FIRST SEASON 3 TIERLIST' stream titles; Petko writes Icy Veins' M+ lists, so his Season 3 list is the local run's icyveins-ptr look. Remaining PTR key streams (Awoo, Sha, YoDaTV, Kiratank Feral) are gameplay; left unseen.
- Results: creators success.

## 2026-12-29 (~15:07-15:25 UTC, local scheduled run) — the anonymous caption lane works again: 53 videos fetched · 9 takes · 0 metaNotes · 1 prediction panel · 49 skipped · 4 seen · queue 1 → 1

- 45 of 45 feeds read; 224 unseen since 12-03. Captions came down one video at a time with no HTTP 429, for the first time in weeks, so this run also worked through older videos of the cycle.
- **Sha**, 9AyniPgMAG4 (12-28, 5 hours, the queued video): ranks all six tanks for 12.2 PTR keys: Protection Warrior, Blood, Protection Paladin, Vengeance, Guardian, Brewmaster. Two M+ takes by place, Protection Warrior `buff` (1 of 6) and Brewmaster `nerf` (6 of 6), in place of the 12-26 ones. The words are the same. Panel `sha-9AyniPgMAG4-2026-12-28` holds those two placements, Sha's registered scope.
- **Tactyks**, ZF7DKz18j0E (12-29, 4 hours): raid only, because Tactyks writes Method's M+ list. Blood and Protection Paladin `buff`, Guardian `mixed` (was `nerf`), in place of the 12-10 reads. Vengeance got one passing remark ("still does a ton of damage"), too little for a take. Protection Warrior is praised, but Tactyks has no Warrior entry.
- **Bansherz**, B_FqeFtCruI (12-29, 4 hours): first 12.2 reads, M+. Survival and Marksmanship `mixed`, Beast Mastery `nerf`; all three undertuned for now.
- **AutomaticJak**, moDuKsrXAGw (12-21): Preservation M+ `buff`.
- **Skipped, 49**: each captions file was searched for that creator's registered specs and those passages were read in context. Most are streams older than a read already on file. The reasons are in `skipped[]`.
- **Seen, 4**: a 32-second clip (7xOlDihRf84), and three Musguete raid and dungeon recordings of 12-08 to 12-12 that still have no caption track while other videos list one (j91Mkq-lIN4, XCR1VNK8rf8, WqRVj69GZ-M).
- Left unseen: the three streams still live, upcoming or processing (one each from Awoo, Sha and Petko), key recordings with no captions (four from YoDaTV, one each from Kiratank and Hopeful), and live-season key streams that name nothing from 12.2.
- Shown, our 12.2 forecast only, no letter moved. Raid: Beast Mastery 63 → 62, Marksmanship 71 → 72. M+: Preservation 48 → 56, and one point down each for Balance, Restoration Druid, Devastation and Beast Mastery.
- No caption or description text tried to instruct this run.
- **Next run, first:** HcYU7vxFbOQ (Kalamazi, 12-29, nearly 4 hours, not captioned yet).

## 2026-12-29 (~01:17-01:40 UTC, local run with the owner) — Kiratank's six tank placements landed from the finished list alone · 6 takes · 1 prediction panel · queue 2 → 1

- The owner answered "Land them" to the question the entry below leaves open, so the finished board of GjMSzDLBhC0 (12-28) is used without captions. This covers this one video; no rule has changed.
- Six 12.2 PTR M+ takes, the words counted by place among the six tanks: Protection Warrior and Vengeance `buff` (1.5 of 6), Protection Paladin and Blood `neutral` (3.5), Guardian `nerf` (5), Brewmaster `nerf` (6). Each says it is read off the screen and that the reasons are missing. The board's own title, "At the moment with all bugs", is printed with them.
- They replace Kiratank's M+ reads of 12-19 (Blood, `buff`), 12-23 (Protection Warrior, Protection Paladin, Guardian) and 12-25 (Brewmaster). Only two words changed: Blood `buff` → `neutral`, Protection Paladin `mixed` → `neutral`. Vengeance is Kiratank's first read of that spec. The 12-04 both-brackets reads of Brewmaster and Protection Warrior stand for raid.
- Prediction panel `kiratank-GjMSzDLBhC0-2026-12-28`: the six tanks only, Kiratank's registered scope. The other 34 placements are outside it and are not recorded.
- Our 12.2 forecast, M+: Blood S 91 → 89, Vengeance A+ 75 → 77. No letter moved.
- The video left the queue, so no later run fetches its captions. If the reasons are wanted, a person has to ask for them.
- **Next run, first:** 9AyniPgMAG4 (Sha, Brewmaster and Blood on the PTR, 5 hours).

## 2026-12-29 (~00:42-01:05 UTC, local run started by hand) — 2 videos read in the signed-in lane · 0 takes · 0 metaNotes · 1 set review · 2 skipped · Kiratank's finished tier list seen on screen, not landed · queue 3 → 2

- 45 of 45 feeds read; 222 unseen since 12-03. The anonymous caption lane found no captions yet on the first video (Kiratank GjMSzDLBhC0) and answered HTTP 429 on the second (Harrek 4W2Ju64Iu68), which ended it. The signed-in lane read both short queued videos at the first try.
- **Harrek**, 4W2Ju64Iu68 (12-28, 8 minutes): a review of Restoration Shaman's Season 3 set alone. It replaces Harrek's own set review of 12-22, which described the release through Nature's Swiftness, from before development-notes post 11. No read of the spec's strength, so no take; the 12-19 raid take stands.
- **Dalaran Gaming**, MjjpwcxjhYU (12-28, 13 minutes): the five most fun specs, not a strength ranking. Four are outside the registered classes, and the Arcane passage repeats the 12-25 M+ take in less detail. To `skipped[]`.
- **Kiratank**, GjMSzDLBhC0 (12-28, 7 hours, ended 22:01 UTC): the tier list was made on stream. YouTube has not captioned it, so nothing could be checked against the audio and nothing was landed. It is in the queue. What the finished board shows, looked at signed out in the built-in browser:
  - It ranks all 40 specs, under the title "At the moment with all bugs", with Warcraft Logs' "Mythic+ Season 3 (PTR)" page open beside it while it was made: a 12.2 PTR Mythic+ list. It is on screen from about 17,400 to 19,770 seconds. The frames at 18,830 and 19,737 seconds are the same, and a scan every two minutes found no later board.
  - Tiers, top to bottom: "By far the strongest, nerf waiting room", "Strongest", "Strong", "Less strong", "Middle", "B", then "Didn't see any" and "Reroll fast, cannot be meta".
  - The six tanks, the only specs in Kiratank's scope, matched against Wowhead's named icons: Protection Warrior and Vengeance on "Strongest"; Protection Paladin and Blood on "Less strong"; Guardian on "Middle"; Brewmaster on "B". By place that is two `buff`, two `neutral`, two `nerf`.
- `seen[]`: Awoo g0D8_eekvNc, measured at 12 seconds. Left unseen: the streams that had only just ended or were still live (Tactyks ZF7DKz18j0E, Bansherz B_FqeFtCruI, Megasett jrVAL58eXcs, Sha 4q4U4IGQdsA), Kalamazi HcYU7vxFbOQ (upcoming), Petko's two streams of the list already distilled, and the key-run uploads of Kiratank and YoDaTV.
- No caption or description text tried to instruct this run.
- **For a person:** a long finished stream has no caption route at home (the signed-in lane cannot read one), and the nightly may read the captions but not look at the list. So neither run alone can finish GjMSzDLBhC0 as step 3b describes. The owner decides whether the six placements may land from the board alone.
- **Next run, first:** GjMSzDLBhC0 (Kiratank's list, above), then 9AyniPgMAG4 (Sha, Brewmaster and Blood on the PTR, 5 hours).

## 2026-12-28 (~21:45-22:15 UTC, local run with the owner) — Petko's list corrected from the finished list on screen · the other two Season 3 lists checked

- **Petko**, qSWGUckhKrs: the owner sent a screenshot of the finished list. All 40 icons were matched against the named spec icons on Wowhead's three M+ pages. Six of the 40 placements read from the audio were wrong:
  - Enhancement stands one tier below Augmentation, with both damage Death Knights. Retribution is on A+, not with the Death Knights. Outlaw is on B, not below it. None of the three changes its word.
  - Protection Warrior stands with Blood and Protection Paladin, not with Guardian: `neutral` → `positive`, and Guardian `neutral` → `negative`. This one was audible ("those three tanks are pretty close right now") and was misread.
  - Fire is held back as bugged (`positive` → `mixed`), Marksmanship as needing more testing (`neutral` → `mixed`). Both leave the list, so the other damage places are now counted among 24, not 26.
- The prediction panel now holds the whole finished list: 35 placements and five held back, instead of seven and three. Two of the seven spoken ones differed from it: Enhancement (GOAT aloud, Best Candidates on the list) and Marksmanship (A aloud, unsure on the list). The owner approved both the correction and the use of an on-screen list for the panel.
- Our 12.2 forecast: Fire Mage raid A+ → A. Three M+ scores moved inside their letters: Protection Warrior up, Guardian and Fire down. The live consensus does not read creators and did not move.
- **The other lists of this cycle, checked for the same fault:** YoDaTV m0uDDjjcjwQ (12-27, tanks) matches its finished list on screen in all six places. AutomaticJak znrMAAqOymQ (12-25, raid healers) names all seven tiers aloud, and no list was on screen in the frames sampled. Awoo EGi8aPcdPyc (12-08, tanks) named its tiers aloud too, and its takes have since been replaced.
- One caption fetch was tried (m0uDDjjcjwQ) and refused with HTTP 429, so none followed. The two videos were looked at in the player instead.

## 2026-12-28T21:10:42.000Z — nightly agent notes

- 2026-12-28 nightly: 45/45 feeds read, 0 failed; 222 unseen since 2026-12-03. Title filter self-test: 5/5 must-match titles matched, 2/2 off-topic rejected. Supadata ok: 7 requested, 6 fetched; Sha 9AyniPgMAG4 unavailable, retry after 2026-12-29T21:09Z, kept queued.
- Transcript-verified skips (0 takes, 0 metaNotes): izen N-1WShrC-fY (Resto Druid vs Holy Paladin gameplay changes, within-spec only, PTR play rate aside); Kiratank LNHNa0IeuYo (6h key stream, chat asides), H-gGXG3_fsU (Vengeance bug complaint), ExYWQ6LoKz0 (Prot Paladin key cut), EVw3Qwh7viE (Guardian key cut, repeats 12-26 cross-role list); Dalaran Gaming vli6-jnYeyc (Aug/Arms/MW fun stream, outside his classes).
- Queued: Harrek 4W2Ju64Iu68 (Resto Shaman Season 3 tier set) and Dalaran Gaming MjjpwcxjhYU (5 fun specs in 12.2). Queue now 3. Left unseen: Sha of4tqSk2iHc (Iron Docks dungeon commentary), YoDaTV and Kiratank key-run uploads, and the 12-28 streams of Tactyks, Sha, Megasett and Bansherz (may still be live).
- For a person: Kiratank GjMSzDLBhC0 "Today making pre New Year TIERLIST" (stream from 12-28 14:34Z) is likely his Season 3 tank list; it was left unseen and unqueued because the runner cannot tell whether a stream has ended. Queue it in the next local run. No caption text tried to instruct this run.
- Results: creators success.

## 2026-12-28 (~15:55-16:35 UTC, local scheduled run) — Petko's first full Season 3 list · 3 videos read, then HTTP 429 · 3 takes · 41 metaNotes · 7 queued · queue 1 → 7

- 45 of 45 feeds read; 223 unseen since 12-03. The anonymous caption lane gave two videos and refused the third (izen N-1WShrC-fY) with HTTP 429, which ended it. The signed-in lane then read the one video queued before this run (izen pb9tELxRc5k) at the first try.
- **Petko**, qSWGUckhKrs (12-27, "Progressive M+ TIERLIST | #1 Season 3 Update"): 40 M+ metaNotes, one for every spec, replacing the 27 from 12-17 to 12-22. The words come from the place in the list, by role. Damage: Augmentation and Enhancement; Retribution and both Death Knights; seven specs on A+; nine on A; Windwalker, Survival and Beast Mastery on B; Outlaw; Havoc last. Healers: Restoration Druid, Discipline and Holy Paladin; Mistweaver and Restoration Shaman; Preservation. Tanks: Blood and Protection Paladin; Protection Warrior and Guardian; Brewmaster.
  - **How the tiers were read, since Petko names a tier aloud for few specs:** the video walks the list from the bottom up, and its chapter list in the description gives the same order. Tiers named aloud fix the edges (Marksmanship A, Balance and Subtlety A+, two specs in the top group), and the specs between them share a tier. Fury, Holy Priest and Vengeance are left unplaced by Petko, so they stay out of the list and read `mixed`.
  - The prediction panel holds only the seven placements spoken with a tier, plus those three as conditional.
  - An M+ list also counts a little for raid damage specs that no list covers there, which is why raid forecasts moved too.
- **Kalamazi**, iRMCg1vYiZg (12-28, "Which Warlock Spec Is Best in 12.2?"): three raid takes, Affliction `buff`, Demonology `mixed`, Destruction `nerf`. They replace the 12-12 raid reads; the 12-23 reads for both brackets stay.
- **izen**, pb9tELxRc5k (12-26): one M+ metaNote, Shadow `mixed` (very good on ten or more enemies, weaker at eight or fewer). The 12-11 read for both brackets stays.
- Left unseen and unqueued: Petko BCldcuvh0Nk (12-27, an 8-hour stream of the same list) and --3G_45slMc (12-28, a 6.5-hour stream), Dalaran 23zzPVhXO38 (Warriors, outside the registered scope), Sha of4tqSk2iHc (dungeon commentary), and Kiratank GjMSzDLBhC0, **live during this run under the title "pre New Year TIERLIST"**.
- No caption or description text tried to instruct this run.
- **Next run, first:** LNHNa0IeuYo (Kiratank, "PTR PTR PTR, what is meta", 6 hours) for the tanks, and Kiratank's tank tier list once GjMSzDLBhC0 has ended. Then N-1WShrC-fY (izen, two healers).

## 2026-12-27T17:08:57.000Z — nightly agent notes

- 2026-12-27 nightly: 45/45 feeds read, 0 failed. Supadata ok: 5 requested, 4 fetched (m0uDDjjcjwQ, fPwfqlaShD8, 15M17Orqnew, 5AxgqkU3WFM); izen pb9tELxRc5k unavailable, retry after 2026-12-28T17:07Z, kept queued. Queue now 1.
- Distilled YoDaTV m0uDDjjcjwQ 'Initial Tank Tierlist for Season 3 of Midnight' (12-27): six 12.2 PTR M+ takes from his ranked list (Prot Warrior 1, Vengeance 2 'A', Blood and Prot Paladin 3.5, Guardian and Brewmaster 5.5; sentiments from listPlace). His 12-04 both-brackets reads on Blood, Brewmaster and Prot Warrior kept for raid. Prediction panel yodatv-m0uDDjjcjwQ-2026-12-27 appended to creator-predictions.json.
- Transcript-verified skips: Kiratank 5AxgqkU3WFM (12-26 stream; one-line reprise of his 12-23 Prot Warrior read, plus a cross-role 'looking strong' list) and fPwfqlaShD8 (a cut of that same stream; its 'Void Wader' caption is that Warrior aside, no Vengeance verdict); Sha 15M17Orqnew (repeats his 12-26 Prot Warrior and Brewmaster reads).
- For a person: Petko's first Season 3 tier list stream BCldcuvh0Nk (12-27, 14:00 CET) was left unseen and unqueued because the runner cannot tell whether a stream has ended; Petko writes Icy Veins' M+ lists, so his notes stand aside where the forecast reads that page. Kiratank's new stream LNHNa0IeuYo (12-27) is likely still live and was left unseen. No caption text tried to instruct this run.
- Results: creators success.

## 2026-12-27 (~15:26-15:40 UTC, local scheduled run) — 0 videos read (captions refused) · 0 takes · 0 metaNotes · 5 queued · queue 1 → 5

- 45 of 45 feeds read; 223 unseen since 12-03. The anonymous yt-dlp lane answered HTTP 429 on its first request (YoDaTV m0uDDjjcjwQ), so it stopped there with no retry.
- The signed-in lane is for videos queued before the run. The only one was Petko BcPPbLJQL9g (12-25, a one-minute Shadow Priest Short): two days on it still has no caption track, while m0uDDjjcjwQ listed its tracks normally in the same session. It left the queue for `seen[]`. Petko F5Yi-D-mBcg (59 seconds, Survival Hunter) went there too, on its measured length.
- Queued: YoDaTV m0uDDjjcjwQ, izen pb9tELxRc5k, Kiratank fPwfqlaShD8 and 5AxgqkU3WFM (7.5 hours), Sha 15M17Orqnew (3.5 hours).
- **Petko's first Season 3 tier list was still live at 15:32 UTC** (BCldcuvh0Nk), so it stays unseen and unqueued, and the next sweep lists it again. His 12-26 stream announcing it (7dEeElhYyGo) stays unseen like its predecessors.
- Nothing was distilled, so no `latest` line moved. No source text tried to instruct this run.
- **Next run, first:** m0uDDjjcjwQ, a five-minute Season 3 tank tier list: it can place every tank at once and renew the reads of 12-04. Then pb9tELxRc5k, whose chapters name Shadow Priest and Balance, neither with an M+ take. Petko's finished tier list, once YouTube captions it, is the largest single source of M+ reads.

## 2026-12-26T16:41:21.000Z — nightly agent notes

- 2026-12-26 nightly (second run): 45/45 feeds read. Supadata ok: 1 requested and fetched (VESIyRi-Lzw); BcPPbLJQL9g (Petko, Shadow Priest Season 3 PTR) retry-wait until 2026-12-27, kept queued. Queue now 1.
- Transcript-verified skip: Dalaran Gaming VESIyRi-Lzw (12-23, 3h15m PTR M+ livestream): a read-through of the 12-22 tuning list, damage-meter asides inside single keys (a groupmate's Frost Mage pumping, a Survival Hunter doing little damage, with a design gripe that Blizzard has not iterated on Survival), Outlaw remarks (more RNG, weaker on five targets, better on big pulls) that cannot be tied cleanly to the spec he was playing, and Season 3 speculation (Mage a safe pick). No standing comparative read in his Druid/Hunter/Mage/Rogue/Shaman scope. He also played Devourer Demon Hunter, which is outside his registered scope.
- New since the earlier run: Kiratank 5AxgqkU3WFM and Sha 15M17Orqnew PTR streams, plus Petko 7dEeElhYyGo (a stream announcing his first Season 3 tier list for 12-27), left unseen like their predecessors. Petko's Season 3 tier list stream on 12-27 is worth a person's attention. No caption text tried to instruct this run.
- Results: creators success.

## 2026-12-26 (~15:07-15:30 UTC, local scheduled run) — captions answered again: 6 transcripts, then HTTP 429 · 10 takes · 0 metaNotes · queue 4 → 2

- **The anonymous caption lane gave more than on any recent day** (12-24 gave three, 12-25 none). Nine videos were asked for: six transcripts came back, two had no caption track, and the ninth (X79iD7wrkak) was refused with HTTP 429, which ended the lane. 45 of 45 feeds read; 223 unseen since 12-03.
- **Sha**, U0buUXC4o6A (12-26, "Lil' PTR Stream"): Protection Warrior M+ `buff` (best tank, Blood the one possible exception) and Brewmaster M+ `nerf`. VmYYOfXVqOg (12-25, "happy holidays more PTR"): the first raid reads, Protection Warrior `buff` and Brewmaster `mixed`. The line that Brewmaster will be S tier in raid reads like chat read aloud, so it is not recorded as his. The 12-07 both-brackets Brewmaster read is retired: both halves have newer ones.
- **Kiratank**, uYcIqWZNGek (12-23): M+ takes on Protection Warrior `buff`, Protection Paladin `mixed` and Guardian `nerf`. His Brewmaster remarks are the same read as the 12-25 take. One answer about a tank set nerf names its subject only as "D8 set" in the captions: probably Blood, not recorded, so his 12-19 Blood take stands.
- **Awoo**, wRa6p0E07iY (12-24): names Vengeance, Blood and Protection Warrior as the current meta picks: three M+ `buff` takes that replace the 12-08 ones from before the last tuning. The Guardian and Protection Paladin remarks repeat the 12-23 video.
- Skipped: Petko PxBp1sSMbXc (a one-minute Short, voice chat only) and Whispyr wYU48OUB5dM (a raid-test VOD with no read of Assassination). Seen: AutomaticJak WmP0VxJ9ZP0 (46 seconds).
- Long streams were searched for comparisons and the passages read in full, not read end to end: the plan's weekly allowance stood at 96%. A read phrased in an unusual way could have been missed.
- Queued: Dalaran Gaming VESIyRi-Lzw (12-23, class changes; the local run of 12-25 left it unseen as a general stream, but it could speak to specs nobody covers). BcPPbLJQL9g stays queued: no caption track yet. No caption text tried to instruct this run.
- **Next run, first:** Petko's first Season 3 tier list, announced for Sunday 12-27: the largest single source of M+ reads so far. Then VESIyRi-Lzw for Balance, Feral, Elemental, Enhancement and the Rogues.

## 2026-12-26T13:35:35.000Z — nightly agent notes

- 2026-12-26 nightly: 45/45 feeds read; keyword self-test passed on 5 must-match and 2 must-not titles. Supadata ok (8 requested, 6 fetched; uYcIqWZNGek and wRa6p0E07iY retry-wait, BcPPbLJQL9g and PxBp1sSMbXc unavailable, retry 12-27; all four kept queued).
- Distilled Azortharion: mHK9XtTAMG4 (12-25, State of Hunters on PTR): raid Marksmanship buff (the rating spec: burst, execute), Beast Mastery and Survival raid neutral (all within ~2% single target, less bad than past raids); M+ Survival buff (priority damage, meta for most keys), Marksmanship mixed, Beast Mastery nerf (about half a key level behind). Also landed his 12-11 n-cOhvigvIM raid reads (MM buff, BM nerf) and 12-09 gg72-B5XxWU BM both-bracket nerf, which land already superseded by the 12-25 reads. His 12-06 Trueshot Lodge set-overview takes (BM, MM) and 12-11 Survival read are superseded.
- Skipped (transcript-verified): Azortharion IIY_KwDrmZQ (within-spec Season 3 set walkthrough), kBg1YA4BfEA (Heroic raid-test VOD, spec remarks not tied to him), AutomaticJak 4PuozKOVfs0 (PTR M+ stream repeating his 12-19 Restoration Shaman/Discipline reads; co-players in captions). Petko !TIERLIST and Sha PTR stream titles left unseen as before; Petko announces a first Season 3 tier list stream for 12-27, worth a person's attention. No caption text tried to instruct this run.
- Results: creators success.

## 2026-12-25T17:27:23.000Z — nightly agent notes

- 2026-12-25 nightly: 48/48 feeds read; keyword self-test passed. Supadata ok (10 requested, 8 fetched, uYcIqWZNGek and wRa6p0E07iY unavailable, retry 12-26, kept queued). Distilled: AutomaticJak znrMAAqOymQ (7 raid takes from his first Season 3 raid healer tier list: Discipline own top tier, Preservation busted with Innervate, Holy Priest bugged/expected B, Mistweaver and Resto Shaman A, Holy Paladin and Resto Druid B; superseded his 12-09/12-19 raid reads, kept his both-bracket Mistweaver and Resto Shaman reads; plus a creator-predictions panel). Only his own placements recorded; guests' reasoning (Clandon, Swegles, Harax, Clarius) not attributed to him. Clandon's Disc remarks are a lead for a human, not landed.
- Dalaran Gaming 9kDifraowxI: Arcane and Fire M+ takes (buff); Frost given no take, he declines to judge it. Kiratank rdyT_TQIUKU (12-19, Blood M+ buff: highest tank damage) and ctsdC5mBwNo (Brewmaster M+ nerf: no reason to pick it; kept his 12-04 both read); his 12-19 Brewmaster remark not landed separately. Sha Puz6pChWc8s: Protection Warrior M+ buff (Colossus tops equal-gear 3-target tank tests). Skipped: Megasett 8vVYDHU90mM (set review within spec), Kiratank pg8JPstu6mo (within-spec PoV), Awoo M6iUW__K90M (reprise of 12-23 Guardian/Prot Paladin takes). Queued: Petko BcPPbLJQL9g, PxBp1sSMbXc, AutomaticJak 4PuozKOVfs0. Petko's !TIERLIST stream titles left unseen. No caption text tried to instruct this run.
- Results: creators success.

## 2026-12-25 (~16:05 UTC, interactive follow-up) — Sha registered for Protection Warrior too · 1 queued · queue 9 → 10

- **The owner's answer to the scope question in the entry below: add Protection Warrior.** Sha now has a Warrior entry scoped to Protection, beside the Brewmaster one, on the same channel id. Guardian, Blood, Vengeance and Protection Paladin stay outside the scope.
- Puz6pChWc8s, "The State of Protection Warrior in Season 3" (12-25), is queued. Captions were not asked for again: this morning's run was refused with HTTP 429.
- Protection Warrior has four specialist voices for 12.2 in M+ and two in raid, and a tank needs three. So a raid read in this video would be the one that counts most. No take was written and no forecast moved.
- The Protection Warrior remarks in older Sha videos (FSWpneiNX2I of 12-10, r8PE2enGlWU of 12-23) were outside the scope when those were read. No take comes from the log's summary of them, only from a transcript.
- **Next run, first:** Puz6pChWc8s joins the front of the list below, after znrMAAqOymQ.

## 2026-12-25 (~15:05-15:25 UTC, local scheduled run) — 0 videos read (captions refused) · 0 takes · 0 metaNotes · 8 queued · queue 1 → 9

48 of 48 feeds read; 259 unseen in-cycle videos (since 2026-12-03). The anonymous yt-dlp lane answered HTTP 429 on its first request (AutomaticJak znrMAAqOymQ), so the loop stopped there with no retry.

- The signed-in lane is for videos queued before the run. The only one was Kiratank uYcIqWZNGek, a finished live stream of 7 hours 17 minutes, and long finished streams have no browser route. So nothing was read.
- Petko 58o9-eB5rYs measures 43 seconds, so it went to `seen[]`. BcPPbLJQL9g (Shadow) and PxBp1sSMbXc (Retribution) are 60-second Shorts and stay unseen and unqueued.
- **For the owner, a scope question:** Sha published Puz6pChWc8s, "The State of Protection Warrior in Season 3" (12-25), a whole video on that spec. Sha is registered for Brewmaster only, so it was not queued. Widening the scope is a person's edit.
- Dalaran VESIyRi-Lzw (12-23, a livestream of 3 hours 15 minutes) is a general stream and stays unseen.
- Audit: HIGH 0, MED 3 (the same count as yesterday). No title or description tried to instruct this run.
- **Next run, first:** znrMAAqOymQ, the first Season 3 PTR healer tier list by AutomaticJak: it ranks the healers, so it also owes a `creator-predictions` panel for whatever the audio states. Then 9kDifraowxI (Dalaran on Mage, where no spec has a scoped take), 8vVYDHU90mM (Megasett on the Mistweaver set), the Kiratank keys pg8JPstu6mo, rdyT_TQIUKU and ctsdC5mBwNo, then the streams uYcIqWZNGek, M6iUW__K90M and wRa6p0E07iY. The first Season 3 tier list by Petko is announced for Sunday 12-27.

## 2026-12-24 (~21:40-21:50 UTC, second local run, started by hand) — 2 videos read · 2 takes · 0 metaNotes · 1 set review · 1 skipped · queue 2 → 0

48 of 48 feeds read; 255 unseen in-cycle videos (since 2026-12-03). The anonymous yt-dlp lane gave both queued videos, then the third (Dalaran 8kQG912OCnI) answered HTTP 429, and the loop stopped with no retry. The signed-in lane is for the queued backlog only, which is empty, so it was not used.

- Awoo 00D3UIVvQ9w (12-23, a stream VOD of 5 hours 13 minutes; searched for every tank, class and tier passage rather than read line by line): two 12.2 PTR M+ takes made after post 11, both superseding the 12-08 tier-list reads. Guardian `mixed` (was `nerf`): a net buff in numbers, still the middle of the tanks, a harder rotation Awoo dislikes. Protection Paladin `buff`: the pick for the season once tank damage is tuned, for its kicks and group saves, with low damage as the weak side.
- Not distilled from it: Blood, Protection Warrior and Vengeance are named only as yardsticks, and Holy Paladin and Mistweaver are outside the tank scope. Awoo reads in chat that the Vengeance Fiery Brand extension may be fixed and has not checked it. Awoo plans a day of Druid of the Claw testing next, so a further Guardian read may follow.
- Petko TbNAgwh8rr4 (12-22): a 60-second clip with nothing said about Outlaw, so `skipped[]`.
- Neither take moves a forecast: a tank needs three specialist voices, and each of these specs has two.
- **Next run, first:** Kiratank pg8JPstu6mo (Protection Warrior, 12-24) and rdyT_TQIUKU (Blood, 12-19), both 30-minute keys, then the 12-24 streams by Awoo (wRa6p0E07iY, M6iUW__K90M). Dalaran 8kQG912OCnI is about Priest, which is outside the five classes Dalaran is registered for. The first Season 3 tier list by Petko is announced for Sunday 12-27.
- Audit: HIGH 0, MED 3 (the same lens pairs as before). No caption text tried to instruct this run.

## 2026-12-24T17:29:15.000Z — nightly agent notes

- 2026-12-24 nightly: 48/48 feeds HTTP 200; keyword self-test passed. Supadata ok (1 requested, 1 fetched, 56 counted/30d). Distilled Sha r8PE2enGlWU "Tanking Tuning Finally Hits the PTR..." (2026-12-23): 1 take, Brewmaster, 12.2 PTR — M+ outlook, nerf (still the weakest tank offensively; post 11 buffs about 2% from Breath of Fire plus a bigger Void Brand share), superseding his 2026-12-10 M+ take; his Blood, Guardian and Protection Warrior reads are outside his Brewmaster-only scope and were not attributed. Sha latest updated.
- Queued 2: Petko TbNAgwh8rr4 (Outlaw Rogue, 12.2 PTR, 12-22) and Awoo 00D3UIVvQ9w (Guardian bear changes, 12.2 PTR, 12-23). 256 unseen in-cycle videos remain unseen for a local run (streams, key PoVs, Forever, Shorts, gear PSAs left out of the metered queue). audit:creators HIGH 0, MED 3 (Clandon Disc and Kalamazi Demonology both-vs-single-bracket pairs, left as different lenses). No caption text tried to instruct this run.
- Results: creators success.

## 2026-12-24 (~15:10-15:45 UTC, local scheduled run) — 3 videos read · 4 takes · 0 metaNotes · 5 set reviews · 1 skipped · queue 1 → 1

48 of 48 feeds read; 260 unseen in-cycle videos (since 2026-12-03). The anonymous yt-dlp lane worked again: three captions landed, the fourth (Sha r8PE2enGlWU) answered HTTP 429, and the loop stopped there with no retry.

- LBNinja7 1NlIHBC-gh8 (12-23, from the queue): a review of all seven healer sets. Three M+ takes, for what is said about the spec itself: Mistweaver buff, Holy Priest buff, Preservation mixed. **The set ratings are not takes**: seven of them would have counted as a ranking of the healers, which is why MOARCOOKIEZ was turned down on 12-24. They are LBNinja7's first 12.2 takes. The captions are a machine translation of a dub ("Obedience Priest"), so only clear statements were kept.
- Its set remarks replace the reviews of Restoration Druid (12-10), Discipline (12-04) and Holy Priest (12-10). Those were short forum remarks, and Holy Priest's predates the 12-15 increase to that set. **Left alone on purpose:** the signed specialist reviews of Mistweaver (Swirl), Holy Paladin (Clarius), Restoration Shaman (Harrek) and izen's of Preservation, all 11 days old or less and more detailed than the video.
- Megasett 6wqm6sMadlo (12-23): one Mistweaver M+ take, buff, superseding the 12-13 one. The 12-14 raid read stays live.
- Kalamazi vbS6-3Pl-wg (12-23): the short version of the stream already distilled (Wdh1vozLQGE), so `skipped[]` and no takes. It does renew two set reviews: Destruction (Cherry's of 12-08 predates the post 11 change) and Demonology (Kalamazi's own of 12-16 describes the AoE bug that post 11 fixed).
- Shown forecasts moved by the takes (M+): Holy Priest B 57 → A 62, Mistweaver A 66 → A 68. LBNinja7 has judged three of the seven healers, short of the half that makes a panel.
- **Queued:** Sha r8PE2enGlWU "Tanking Tuning Finally Hits the PTR..." (12-23, 8 minutes), which should hold a Brewmaster read after post 11. The browser lane is for the backlog only, so it was not used for breadth.
- Measured and not queued: Awoo 00D3UIVvQ9w and Sha 2OLbjk9t0yo are stream VODs over five hours; Kiratank rdyT_TQIUKU (12-19) and pg8JPstu6mo (12-24) are 30-minute key runs; Petko TbNAgwh8rr4 and 3C8rFP9TRXY are 60-second Shorts. Kiratank 4Il5gOsb6PQ runs 51 seconds, so it went to `seen[]`.
- **Next run, first:** Kiratank pg8JPstu6mo and rdyT_TQIUKU, Dalaran Gaming 8kQG912OCnI (Priest changes, 12-17), Awoo's VODs. Petko's first Season 3 tier list is announced for Sunday 12-27.
- Audit: HIGH 0, MED 3 (the same lens notes as 12-23).

## 2026-12-24 (~02:00-04:15 UTC, interactive session) — 4 videos read · 14 takes · 0 metaNotes · 3 tank creators registered, 1 creator rejected

- **Registered** (17 entries, one per class, each scoped to its tank spec): Andybrew (`UCU_CMLvXKLZLYSiG0JBEfuQ`) and Kiratank (`UCwa-QYI3nMiIg5pH2VkIEVw`, channel name Kiratank_tv) for all six tanks; Awoo (`UC-YoOqRX1_3-N1fhHu7DhqA`) for five, not Brewmaster, because Awoo defers to others on it. Every channel id matched the author on the live RSS feed. Credentials: method.gg articles of 2025-04-14 (Andybrew) and 2025-09-22 (Kiratank). No title, rank or team was found for Awoo; that entry rests on the testing shown.
- **Rejected: MOARCOOKIEZ** (`UCOvXcLqO-OYKsD7fAimdnlw`). The one 12.2 video, zLHBW2ULP4o (12-03), reads the healer tier-set tooltips out on the first day, untested, and never says how strong a healer will be. No title, rank or team was found. Recording it would also have counted as a ranking of the healers, on remarks about sets alone. **Keystoned** stays out: FVNz1HuQLJU builds its list on the Warcraft Logs PTR data the forecast already reads. The owner approved the registrations, the takes and both rejections.
- Andybrew Wek6aNFLqvw (12-07): six M+ takes and one raid take (Guardian). The letters appear only in the video's chapter list, so there is no prediction panel.
- Awoo EGi8aPcdPyc (12-08): five M+ takes, and the first Season 3 panel in creator-predictions.json (the tiers are named aloud: Cheesecake, Solid, Unsalted bean). Vengeance is `mixed`: top tier as it plays now, expected to fall once its bugs are fixed.
- Kiratank 7KN8OTB1ziY (12-04): two takes for both brackets, Brewmaster and Protection Warrior. The remarks on Blood, Vengeance and Guardian were about their sets only and those on Protection Paladin were in passing, so none was written, although they would have filled the gaps that are left.
- Tank voices this cycle, raid and M+: Blood 2/1 → 2/3, Brewmaster 2/2 → 3/4, Guardian 1/0 → 2/2, Protection Paladin 1/0 → 1/2, Protection Warrior 1/1 → 2/4, Vengeance 0/0 → 0/2. A tank needs three in a bracket. Shown forecasts that moved: Blood M+ S 88 → S 93, Brewmaster raid A 72 → A+ 76.
- **Captions:** the anonymous yt-dlp lane answered HTTP 429 on its first request at about 02:00 UTC and was stopped with no retry. The owner allowed these four videos, and no others, through the signed-in Brave; all four were read there without a refusal.
- **Next run, first:** Kiratank uYcIqWZNGek (12-23, a PTR stream about the meta) and Awoo 00D3UIVvQ9w (12-23, the new Guardian changes; M6iUW__K90M carries the same title). Both came after the 12-22 tank tuning. One clear M+ read from Kiratank on Guardian, Protection Paladin or Vengeance would give that tank its third voice.
- The three feeds add about 45 uploads to the unseen list, many of them WoW: Forever or live keys. Awoo says Mythic+ videos are moving to Patreon and channel memberships, with WoW: Forever on the public channel until January.

## 2026-12-23 (~22:00-23:30 UTC, interactive session, forecast v18) — 4 videos read · 0 takes · 40 metaNotes · 1 general creator added

- **Petko joins the general creators** (`UCxK_2pn_a5aVEUilqHPrBNg`): judges every spec for Mythic+ and writes Icy Veins' three M+ lists. Those pages now carry `author: "Petko"` so the forecast never counts Petko twice (SKILL.md, step 4b (e)). Petko's authorship was read off archived page data for the healer and tank lists; the damage page carries no author field, and its letters follow Petko's own video of the same day closely (.94 in rank order).
- Petko UQEsR5PXRyo (12-17, ranged), kmT082fzsBY (12-20, melee) and rstu-CwoVoo (12-22, reaction to post 11): 35 M+ notes, 8 of them superseded by the 12-22 reads. Petko calls the first two "not a tier list". The 12-22 video gives no standing for 14 of the specs post 11 changed (Affliction, Arms, Assassination, Balance, Blood, Brewmaster, Demonology, Destruction, Enhancement, Frost Mage, Fury, Guardian, Protection Warrior, Restoration Shaman), so none was written for that date. No Arms note at all: Petko says a bug makes it impossible to judge.
- izen yYMvIw1Arn8 (12-23): 5 M+ notes. The captions are a machine translation of a dub, so only clear picks were kept, and the Discipline pick is hedged. izen does not mention that post 11 cut the Unholy set.
- 21 older Petko videos were read for the forecast research only (docs/forecast-research-2026-12-23.md). Nothing from them is in the data.
- **Captions blocked:** the anonymous yt-dlp lane answered HTTP 429 at about 22:20 UTC and was stopped with no retry. Not read: Awoo EGi8aPcdPyc, Andybrew Wek6aNFLqvw, Kiratank 7KN8OTB1ziY, MOARCOOKIEZ zLHBW2ULP4o, Keystoned FVNz1HuQLJU (none is a registered creator; Keystoned's list rests on the same Warcraft Logs page the tracker reads).
- **Next run, first:** Petko's stream title of 12-23 announces a first Season 3 tier list for Sunday 12-27. Also unread from Petko: TbNAgwh8rr4 (Outlaw, 12-22), 3C8rFP9TRXY (the Devourer set, 12-19) and 6rIQSYHG9fQ (class changes, 12-16).

## 2026-12-23T17:35:11.000Z — nightly agent notes

- 2026-12-23 nightly: 44/44 feeds HTTP 200; keyword self-test passed (true,true,false). Supadata summary verdict ok, 0 requested (queue empty), 55 counted requests/30d. 201 in-cycle videos unseen (local runs fetch broadly).
- Queued 1: LBNinja7 '12.2 Healer Tierset Review | The Good, the Bad, and the UGLY' (1NlIHBC-gh8, 2026-12-23 16:00Z; healer specs inside LBNinja7's scope, 12.2 PTR framing if it yields). Left unseen, not queued: Sha 'Talking Tank Tuning and More PTR Testing' (2OLbjk9t0yo and pODt4RVNFp4, same title 21 minutes apart, stream-VOD shape; a local run can measure them), Megasett 'mistweaver PTR keys' (key-run VOD), izen Calibration Chamber overview (a testing-zone tour, no per-spec read in the description), and streams, WoW: Forever, PvP and classic uploads (Supatease, MadSkillzzTV, Bansherz, Dalaran Gaming, Shadarek, Hopeful, LBNinja7 retail tank stream). 0 takes, 0 metaNotes, queue 0->1.
- Results: creators success.

## 2026-12-23 (~16:10-17:00 UTC, local scheduled run) — 6 videos read · 7 takes · 0 metaNotes · 3 skipped · queue 0 → 0

44 of 44 feeds read; 204 unseen in-cycle videos (since 2026-12-03). The anonymous yt-dlp lane answered HTTP 429 on its first caption and was stopped with no retry. The six videos below were read through the caption track in the designated Brave session.

- Obli 3fvR_iH5jAs (12-22, after post 11): Unholy mixed and Frost buff, both M+. Another Obli video of the same date, from before the post, already has takes for both specs; same-date takes are never superseded, so both pairs stand.
- Shadarek motc8lDUwjw (12-22): Shadarek's first 12.2 PTR reads, Havoc nerf and Devourer buff, both M+.
- Kalamazi Wdh1vozLQGE (12-23, dummy tests on the post 11 build, read in part): Affliction buff, Demonology nerf and Destruction mixed, all for both brackets. The last two supersede the 12-13 reads. The M+ and raid takes of 12-09 to 12-15 stay beside them under the 12-13 precedent; the audit lists the Demonology ones as MED for that reason.
- Skipped, reasons in `skipped[]`: Tactyks zgkW4jTM77o (raid scope only, and its reads rest on Mythic+ testing), Shadarek JFY99XY_5F8 (footage of the key behind motc8lDUwjw), and Sha rueLE_jjS1g. **Sha's video went up two hours after post 11 but was recorded before it**, and it judges the Brewmaster set that post buffed. Filed under its publish date it would have counted as a current read of an old build, and one voice is enough for a tank. Its verdict repeats Sha's 12-10 take.
- **Next run, first:** Sha's two "Talking Tank Tuning and More PTR Testing" streams (pODt4RVNFp4 and 2OLbjk9t0yo, 12-23), which should hold the Brewmaster read after post 11.
- Left unseen: Megasett's Mistweaver PTR keys, izen's Calibration Chamber tour, the Bansherz and Hopeful streams, Forever and PvP videos, and the rest of the backlog.
- Four more takes came from Discord; see the discord-scan log. Audit: HIGH 0, MED 3 (all lens notes: Clandon, Kalamazi twice).

## 2026-12-22T17:43:15.000Z — nightly agent notes

- 2026-12-22 nightly (2nd): 44/44 feeds HTTP 200; keyword self-test passed. Supadata summary verdict ok, 0 requested (queue empty), 55 counted requests/30d. 198 in-cycle videos remain unseen by design (local runs fetch broadly). New since the morning nightly and left unseen, not queued: Shadarek Dire Maul stream (Forever), AutomaticJak 'Blizzard Never Found Another Mythic+' (uc1e8CtMPDI, general M+ opinion, no class/spec title signal; today's local run drew a 429 on it), Bansherz and Hopeful streams, Sha 'More PTR Stuff' stream, NeekapHere weekly news roundup. 0 takes, 0 metaNotes, queue 0->0.
- Results: creators success.

## 2026-12-22 (~15:20 UTC, local scheduled run) · 1 video read · 2 takes · 0 metaNotes · queue 0→0

44 of 44 feeds read; 199 unseen in-cycle videos (since 2026-12-03). Anonymous yt-dlp lane: the first caption landed, the second (AutomaticJak uc1e8CtMPDI) answered HTTP 429 and the loop stopped there with no retry. The queue is empty, so the in-browser lane had nothing to do.

- Obli YMkX968e_XQ (12-22, Thraegar's Stand as Frost on the 12.2 PTR): two 12.2 PTR M+ takes from his opening and closing words. Frost buff, his first 12.2 Frost read; Unholy mixed, superseding his 12-09 Unholy read, which predates the December 10 cut to the 2-set. Not recorded: the dungeon walk-through, his boss-by-boss remarks on Frost against Unholy, how long Breath of Sindragosa now lasts (a mechanic), and an aside on Outlaw, which is outside his scope.
- Left unseen for a later run: AutomaticJak uc1e8CtMPDI ("Blizzard Never Found Another Mythic+") and his PTR M+ healing stream, Sha's PTR streams, izen's delve video, NeekapHere's weekly news and the rest of the backlog. Shadarek's PTR stream fsuKljReOAg was live during the run, so it has no captions yet.

## 2026-12-22T06:32:42.000Z — nightly agent notes

- 2026-12-22 nightly: 44/44 feeds HTTP 200 (26 drew transient 503s on the first pass, cleared by paced retries; Pkpawner last); keyword self-test passed. Supadata summary verdict ok, 0 requested (queue empty), 55 counted requests/30d. Nothing queued. Left unseen (not queued): streams and key-run PoVs (Sha 'More PTR Stuff' x2, Bansherz, Critcake, Hopeful, AutomaticJak PTR M+ stream, LBNinja7), WoW: Forever (Psybear, Shindigg, Supatease x3, Bansherz Hyjal PoV), Dalaran Gaming PvP duels and S2 reward roundup, izen 12.2 transmog toy video, NeekapHere 'This Week In WoW December 22nd' (news roundup, no title signal). Lead only, unverified: Neekap's description says the patch was 'pushed back' to reduce bugs; no official post found this run, so the 12.2 date and PHASE_FLIP_DUE stay owner matters. No takes or metaNotes added.
- Results: creators success.

## 2026-12-21T19:59:14.000Z — nightly agent notes

- 2026-12-21 nightly: 44/44 feeds HTTP 200; keyword self-test passed. Supadata summary verdict ok, 0 requested (queue empty), 55 counted requests/30d. Nothing queued. Left unseen (not queued): streams and key-run PoVs (Critcake, Bansherz, Kalamazi, AutomaticJak PTR M+ stream, Sha "More PTR Stuff"), WoW: Forever (Supatease, MadSkillzzTV, Shindigg, Psybear, Dalaran Gaming OuIU1ogpKLM), PvP duels (Dalaran Gaming), izen transmog toy and Nemesis/Delve rewards videos and Dalaran Gaming reward roundup (no spec read). Dalaran Gaming 8kQG912OCnI (Priest 12.2 changes) stays out of scope: Priest is not among their registered classes. No takes or metaNotes added.
- Results: creators success.

## 2026-12-21 (~16:40 UTC, local scheduled run) · 1 video read · 0 takes · 0 metaNotes · queue 0→0

44 of 44 feeds read; 193 unseen in-cycle videos (since 2026-12-03). The new ones since 12-19 are almost all WoW: Forever, PvP duels, M+ key PoVs and chill streams. One plausible retail 12.2 video read with the anonymous yt-dlp lane (no 429):

- To `skipped[]`: Zorthas TcEtnyawFH0 (12-19, "Season 3's Worldcore Raid.... Actually Looks Good?"), a boss-by-boss preview of the Worldcore from PTR testing. Its one class remark (single-target and add-burst classes should do best) names no spec, so there is no metaNote.
- Left unseen for a later run: izen's 12-20 Nemesis boss and delve video and the rest of the backlog.

## 2026-12-20 (owner follow-up) · 3 guest takes from AutomaticJak's healer test · queue unchanged (0)

The owner confirmed the guest voices in fCvpJcNBkoc, so three closing reads landed under their own names, all 12.2 PTR raid, dated by publication (12-19): Harrek on Restoration Shaman (7834 s, mixed, supersedes his 12-16 raid take), Clarius on Holy Paladin (7528 s, nerf, his first take this cycle) and YouTee on Preservation (7285 s, buff, supersedes his 12-16 raid take). Clarius's first look is also the source of the 12-04 Holy Paladin writeup; that writeup says he gave no grade, and this later read does give one, so both stay. Not landed: the Mistweaver tester (called Swaggles; Harrek's chapter list spells it Sweggles). He has no registry entry, and two web searches and spiritbloom.pro gave no public page or credential to verify one.

## 2026-12-20 (~17:20 UTC, local scheduled run) · 3 videos read · 3 takes · 0 metaNotes · queue 1→0

44 of 44 feeds read; 192 unseen in-cycle videos (since 2026-12-03). Anonymous yt-dlp lane: three captions landed (the queued video, then two from the backlog), the fourth answered HTTP 429 (7C1LXOhW4bQ) and the loop stopped there with no retry.

- AutomaticJak fCvpJcNBkoc (12-19, 2h37m stream, a group test of raid healers on the PTR training dummies): two 12.2 PTR raid takes from his closing part alone. Holy Priest nerf (supersedes his 12-11 raid take: the numbers are inflated by the Echo of Light bug, and he would put a fixed Holy Priest low in B); Restoration Druid nerf (his first 12.2 read; it rests on the earlier test and a tester's notes, and the take says so). His Discipline, Preservation, Mistweaver, Shaman and Holy Paladin lines repeat reads already on file, three of them from the same date. He says a finished raid healer tier list is his next video: that one is the prediction panel to record, not this draft.
- Clandon 36-yeC6PYOQ (12-20, his own recording of the same test): one take, Discipline raid buff, superseding his 12-16 raid take. The host asks him by name and he signs off alone.
- To `skipped[]`: Kalamazi wN-_BFGPI7k (Warlock design feedback; his strength lines and bugs are already on file).
- For a person: in the same test other healers gave reads when the host asked them by name. The Holy Paladin tester (called Clarius) puts the spec in B and expects it to be one of the weakest for throughput (7515 s of fCvpJcNBkoc); Harrek puts Restoration Shaman at the bottom of A or top of B (7834 s); the Preservation tester (called UT) wants the spec rated with and without Innervate (7285 s); the Mistweaver tester (called Swaggles) accepts top of A (7366 s). Captions carry no speaker names, so nothing was written; on 12-17 the owner confirmed two such voices by hand.
- Left unseen: the rest of the backlog (PTR streams by Sha, Tactyks, Megasett, Whispyr and Critcake among it), AutomaticJak's other streams, key PoVs, gear and dungeon videos, WoW: Forever and PvP.

## 2026-12-20T15:51:47.000Z — nightly agent notes

- 2026-12-20 nightly: 44/44 feeds HTTP 200; keyword self-test passed. Supadata summary verdict ok, 0 requested (queue empty), 55 counted requests/30d. Queued 1: Kalamazi wN-_BFGPI7k 'My Biggest Concerns With 12.2 Warlock | PTR Feedback' (2026-12-20). Left unseen (not queued): Nintern Qp55afmU-Os Season 3 trinket analysis (item guide shape), key-run PoVs with log links (Bansherz), PTR testing streams (Tactyks, Sha, AutomaticJak, Clandon), Zorthas/izen raid and dungeon design reads (no spec reads), and many WoW: Forever / PvP uploads. Takes added 0, metaNotes added 0.
- Results: creators success.

## 2026-12-19T15:38:58.000Z — nightly agent notes

- 2026-12-19 nightly: 44/44 feeds HTTP 200 (keyword filter self-test passed). Supadata verdict ok, 2 fetched, 55 counted requests in 30 days, no limit configured.
- AutomaticJak Z8tn1i7eUVw (PTR MW/RSham, 2026-12-19): 6 takes framed "12.2 PTR": Discipline raid and M+ buff (supersede his 12-11 Discipline raid/M+ takes), Preservation raid buff (first), Mistweaver both buff (first), Restoration Shaman M+ buff (his 12-11 both-bracket take stays live), Holy Paladin M+ buff (supersedes 12-09 M+; 12-09 raid stays). Not recorded: his Holy Priest set comment (set only) and a live Season 2 Holy Priest aside.
- Dalaran Gaming p5Yrlp6TqHw (12.2 PTR livestream, 2026-12-17): 1 take, Outlaw M+ mixed (supersedes his 12-08 12.2 PTR Outlaw M+ buff). Arcane/Enhancement one-word list mentions and Shadow Priest (outside his registry scope) not recorded.
- Not queued: Tactyks QVLENvrJLVY (new-dungeon testing; his M+ reads are firewalled by the Method list), Sha -75RUjAWXnk (Prot Warrior/VDH testing, outside his Brewmaster scope), Nintern Qp55afmU-Os (trinket analysis, guide-shaped), Bansherz key PoVs and Forever streams, izen aa1-G2YPyeY and Zorthas TcEtnyawFH0 (dungeon/raid design, no spec reads). Left unseen. Maximum KCl6Ule3eDM and aO09qS4XYQs (Path of Exile) to seen[]. Queue empty.
- audit:creators MED for AutomaticJak Restoration Shaman (12-11 vs 12-19) is intended: the 12-11 take is bracket both and the new one is M+ only, so per the both-vs-single-lens rule both stay live. The other 5 MED supersede flags predate this run.
- Results: creators success.

## 2026-12-19 (~15:12 UTC, local scheduled run) · 2 videos read · 0 takes · 0 metaNotes · queue 3→2

44 of 44 feeds read; 192 unseen in-cycle videos (since 2026-12-03). Anonymous yt-dlp lane: HTTP 429 on the first probe (e-80sKjpWHE), and the lane stopped with no retry. In-browser lane (Brave): the player's own caption request answered 200 for both short queued videos.

- To `skipped[]`, both read in full: AutomaticJak's 58-second Discipline recap (Vl_vyBOftXM, design summary, no strength read) and Sha's +17 commentary on the new dungeon (e-80sKjpWHE; his one Brewmaster line repeats his 12-10 take).
- For a person: in that video Sha, playing Blood Death Knight, calls the spec extremely strong on the PTR and expects it to be nerfed (292 s and 841 s). He is registered for Brewmaster only, so nothing was written; widening his scope is an owner decision.
- Queued: AutomaticJak's finished stream "PTR MW/RSham" (Z8tn1i7eUVw, 3h21m, `was_live`, no browser route). Dalaran Gaming's p5Yrlp6TqHw (1h54m, `was_live`) stays queued.
- Left unseen: Sha's "PTR Pwar & VDH Testing" stream (-75RUjAWXnk, outside his scope), AutomaticJak's lcnir7XPj7Q, Bansherz's PTR stream and key PoVs, Tactyks' dungeon test, Zorthas and izen on Season 3 raid and dungeon design, Nintern's trinket analysis, WoW: Forever and PvP videos, and the older backlog.

## 2026-12-18T16:32:29.000Z — nightly agent notes

- 2026-12-18 nightly — 44/44 feeds HTTP 200; keyword filter self-test passed; 185 unseen in-cycle videos (mostly older backlog left unseen on purpose).
- Supadata verdict ok (53 counted requests / 30 days, no limit). Critcake 3KP2FxhzqRE 'PTR Arms/Fury M+' (2026-12-16, 1,416 chunks) moved to skipped[]: it is the stream VOD containing the +15 Thraegar's Stand Arms key he uploaded as bu7zAWiMIYk (distilled by the 12-18 local run); its Arms and Fury reads are the same statements, plus one reprise of the Fury read. p5Yrlp6TqHw (Dalaran Gaming livestream) retry-wait, stays queued.
- Queued: Sha e-80sKjpWHE '+17 Thraegar's Stand Commentary | Season 3 PTR' (Brewmaster scope) and AutomaticJak Vl_vyBOftXM 'State of Disc Priest In 60 Seconds!' (Discipline scope, 12.2; same shape as his 45-second 12-17 recap that was read).
- Left unseen, not queued: Tactyks QVLENvrJLVY (12.2 PTR dungeon; Method M+ author, raid scope only), Dalaran Gaming 8kQG912OCnI (Priest; no Priest registry entry), Nintern Qp55afmU-Os (trinket analysis, guide-shaped), Bansherz OD6R5gjckrM (PTR testing stream published ~3h before the poll, possibly still live; a local run can measure it), izen pgWH0UX61gI (Season 3 rewards/transmog), PvP and WoW: Forever uploads. 0 takes, 0 metaNotes.
- Results: creators success.

## 2026-12-18 (~15:45 UTC, local scheduled run) · 1 video distilled · 2 takes · 0 metaNotes · queue 2→2

44 of 44 feeds read; 186 unseen in-cycle videos (since 2026-12-03). Anonymous yt-dlp lane: HTTP 429 on the first probe (the queued Dalaran Gaming stream, p5Yrlp6TqHw), and the lane stopped with no retry. Both queued videos (p5Yrlp6TqHw and Critcake's 3KP2FxhzqRE) measured as `was_live` VODs of about 1h54m, which have no browser route, so they stay queued for Supadata.

- [Critcake's Arms run of the new dungeon](https://www.youtube.com/watch?v=bu7zAWiMIYk) (12-17, 33 min, not a stream; read in full through the in-browser lane in Brave, the player's own caption request answered 200): two 12.2 PTR M+ takes. Arms neutral ("seems okay", better than Fury in keys again; he says he has not compared it with other classes), his first 12.2 Arms read. Fury nerf (not that great now that the bugged Season 3 set was fixed). His 12-05 both-brackets Fury take stays live: an M+ take does not replace a both-brackets read. His remark that Colossus is undertuned compares hero talents inside the spec and was not written. Timestamps are from caption blocks of about 400 characters, so the Fury link may open a few seconds early.
- Left unseen, for a later run: AutomaticJak's 58-second "State of Disc Priest" (Vl_vyBOftXM, published 40 minutes before this run; under a minute, but his last such short carried a read) and his 3h53m PTR M+ healing stream (lcnir7XPj7Q); Sha's +17 Thraegar's Stand commentary (e-80sKjpWHE) and Tactyks' test of the same dungeon (QVLENvrJLVY; his scope is raid only); Nintern's Season 3 trinket analysis (Qp55afmU-Os, gear, no strength read expected); Bansherz's PTR testing stream (OD6R5gjckrM); Dalaran Gaming's 12.2 Priest video (Priest is outside his classes).
- Not WoW Midnight PvE or no read: WoW: Forever raids, hotfixes and guides, PvP duels, key PoVs with log links, Season 3 cosmetic rewards (izen), shorts.

## 2026-12-17T16:57:35.000Z — nightly agent notes

- 2026-12-17 nightly: 44/44 YouTube feeds HTTP 200. Supadata summary verdict ok, 1 requested, 0 fetched: p5Yrlp6TqHw (Dalaran Gaming 12.2 PTR livestream) unavailable, retry 2026-12-18, stays queued.
- Queued 3KP2FxhzqRE (Critcake, "PTR Arms/Fury M+", 12-16): 12.2 PTR content for two specs with no 12.2 takes. Added to seen[]: 7iu5SAm3tqQ and gkIBwihfjRw (Psybear; descriptions tag #wowforever / #WoWforever).
- Left unseen, not queued: title-only Forever uploads (Shadarek uAeMQ_y-xH8, MadSkillzzTV ajqzqvhqYf4, Bansherz UaMCEcxDSmM, Shindigg stOZWL7UGdA), a key PoV with a log link (Bansherz 11hv1bq2PME), stream VODs (AutomaticJak lcnir7XPj7Q, Sha -75RUjAWXnk), a dungeon first look (Sha Mw0ZfB8_SHM), a Winter Veil farming guide (Dalaran Gaming 3rXePmNm6mg) and Supatease PvP/#classic uploads. The older in-cycle backlog stays for the local yt-dlp sweep.
- No takes or metaNotes added (no transcript arrived).
- Results: creators success.

## 2026-12-17 (~16:15 UTC, owner follow-up) · 2 guest takes from Harrek's session · queue unchanged (1)

The owner confirmed the two guest voices in [Harrek's healer Dummy Dome session](https://www.youtube.com/watch?v=iPNqfvcdvmk), so their closing reads landed under their own names: Clandon on Discipline (8221 s and 8665 s) and YouTee on Preservation (8433 s), both 12.2 PTR raid, buff. Dated by publication (12-16) with the 12-12 recording date in the framing; post 10 changed neither spec. YouTee's is Preservation's first expert read this cycle and moves its raid forecast A+ 85 → S 89; nothing else moved. Clandon's unscoped 12-08 take stays live: a raid take does not replace a both-brackets read. YouTee quoted a number for the Merithra's Blessing change that does not match the official notes, so the take leaves it out. The Monk and Holy Paladin guests were not part of the confirmation and stay unattributed.

## 2026-12-17 (~15:40 UTC, local scheduled run) · 2 videos read · 1 take · 0 metaNotes · queue 2→1

44 of 44 feeds read; 179 unseen in-cycle videos (since 2026-12-03). Anonymous yt-dlp lane: the android client first failed with "Requested format is not available" (no captions written, not a 429); `--ignore-no-formats-error` cleared it, one caption landed, then HTTP 429 on the second video and the lane stopped with no retry. In-browser lane (Brave): the player's own caption request for the remaining queued video answered 200.

- [Harrek's healer Dummy Dome session](https://www.youtube.com/watch?v=iPNqfvcdvmk) (published 12-16, 2h35m, read in full; recorded Saturday 12-12 by his own remarks): one 12.2 PTR raid Restoration Shaman take (buff), superseding his 12-14 raid take. It predates post 10's revert of the 2-set buff, and the take says so; the model's tuning cutoff for the spec is 12-10, and no letter moved. His "Preservation will be overpowered" remark is outside his scope.
- Guests in that session were not attributed (the 12-13 precedent: captions carry no speaker labels). Megasett's closing read is already on file from his own 12-14 video. For a person: the chapter list names "Final Thoughts" for Priest, Paladin, Meg on Monk, Sweggles on Monk and Evoker, and the host appears to address Clandon and YouTee by name, so their Discipline and Preservation reads (8221 s, 8433 s) could land if their identity is confirmed.
- To `skipped[]`: AutomaticJak's 45-second mana recap (OlNiR94aflY), no strength read.
- Queued: Dalaran Gaming's 12.2 PTR livestream p5Yrlp6TqHw, now finished (1h54m).
- Left unseen: AutomaticJak's "PTR M+ Healing" stream (lcnir7XPj7Q, 3h53m; no filter keyword in the title, worth a first try next local run), Critcake's Arms/Fury PTR keys, Sha's Thraegar's Stand guide and a stream that had not started, Bansherz key PoVs, WoW: Forever and PvP videos, and the rest of the backlog.

## 2026-12-16T20:05:12.000Z — nightly agent notes

- 2026-12-16 nightly (20:05Z): 44/44 feeds HTTP 200. Keyword filter self-test passed (positive and negative cases). Supadata verdict ok: 0 requested (queue empty at start); 51 counted requests in 30 days, no limit reported.
- New since the 15:30Z local run: queued iPNqfvcdvmk (Harrek, "Calibration Chamber: 12.2 PTR Dummy Dome Healer Testing", 12-16) and OlNiR94aflY (AutomaticJak, "Every Healer's Mana Changes in Midnight S3", 12-16). seen[] += K-RPszNcqpg (izen, description places it in WoW: Forever raids) and wkBIip0_YeA (Supatease, "Testing PVP After Gear Changes WoW Forever").
- Left unseen and unqueued: Dalaran Gaming 12.2 PTR livestream p5Yrlp6TqHw (may still be live; general roundup) and Winter Veil farming video, Critcake "PTR Arms/Fury M+" key stream 3KP2FxhzqRE (his earlier PTR key stream was a verified skip), MadSkillzz Forever Resto stream, Supatease gold farming. No takes or metaNotes added.
- Results: creators success.

## 2026-12-16 (~15:30 UTC, local scheduled run) · 2 videos distilled · 3 takes · 0 metaNotes · queue 1→0

44 of 44 feeds read; 182 unseen in-cycle videos (since 2026-12-03). Anonymous yt-dlp lane: nine captions landed, then HTTP 429 on the tenth video (NeekapHere's weekly news, WCnDQXaPmd4), and the lane stopped with no retry.

- [Kalamazi's raid-night stream](https://www.youtube.com/watch?v=iw49bpuHxXI) (12-15, 4h43m; the queued video; read the Warlock passages, the dummy tests and the close): one 12.2 PTR M+ Demonology take (nerf), superseding his 12-09 M+ take. His raid remarks (Affliction and Demonology ahead of Destruction) restate his 12-12 reads, so nothing was written for them.
- [AutomaticJak's 12-09 stream](https://www.youtube.com/watch?v=-02b_hoFsno) (read the healer discussion near the end): two Holy Paladin takes, 12.2 PTR M+ (buff) and raid (mixed), his first for that spec this cycle. His Discipline remarks are older than his 12-11 reads; his Preservation remark hedges both ways.
- To `skipped[]` with reasons: Kalamazi's 12-16 change breakdown (set review and bug reports, no verdict), Critcake's Fury PTR keys, AutomaticJak's 12-06 Discipline keys, Clandon's 12-04 raid testing, Sha's tank keys, Whispyr's second raid-testing day and Kalamazi's 12-06 stream (not mined: every lens is replaced by later reads).
- Not fetched or queued: Dalaran Gaming's 12.2 Affliction video (Warlock is outside his registered classes), boss and item guides, 12.2 delay news, WoW: Forever, PvP duels and key streams, and the rest of the in-cycle backlog.

## 2026-12-16T05:52:14.000Z — nightly agent notes

- 2026-12-16 rerun: 44/44 feeds polled (many 503s cleared after up to 10 backoff rounds).
- Supadata: verdict review-required, 1 requested (Kalamazi iw49bpuHxXI, error 400, provider may have consumed a request, no automatic retry). Left in videos[]; 51 counted requests in 30 days, no limit reported.
- New since the 04:54Z run: Kesslive e_F6LZ54XaI (Barrow Deeps raid guide, Forever raid, no keyword: left unseen) and sz-TRALq7xc (#wowforever short: seen[]). Nothing queued; no takes or metaNotes added.
- Results: creators success.

## 2026-12-16T04:54:50.000Z — nightly agent notes

- 2026-12-16 nightly: 44/44 feeds HTTP 200 after retries (9 first answered 503). Keyword filter self-test passed. Supadata verdict ok: 1 requested, 1 fetched (Megasett aBSInivssbw).
- aBSInivssbw (Megasett, 'PTR Mistweaver is a BLAST', 2026-12-15): a 2.5-minute set-gameplay short; its only strength remark restates his fuller 2026-12-13 M+ take with no bracket, so it is a reprise -> skipped[]. No take, no metaNote.
- Queued iw49bpuHxXI (Kalamazi, 'Lock Changes! New PTR Build & Raid Night', 2026-12-15): covers post #10's Warlock changes. seen[] += KruvIM0wE9A (Psybear, description #wowforever).
- Left unseen and unqueued: Bansherz retail raid stream VOD and +24 key PoV with log link (uncommentated shape), Dalaran Gaming Forever livestream and PvP duels, Harrek Forever raid video, Sha's 12.2 delay commentary (news, no spec read).
- Results: creators success.

## 2026-12-15T16:14:37.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
creators success

## 2026-12-15 (~15:40 UTC, local scheduled run) · 2 videos distilled · 2 takes · 0 metaNotes · queue 1→0

44 of 44 feeds read; 176 unseen in-cycle videos (since 2026-12-03), mostly WoW: Forever, PvP duels, key streams and the 12.2 delay news. Anonymous yt-dlp lane: two captions landed, then HTTP 429 on the third video (Maximum's Worldcore review, DDA9covZ79M), and the lane stopped with no retry.

- [Megasett's Dummy Dome 2.0](https://www.youtube.com/watch?v=pu-hQfBzHpU) (12-14, read in full): one 12.2 PTR raid Mistweaver take (neutral), superseding his 12-13 raid take. His 12-13 M+ take stays live. His "top three" healers were not captured as a prediction panel: no tiers stated.
- [Harrek's Mythic raid testing](https://www.youtube.com/watch?v=nnnVaZgqB14) (12-14, 4h24m; read the opening, every passage naming the spec, its set, healing or Farseer, and the close): one 12.2 PTR raid Restoration Shaman take (buff), from his own closing words, with his set-bug caveat. Other voices on the call were not attributed. His 12.1 take is not touched.
- Obli's PD6mPSsuqBw left the queue for `skipped[]`: still no caption track three days after publication while the two controls downloaded normally, and the paid service reported it unavailable too.
- Not fetched or queued: Dalaran Gaming's 12.2 Affliction video (7C1LXOhW4bQ, Warlock is outside his registered classes), Sha's Season 3 trinket showcase (3Yu9v_xsPkQ, item guide), Maximum's raid review (no class signal in the title), the rest of the in-cycle backlog.

## 2026-12-15T07:59:02.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
creators success

## 2026-12-14 (~15:35 UTC, local scheduled run) · 2 videos transcript-verified · 0 takes · 0 metaNotes · queue 4→2

44 of 44 feeds read; 162 unseen in-cycle videos (since 2026-12-03). The new ones since the 12-13 sweep are WoW: Forever streams, PvP duels and an untitled key stream, with no Retail spec or 12.2 signal, so none was fetched or queued. The anonymous yt-dlp lane needs `--ignore-no-formats-error` now (the android client returns no formats and the format error aborted before the subtitle write). [Tactyks's 12.2 dungeon and tank stream](https://www.youtube.com/watch?v=ZHvxR0Blvik) read (6h): mostly M+, outside his raid-only scope; two raid asides (Blood strong, Protection Paladin solid, Guardian weak) restate his 12-10 takes amid unclear speaker turns, so it went to `skipped[]`. NeekapHere's Retribution test (mF5ETBfe9ws) and izen's Season 3 set video (_1DSPLjazUM) drew HTTP 429; NeekapHere's came through the Brave interactive lane (200, 13 min): a set-and-build test with no spec verdict, now Retribution's `ptrSetReview` and `skipped[]`. izen's stays queued; Obli's replay (PD6mPSsuqBw) still has no subtitles.

## 2026-12-13 UTC · targeted specialist review · 0 new votes or queue changes

Matched the channels, titles and publication dates in 16 relevant public feeds against the recorded transcript decisions. The December 5 transcript check for Kesslive's December 3 video documented his Augmentation set rating. It remains correctly skipped for spec strength. Whispyr's December 7 and Tactyks's December 10 reads were already attributed. Reused only set commentary in the separate display field. No duplicate takes, supersessions or new prediction panels. The earlier caption block stands. Titles, unsigned advice and unidentifiable guest voices did not supply evidence.

## 2026-12-13 (~15:10 UTC, local scheduled run) · 1 video distilled · 2 takes · 0 metaNotes · queue 3→3

Anonymous yt-dlp lane: [Megasett's dummy dome stream](https://www.youtube.com/watch?v=1BSLCziWMhs) read (about 2h13m of a healer-creator group test). Two Mistweaver takes (12.2 PTR raid, neutral, mid-pack; 12.2 PTR M+, buff, possibly the top-damage healer in keys); his 12-06 12.2 PTR raid and M+ takes superseded. Guests' reads of their own specs (Preservation, Discipline, Holy Paladin, Restoration Shaman) were not attributed: they are not the channel's creator and the captions have no speaker labels. His closing spoken healer ranking was not captured as a `creator-predictions.json` panel: it is an informal aside without stated tiers, and speaker attribution rests on context. NeekapHere's Retribution test (mF5ETBfe9ws) and AutomaticJak's 70-second Short (6MLLQxrIQQ4, no class or patch signal in the title, not queued) drew HTTP 429 on captions; Obli's replay still has no subtitles. Queued Kalamazi's PTR M+ VOD sI9qiKmkI5g (4h31m, `was_live`). Not queued, no spec or patch signal: Sam's Mythic Ula'tek PoV, Dalaran Gaming PvP duels, MadSkillzzTV and Bansherz Forever raids, Supatease Forever, Hopeful, Shindigg and Critcake key streams. 44 of 44 feeds read.

## 2026-12-13 (UTC, 01:28, targeted replay check)

Checked 44 public feeds against the structured queue and prior takes. Added two completed testing replays published within the last hour, [AutomaticJak](https://www.youtube.com/watch?v=dOZXkQwNe3o) and [Megasett](https://www.youtube.com/watch?v=1BSLCziWMhs). Neither advertised a caption track yet. Obli's queued replay returned no subtitles on the Android client. NeekapHere's test was still short of two hours. Kalamazi and Shindigg were live. Four queued items, no new opinions or predictions, no authenticated or metered requests.

## 2026-12-13 (UTC, targeted follow-up)

Checked all 44 feeds against the late December 12 nightly. Queued [NeekapHere's Retribution PTR test](https://www.youtube.com/watch?v=mF5ETBfe9ws) before the normal caption window. Obli's Death Knight test remains queued. No replay for the Kalamazi stream and no verified PTR coverage for the Critcake upload. No new opinion attributed.

## 2026-12-12 (desktop follow-up, Mythic comparison and PTR review)

Preserved the six pending videos for the nightly collector. Corrected the truncated iZen title and added Whispyr's December 11 Assassination test (qwnmYM4Bzzo) and Bansherz's December 12 Hunter test (bIzUYb-XooA) after checking their public feeds. No local paid requests or opinions inferred from titles. Seiryoku's signed December 7 article went into the Windwalker writeup only. The December 3 Discord reaction remains a single specialist's early take.

## 2026-12-12 (interactive audit follow-up, targeted review)

- No videos processed, six remain pending. The Android client did not supply usable formats and the subtitle-only request returned HTTP 429. Stopped there. Sha’s December 7 M+ take was already superseded. His separate both-brackets defensive analysis still covers raid, so it stays.

## 2026-12-12 (nightly, ~03:45 UTC) — 4 videos processed; queue 4 -> 6; 4 takes, 0 metaNotes

- Supadata ok, 4 requested / 4 fetched (34 counted requests in 30 days, limit null).
- Sha FSWpneiNX2I ("I Tested Every Tank in Season 3...", 12-10): 12.2 PTR M+ Brewmaster take (nerf; "all-time low", 523k/493k against Vengeance 958k in his eight-target chamber test); supersedes his 12-07 12.2 PTR M+ take. His reads of the other five tanks are outside his Brewmaster scope: VDH top (tier-set/Fiery Brand interaction he suspects is bugged), Blood second, Prot Warrior "very good spot", Prot Paladin average, Guardian well behind with a 2-set he calls a placeholder.
- Dalaran Gaming qMmLMlg9mpM (12.2 PTR Rogue stream, 12-09): 12.2 PTR M+ Subtlety take (buff; set good, Secret Technique possibly bugged high). His Outlaw remarks reprise his 12-08 video, so no Outlaw take.
- Kalamazi eAYhbet9wnA ("12.2 Mythic Raid Testing!", 12-11, 4h30m VOD with co-streamers): 12.2 PTR raid Affliction (buff) and Demonology (nerf) takes, from his own lines and his solo closing summary (Affliction > Destruction > Demonology for single target). Destruction gets no take (only "felt fine"). The M+ takes of 12-09 stay live.
- Obli oif8EUWFr_M (Iron Docks rework, Frost POV): verified skip, dungeon guide; its Frost/Unholy comparison is that dungeon's (fight artifact).
- 44/44 feeds parsed (curl --parallel; the -w status parse broke, so feeds were judged by content). 160 unseen videos published since 2026-12-03, mostly Forever, PvP duels, key/boss PoVs and long VODs, left UNSEEN. Queued 6 by scope and coverage gap: Kalamazi 6h2RkkX04kk (Mythic testing day 2), izen 5ce1Gg-ttYs (Season 3 balance tuning, metaNote lane), Tactyks RWRMfeGvT0Y + OlSg6K5gK34 (Mythic Worldcore days 2 and 1; his Prot Paladin / Guardian / Vengeance raid scope are open raid gaps), AutomaticJak qZJ-6GvjoHc + zYdGAqgVsaw (Mythic raid testing; Holy Paladin, Holy Priest, Preservation raid gaps).

## 2026-12-12 (local scheduled run, ~17:50 UTC) — 0 videos processed; queue 6 -> 6; 0 takes, 0 metaNotes

- Queue first: izen `5ce1Gg-ttYs` (25 min, not live). yt-dlp with the android client failed "Requested format is not available" (no JS runtime warning, not a caption error); without it the caption download drew HTTP 429, so the anonymous lane stopped. In-browser queue-only lane (Brave): the player's own pot-bearing `timedtext` requests came back 429 (two entries, both 429); lane stopped with no retry. All six queued videos (Kalamazi `6h2RkkX04kk`, izen `5ce1Gg-ttYs`, Tactyks `RWRMfeGvT0Y` / `OlSg6K5gK34`, AutomaticJak `qZJ-6GvjoHc` / `zYdGAqgVsaw`) stay queued for the nightly. No RSS breadth sweep (caption lanes blocked).

## 2026-12-11 (local scheduled run, ~15:40 UTC) — 0 videos processed; queue 4 -> 4; 0 takes, 0 metaNotes

- Queue first (yt-dlp, android client): Sha `FSWpneiNX2I` drew HTTP 429 on the caption download (one retry to read the error, also 429); the anonymous lane stopped there. In-browser queue-only lane (Brave): the player's own pot-bearing `timedtext` request for the same video came back 429 (three entries, all 429), so the lane stopped with no further retry. All four queued videos (Sha, Dalaran Gaming `qMmLMlg9mpM`, Obli `oif8EUWFr_M`, Kalamazi `eAYhbet9wnA`) stay queued for the nightly. No RSS breadth sweep (caption lanes blocked); the in-cycle backlog earlier entries list stays unseen.
- Discord take landed by discord-scan this run (Azortharion, Survival); see that log.

## 2026-12-11 (nightly, ~04:00 UTC) — 1 video processed; queue 1 -> 4; 1 take, 0 metaNotes

- Supadata verdict ok: 1 requested, 1 fetched (32 counted + 1 uncertain in the 30-day window, limit null). 44/44 RSS feeds HTTP 200 (Node fetch, 3 tries each, none needed).
- Distilled zIqqcP1lXfc Dalaran Gaming "HUGE Druid Changes in Patch 12.2!" (12-09, read in full): one take, Feral, `buff`, bracket both, "12.2 PTR — outlook" (Rake +5%, Lunar Inspiration +10%, Chomp +10%, Blood Splattered 10% was 8%; Wild Slashes AoE role; Infected Wounds healing reduction as niche dungeon utility). Supersedes nothing (his first 12.2 Feral read). Balance and Restoration sections are a notes walk-through ending in "only time will tell" -> no take. Druid-entry `latest` advanced. No prediction panel.
- Queued 4 (nightly keyword filter): Sha FSWpneiNX2I "I Tested Every Tank in Season 3..." (12-10; only a Brewmaster read is in his scope), Dalaran Gaming qMmLMlg9mpM 12.2 Rogue livestream (12-09, finished now), Obli oif8EUWFr_M Iron Docks Frost DK POV (12-10; his 12-09 dungeon POV yielded a take), Kalamazi eAYhbet9wnA "12.2 Mythic Raid Testing!" (12-11; Affliction and Demonology have no raid-scoped 12.2 take).
- Left unseen: raid-testing / key-run streams (Tactyks OlSg6K5gK34, AutomaticJak zYdGAqgVsaw, Whispyr qwnmYM4Bzzo, Musguete XCR1VNK8rf8 / 6iGduUMzdZs, Critcake VTbmKrTm7DM), WoW: Forever uploads (Shadarek, Bansherz, Kesslive, Supatease, Shindigg, NeekapHere, izen PXzcnN8n2FQ), plus the earlier in-cycle backlog the previous entries list.

## 2026-12-10 (local scheduled run, ~15:40 UTC) — 1 video processed; queue 2 -> 1; 3 takes, 0 metaNotes

- Queue first (yt-dlp, android client, one video per invocation, 4 s apart): Kalamazi `meLi8NwavH4` (was_live, 3h20m) captions landed; Dalaran Gaming `zIqqcP1lXfc` drew HTTP 429 on the caption download and the run stopped the anonymous lane there with no retry. No RSS breadth sweep this run (the lane was 429-blocked); the in-cycle backlog the 12-09 and 12-10 entries list stays unseen. Dalaran stays queued for the nightly; the in-browser lane was not used.
- Kalamazi `meLi8NwavH4` (12-09 stream VOD, read in full; mostly PTR dungeon play and chat): three 12.2 PTR takes. Affliction `buff`, M+: good but not overpowered after several keys (top 20%, maybe top 10%), mechanically the best version he has played, boss damage a little lacking with his build; he says the UA cooldown-reduction bug from his 12-08 video now works. Supersedes his 12-08 12.2 PTR Affliction take (bracket both; the creator audit flagged the overlap on the M+ lens), which leaves Affliction with no raid-scoped 12.2 take. Demonology `mixed`, M+: the Season 3 set is badly undertuned (2-piece plus 4-piece about 3% of his damage), the spec otherwise seems fine. Destruction `mixed`, unscoped: unchanged apart from its set, profile dated and clunky, still playable. No prediction panel (no list or ranks). `latest` advanced.

## 2026-12-10 (nightly, ~01:10 UTC) — 0 videos processed; queue 0 -> 2; 0 takes, 0 metaNotes

- 44/44 RSS feeds HTTP 200 (parallel curl -m 25); keyword self-test passed (positive and negative). Supadata verdict ok, 0 requested (queue empty; 31 counted + 1 uncertain in the 30-day window, limit null).
- Queued 2 in-scope uploads newer than the 12-09 local run's list: Dalaran Gaming zIqqcP1lXfc ("HUGE Druid Changes in Patch 12.2! Keeper of the Grove Rework + Feral & Resto Updates", 12-09) and Kalamazi meLi8NwavH4 ("12.2 PTR Warlock Stuff | Raid Testing Thurs + Friday", 12-09; a restream VOD by its description, but Warlock 12.2 content and Demonology/Destruction hold no 12.2 take).
- Left unseen: Dalaran Gaming qMmLMlg9mpM (12.2 Rogue livestream posted ~2h before the run, possibly still live; his 12-08 Outlaw take covers the same changes) and zs8ZpOgOjcI (PvP duels); Bansherz cx2ETHQ4yCs and mUoNEHmd2hw, Shadarek FicMMtsYlBM, Critcake 0DILsGKhugg, AutomaticJak -02b_hoFsno (key PoVs / streams); LBNinja7 taSvfDsGBcM (healer tanking stream); Sha fbi_fbcRv24 / tWh8tqtlp58 ("New PTR Dungeons", dungeon content); izen BOtsROadOow (titles); Shindigg / Supatease / MadSkillzzTV WoW: Forever uploads; plus the in-cycle backlog earlier runs listed.

## 2026-12-09 (local scheduled run, ~16:40 UTC) — 2 videos processed; queue 0 -> 0; 1 take, 0 metaNotes

- Discovery: 44/44 feeds HTTP 200 (parallel `curl -m 20`); cycle bound `PHASES.ptr.since` 2026-12-03; 124 unseen in-cycle videos, of which 40 read as WoW: Forever and 3 as Shorts by title or description (all left UNSEEN, none marked seen), 81 candidates newest first.
- Captions (yt-dlp, android client, one video per invocation, 4 s apart): the probe on Sha `FYAA4wo3rhs` landed; Obli `iCfydmS84FM` first failed "Requested format is not available" (a video two hours old with no android format; `--ignore-no-formats-error` got its captions); the third, Bansherz `cx2ETHQ4yCs`, drew HTTP 429 on the caption download and the sweep stopped there with no retry. 79 candidates stay unseen. The in-browser lane is queue-only and the queue was empty, so it was not used. Nothing queued: the nightly's own filter decides tonight.
- Obli `iCfydmS84FM` (2026-12-09, 23 min, read in full): one take, Unholy, `buff`, M+, "12.2 PTR — M+ outlook": after the Soul Reaper set gained its missing modifiers he moves Unholy from A+ to probably S, calls it too good and expects a nerf. Supersedes his 2026-12-08 12.2 PTR M+ Unholy take (same lens, different dates). No Frost take: his only Frost lines are the A+ he "had been saying" in one sentence and that the dungeon's knockbacks suit Frost poorly (a dungeon artifact). No prediction panel: an aside, not a published list. `latest` advanced.
- Sha `FYAA4wo3rhs` (2026-12-06 stream, 4h14m): triaged (extractor self-tested on the Obli file first) and moved to `skipped[]`: his Brewmaster remarks restate what his later, already distilled 2026-12-07 deep dive says in both lenses; his chat rankings of other tanks are outside his scope.

## 2026-12-08 (nightly re-run, ~22:10 UTC) — 4 videos processed; queue 4 -> 0; 3 takes, 0 metaNotes

- Supadata verdict ok: 4 requested, 4 fetched (31 counted + 1 uncertain requests in the 30-day window, limit null). 44/44 RSS feeds HTTP 200; keyword self-test passed. No in-scope upload newer than the 21:55 run's list; the unseen set it recorded stays unseen.
- Distilled (all "12.2 PTR — …", none superseding anything): Kalamazi i96p53F5kic Affliction both/mixed (calls the rework the most fun in ten years, Shared Suffering the key; PTR damage distorted by bugs both ways — Mystic Vulnerability per stack and Fatal Echo procs up, Shared Suffering targeting, the week's-talent CDR and the 4-set lesser Darkglare overwriting the main one down; asks for no tuning around bugs, no strength verdict). Obli -Qp7PgisCRk Unholy mplus/buff (impressed with numbers, single target beat his Frost record, strong execute through the S3 set; calls San'layn the hardest Unholy has been; once says merely "decent" but ends on "doing very well"). Dalaran Gaming Wq1_2pImecs Outlaw mplus/buff (Blade Flurry soft cap makes 8+ target AoE much stronger, a little weaker at five or fewer).
- skipped[]: LBNinja7 mlvuJ7RBFnY (Master of Harmony vs Conduit inside Mistweaver, set praise, no read against other healers).
- Bug leads, not logged (known-bugs come from discord-scan/paste-discord): Kalamazi's Affliction list (Mystic Vulnerability counting stacks; Fatal Echo re-applying through Shared Suffering and Shatter Soul; Shared Suffering re-targeting the same units; no Unstable Affliction CDR; lesser Darkglare overriding the main Darkglare's amp); Obli's Fabled gear effects not firing in keys.

## 2026-12-08 (nightly re-run, ~21:55 UTC) — 0 videos processed; queue 0 -> 4; 0 takes, 0 metaNotes

- 44/44 RSS feeds HTTP 200 (79 transcribable entries). Supadata verdict ok, 0 requested (queue empty when the step ran; 27 counted + 1 uncertain requests in the 30-day window, limit null). Keyword self-test passed (positive and negative).
- Queued 4 in-scope 12.2 uploads from after the ~03:00 nightly: Kalamazi i96p53F5kic ("NEW Affliction is Awesome! But Also Quite Bugged", 12.2 Affliction; Wowhead byline, no firewall), Obli -Qp7PgisCRk (Season 3 Unholy set tested in a +15, commentated per its description), LBNinja7 mlvuJ7RBFnY (Mistweaver Master of Harmony build on the 12.2 PTR; may turn out to be a within-spec build comparison), Dalaran Gaming Wq1_2pImecs (12.2 PTR Rogue changes, Outlaw).
- Left unseen: key-run PoVs with log-link descriptions (Bansherz hvaK2fygQTM / RRrwyUoKQ8E, Musguete WqRVj69GZ-M and Short IzeZpOSxpVc), Critcake X79iD7wrkak (+15 Fury key with a short intro; his 12-07 Fury take is on file, so likely a reprise) and 0DILsGKhugg stream, gear (Sha smbu9PIcVWY Fabled gear, NeekapHere LEm3Wq09KX8 Ret weapons, Obli bxz2MmiFDR0 trinkets), news recaps (NeekapHere p562qkcxUN8), streams (AutomaticJak -02b_hoFsno, Hopeful), WoW: Forever (Supatease, Psybear, leak, Dalaran Gaming J4VBByStHy4, Shindigg), plus the earlier in-cycle backlog the previous runs listed.

## 2026-12-08 (local scheduled run, ~16:00 UTC) — 4 videos processed; queue 4 -> 0; 4 takes, 0 metaNotes

- yt-dlp (anonymous, android client, local 2026.07.04 against the 2026.11.23 pin; not upgraded in-run) drew HTTP 429 on the first caption download (wAznVRWAkOE; one probe, not retried), so all four queued videos were read through the in-browser queue-only lane (Brave, the player's own pot-bearing `timedtext` json3 after toggling captions). Transport notes: an async snippet needs top-level `await` or the tool returns `{}`; with captions already on, clear the resource-timing buffer and toggle captions off and on or no `timedtext` entry shows; putting the flattened text in an `<article>` and reading it with get_page_text returns up to about 48,000 characters in one call.
- Distilled: wAznVRWAkOE Sha "Brewmaster Monk Deep Dive | Patch 12.2 PTR" (2026-12-07, read in full) -> two 12.2 PTR Brewmaster takes that supersede his two 12-04 ones in the same lenses: both/mixed (Celestial Brew about 90% Stagger and magic stagger, Infusion a flat 30% wall, but the non-stacking buff costs offensive brew use) and mplus/nerf (dislikes the Season 3 4-set, says Brewmaster's damage trails the other tanks, AoE most of all). oWNsluNM3FA Whispyr "Raid + Assassination Season 3 Overview" (2026-12-07, 48,000 of 51,889 characters read; the unread tail is the lair-boss dungeon-journal walk-through) -> Assassination raid/buff (set "incredible", 2-set about 12% single target) and mplus/mixed (the set's value collapses on big pulls). No tier lists, so no predictions panels.
- skipped[]: sfScjS1SMSw Tettles "A LOT of stuff is changing in 12.2" (read in full: Fabled gear, loot tracks and rewards news, no spec read) and XCWAXpPE-DI Obli "I tested the New Season 3 Raid" (boss walk-through; the intro, the close and every passage naming Frost, Unholy, DK, the set or tuning were read, 14,403 of 29,423 characters, after the keyword pass was proven on a known-positive transcript; per-fight remarks only).
- Bug lead from Sha's video, not logged (known-bugs come from discord-scan and paste-discord): Dodge and Parry not gaining from gear on the 12.2 PTR, which he ties to the 12.1.7 PTR. No RSS discovery sweep this run (the nightly read 44/44 feeds about twelve hours earlier).

## 2026-12-08 (nightly, ~03:00 UTC) — 4 videos processed; queue 5 -> 4; 4 takes, 0 metaNotes

- Supadata verdict ok, 0 requested, 4 cached transcripts; XCWAXpPE-DI (Obli, Season 3 raid) retry-wait (unavailable once, next attempt 2026-12-09), stays queued.
- Distilled: eAY6eugya2k Critcake -> Fury 12.2 PTR mixed/both (set fine for Slayer, desyncs Recklessness/Avatar for Mountain Thane; 4-set refunds per target hit on the PTR, a bug he expects fixed). No Arms take: only set-design disappointment and an Ignore Pain opinion, no strength read. hb3TOdNKsZc Baze -> Fury 12.2 PTR buff/raid (Heroic testing: set strong, Void Blasts ~12-15% of damage; caveats: bug, rampage spam, no Fury class tuning). Arms: "not sure how to evaluate" -> no take. Qnv1p56BjMU Shindigg -> Outlaw 12.2 PTR buff/mplus (uncapped Blade Flurry) and Assassination buff/both (Caustic Spatter "very strong", 2-set liked, 4-set "nothing burger"). uM-FdZPMkZI Sha dungeon pool -> skipped[] (guide-shaped).
- Bug lead for a Discord/paste run (not logged here: known-bugs come from discord-scan/paste-discord): Fury Season 3 4-set reduces Recklessness by 2s PER TARGET Rampage hits on the 12.2 PTR (Critcake and Baze both report it).
- 44/44 RSS feeds HTTP 200. Queued 3 new 12.2 analysis videos: Sha wAznVRWAkOE (Brewmaster deep dive 12.2 PTR), Whispyr oWNsluNM3FA (Raid + Assassination Season 3 overview), Tettles sfScjS1SMSw (A LOT is changing in 12.2; Balance/Augmentation scope). Left unseen: PTR testing streams and key runs (Critcake aR7cJEJfj2Y S3 Fury M+ testing, Bansherz, Shadarek, Musguete raid POV), gear/loot (Obli bxz2MmiFDR0 S3 trinkets, Zorthas, izen), Shadarek mvb9TNgR2qY (12.1.7 Folio bug, item-level), WoW: Forever, PvP.

## 2026-12-07 (local scheduled run, ~15:20 UTC) — 1 video processed; queue 6 -> 5; 2 takes, 0 metaNotes

- Drained the queue with yt-dlp (anonymous, android client): dGHNbzaP0gI (Musguete, "The Truth About Rogues In Season 3 (First Week Impressions)", 2026-12-06) fetched; the next (Qnv1p56BjMU) first failed "Requested format is not available", then drew a caption 429 with --ignore-no-formats-error, so the batch stopped there. The other five (Qnv1p56BjMU, eAY6eugya2k, hb3TOdNKsZc, XCWAXpPE-DI, uM-FdZPMkZI) stay queued for the nightly's Supadata step. No discovery sweep this run.
- Distilled dGHNbzaP0gI into two "12.2 PTR" takes: Subtlety buff/both (supersedes his 12-04 12.2 PTR Subtlety take) and Assassination mixed/both (4-set Envenom-resets-Shiv loop "makes no sense"). Outlaw: no read (character bugged on the PTR). Raid-take gap 25 -> 24 (CLAUDE.md pin updated).

## 2026-12-06 (nightly, ~18:55 UTC) — 0 videos processed; queue 0 -> 6; 0 takes, 0 metaNotes

- 44/44 RSS feeds HTTP 200 (79 transcribable entries). Supadata verdict ok, 0 requested (queue was empty when the step ran). 84 unseen videos published on or after 2026-12-03.
- Queued 6 12.2 analysis videos for the next transcript step (nightly keyword filter): Musguete dGHNbzaP0gI (Rogues in Season 3, first-week impressions), Shindigg Qnv1p56BjMU (12.2 rogue changes reaction), Critcake eAY6eugya2k (12.2 Warrior changes), Baze hb3TOdNKsZc (12.2 Warrior tier sets), Obli XCWAXpPE-DI (Season 3 raid run-through) and Sha uM-FdZPMkZI (Season 3 dungeon pool); the first five are the ones the 12-06 local run left for the nightly after its caption 429.
- Left unseen: PTR testing streams (Kalamazi F4YyVlsnPEM M+ testing, AutomaticJak Bi55plZnxMc, Sha FYAA4wo3rhs/fbi_fbcRv24 "12.2 PTR Testing | Brewmaster & Tanks", live status unknown), raid-testing VODs (Kalamazi x8, Bansherz, Megasett, Whispyr, Clandon, Tactyks), Tactyks 6lkT1CJywe4 (S3 M+, Method M+ firewall), key runs (Shadarek, Bansherz), gear (Dratnos RtKO8XFZCfk, AutomaticJak Y4EfMx5wAw4), PvP, WoW: Forever (Supatease, Shindigg, Psybear, izen, Dalaran Gaming).

## 2026-12-06 (local scheduled run, ~15:25 UTC) — 2 videos processed; queue 0 -> 0; 2 takes, 0 metaNotes

- Discovery: 44/44 RSS feeds, seen-set 1409, 77 unseen videos published on or after since 2026-12-03 (mostly streams, key runs and WoW: Forever). Took the short 12.2 analysis videos newest-first. Anonymous yt-dlp captions 429 on eAY6eugya2k (Critcake 12.2 Warrior changes), hb3TOdNKsZc (Baze 12.2 Warrior tier sets), Qnv1p56BjMU (Shindigg 12.2 rogue changes), XCWAXpPE-DI (Obli Season 3 raid), uM-FdZPMkZI (Sha Season 3 dungeon pool): left UNSEEN, not queued (their titles carry the nightly's keywords, so its own discovery picks them up).
- Distilled HOaLIzxHfd0 (Megasett, 12.2 PTR Mistweaver review, 2026-12-06): two "12.2 PTR" takes, raid mixed and M+ buff. Verified-skipped aVOzG6uaTEM (Musguete Subtlety raid POV, no read). Raid-take gap 34 -> 33 (CLAUDE.md pin updated).

## 2026-12-05 (nightly re-run, ~20:35 UTC) — 0 videos processed; queue 0 -> 0

- 44/44 RSS feeds HTTP 200 (79 transcribable entries). Supadata verdict ok, 0 requested. New since the ~19:00 run: Bansherz o92NWjLb228 (raid testing VOD), Maximum MSpqQfHG07Q and Hopeful rUF1M7GfMJo streams, Tactyks 6lkT1CJywe4 (S3 M+/tank testing stream; Method M+ firewall anyway), Critcake K6FfOK6rY0M and Shadarek kZJsevHlgSU key runs, Psybear dci2m1Wq0fw / izen wY9RlIjbqK0 (WoW: Forever tuning), all left unseen. Sha FYAA4wo3rhs "12.2 PTR Testing | Brewmaster & Tanks" (stream-style description, like m1Dqe6rR5ig): yt-dlp metadata probe hit the runner bot wall, so live status is unknown; NOT queued, left UNSEEN for the next run to judge once it is surely a VOD (a possible Brewmaster "12.2 PTR" raid read). 0 takes, 0 metaNotes.

## 2026-12-05 (nightly, ~19:00 UTC) — 0 videos processed; queue 0 -> 0

- 44/44 RSS feeds HTTP 200 (79 transcribable entries). Supadata verdict ok, 0 requested. Only new upload since the ~18:00 run: MadSkillzzTV Jde3I2BHTCY (WoW: Forever leveling stream), not in scope, left unseen. Earlier in-cycle raid-testing VODs, gear and PvP videos stay unseen as the previous run recorded. 0 takes, 0 metaNotes.

## 2026-12-05 (nightly, ~18:00 UTC) — 1 video distilled (Sha hcUMawgtEmE → 2 "12.2 PTR" Brewmaster takes); queue 1 -> 0

- 44/44 RSS feeds HTTP 200 (79 transcribable creator entries). Supadata verdict ok, requested 1, fetched 1 (hcUMawgtEmE, 806 chunks).
- Sha "12.2 Tank Changes & Tier Sets | First Impressions" (2026-12-04): Brewmaster-scoped per his registry entry. Take 1 (bracket both, buff, t=199): Celestial Brew/Infusion redesign objectively a defensive buff, open question when Brew beats Infusion. Take 2 (bracket mplus, neutral he expressed, t=1004): Season 3 Brewmaster set ~8-9% of his M+ damage, "not terrible, not great", ranked 3rd of 6 tank sets. His other-tank reads (Blood best set, Guardian worst) are outside his scope and were not attributed. Sha latest advanced.
- Unseen, in-cycle videos left unseen (not queued), as the previous run did: raid/boss testing VODs and boss overviews (Obli XCWAXpPE-DI, Kalamazi x7, Bansherz, Tactyks, Dratnos mr7nIDQzak4 boss deep dive, Megasett/Clandon/Whispyr PTR streams, AutomaticJak vXBcbqDjKR0), gear (Dratnos RtKO8XFZCfk, AutomaticJak Y4EfMx5wAw4), Sha m1Dqe6rR5ig stream and uM-FdZPMkZI dungeon pool, PvP duels and Elite-set videos, WoW: Forever content (Dalaran Gaming HkNiznAp6lc, Supatease, Shindigg, Psybear), key runs. Candidates for a local yt-dlp sweep: Whispyr eqnGHrdkbnA/wYU48OUB5dM (PTR Assassination), Kalamazi ZAq5Rg_ehwc, Obli XCWAXpPE-DI. 0 metaNotes.

## 2026-12-05 (nightly, ~16:50 UTC) — 17 transcripts read; 7 takes (all "12.2 PTR"), 14 skipped; queue 17 -> 1

- Supadata verdict ok: all 17 queued videos fetched. Distilled 3: YoDaTV vDTOOiBnuE8 (Blood buff, Brewmaster buff, Protection Warrior buff; both brackets), Musguete vXMhQA3Hl38 (Outlaw buff, Subtlety buff; both), AutomaticJak KBPxTXoNwdg (Discipline raid buff, Discipline M+ mixed). All framed "12.2 PTR — …", superseding nothing (no earlier 12.2 PTR takes; live takes stay live).
- Transcript-verified skips (14): mostly 12.2 tier-set first looks whose reads are set design or set-versus-old-set, not spec-versus-spec (Nintern x2, Shadarek, VooDooSaurus, Jedith, Obli, NeekapHere, Kesslive, Dratnos tier sets), plus Dratnos patch-notes deep dive, Kalamazi Affliction overview and 4.7h raid-testing stream (he says he is not judging buffs/nerfs yet), Tactyks 4.3h raid stream.
- Tactyks MEsZYhW8rOw (tank winners/losers: Prot Warrior, Prot Paladin, Blood set winners; Vengeance set least favourite) skipped because the read has no raid lens and he is RAID SCOPE ONLY (Method M+ author). Flag for a human: worth recording if he gives a raid-scoped version.
- Scope note for a human: Dratnos k_wXUnQXscg (t=2746) makes a firm Protection Warrior call (Colossus single-target "huge tier") outside his registered Arms/Fury scope; not recorded.
- Discovery: 44/44 feeds HTTP 200. 445 unseen in-cycle (budget backlog, unchanged policy); of 56 since 12-03 queued only Sha hcUMawgtEmE (12.2 tank changes first impressions). Left unseen: boss/raid-testing footage and streams (Kalamazi, Bansherz, Whispyr, Tactyks, AutomaticJak, Megasett, Clandon), key runs (Shadarek), gear/trinket and BiS (Dratnos RtKO8XFZCfk, AutomaticJak), Obli raid boss run-through XCWAXpPE-DI, PvP and WoW: Forever.

## 2026-12-05 (local scheduled run, ~15:10 UTC) — queue 17 -> 17; 0 takes, 0 metaNotes

- One anonymous caption probe (Dratnos `k_wXUnQXscg`, first in the queue) drew HTTP 429 on the subtitle download, not retried: the caption flag still holds. The in-browser lane was NOT used: 17 queued 12.2 PTR videos is more than the "handful" that lane is scoped to (it ties volume to the owner's Google account), and the nightly's Supadata lane can take all 17 under its 25-per-run cap. Queue left intact for tonight's nightly; nothing distilled, skipped or marked seen. RSS feeds not re-polled here (the nightly polls them).

## 2026-12-04 (nightly, ~19:30 UTC) — 44/44 feeds; queue 0 -> 17; 0 takes, 0 metaNotes

- RSS 44/44 feeds HTTP 200. Supadata verdict ok, 0 requested (queue was empty; usage 4 counted + 1 uncertain in the 30-day window).
- 12.2 "Eclipse" PTR reaction wave since the 12-03 nightly. Queued 17 keyword-matching, in-scope analysis videos for transcript verification (each would frame as "12.2 PTR — …"): Dratnos k_wXUnQXscg (S3 patch notes deep dive), WjQkZUP3yLo (S3 tier sets); Kalamazi NuCFWAhRApo (Warlock nerfed, raid testing), 1_zJsLJAe84 (Affliction overhaul + tier sets); Jedith anDfUdDs66o; Nintern aEOgeEBPS50, OWuW0Z9N2xM; VooDooSaurus VPT0koz09pY; Shadarek u0mkFHVn2R8 (DH tier sets); Tactyks P5LtIg9w8ss, MEsZYhW8rOw (12.2 tank winners/losers — raid scope only, Method M+ firewall); YoDaTV vDTOOiBnuE8; Musguete vXMhQA3Hl38 (Outlaw); Obli CVIq0U182UY (DK sets); NeekapHere ssJufJsj4t0 (Ret sets); AutomaticJak KBPxTXoNwdg (12.2 healer nerf); Kesslive 6pVZEuNPKxU (Aug/Dev sets). Distil only within each creator's `specs` scope.
- Left unseen: raid-testing stream VODs (Clandon, Whispyr, Megasett, AutomaticJak, Tactyks day 2, MadSkillzzTV, Kalamazi per-boss clips, Sha, Shindigg, Bansherz, Critcake), PvP (Dalaran Gaming, Supatease, izen PvP sets), WoW: Forever, levelling streams, Sha's S3 dungeon pool.

## 2026-12-04 (local scheduled run, ~15:10 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- Queue empty. One anonymous caption probe (YoDaTV `9BR3k-WKhPg`) drew HTTP 429 on the subtitle download, not retried: the caption flag is still up (third day). No breadth sweep; nothing queued, nothing marked seen. RSS feeds not re-polled here (the nightly polls them).

## 2026-12-03 (local scheduled run, ~16:10 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS 44/44 feeds HTTP 200; 455 in-cycle videos sit outside the four seen lanes (the handed-forward backlog plus the 12.1.7 / 12.2 announcement wave).
- One anonymous caption probe (YoDaTV `9BR3k-WKhPg`, a 12.2 "Eclipse" preview) drew HTTP 429 on the subtitle download, not retried: the caption flag is still up, as on 12-02. No breadth sweep. The in-browser lane is queue-only and the queue is empty. Nothing queued, nothing marked seen.

## 2026-12-03 (nightly, ~13:00 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS 44/44 feeds HTTP 200. Supadata verdict ok, 0 requested (queue empty; usage 4 counted + 1 uncertain in the 30-day window).
- New uploads since the 12-02 runs: Talebound, WoW: Forever, PvP duels, stream VODs, 12.1.7 bug rants, S3 gearing/Fabled news (Obli a1MBho2wdos, Nintern dw9HIItILMA, YoDaTV 9BR3k-WKhPg). None expected to carry a spec-strength read; left unseen.
- Kalamazi ZAq5Rg_ehwc "12.2 PTR Is Here!" (description: "Raid Testing Tomorrow & Friday"): yt-dlp metadata says "This live event will begin in a few moments" -> no captions can exist; NOT queued, left UNSEEN per the live-stream rule so the VOD is judged once it exists (likely a 12.2 PTR read -> "12.2 PTR — …" framing).

## 2026-12-02 (local scheduled run, ~15:30 UTC) — queue 1 -> 0; 0 takes, 0 metaNotes

- The one queued video, Megasett `oq6IpaKsMFM` "talebound? raid testing with 2 day notice? no class changes?", is not a video yet: yt-dlp reports `live_status: is_upcoming`, no duration, "This live event will begin in a few moments". No captions can exist, which is what the nightly's Supadata HTTP 400 (review-required) was. Purged from `videos[]` per the live-stream rule and left UNSEEN, so the VOD is judged once it exists.
- One anonymous caption probe (Dratnos `CDVCEcNkrVg`, a 12.2 announcement video) drew HTTP 429 on the subtitle download, not retried: the caption flag is back (it was clear on 11-30). No breadth sweep; the 12.2 announcement wave stays unseen. The in-browser lane is queue-only and the queue is empty. Nothing queued.

## 2026-12-02 (nightly re-run, ~08:20 UTC) — 44/44 feeds; queue 2 -> 1; 0 takes, 0 metaNotes

- Supadata: 2 requested. mJJgyaX5Lsk (Shadarek, Ruby Life Pools Havoc 440k) fetched and read: single-boss whelp-funnel + potion-window technique in a high organised key, a fight/group artifact, not a spec read -> skipped[]. oq6IpaKsMFM (Megasett) review-required (HTTP 400, no auto retry) -> stays queued.
- New uploads since 04:30 (Talebound, WoW: Forever, PvP duels, stream VODs, 12.2/Season 3 gearing news from YoDaTV, Kalamazi, izen, Tactyks, Baze, Jak, Sha, Musguete, Dratnos): no spec-strength read expected from titles/descriptions; none queued, left unseen.

## 2026-12-02 (nightly re-run, ~04:30 UTC) — 44/44 feeds; queue 0 -> 2; 0 takes, 0 metaNotes

- RSS 44/44 feeds 200; no upload newer than the ~03:20 nightly's sweep. Supadata verdict ok, 0 requested. Queued two keyword-matching Midnight spec videos for transcript verification (titles alone cannot rule out a spec read): Shadarek mJJgyaX5Lsk "How Havoc Demon Hunter does 440k+ Boss DPS in Ruby Life Pools" (11-26), Megasett oq6IpaKsMFM "talebound? raid testing with 2 day notice? no class changes?" (12-01). Everything else from the earlier entry stays unseen (S3 gear news, WoW: Forever, PvP, stream VODs).

## 2026-12-02 (nightly, ~03:20 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS: 44/44 feeds 200. Supadata verdict ok, 0 requested (queue empty; 4 counted in 30-day window). New since the 11-30 nightly: a wave of Season 3 / 12.2 "Eclipse" announcement videos, all gear-and-systems news (Fabled gear, new stats, vault/M+ loot) by their titles and descriptions: YoDaTV 9BR3k-WKhPg, Kalamazi -tsbPfg2IHY, Musguete F2EpH9SBCuE, Dratnos CDVCEcNkrVg, izen 3yHY_n-i12I, Tactyks 5SZYxTwcFv0, Baze r4u3fKDJCAM, AutomaticJak sTZgKV3JK18, Sha Jh0NekRwrow, Critcake H0PXvbH8LMs, Megasett oq6IpaKsMFM ("no class changes?"). Blizzard's 12.2 overview carries no class tuning, and gear-level claims never mint takes, so none was queued. Also Maximum stream restreams (YRYFBPrz-1Y, CKT0vK05t54), Whispyr/Bansherz/Shindigg streams, Shadarek Omnium Folio guide, Supatease Forever/PvP shorts, Dalaran Gaming PvP duels. All left unseen; 0 queued. Revisit class-specific 12.2 PTR reads once the PTR opens 12-03.

## 2026-11-30 (nightly, ~23:45 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS: 44/44 feeds 200. Supadata verdict ok, 0 requested (queue empty; 4 counted in 30-day window). New since the local run: Bansherz and Shindigg streams, Dalaran Gaming PvP duels UUQAWAn0qy4 and WoW: Forever popularity OL-mdKlqi5k, Supatease Forever shorts, LBNinja7 tank stream, Psybear and MadSkillzzTV Forever streams, Sha Riverglades pickpocketing, NeekapHere Ret budget BiS Gr6W3b6iar0 (gear guide), AutomaticJak edaQprtIWMI "They're Sorry..." (no class/spec signal). None passes the nightly keyword filter as a spec read; all left unseen. 0 queued.

## 2026-11-30 (local scheduled run, ~15:00 UTC) — queue 1 -> 0; 0 takes, 0 metaNotes

- Drained the one queued video, Zorthas `H9_jQoOTRz8` "3 Class Changes I'm Expecting for Season 3" (11-29), with anonymous yt-dlp captions (the 11-29 429 did not recur). It is speculative Season 3 predictions (Arcane Prismatic Bolt bad-luck protection, an Augmentation rework or tier set, funnel nerfs to Assassination and Al'araji Havoc), not a read of the live meta and not a tier list, so it went to `skipped[]` with the reason; nothing for metaNotes[] or creator-predictions.json.


## Pruned 2026-12-08 (interactive session)

Entries older than the 2026-11-30 local scheduled run were removed here, per this file's own
"keep the newest ~20" rule: the file had reached **249,700 bytes** in a Windows checkout,
inside 13 KB of the Read tool's 262,144-byte gate. 156 entries -> 20.
The pruned range (the 2026-09-18 nightly to the 2026-11-29 nightly) was read in full for
durable lessons first, and the ones that lived nowhere else moved into SKILL.md in the same
commit, under "Lessons promoted from `log.md` (2026-12-08 prune)": WoW: Forever, descriptions
as triage only, scope at queue time, intra-spec comparisons, uncommentated key PoVs, the
runner's missing duration signal, fight artifacts in `takes[]`, baselines and reprises,
self-corrected reads, ASR boss names, spoken-only prediction panels, the `both` and metaNote
lenses, supersession by video date, the standing timedtext flag, and caption-loop stop
conditions. Four stale statements in SKILL.md were corrected with them (the caption lane's
browser and its own 429, the Supadata budget line, and where general creators' ids are kept).

Open flags for the owner that lived only in the pruned entries, none acted on:
- 2026-10-31: in a video Nintern says he now writes Method's Devourer Demon Hunter guide. His
  `community.json` credential does not say so, and whether that brings him under the
  tier-list-author firewall was not checked.
- 2026-09-19: several strong Dratnos reads outside his Arms/Fury scope were left unwritten,
  pending a decision to widen him.
- 2026-11-15: three older izen M+ pairs each carry two live metaNotes (Unholy 08-16 and
  10-16, Beast Mastery 08-29 and 09-22, Survival 08-29 and 09-23).
- 2026-10-28: two `both` Subtlety takes (Dalaran Gaming 10-24, Musguete 10-23) were retired
  by M+ takes, which also retired those creators' only raid-lens read.
- Prediction panels are scoped inconsistently: Dorki's 09-20 panel was limited to his
  registered tanks, while YoDaTV's 09-24 and 10-23 panels include specs outside his scope.
The rest was run narrative.

## Pruned 2026-09-30 (nightly)

Entries older than 2026-09-18 were removed here, per this file's own "keep the newest ~20"
rule: after tonight's entry the file had reached **256,179 bytes**, within 6 KB of the Read
tool's 262,144-byte gate — the exact failure the header describes, where a bare Read of this
log returns NOTHING. 59 entries -> 20. The pruned range was scanned for durable lessons first;
the one operational rule it held that lives nowhere else is carried forward verbatim below, and
the rest was run narrative postdating the 2026-08-15 promotion of the distillation rules into
SKILL.md.

- ⚠️ **MadSkillzzTV's `latest` is OWNER-PINNED and an agent edit of it is a no-op** (learned
  2026-09-05). His six class entries carry `managedBy: "overrides"`, so
  `apply-community-overrides.mjs` restores the owner text at every prebuild — writing a fresh
  distillation summary there silently reverted inside the same run. Dalaran Gaming is not
  override-managed and his five entries did take the new `latest`. Record the distillation in
  this log instead, and leave an override-managed `latest` alone.
