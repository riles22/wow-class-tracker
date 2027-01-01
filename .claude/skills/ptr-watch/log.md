# ptr-watch run log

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

- 2027-01-01 nightly (~18:35Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, v1; ptrNotes receipt success). sweep-news: Wowhead RSS/news index newest 2027-01-01: 384372 (January 2027 Trading Post rewards) and 384367 (Love is in the Air housing decor in 12.2), both read in full, no class tuning or set text. Blue tracker 3/30 and forum staff posts 4/20 since 12-22, all already logged or non-class. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier-list registration. 0 feed entries; no PTR build line written (nothing new in ptrNotes).
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged; only checkedAt copied from the receipt (18:31:08Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: 30 open, all PTR 12.2; checkedThrough 2026-12-22 already equals the newest feed entry, so no new post to compare. Writeups: no new cited writeup source; no spec.ptr edit. No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2027-01-01 (~15:09-15:15 UTC, local scheduled run) — no new build, hotfix round or tuning post

- Official ledger: the three live hotfix compilations (2336376, 2382684, 2437078) are identical, so only the check times moved; `check-official-notes --base=HEAD` passed. The 12.2 thread (2437748) still ends at post #11 of 2026-12-22, version 1, seven staff posts.
- `sweep-news`: the Wowhead RSS and index, the blue tracker (3 of 30) and the forum staff posts (4 of 20) all answered. New since the last run: 384372 (January Trading Post) and 384367 (holiday decor in 12.2), neither with class tuning. No PTR hotfix round, no live 12.1.7 tuning, no new hotfix compilation topic, no new 12.2 thread, no new tier set review. 0 feed entries.
- Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare. 30 stay open.
- Discord scan not due: the newest feed entry (2026-12-22) is older than the scanned-through date (2026-12-23).
- A 12.2 tier list did appear: Icy Veins' Season 3 Mythic+ list (refresh-tiers log).
- Coverage: 36 specs have no writeup, and Outlaw and Enhancement have no set review, as before. No text from a source tried to instruct this run.

## 2026-12-31T18:09:59.000Z — nightly agent notes

- 2026-12-31 nightly (~18:10Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, v1; ptrNotes receipt success). sweep-news: Wowhead RSS/news index newest 2026-12-30: 384365 (an AI 'raid prep' browser game for Mythic Xal'atath, general news) and 384361 (PvP Journey track rewards, PvP only), both read, no class tuning. Blue tracker 3/30 and forum staff posts 4/20 since 12-22, all already logged or non-class. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier-list registration. 0 feed entries; no PTR build line written (nothing new in ptrNotes).
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged; only checkedAt copied from the receipt (18:08:19Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: 30 open, all PTR 12.2; checkedThrough 2026-12-22 already equals the newest feed entry, so no new post to compare. Writeups: no new cited writeup source; no spec.ptr edit. No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-31 (~15:25-15:35 UTC, local scheduled run) — no new build, hotfix round or tuning post · two bugs filed from videos

- Official ledger: the three live hotfix compilations (2336376, 2382684, 2437078) are identical, so only the check times moved; `check-official-notes --base=HEAD` passed. The 12.2 thread (2437748) still ends at post #11 of 2026-12-22, version 1, seven staff posts.
- `sweep-news`: the Wowhead RSS and index, the blue tracker (3 of 30) and the forum staff posts (4 of 20) all answered. Newest items are 384365 and 384361 of 12-30, a browser game that copies a raid boss and the PvP rewards of 12.2: neither is class tuning. No PTR hotfix round, no live 12.1.7 tuning, no new hotfix compilation topic, no new 12.2 thread, no new tier set review. 0 feed entries.
- Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare. The two that the last run named for the Discord scan are now on file, each cited to the video: `ppal-s3-2set-echo-no-vanguard` (Awoo describes it plainly on 12-30; Sha had only suspected it on 12-29) and `disc-pets-atonement-no-falloff` (AutomaticJak, 12-30). 30 are open. The next Discord scan re-checks both.
- Discord scan not due: the newest feed entry (2026-12-22) is older than the scanned-through date (2026-12-23).
- Coverage: 36 specs have no writeup, and Outlaw and Enhancement have no set review, as before. No text from a source tried to instruct this run.

## 2026-12-30T18:02:10.000Z — nightly agent notes

- 2026-12-30 nightly (~18:03Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, v1; ptrNotes receipt success). sweep-news: Wowhead RSS/news index newest 2026-12-29 (384334, datamined battle pets, not class tuning); blue tracker 3/30 and forum staff posts 4/20 since 12-22, all already logged or non-class. The six Wowhead 12.2 tier-set reviews of 12-22 to 12-24 are already stored as ptrSetReview. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier-list registration. 0 feed entries; no PTR build line written (nothing new in ptrNotes).
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged; only checkedAt copied from the receipt (18:00:36Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so no post to compare. Writeups: no new cited writeup source; no spec.ptr edit. No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-30 (~15:07 UTC, local run) — no new build, hotfix round or tuning post

- Official ledger: the three live hotfix compilations (2336376, 2382684, 2437078) are identical, so only the check times moved; `check-official-notes --base=HEAD` passed. The 12.2 thread (2437748) still ends at post #11 of 2026-12-22, version 1, seven staff posts.
- `sweep-news`: the Wowhead RSS and index, the blue tracker (3 of 30) and the forum staff posts (4 of 20) all answered. Newest item 384334 of 12-29, a datamined list of battle pets. No PTR hotfix round, no live 12.1.7 tuning, no new hotfix compilation topic, no new 12.2 thread, no new tier set review (the last are 384345 and 384346 of 12-24, both on file). 0 feed entries.
- Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare. 28 stay open.
- Two bugs that creators describe and no saved bug entry comes from, for the next Discord scan to look for: Discipline's pets keep full Atonement healing at high Atonement counts, in raid only (AutomaticJak, 12-30), and Protection Paladin may get no Vanguard procs during Sentinel (Sha, 12-29, who is not sure).
- Discord scan not due: the newest feed entry (2026-12-22) is older than the scanned-through date (2026-12-23).
- Coverage unchanged: 36 specs have no writeup, and Outlaw and Enhancement have no set review. No text from a source tried to instruct this run.

## 2026-12-29T18:20:01.000Z — nightly agent notes

- 2026-12-29 nightly (~18:20Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, v1; ptrNotes receipt success). sweep-news: Wowhead RSS/news index newest 2026-12-28 (384332, a datamined Delve set item, not class tuning, not official); blue tracker 3/30 and forum staff posts 4/20 since 12-22, all already logged or non-class. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier-list registration. 0 feed entries; no PTR build line written (nothing new in ptrNotes).
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged; only checkedAt copied from the receipt (18:18:46Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so no post to compare (28 open 12.2 PTR bugs). Writeups: no new cited writeup source; no spec.ptr edit. No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-29 (~15:06-15:15 UTC, local scheduled run) — no new build, hotfix round or tuning post

- Official ledger: the three live hotfix compilations (2336376, 2382684, 2437078) are identical, so only the check times moved; `check-official-notes --base=HEAD` passed. The 12.2 thread (2437748) still ends at post #11 of 2026-12-22, version 1, seven staff posts.
- `sweep-news`: the Wowhead RSS and index, the blue tracker (3 of 30) and the forum staff posts (4 of 20) all answered. The newest item is still 384332 of 12-28, a datamined Delve set item. No PTR hotfix round, no live 12.1.7 tuning, no new hotfix compilation topic, no new 12.2 thread. 0 feed entries.
- Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare. 28 stay open.
- Discord scan not due: the newest feed entry (2026-12-22) is older than the scanned-through date (2026-12-23).
- Coverage unchanged: 36 specs have no writeup, and Outlaw and Enhancement have no set review. No text from a source tried to instruct this run.

## 2026-12-29 (~00:43-01:00 UTC, local run started by hand) — no new build, hotfix round or tuning post · Restoration Shaman's writeup marked where post 11 overtook it

- Official ledger: the three live hotfix compilations are unchanged, only the check times moved; `check-official-notes` passed. The 12.2 thread (2437748) still ends at post #11 of 12-22, version 1.
- `sweep-news`: Wowhead RSS and index, newest 12-28 (384332, a datamined Delve item); blue tracker 3 of 30 and forum staff posts 4 of 20 since 12-22, all logged or without class content. No PTR hotfix round, no live 12.1.7 tuning, no new hotfix compilation, no 12.2 or Season 3 tier list. 0 feed entries.
- **Restoration Shaman's writeup (Driptinus, 12-04) described a set that no longer exists.** Its set text gave the December 10 increase as current, although post #10 reverted it and post #11 cut the bonus by 33%, and it still named Nature's Swiftness as the release. The 2-set and 4-set text now carry dated notes, `watch` names Unleash Life, and one line was added to `changes[]`. Verdict, source and date are untouched. Missed by the 12-23 run that logged post #11.
- Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare. Discord scan not due: no feed entry on or after 2026-12-23.

## 2026-12-28T21:10:42.000Z — nightly agent notes

- 2026-12-28 nightly (~21:12Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, v1; ptrNotes receipt success). sweep-news (exit 0): Wowhead RSS/news index newest 2026-12-28 (384332, a datamined Delve set item labelled 13.0, not class tuning and not official, so no entry); blue tracker 3/30 and forum staff posts 4/20 since 12-22, all already logged or non-class. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier-list registration. 0 feed entries; no PTR build line written (nothing new in ptrNotes).
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged in sections and hashes; only checkedAt copied from the receipt (21:08:40Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so no post to compare (28 open 12.2 PTR bugs). Writeups: the Wowhead set reviews in the sweep are all on file as ptrSetReview; no new cited writeup source; no spec.ptr edit. No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-28 (~15:54-16:00 UTC, local scheduled run) — no new build, hotfix round or tuning post

- 12.2 thread 2437748 still ends at #11 (2026-12-22, v1), seven staff posts, all versions as logged. Wowhead RSS, the news index, the blue tracker and the forum staff feed all answered and show no new PTR build, hotfix round, live class tuning, compilation topic or 12.2 thread. 0 feed entries. The one new Wowhead item, 384332 (12-28), is a datamined, unfinished Delves item set with "13.0" in its name: no class content.
- Official ledger: the three live hotfix sources are identical, so only `checkedAt` moved (0 unresolved; `check-official-notes.mjs --base=HEAD` passes). Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare; 28 stay open.
- Discord scan not due: the newest feed entry (2026-12-22) is older than the last scan (scanned through 2026-12-23).
- Coverage: no writeup 36 of 40, no set review 2 (Outlaw, Enhancement), no raid take 23, no M+ take 15.

## 2026-12-27T17:08:57.000Z — nightly agent notes

- 2026-12-27 nightly (~17:09Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, v1; ptrNotes receipt success). sweep-news (exit 0): Wowhead RSS/news index newest 2026-12-25 (384314, Blood Elf cosmetic); blue tracker 3/30 and forum staff posts 4/20 since 12-22 (#11, Season 3 dungeon-testing feedback, 'Season 3 Ends on January 4', the 12-21 hotfix post), all already logged or non-class. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier-list registration. 0 feed entries; no PTR build line written (nothing new in ptrNotes).
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged in sections and hashes; only checkedAt copied from the receipt (17:06:54Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so no post to compare (28 open 12.2 PTR bugs). Writeups: no new cited source; no spec.ptr edit. No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-27 (~15:25-15:40 UTC, local scheduled run) — no new build, hotfix round or tuning post

- 12.2 thread 2437748 still ends at #11 (2026-12-22, v1), seven staff posts, all versions as logged. Wowhead RSS, the news index, the blue tracker and the forum staff feed all answered and show no new PTR build, hotfix round, live class tuning, compilation topic or 12.2 thread. 0 feed entries. Nothing on Wowhead is newer than 384314 (12-25, a Blood Elf cosmetic).
- Official ledger: the three live hotfix sources are identical, so only `checkedAt` moved (0 unresolved; `check-official-notes.mjs --base=HEAD` passes). Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare; 28 stay open.
- Discord scan not due: the newest feed entry (2026-12-22) is older than the last scan (scanned through 2026-12-23).
- Coverage: no writeup 36 of 40, no set review 2 (Outlaw, Enhancement), no raid take 23, no M+ take 15.

## 2026-12-26T16:41:21.000Z — nightly agent notes

- 2026-12-26 nightly (second run, ~16:41Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, v1; ptrNotes receipt success). sweep-news (exit 0): Wowhead RSS/news index newest 2026-12-25 (384314, Blood Elf cosmetic), the 12-22 to 12-24 Wowhead 12.2 tier-set reviews already landed as ptrSetReview; blue tracker 3/30 and forum staff posts 4/20 since 12-22 (#11, Season 3 dungeon-testing feedback, 'Season 3 Ends on January 4', the 12-21 hotfix post) all already logged or non-class. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier list. 0 feed entries.
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged in sections and hashes; only checkedAt copied from the receipt (16:40:11Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so there was no post to compare. Writeups: no new source; coverage unchanged (36 of 40 without a writeup; set reviews missing for Outlaw Rogue and Enhancement Shaman). No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-26 (~15:05-15:35 UTC, local scheduled run) — no new build, hotfix round or tuning post

- 12.2 thread 2437748 still ends at #11 (2026-12-22, v1), seven staff posts, all versions as logged. Wowhead RSS, the news index, the blue tracker and the forum staff feed show no new PTR build, hotfix round, live class tuning, compilation topic or 12.2 thread. 0 feed entries. Nothing on Wowhead is newer than 384314 (12-25, a Blood Elf cosmetic).
- Official ledger: the three live hotfix sources are identical, so only `checkedAt` moved (0 unresolved; `check-official-notes.mjs --base=HEAD` passes). Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare; 28 stay open.
- Discord scan not due: the newest feed entry (2026-12-22) is older than the last scan (scanned through 2026-12-23).
- Icy Veins' Season 3 Mythic+ list is still the old Season 2 PTR page (page date 2026-08-09): nothing to load.

## 2026-12-26T13:35:35.000Z — nightly agent notes

- 2026-12-26 nightly (~13:35Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, versions 4/1/1/3/1/1/1, all logged; ptrNotes receipt success). sweep-news (exit 0): Wowhead RSS and news index have nothing after 12-25 (newest 384314, a Blood Elf cosmetic); blue tracker and forum staff posts since 12-22 are #11, the Season 3 dungeon-testing feedback topic and the 12-21 hotfix post, all already logged or non-class. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier list. 0 feed entries.
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged in sections and hashes; only checkedAt copied from the receipt (13:32:48Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so there was no post to compare; 28 stay open. Writeups: no new source; coverage unchanged (36 of 40 without a writeup; set reviews missing for Outlaw Rogue and Enhancement Shaman). No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-25T17:27:23.000Z — nightly agent notes

- 2026-12-25 nightly (~17:30Z): 12.2 thread 2437748 unchanged (7 staff posts, highest #11 of 2026-12-22, versions 4/1/1/3/1/1/1, all logged; ptrNotes receipt success). sweep-news (exit 0): Wowhead RSS and news index list 3 items since 12-24, a Blood Elf cosmetic (384314) and the Prot Paladin (384346) and Guardian (384345) set reviews, both already in ptrSetReview; blue tracker and forum staff feed 0 new. No development-notes post, PTR hotfix round, live 12.1.7 class tuning, new Midnight hotfix compilation topic, new 12.2 thread or 12.2/Season 3 tier list. 0 feed entries.
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 unchanged in sections and hashes; only checkedAt copied from the receipt (17:24:33Z) via compare-official-notes --install. 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so there was no post to compare; 28 stay open. Writeups: no new source; coverage unchanged (36 of 40 without a writeup; set reviews missing for Outlaw Rogue and Enhancement Shaman). Sha's video names the post 11 Ravager/Tough as Nails buffs, already logged. Dalaran Gaming says in passing that 12.2's release was pushed back: an unverified creator remark, not acted on (PHASE_FLIP_DUE is an owner date). No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-25 (~15:05-15:25 UTC, local scheduled run) — no new build, hotfix round or tuning post

- 12.2 thread 2437748 still ends at #11 (2026-12-22, v1), seven staff posts, all versions as logged. Wowhead RSS, the news index, the blue tracker and the forum staff feed show no new PTR build, hotfix round, live class tuning, compilation topic or 12.2 thread. 0 feed entries. The one article since yesterday (384314) is a Blood Elf cosmetic.
- Official ledger: the three live hotfix sources are identical, so only `checkedAt` moved (0 unresolved; `check-official-notes.mjs --base=HEAD` passes). Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare; 28 stay open.
- Coverage is unchanged: no writeup 36 of 40, no set review 2 (Outlaw, Enhancement), no raid take 27, no M+ take 21.
- discord-scan was not due: it is scanned through 2026-12-23 and no feed entry is dated on or after that.

## 2026-12-24 (~21:40-21:50 UTC, second local run, started by hand) — nothing new to log; one set review

- 12.2 thread 2437748 still ends at #11 (2026-12-22, v1), seven staff posts, all versions as logged. Wowhead RSS, the news index, the blue tracker and the forum staff feed show no new PTR build, hotfix round, live class tuning, compilation topic or 12.2 thread. 0 feed entries.
- Official ledger: the three live hotfix sources are identical, so only `checkedAt` moved (0 unresolved; `check-official-notes.mjs --base=HEAD` passes). Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry, so there was no post to compare.
- **Set review, Protection Paladin:** Pumps on Wowhead (384346, 2026-12-24) replaces the 12-04 forum remark by Etros. It describes the set as it stands in the feed. It judges the set only, so no writeup.
- Coverage: no writeup 36 of 40; no set review 2 (Outlaw, Enhancement). discord-scan was not due: it is scanned through 2026-12-23 and no feed entry is dated on or after that.
- First run on the new scripts (`sweep-news`, `compare-official-notes`): both worked as written.

## 2026-12-24T17:29:15.000Z — nightly agent notes

- 2026-12-24 nightly (~17:30Z): 12.2 thread 2437748 unchanged (posts_count 7, highest #11 of 2026-12-22, already logged; versions 4/1/1/3/1/1/1 match the saved ptrNotes copy, receipt success). Wowhead RSS (40 items, top news=384345, the Guardian set review the local run already recorded), news index, blue tracker and the forum staff feed: no new development-notes post, no PTR hotfix round, no live 12.1.7 class tuning, no new Midnight hotfix compilation topic, no new 12.2 thread, no 12.2 or Season 3 tier list. 0 feed entries.
- Official ledger: live-hotfixes v56, live-hotfixes-1215 v24, live-hotfixes-1217 v15 identical in sections, hashes and resolutions; only each source's checkedAt copied from the receipt (17:28:08Z). 0 unresolved; check-official-notes --base=HEAD OK.
- Known bugs: checkedThrough 2026-12-22 already equals the newest feed entry, so no entry to compare. Writeups: no new source; coverage 36 of 40 without a writeup, set reviews missing for Outlaw Rogue and Enhancement Shaman. Class Discords are local-run only. A Petko stream title (DKs, Sub Rogue, Arms nerfed) matched post 11 lines already logged, not a new post. No source text tried to instruct this run.
- Results: blizzard-ptr success.

## 2026-12-24 (~15:00-15:45 UTC, local scheduled run) — no new build, hotfix round or tuning post; one set review

- 12.2 thread 2437748 still ends at #11 (2026-12-22, v1); every saved post version is unchanged. Wowhead RSS, the news index, the blue tracker and the forum staff feed show no new PTR build, hotfix round, live class tuning, compilation topic or 12.2 thread. 0 feed entries.
- Official ledger: the three live hotfix sources are identical, so only `checkedAt` moved (0 unresolved; `check-official-notes.mjs --base=HEAD` passes). Known bugs: `checkedThrough` 2026-12-22 already equals the newest feed entry.
- **Set review, Guardian Druid:** Pumps on Wowhead (384345, 2026-12-24) replaces Gumble's 12-11 forum remark. The article was written against the set as first posted (20% Maul damage, no Wild Guardian link). Post 11 had already raised it, so the summary says so and lists what changed. No writeup from it: it judges the set only.
- Five more set reviews came from two creator videos (see the watch-creators log). Coverage now: no writeup 36 of 40, no set review 2 (Outlaw, Enhancement), no raid take 27, no M+ take 23.
- discord-scan was not due: it is scanned through 2026-12-23 and no feed entry is dated on or after that.

## 2026-12-23T17:35:11.000Z — nightly agent notes

- 2026-12-23 nightly (~17:36Z): 12.2 thread 2437748 unchanged since the local run (posts_count 7, highest #11 of 2026-12-22, already logged; versions 4/1/1/3/1/1/1 match the saved ptrNotes copy, receipt success). Wowhead RSS (40 items, top news=384339), news index, blue tracker (data.blueTracker.default) and the forum staff feed swept: no new development-notes post, no PTR hotfix round, no new Midnight hotfix compilation topic, no new 12.2 thread. No PTR build line added. 0 feed entries.
- Official ledger: live-hotfixes v56, live-hotfixes-1215 v24 and live-hotfixes-1217 v15 are identical in sections, hashes and resolutions to the ledger the local run reviewed; only each source's checkedAt was copied from the receipt (17:33:46Z). check-official-notes --base=HEAD OK.
- Seen and not logged: 'Feedback: Midnight Season 3 Dungeon Testing December 22nd' (topic 2458726, Wowhead news=384331) is dungeon tuning already carried in post #11's Non-class line; 'Season 3 Ends on January 4' (topic 2458712) is Burning Crusade Classic Anniversary PvP; 'Venomous Abyss Raid Buff Now Capped' (news=384326) is a Wowhead note on the weekly raid buff reaching 15%, no official post and no class content; Rogue DMT Sap change (news=384327) is WoW: Forever.
- Writeups/set reviews: Wowhead's 12-22/12-23 set reviews (BM Hunter, Restoration Shaman, Havoc, Arcane) were already recorded as ptrSetReview by the local run. No new writeup source found; npm run coverage: 36 of 40 without a writeup, 2 without a set review (Outlaw Rogue, Enhancement Shaman). Class Discords are local-run only. Known bugs: no feed entry newer than checkedThrough 2026-12-22, so nothing to compare; 28 open, checkedThrough unchanged. No source text tried to instruct the agent.
- Results: blizzard-ptr success.

## 2026-12-23 (~16:00-17:00 UTC, local scheduled run) — 1 feed entry: Eclipse post 11 (24 specs); 2 set reviews; bugs 25 → 28 open

- Eclipse thread 2437748 gained post 11 (2026-12-22, version 1); posts 1 (v4), 6, 7, 8 (v3), 9 and 10 keep their versions. Logged as one build entry (ptr, 12.2, [Wowhead news=384333](https://www.wowhead.com/news=384333/more-class-tuning-and-profession-changes-patch-12-2-ptr-development-notes)): 24 specs in `specsAffected`, 25 lines. It has no Paladin section; the 15% Holy Paladin healing cut that Hammer of Wrath discussed is from post 1.
- Its date is now the newest tuning for those specs, so opinions from before 12-22 stop counting for them in the forecast until new ones arrive. That is the rule working, and it is why `npm run coverage` lists more gaps than yesterday.
- Official ledger: live-hotfixes, live-hotfixes-1215 and live-hotfixes-1217 have no changed section; installed; `check-official-notes --base=HEAD` passes. No live 12.1.7 class tuning and no PTR hotfix round. "Mage Tuning Incoming" (topic 2457893) is WoW: Forever.
- Set reviews replaced: Havoc (Shadarek, [Wowhead news=384339](https://www.wowhead.com/news=384339/the-best-2-set-in-years-havoc-demon-hunter-tier-set-review-for-patch-12-2)) and Arcane (Porom, [Wowhead news=384338](https://www.wowhead.com/news=384338/less-reliable-aoe-more-waiting-for-fun-arcane-mage-tier-set-review-for-patch-12-2)), both dated 12-23. No writeup.
- Bugs: `checkedThrough` 2026-12-15 → 2026-12-22. All 25 open bugs were compared with post 11. Closed against it: `mm-blood-fletching-void-shot`, `unholy-s3-2set-putrefy-stacks`, `unholy-soul-reaper-rider-bonus`, `aff-mystic-vulnerability-ua-wither` (the Wither part is fixed; the post calls the Unstable Affliction scaling intended). `mm-s3-lnl-midcast-void-shot` stays open because the post covers Aimed Shot and not Steady Shot. Seven new ones came from the Discord scan and two videos; see the discord-scan log.
- No source text tried to instruct this run except one Discord question addressed to an AI by name, which was not acted on.

## 2026-12-22T17:43:15.000Z — nightly agent notes

- 2026-12-22 nightly (2nd, ~17:43Z): 12.2 thread 2437748 unchanged (highest post #10, 2026-12-15, already logged; versions 4/1/1/3/1/1); ptrNotes receipt success. Wowhead RSS (40 items, top news=384325), news search ('12.2 changes', 'Patch 12.2 PTR class') and the forum staff feed swept: no new 12.2 development-notes post, no PTR hotfix round, no new Midnight hotfix compilation topic, no new 12.2 thread. No PTR build line added.
- Official ledger: live-hotfixes v56, live-hotfixes-1215 v24 and live-hotfixes-1217 v15 (December 21 block: Housing, Items, Talebound, no Classes section) are identical in sections and hashes to the ledger reviewed at 15:07Z; only each source's checkedAt was copied from the receipt. check-official-notes OK.
- Not logged: Kaivax 'Mage Tuning Incoming - December 22' (topic 2457893, 2026-12-21) is forum category 347 and Wowhead's mirror (news=384317) says WoW: Forever, so it is Forever material and stays out of the feed.
- ptrSetReview: Beast Mastery Hunter replaced by Wowhead news=384324 (Tarlo, 2026-12-22), newer than Yanix's 2026-12-16 review; checked against posts #6/#8/#9 set tuning. No new spec writeup source found (34 of 40 still without a counting writeup per npm run coverage; class Discords are local-run only). Known bugs: no feed entry newer than checkedThrough 2026-12-15, so nothing to compare; checkedThrough unchanged. No source text tried to instruct the agent.
- Results: blizzard-ptr success.

## 2026-12-22 (~15:10 UTC, local scheduled run) — 0 feed entries; Restoration Shaman set review replaced

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. The 12.1.7 compilation is at version 15 (edited 12-22 01:11 UTC); its December 21 block is housing, items and Talebound, with no class change.
- Eclipse thread 2437748 still ends at post 10 (12-15, version 1); posts 1 (v4), 6, 7, 8 (v3) and 9 keep their versions. Wowhead RSS (40 items), the news index (top id 384322), the blue tracker and the forum staff-post feed: no 12.2 PTR build, PTR hotfix round or live class tuning. "Mage Tuning Incoming - December 22" (topic 2457893) is WoW: Forever.
- Set review: [Harrek's Restoration Shaman review](https://www.wowhead.com/news=384322/a-very-strong-throwback-restoration-shaman-tier-set-review-for-patch-12-2) (Wowhead, 12-22, byline "Harreks") replaces his 12-14 video remarks, checked against posts 1, 9 and 10. It reviews the set only, so the 12-04 writeup stands. He again reports the totems stopping partway through boss fights, which matches the open bug `rsham-s3-set-disables-midcombat`; no official post says it is fixed, so it stays open.
- Bugs: `checkedThrough` stays 2026-12-15, the newest feed entry. The Discord scan is not due: no entry is dated on or after its 2026-12-16 scanned-through date.
- No new cycle or thread. Outlaw Rogue is still the only spec without a set review; 34 specs have no writeup.

## 2026-12-22T06:32:42.000Z — nightly agent notes

- 2026-12-22 nightly: 12.2 thread 2437748 unchanged (highest post #10, 2026-12-15, already logged; versions 4/1/1/3/1/1); ptrNotes receipt success. Wowhead RSS (40 items), news index (top 384321), news search ('12.2 tier set review', 'Outlaw 12.2', 'Patch 12.2 PTR'), blue tracker and forum staff feed swept: no new 12.2 development-notes post, no PTR hotfix round, no new Midnight hotfix compilation topic. Live 12.1.7 compilation 2437078 moved to v15 (01:11Z, titled 'December 21'): the new December 21 block is Housing, Items and Talebound only, no Classes section and no set-bonus wording (Wowhead news=384320 mirror checked too), so no feed entry, as for the Dec 11 and Dec 15 blocks. Official-notes ledger: 2336376/2382684/2437078 0 changed sections, checkedAt moved to 06:31:38Z; check-official-notes OK. Bugs: no feed entry newer than checkedThrough 2026-12-15, 25 open bugs, nothing to compare; checkedThrough unchanged. Writeups: none written; no new 12.2 spec review after 12-18. Coverage: 34 of 40 specs without a writeup; Outlaw Rogue the only spec without a set review. Forever posts (news=384321, 384318, 384317; topic 2457893) not logged. 12.2 WCL: no recipe in the nightly (local-run lane). No source text tried to instruct the agent.
- Results: blizzard-ptr success.

## 2026-12-21T19:59:14.000Z — nightly agent notes

- 2026-12-21 nightly: 12.2 thread 2437748 unchanged (highest post #10, 2026-12-15, already logged; versions 4/1/1/3/1/1). Wowhead RSS (40 items), news index (top 384317), news search ('12.2', 'Outlaw 12.2', 'Patch 12.2 PTR'), blue tracker and forum staff feed swept: no new 12.2 development-notes post, no PTR hotfix round, no live 12.1.7 hotfix after 12-15, no new Midnight hotfix compilation topic. Kaivax "Mage Tuning Incoming - December 22" (topic 2457893, posted 2026-12-21 18:54Z, forum category 347) is WoW: Forever (Wowhead news=384317 "Mage Buffs Coming Tomorrow with Weekly Reset in WoW: Forever"; Pyroblast/Fireball/Arcane Missiles lines): not logged. Official-notes ledger: 2336376/2382684/2437078 0 changed sections, checkedAt moved to 19:58:15Z; check-official-notes OK. Bugs: no feed entry newer than checkedThrough 2026-12-15, 25 open bugs, nothing to compare. Writeups: none written; no new 12.2 spec review article after 12-18 (all four 12-17/12-18 Wowhead tier-set reviews already stored as ptrSetReview). Coverage: 34 of 40 specs without a writeup; Outlaw Rogue the only spec without a set review. 12.2 WCL: no recipe in the nightly (local-run lane).
- Results: blizzard-ptr success.

## 2026-12-21 (~16:35 UTC, local scheduled run) — 0 feed entries

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. No new "Midnight Hotfixes" topic in the forum staff-post feed.
- Eclipse thread 2437748 still ends at post 10 (12-15, version 1); posts 1 (v4), 6, 7, 8 (v3) and 9 keep their versions. Wowhead RSS (40 items) since 12-19: Forever tokens, 12.2 potions and Vantus recipes, the weekly reset show, 12.2 decor endeavors and the Astalor nemesis preview; no 12.2 PTR build, PTR hotfix round or live class tuning. Newest staff posts are WoW: Forever, a campfire-buff reply and the 12-16 raid lockout reply.
- Bugs: `checkedThrough` stays 2026-12-15, the newest feed entry. The Discord scan is not due: no entry is dated on or after its 2026-12-16 scanned-through date.
- No new cycle or thread. WCL PTR testing is in the refresh-metrics log.

## 2026-12-20 (~17:05 UTC, local scheduled run) — 0 feed entries

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. No new "Midnight Hotfixes" topic.
- Eclipse thread 2437748 still ends at post 10 (12-15, version 1); posts 1 (v4), 6, 7, 8 (v3) and 9 keep their versions. Wowhead RSS (40 items), the news index (top id 384308), the blue tracker and the forum staff-post feed: no 12.2 PTR build, PTR hotfix round or live class tuning since post 10. New staff posts are all WoW: Forever or Classic; new 12.2 articles are decor, a nemesis boss and cosmetics.
- No new set review or per-spec 12.2 writeup source. Outlaw Rogue is still the only spec without a set review; 34 specs have no writeup.
- Bugs: `checkedThrough` stays 2026-12-15, the newest feed entry; nothing newer to compare the open bugs with. The Discord scan is not due: no entry is dated on or after its 2026-12-16 scanned-through date.
- No new cycle or thread. WCL PTR testing is in the refresh-metrics log.

## 2026-12-20T15:51:47.000Z — nightly agent notes

- 2026-12-20 nightly: 12.2 thread 2437748 unchanged (highest post #10, 2026-12-15, already logged; versions 4/1/1/3/1/1). Wowhead RSS, news index, news search ('12.2 PTR', 'hotfixes'), blue tracker and forum staff feed swept: no new 12.2 development-notes post, no PTR hotfix round, no live 12.1.7 hotfix after 12-15, no new Midnight hotfix compilation topic. Official-notes ledger: 2336376/2382684/2437078 unchanged sections, 0 unresolved, checkedAt moved to 2026-12-20T15:50:39Z. Feed entries added: 0. Known bugs: no feed entry newer than checkedThrough 2026-12-15 (25 open), nothing to compare. RSS 12.2 tier-set reviews (Prot Warrior, Elemental, Windwalker, Balance, Mistweaver, Vengeance) already recorded as ptrSetReview. Coverage: 34 of 40 specs still have no 12.2 writeup; no cited 12.2 writeup source found this run. No 12.2 tier list registered or reported. WCL 12.2: none written (probe-only).
- Results: blizzard-ptr success.

## 2026-12-19T15:38:58.000Z — nightly agent notes

- 2026-12-19 nightly: Official ledger live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) identical to the stored ledger except check times; installed; check-official-notes --base=HEAD passes. No new "Midnight Hotfixes" topic in the blue tracker or the forum staff feed.
- Eclipse thread 2437748 still ends at post 10 (12-15); posts 1 (v4), 6, 7, 8 (v3), 9 and 10 keep their versions. Wowhead RSS (40 items), news index (top id 384175) and blue tracker: no 12.2 PTR build, PTR hotfix round or live 12.1.7 tuning. New 12.2 items are non-class (Astalor nemesis boss preview, Blood Elf eye customization, housing levels). No new thread, no new cycle. 0 feed entries.
- Set reviews: every Wowhead 12.2 tier set review in the RSS window (Vengeance, Mistweaver, Balance, Windwalker, Elemental, Protection Warrior) is already stored. Coverage: 34 of 40 specs without a writeup, Outlaw Rogue the only spec without a set review; no cited 12.2 writeup source surfaced this run.
- Bugs: no feed entry newer than checkedThrough 2026-12-15, so the 25 open bugs had nothing new to compare against; checkedThrough unchanged.
- Results: blizzard-ptr success.

## 2026-12-19 (~15:12 UTC, local scheduled run) — 0 feed entries; Protection Warrior set review added

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. No new "Midnight Hotfixes" topic.
- Eclipse thread 2437748 still ends at post 10 (12-15, version 1); posts 1 (v4), 6, 7, 8 (v3) and 9 keep their versions. Wowhead RSS (40 items), the news index (top id 384308), the blue tracker and the forum staff-post feed: no 12.2 PTR build, PTR hotfix round or live class tuning since post 10. New staff posts are all WoW: Forever.
- Set review: [Reholy's Protection Warrior review](https://www.wowhead.com/news=384292/a-step-in-the-right-direction-protection-warrior-tier-set-review-for-patch-12-2) (Wowhead, 12-18), checked against post 1's set text. It reviews the set only, so Nimchip's writeup stands. It also says Void Eruption was missing from damage meters and has been fixed; no official post says so, and no stored bug covers it.
- Bugs: `checkedThrough` stays 2026-12-15, the newest feed entry. The Discord scan is not due: no entry is dated on or after its 2026-12-16 scanned-through date.
- No new cycle or thread. Outlaw Rogue is still the only spec without a set review; 34 specs have no writeup.

## 2026-12-18T16:32:29.000Z — nightly agent notes

- 2026-12-18 nightly (~16:33Z) — 0 feed entries. Channels: 12.2 thread 2437748 JSON (posts_count 6, highest 10, nothing after #10; versions unchanged), Wowhead RSS (40 items), news index, news search ('12.2 PTR', 'Patch 12.2', 'Season 3', sorted by date), blue tracker (50 entries) and forum blizzard-tracker staff feed. No new development-notes post, no 12.2 PTR hotfix round, no live 12.1.7 class tuning since the 12-15 compilation block. Newest staff items are WoW: Forever (2403040 hotfixes, 2453136 Forever 1.60.2 PTR notes) and a raid-lockout reply. No new 'Midnight Hotfixes' compilation topic. No new forecast cycle (12.2 stays the open one).
- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) identical to the stored ledger except checkedAt (moved to 2026-12-18T16:31:12.036Z); check-official-notes --base=HEAD passes.
- Set review: Elemental Shaman ptrSetReview replaced with Wowhead news=384293 (HawkCorrigan, 2026-12-18, 'Boring, Uninspired, and Just Plain Weak'); the 12-03 Gistwiki forum read was older. Checked against post #1's set text and post #8's tooltip fix: consistent. No new spec writeup material found (34 of 40 specs still without one; Outlaw Rogue still without a set review). No era-gated 12.2 tier list seen.
- Bugs: no feed entry newer than checkedThrough 2026-12-15, so nothing to compare; 25 open bugs unchanged. WCL 12.2 PTR zones: not touched (probe-only, local browser lane).
- Report: Wowhead news=384222 (2026-12-14) says Patch 12.2 is delayed past the eight-week cadence; PHASE_FLIP_DUE is an owner decision.
- Results: blizzard-ptr success.

## 2026-12-18 (~15:40 UTC, local scheduled run) — 0 feed entries

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. No new "Midnight Hotfixes" topic.
- Eclipse thread 2437748 still ends at post 10 (12-15, version 1); posts 1 (v4), 6, 7, 8 (v3) and 9 keep their versions. Wowhead RSS (40 items), the news index (top id 384290) and the forum staff-post feed: no 12.2 PTR build, PTR hotfix round or live class tuning since post 10. New items are WoW: Forever hotfixes and raid changes, shop news and a podcast.
- For a person: [Wowhead's recap of Season 2 rewards being removed](https://www.wowhead.com/news=384280/midnight-season-2-achievements-and-rewards-being-removed-soon) (12-17) says Season 3 is "approaching soon"; the part read gives no date. `PHASE_FLIP_DUE` is an owner decision.
- No new set review or per-spec 12.2 writeup source. Outlaw Rogue is still the only spec without a set review; 34 specs have no writeup.
- Bugs: `checkedThrough` stays 2026-12-15, the newest feed entry; nothing newer to compare the 25 open bugs with. The Discord scan is not due: no entry is dated on or after its 2026-12-16 scanned-through date.
- No new cycle or thread. WCL PTR testing is in the refresh-metrics log.

## 2026-12-17T16:57:35.000Z — nightly agent notes

- 2026-12-17 nightly (startedAt 16:57Z): 12.2 thread 2437748 JSON read, posts_count 6, highest 10; no post after #10 (2026-12-15, already logged); #1 v4, #6 v1, #7 v1, #8 v3, #9 v1, #10 v1 unchanged. No new development-notes topic.
- Wowhead RSS 200 (40 items) and news index 200 (top id 384275): no 12.2 PTR build, PTR hotfix round or live 12.1.7 class tuning since #10. New: "Good, but Could be Better: Windwalker Monk Patch 12.2 Tier Set Review" (news=384275, Babylonius, 12-17) checked against post #1's Season 3 set text (no later change) and stored as Windwalker ptrSetReview (set-only article, no writeup). Outlaw Rogue is the only spec without a set review. Hyjal Summit / Barrow Deeps items (384273, 384276) are WoW: Forever.
- Forum staff-post feed 200: Radiant Screams play-with-the-blues #4 (12-16, no tuning), a raid-lockout reply, Forever topics, and the already-ledgered 12.1.7 compilation 2437078 #51. No new Midnight hotfix compilation topic.
- Official ledger: all three compilations (2336376 v56, 2382684 v24, 2437078 v13) unchanged in body and sections; only checkedAt moved to the 16:56Z receipt; check-official-notes passed with no unresolved section.
- Bugs: no feed entry newer than checkedThrough 2026-12-15; 25 open bugs, nothing to compare; checkedThrough stays 2026-12-15. Coverage: 34 specs without a 12.2 writeup; no cited per-spec 12.2 review appeared; class Discords are local-only.
- WCL 12.2 stays probe-only; no 12.2 PTR metric rows written. No era-gated 12.2 tier list seen.
- Results: blizzard-ptr success.

## 2026-12-17 (~15:25 UTC, local scheduled run) — 0 feed entries; Balance Druid set review added

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed. No new "Midnight Hotfixes" topic.
- Eclipse thread 2437748 still ends at post 10 (12-15, version 1); posts 1, 6, 7, 8 and 9 keep their versions. Wowhead RSS (40 items) and the forum staff-post feed: no 12.2 PTR build, PTR hotfix round or live class tuning since post 10. New items are WoW: Forever raids and hotfixes, housing levels and a DDoS notice.
- Set review: [Chicken's Balance Druid review](https://www.wowhead.com/news=384274/will-void-damage-throw-off-the-balance-of-balance-druids-patch-12-2-tier-set) (Wowhead, 12-17), checked against posts 1 and 9; the spec's first. It reviews the set only, so no writeup. Outlaw Rogue is now the only spec without a set review.
- Bugs: `checkedThrough` stays 2026-12-15, the newest feed entry. The Discord scan is not due: no entry is dated on or after its 2026-12-16 scanned-through date.
- No new cycle or thread. 12.2 WCL stays probe-only.

## 2026-12-16T20:05:12.000Z — nightly agent notes

- 2026-12-16 nightly (startedAt 20:05Z): 12.2 thread 2437748 JSON read, posts_count 6, highest 10; no post after #10 (2026-12-15, v1, already logged); #1 v4, #6 v1, #7 v1, #8 v3, #9 v1 unchanged.
- Wowhead RSS 200 (40 items): no 12.2 PTR build, PTR hotfix round or live class tuning since #10. New: "One of the Strongest in a Long Time: Mistweaver Monk Tier Set Review for Patch 12.2" (news=384259, Swirl, 12-16) checked against post #1's Season 3 set text and stored as Mistweaver ptrSetReview, replacing Beneyno's 12-04 forum review (set-only article, no writeup). Also "Three More Levels Coming to Player Housing in Patch 12.2" (non-class) and the 12-14 "Midnight Patch 12.2 Delayed" news (PHASE_FLIP_DUE is an owner decision; reported, not acted on).
- Forum staff-post feed 200: Radiant Screams play-with-the-blues #4 (12-16, playtest start, no tuning), Forever topics, and the already-ledgered 12.1.7 compilation 2437078 #51. No new Midnight hotfix compilation topic.
- Official-notes ledger: live-hotfixes (138 sections), -1215 (23), -1217 (3) identical to the stored ledger except checkedAt; adopted the receipt; check-official-notes --base=HEAD passes. 0 unresolved.
- Feed entries added: none. Bugs: checkedThrough stays 2026-12-15 (newest feed entry, no newer entry to compare). No new cycle or thread. 12.2 WCL stays probe-only; no 12.2 WCL rows written.
- Results: blizzard-ptr success.

## 2026-12-16 (~15:15 UTC, local scheduled run) — 0 feed entries; two set reviews replaced

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. No new "Midnight Hotfixes" topic.
- Eclipse thread 2437748 still ends at post 10 (12-15, version 1). Wowhead RSS (40 items) and the forum staff-post feed: no 12.2 PTR build, PTR hotfix round or live class tuning since post 10; the December 15 12.1.7 hotfixes are non-class and already in the ledger.
- Set reviews: [Itamae's Vengeance review](https://www.wowhead.com/news=384257/not-much-to-say-about-vengeances-2-set-but-the-4-set-is-interesting-in-patch-12) (Wowhead, 12-16) replaced Rembourrage's 12-11 post; [Kalamazi's test of the redesigned Demonology 4-set](https://youtu.be/tT3KO-tzEo8?t=342) (12-16) replaced Cherry's 12-08 post, which described the old design. The Vengeance article reviews the set only, so no writeup.
- Bugs: `checkedThrough` stays 2026-12-15, the newest feed entry, which the nightly compared with all 18 then open. Two Affliction bugs added from Kalamazi's video (`aff-mystic-vulnerability-ua-wither`, `aff-shatter-soul-haunt-reset`), and his detail on `aff-darkglare-aura-early`. The Discord scan ran because post 10 is newer than its last scan.

## 2026-12-16T05:52:14.000Z — nightly agent notes

- 2026-12-16 rerun (startedAt 05:52Z): 12.2 thread 2437748 JSON read, no post after #10 (2026-12-15, v1, already logged); posts #1/#6-#9 versions unchanged.
- Wowhead RSS 200: no new 12.2 PTR build or hotfix item since #10; the 12-15 Brewmaster and Shadow tier-set reviews are already stored as ptrSetReview. News index and blue tracker answered 403; the forum staff-post feed showed only Forever topics, the Radiant Screams play-with-the-blues post and the already-ledgered 12.1.7 compilation (2437078 #51, 12-15).
- No new Midnight hotfix compilation topic. Official-notes ledger: 0 changed or unresolved sections across the three sources; adopted the receipt's checkedAt; check-official-notes passed.
- Feed entries added: none. No new cycle or thread. 12.2 WCL stays probe-only.
- Bugs: no feed entry newer than checkedThrough 2026-12-15, so nothing to compare; 18 open bugs, checkedThrough unchanged.
- Lead for the owner: Wowhead news=384222 (2026-12-14) reports Ion's statement that patch 12.2 is delayed; it predates the 12-15 PHASE_FLIP_DUE decision (2027-02-16), so it is probably already accounted for.
- Results: blizzard-ptr success.

## 2026-12-16T04:54:50.000Z — nightly agent notes

- 2026-12-16 nightly: 12.2 thread 2437748 has a new Linxy post #10 (2026-12-15T22:32Z, v1), logged as kind build, realm ptr, patch 12.2, Wowhead mirror news=384250. Class lines for Guardian Druid, Brewmaster and Mistweaver Monk (Mistweaver line under Hero Talents > Master of Harmony > Mistweaver), Holy Priest, Restoration Shaman, Affliction and Demonology Warlock; plus Housing, Radiant Screams, Thraegar's Stand testing and professions in the Non-class line.
- Post #10's Restoration Shaman line (2-set +50% from post #9) was 'reverted for this week's PTR'; it is logged as a reverted change worded so it does not vote as a buff. The Demonology 4-set redesign and Guardian line classify null; Brewmaster nerf, Mistweaver/Holy Priest/Affliction buff. The Master of Harmony Cooldown Manager line is logged as a hero-tree line; both Brewmaster and Mistweaver are named for their own lines.
- Official ledger: live-hotfixes-1217 (topic 2437078) moved v11 -> v13 (2026-12-15T23:03Z) with a December 15 block (Omnium Folio runes +200%, Talebound, Darkhaven, dungeons, Winter Veil); its three class sections are unchanged and 0 are unresolved. Not logged as a feed entry, as the Dec 11 non-class block was not. Linxy reply #51 repeats that block. Other two sources unchanged (checkedAt only).
- Bugs: post #10 (12-15) against all 18 open 12.2 PTR bugs, none named as fixed. aff-seed-shatter-soul stays open: post #10 redesigns Shatter Soul but does not say the Seed of Corruption issue was fixed. checkedThrough 2026-12-10 -> 2026-12-15.
- Report: Ion Hazzikostas's statement (Wowhead news=384222, 2026-12-14) moves Eclipse (12.2) to mid-February, 'likely the 17th, subject to change'. PHASE_FLIP_DUE stays null; setting it is an owner step. No new hotfix compilation topic; no era-gated 12.2 tier list seen. WCL 12.2 remains probe-only.
- Writeups: no new per-spec 12.2 review article in the RSS window beyond tier-set reviews already on file (Shadow Priest and Brewmaster, 12-15). npm run coverage: 34 specs without a writeup, 2 without a set review (Balance Druid, Outlaw Rogue).
- Results: blizzard-ptr success.

## 2026-12-15T16:14:37.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
blizzard-ptr success

## 2026-12-15 (~15:35 UTC, local scheduled run) — 0 feed entries; two set reviews replaced

- Official ledger: live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3) equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. No new "Midnight Hotfixes" topic.
- Eclipse thread 2437748 still ends at post 9 (12-10; post 8 last edited 12-10). Wowhead RSS (40 items), news index and blue tracker: no 12.2 PTR build, PTR hotfix round or live class tuning since post 9. 0 feed entries, so the Discord scan is not due (scanned through 12-11) and known-bugs `checkedThrough` stays 2026-12-10, the newest entry.
- Release date: Blizzard now aims to ship Eclipse in mid-February, "likely the 17th, subject to change" (Ion Hazzikostas, relayed in Wowhead news 384222, 12-14). `PHASE_FLIP_DUE` is an owner edit and was not touched.
- Set reviews: [EllipsisPriest's Shadow review](https://www.wowhead.com/news/the-shadow-priest-tier-set-is-in-a-great-spot-for-patch-12-2-384233) (12-15) replaced Julsn's 12-11 remark; [Harrek's Restoration Shaman test](https://youtu.be/nnnVaZgqB14?t=10618) (12-14, after the 12-10 buffs) replaced Hodevine's 12-08 post. The Shadow article reviews the set only, so no writeup.

## 2026-12-15T07:59:02.000Z — nightly manifest receipt

No agent entry. Results from data/run-manifest.json for this run.
blizzard-ptr success

## 2026-12-14 (~15:30 UTC, local scheduled run) — 0 feed entries; two set reviews replaced

- Official ledger: `fetch-official-notes.mjs` read live-hotfixes (138 sections), live-hotfixes-1215 (23) and live-hotfixes-1217 (3); pending equal to the stored ledger except check times; installed; `check-official-notes --base=HEAD` passes. No new "Midnight Hotfixes" topic.
- Eclipse thread 2437748 still ends at post 9 (12-10). Wowhead RSS (40 items) and the blue tracker: no 12.2 PTR build, PTR hotfix round or live class tuning since post 9 (newest blue posts are WoW: Forever tuning and Eclipse raid-testing schedule). 0 feed entries, so the Discord scan stays skipped (scanned through 12-11) and known-bugs `checkedThrough` stays 2026-12-10.
- Set reviews: [Jereico's Augmentation review](https://www.wowhead.com/news=384218/duplicates-for-days-augmentation-evoker-patch-12-2-tier-set-review) (Wowhead, 12-14) replaced Kesslive's 12-03 rating; [NeekapHere's Retribution test](https://youtu.be/mF5ETBfe9ws?t=38) (12-13) replaced bsummerson's 12-04 forum post. Neither gives a verdict, so no writeup. Clarius's Holy Paladin review (12-13) was already stored.

## 2026-12-13 UTC — targeted expert set reviews

- Added three display-only reviews from verified specialist records. [Tactyks](https://youtu.be/OlSg6K5gK34?t=112) on Blood in raid, [Kesslive](https://youtu.be/6pVZEuNPKxU) on Augmentation and [Whispyr](https://youtu.be/oWNsluNM3FA?t=33) on Assassination. Whispyr's [larger-pull assessment](https://youtu.be/oWNsluNM3FA?t=186) predates post 9's Void Wave buff. No new overall verdict or forecast vote.
- Compared the bonuses with the [Eclipse thread](https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748), still through post 9. All three official compilations matched the stored section inventory in memory. No new class change in the Wowhead RSS or Blizzard staff feed. No change to bug coverage through December 10. PTR logs remain probe-only.
- The US and EU set feedback, Dreamgrove, Spiritbloom and guide searches did not establish current expert assessments for Balance, Preservation or Outlaw. Left their set reviews empty. Coverage still lacks 32 current whole-spec writeups, 24 raid and 27 Mythic+ opinions.

## 2026-12-13 (~15:05 UTC, local scheduled run) — 0 feed entries; Devourer set review replaced

- Official ledger: live-hotfixes (2336376) v56, live-hotfixes-1215 (2382684) v24 and live-hotfixes-1217 (2437078) v11 (updated 12-12 02:08Z, the December 11 hotfixes, already resolved) all unchanged; pending differed only in checkedAt; installed; check-official-notes --base=HEAD passes. No new "Midnight Hotfixes" compilation topic.
- Eclipse thread 2437748: still ends at post 9 (12-10). Wowhead RSS (40 items) and blue tracker posts.json: no 12.2 PTR build, PTR hotfix round or live class tuning since post 9; the newest blue posts are WoW: Forever tuning (topic 2447984) and Eclipse raid-testing schedule updates, both out of scope. 0 feed entries, so the Discord scan stays skipped (scanned through 12-11) and known-bugs `checkedThrough` stays 2026-12-10 (newest entry).
- Set reviews: [VooDooSaurus's Devourer review](https://www.wowhead.com/news=384214/strong-but-not-rotationally-impactful-devourer-demon-hunter-patch-12-2-tier-set) (Wowhead, 12-13) replaced Aquarios's 12-04 forum test as Devourer's `ptrSetReview` (newest per spec). Checked against post 1's set text (5 fewer Soul Fragments, Star Remnant up to 5 stacks, 50% of Collapsing Star): matches. No verdict, so no writeup.

## 2026-12-13 UTC — targeted PvE assessments

- Added signed assessments of [Shadow](https://us.forums.blizzard.com/en/wow/t/feedback-shadow-priest-in-midnight-eclipse/2446868), [Holy Priest](https://us.forums.blizzard.com/en/wow/t/12-2-holy-priest-feedback/2437962), [Restoration Druid](https://us.forums.blizzard.com/en/wow/t/restoration-druid-122-feedback/2446360) and [Affliction](https://us.forums.blizzard.com/en/wow/t/affliction-warlock-changes-122-ptr/2438174). Kept source dates and the comments about same-day tuning. Included Julsn's Shadow set observation and [Tpek's Fury follow-up after the fix](https://us.forums.blizzard.com/en/wow/t/122-warrior-feedback-addendum/2446024).
- All three official compilations matched existing section hashes. The Eclipse notes still end at post 9. The Wowhead news feed carried the already recorded Unholy and Survival set reviews. Icy Veins news feed returned 403. Coverage gaps now stand at 32 overall writeups, six set reviews, 24 raid takes and 27 Mythic+ takes.

## 2026-12-13 (UTC, targeted follow-up on set coverage)

- The three official compilations matched their recorded revisions in memory. [Eclipse notes](https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748) still end at post 9. No new entry since the December 10 bug check.
- Checked the public US and EU class and PTR discussions and Wowhead feed. Some forum searches were rate limited. Added signed set feedback on Frost Death Knight, Beast Mastery, Fire Mage, Discipline and Restoration Shaman with direct links and original dates. Set commentary now covers 33 of 40 specs. Blood, Balance, Augmentation, Preservation, Shadow, Assassination and Outlaw still lack a qualifying set review.
- [MetallicBlue's Outlaw first look](https://us.forums.blizzard.com/en/wow/t/outlaw-feedback-for-122-midnight-initial-impressions/2438064) and [GingerPAC's Arcane assessment](https://us.forums.blizzard.com/en/wow/t/mage-feedback/2437879/26) predate December 8 and 10 tuning respectively. Both remain historical context. All 80 projections matched the previous data. Four whole-spec assessments remain eligible.

## 2026-12-12 (targeted public PTR coverage)

- Verified the three official hotfix compilations in memory with no unresolved sections. The [Eclipse notes](https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748) still end at post 9 on December 10. No new build or hotfix needed a bug check beyond the existing December 10 receipt.
- Added [Nimchip on Protection Warrior](https://us.forums.blizzard.com/en/wow/t/protection-warrior-feedback/2437998), [Shac on Enhancement](https://eu.forums.blizzard.com/en/wow/t/week-2-enhancement-feedback/649512) and [Driptinus on Restoration Shaman](https://us.forums.blizzard.com/en/wow/t/resto-shaman-feedback-concerns/2438640). The December 10 Shaman changes are called out separately. The December 4 Restoration assessment remains historical context.
- Checked the author and original date of each of 12 additional set reviews against the US and EU Eclipse forums. Each review links to its post in specs.json. These reviews alone changed no projections. Coverage now has 4 eligible writeups and 28 specs with set commentary. The remaining gaps are 36 writeups, 12 set reviews, 24 raid takes and 27 Mythic+ takes.

## 2026-12-12 (desktop follow-up, Mythic comparison and PTR review)

Checked the official notes through the December 10 changes. [Seiryoku's December 7 article](https://us.forums.blizzard.com/en/wow/t/windwalker-feedback-ptr-12-3/2442559) explicitly evaluates the first 12.2 build. Added the positive Windwalker writeup and ten dated, display-only set reviews (Restoration Druid, Devastation, Subtlety, Retribution, Elemental, all three Warlocks, Holy Priest and Fury). Each source is linked in specs.json. Corrected the [Emerald Overflow extension](https://us.forums.blizzard.com/en/wow/t/restoration-druid-122-feedback/2446360), recorded [Pramaxis's December 11 follow-up](https://us.forums.blizzard.com/en/wow/t/resto-shaman-feedback-concerns/2438640/13) and added Destruction's Shadowburn report. Remaining gaps were 38 full writeups, 26 set reviews and 28 specialist reads in each bracket.

## 2026-12-12 (interactive audit follow-up, targeted review)

- Two dated Wowhead set reviews from the RSS body, DoolB on Survival (384205) and Taeznak on Unholy (384206). Neither gives a whole-spec verdict. Added cited set reviews and two open Unholy reports for Mastery and Rider attacks. The Putrefy stack issue already had a record. Topic 2437748 still has five posts through #9, with no newer tuning.

## 2026-12-12 (local scheduled run, ~17:45 UTC) — nothing new to log; ledger check times only

- 12.2 thread 2437748 (topic JSON, curl -L): posts_count 5 (Linxy #1 v4, #6 v1, #7 v1, #8 v3, #9 v1); no new post, no edit since the nightly. No new development-notes topic.
- Official-notes collector run locally (17:43Z): 2437078 v11, 2382684 v24, 2336376 v56, identical to the ledger apart from check times (0 unresolved); ledger written from the receipt; check-official-notes passes. No new compilation topic.
- Wowhead RSS (40 items, newest 12-12 09:00 CST) and the forum staff-post feed (WoW Forever Class Tuning Incoming - December 15, topic 2447984; WoW Forever raid items and consumables posts; the December 11 compilation; Mythic raid feedback threads; the Eclipse raid testing schedule): no 12.2 PTR build, PTR hotfix round, live class hotfix or 12.2 / Season 3 tier list. One per-spec 12.2 article: news=384205 "Lackluster Gameplay Implications: Survival Patch 12.2 Tier Set Review" (DoolB, 12-12). Not written as a writeup: it reviews the Season 3 set only (no class changes), and its read splits (set "performs decently, roughly 10% DPS" but "doesn't meet Blizzard's stated goals" and is "99% passive"), so the verdict would be the distiller's call; left for an attended run or the owner.
- Bugs: no feed entry newer than `checkedThrough` 2026-12-10; 15 open, date unchanged.
- Writeups: none (39 of 40 uncovered). WCL PTR zones: probe-only for 12.2, nothing run. Discord scan not triggered (no feed entry on or after its scanned-through date).

## 2026-12-12 (nightly, ~03:45 UTC) — nothing new to log; 12.1.7 compilation v9 -> v11 (Talebound only)

- 12.2 thread 2437748 (topic JSON, curl -L): posts_count 5 (Linxy #1 v4, #6 v1, #7 v1, #8 v3, #9 v1); no new post, no edit. No new development-notes topic.
- Official-notes receipts (03:43Z): 2437078 post 1 v9 -> v11 (updated 2026-12-12T02:08Z, "Hotfixes - December 11"): the December 11 block is Talebound (Glass Cannon) and Talebound tale encounters (Darkhaven, Greenthistle Wood, Greywake's Expedition, Grove of the Night Court), no WoW class section; every section hash unchanged, 0 unresolved. 2382684 v24 and 2336376 v56 unchanged. Ledger written from the receipt; check-official-notes passes. No feed entry (no WoW class line). No new compilation topic.
- Wowhead RSS (40 items, newest 12-11 20:29 CST: news=384204 the December 11 hotfix mirror, Talebound) and the forum staff-post feed (December 11 compilation, Forever posts, Mythic raid feedback threads, the Eclipse raid testing schedule): no 12.2 PTR build, PTR hotfix round, live class hotfix, per-spec 12.2 article, or 12.2 / Season 3 tier list.
- Bugs: no feed entry newer than `checkedThrough` 2026-12-10; 15 open, date unchanged.
- Writeups: none (39 of 40 uncovered per `npm run coverage`). WCL PTR zones: probe-only for 12.2, nothing run.

## 2026-12-11 (local scheduled run, ~15:30 UTC) — nothing new to log; ledger check times only

- 12.2 thread 2437748 (topic JSON, curl -L): posts_count 5 (Linxy #1 v4, #6 v1, #7 v1, #8 v3, #9 v1); no new post, no edit since the nightly. No new development-notes topic.
- Official-notes collector run locally (~15:30Z): 2437078, 2382684 and 2336376 identical to the ledger apart from check times (every revision, post hash and section hash unchanged, 0 unresolved); ledger written with the new check times; check-official-notes passes. No new compilation topic.
- Wowhead RSS (40 items; three after the nightly: text-to-speech in 12.1.7, level-60 zone content, Secret Level) and the forum staff-post feed (nothing after post #9 but WoW: Forever posts and Mythic raid feedback threads): no 12.2 PTR build, PTR hotfix round, live class hotfix, per-spec 12.2 article or 12.2 / Season 3 tier list.
- Bugs: no feed entry newer than `checkedThrough` 2026-12-10; date unchanged. The Discord scan re-checked all open bugs (discord-scan log).
- Writeups: none. WCL PTR zones: probe-only for 12.2, nothing run.

## 2026-12-11 (nightly, ~04:00 UTC) — 12.2 post #9 LOGGED; post #8 amended to v3; one bug closed

- 12.2 thread 2437748 (topic JSON, curl -L): posts_count 5. NEW Linxy post #9 (created 2026-12-10T18:02:08Z, version 1, "class adjustments ahead of this morning's raid testing"), read with heading nesting intact and logged as `kind: "build", realm: "ptr", patch: "12.2"`, 18 specs, newest first: Frost DK (S3 2-set Killing Streak 0.75% Str/stack was 1.5%, 4-set Howling Blast echo 30% was 50%), Unholy (S3 2-set Putrefy 50% was 100%), Havoc (-10% all damage; S3 4-set beam +50%, final strike +200%), Balance (+4%; S3 2-set Voidfire +70%; 4-set 20% was 10%, 6 AP was 5), Feral (S3 2-set Void Slash 200 Energy was 225), Restoration Druid (-4% healing; Dream Spark -15%), Beast Mastery (S3 2-set Void Nova +50%), Marksmanship (+5%), Arcane (Barrage +10%, Prismatic Bolt ranks), Fire (S3 2-set Void Corrosion rework; 4-set single-target fix), Shadow (+9%), Assassination (S3 2-set Void Wave +20%), Subtlety (-13%; S3 2-set applies to Ancient Arts), Enhancement (Hot Hand / Elemental Weapon work with Shadowflame Weapon; Void Flames now Shadowflame), Restoration Shaman (+10% healing; S3 2-set +50%; 4-set storage +100%), Affliction (Mystic Vulnerability per-Agony-stack fix), Demonology (Doom on host +100%, Demonbolt +30%), Fury (S3 2-set Rampage multi-target fix). Set changes written as "Midnight Season 3 N-Set Bonus:" edits (no new-design marker) so they vote; no live `tierSet` touched. Wowhead mirror news=384186 (id from the RSS `<link>`).
- Post #8 now v3 (edited 2026-12-10T18:40:32Z): the Voidwraiths pet-bar line also sits under a new Discipline heading; Discipline Priest added to the entry's specsAffected and highlights, version noted in its label. Every other class line unchanged.
- Official-notes receipts (03:50Z): 2437078 v9, 2382684 v24, 2336376 v56, all unchanged; every section hash identical, 0 unresolved; only `checkedAt` moved. check-official-notes passes. No new compilation topic.
- Wowhead RSS (40 items, newest 12-11 03:50), blue tracker (full header set, payload parsed) and news search ("12.2 PTR", sorted by date): nothing else — Mythic raid feedback threads (Whimsickle), the December 9 hotfix compilation (Talebound), WoW: Forever items. No live class hotfix, no per-spec 12.2 article, no 12.2 / Season 3 tier list, no new development-notes topic.
- Bugs: posts #8 v3 (12-08) and #9 (12-10) against all 15 open 12.2 PTR bugs. Closed enh-s3-shadowflame-hot-hand (post #9: "Hot Hand and Elemental Weapon now work with Shadowflame Weapon"). Not closed: fury-s3-4set-reck-cdr-aoe (post #9 fixes the 2-piece triggering on multi-target Rampage, a different piece and effect), unholy-s3-2set-putrefy-stacks (post #9 changes the 2-set's effectiveness, not the stack order), the Affliction pair (post #9's only Affliction line is Mystic Vulnerability). `checkedThrough` 2026-12-08 -> 2026-12-10; 14 open.
- Writeups: none (39 of 40 uncovered per `npm run coverage`). WCL PTR zones: probe-only for 12.2, nothing run. Discord scan: nightly cannot (hard rule 6); the next local run's scan should cover post #9.

## 2026-12-10 (local scheduled run, ~15:30 UTC) — nothing new to log; 12.1.7 compilation at v9 (Talebound only)

- 12.2 thread 2437748 (topic JSON, curl -L): posts_count 4 (Linxy #1 v4, #6 v1, #7 v1, #8 v2); no new post. No new development-notes topic.
- Official-notes collector run locally (15:30Z): 2437078 post 1 v7 -> v9 (updated 2026-12-10T02:28Z, title "Hotfixes - December 9"). The December 9 block is Omnium Folio and Talebound only; Talebound's "Classes" lines (Stagger duration, Witch, Slayer, Inquisitor and so on) are that mode's own classes, not WoW class tuning, and the collector found no new class section: every section hash unchanged, 0 unresolved. 2382684 v24 and 2336376 v56 unchanged. Ledger written with the new revision and check times; check-official-notes passes. No feed entry (no WoW class line). No new compilation topic.
- Wowhead RSS (40 items, newest 12-10 15:00): news=384173 is the December 9 hotfix mirror (Talebound); the rest are Patch 12.2 system/AH/crafting articles and WoW: Forever items. Forum staff-post feed (`groups/blizzard-tracker/posts.json`): nothing new beyond the December 9 compilation, Forever hotfixes, the Eclipse raid testing schedule and the Season 3 dungeon feedback thread. No 12.2 PTR build, PTR hotfix round, live class hotfix or standalone class post after 12-08; no per-spec 12.2 article; no 12.2 / Season 3 tier list.
- Bugs: no feed entry newer than `checkedThrough` 2026-12-08; 11 open, date unchanged. A creator video (Kalamazi, 12-09) says the Affliction Unstable Affliction cooldown-reduction bug now works; no Warlock bug is on file and an official note is needed to close one anyway.
- Writeups: none (39 of 40 uncovered per `npm run coverage`). WCL PTR zones: probe-only for 12.2, nothing run. Discord scan not triggered: this run logged no feed entry (the next scan's window starts 2026-12-08 inclusive, so post #8, which landed after the 12-08 scan, is covered then).

## 2026-12-10 (nightly, ~01:10 UTC) — nothing new; ledger check times only

- 12.2 thread 2437748 (topic JSON, curl -L): posts_count 4 (Linxy #1 v4, #6, #7, #8 still v2 edited 2026-12-08T22:53Z); no new post. No new development-notes topic.
- Official-notes receipts (01:06Z): 2437078 v7, 2382684 v24, 2336376 v56, all unchanged; every section hash identical, 0 unresolved; only `checkedAt` moved in the ledger. check-official-notes passes. No new "Midnight Hotfixes" compilation topic.
- Wowhead RSS (40 items, newest 12-09 18:25) and blue tracker (full header set, HTTP 200, payload parsed): no 12.2 PTR build, PTR hotfix round, live class hotfix or standalone class post after 12-08. Seen and not logged: "Midnight: Eclipse Raid Testing Schedule" (Whimsickle, encounter schedule, no tuning), "Feedback: Midnight Season 3 Dungeon Testing December 8th", Season 3 delve/loot/AH articles, and WoW: Forever items (a different product). No per-spec 12.2 article, no 12.2 / Season 3 tier list.
- Bugs: no feed entry newer than `checkedThrough` 2026-12-08 (post #8, already compared with all open 12.2 PTR bugs); 11 open, date unchanged.
- Writeups: none (39 of 40 still uncovered per `npm run coverage`). WCL PTR zones: probe-only for 12.2, nothing run.

## 2026-12-09 (interactive session, test fix) — `checkedThrough` moved to 2026-12-08; no source read

- No fetch and no new comparison in this entry: it records the receipt the 12-08 nightly could not write. That run compared post #8 (2026-12-08) with all 11 open 12.2 PTR bugs and closed enh-arc-discharge-thorims; the 12-09 local run re-read post #8 at v2 and found no fix line added. The newest feed entry is still post #8, so `checkedThrough` is now 2026-12-08 and the ten open bugs' ids are the ones those two entries list.
- The blocker is gone: the suite's synthetic-cycle fixture (`feedFixture` in test/validate.test.mjs) lowers a `checkedThrough` its backdrop outran to the fixture's own newest entry. Validation is unchanged, so a date after the newest real feed entry still fails. A future run sets `checkedThrough` to the newest compared entry's date as SKILL.md says, cycle entries included.

## 2026-12-09 (local scheduled run, ~16:20 UTC) — no new build; post #8 re-read at v2; ledger revision recorded

- 12.2 thread 2437748 (topic JSON, curl -L): posts_count 4 (Linxy #1 v4, #6 v1, #7 v1, #8 now v2, edited 2026-12-08T22:53:51Z). Post #8 re-read with nesting intact: every class line equals the stored highlights; its User Interface fixes were added to the entry's Non-class line, the version noted in the label, and `wowheadUrl` set to the mirror news=384150 (id from the RSS `<link>`). No post after #8.
- Official-notes collector run locally (15:55Z): 2437078 post 1 v5 -> v7 (updated 2026-12-09T01:16Z, title "Hotfixes - December 8"); the December 8 section has no Classes block (Nighthold, Housing, Omnium Folio, Talebound), so every section hash is unchanged and nothing needed resolving; 2382684 v24 and 2336376 v56 unchanged. Ledger written with the new revision and check times; check-official-notes passes. No feed entry for December 8 (no class line, and a compilation day is not a standalone topic). No new compilation topic.
- Wowhead RSS (40 items): news=384154 is the December 8 hotfix mirror; news=384152 "Datamined Class Changes and Tier Set Tuning for Patch 12.2 PTR" (2026-12-08) is NOT logged: datamined, no spec headings in the feed body, and it says some lines are last week's hotfixes. It names a Holy Paladin talent change (Avenging Wrath / Avenging Crusader cooldown and duration) that post #8 does not list, plus Affliction and Arms Season 3 set values; a lead for the next official post, not a source. No per-spec 12.2 article, no 12.2 / Season 3 tier list.
- NOT swept: the Wowhead blue tracker and news index. A plain curl drew 403 (919 bytes) and the retry with the full browser header set was refused by the session's permission classifier, so it was not attempted another way.
- Bugs: no feed entry newer than post #8, which the 12-08 nightly compared; v2 adds no fix line. `checkedThrough` left at 2026-12-07 for the reason the 12-08 nightly recorded (the suite's `feedBackdrop` reds on 12-08), still an owner/test fix.
- Writeups: none.

## 2026-12-08 (nightly re-run, ~22:10 UTC) — 12.2 post #8 LOGGED; one bug closed

- 12.2 thread 2437748 (topic JSON, curl): posts_count 4; NEW Linxy post #8 (created 2026-12-08T22:07:04Z, version 1, read minutes after posting with heading nesting intact). Logged as `kind: "build", realm: "ptr", patch: "12.2"`, 7 specs: Unholy (S3 4-set Soul Reaper AoE reduced beyond 8 targets), Beast Mastery (S3 2-set Void Nova -30%), Shadow (Voidwraiths off the pet bar), Outlaw (Blade Flurry 30% (was 26%), Precise Cuts 25% (was 20%)), Elemental (S3 set tooltip fixes), Enhancement (Arc Discharge/Thorim's Invocation fix, Ascendance now procs Doom Winds outside Ascendance, S3 2-set Lava Lash/Shadowflame fix as its own set-edit line), Restoration Shaman (S3 2-set totems off the totem bar). Set edits written "Midnight Season 3 N-Set Bonus:" (no new-design marker, so they vote); none touches the live tierSet. Housing/testing schedule in the Non-class line; PvP Conquest changes under the PvP-only prefix. No Wowhead mirror yet; add its `wowheadUrl` when one appears.
- Wowhead RSS, news index and blue tracker: nothing else new since the 21:50 run (no live hotfix after Dec 7, no 12.2 PTR hotfix round, no standalone class post, no 12.2 tier list). Official-notes collector (22:05Z): every section hash unchanged (2336376 v56, 2382684 v24, 2437078 v5), only check times moved; 0 unresolved; check-official-notes passes. No new compilation topic.
- Bugs: post #8 (12-08) against all 11 open 12.2 PTR bugs: enh-arc-discharge-thorims closed (fixed 2026-12-08, fixedSource post #8: "Resolved an issue causing Arc Discharge empowered Lava Lash to not interface with Thorim's Invocation"); unholy-s3-2set-putrefy-stacks not named (post #8's Unholy line is the 4-set AoE cap); the other nine not named. `checkedThrough` left at 2026-12-07 although post #8 WAS compared: with 12-08 the suite's `feedBackdrop` (test/validate.test.mjs) drops every 12.2 entry, so its newest entry is 12-07 and four ptr-builds tests red on "checkedThrough … after the newest patch-feed entry". Owner/test fix needed (the backdrop should clamp or drop checkedThrough); until then the digest will name post #8 as owed.
- Writeups: none (no cited per-spec 12.2 analysis surfaced). Coverage: no writeup 39, no raid-scoped take 21, no M+-scoped take 20. No PTR cycle change.

## 2026-12-08 (nightly re-run, ~21:50 UTC) — nothing new; ledger check times only

- Official-notes collector (21:49Z): 2336376 v56, 2382684 v24, 2437078 v5 (updated 2026-12-08T02:49Z), every section hash identical to the ledger; only the three `checkedAt` stamps moved; check-official-notes passes, 0 unresolved. No new compilation topic.
- 12.2 thread 2437748 (topic JSON, curl): posts_count 3 (Linxy #1 v4, #6 v1, #7 v1), all logged. Wowhead RSS and news index (curl, `data.news.newsData`) new since the local run: 384147 (Season 3 Delves challenges), 384143 (Season 3 dungeon testing feedback, Dec 8), 384145 (Dungeon Dynamics video), store/Forever items; no class tuning. Blue tracker (`data.blueTracker.default`): SpeedyRogue's Season 3 dungeon testing feedback thread (topics 2443549/649264), the Astalor's Challenge Delves article and the Celebration Bundle; no standalone class post, no 12.2 PTR hotfix round, no live hotfix after December 7. No 12.2 / Season 3 tier list seen. No feed entry added; no PTR cycle change.
- Writeups: none written (no cited per-spec 12.2 analysis surfaced). `npm run coverage`: no writeup 39 of 40, no raid-scoped take 22, no M+-scoped take 22.
- Bugs: no feed entry newer than `checkedThrough` 2026-12-07 (newest feed entry 2026-12-07), so no post to read; 12 open bugs unchanged, none closed; date left at 2026-12-07.

## 2026-12-08 (local scheduled run, ~15:50 UTC) — nothing new; ledger untouched

- 12.2 thread 2437748: posts_count 3 (Linxy #1 v4, #6 v1, #7 v1), all logged. Compilations as stored: 2437078 post 1 v5 (updated 2026-12-08T02:49Z, the December 7 section the nightly applied; Linxy's reply #19 restates it), 2382684 v24, 2336376 v56. Wowhead RSS new since the nightly: 384108 (12.2 outdoor armor sets), no class tuning; 384130 / 384136 / 384137 (Omnium Folio, December 7 hotfixes, UI settings rollback) predate it. Blue tracker (curl, `data.blueTracker.default`): newest items are the December 7 hotfixes, the 12.1.7 known issues update and the keybinding/Edit Mode restoration notice; no new compilation topic, no standalone class post, no 12.2 PTR hotfix round. No 12.2 / Season 3 tier list seen. Official-notes collector not re-run (the nightly owns the receipts). No known bug closed.

## 2026-12-08 (nightly, ~03:00 UTC) — 12.2 post #7 and the December 7 live hotfixes LOGGED; ledger section applied

- Official ledger: 2437078 post 1 v3 -> v5 (updated 2026-12-08T02:49Z; topic renamed "Midnight Hotfixes - December 7", matching reply #19). One new section, 2026-12-07 Classes/Hunter (bare class heading): resolved applied against the new 2026-12-07 hotfix/live entry's class-wide line. 2336376 v56 and 2382684 v24 unchanged apart from checkedAt. Installed; check-official-notes --base=HEAD passes, 0 unresolved. No new hotfix compilation topic (blue tracker's "Midnight Hotfixes - 7 December" is the EU mirror of the same).
- Feed: 2026-12-07 hotfix/live (Hunter class-wide Animal Companion Stable UI fix; Non-class: Ula'tek Mythic Blightscale Spawn, Vantus Rune, Omnium Folio Rune of Unleashed Fire, Talebound, UI), Wowhead news=384136, no set-bonus keywords. 2026-12-07 build/ptr/12.2 post #7 (Linxy, 19:16Z): Delves testing setup only (Rank 10 Delver's Journey, all tiers unlocked, all Bountiful), specsAffected [], no Wowhead mirror in RSS.
- RSS (newest news=384136), blue tracker: no other 12.2 class tuning, PTR hotfix round or standalone class post. No known bug closed (none open on live). Writeups: none (no cited per-spec 12.2 review with a verdict); 40 specs at ptr null except Holy Paladin. No era-gated 12.2 / Season 3 list seen. 12.2 WCL stays probe-only.

## 2026-12-07 (local scheduled run, ~15:20 UTC) — nothing new; ledger untouched

- 12.2 thread 2437748 still posts_count 2 (Linxy #1 v4, #6 v1, both logged). Compilations unchanged: 2437078 v3, 2382684 v24, 2336376 v56. Wowhead RSS new since the 12-06 nightly: 384104 (12.2 decor), 384119 (WoW: Forever), 384107 (12.2 armor sets) — no class tuning. Blue tracker (Brave): newest Midnight items are the December 4 hotfixes, the 12.1.7 known issues and Eclipse raid/dungeon testing feedback topics; no new compilation topic, no standalone class post. No 12.2 tier list. Official-notes collector not re-run (the nightly owns the receipts). No feed entry newer than discord-scan's scanned-through date (12-06), so no Discord scan.

## 2026-12-06 (nightly, ~18:55 UTC) — nothing new; ledger unchanged

- Official ledger: 2336376 v56, 2382684 v24, 2437078 v3 unchanged (pending differed only in checkedAt); installed; check-official-notes --base=HEAD passes, 0 unresolved. No new hotfix compilation topic (blue tracker newest Linxy hotfix post still "Midnight Hotfixes - December 4", 2437078).
- 12.2 thread 2437748 (topic JSON): posts_count 2, Linxy #1 (v4) and #6 (v1) only, both logged. RSS (newest news=384111, weapon models), news index and blue tracker: no new 12.2 PTR build, PTR hotfix round, standalone blue class post or live class tuning. Writeups: none (no cited 12.2 per-spec review); 40 specs at ptr null. No era-gated 12.2 / Season 3 list seen. 12.2 WCL stays probe-only.

## 2026-12-06 (local scheduled run, ~15:20 UTC) — nothing new; ledger untouched

- Wowhead RSS (40 items) and the 12.2 thread 2437748 (posts 1 v4 and 6 v1, both logged; posts_count 2) show no unlogged 12.2 PTR build or class hotfix since the 12-05 nightly. 384112 "Midnight Hotfixes for December 4th" predates that nightly's ledger check; 2437078 post 1 is still v3 (updated 2026-12-05 02:24Z), as stored. Other new items are WoW: Forever hotfixes and 12.2 cosmetic/datamine news (weapon models, PvP elite sets). No new hotfix compilation topic, no new 12.2 thread, no 12.2 tier list. Official-notes collector not re-run (the nightly owns the receipts).

## 2026-12-05 (nightly re-run, ~20:35 UTC) — nothing new; ledger unchanged

- Official ledger: 2336376 v56, 2382684 v24, 2437078 v3 unchanged (pending differed only in checkedAt); installed; check-official-notes --base=HEAD passes, 0 unresolved. No new hotfix compilation topic (blue tracker newest Linxy hotfix post still "Midnight Hotfixes - December 4", 2437078).
- 12.2 thread 2437748 (topic JSON): Linxy #1 (v4) and #6 (v1) only, both already logged; nothing newer. RSS (newest news=384103), news index, blue tracker: no new 12.2 PTR tuning or standalone blue class post (384100 "Rogue Buffs and Tank Threat Changes" is WoW: Forever, not Midnight). Writeups: none (no cited 12.2 per-spec review with a verdict); 40 specs at ptr null. No era-gated 12.2 / Season 3 list seen. 12.2 WCL stays probe-only.

## 2026-12-05 (nightly, ~19:00 UTC) — 12.2 posts #1 and #6 LOGGED; ledger unchanged

- Official ledger: 2336376 v56, 2382684 v24, 2437078 v3 unchanged (pending differed only in checkedAt); installed; check-official-notes --base=HEAD passes, 0 unresolved. No new hotfix compilation topic (blue tracker newest Linxy post still "Midnight Hotfixes - December 4", 2437078).
- 12.2 thread 2437748 (topic JSON, nesting intact): Linxy posts #1 (v4) and #6 (v1), nothing newer. Both logged now that 903d9fe lets real 12.2 entries through the fixture tests: 2026-12-04 post #6 (BM 4-set fix, Frost Mage 4-set Comet cut, Affliction cuts; 3 specs) and 2026-12-03 post #1 (all 40 specs, one line each: class changes then the Season 3 set bonuses verbatim; plus Druid class-wide, Shaman class-wide, hero-tree lines for Keeper of the Grove (Balance/Restoration per its own developers' note), Sunfury, Conduit of the Celestials, Master of Harmony, Voidweaver, Hellcaller; one Non-class line; one PvP-only line). Spec headings nested under a Hero Talents list (Druid Feral/Restoration, Shaman Enhancement/Restoration) were filed as spec lines. No tierSet touched (realm ptr).
- FLAG for the owner: new-set descriptions classify by their wording. 16 post-#1 spec lines read "buff" in classifyHighlight, and with the cycle open 11 forecast letters moved up, all on specs whose post-#1 content is the Season 3 set alone: Frost DK raid/M+, Havoc raid/M+, Devastation raid/M+, Marksmanship M+, Survival raid, Fire raid/M+, Destruction raid. A new set design is not a tuning direction; whether the tally should skip set-reveal text is a model/code decision.
- RSS (newest news=384103), blue tracker: nothing newer than the earlier run. Writeups: none (no cited per-spec 12.2 review with a verdict); 40 specs at ptr null. No era-gated 12.2 / Season 3 tier list seen. 12.2 WCL stays probe-only.

## 2026-12-05 (nightly, ~18:00 UTC) — 12.2 cycle open; posts #1 and #6 distilled but NOT logged (test fixture blocks any real 12.2 PTR entry)

- Official ledger: 2336376 v56, 2382684 v24, 2437078 v3 unchanged (pending differed only in checkedAt); installed; check-official-notes --base=HEAD passes, 0 unresolved. No new hotfix compilation topic (blue tracker's newest Linxy hotfix post is "Midnight Hotfixes - December 4", topic 2437078, already configured). The December 4 live round (news=384112: Housing, Omnium Folio, Quests, Reputation, UI) has no class content; not logged.
- 12.2 thread 2437748: Linxy posts #1 (created 2026-12-03T17:52Z, version 4, 82 KB cooked: full Eclipse notes, class changes for every class plus Season 3 set bonuses for all 40 specs) and #6 (2026-12-04T18:01Z: Beast Mastery 4-set Void Nova bug fix, Frost Mage 4-set Comet -50% damage and less frequent, Affliction Blackened Soul -35%/Dark Harvest -40%/Unstable Affliction -25%). Wowhead mirrors: news=384070 (dev notes), 384069 (tier sets), 384096 (post #6). No standalone 12.2 PTR hotfix blue posts beyond #6.
- Both entries were written (kind build, realm ptr, patch "12.2", post #1 with specsAffected = all 40 and one consolidated line per spec, class-wide/hero-tree/Non-class/PvP-only lines per the 2026-10-06 owner decisions; validate.mjs passed with 0 errors), then REVERTED: test/validate.test.mjs fails 2 tests ("a PTR entry from the cutoff names its patch…" line ~1175 and "patch notes are live, one spelling per patch…" line ~1269). Both clone the REAL feed, set a synthetic PHASES.ptr whose patch is "<live>.9" (= "12.1.7.9"), and deepEqual the errors to []; every real patch-"12.2" PTR entry exceeds that ceiling. Test code does not travel with a nightly's output, so the entries would red the publish gate. OWNER FIX NEEDED (reviewed test edit, e.g. strip realm-ptr entries of other patches from the cloned feed or derive the synthetic cycle above the open one); then the next run logs posts #1 and #6 per the posture block. Ladder of what was distilled is reproducible from the post text; heading-nesting quirks to repeat: Feral and Restoration Druid and Enhancement and Restoration Shaman sit inside the "Hero Talents" <ul> in Blizzard's markup but are spec headings; DK Blood sits as a sibling of the Deathbringer heading.
- Writeups: none written (no cited 12.2 per-spec review with a verdict in the RSS window); 40 specs at ptr null. No era-gated 12.2/Season 3 tier list seen.

## 2026-12-05 (nightly, ~16:50 UTC) — ledger unchanged; 0 feed entries; no cycle open

- Official ledger: live-hotfixes 2336376 v56 (138 sections), live-hotfixes-1215 2382684 v24 (23) and live-hotfixes-1217 2437078 v3 (2, December 4 block has no class content) unchanged; pending differed only in checkedAt; installed; check-official-notes --base=HEAD passes, 0 unresolved.
- Wowhead RSS (40 items, newest news=384113 12-05 09:00), news index page 1 (same newest) and blue tracker (newest Linxy "Midnight Hotfixes - December 4", topic 2437078, already configured): no new 12.1.7 class tuning and no new Midnight hotfix compilation topic. 12.2 PTR material only (Eclipse dev notes topic 2437748, raid testing schedule, boss feedback topics, news 384095-384113). `PHASES.ptr` is null: nothing logged; opening the 12.2 cycle is an owner action. Writeup step read-only.

## 2026-12-05 (local scheduled run, ~15:10 UTC) — 12.1.7 compilation edited to v3 (Dec 4, no class content); 0 feed entries

- `fetch-official-notes.mjs`: live-hotfixes 2336376 (138 sections) and live-hotfixes-1215 2382684 (23 sections) unchanged apart from checkedAt. live-hotfixes-1217 2437078 post 1 is now **v3** (updated 2026-12-05T02:24:36Z, retitled "Midnight Hotfixes - December 4"): the new December 4 block is Housing, Omnium Folio, Quests, Reputation and UI only (read from the topic JSON), the same 2 class sections with unchanged hashes keep their resolutions. Pending installed; check-official-notes --base=HEAD passes.
- Wowhead RSS (newest news=384113 12-05 09:00) : no live 12.1.7 class tuning; news=384112 is the Dec 4 Midnight hotfixes (the post above, no class content). 12.2 PTR material only (384113 PvP sets, 384106 dungeon journal, 384102 titles, 384098 trinkets, 384096 Mage/Warlock PTR tuning from 12-04) and WoW: Forever items. `PHASES.ptr` is null: nothing logged; opening the 12.2 cycle is an owner action. 0 feed entries.

## 2026-12-04 (nightly, ~19:30 UTC) — ledger unchanged; 0 feed entries; 12.2 PTR class tuning seen, not logged

- Official ledger: live-hotfixes 2336376 post 1 v56 (138 sections) and live-hotfixes-1215 2382684 post 1 v24 (23 sections) unchanged; pending differed only in checkedAt; installed; check-official-notes --base=HEAD passes.
- Unconfigured 12.1.7 compilation topic 2437078 re-read: post 1 still v1 (2026-12-03T02:38:43Z), December 2 section only (later posts are players plus Linxy's pin action). Still an owner change to configure.
- Wowhead RSS (40 items, newest news=384097 12-04 12:21) and blizzard-tracker posts.json (newest 12-04 18:39Z): no live 12.1.7 class tuning and no new Midnight hotfix compilation. 12.2 PTR material only: news=384096 "Mage and Warlock Nerfs in Latest Patch 12.2 PTR Class Tuning" (12-04), Linxy reply in Eclipse dev-notes topic 2437748 (12-04 18:01Z), Worldcore boss feedback topics. `PHASES.ptr` is null: nothing logged; opening the 12.2 cycle is an owner action. Writeup step read-only.

## 2026-12-04 (local scheduled run, ~15:10 UTC) — ledger unchanged; 0 feed entries; 12.2 PTR development notes posted (owner action)

- `fetch-official-notes.mjs`: live-hotfixes 2336376 (138 sections) and live-hotfixes-1215 2382684 (23 sections) unchanged; pending equal to the ledger apart from checkedAt, installed; check-official-notes --base=HEAD passes.
- Unconfigured 12.1.7 compilation topic 2437078 re-read: post 1 still v1 (2026-12-03T02:38:43Z), December 2 section only. Still an owner change to configure.
- Wowhead RSS (40 items, newest news=384056 12-04 09:00) and blizzard-tracker posts.json (newest 12-04 00:37Z). No retail class tuning and no new Midnight hotfix compilation since 12-03 (news=384093 is the 12.1.7 UI-settings fix, no class content; 384091/topic 2403040 are WoW: Forever hotfixes). **12.2 "Eclipse" PTR Development Notes are out**: forum topic 2437748 (created 2026-12-03T17:52Z), Wowhead news=384070 "Midnight Season 3 Class Changes", plus S3 tier set bonuses (news=384069, feedback topic 2437755) and the healer-nerf post (news=384073). PTR material while `PHASES.ptr` is null: nothing logged; opening the 12.2 forecast cycle is an owner action. 0 feed entries.

## 2026-12-03 (local scheduled run, ~16:10 UTC) — ledger unchanged; 0 feed entries; no 12.2 PTR notes yet

- `fetch-official-notes.mjs`: live-hotfixes 2336376 post 1 v56 (138 sections) and live-hotfixes-1215 2382684 post 1 v24 (23 sections) unchanged; pending equal to the ledger apart from checkedAt, installed; check-official-notes --base=HEAD passes.
- Unconfigured 12.1.7 compilation topic 2437078 re-read: post 1 still v1 (created and updated 2026-12-03T02:38:43Z), December 2 section only, which the nightly already logged. Still an owner change to configure.
- Wowhead RSS (40 items, newest news=384055 12-03 09:00 CST, a WoW: Forever dungeon) and blizzard-tracker posts.json (newest still the 02:38Z hotfix topic): nothing since the 13:00 nightly. No retail class tuning, no 12.2 PTR development notes (Season 3 dungeon testing and Worldcore raid testing are announcements; opening the cycle is an owner action). 0 feed entries.

## 2026-12-03 (nightly, ~13:00 UTC) — ledger unchanged; 1 live feed entry (Dec 2 hotfixes); NEW compilation topic 2437078; no 12.2 PTR notes yet

- Official ledger: live-hotfixes 2336376 post 1 v56 and live-hotfixes-1215 2382684 post 1 v24 unchanged; pending differed only in checkedAt; installed; check-official-notes --base=HEAD passes.
- **NEW "Midnight Hotfixes" compilation topic for 12.1.7: us.forums topic 2437078 "World of Warcraft: Midnight Hotfixes - December 2"** (Linxy, post 1 v1, created 2026-12-03T02:38:43Z; EU mirror 647742), found via forum search.json + blizzard-tracker posts.json + the Wowhead blue tracker. Not a configured official-notes source: adding it is an owner change (new OFFICIAL_NOTE_SOURCES row, contract entry, reviewed ledger block). Reported in the run summary.
- **Feed entry added** 2026-12-02 `kind: hotfix, realm: live` (no patch field, live-hotfix precedent), wowheadUrl news=384059, topic cited in the label. Read from topic JSON with nesting intact, cross-checked against the Wowhead RSS body. `Death Knight (class-wide)` Runeforge fix (bare DK heading, no spec block) -> specsAffected Blood/Frost/Unholy DK. The Parry/Dodge-from-stats fix sits directly under "Classes" with no class heading -> logged inside the `Non-class:` line, not attributed to any spec. Lorewalking / Omnium Folio / World fixes in the same Non-class line. No set bonus touched.
- Wowhead RSS (40 items, newest news=384059), news index page 1 and blue tracker swept. 12.2/S3 items are announcements (Eclipse overview, S3 dungeon testing 12-03, Worldcore raid testing Thursday, feedback topic 2436784): PTR material, not logged; no 12.2 PTR development notes posted yet. No PTR cycle open (owner action). Writeup step read-only; uncovered: Demonology Warlock only.

## 2026-12-02 (local scheduled run, ~15:30 UTC) — ledger unchanged; 0 feed entries; no 12.2 PTR yet

- `fetch-official-notes.mjs`: live-hotfixes 2336376 post 1 v56 (138 sections) and live-hotfixes-1215 2382684 post 1 v24 (23 sections) unchanged; pending equal to the ledger apart from checkedAt, installed; check-official-notes passes.
- Wowhead RSS (40 items, newest news=384024 12-02 09:00 CST, Talebound rewards) and forum blizzard-tracker posts.json (newest 12-02 03:04Z, the DK Runeforge bug topic 2435584): nothing since the 08:20 nightly. No retail class tuning, no new "Midnight Hotfixes" compilation topic, no 12.2 PTR build or notes (PTR announced for 12-03; opening the cycle is an owner action). 0 feed entries.

## 2026-12-02 (nightly re-run, ~08:20 UTC) — ledger unchanged; 0 feed entries; no PTR cycle open

- Official ledger: live-hotfixes 2336376 post 1 v56 and live-hotfixes-1215 2382684 post 1 v24 unchanged; pending differed only in checkedAt; installed; check-official-notes --base=HEAD passes.
- Wowhead RSS (40 items, newest news=384046 puzzle-solver site), news index page 1 and blue tracker swept: nothing new since the 04:30 run — no class tuning, no new "Midnight Hotfixes" compilation, 12.1.7 notes have no class section. 12.2 PTR opens 12-03 (owner action). Writeup step read-only; uncovered: Demonology Warlock only.

## 2026-12-02 (nightly re-run, ~04:30 UTC) — ledger unchanged; 0 feed entries; no PTR cycle open

- Official ledger: live-hotfixes 2336376 post 1 v56, live-hotfixes-1215 2382684 post 1 v24, both unchanged; pending differed only in checkedAt; installed; check-official-notes passes.
- Wowhead RSS (40 items, newest news=384045 01 Dec 21:30), news index page 1 and blue tracker swept: no class tuning, no new "Midnight Hotfixes" compilation topic. 12.1.7 known-issues topic 2435304 (v3, updated 12-02 03:07Z) has no class section (DK Runeforge bug topic 2435584 is a known issue, not tuning). Forum hotfix search hits are WoW: Forever stamina/food threads. 12.2 PTR opens 12-03: opening a cycle is an owner action.

## 2026-12-02 (nightly, ~03:20 UTC) — ledger unchanged; 0 feed entries; 12.2 PTR announced for 12-03 (owner action)

- Official ledger: live-hotfixes (2336376) post 1 v56 and live-hotfixes-1215 (2382684) post 1 v24 unchanged; pending differed only in checkedAt, installed; check-official-notes --base=HEAD passes. No new "Midnight Hotfixes" compilation topic on the blue tracker.
- Wowhead RSS (40 items, newest news=384042 12-02 01:23) + forum blizzard-tracker posts.json swept. 12.1.7 is live: the content update notes (topic 2433723, news=384023) carry no class/set-bonus section, so no patch-notes entry; known-issues topic 2435304 (Linxy, updated 12-01 19:04 PST) has no class content. **12.2 "Eclipse" announced**: overview topic 2434760 / news=384032 (12-01) says the PTR opens Thursday 2026-12-03; Worldcore raid testing schedule topic 2434846 / news=384037 (Heroic 12-03/04, Mythic 12-10/11). Opening the 12.2 forecast cycle (PHASES.ptr, thread key, contract rows, zone probe) is an OWNER action; nothing logged. Season 3 gearing (news=384031) is not class tuning. 0 feed entries. Writeup step read-only (PHASES.ptr null); uncovered: Demonology Warlock only.

## Pruned 2026-12-09 (interactive session)

Entries dated before 2026-12-02 were removed here, per this file's own "keep the newest ~20"
rule: the file had reached **200,318 bytes** in a Windows checkout, past the 200,000-byte
warning line in `src/check-skill-logs.mjs`. 141 entries -> 22. The pruned range (the
2026-09-19 local run to the 2026-12-01 local run) was read for durable lessons first, and the
ones that lived nowhere else moved into SKILL.md in the same commit, under "Lessons promoted
from `log.md` (2026-12-09 prune)": WoW: Forever posts, the forum's own staff-post feed, the EU
mirror of a compilation, the PvP heading, a section's spec scope, an outlet's computed impact,
the forum's private revision history, and the `checkedAt` stamps of a local re-fetch. The
relevance order of Wowhead's news search went into that endpoint's bullet. The 2026-10-06
prune before this one moved its own lessons under "Lessons promoted from `log.md` (2026-10-06
prune)". The rest was run narrative.
