# watch-creators run log

Keep the newest ~20 entries. Prune only in a local or interactive run, and first move into
SKILL.md any lesson that lives only in the entries being dropped: the nightly publishes data/,
dist/ and these logs but never SKILL.md, so a nightly prune can delete a rule but cannot save
it. Pruned 2026-08-15 (these four logs held 64-78 entries each, and none had ever been pruned):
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

## 2026-11-29 (nightly, ~18:55 UTC) — 44/44 feeds; queue 0 -> 1; 0 takes, 0 metaNotes

- 44/44 RSS feeds HTTP 200 (seen-set 1389). Supadata summary verdict ok, 0 requested (queue was empty; 6 counted in the 30-day window). New since the local run: Zorthas H9_jQoOTRz8 "3 Class Changes I'm Expecting for Season 3" (general creator, published 18:20 UTC; description: the 3 specs most likely to get changes in Midnight Season 3) passes the nightly keyword filter and has no transcript yet, so it was QUEUED for the transcript step (possible metaNote material; judge on transcript). Other uploads were WoW: Forever streams/guides (Psybear, Supatease, Dalaran Gaming LaX_pfeF_YQ, MadSkillzzTV, Shindigg, Bansherz, Shadarek), a Critcake key stream and items already triaged by earlier runs; all left unseen.

## 2026-11-29 (local scheduled run, ~15:10 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS discovery: 44/44 feeds 200; 448 in-cycle ids outside the four lanes (the handed-forward backlog, mostly WoW: Forever streams and shorts). 12 published since 11-28 12:00 UTC: WoW: Forever guides, streams and a PvP tier list (Dalaran Gaming 5l2zn1ABF0A and LaX_pfeF_YQ, Supatease Xmwq3s1uyqk, Bansherz, Shadarek, Shindigg, MadSkillzzTV), a Dalaran Gaming PvP duel video zLzuL0apgsE, a Critcake key stream xT73xBWoxlM, AutomaticJak mLgg-0RCa_4 (raid-design commentary, seen yesterday) and Sha otkUCKs1Zs0 ("Mythic+ Participation at an All-Time Low...", participation data from Raider IO by its description). None carries a retail spec read by title or description; all left unseen.
- Transcripts: one yt-dlp caption probe (Sha otkUCKs1Zs0) drew HTTP 429, not retried: the caption flag still holds. The queue was empty, so the in-browser queue-only lane had nothing to read. Nothing queued (fetch broadly, queue narrowly; otkUCKs1Zs0's title has no class/spec/Season signal, so the nightly's filter judges it).

## 2026-11-28 (nightly, ~18:30 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- 44/44 RSS feeds HTTP 200 (seen-set 1389). Supadata summary verdict ok, 0 requested (7 counted in the 30-day window). Unseen uploads since 11-20 triaged on title + media:description under the nightly keyword filter: WoW: Forever content, PvP duels/tier lists, key/stream VODs (Shadarek, Critcake, Shindigg, Bansherz), guide-shaped videos (Shadarek DPS how-to / route-sim guide, Megasett UI guide) and news commentary (izen Venomstones, AutomaticJak). All left unseen; nothing queued.

## 2026-11-28 (local scheduled run, ~18:00 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS discovery: 44/44 feeds 200; 448 in-cycle ids outside the four lanes (the handed-forward backlog, mostly WoW: Forever streams and shorts). 26 published since 11-26 12:00 UTC: WoW: Forever guides, streams and shorts (Supatease, Dalaran Gaming, MadSkillzzTV, Psybear, Shindigg, Shadarek, Bansherz, leak, izen Kkxdl70FeFA player stats), two Dalaran Gaming PvP duel videos, Megasett's UI guide O9VhqAgpTZE, Shadarek's dungeon-route sim how-to 0J-1Bx-nTAA, two Critcake key/raid streams, and AutomaticJak mLgg-0RCa_4 ("Blizzard Is Sorry.....Again", raid-design commentary by its description). None carries a retail spec read by title or description; all left unseen.
- Transcripts: one yt-dlp caption probe (AutomaticJak mLgg-0RCa_4) drew HTTP 429, not retried: the caption flag still holds. The queue was empty, so the in-browser queue-only lane had nothing to read. Nothing queued (fetch broadly, queue narrowly; mLgg-0RCa_4's title has no class/spec/Season signal, so the nightly's filter judges it).

## 2026-11-27 (nightly, ~19:50 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS: 44/44 feeds 200. Supadata verdict ok, 0 requested (queue empty). New since the local run: Supatease WoW: Forever shorts, Psybear Forever stream, Shindigg Forever prebis stream, Dalaran Gaming duel stream; earlier-triaged key VODs, Havoc how-to (mJJgyaX5Lsk) and Ula'tek walkthrough (SZsoiLbTJtQ) are guide-shaped. Nothing passes the nightly keyword filter as a spec read; all left unseen, nothing queued.

## 2026-11-27 (local scheduled run, ~16:20 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- RSS discovery: 44/44 feeds 200; 447 in-cycle ids outside the four lanes (the handed-forward backlog, mostly WoW: Forever streams and shorts). New since the 11-26 nightly: WoW: Forever guides and streams (leak UC7VzjyPxTM, Dalaran Gaming u5OVwu1PJ7Q, MadSkillzzTV, Shindigg, Shadarek, Psybear), Supatease shorts, a Dalaran Gaming PvP duel stream. None carries a retail spec read by title or description; all left unseen.
- Transcripts: one yt-dlp caption probe (izen TPbrqJjG9GY) drew HTTP 429, not retried: the caption flag still holds. The queue was empty, so the in-browser queue-only lane had nothing to read. Nothing queued (fetch broadly, queue narrowly; the nightly already judged TPbrqJjG9GY as system commentary with no spec reads).

## 2026-11-26 (nightly, ~20:00 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata summary verdict ok, 0 requested (queue empty; 11 counted in the 30-day window). All 44 feeds HTTP 200.
- New since the 11-25 nightly, all left unseen under the nightly keyword filter: WoW: Forever streams/shorts/guides (Supatease x9, Shadarek x2, MadSkillzzTV x2, Dalaran Gaming x2, Bansherz, Psybear, Shindigg, Sha, Kalamazi x3), key/stream VODs (Shadarek Havoc +24 x3, Shindigg, Critcake, Musguete Sub +22), PvP duels (Dalaran Gaming x2), Shadarek mJJgyaX5Lsk Havoc how-to (guide-shaped), Whispyr SZsoiLbTJtQ Ula'tek walkthrough (boss guide), AutomaticJak qzmr6qjggaI season-design commentary, Megasett and LBNinja7 shorts.

## 2026-11-25 (nightly, ~20:20 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata summary verdict ok, 0 requested (queue empty; 13 counted in the 30-day window). All 44 feeds HTTP 200.
- New since the 11-24 nightly, all left unseen under the nightly keyword filter: izen TPbrqJjG9GY "This Is BAD News | But Actually, Maybe (Perhaps) Good News" (description + chapters: Ascendant Venomstone system commentary and M+ scaling design, no spec reads), WoW: Forever streams/shorts/guides (Supatease x6, Shadarek, MadSkillzzTV, Dalaran Gaming, Bansherz, Kalamazi), key/stream VODs (Shadarek Ruby Life Pools +24 and +24 farming, Musguete Sub +22, Shindigg, Critcake), PvP duels (Dalaran Gaming).

## 2026-11-25 (local scheduled run, ~16:00 UTC) — queue 2 -> 0; 6 metaNotes, 2 takes

- Transcripts: yt-dlp drew HTTP 429 on the first caption download (one probe, not retried), so both queued videos were read through the in-browser queue-only lane (Brave, the player's own `timedtext` json3 response after toggling captions). Both read in full.
- izen vL4TdeyRpBw (11-24, 11 min, 1,947 words): 6 M+ metaNotes (Subtlety positive, Arcane mixed, Blood positive, Guardian mixed, Holy Paladin positive, Restoration Shaman mixed), each superseding his older live M+ note for that spec (Arcane 11-05, the rest 11-13). Not distilled: Arms and Elemental (top-three status only implied on screen, 11-13 notes stay live), Retribution, Devourer, Frost DK, Havoc, Feral, Windwalker (list mentions), participation figures. No tier list, so no creator-predictions panel.
- Obli RhEhlaQIOw8 (11-24, 17 min, 3,704 words): almost entirely a Season 3 design wishlist, which is not a strength read. His closing assessment is: 2 Unholy takes (raid mixed, M+ mixed) superseding his 10-03 raid and 09-24 M+ reads. No Frost take: the Frost material is a comparison inside the Unholy read, too thin to replace his 09-19 Frost reads.
- `latest` advanced for both creators. audit:creators: 0 HIGH. No RSS discovery this run (queue drain only).

## 2026-11-24 (nightly, ~21:00 UTC) — 44/44 feeds; queue 0 -> 2; 0 takes, 0 metaNotes

- Supadata summary verdict ok, 0 requested (queue empty; 15 counted in the 30-day window). All 44 feeds HTTP 200 (Zorthas needed a second fetch).
- Queued under the nightly keyword filter: izen vL4TdeyRpBw "The 2nd Least Played Week in 4 Expansions! | Midnight's Mythic+ Meta Recap" (S2 12.1.5 M+ week 13 meta recap, metaNote candidate) and Obli RhEhlaQIOw8 "The Death Knight changes we need in Season 3 of Midnight" (Frost/Unholy, may carry a live read).
- Left unseen (keyword/budget cut): WoW: Forever streams/shorts (Supatease x4, MadSkillzzTV, Bansherz, Psybear, Shindigg, Dalaran Gaming x2), PvP duels (Dalaran Gaming), key/stream VODs (Shadarek Havoc +24s and Murder Row +24, Critcake 23 resil x2, Hopeful x2, Shindigg resil push), Kalamazi stream, NeekapHere weekly news, AutomaticJak "Why Blizzard Kills Their Seasons" (design opinion).

## 2026-11-24 (local scheduled run, ~16:00 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json held 0 queued videos, so there was nothing to drain with yt-dlp; feed discovery left to the nightly.

## 2026-11-23 (nightly, ~22:20 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata summary verdict ok, 0 requested (queue empty; 19 counted in the 30-day window).
- Unseen uploads since the 11-22 nightly triaged on title + media:description under the nightly keyword filter: WoW: Forever streams/guides/shorts (Supatease x6 new, Shindigg, Bansherz, MadSkillzzTV x2, Psybear x2, Kalamazi, izen Forever first impressions, AutomaticJak 'The Forever Effect'), PvP duels (Dalaran Gaming), 12.1.7 release-date talk (Dalaran Gaming), key/stream VODs (Shadarek Havoc +24s, Critcake 23 keys, Musguete Mythic reclear, Shindigg resil push, Hopeful, LBNinja7 0-Mythic finale). None queued; left unseen per the budget/keyword-cut rule.

## 2026-11-23 (local scheduled run, ~15:30 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json held 0 queued videos, so there was nothing to drain with yt-dlp; feed discovery left to the nightly.

## 2026-11-22 (nightly, ~18:05 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata summary verdict ok, 0 requested (queue empty; 19 counted in the 30-day window).
- Unseen uploads since the 11-21 nightly triaged on title + media:description under the nightly keyword filter: WoW: Forever streams/guides/shorts (Supatease x6, Shindigg x3, Bansherz x2, MadSkillzzTV x2, Kalamazi, NeekapHere Ret pre-BiS, Megasett, Psybear, Shadarek, izen Forever dev talk), PvP duels (Dalaran Gaming), 12.1.7 release-date talk (Dalaran Gaming), stream/key VODs (Critcake 23 keys x2, Hopeful, LBNinja7), non-WoW (Maximum GTA). None queued; left unseen per the budget/keyword-cut rule.

## 2026-11-22 (local scheduled run, ~15:30 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json videos[] was empty at the 11-21 master, so there was nothing to fetch or distil. RSS discovery left to the nightly.

## 2026-11-21 (local scheduled run, ~19:00 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json videos[] was empty after the reset to the 11-21 nightly, so there was nothing to fetch or distil. RSS discovery left to the nightly (it triaged today's uploads at ~17:50 UTC).

## 2026-11-21 (nightly, ~17:50 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata summary verdict ok, 0 requested (queue empty; 22 counted in the 30-day window).
- Unseen uploads since 11-20 triaged on title + media:description under the nightly keyword filter: WoW: Forever streams/guides (Shadarek, Jedith, Dalaran Gaming, MadSkillzzTV x2, Psybear x2, Bansherz x2, Shindigg x2, Supatease shorts, Kesslive short), PvP duels (Dalaran Gaming x2), stream VODs (LBNinja7, Hopeful, Critcake M+, AutomaticJak), 12.1.7/Talebound talk (Sha), non-WoW (Maximum GTA x3). None queued; left unseen per the budget/keyword-cut rule.

## 2026-11-20 (nightly, ~18:50 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata summary verdict ok, 0 requested (queue empty; 22 counted in the 30-day window).
- Unseen uploads since 11-18 triaged on title + media:description under the nightly keyword filter: WoW: Forever streams/guides (MadSkillzzTV, Supatease, Jedith, Psybear, Shindigg, Shadarek, Bansherz, Kalamazi, Preheat, NeekapHere, AutomaticJak), PvP duels (Dalaran Gaming), key-run/raid VODs (Shadarek +23 Devourer, AutomaticJak +23, Musguete Sub +22, Critcake/Whispyr/Kalamazi raid, LBNinja7), anniversary/12.1.7/gearing talk (izen, Dalaran Gaming, Sha x2, Tettles), non-WoW (Maximum GTA streams). None queued; left unseen per the budget/keyword-cut rule.

## 2026-11-20 (local scheduled run, ~16:20 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json videos[] was empty after the reset to the 11-19 nightly (skipped 472), so there was nothing to fetch or distil. RSS discovery left to the nightly.

## 2026-11-19 (nightly, ~19:12 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata verdict ok, 0 requested (24 counted in the 30-day window). New uploads since the 11-18 nightly: WoW: Forever streams (Kalamazi, Preheat, Psybear, Shindigg, MadSkillzzTV, Shadarek, Supatease, NeekapHere), key-run/raid stream VODs (AutomaticJak +23 Altar, Critcake Mythic reclear, Bansherz, LBNinja7, Preheat main raid), PvP duels (Dalaran Gaming), anniversary/news (Dalaran, Tettles), non-WoW (Maximum GTA). None carries a Midnight spec read under the nightly keyword filter; all left unseen (keyword cut is not a durable dismissal).

## 2026-11-19 (local scheduled run, ~15:20 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json videos[] was empty after the reset to the 11-18 nightly (seen 552, skipped 472), so there was nothing to fetch or distil. RSS discovery left to the nightly.

## 2026-11-18 (nightly, ~19:05 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata verdict ok, 0 requested. New uploads since the 11-17 nightly are WoW: Forever content, key-run VODs (Shadarek, AutomaticJak, Musguete, Bansherz, Critcake), PvP duels (Dalaran Gaming), non-WoW streams (Maximum GTA) and gearing/news opinion (Sha, izen Forever drama). None carries a Midnight spec read under the nightly keyword filter; all left unseen (keyword cut is not a durable dismissal).

## 2026-11-18 (local scheduled run, ~15:20 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json videos[] was empty after the reset to the 11-17 nightly, so there was nothing to fetch or distil. RSS discovery left to the nightly.

## 2026-11-17 (nightly, ~19:30 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata verdict ok, 0 requested (queue empty; 25 counted in the 30-day window).
- 23 uploads since 11-16 noon, none queued under the nightly keyword filter: WoW: Forever (Supatease, Psybear, Kalamazi Forever Warlock builds, Bansherz, MadSkillzzTV, Shindigg), key-run streams (Critcake, Shadarek +24 Havoc, Bansherz +23 Survival POV), Dalaran Gaming PvP duels, NeekapHere weekly news roundup, Maximum/Hopeful/Reholy streams. All left unseen (keyword cuts are not durable dismissals).

## 2026-11-17 (local scheduled run, ~15:15 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json videos[] was empty after the reset to the 11-16 nightly, so there was nothing to fetch or distil. RSS discovery left to the nightly.

## 2026-11-16 (nightly, ~20:45 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata verdict ok, 0 requested (queue empty; 27 counted in the 30-day window).
- Unseen uploads since the 11-15 nightly: WoW: Forever content (Kalamazi 0H6cao9yTxA Forever Warlock sims, Psybear, Supatease, Shindigg, Bansherz, NeekapHere, Tettles), key-run POVs/streams (Bansherz, AutomaticJak, Shadarek, Critcake, Shindigg, Hopeful), Sha's tanking breakdown (guide-shaped), Dalaran Gaming PvP duels. izen C9AQaiKbUEg and Dalaran p1H6cvFzro4 discuss Blizzard's raid encounter-design blog post (no spec-strength read in title/description); not queued, left unseen.

## 2026-11-16 (local scheduled run, ~15:10 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- data/pending-transcripts.json videos[] was empty after the reset to the 11-15 nightly, so there was nothing to fetch or distil. RSS discovery left to the nightly.

## 2026-11-15 (nightly, ~17:30 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata verdict ok, 0 requested (queue empty; 27 counted in the 30-day window).
- Unseen uploads since 11-13: WoW: Forever content (Psybear BobPabHNFHQ "This Balance Druid Build Is Surely Getting Nerfed??" is tagged #WoWforever/#wowclassic, so not Midnight), key-run POVs (Shadarek, Bansherz, AutomaticJak, Shindigg, Critcake), PvP duels (Dalaran Gaming), Dalaran Gaming p1H6cvFzro4 Season 3 raid-design news (no spec reads in title/description). Nothing queued; all left unseen (no durable dismissal).

## 2026-11-15 (local scheduled run, ~15:20 UTC) — queue 1 -> 0; 0 takes, 10 metaNotes

- yt-dlp anonymous lane: HTTP 429 on the caption download (one probe, not retried). Used the in-browser lane for the one queued video: the player's own timedtext request replayed inside the Brave tab (json3, 539 caption events, 1,963 words, read in full). RSS discovery left to the nightly.
- izen LEXd87NUnDc "Season 2, Week 13 | Inspecting The Least Played M+ Week Of The Season" (2026-11-13, 10:46; general creator, so metaNotes only), 10 M+ notes: Subtlety (t=217, settled as the best spec after its nerf), Arms and Elemental (t=278, the trio still about 49% of high-key DPS), Blood positive and Guardian mixed (t=355, Guardian about two thirds of tanks on aggregate but Blood ahead at 23-24), Holy Paladin (t=405, about 70% of healers), Restoration Shaman mixed (t=530, physical groups), Retribution, Devourer and Demonology positive (t=467, off-meta specs with good weekly results).
- Superseded, same M+ lens: his 11-05 Subtlety/Arms/Elemental, 10-31 Blood/Guardian, 10-29 Holy Paladin/Restoration Shaman, 10-24 Demonology, 10-07 Devourer and 09-22 Retribution notes. His raid and season-tier-list (bracket both) notes stay live.
- Not distilled: Havoc and Beast Mastery (named only as specs seen queuing, no strength read) and the participation figures. No tier list in the video, so no creator-predictions panel.
- For a human: three older izen M+ pairs each carry two live notes (Unholy 08-16 + 10-16, Beast Mastery 08-29 + 09-22, Survival 08-29 + 09-23); not touched by this run.
- community.json: izen latest updated (generalCreators entry).

## 2026-11-14 (nightly, ~16:50 UTC) — 44/44 feeds; queue 0 -> 1; 0 takes, 0 metaNotes

- Supadata summary: verdict ok, 0 requested (queue was empty), 29 counted in the 30-day window.
- New uploads since the 11-13 nightly: WoW: Forever leveling/streams, key-run POVs (Shadarek, Bansherz, Critcake), Dalaran Gaming 12.1.5 PvP duels (out of scope), Sha's Back Seat Tanking guide; left unseen (keyword filter).
- Queued 1: izen LEXd87NUnDc "Season 2, Week 13 | Inspecting The Least Played M+ Week Of The Season" (11-13; description promises M+ best specs, possible metaNotes).

## 2026-11-14 (local scheduled run, ~15:30 UTC) — queue 2 -> 0; 0 takes, 2 metaNotes, 1 verified skip

- yt-dlp anonymous lane worked for both queued videos (no 429). RSS discovery left to the nightly.
- Musguete AzRTPWYhqzo "This is WHY Sub Rogue is KING in M+!!" (32 min): captions are in-game NPC dialogue only, no commentary. Moved to skipped[] with the reason.
- Zorthas G6xbA6g_rvw "Classes Shouldn't Change in .5 Patches" (2026-11-13, read in full; general creator, so metaNotes only): Subtlety M+ positive (t=343, still the best DPS after the Oct 27 nerf; supersedes his 2026-08-18 Subtlety M+ note, his raid note stays live) and Marksmanship negative, bracket both (t=374, the 12.1.5 talent swap as an uncompensated loss by his figure). His 2026-08-09 Marksmanship note is an M+ tier placement, a different lens, left live.
- Not distilled: Devourer (Void-Scarred fix good but late; no current strength read), the Unholy buff-then-nerf history, and a general "balance looks better" remark. No tier list in the video, so no creator-predictions panel.
- community.json: Zorthas latest updated (generalCreators entry, not overrides-managed).

## 2026-11-13 (nightly, ~18:10 UTC) — 44/44 feeds; queue 0 -> 2; 0 takes, 0 metaNotes

- Supadata summary: verdict ok, 0 requested (queue was empty), 29 counted in the 30-day window.
- 61 unseen uploads since 11-11: WoW: Forever leveling/PvP clips, retail key-run POVs and streams, PvP duels (Dalaran Gaming 12.1.5 duels — PvP, out of scope), izen's M+ dungeon-pool video (no spec read in title/description; left unseen).
- Queued 2 in keyword scope: Musguete AzRTPWYhqzo "This is WHY Sub Rogue is KING in M+!!" (Subtlety in scope; key run with a spec-strength title) and Zorthas G6xbA6g_rvw "Classes Shouldn't Change in .5 Patches" (general creator; possible metaNotes).

## 2026-11-13 (local scheduled run, ~15:30 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty, so nothing to fetch (queue-only scope). No feed diff run this time; nothing added to any lane; the unfiltered sweep stays undone.

## 2026-11-12 (nightly, ~18:40 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata verdict ok, 0 requested (queue empty). 168 unseen uploads dated 11-04 on: ~108 WoW: Forever leveling/guides, the rest key-run POVs and streams, Dalaran Gaming PvP duels, and talks with no spec read in title/description (izen yXD9Rrs9H2w dungeon pool, qvLsfu_Q-uM raid difficulty, zz_JPeU7emM raid nerfs; NeekapHere ZyPvtHUxAw8 raid difficulties). Dalaran Gaming dz1VdnAdTt8 "Surprise Class Tuning (Shaman Nerfs, Free Gold Buffs)" matches the WoW: Forever Nov 10 hotfixes, not retail. None queued; all left unseen.

## 2026-11-12 (local scheduled run, ~15:15 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty, so nothing to fetch (queue-only scope). Seen 552, skipped 471, unchanged by this run. All 44 feeds answered a read-only diff: 438 unseen videos dated on or after 2026-06-18. New since the 11-11 nightly: WoW: Forever leveling and PvP, key-run POVs and streams, and izen yXD9Rrs9H2w "Investigating The Claims of The Mythic+ Dungeon Pool Being Cringe" (11-11; dungeon-pool talk, no spec read in title or description). Nothing added to any lane; the unfiltered sweep stays undone.

## 2026-11-11 (nightly re-run, ~18:05 UTC) — 44/44 feeds; queue 2 -> 0; 0 takes, 5 metaNotes

- Supadata fetched both queued videos. izen BSc3DUC1WHE ("12.1.5 Mythic+ Week 12 Meta Update", 11-05): 5 M+ metaNotes — Subtlety positive, Assassination mixed, Arms positive, Elemental positive, Arcane negative — each superseding his 10-29 M+ read for that spec. Not distilled: tank (Blood/Guardian popularity restates his 10-31 read), healer status quo (unchanged from 10-29), and the "second clump" (Feral, Windwalker, Ret, Havoc, Devourer, Frost DK), which is list membership only.
- NeekapHere xglEKOfSohU -> skipped[]: WoW: Forever level-40 Ret capstone testing, not Midnight.
- New unseen uploads since 11-03 are key-run POVs, streams, WoW: Forever, and izen's raid-difficulty/encounter-nerf/open-world talks (zz_JPeU7emM, qvLsfu_Q-uM, gIOJmuXULhE) with no spec read in title/description; none queued, left unseen.

## 2026-11-11 (nightly, ~16:00 UTC) — 44/44 feeds; 2 queued; 0 takes, 0 metaNotes

- Supadata ok, 0 requested (queue empty). Unseen since 11-04: mostly WoW: Forever leveling, key-run POVs/streams and PvP duels; left unseen (keyword filter).
- Queued: izen BSc3DUC1WHE "12.1.5 Mythic+ Week 12 Meta Update" (11-05) and NeekapHere xglEKOfSohU "Unsealed Wrath! New Ret Paladin Capstone Testing" (11-10; may be 12.1.7 PTR content, frame as preview if so). izen's 11-07 raid-nerf and 11-09 raid-difficulty talks left unseen (no spec reads per descriptions).

## 2026-11-11 (local scheduled run, ~15:30 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty, so nothing to fetch (queue-only scope). Seen 552, skipped 470, unchanged. Feeds not re-diffed this run; the nightly that does discovery has not published since 11-04, so new videos since then are undiscovered.

## 2026-11-10 (local scheduled run, ~15:30 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty, so nothing to fetch (queue-only scope). Seen 552, skipped 470, unchanged. Feeds not re-diffed this run; the unfiltered sweep stays undone.

## 2026-11-06 (local scheduled run, ~15:15 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty, so nothing to fetch (queue-only scope). Seen 552, skipped 470, unchanged. Feeds not re-diffed this run; the unfiltered sweep stays undone.

## 2026-11-05 (local scheduled run, ~15:15 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty, so nothing to fetch (queue-only scope). All 44 feeds answered a read-only diff: 435 unseen videos dated on or after 2026-06-18, the newest mostly WoW: Forever launch streams. Nothing added to any lane; the unfiltered sweep stays undone.

## 2026-11-04 (nightly, ~18:20 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- 44/44 feeds HTTP 200. Supadata ok, 0 requested (queue empty). New uploads since 11-02 are WoW: Forever/Talebound content, key-run POVs and streams, PvP duels/tier lists, and izen's open-world player-power talk (no spec reads): none pass the nightly keyword filter; left unseen, 0 queued.

## 2026-11-04 (local scheduled run, ~15:25 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty, so nothing to fetch (queue-only scope). All 44 feeds answered a read-only diff: 432 unseen videos dated on or after 2026-06-18, the newest mostly WoW: Forever. Nothing added to any lane; the unfiltered sweep stays undone.

## 2026-11-03 (nightly, ~18:15 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes, 0 metaNotes

- Supadata verdict ok: 0 requested (queue empty; 51 counted in the 30-day window).
- RSS: 44/44 feeds 200. New since the last nightly are key-run POVs/streams (Shadarek, Bansherz, Critcake, Shindigg, Whispyr), WoW: Forever content (leak, Supatease, Jedith, Tettles, Psybear's Forever Druid changes, Dalaran Gaming), Talebound, PvP duels and guides (AutomaticJak triage healing): none pass the nightly keyword filter; left unseen, 0 queued.

## 2026-11-03 (local scheduled run, ~15:20 UTC) — queue 0 -> 0; 0 takes, 0 metaNotes

- pending-transcripts.json videos[] empty (the 11-02 nightly drained both). Nothing to fetch; no RSS re-sweep (queue-only scope).

## 2026-11-02 (nightly, ~20:35 UTC) — 44/44 feeds; queue 2 -> 0; 0 takes, 2 metaNotes

- Supadata verdict ok: 2 requested, 2 fetched (55 counted in the 30-day window).
- izen yv5fMo14vXM "12.1.5 Mythic+ Top Specs" (2026-10-31, Blood DK vs Guardian for high keys): 2 M+ metaNotes (Blood positive, Guardian positive; he calls them even), superseding his 2026-10-29 M+ notes for both specs.
- AutomaticJak fAvaNiiKvJo "The S2 M+ Falloff": ~33-second clip on low S2 key volume, no spec read -> skipped[].
- RSS: 44/44 feeds 200. New since the last run are key-run streams/POVs (Shadarek, Bansherz, Critcake, Shindigg), WoW: Forever and Talebound content, and PvP duels: none pass the nightly keyword filter; left unseen, 0 queued.

## 2026-11-02 (local scheduled run, ~15:25 UTC) — queue 2 -> 2; 0 takes, 0 metaNotes

- izen yv5fMo14vXM "12.1.5 Mythic+ Top Specs": anonymous yt-dlp (android client) reached the subtitle step and got HTTP 429 on timedtext; one retry without the android client, 429 again. Stopped there; AutomaticJak fAvaNiiKvJo not attempted. Browser caption lane not attempted (it also drew 429 on 10-30). Both stay in videos[] for the nightly's Supadata drain. No RSS re-sweep (queue-only scope).

## 2026-11-01 (nightly, ~17:00 UTC) — 44/44 feeds; 0 takes; queue 0 -> 2

- Supadata ok, 0 requested (queue empty), 55 counted requests in the 30-day window.
- Queued 2 (keyword filter): izen yv5fMo14vXM "12.1.5 Mythic+ Top Specs" (10-31; tank debate per description); AutomaticJak fAvaNiiKvJo "The S2 M+ Falloff" (11-01). Left unseen: Bansherz s3eLacFCfAo / K5GLVoEfP1E (MM key runs with logs), YoDaTV L5GBwGizRUg (Blood DK damage guide), Tactyks DbEq6GIOHbY and other WoW: Forever uploads, PvP duels, key PoVs and streams. 0 metaNotes.

## 2026-10-31 (local scheduled run, ~18:00 UTC) — queue 1 -> 0; 0 takes, 0 metaNotes

- Anonymous yt-dlp captions worked again for the first time in several local runs: Nintern 0zMa_NjtScE "Let's Talk About Annihilator..." (10-31, 26 min) read in full -> skipped[]. It is a hero-talent design critique of Annihilator against Void-Scarred, with redesign ideas for 12.2; no Devourer or Vengeance strength or tuning read.
- For a human: in that video Nintern says he is now the Method Devourer Demon Hunter guide writer. His credential in community.json does not say so yet; widening it is an owner edit.
- Next fetch, Tactyks DbEq6GIOHbY "Massive TANK TUNING Right Before WoW Forever Launch" (10-31), drew HTTP 429 on the caption download; stopped the sweep there per the 429 rule. Left UNSEEN, not queued: Wowhead's only new class tuning item is for WoW: Forever (news "Massive Talent Tree Changes to Druids and Paladins"), out of scope, so it should not spend metered requests. Next local run can fetch it free. Dalaran e384LFYBqjs ("WoW Into An ARPG", 10-31) also left unseen, not attempted.

## 2026-10-31 (nightly, ~15:55 UTC) — 44/44 feeds; 11 metaNotes distilled; queue 2 -> 1

- Supadata ok: 2 requested, 2 fetched (57 counted requests in the 30-day window). izen CmN6itxLO_Y "Mythic+ in 12.1.5: The New Top 3 | The Fall Of Arcane | BDK vs Guardian Cage Match" (2026-10-29, 504 chunks) -> 11 M+ metaNotes framed "Season 2 live (12.1.5)": Subtlety positive (still #1 after the nerf, 28% -> 20% in 20+ keys), Arms positive, Elemental positive (weak priority damage noted), Arcane negative (S -> A, ~180 score behind), Havoc mixed, Assassination positive, Feral mixed, Guardian positive, Blood positive (very highest keys), Holy Paladin positive, Restoration Shaman mixed. Superseded 12 older izen M+-lens notes (two live Havoc ones, 10-07 and 10-10); his 10-18 "both" notes left live (different lens). Frost DK / Windwalker / Devourer / Outlaw / Ret were list-mentions only, Holy Priest explicitly not a read: not distilled. izen latest updated.
- Sha V3g3e81pEjI "Yapping about Season 2..." (845 chunks) read: season rant, no Brewmaster strength read -> skipped[].
- Queued 1: Nintern 0zMa_NjtScE "Let's Talk About Annihilator..." (10-31, Devourer/Havoc scope). Left unseen: WoW: Forever uploads (Tactyks DbEq6GIOHbY tank tuning, NeekapHere, Psybear, Supatease, Dalaran e384LFYBqjs), Bansherz K5GLVoEfP1E MM key PoV, PvP duels, key PoVs and streams.

## 2026-10-30 (nightly, ~16:55 UTC) — 44/44 feeds; 3 takes distilled; queue 1 -> 2

- Supadata ok: o13UUnglWvQ (Dalaran Gaming, "The 5 BEST Specs For Mythic+ In Patch 12.1.5", 2026-10-29) fetched, 319 chunks. Distilled 3 live 12.1.5 M+ takes inside his scope: Elemental Shaman buff (best ranged pick, utility kit), Subtlety Rogue buff (still very strong after the first nerf, more nerfs expected), Assassination Rogue buff (not far behind Subtlety). Superseded his 10-28 and 08-24 M+ Subtlety takes and 08-24 M+ Assassination take. Arms, Blood DK, Holy Paladin picks outside his classes; bear-druid passing mention not a read. Not a ranked list, so no creator-predictions panel.
- Queued 2 (keyword filter): izen CmN6itxLO_Y "Mythic+ in 12.1.5: The New Top 3 | The Fall Of Arcane | BDK vs Guardian Cage Match" (10-29); Sha V3g3e81pEjI "Yapping about Season 2..." (10-28). Left unseen: key/raid VODs, PvP duels, WoW: Forever leveling/addon content, Shindigg's Sub-nerf raid stream (Subtlety outside his Outlaw/Assassination scope).

## 2026-10-30 (local scheduled run, ~14:00 UTC) — 0 takes; queue 1 -> 1

- Queue drain: the one queued video, Dalaran Gaming o13UUnglWvQ "These 5 Specs Are ABSOLUTELY DESTROYING Mythic+ in 12.1.5" (2026-10-29, 614 s, not was_live), got no captions. yt-dlp (android client) HTTP 429. Browser lane (Brave, logged in, CC on): the player's own pot-bearing timedtext json3 request also came back 429, so stopped there, no retries. Left queued for the nightly's Supadata lane. 0 takes, 0 metaNotes.

## 2026-10-29 (nightly, ~17:07 UTC) — 44/44 feeds; 1 take distilled; queue 1 -> 1

- Supadata ok: 1 requested, 1 fetched (55 counted requests in the 30-day window). YoDaTV jF-D_m2DIlA "A QUICK Prot Pal Talents Update for 12.1.5..." (2026-10-28, 121 chunks) distilled into one Protection Paladin M+ take, mixed, t=131, framed "Season 2 live (12.1.5)": after timing every +22 mostly in pugs it felt comfortable, Solace healing very strong in AoE (25%+ of his healing, 30-40% on trash), damage the one problem (a bit low vs Blood DK, maybe above Guardian geared). Supersedes his 2026-10-23 M+ take (B, "probably the worst tank"). Talent-choice details not distilled. Paladin latest updated. Wowhead byline, so no firewall (owner decision 2026-10-06).
- Queued 1: Dalaran Gaming o13UUnglWvQ "The 5 BEST Specs For Mythic+ In Patch 12.1.5 | WoW Meta Update" (2026-10-29; takes only for his scoped specs). Left unseen: Maximum f4aocza_1BQ (RWF manifesto reaction) and ZnlH9PE69ZM (stream), Psybear/Tactyks/Jedith/Kalamazi/Supatease WoW: Forever uploads, Dalaran gEeisrRx9XY (PvP) and oNSHD0vQXAs (housing), izen dSdAXw3fWN8 (drama), Sha V3g3e81pEjI, Shindigg 6YywELuKeqw/YjMn0-CNpG4, key PoVs and streams (YoDaTV, Shadarek, Bansherz, Whispyr, Critcake, LBNinja7, MadSkillzzTV). 0 metaNotes.

## 2026-10-29 (local scheduled run, ~14:15 UTC) — 2 takes distilled; queue 3 -> 1

- Dalaran Gaming uHpG5CnzGVE (2026-10-28, yt-dlp captions): one live 12.1.5 Mythic+ Subtlety take, buff, t=9331; supersedes his 2026-10-27 M+ take (hEkrgB_5EQU). His Assassination/Outlaw group-finder remark is not a strength read and was not distilled. Rogue latest updated.
- Preheat sv7VFOGWx70 (2026-10-28, yt-dlp captions): group Mythic raid stream; only his own-voice lines distilled. One live 12.1.5 raid Fire take, neutral (in his read the ~5% buff does not make Fire competitive: playing it "for science", and his guide-refresh footage is "not getting a great impression"), t=1555. His 2026-08-09 Fire take is bracket both, a different lens, so not superseded. Raid-mates' Fire asides not attributed. Mage latest updated.
- YoDaTV jF-D_m2DIlA stays queued: yt-dlp captions HTTP 429. The browser caption lane was not attempted.

## 2026-10-28 (nightly re-run, ~20:40 UTC) — 44/44 feeds; 2 takes distilled; queue 3 -> 3

- Supadata ok: 3 requested, 2 fetched (hEkrgB_5EQU 2725 chunks, yNuLD4HPm7I 122), sv7VFOGWx70 (Preheat Fire Mythic raid stream) unavailable, retry after 2026-10-29T20:39Z, stays queued. 56 counted requests in the 30-day window.
- Distilled 2 takes, both Subtlety Rogue, bracket mplus, sentiment buff, framed "Season 2 live (12.1.5)": Dalaran Gaming hEkrgB_5EQU (reset-day stream: played keys after the Oct 27 nerf and judged it barely changed anything; t=7982) and Musguete yNuLD4HPm7I (before/after clips and logged +24 keys: about 20-30k DPS lost, still the best M+ spec; t=83). Each supersedes that creator's pre-test reaction to the same nerf (Dalaran 2026-10-24 "both" nerf, Musguete 2026-10-23 "both" mixed). Judgment call for the owner: those older takes were bracket "both", so the supersession also retires the creators' only live raid-lens Subtlety read; kept rather than leaving two dated reads of the same nerf averaged in the M+ lens. The Dalaran stream is mostly WoW: Forever name-reservation and PvP chat (not distilled); his "wonder if Outlaw/Assassination can be played now" remark is anticipation, not a read. Musguete's aside about swapping to Assassination in some dungeons is too ASR-garbled ("as a rogue") to attribute; not distilled.
- Queued 2 (keyword match, in scope): Dalaran Gaming uHpG5CnzGVE "BLIZZARD NERFED SUBTLETY...BUT ITS STILL THE BEST DPS IN THE GAME?" (10-28 stream) and YoDaTV jF-D_m2DIlA "A QUICK Prot Pal Talents Update for 12.1.5" (spec in title; may prove guide-shaped). Left unseen as before: Shindigg 6YywELuKeqw (Sub, outside his Outlaw/Assassination scope), Sha V3g3e81pEjI, Dratnos vault B7UZvDynBo0, Bansherz tLllOxDF55I key PoV, WoW: Forever / PvP / drama uploads, key PoVs and streams. Registry latest updated for Dalaran Gaming (Rogue entry) and Musguete. 0 metaNotes.

## 2026-10-28 (nightly, ~16:51 UTC) — 44/44 feeds; queue 0 -> 3; 0 takes

- Supadata ok, 0 requested (queue was empty). Queued 3 in-scope: Dalaran Gaming hEkrgB_5EQU (Sub Rogue nerf livestream, now a VOD per the 10-28 local probe), Musguete yNuLD4HPm7I "Why Everyone is Wrong About the Sub Rogue Nerfs!" (Rogue scope incl. Subtlety), Preheat sv7VFOGWx70 "LIVE: Testing Fire Buffs - Mythic Raid" (published 00:23, a VOD by now). Left unseen: Shindigg 6YywELuKeqw "HOW NERFED IS SUB ROGUE??" (his scope is Outlaw/Assassination, not Subtlety; bare Twitch-link restream), Sha V3g3e81pEjI (season commentary), Tactyks/leak/Supatease/Dalaran Sl4ScXzWh90 (WoW Forever), Dratnos vault, key PoVs and streams (Bansherz, Whispyr, Kalamazi, Critcake, MadSkillzzTV, AutomaticJak, Megasett, YoDaTV). 0 takes, 0 metaNotes.

## 2026-10-28 (local scheduled, ~14:10 UTC, before today's nightly) — queue 0 -> 0; one probe, no captions; 0 takes

- Queue empty, so nothing to drain. One yt-dlp probe (android client) on Dalaran Gaming hEkrgB_5EQU "BIG SUBTLETY ROGUE NERF THIS WEEK!": metadata answered (8,684 s, `was_live` True, uploaded 2026-10-27) but no caption track was written; a long live VOD has no local route, so it stays unseen for the nightly's Supadata lane. No sweep after that. 0 takes, 0 metaNotes, nothing queued or skipped.

## 2026-10-27 (nightly re-run, ~20:35 UTC) — 44/44 feeds; queue 0; nothing distilled

- Supadata ok, 0 requested (queue empty). No uploads newer than the ~20:06 poll. Dalaran Gaming hEkrgB_5EQU (Sub Rogue nerf livestream) still left unseen for its VOD; a yt-dlp metadata probe on it hit the runner "Sign in to confirm you're not a bot" wall, so I backed off. Bansherz tLllOxDF55I "Pre-Buff MM, Does it Need Buffs?" stays unseen as a key PoV (same call as the earlier run). 0 takes, 0 metaNotes.

## 2026-10-27 (nightly re-run, ~20:06 UTC) — 44/44 feeds; queue 0; nothing distilled

- Supadata ok, 0 requested (queue empty). New since the ~16:05 poll: Supatease bu8_fZiE6mI and Dalaran Gaming Sl4ScXzWh90 (WoW Forever), AutomaticJak CowBQCRb91E, Critcake lBg8hwnYG0E, MadSkillzzTV vl9pQFltKaI (key streams): left unseen. Dalaran Gaming hEkrgB_5EQU "BIG SUBTLETY ROGUE NERF THIS WEEK!" is an upcoming livestream (yt-dlp: "live event will begin in 7 minutes"), left unseen so its VOD is picked up next run (Dalaran is unscoped on Rogue). 0 takes, 0 metaNotes.

## 2026-10-27 (nightly re-run, ~16:05 UTC) — 44/44 feeds; queue 2 -> 0; 10 metaNotes

- Supadata ok, 2 fetched. izen L4LNAG87abo "Best Raid Specs in 12.1.5" (2026-10-26) distilled into 10 raid metaNotes framed "Season 2 live (12.1.5) — raid outlook": Subtlety positive, Augmentation positive, Arcane neutral (fell to average), Shadow mixed, Restoration Druid / Holy Priest / Preservation positive, Mistweaver and Restoration Shaman negative, Holy Paladin mixed. 13 older live izen raid-lens notes for those specs superseded (bracket "both" and M+ notes left live). Deaths/squishiness and per-boss Windwalker/Assassination swings not distilled (fight artifacts); Unholy, Devourer, Discipline remarks too thin. izen `latest` advanced. Boss names avoided in notes (ASR mangles them).
- AutomaticJak FY6vocZJIyw "Season 2's Massive Falloff" read and moved to skipped[] (M+ participation and gearing incentives, no spec read).
- New since the last poll: leak a-mgbJoJhlE (WoW Forever pet guide, other product) and Megasett ZlHhDlfZ_7w (key stream): left unseen, not queued.

## 2026-10-27 (local scheduled, after today's nightly) — caption 429 persists; queue 2 -> 2; 0 takes

- Tried the first queued video (izen L4LNAG87abo) with yt-dlp: info fetch fine, caption download HTTP 429 with `player_client=android`, and again on one paced retry without it. Same IP-scoped timedtext flag as 10-24/10-25, now four days. Stopped there per the one-probe rule; AutomaticJak FY6vocZJIyw not attempted. Both stay queued for the nightly's Supadata lane. No RSS re-sweep (the nightly read 44/44 feeds about an hour earlier). 0 takes, 0 metaNotes.

## 2026-10-27 (nightly, ~14:05 UTC) — 44/44 feeds; queue 0 -> 2; 0 takes

- 44/44 channel feeds HTTP 200 (660 entries). Supadata summary ok, 0 requested (queue was empty). Queued (keyword-matched, in scope): izen L4LNAG87abo "Best Raid Specs in 12.1.5 | Post Mid-Season Patch DPS & HPS Results" (general creator, metaNotes lane) and AutomaticJak FY6vocZJIyw "Season 2's Massive Falloff". Other uploads since the last poll are key PoVs / streams (Bansherz tLllOxDF55I MM key PoV, Shindigg acKjoqRMFr8, Sha tYGd8Eq_q34, Megasett, Kesslive, Critcake, Whispyr), WoW Forever and PvP duel content: left unseen. 0 takes, 0 metaNotes.

## 2026-10-26 (nightly re-run, ~16:57 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes

- 44/44 feeds 200 (660 entries). Transcript summary ok, 0 requested. New since ~15:50: 8 YoDaTV uploads 16:33-16:45 (seven +22/+24 key PoVs; z_svWOkNWWI "How to Survive the First Boss of Murder Row as Prot Paladin!", a boss-survival guide, guide-shaped). None queued, all left unseen. 0 takes, 0 metaNotes.

## 2026-10-26 (nightly re-run, ~15:50 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes

- Supadata summary ok, 0 requested (queue empty). 44/44 channel feeds HTTP 200 (660 entries). No uploads since the ~15:12 poll (newest still Bansherz 7vgH5COPUL0, 14:00Z). None queued. 0 takes, 0 metaNotes.

## 2026-10-26 (nightly re-run, ~15:12 UTC) — 44/44 feeds; queue 0 -> 0; 0 takes

- Supadata summary ok, 0 requested (queue empty). 44/44 channel feeds HTTP 200 (660 entries). Since the ~13:50 poll: Bansherz 7vgH5COPUL0 (charity raid-affix stream) and Psybear 3g81U26wrBI (WoW Forever Feral), neither in scope; left unseen, none queued. 0 takes, 0 metaNotes.

## 2026-10-26 (local scheduled, after today's nightly) — queue empty; no fetch; 0 takes

- The nightly drained the queue (2 -> 0) and read 44/44 feeds about 20 minutes earlier, so there was nothing queued to fetch and no RSS re-sweep. No yt-dlp request made, so whether the caption 429 of 10-24/10-25 has cleared is untested. 0 takes, 0 metaNotes.

## 2026-10-26 (nightly, ~13:50 UTC) — 44/44 feeds; queue 2 -> 0; 2 takes, 13 metaNotes

- Supadata summary ok: 2 requested, 2 fetched (AlIT9jruzMY, YUpQ1W71a9Y).
- Shadarek AlIT9jruzMY "Which Demon Hunter spec is Best for Mythic+?" (10-25): 2 M+ takes framed "Season 2 live (12.1.5)". Havoc mixed (Fel-Scarred sims about 12% over Aldrachi Reaver and is his pug pick; Aldrachi a funnel spec for organized groups that he still thinks may be a top spec this season). Devourer buff (Annihilator sims about 12% over Fel-Scarred, 26% over Aldrachi; easier than last season; tanky to about +22). Superseded his 09-23 Havoc M+ and 10-03 Devourer M+ takes; his 09-23 Havoc raid and 09-19 Devourer both-lens takes stay live. No tier list, no panel.
- izen YUpQ1W71a9Y "First Specs Tuning of 12.1.5" (10-24, on the announced Oct 27 tuning): 13 metaNotes. M+: Subtlety +, Assassination mixed, Arcane −, Feral mixed, Restoration Druid −, Marksmanship −, Fire −, Destruction −, Demonology +. Raid: Feral −, Restoration Druid +, Marksmanship mixed. Both: Affliction −. Superseded 17 older izen metaNotes in the same spec and lens (exact bracket, or the patchContext's raid/M+ outlook where bracket is absent). Elemental and Arms ("nothing changed") not distilled. izen latest updated.
- RSS: 44/44 channel feeds 200 (660 entries). 16 uploads since 2026-10-25T14:00Z not in any lane: WoW Forever (Tactyks, Psybear ×2, Supatease ×2, NeekapHere, Kalamazi), streams and key PoVs (Bansherz ×3, Hopeful ×2, Megasett, YoDaTV, Shindigg), Dalaran Gaming PvP duels. None queued, left unseen.

## 2026-10-25 (local scheduled, after today's nightly) — caption 429 on the first fetch; 0 takes; queue 2 → 2

- No RSS re-sweep: the nightly read 44/44 feeds about an hour earlier. yt-dlp (2026.07.04, android client, json3, `--sleep-requests` 3) drew HTTP 429 on the caption download for izen YUpQ1W71a9Y; one retry without the android client (sleep-requests 15) also drew 429, so the lane stopped there. YUpQ1W71a9Y and Shadarek AlIT9jruzMY stay queued. 0 takes, 0 metaNotes, no predictions panels.

## 2026-10-25 (nightly, ~14:40 UTC) — 4 queued transcripts distilled: 21 takes, 13 superseded; queue 4 -> 2

- 44/44 feeds HTTP 200. Supadata summary verdict ok, 4 requested / 4 fetched (61 counted requests in the 30-day window).
- YoDaTV _2A45veCt-4 (Bear vs BDK redo, 10-23): Blood M+ buff, Guardian M+ mixed. Same-dated as his 10-23 tier-list takes, so nothing superseded.
- LBNinja7 JmnjFUK1_cs (healer balance, 10-24): raid (WCL final three Mythic bosses) Pres buff, Holy Priest buff, Resto Druid buff, Mistweaver mixed, Resto Shaman nerf, Holy Paladin nerf; M+ (leaderboard top 100-500) Holy Paladin buff, Resto Shaman buff, Holy Priest buff, Disc mixed, Resto Druid nerf, Mistweaver mixed. Disc raid not distilled (no spec read). Superseded his six 09-18 M+ takes, his 09-18 Holy Priest and Resto Shaman raid takes and both 10-02 Mistweaver raid takes.
- Dalaran Gaming ZlqJuSOXVPc (Oct 27 tuning, 10-24): Feral buff, Resto Druid M+ buff, MM buff, Fire buff, Subtlety nerf. PvP section (Resto Shaman HST, Holy Paladin, Preservation, Frost, MM PvP lines) and the out-of-scope Warlock segment not distilled. Superseded his 10-04 Sub (both), 10-05 MM 12.1.5 preview (both) and 08-22 Resto Druid M+ takes.
- Kesslive AznS7nxp3Z4 (why people don't play Evoker, 10-23): Devastation and Augmentation M+ nerf (bottom of 99th-percentile damage; Dev's reverse-execute mastery in keys). The rest is population/design discussion, not distilled.
- Queued 2 (keyword filter): Shadarek AlIT9jruzMY "Which Demon Hunter spec is Best for Mythic+?", izen YUpQ1W71a9Y "First Specs Tuning of 12.1.5". Left unseen: Shadarek XaobqfpJ8Ro and YoDaTV EnLSAMRqN1k (Subtlety nerf takes, outside their registered scope), key PoVs, streams, WoW Forever and PvP uploads.
- 0 metaNotes, 0 prediction panels (no tier list in any of the four).

## 2026-10-24 (local scheduled, after today's nightly) — 2 of 6 queued captions fetched, then 429; 5 takes; queue 6 → 4

- No RSS re-sweep: the nightly read 44/44 feeds about 20 minutes earlier. yt-dlp (android client, 2026.07.04, json3, `--sleep-requests` 1.5 then 3) fetched Kalamazi GDCit6vtR1c and Musguete DCJenKX1uXA, then drew HTTP 429 on the caption download for YoDaTV _2A45veCt-4. One retry without the android client (sleep-requests 15) also drew 429, so the sweep stopped there. _2A45veCt-4, JmnjFUK1_cs (LBNinja7), ZlqJuSOXVPc (Dalaran Gaming) and AznS7nxp3Z4 (Kesslive) stay queued.
- Kalamazi "We Are Saved! BIG Warlock Buffs & Bug Fixes!" (2026-10-24): 4 live 12.1.5 takes on the October 27 Warlock tuning and the same-day summon/pet hotfix. Affliction raid (buff), Demonology raid (buff), Demonology M+ (buff), Destruction M+ (buff; he expects it not to move the M+ pick off Demonology). These supersede his 08-29 Affliction raid, 08-29 Demonology raid, 09-05 Demonology M+ and 08-29 Destruction M+ takes. His 08-29 Affliction M+ and 08-26 Destruction raid takes stay live (no new read in those lenses). The video's boss names are ASR-mangled, so the takes name no encounter.
- Musguete "Are Sub Rogues Still Viable? Nerf Analysis" (2026-10-23): 1 live 12.1.5 Subtlety take (mixed, both brackets), superseding his 10-21 Trickster guide take: the 8% nerf leaves Subtlety on top in his 10%-off log check, and Trickster still beats Deathstalker.
- Neither video publishes a tier list or rank order, so there are no predictions panels. 0 metaNotes. `latest` updated for both creators; both ids left `videos[]` in the same edit.

## 2026-10-24 (nightly, ~14:10 UTC) — 44/44 feeds; queue 0 -> 6; 0 takes, 0 metaNotes

- Supadata summary ok, 0 requested (queue was empty).
- RSS: 44/44 channel feeds 200 (79 transcribable entries). 31 uploads since 2026-10-23T14:00Z not in any lane; most react to the Oct 27 class tuning post (Sub nerf).
- Queued (spec read in title, inside the creator's scope): Kalamazi GDCit6vtR1c (Aff/Destro buffs), Musguete DCJenKX1uXA (Sub nerf analysis), YoDaTV _2A45veCt-4 (Bear vs BDK M+), LBNinja7 JmnjFUK1_cs (healer balance), Dalaran Gaming ZlqJuSOXVPc (Sub nerfs + weekly tuning), Kesslive AznS7nxp3Z4 (why few play Evoker).
- Not queued, left unseen: YoDaTV EnLSAMRqN1k and Shadarek XaobqfpJ8Ro (Sub Rogue nerf reactions, outside their scope), Supatease lJbugv3zssc / SJx7jbEOdBg / wSIRzX1qEJI / oNNOVOCqbrE / 2UX8auwV54w / yVX3i6dKFWU (Shorts, PvP, WoW Forever), key PoVs and streams (Bansherz ×2, Megasett, Shindigg, Hopeful ×2, Critcake, AutomaticJak, Shadarek, Tactyks, Dalaran Gaming duels), YoDaTV sk2F5EXip8c (route tech), Dalaran zWpvtPz_Vqo (gearing), WoW Forever (MadSkillzzTV, Jedith, Psybear ×2, leak).

## 2026-10-23 (nightly, ~15:40 UTC) — 9 YoDaTV takes, 7 izen metaNotes, 1 prediction panel; queue 3 -> 0

- Supadata summary ok: 3 requested, 3 fetched (G5wOwgKeXEI, P-FidfzJWag, ixeTGwL58WM).
- izen G5wOwgKeXEI "Mythic+ Meta in 12.1.5 | Arcane Had To Lose For Subtlety to WIN" (10-22): 7 M+ metaNotes framed "Season 2 live (12.1.5)": Subtlety +, Assassination −, Arcane −, Elemental +, Arms +, Guardian +, Holy Paladin +. Superseded his older live M+ metaNotes for those seven specs (the 10-16 recap, plus the 10-10 funnel reads for Arcane/Assassination/Elemental and the 08-29 Arcane read), 11 in all. Not distilled: Blood (only "even" with Guardian), Unholy and Havoc (passing mentions). izen latest updated.
- YoDaTV P-FidfzJWag "The FINAL Tierlist for Midnight Season 2 Mythic+..." (10-23): 9 M+ takes inside his scope, each superseding his previous live M+ take for that spec: Blood buff, Guardian mixed, Vengeance mixed (now behind Guardian), Prot Warrior nerf, Prot Paladin nerf, Brewmaster nerf, Holy Paladin buff, Retribution buff, Arms mixed. Rogue/Mage/DH DPS/etc. commentary is outside his scope and was not written as takes. Prediction panel yodatv-P-FidfzJWag-2026-10-23 records only the 12 placements he states with a tier (Subtlety S+; Outlaw, Windwalker, Fury, Arcane, BM A; Prot Warrior, Prot Paladin, Brewmaster, Balance, MM, Survival B). YoDaTV latest updated on his 6 class entries.
- Obli ixeTGwL58WM (Cryogenic Chamber how-to) -> skipped[].
- RSS: 44/44 channel feeds 200 (79 transcribable entries). 25 uploads since 2026-10-22T14:00Z not in any lane: key PoVs and streams (Bansherz ×4 incl. "Can Survival Top Meters?" uncommentated PoV, AutomaticJak, Whispyr, Shadarek, Critcake, Preheat, Hopeful, LBNinja7 ×2, MadSkillzzTV), Kalamazi Pd_LRm2IvLc (Subtlety/Demonology bug PSA), WoW Forever (Supatease ×3, Psybear ×3, Dalaran Gaming, NeekapHere, Shindigg, leak). None queued, left unseen.

## 2026-10-23 (local scheduled, before today's nightly) — 44/44 feeds; caption 429 on the first try; queue 0 → 3; 0 takes

- RSS re-read for uploads since 2026-10-22T14:00Z (44/44 channel feeds 200): 26 uploads. yt-dlp (android client, 2026.07.04, json3) on izen G5wOwgKeXEI drew HTTP 429 on the caption download, so the sweep stopped there.
- Queued narrowly for the nightly's Supadata drain (spec read in the title): izen G5wOwgKeXEI ("Mythic+ Meta in 12.1.5 | Arcane Had To Lose For Subtlety to WIN", general creator → metaNotes lane), YoDaTV P-FidfzJWag ("The FINAL Tierlist for Midnight Season 2 Mythic+"), Obli ixeTGwL58WM (Frost DK Cryogenic Chamber).
- Not queued: Kalamazi Pd_LRm2IvLc (Rogue/Warlock interaction bug PSA, no spec read). Left unseen: key and raid PoVs and streams (Bansherz ×5, Shadarek, Whispyr, AutomaticJak, Critcake, Preheat, MadSkillzzTV, LBNinja7 ×3, Hopeful), WoW Forever (Supatease ×3, Psybear ×2, NeekapHere, Dalaran Gaming, Shindigg). No takes, no metaNotes.

## 2026-10-22 (nightly, ~15:40 UTC) — 44/44 feeds; queue 0 → 0; 0 takes, 0 metaNotes

- 44/44 channel feeds 200 (79 transcribable entries). Transcript summary verdict ok, 0 requested (queue empty). 31 uploads since 2026-10-21T14:00Z not in any lane; new since the local sweep: MadSkillzzTV M7GH0DeJqsI (healer stream), LBNinja7 tGwDSHusF_8 (WoW terms explainer) and k7FXefKESVQ (stream), Bansherz -Ut5O768_aE / -qDzSGukKnc / 9HAJkmLfHZ8 (BM key PoVs, a Short), AutomaticJak vb9MHB-D4ik (sponsored game) and jd_Di04mLS8 (Priest key), Hopeful, Psybear rIjGYwAP19E (WoW Forever), Kesslive, Shindigg, YoDaTV, Kalamazi, Megasett, Supatease wBdYqOWleMs (WoW Forever). None carries a class/spec read in title or description; none queued, all left unseen. 0 takes, 0 metaNotes.

## 2026-10-22 (local scheduled, before today's nightly) — 44/44 feeds; caption 429 on the first try; 0 takes; queue 0 → 0

- RSS re-read for uploads since 2026-10-21T14:00Z (44/44 channel feeds 200): 30 unseen. yt-dlp (android client, 2026.07.04, json3) on Sha blg6yeBA2Ns ("Altar of Fangs Strategies & Tech for Mythic Plus") drew HTTP 429 on the caption download, so the sweep stopped there; Sha jExO31el750 and Dratnos mLjt68pKnUg (yesterday's 429s) were not retried.
- Not queued (no class or spec in the title): Sha blg6yeBA2Ns. Left unseen: streams and key or raid POVs (Bansherz ×4, Preheat, Critcake, MadSkillzzTV, AutomaticJak ×2, Megasett, Kalamazi, YoDaTV, Shindigg, Kesslive, Hopeful, LBNinja7 ×2), Dalaran Gaming (Venomstone farm, PvP duels, livestream), WoW Forever (Tactyks, Supatease ×5, Psybear ×3). No takes, no metaNotes.

## 2026-10-21 (nightly, ~15:40 UTC) — 44/44 feeds; queue 2 → 0; 0 takes, 0 metaNotes

- Supadata summary ok, 2 fetched. Obli hLGtqpH_2hA (Frost/Unholy Venomstone upgrade order: main hand, active trinket, passive trinket, neck, off hand; plus farm sources) → skipped[], an item-priority PSA with no spec read. Sha lzryMz8Q_-M (+21 Temple of Sethraliss vs Brewmaster) → skipped[], uncommentated key run with party chat only.
- Uploads after the local sweep: Tactyks WoW Forever addons, Shindigg/MadSkillzzTV streams, Psybear WoW Forever. Nothing queued; earlier uploads were triaged by the local run and stay unseen.

## 2026-10-21 (local scheduled, before today's nightly) — 2 captions before 429; 1 Musguete take; queue 0 → 2

- RSS re-read for uploads since 2026-10-20T14:00Z (44/44 channel feeds 200), 35 uploads. yt-dlp (android client, 2026.07.04, json3) was tried on seven with any chance of a spec read: Musguete TJSgk0Kyw2g and Zorthas _Lxdr3ulpjk returned captions, the first anonymous success since late September; the next five (Obli hLGtqpH_2hA, Sha lzryMz8Q_-M and jExO31el750, izen QKBLya5J6Ws, Dratnos mLjt68pKnUg) drew HTTP 429, and the sweep stopped there.
- **Musguete TJSgk0Kyw2g** ("Why You Need to Play Trickster RIGHT NOW! 12.1.5 Subtlety Guide", 10-21) → 1 Subtlety take (buff, both, "Season 2 live (12.1.5)" since LABEL_FLIP_DUE 10-13 has passed and livePatch is still null). It supersedes his 09-14 Subtlety placement and his 10-01 12.1.5 preview lean toward a slight nerf, both in the same "both" lens. His `latest` advanced to this video.
- **Zorthas _Lxdr3ulpjk** (Venomstone farming guide) → `skipped[]`: sources and route only, no spec read.
- Queued narrowly for the nightly's Supadata drain (spec named in the title): Obli hLGtqpH_2hA (Frost/Unholy Venomstone upgrades), Sha lzryMz8Q_-M (Brewmaster +21). Not queued (no class or spec in the title): Sha jExO31el750 (Temple tech), izen QKBLya5J6Ws (Venomstone farming), Dratnos mLjt68pKnUg (weekly vault).
- Left unseen: streams and key or raid POVs (Bansherz ×2, LBNinja7, Critcake, Preheat, YoDaTV ×4, Hopeful, Kalamazi, Kesslive, Whispyr, MadSkillzzTV, Dalaran livestream), WoW Forever (leak, Supatease ×3, Psybear ×4, NeekapHere, Tactyks), Dalaran Hallow's End, Shindigg. No metaNotes.

## 2026-10-20 (local scheduled, before today's nightly) — caption 429 persists; queue 0 → 0; 0 takes

- RSS re-read for uploads since 2026-10-19T15:00Z (44/44 channel feeds 200), 22 uploads. Nothing queued: key PoVs and streams (Bansherz ×2, AutomaticJak, Megasett, Kesslive, YoDaTV, MadSkillzzTV, LBNinja7), boss POVs/guides (Obli Kith'ix Mythic Frost DK POV, Reholy Ula'tek BDK POV, Whispyr Assassination, Shadarek Mythic Ula'tek Havoc guide), WoW Forever (Supatease ×3, Psybear, NeekapHere, Shindigg), Dalaran Gaming (12.1.7 mounts; PvP duels), izen M+ vault video, NeekapHere weekly news. Left unseen.
- One anonymous yt-dlp caption probe (android client, 2026.07.04) on Obli Uq7BcST2qhk: HTTP 429 on subtitles, as on every local run since late September. Stopped there. No takes, no metaNotes.

## 2026-10-19 (nightly, ~17:15 UTC) — izen 12.1.5 season tier list -> 36 metaNotes; queue 1 -> 0; 0 takes

- 44 channels / 79 transcribable entries polled, all 200. Supadata summary ok, 1 fetched (NARw20LSu00).
- Distilled izen NARw20LSu00 ("12.1.5 Mythic+ & Mythic Raid Specs Tierlist", published 10-18) as bracket "both" metaNotes (one per spec he names: a combined raid + M+ season sit-rep, framed "Season 2 live (12.1.5)" per LABEL_FLIP_DUE). Superseded 13 of his older whole-spec ("both") notes for the same specs; his raid- and M+-lens notes left live. Not distilled: the healer "trio" he calls best in raid (never named in audio), and Marksmanship (only "the hunters other than Survival"). No creator-predictions panel: a category chart, not a native rank order readable from audio.
- New uploads since the last nightly (Tettles 100-hour series, LBNinja7 opinion, Bansherz BM key PoVs, Dalaran PvP, streams, WoW Forever) left unseen by title/description; nothing queued.

## 2026-10-19 (local scheduled, before today's nightly) — caption 429 persists; queue 1 → 1; 0 takes

- RSS re-read for uploads since 2026-10-18T18:00Z (44/44 channel feeds 200). Nothing title-relevant to queue: key PoVs and streams (Shadarek ×2, Kesslive ×2, AutomaticJak, Hopeful, YoDaTV ×2, Bansherz raid stream, Megasett), WoW Forever (Psybear ×2, Supatease, Shindigg), Dalaran Gaming Unholy DK PvP duels (PvP, out of PvE scope), NeekapHere mega-delve review, LBNinja7 opinion piece, Tettles Venomous Abyss series. Left unseen, not queued.
- One anonymous yt-dlp caption probe (android client, pinned 2026.07.04) on the queued izen NARw20LSu00: HTTP 429 on timedtext, as on every local run since late September. Stopped on the first error; it stays queued for the nightly's Supadata drain. No cookies.txt, so no authenticated fallback and no breadth sweep. No takes, no metaNotes.

## 2026-10-18 (local scheduled, after today's nightly) — caption 429 persists; queue 0 → 1; 0 takes

- RSS re-read for uploads since 2026-10-18T00:00Z (79/79 channel feeds 200). One title-relevant upload after the nightly: izen NARw20LSu00 "12.1.5 Mythic+ & Mythic Raid Specs Tierlist" (18:47 UTC, general creator, metaNote candidate). One anonymous yt-dlp caption probe (android client, pinned 2026.07.04): HTTP 429 on timedtext, as on every local run since late September. Stopped on the first error and queued it for the nightly's Supadata drain. No cookies.txt, so no authenticated fallback and no breadth sweep.
- Left unseen, not queued: key/raid PoVs and streams (Shadarek ×4, Critcake ×2, AutomaticJak, Hopeful ×2, Kalamazi, YoDaTV, Megasett Short), Bansherz "Can hunter be meta?" (same uncommentated BM PoV shape as the skipped oKekMrQ9abY), WoW Forever/duel tournament (Shindigg ×3, Supatease ×3, Psybear ×2), Dalaran Gaming 12.1.7 PTR new-class talents (next-patch material, not a live read). No takes, no metaNotes.

## 2026-10-18 (nightly, ~14:15 UTC) — 44/44 feeds; queue 2 → 0; 9 metaNotes, 0 takes

- Supadata fetched both queued videos (verdict ok). izen qMhQLUu-1C4 "12.1.5 Mythic+ Happenings" (2026-10-16) distilled into 9 M+ metaNotes framed "Season 2 live (12.1.5)" (LABEL_FLIP_DUE 10-13 has passed): Subtlety positive (strongest M+ DPS, 12% of keys, nerf expected), Elemental/Arms/Guardian/Holy Paladin positive, Assassination/Arcane/Blood mixed, Unholy negative. Superseded his 8 matching 10-07 week-seven recap notes; his 10-10 damage-profile PSA notes left live (different lens). Devourer ("too early"), Havoc/Windwalker (list mentions) not distilled. izen latest updated.
- Bansherz oKekMrQ9abY "Is hunter good in 12.1.5?" -> skipped[]: uncommentated +22 key run with party chat, no BM read. His newer "Can hunter be meta?"/"Does hunter actually do good damage?"/"Can BM Hunter Top Meters?" uploads are the same PoV shape (descriptions are log links) and were left unseen, not queued.
- Other new uploads since the last nightly: key PoVs and streams (Critcake, Shadarek, YoDaTV, Megasett, Kalamazi, Hopeful), WoW Forever/duel tournament (Shindigg, Psybear, Supatease, Preheat, Dalaran), Tactyks route guide, Shadarek 12.1.7 BiS list, Dalaran 12.1.7 preview. None queued.

## 2026-10-17 (local scheduled, after today's nightly) — caption 429 persists; queue 2 → 2; 0 takes

- One anonymous yt-dlp caption probe (android client, pinned 2026.07.04) on the first queued video, izen qMhQLUu-1C4: HTTP 429 on timedtext, as on every local run since late September. Stopped on the first error; both queued videos (izen qMhQLUu-1C4, Bansherz oKekMrQ9abY) stay queued for the nightly's Supadata drain. No cookies.txt, so no authenticated fallback and no breadth sweep. No takes, no metaNotes.

## 2026-10-17 (nightly, ~14:00 UTC) — 0 transcripts (queue was empty); 2 queued; 0 takes

- 44/44 feeds 200. Supadata verdict ok, 0 requested (usage 55 counted in 30 days, no configured limit).
- ~45 unseen uploads since 10-15 triaged by title/description; streams, key/raid PoVs, WoW Forever, PvP duels, Shorts, gear/BiS and trinket videos (Shadarek pQypcKfbLZU, 951m7CEQ9SA) left unseen.
- Queued: izen qMhQLUu-1C4 "12.1.5 Mythic+ Happenings | Subtlety Now Best DPS" (general creator, metaNote candidate); Bansherz oKekMrQ9abY "Is hunter good in 12.1.5?" (BM key PoV whose title asks a strength question). Queue 0 -> 2.

## 2026-10-16 (local scheduled, after today's nightly) — queue empty; caption 429 persists; 0 takes

- Queue 0 → 0. One anonymous yt-dlp caption probe (android client, pinned 2026.07.04) on izen vNB-0y3Dle8: HTTP 429 on timedtext, as on every local run since late September. Stopped on the first error; the video stays unseen (transport failure, not a dismissal). No cookies.txt supplied, so no authenticated fallback and no breadth sweep. No takes, no metaNotes.

## 2026-10-16 (nightly, ~15:05 UTC) — 2 transcripts read; 2 takes; 1 skipped; 0 queued

- 44/44 feeds 200. Supadata verdict ok: 2 requested, 2 fetched (usage 55 counted in 30 days, no configured limit).
- YoDaTV WcUCsRCjnFo "Is Bear BETTER Than Blood DK for Midnight Season 2 Keys?" (10-14): 2 M+ takes, framed "Season 2 live (12.1.5)" because it was published on/after LABEL_FLIP_DUE 2026-10-13 (his comparison uses pre-12.1.5 logs, which the patchContext says). Blood DK buff (t=289), Guardian nerf (t=56). These supersede his 10-03 Blood and Guardian mplus takes. The Wowhead-byline firewall does not apply (owner decision 2026-10-06). YoDaTV latest updated on his 6 class entries.
- Whispyr A-w7jDLpxiU (Assassination 12.1.5 mid-season update) moved to skipped[]: Kith'ix gear, trinket mechanics, Deathstalker vs Fatebound by group type, Thistle Tea, stat sims. "Rotationally everything is the same." No strength read.
- 59 unseen uploads since 10-14 12:00 triaged by title and RSS description; none queued. Left unseen: streams, key/raid PoVs, WoW Forever, PvP duels, Shorts. Also left unseen as guide-shaped: Dalaran Gaming I343ch3oBX4 "SUB ROGUE IS BACK! 12.1.5 Complete Talent Guide" (chapters are per-spec builds), VooDooSaurus DmHR6qThF2w Devourer 12.1.5 guide, Sha A-ouBwsNWLc bonus rolls. AutomaticJak eUyjYh7tSpQ "They Want You To Raid" (chapters: raid participation, region differences) and LBNinja7 cA_0thjvfII (healer damage in M+) are design commentary. A yt-dlp metadata probe hit the runner bot wall on the first video; stopped after 4.

## 2026-10-15 (nightly, ~15:25 UTC) — 0 transcripts (queue was empty); 2 queued; 0 takes

- 44/44 feeds 200. 69 unseen uploads since 10-13 triaged by title/description; streams, VODs, raid guides, WoW Forever, PvP, Shorts, dungeon-tuning recaps left unseen.
- Queued: Whispyr A-w7jDLpxiU (Assassination 12.1.5 mid-season update), YoDaTV WcUCsRCjnFo (Bear vs Blood DK for S2 keys). Not queued: Sha wnyRXt7X2Eg "Is Guardian Druid Meta Again?" (Sha's scope is Brewmaster only).

## 2026-10-15 (local scheduled, before today's nightly) — queue empty; caption 429 persists; 0 takes

- Queue 0 → 0 (the 10-14 nightly drained Jedith THRLOvU7vH4). One anonymous yt-dlp caption probe (android client, pinned 2026.07.04) on izen vNB-0y3Dle8: HTTP 429 on timedtext, as on every local run since late September. Stopped on the first error; vNB-0y3Dle8 stays unseen (transport failure, not a dismissal). No cookies.txt supplied, so no authenticated fallback and no breadth sweep. No takes, no metaNotes.

## 2026-10-14 (nightly, ~15:30 UTC) — 1 transcript skipped, 0 queued, 0 takes

- 44/44 feeds polled (41 class channelIds + 3 generalCreators), all 200. 424 ids remain unseen in total (budget/keyword dismissals stay unseen); 41 published since 10-13.
- Supadata verdict ok, 1/1 fetched: Jedith THRLOvU7vH4 — 12.1.5 Devourer build/rotation guide (theorycrafters now recommend Annihilator over Void-Scarred for raid and M+); a hero-tree choice, no spec-strength read → skipped[]. Queue 1 → 0.
- Left unseen (nightly keyword cut): patch-day streams and key/raid VODs (Bansherz incl. 2BG49CSl2uk, Tactyks, leak, Preheat, Whispyr, Shadarek, Critcake, Sha, Hopeful, Kesslive, MadSkillzzTV, LBNinja7, AutomaticJak, Maximum), WoW Forever (Psybear, Shindigg), PvP (Dalaran Gaming duels), loot/what-to-do recaps (Dratnos mlxvxi1Eph4, Zorthas 2uyuNRM-W58, NeekapHere), dungeon-tuning recap (izen vNB-0y3Dle8), Tettles commentary, shorts.

## 2026-10-14 (local scheduled, before today's nightly) — 0 of 1 transcripts; caption 429 persists; queue 1 → 1

- Jedith THRLOvU7vH4: anonymous yt-dlp (android client) reached the subtitle step and got HTTP 429 on timedtext, as on every local run since late September. Stopped on the first error; the video stays in videos[] for the nightly's Supadata lane. No cookies.txt supplied, so no authenticated fallback. No takes, no metaNotes, no RSS sweep (queue-only scope).

## 2026-10-13 (nightly, ~17:50 UTC) — 3 transcripts skipped, 1 queued, 0 takes

- 44/44 feeds polled (41 class channelIds + 3 generalCreators), all 200.
- Supadata verdict ok, 3/3 fetched; all moved to skipped[]: Nintern IeaJEfWoVzI (12.1.5 Devourer build/rotation guide, Annihilator recommended over Void-Scarred; no standing read), leak Thj8U5iBBwA (says Survival has no 12.1.5 spec changes; Kith'ix gear only), izen 58-AeS9Jxeo (M+ cooldown-habits explainer; Assassination/Elemental only as illustrations).
- Queued: Jedith THRLOvU7vH4 "How to Play Annihilator Devourer Demon Hunter in 12.1.5" (likely guide-shaped; the queue keeps title-relevant spec videos).
- Left unseen: streams/key VODs (Sha, Shadarek, Whispyr, Shindigg, Hopeful, MadSkillzzTV, LBNinja7, AutomaticJak, Bansherz, Megasett, Critcake, Reholy, YoDaTV, Kesslive, Maximum), WoW Forever and PvP uploads, dungeon/raid tuning recaps (Dratnos QTcHyEQjaQY, Shadarek yyVBUXOxB_I, Sha 2x43jeVbz_k), J-Funk Kith'ix boss guide, Dalaran Gaming 12.1.5 content guides, Tettles/NeekapHere commentary.
- 12.1.5 framing note for the next distil: LABEL_FLIP_DUE 2026-10-13 is reached, so content published from today about the live game is "Season 2 live (12.1.5) — …" (step 4).

## 2026-10-12 (local scheduled, after today's nightly) — 0 of 3 transcripts; caption 429 persists; queue 3 → 3

- izen 58-AeS9Jxeo: anonymous yt-dlp 2026.07.04 reached the subtitle step and got HTTP 429 on timedtext. Stopped on the first error; Nintern IeaJEfWoVzI and leak Thj8U5iBBwA not attempted. All three stay in videos[] for the nightly's Supadata lane. No takes, no metaNotes.

- 44/44 feeds HTTP 200. Supadata verdict ok, 1 requested / 1 fetched (49 counted requests in the 30-day window, limit null).
- izen I4n-gNLIlxI "Mythic+'s Best DPS Profile" (2026-10-10): a funnel / priority-damage PSA. Distilled 5 M+ metaNotes with their own damage-profile patchContext — Arcane, Assassination, Havoc positive (his "three strongest" funnel specs; Havoc via Wounded Quarry), Elemental and Demonology mixed (flat AoE). Arms deliberately NOT distilled: he praises its main-target damage in one pull and lists it in a poor-priority comp later, so no single read. Shadow's one "decent focus" line is a passing mention. His 10-07 week-seven score-based M+ metaNotes were NOT superseded: this is a different lens (damage profile, not average score), so both stay live.
- Queued (keyword-filtered): Nintern IeaJEfWoVzI (Devourer 12.1.5 Raid & M+ guide), leak Thj8U5iBBwA (Survival 12.1.5 updates / Kith'ix gear), izen 58-AeS9Jxeo (M+ cooldown habits PSA). Left unseen: key VODs, streams, WoW Forever, PvP duels, izen llH4wMjWyoE (12.1.5 gear PSA), Tettles -socgPKgxy8 (general retail discussion).

## 2026-10-11 (nightly, ~16:30 UTC) — 1 transcript read (skipped); 1 video queued; queue 1 → 1

- 44/44 feeds HTTP 200. Supadata fetched aoDFvHbKJGc (Shadarek, "Why your Aldrachi Reaver sim DPS has dropped"): a SimC bug explainer (Thrill of the Fight haste double-applied; his sim −6.5%, in-game damage unchanged, stats unchanged), no spec-strength read → skipped[].
- Queued izen I4n-gNLIlxI "Mythic+'s Best DPS Profile" (10-10, general-creator lane). New uploads otherwise streams, key VODs, WoW Forever or PvP (Supatease "CLASS BALANCE HAS CHANGED SO MUCH" is Forever/PvP framed) — left unseen. 0 takes, 0 metaNotes.

## 2026-10-11 (local scheduled, before today's nightly) — 0 of 1 transcripts; caption 429 persists; queue 1 → 1

- Shadarek aoDFvHbKJGc ("Why your Aldrachi Reaver sim DPS has dropped", 2026-10-10): anonymous yt-dlp (android client) reached the subtitle step and got HTTP 429 on timedtext. Stopped on the first error; no cookies.txt supplied. Stays in videos[] for the nightly's Supadata lane. No takes, no metaNotes.

## 2026-10-10 (local scheduled, after today's nightly) — 0 of 1 transcripts; caption 429 persists; queue 1 → 1

- Shadarek aoDFvHbKJGc ("Why your Aldrachi Reaver sim DPS has dropped", 2026-10-10): anonymous yt-dlp (android client) reached the subtitle step and got HTTP 429 on timedtext. Stopped on the first error; no cookies.txt supplied. Stays in videos[] for the nightly's Supadata lane. No takes, no metaNotes.

## 2026-10-10 (nightly, ~16:00 UTC) — 0 transcripts; 1 video queued

- Supadata summary verdict ok, queue empty so 0 requested (usage 48 counted / 30 days, limit null).
- 44/44 feeds polled, all 200. Queued: Shadarek aoDFvHbKJGc "Why your Aldrachi Reaver sim DPS has dropped" (2026-10-10; Havoc sim analysis — the SimC report this run also shows Havoc −1.0%).
- Left unseen (keyword cut / guide-shaped / not current retail): WoW Forever uploads (Supatease, Psybear, Dalaran Gaming, NeekapHere, Shindigg, Tactyks R6VWr2MbjkQ), streams and key/raid VODs (Bansherz, LBNinja7, YoDaTV, Critcake, Shadarek Z-O88NKUVIA/KrdwFeogsWQ, Kalamazi, Whispyr, Clandon, Hopeful, Kesslive, Musguete, AutomaticJak, Reholy), dungeon/boss guides (Shadarek -05GCCswMeI and QIRAm-7lyJs, Megasett JVcRp-WY6B8, Tactyks qEDjHal4GL4 Kith'ix, YoDaTV y7xsCK3wTMg), gear/loot (izen llH4wMjWyoE 12.1.5 gear upgrades, Obli DHWMKaQfphs Kith'ix loot, MadSkillzzTV Z0WNzR_0za0 trinket short), news recap (Dalaran Gaming pJTWndBcJ4I), PvP duels (Dalaran Gaming).
- 0 takes, 0 metaNotes.

## 2026-10-09 (nightly, ~17:15 UTC) — 1 transcript → 10 metaNotes; queue 1 → 0

- Supadata summary verdict ok, 1/1 fetched (usage 49 counted / 30 days, limit null).
- izen LguroEYBiIc ("Mythic+ Week 7 - Pre 12.1.5 Edition | Best Specs & Growing Top Picks", 2026-10-07) distilled into 10 M+-outlook metaNotes (bracket mplus, "Season 2 live — M+ outlook"; published before LABEL_FLIP_DUE so live framing): Assassination, Elemental, Holy Paladin, Guardian positive; Unholy, Arms, Arcane, Havoc, Devourer, Blood mixed. Superseded his prior M+-lens izen notes for those specs (12 notes: 10-03 Unholy/Devourer, 10-02 Blood/Guardian, 09-30 Arms/Assassination/Elemental/Arcane, 09-23 Holy Paladin/Blood, 09-22 Holy Paladin, 09-15 Havoc). Demonology's popularity drop was mentioned only in passing and not distilled. izen `latest` advanced to this video.
- 44/44 feeds polled, all 200. Nothing new queued: uploads since the 10-08 nightly are streams, key/raid VODs, a Kith'ix boss guide (Tactyks), WoW Forever, PvP, and Dalaran Gaming's 12.1.5 DH/Evoker recap (V_NtYQjgXCk) and gearing/12.1.5 prep (pJTWndBcJ4I) — DH/Evoker are outside his registered scope. All left unseen.

## 2026-10-09 (local scheduled, before today's nightly) — 0 of 1 transcripts; caption 429 persists; queue 1 → 1
- izen LguroEYBiIc ("Mythic+ Week 7 - Pre 12.1.5 Edition", 2026-10-07): anonymous yt-dlp (android client) reached the subtitle step and got HTTP 429 on `timedtext`. Stopped on the first error; no cookies.txt supplied, so no authenticated fallback. Stays in `videos[]` for the nightly's Supadata lane. No takes, no metaNotes.

## 2026-10-08 (nightly, ~17:40 UTC) — 1 transcript → 1 skip; 1 queued

- 44/44 feeds HTTP 200. Supadata verdict ok, 1/1 fetched.
- noa76kgKui0 (YoDaTV, Blood DK tips) → skipped[]: AMS timing, Boiling Point aggro, Voracious Heart before DRW; no standing read.
- Queued LguroEYBiIc (izen, "Mythic+ Week 7 - Pre 12.1.5 Edition | Best Specs", 2026-10-07) for metaNotes.
- Left unseen (keyword filter / guide-shaped): Obli DHWMKaQfphs (Kith'ix loot), MadSkillzzTV Z0WNzR_0za0 (trinket short), plus streams, WoW Forever and PvP uploads.

## 2026-10-08 (local scheduled, before today's nightly) — 0 of 1 transcripts; caption 429 persists; queue 1 → 1

- YoDaTV `noa76kgKui0` (yt-dlp 2026.07.04, --sleep-requests 3): player fetch fine, subtitle request **HTTP 429** — fifth day of the same shape. One probe only, caption traffic stopped; stays queued for the nightly's Supadata lane. No discovery sweep (the nightly polls; backlog unchanged). 0 takes, 0 metaNotes.

## 2026-10-07 (nightly re-run, ~17:35 UTC) — 2 transcripts → 1 take, 1 skip; 1 queued

- Discovery: 44/44 feeds HTTP 200 (Tettles/Tactyks/Clandon 404s from the morning cleared). 401 unseen in-cycle uploads, the handed-forward backlog, left UNSEEN.
- Transcripts (Supadata, verdict ok, 2/2 fetched; usage 55 counted / 30 days, limit null):
  - LBNinja7 `nCgFxapXjs8` "Mistweaver Healing Buffed AGAIN 10/6" (Short, published 2026-10-02 23:00Z, the evening "Incoming Class Tuning - October 6" posted) → 1 raid **buff** take (t=53). Same date as his 10-02 "WORST Healer Spells" raid nerf take, so per invariant 3 neither supersedes the other; both live.
  - izen `45LBv6YijrQ` gear ilvl gap → skipped[] (no spec named; gearing explainer).
- Queued 1: YoDaTV `noa76kgKui0` "Three Things They DON'T Tell You About Blood DK" (in his Blood scope; may turn out guide-shaped — verify by transcript). Not queued: Dalaran Gaming 12.1.5 DH/Evoker/Rogue recap (DH/Evoker outside his scope; Rogue part is visuals), streams, WoW Forever, PvP, Shorts.
- 0 metaNotes.

## 2026-10-07 (local scheduled, after today's nightly) — queue drain attempted: **0 of 1 transcripts**; caption 429 persists; 1 video queued after a metadata probe; queue 1 → 2

- izen `45LBv6YijrQ` (yt-dlp 2026.07.04, default client, --sleep-requests 3): player fetch fine, subtitle request **HTTP 429**. One probe only, caption traffic stopped (persistent timedtext shape, same as 10-04..10-06). Stays queued for the nightly's Supadata lane.
- Metadata probe (info endpoint, no captions) settled the two candidates the 10-06 nightly could not measure: `nCgFxapXjs8` LBNinja7 Mistweaver clip is **78 s**, not_live, uploaded 2026-10-02 → **queued** (in his Mistweaver scope, title carries spec signal); `VlZU7aqD4PA` YoDaTV Vengeance bug PSA is **148 s** → left UNSEEN, not queued (bug PSA, guide-shaped; neither is sub-minute, so neither goes to seen[]).
- Discovery from home: 44 channelIds, 401 unseen in-cycle (bound 2026-06-18) — the standing backlog, not swept while captions 429.
- 0 takes, 0 metaNotes.

## 2026-10-07 (nightly) — queue was empty, 0 transcripts; 1 video queued (izen); no takes or metaNotes

- **Discovery:** 44 channelIds; 41 HTTP 200 after paced retries, 3 still 404 after 6 attempts each (Tettles UCQxhna2XRWA_Pts6abbpEIg, Tactyks UC_0qsnA6yJ_DzEvKsm-XdvQ, Clandon UCxy6bJJ49XFSTxSPiU9wmpw — the transient-404 shape; recheck next run). Seen-set 1,339 from structured lanes; 357 unseen in the polled feeds, the handed-forward backlog, left UNSEEN.
- **Transcripts:** summary verdict ok, 0 requested (nothing was queued), usage 54 counted / 30 days, limit null.
- **Queued 1:** `45LBv6YijrQ` izen "Mythic+ & Mythic Raid Gear ilvl GAP | How Big & How Much It Matters" (2026-10-06) — description names the S2 M+ meta; generalCreators lane, so metaNotes only if it carries per-spec reads. Every other upload since the last run was a stream VOD, WoW Forever, PvP or a Short (e.g. Dratnos "Big Nerfs to Ula'tek" is encounter tuning, "Weekly Vault" is loot) — not queued, not marked seen.
- Note for a local run: the poll is faster as parallel curl with -m timeouts; a bare Node fetch with no timeout hung on one feed this run.

## 2026-10-06 (nightly, THIRD run of the day) — all 5 queued transcripts arrived: **2 takes**, **3 verified skips**; queue 5 → 0

- **Discovery:** 44 channelIds polled, 44 OK. Seen-set 1,339 (structured lanes + take/metaNote urls). 401 unseen in-cycle (bound 2026-06-18) — the same backlog the earlier run filtered minutes before; no new in-scope upload since, so nothing queued (drops stay UNSEEN).
- **Transcripts** (summary verdict ok, 5 requested / 5 fetched, 54 counted requests in 30 days, limit null):
  - `lmNYCSAM5ZA` Sha "Brewmaster Was Buffed This Week..." → 1 take, Brewmaster `mplus`/buff (Season 2 live): the Oct 6 Quick Sip / Pretense buffs read as good, though he wanted visible healing buffs; BrM "doing very well" on the ladder in physical comps. Supersedes his 2026-09-06 M+ take; 08-21 raid take stays.
  - `GqFmO7zvSTc` Nintern "Let's Talk About Void-Scarred..." → 1 take, Devourer `both`/mixed, framed "12.1.5 PTR preview — NOT LIVE" (12.1.5 ships 10-13; LABEL_FLIP_DUE not passed). Supersedes his 2026-09-16 12.1.5-preview take; his 10-02 live take stays.
  - `uZ0J_64LF_4` Supatease "Midnight Class Tuning Update" → skipped (PvP-framed notes read-aloud; no read on his scoped specs).
  - `Vnk287HGguA` / `gpE3J7s5_zM` Musguete hero-talent guides (Trickster vs Deathstalker; Fatebound vs Deathstalker) → skipped (guide-shaped; build choice inside the spec, not a spec-strength read).

## 2026-10-06 (nightly, SECOND run of the day) — **all 4 queued transcripts arrived and all 4 were distilled**: 11 takes + 11 metaNotes, 17 older records superseded; queue 4 → 5

- **Discovery**: 44 distinct channelIds polled inline in the foreground (41 class creators with a `channelId` and `transcribable !== false`, plus all 3 `generalCreators`) — **44 OK, 0 failures**, no 404 retry needed. Seen-set rebuilt from STRUCTURED DATA only: **1,333** ids across `videos[]` + `skipped[]` + `seen[]` + every `youtu.be` id in a take or metaNote url. **408 unseen videos**, all at or after the cycle bound **2026-06-18** (derived as the OLDEST date in `ptr-builds.json`, never `builds[0]`). This is the NIGHTLY, so the keyword filter stays: **135 kept, 273 dropped** (WoW: Forever / Classic, PvP, stream-shaped and no-signal titles). The drops stay **UNSEEN** on purpose — they are budget and title judgments, not durable ones, so a local run reconsiders them.
- **Transcripts: no agent fetch of YouTube or any transcript API.** `transcript-fetch/summary.json` → verdict **ok**, requested 4 / fetched 4 / cached 0, usage 49 counted requests in the 30-day window (limit null), all four `retry.status: fetched`. All four distilled:
  - **`n8Z9SX9cRF0` Dalaran Gaming, "Blizzard Secretly Fixed These 5 Specs for M+ Season 2" (2026-10-06) → 1 take.** Scope discipline is the whole story here: of his five picks only **Beast Mastery Hunter** is in a class he is registered for (Hunter BM/MM/Surv). Unholy DK, Windwalker, Havoc and Holy Priest were **NOT attributed to him**, even though the reads are substantive — he holds no DK, Monk, DH or Priest entry. BM take is `mplus` / `buff`: Wild Thrash plus base damage work and bug fixes, and his compositional argument that a mostly-physical ranged spec fits the melee-leaning S2 comps; he is explicit that **Dark Ranger is still not a viable PvE play style**. Supersedes his 2026-09-01 M+ BM read.
  - **`sCij1D_cQoI` Dalaran Gaming, "WoW 12.1.5 PTR: New Rogue Animations & Class Fixes" (2026-10-05) → 5 takes**, all `bracket: "both"` and all framed **"12.1.5 PTR preview — NOT LIVE"**, which per the 2026-09-22/09-26 precedent means they sit LIVE BESIDE his Season 2 reads rather than superseding them (the preview is a different subject before the patch ships). Frost Mage buff (Splitting Ice radius, the Fingers of Frost shatter cancel, the second Ray of Frost losing Crystalline Refraction — he expects a decent damage increase), Enhancement Shaman buff (Static Accumulation failing inside Doom Winds/Ascendance was costing free burst), Restoration Shaman buff (instant Healing Rain off Nature's/Ancestral Swiftness, plus the Swelling Tides reset-vs-extend fix), Survival Hunter buff (the Aspect of the Eagle window was cancelling the rank-3 Raptor Strike pet attack), Marksmanship Hunter **mixed** (the Explosive Shot fix is control not damage; he does not expect the Umbral Breach fix to make Dark Ranger viable). **The Rogue sections yielded NOTHING on purpose** — he says himself they are animation-only (Mutilate/Crimson Tempest weapon trails, a Shadow Blades glow) — and Augmentation, Preservation and Protection Warrior are outside his scope.
  - **`v-h_ahehYaA` AutomaticJak, "How Is Healing in Midnight Season 2?" (2026-10-06) → 5 takes.** Holy Priest `mplus`/buff (both Priest specs compete at +20, i.e. inside the 0.1% title range, and Holy's freedom from mana is why it is in a "fantastic position" — which he calls unsustainable design), Discipline `mplus`/mixed (pushes far from the start but falls off in some dungeons, and he counts it among the healers lagging behind; the dungeon Atonement change was a massive step up with room to go further), Restoration Druid **bracket-SPLIT on one sentence** — `mplus`/buff (rising through the ranks on accumulated buffs) and `raid`/buff (and as a direct consequence now one of the top raid HPS healers) — and Mistweaver `raid`/nerf (the late mastery rework of the previous PTR cycle left it, in his view, in a very poor raid position). **Three passages deliberately NOT distilled**: his Holy Paladin and Restoration Shaman material is mana-economy *design* criticism, and his single Preservation sentence illustrates the raid-versus-dungeon modifier tension rather than stating a standing read — distilling any of them would have manufactured a strength signal from a design opinion (the 2026-08-07 tank/healer-sweep rule). The ~3-minute chair sponsorship read was skipped as the ad it is.
  - **`qYVsRrr7xg8` izen, "12.1 Week 7 Raid Rankings | A New Mage? Lizards? Unholy Nerfs?" (2026-10-04) → 11 RAID-outlook metaNotes** in the `generalCreators` lane, never `takes[]`. Frost Mage positive (his headline riser, almost 1,000 DPS on average ahead of Arcane after AoE-weighted buffs; two caveats he states himself — a thin sample on the newest boss, and Arcane's profile still the best mage overall), Arcane mixed, Devastation and Augmentation Evoker positive (top third held most of the tier; last week's buffs invisible because they were already there), Unholy DK mixed (bottom to best almost overnight; the Blightfall nerf bites single target hardest and reins it to merely top damage), Devourer DH mixed (slid down on the late bosses' movement and unusable damage amps — slight increase, nothing exceptional), Shadow Priest mixed (single-target buff leaves single target poor; its average is an early-boss spread-cleave artifact), Windwalker mixed, Enhancement Shaman mixed (flat 4% should put it slightly past Elemental), Elemental Shaman negative, Mistweaver mixed (two buff rounds worth more in raid than M+, still among the bottom raid healers). **Subtlety Rogue was NOT re-distilled**: his 2026-10-03 raid-and-M+ Trickster note already carries the same read of the same tuning round, so a second one would have been a duplicate AND forced a bad supersede choice (that note also carries the M+ lens this video does not). Two list-mentions were refused — Assassination's and Windwalker's appearances in a bare "visible at the top" enumeration are fight artifacts, so only Windwalker's substantive single-target-buff read was written. ASR-mangled boss names ("Zoroak", "Kata", "Calar") were **not** written into any note.
- **Supersession**: 6 takes and 11 metaNotes marked `superseded: true`, never deleted, each a same-lens older read by the same creator (the 2026-09-26 "raid outlook" week-6 set is the direct predecessor of tonight's week-7 video; three 2026-10-03 "Raid outlook" notes were replaced by the fuller week-7 reads of the same tuning round). Every supersede target was asserted UNIQUE before writing — the script throws rather than guess.
- **Queue**: drained to **0** (all four distilled, so their lane record is now the take url — the precedence ladder) and refilled with **5** keyword-filtered, analysis-shaped videos from registered creators whose own `media:description` supports the shape: `lmNYCSAM5ZA` Sha on the Brewmaster buff ("go over the buffs, and share my opinion"), `GqFmO7zvSTc` Nintern on Void-Scarred (a Devourer hero talent, and he is the registered Devourer/Havoc authority), `uZ0J_64LF_4` Supatease "Midnight Class Tuning Update", and two Musguete hero-talent breakdowns (`Vnk287HGguA` Trickster vs Deathstalker for Subtlety, `gpE3J7s5_zM` Fatebond vs Deathstalker for Assassination).
- **One durable `seen[]` addition**: `EjxVtoxgKAY` (Psybear, "Spellpower Bear Druid Is BACK!") — its own description places it in **WoW: Forever**, not Midnight retail, and Psybear is registered for **Feral** while the video is about bear tanking. Both facts are durable, so it will not come back.
- ⚠️ **yt-dlp metadata probe hit the settled datacenter bot wall and was abandoned on the first error.** One `--skip-download --print` call for duration/live_status returned "Sign in to confirm you're not a bot"; no retry, no `player_client` fiddling, no version change (the 2026-07-17 decision is closed). Consequence: two Short-shaped candidates could not be measured and were left **UNQUEUED and UNSEEN** rather than spend metered Supadata requests on probable Shorts — `nCgFxapXjs8` (LBNinja7, "Mistweaver Healing Buffed AGAIN 10/6 #wow #healer #mistweaver #lbninja7", hashtag-stuffed title but a substantive description) and `VlZU7aqD4PA` (YoDaTV, a Vengeance DH bug PSA). A local run with working yt-dlp should settle both.
- `npm run audit:creators`: **HIGH 0 · MED 0**, INFO 9 (8 yield notes, plus the expected "expert lane dormant between cycles" line). 753 takes / 189 live / 574 metaNotes.

## 2026-10-06 (nightly) — **all 5 queued transcripts arrived from cache and all 5 were distilled**: 12 takes + 10 metaNotes, 11 takes and 15 metaNotes superseded, 1 new 34-row prediction panel; queue 5 → 4

- **Transcript receipt.** `transcript-fetch/summary.json` verdict `ok`, `requested: 0 / fetched: 0 / cached: 5` — every queued video was served from the collector's encrypted cache (CKGXuJMtgXI 361 chunks, Kv6chpg_6fk 168, N8x5_4nieWk 456, ixJGTHQnF_o 521, 65gAEPrNBlU 738), each `retry.status: fetched`, `failures: 0`. Usage window 30d, countedRequests 47, 1 uncertain, limit null. So the caption 429 that cost the 10-04/10-06 local runs their drains did not matter here: the paid lane already had all five. No agent-side YouTube or transcript-API request was made.
- **Jedith — `Kv6chpg_6fk` "Devourer Demon Hunter Got SURPRISE BUFFS!" (2026-10-03) → 2 takes, BRACKET-SPLIT.** His read genuinely differs by bracket, so one take each: **M+ `buff`** (Annihilator +~6% single target / +1.4% AoE, Void Scourge +3.9% / +1.2%; "very, very good in Mythic Plus", try Annihilator this week, Void Scourge "on its way out" heading into 12.1.5) and **raid `mixed`** (the buffs "aren't going to push you to the top of the meters"; Devourer "isn't set up to work as well as it should with some of these raid fights"). Both supersede his 2026-09-21 whole-spec read. Verified against the feed: every figure he quotes — Consume/Devour +8%, Reap/Cull +8%, Eradicate PRIMARY +8%, Collapsing Star primary +8%, The Hunt initial +10%, Voidblade +10% — matches the 2026-10-02 build entry line for line. His 2026-09-03 "12.1.5 PTR preview — NOT LIVE" take stays LIVE beside these: 12.1.5 ships October 13, so the preview has not yet become a claim about the live game. ASR note: "Reap and call" is Reap/Cull and "pryo" is unresolvable, so neither phrase was written into a claim.
- **YoDaTV — `CKGXuJMtgXI` "Unholy DK Nerfed! (Tierlist Update and Meta Analysis)" (2026-10-03) → 8 takes, all M+, all within his declared scope.** Vengeance DH `buff` (S, ahead of Guardian, "could potentially even be better than Blood"), Guardian Druid `mixed` (left in S but "I don't really believe in Guardian Druid... I think it doesn't even belong here"), Blood DK `mixed` (the settled S+ Chinese comp, "winning by a mile", against his own view that Vengeance may be better), Brewmaster `mixed`, Prot Warrior `mixed` (bimodal on Spell Reflect), Prot Paladin `nerf` (B tier after the Reflection of Radiance nerfs), Arms `mixed` (S+ meta comp and above Fury, but "nine out of 10 times the arms warriors are both dying and not doing a lot of damage"), Retribution `buff` (S, with his own 344-weapon caveat). Each supersedes his previous live M+ take for that spec (09-19 ×5, 09-22 ×2, 09-24 ×1). **Two deliberate non-takes:** his Unholy DK commentary is OUT of his declared DK scope (`["Blood"]`) and was not written anywhere; and Holy Paladin was DECLINED because the only evidence is S+ comp membership plus its use as the benchmark in a sentence about Resto Druid — a list-mention and a reference point, not a read — so his 2026-09-19 Holy Paladin take stays live. Flagging for a human: nothing here widens his scope.
- **Dalaran Gaming — `65gAEPrNBlU` "Unholy DK NERFED, Huge Class Buffs & PvP Rework Next Reset!" (2026-10-04) → 2 takes.** Subtlety Rogue `buff` bracket `both` (the Trickster package: Fazed 5%→7% and stackable twice under Cloud Cover, Unseen Blade +15%, Coup de Grace +10%; "hard to tell right now if these will be numerically good enough") and Enhancement Shaman `buff` bracket `both` (the flat 4% is "a small buff, but still a useful one", the auto-attack half the important part; non-committal on the 35% Lava Lash). The video's PvE section also covers Unholy DK, Devourer DH, Brewmaster and Mistweaver — **none of those classes has a registry entry for him**, so no take was written for them. Everything from ~[445] onward is PvP talent tuning and is out of scope by rule 3c; it is not distilled, including the tank-taunt and Blood/Frost DK PvP talent passes.
- **izen (Izenhart) — generalCreator, metaNotes ONLY → 10 notes across two videos.** From `N8x5_4nieWk` "Pre 12.1.5 Balance Tuning | UH DK Nerfed" (2026-10-03), 8 notes: Unholy DK M+ `mixed`, Devourer DH raid `negative` + M+ `positive`, Brewmaster M+ `negative`, Mistweaver raid `positive`, Subtlety raid+M+ `mixed`, Enhancement raid `mixed` + M+ `negative`. From `ixJGTHQnF_o` "5 Mythic+ Seasons as Top DPS In A Row" (2026-10-02), 2 notes: Blood DK M+ `negative` (20+ key share 58 → 41 → 36) and Guardian Druid M+ `positive` (8% → 11% → 21% → 30%). **Supersede rule applied uniformly this run and recorded so the next run can repeat it:** a new note retires that creator's live notes for the same spec whose lens is either the same bracket outlook OR a previous tuning-pass walkthrough; pre-launch prediction notes and week-one-impression notes are a distinct historical lens and were LEFT LIVE (so his 08-16 pre-launch Unholy M+ note, 08-17 pre-launch raid notes and 08-21 Mistweaver week-one note survive). 15 notes superseded in total.
- **Four reads DECLINED from `ixJGTHQnF_o` on the list-mention rule.** "its arms 69 43 and even elemental 56 44 and even assassination 30 26... all the other DPS other than the one you know is staying there which is Arcane" is one enumeration of share figures, and taking it would have FLIPPED two substantive prior reads (Assassination 09-30 positive → negative, Arcane neutral) on exactly the evidence the skill forbids. Blood DK and Guardian Druid were taken because each has its own passage with its own series. Also declined: the Vengeance "super dominant season" aside (incidental, inside a Brewmaster history), and Discipline Priest as the healer "gatekeeper between top three and bottom three" (a reading of his gap chart rather than a Discipline read).
- **Prediction ledger.** `data/creator-predictions.json` gained `yodatv-CKGXuJMtgXI-2026-10-03` — season s2, 34 rows, nativeOrder S+/S/A/B. Six specs he never names (Devastation and Augmentation Evoker, Frost Mage, Shadow Priest, Affliction and Destruction Warlock) are ABSENT rather than reconstructed, because the list is on screen and unreadable from a transcript. Two placement sentences are ASR-mangled and the rows say so: the Prot Warrior/Prot Paladin tier heading renders as "E tier" (not a tier his scale uses) and the Discipline sentence is garbled; both resolve to B from his explicit "we're leaving them in the B tier". No tier was derived from sentiment, a title or a conditional build.
- **Lane hygiene.** All five ids removed from `videos[]`; none appeared in `seen[]` or `skipped[]`, so no weaker-lane record had to be dropped and nothing was lost.
- **Discovery — all 44 configured channels polled inline, 44/44 HTTP 200, no retries needed.** 660 feed entries; seen-set union **1,329** ids (pending seen[] 551 + skipped[] 450 + videos[] + every youtu.be id in takes, metaNotes and prediction rows). **411 unseen, 410 of them in-cycle** (bound = the OLDEST date in ptr-builds.json, 2026-06-18, derived not indexed), **249 keyword-matching**. That is the standing handed-forward backlog, not a new finding: prior runs deliberately left budget-cut videos UNSEEN so they stay auditable. **Queued 4** (nightly keeps the keyword filter; PER_RUN_CAP is 25): `n8Z9SX9cRF0` Dalaran Gaming "Blizzard Secretly Fixed These 5 Specs for M+ Season 2" (10-06), `v-h_ahehYaA` AutomaticJak "How Is Healing in Midnight Season 2?" (10-06), `sCij1D_cQoI` Dalaran Gaming "WoW 12.1.5 PTR: New Rogue Animations & Class Fixes" (10-05), `qYVsRrr7xg8` izen "12.1 Week 7 Raid Rankings | A New Mage? Lizards? Unholy Nerfs?" (10-04). **Deliberately not queued** and left UNSEEN (not `seen[]`, since none is a durable dismissal): Dratnos' two videos (encounter nerfs and a loot/Vault retrospective — neither carries a spec-strength read), the Shadarek/Whispyr/Baze/Clandon raid and key PoVs, Jedith's Twitch-costream VOD, and the large "WoW: Forever" and PvP-duel blocks from Psybear, Supatease, MadSkillzzTV and Dalaran Gaming.
- izen's `latest` advanced to the video actually distilled tonight, with the second video's two notes recorded in it explicitly rather than its title overwriting the known read.

## 2026-10-06 (local scheduled, BEFORE today's nightly) — queue drain attempted: **0 of 5 transcripts**; caption 429 persists into a THIRD day; queue 5 → 5

One probe only, per the persistent-429 rule, on a video not probed yesterday: Dalaran Gaming
`65gAEPrNBlU` (pinned yt-dlp 2026.07.04, android client, `--sleep-requests 1.5`) — player JSON and
subtitle-track listing fine, caption download HTTP 429. Third consecutive day on this IP across
disjoint videos (10-04 stop, 10-05 `CKGXuJMtgXI`, today), still the IP-scoped timedtext shape; the
24-72h decay has not happened because each daily probe is itself caption traffic. No cookies.txt
was available to an unattended run, so the authenticated fallback was not tried. Yesterday's
nightly (run 37362909812) never published — its publish job "was not acquired by Runner", a
GitHub infra failure — so the Supadata lane has not drained these either; all five stay queued.
No discovery sweep. 0 takes, 0 metaNotes, 0 skips; no data/ file changed.

## 2026-10-05 (local scheduled, BEFORE today's nightly) — queue drain attempted: **0 of 5 transcripts**; caption 429 persists into a second day; queue 5 → 5

One probe only, per the persistent-429 rule: `CKGXuJMtgXI` (pinned yt-dlp 2026.07.04, android
client, `--sleep-requests 1.5`) — info and subtitle-track listing fine, caption download HTTP 429,
same as the 10-04 stop roughly 28h earlier. Two consecutive days on the same IP matches the THIRD
429 shape (IP-scoped timedtext flag), not transient throttling, so no retry and no further videos.
The authenticated fallback needs a Riley-supplied cookies.txt and was not available to an
unattended run. All five stay queued for the nightly's Supadata lane. No discovery sweep (the
nightly polls every feed later today). 0 takes, 0 metaNotes, 0 skips; no data/ file changed.

## 2026-10-04 (local, after today's nightly) — queue drain only: **2 of 7 transcripts fetched** via yt-dlp before a persistent caption 429; 1 take added (729 → 730), 1 verified skip; queue 7 → 5

**Transport.** Pinned yt-dlp 2026.07.04, android client, `--sleep-requests 1.5`, 4s between videos.
`QsYJEKOp-dA` and `IHejgfDKrAo` landed; the third (`CKGXuJMtgXI`) drew a caption-download 429.
Retried once after 90s without the android client, as the isolated-429 rule allows. It 429'd
again, so the run stopped all caption traffic there. `N8x5_4nieWk`, `ixJGTHQnF_o`, `Kv6chpg_6fk`,
`CKGXuJMtgXI` and `65gAEPrNBlU` stay queued for the nightly's Supadata lane. No discovery sweep
this run, because the nightly polled all 44 feeds a few hours earlier.

**Distilled — Tactyks, Protection Paladin, raid, mixed** (`QsYJEKOp-dA`, t=14361, corroborated at
t=24255–24374). An 8h40m VOD published 2026-09-17: 12.1.5 PTR Kith'ix testing, then live Mythic
Coiled Altar progression. He is the stream's Protection Paladin, and both passages are his own
answers to chat (no voice-chat turn markers). His guild ran double Protection Paladin on Twin Fangs
and Blood DK + Protection Paladin on Coiled Altar for the interrupt load. He reads the 09-16
reset's encounter changes (Twin Fangs' required kicks 14 → 10, a longer interrupt timer on Coiled
Altar) as removing the Protection Paladin *requirement*: zero would be fine, though the spec still
makes both fights easier. Framed "Season 2 live". Bracket raid, which is his only permitted lens.
**Superseded his 2026-08-10 guide raid take** (`C0HuvxhvNnA?t=687`) under the same-lens
different-date rule. That take's text is unchanged, and his 08-09 tier-list placements were
not touched. The two flagged live M+ Protection Paladin takes remain an owner decision and were not touched.
**Declined from the same VOD:** (1) Blood DK at t=14429. "Not really a Blood DK" for the
add-tank role on Coiled Altar is a single-fight comp aside, and writing it would have retired his
08-09 tier-list raid placement (buff) in favour of a fight artifact. (2) Guardian, "probably fine",
the same aside, so a list-mention. (3) Every Protection Paladin remark in the 12.1.5 PTR Kith'ix
section (knockback on the frontal at t=9620–9698, "the answer is not prop paladin" at t=9948).
These sit in multi-speaker voice comms and can't be attributed to him; the second is plainly
another raider's line.

**Verified skip — Bicepspump `IHejgfDKrAo`.** This is a re-upload, with a new intro, of the
Bicepspump / Obli / waalpen podcast already skipped from Obli's channel as `cUeoz6js3OY` on
10-03. The host's own intro (t=8) says it was recorded before the October 6 Blightfall halving.
The comparative Unholy/Frost reads sit in unlabelled ASR turns, and the only passages anchored
by name are design wish-lists. 0 takes, 0 metaNotes.

`npm run audit:creators`: HIGH 0 · MED 0 · INFO 9.

## 2026-10-04 (nightly) — 44/44 feeds polled, **4 pre-fetched transcripts distilled into 5 takes** (724 → 729); Devourer DH covered by three independent creators on the October 6 pass; one Mistweaver raid take out of a spell-opinion video; queue 5 → 7

**Discovery.** All **44 distinct channelIds** behind the 79 transcribable creator entries polled
inline in the foreground, HTTP 200 with 15 entries each, **0 failures**, 660 videos. Zero
transcribable creators lack a `channelId`. Diffed against the **structured four-lane seen-set**
(`seen[]` + `skipped[]` + `videos[]` + every `youtu.be` id in a take or metaNote url), union
**1,323**: **408 unseen**, every one of them on or after the cycle-opening build date **2026-06-18**
(derived as the OLDEST date in `ptr-builds.json`, never `builds[0]`), **223** matching the nightly
keyword filter. `media:description` parsed alongside every title, which settled several borderline
cases without spending a request.

**Distilled (5 takes, all from the deterministic pre-agent fetch — the agent made no transcript
request).** `transcript-fetch/summary.json` verdict `review-required`; 4 of 5 requested videos
fetched (111 / 174 / 86 / 604 chunks, offsets in ms).
- **Shadarek — Devourer, M+, buff** (`5-aEKR25QIA`, t=217). The 8%/10% single-target lines come to
  ~6% for Annihilator and ~5% for Void's Guard, **~3% across a whole dungeon**, all on the priority
  target; his own caveat is that a *separate* Reap/Cull line would also lift Eradicate's AoE. He
  already rated Devourer good in keys and expects much more high-end play.
  ⚠️ The title says "September 6th"; the video itself says the **October 6** NA / October 7 EU
  reset. Took the content, not the title.
  **His Unholy DK, Brewmaster, Mistweaver, Subtlety and Enhancement reads in the same video are
  OUTSIDE his Demon Hunter scope and were not attributed to him** — that is five takes deliberately
  not written.
- **VooDooSaurus — Devourer, bracket-SPLIT** (`kC6gjXl4xHo`). Raid **mixed** (t=305): his sims put
  Annihilator 248k→263k (~6%) and Void's Guard 264k→275k (~4%) single target, AoE ~1.4%/~1.2%, but
  "the raid is still not great for Devourer because of how it is built" — Void's Guard stays his
  raid pick. M+ **buff** (t=213): "looking very good Mythic+ now, especially with Unholy's nerf",
  Annihilator the pick. The 12.1.5 PTR chart he also shows was **kept out of the live take**.
- **Nintern — Devourer, both, buff** (`Z6AVWgAX7n4`, t=30). Endorses the whole package, "no notes
  besides W's all around", and notes the values carry into 12.1.5.
- **LBNinja7 — Mistweaver, raid, nerf** (`16WZvRFYF3s`, t=711). This video is an **opinion ranking
  of healer SPELLS**, not a tier list, and only its one spec-level claim was distilled: Mistweaver
  is suffering for Vivify's tuning — a hundred cleaved Vivify casts over a raid fight not
  out-healing a Holy Priest's single-target Flash Heal, Vivify in the worst spot he has seen even
  after buffs, Revival abysmal as a major raid cooldown next to Tranquility or Rewind though solid
  in M+.
  **Declined from the same transcript:** his Resto Shaman **Healing Wave** complaint, which is tied
  to the Temple of Sethraliss final boss — a single-fight artifact, the inverse of the "topped one
  fight because the fight favours the role" rule — and his Unleash Life, Holy Word: Sanctify,
  Consecration, Living Flame and Crackling Jade Lightning segments, which are spell-design opinions
  with no spec-strength read.

**Supersession — same lens only, and two deliberate non-supersedes.** Retired: VooDooSaurus
2026-08-17 and Nintern 2026-09-18 (both whole-spec live reads, jointly replaced). LBNinja7
2026-09-18 **raid** (same lens).
- **Shadarek's 2026-09-19 whole-spec take was NOT retired**: tonight's is **M+-only** and cannot
  replace a both-brackets read, so they are complementary and both stay live.
- **No 12.1.5 PTR-preview take was retired.** The rule that a live read supersedes a preview keys
  on the 12.1.5 release date, and Blizzard dates the patch **October 13** — it is not live, so
  VooDooSaurus' 2026-09-16 and Nintern's 2026-09-16 preview takes stay live beside the new ones.
All five new takes are framed **"Season 2 live — …"**, never "PTR", and each says it was recorded
before the October 6 values are live.

**Queue maintained honestly, 5 → 7.** The 4 distilled videos removed from `videos[]` (and verified
absent from `seen[]`/`skipped[]`, so the one-record ladder holds). `QsYJEKOp-dA` **retained**:
summary reports `review-required` / `request-timeout: provider may have consumed a request; no
automatic retry`, so its state was not reset and no replacement was fetched. Six new in-scope
videos appended, keyword-filtered as the nightly lane requires: `IHejgfDKrAo` (Bicepspump, DK DPS
state podcast with Obli + Waalpen — multi-speaker, so attribution will need the metadata rule),
`CKGXuJMtgXI` (YoDaTV, tier-list update + meta analysis — possible `creator-predictions` capture),
`Kv6chpg_6fk` (Jedith, Devourer buffs), `N8x5_4nieWk` and `ixJGTHQnF_o` (izen, metaNote lane),
`65gAEPrNBlU` (Dalaran Gaming, October 6 recap — only Subtlety and Enhancement are inside his
scope). Seven total, well under `PER_RUN_CAP` 25; usage receipt reads 42 counted requests in the
30-day window, limit unknown.

**NOT queued, and why — all left UNSEEN rather than retired.**
- `nCgFxapXjs8` (LBNinja7, "Mistweaver Healing Buffed AGAIN 10/6", hashtag title and a one-line
  description that merely restates it — the clip-short shape). Duration is unverifiable from the
  runner, and only a *verified* sub-minute duration is a durable `seen[]` fact, so it stays unseen.
- The large **WoW: Forever** beta block (Psybear's `EjxVtoxgKAY` is explicitly about Forever
  spellpower scaling in its own description; Supatease's Forever duels are PvP *and* Forever).
  Tempting for `seen[]`, but that is still a judgment from a title/description, which this skill
  says is a bad predictor — so they stay unexamined and will be reconsidered.
- Stream VODs, gameplay/key runs and healer-grind streams (MadSkillzzTV, Bansherz, Critcake,
  Megasett, Shindigg, Hopeful, Kesslive) — guide-shaped, no spec-strength read expected.
Budget and title dismissals staying unseen is what keeps the 408-video backlog auditable.

**One bounded yt-dlp probe, then stop.** A single metadata-only `--print` on `nCgFxapXjs8` to settle
the Short question returned the **settled datacenter bot wall** ("Sign in to confirm you're not a
bot", plus the no-JS-runtime warning). Not retried, nothing escalated, no caption request made —
the 2026-07-17 decision stands and this is not a re-litigation of it.

`npm run audit:creators` → **HIGH 0 · MED 0 · INFO 9** (8 transcribable creators with zero takes
ever — Reholy, Kyrasis, Psybear, Voulk, Hopeful, Clandon, Woxtoxic, Shindigg — plus the expected
"expert lane dormant between cycles" note, since `PHASES.ptr` is null and `expertRead` returns null
for every spec, so none of tonight's takes moves a projection).

## 2026-10-03 (local run, transcript catch-up after today's nightly) — **Obli `ikERYz-aMy8` distilled into 1 Unholy RAID take**; caption 429 on the second video → stopped; queue **6 → 5**

- No discovery sweep: the nightly polled all feeds hours earlier; this run only drained the queue with yt-dlp 2026.07.04 (pin).
- `ikERYz-aMy8` **Obli — "The Inevitable Unholy Nerf is coming." (2026-10-03)**: fetched clean (android client). Solo read of the announced October 6 Blightfall cut (200% → 100%). One raid take, sentiment `nerf`, superseding his 2026-09-24 raid `buff` take (same lens, different date). No M+ claim in the video, so his 09-24 M+ take stays live. Frost not given a take: his Frost remarks are coherence/feel and "Unholy now in line with Frost", not a Frost strength read.
  ASR boss names resolved against `data/specs.json` metric names before writing: "Scissorak/Scizarak" = **Sszorak**, "Vashnate" = **Vashnik**, "Sentinels" = **Entombed Sentinels**, "Explorers" = **Lost Explorers**, "Winfangs" = **Twin Fangs**, "cord/coral alter" = **Coiled Altar**. Two first-draft phrasings were corrected on the verify pass: Coiled Altar is where he says the cut will be "most interesting" (not "hit hardest"), and his not-pulled-on-Mythic caveat is about the weaker fights, not all affected bosses.
- `5-aEKR25QIA` (Shadarek): caption download **429** with the android client, retried once ~20s later without it → **429 again**. Per the two-429s rule, stopped all caption traffic here (no authenticated cookies file available on an unattended run). Remaining queue left for the nightly's Supadata step / a later local run: `5-aEKR25QIA`, `kC6gjXl4xHo`, `Z6AVWgAX7n4`, `16WZvRFYF3s`, `QsYJEKOp-dA`.

## 2026-10-03 (nightly) — 44/44 feeds polled; **Musguete `zQgeZR1ag0Q` distilled into 2 12.1.5-PREVIEW Rogue takes**; Obli's 3-speaker DK podcast `cUeoz6js3OY` **declined on ASR-speaker attribution** → `skipped[]`; queue **3 → 6**

**Discovery.** 44 distinct channel ids behind the 79 transcribable entries (76 class + 3 general)
— **44 of 44 HTTP 200**, retries available and none needed, **660 videos**. `media:description`
parsed alongside the title on every item, as required.
- Seen-set rebuilt from STRUCTURED DATA only (`seen[]` 551 + `skipped[]` 448 + `videos[]` 3 +
  every `youtu.be` id in a take or metaNote url) = **1,318 ids**. Never regexed out of this file.
- **408 unseen**, and all 408 postdate the computed cycle bound **2026-06-18** — taken as
  `Math.min(...builds.map(b=>b.date))`, i.e. the OLDEST entry, not `builds[0]`.
- Nightly keyword filter kept (Supadata is metered): 408 → **68**.
  ⚠️ **The first filter pass was wrong and was caught by self-testing it.** A trailing `\b` in the
  patch alternation killed every suffixed form, so `BUFFS!`, `Buffed` and bare `Healer` titles
  scored zero — it reported **32** matches and silently dropped four of the five videos queued
  below, including both LBNinja7 items and VooDooSaurus. Re-run with prefix forms and a six
  known-positive self-test printed before the list. This is the 2026-08-08 extractor trap in a new
  costume; **prove the triage pass on known positives, every run.**

**Transcripts.** Pre-agent step fetched 2 of 3 queued (`summary.json` verdict
`review-required`; usage 38 counted requests / 1 uncertain in the 30-day window, limit `null`).
- `zQgeZR1ag0Q` **Musguete — "Patch 12.1.5 Rogue Changes: Everything You Need to Know"**
  (2026-10-01, 111 chunks) → **2 takes**, both `patchContext` opening
  **"12.1.5 PTR preview — NOT LIVE"** per the 2026-09-22 precedent. 12.1.5 releases **October 13**,
  `PHASES.livePatch` is null and `LABEL_FLIP_DUE` is null, and the video itself says the sim sites
  are not updated yet — so preview framing is right and these **stand BESIDE** his live
  2026-09-14 reads rather than superseding them (different lens; 0 existing 12.1.5-preview takes
  of his to retire).
  · **Outlaw, `neutral`** — Death from Above no longer adding 30 Blade Flurry energy but adding
    5 cost per target hit up to 30; his read is that big pulls are "literally the same", small
    pulls gain a little energy, damage unchanged. **This is an EXPRESSED neutral, not a
    placeholder** — he assesses the change and finds it negligible, which the rule permits.
  · **Subtlety, `mixed`** — the shadow-damage double-dip rework. He **twice declines** to call it
    (sims not updated; Blizzard's own note says the impact is under review) and then, asked for an
    opinion, leans "might be a slight nerf". `mixed` carries the hedge; `nerf` would overstate a
    call he explicitly refused to make.
  · **Assassination got NO take**, deliberately: he reports its only 12.1.5 entries as cosmetic
    (Mutilate weapon trail, Crimson Tempest animation) and offers no performance read.
  · **One line NOT distilled**, and worth recording why: "all three rogue specs very very good …
    they are not going to change that anytime soon". It is a real strength claim, but it restates
    his 09-14 comparative reads with *less* detail, and minting three live takes from it would
    supersede the richer ones — "trades information for recency". His 09-14 set stands.
  · `latest` advanced to this video; `videos[]` entry removed (precedence ladder).
- `cUeoz6js3OY` **Obli — "How has the state of DK been in Season 2 of Midnight? /w @Bicepspump &
  @waalpen"** (2026-10-02, 1,532 chunks ≈ 55 min) → **`skipped[]`, reason preserved in the entry.**
  Read in full. It DOES carry substantive Season-2 DK reads — Blightfall-era Unholy called
  "absolutely busted" and answered "Yes, it is" to S tier in M+, Unholy trumping Frost almost
  everywhere, Frost limited to Twin Fangs in the raid, the two profiles converging — **and not one
  of them is attributable.** The caption track has no speaker labels, only inconsistent turn
  markers; the ONLY passages anchored to Obli by name are "One change on unholy obly that you
  would do" (26:30) and "Obly, what about you?" (54:19), both design wish-lists (rotation/resource
  critique, "buff Frost DK cooldown"), which carry no spec-strength read. `waalpen` is not a
  registered creator at all. The `yt-dlp --print "%(description)s"` route that normally resolves
  guest/chapter attribution is unavailable here — three probes, all "Sign in to confirm you're not
  a bot", then **stopped** (settled 2026-07-17; no install, no upgrade, no retry loop).
  Declined under the AutomaticJak / Maximum-watch-along precedents. Nothing of consequence lost:
  Obli's own current Unholy raid+M+ reads are on file from 2026-09-24, and his 2026-10-03 SOLO
  video on the same nerf is queued below.
- `QsYJEKOp-dA` (Tactyks) **stays queued** — collector reports `review-required`,
  "request-timeout: provider may have consumed a request; no automatic retry". State left exactly
  as received: not reset, no replacement fetched.

**Queued (3 → 6, inside `PER_RUN_CAP` 25).** All five new ones are analysis-shaped, in-scope PvE
Midnight, published 10-02/10-03:
`ikERYz-aMy8` Obli "The Inevitable Unholy Nerf is coming." (description promises the Blightfall
nerf *and* where Unholy stands against Frost — the highest-value item in the sweep) ·
`5-aEKR25QIA` Shadarek "Devourer Buffs & Unholy DK Nerfs" (his title says "September 6th"; the
pass is October 6) · `kC6gjXl4xHo` VooDooSaurus "Devourer Demon Hunter BUFFS! What do they mean??"
· `Z6AVWgAX7n4` Nintern "Devourer Tuning 10/6" · `16WZvRFYF3s` LBNinja7 "The WORST Healer Spells
in the GAME | Midnight S2".

**Left UNSEEN on purpose** (budget/transport/shape dismissals are not durable): the ~62 other
keyword matches — boss and key POVs, stream VODs, PvP duel series (Dalaran Gaming, Supatease), the
whole WoW: Forever beta lane, and spec guides. Two LBNinja7 hashtag-style items
(`nCgFxapXjs8` "Mistweaver Healing Buffed AGAIN 10/6", `Ljq_r4zAa0g` 09-19) look like Shorts, and
a sub-minute duration WOULD be a durable `seen[]` fact — but duration cannot be measured from this
runner with yt-dlp walled, so they stay unseen rather than guessed.

`npm run audit:creators`: **HIGH 0 · MED 0 · INFO 9** (8 transcribable creators who have never
yielded a take, plus the expected "expert lane dormant between cycles" note — `expertRead` returns
null for all 40 specs in both brackets while `PHASES.ptr` is null, which is dormancy, not a gap).
**No creator opinion moved any tier.**

## 2026-10-02 (nightly) — 44/44 feeds polled; izen `LKzPqYFo6dw` distilled into **7 M+ metaNotes** (7 superseded); queue **2 → 3** (Obli DK season round-up + Musguete 12.1.5 Rogue); Tactyks `QsYJEKOp-dA` still `review-required`

- **Discovery:** every configured feed polled inline in the foreground — **44 distinct channel
  ids** behind the 79 transcribable entries (76 class-scoped + 3 `generalCreators`), up to 3
  attempts each, **44 of 44 HTTP 200, 0 failures, 0 entries missing a `channelId`**; the 40
  `transcribable: false` entries skipped by design.
- **Seen-set from structured data only** — `seen[]` 551 + `skipped[]` 448 + `videos[]` + every
  `youtu.be` id in a take or metaNote url = **1,316 ids**. Never regexed from this file.
- **402 unseen videos are in-cycle** against the computed bound (the OLDEST date in
  `ptr-builds.json`, **2026-06-18**, taken as a DATE and not an index), **184** of them
  keyword-matching. Nightly run ⇒ the keyword filter stays and the queue stays narrow; nothing
  was marked `seen[]` on a budget or title judgment, so the other 400 stay genuinely
  unexamined and reconsiderable.
- **Transcripts:** the deterministic step fetched 1 of the 2 queued (`summary.json` verdict
  `review-required`; usage 36 counted requests in the 30-day window, `limit` null). No agent-side
  yt-dlp or API call — this runner holds no transcript credentials.
- **izen `LKzPqYFo6dw`** "2/5 New Meta Specs? | Mythic+ Week 6 — 2 Weeks From 12.1.5"
  (published 2026-09-30, **481 chunks / 3,447 words, read in full**) → **7 metaNotes**, M+ lens,
  `generalCreators` lane only (never `takes[]`). His thesis is that the September 23 Unholy
  bug-fix buff is displacing two of the five meta-comp slots:
  **Unholy DK positive** (overall representation more than doubled ~2.2 → 4.8%, **0.2 → 4.8% in
  the highest keys**, ~15% of popular comps, and he judges its single-target/boss damage genuinely
  competitive rather than just popular);
  **Arms Warrior negative** (−14% in one week after a month that gained 7%; the all-rounder cut
  when a fifth candidate arrives, though he still credits two-target cleave, Execute and the shout);
  **Blood DK negative but explicitly NOT nerfed** (two specs of one class are historically not
  meta together, so Blood yields the tank slot; he still rates its damage above Guardian's and
  notes its larger defensive array);
  **Guardian Druid positive with no buff behind it** (11 → 22% of 20+ keys against Blood's opening
  83%, 27 → 40% in the post-hotfix cut, effective damage-taken parity once self-healing is netted
  — 290k vs 190k taken, ~50k external each — plus Mark of the Wild and big-pull synergy; he keeps
  the caveat that Guardian's damage is still a reasonable amount behind);
  **Assassination Rogue positive** (+6%, priority damage too valuable to drop);
  **Elemental Shaman mixed** (still growing, but weak single target and named a replacement
  candidate alongside Arms);
  **Arcane Mage neutral** — a read he genuinely expresses (unmoved since the season began, ruled
  out as the spec Unholy replaces), not a filler neutral.
  Each supersedes **that creator's previous live M+ note for the same spec** (7 superseded: Unholy
  09-25, Blood 09-25, Guardian 09-25, Elemental 09-25, Arms 09-22, Assassination 09-22, Arcane
  09-22). His 2026-08-16/08-17 **pre-launch** panels were left live, as every newer live note on
  this file has done. Every number was checked back against the chunk it deep-links to, and ASR
  mangles ("Anoli"/"ank" for Unholy, "Mwever" for Mistweaver, "rally cry") are paraphrased, never
  quoted.
- **DECLINED, on the documented rules:** Protection Paladin, Protection Warrior and Brewmaster —
  a single +21 damage-taken log plus a bare "the other tanks gave up on them" enumeration, i.e.
  fight artifact + list-mention; **Frost DK** — "stays practically the same" is a representation
  observation inside an enumeration, and the 2026-08-07 precedent is explicit that Frost DK must
  not be read off list membership; **Feral / Outlaw / Windwalker** — named only in a list of niche
  melee comps; **Mistweaver** — a Season-1 historical analogy, not a current read.
- Its id was removed from `videos[]` in the same edit (one-record rule), and izen's
  `generalCreators.latest` advanced to this distilled video rather than to a fresh title.
- **`QsYJEKOp-dA` (Tactyks) stays queued, untouched:** the provider returned
  `request-timeout: provider may have consumed a request; no automatic retry`, recorded as
  `review-required`. State was not reset and no replacement fetch was attempted.
- **QUEUED 2 (queue 2 → 3)**, both verified against this run's live RSS with an author match:
  **Obli `cUeoz6js3OY`** "How has the state of DK been in Season 2 of Midnight? /w @Bicepspump &
  @waalpen" (2026-10-02) — a season-state round-up inside his registered Frost/Unholy scope; it
  has **two guests**, so the ASR-has-no-speakers rule applies at distillation and only
  self-anchored claims may be attributed to him. **Musguete `zQgeZR1ag0Q`** "Patch 12.1.5 Rogue
  Changes: Everything You Need to Know" (2026-10-01) — in his Outlaw/Assassination/Subtlety scope;
  being pre-release 12.1.5 material it would be framed `"12.1.5 PTR preview — NOT LIVE"`, since
  `PHASES.livePatch` and `LABEL_FLIP_DUE` are both still null and the patch is dated Oct 13.
- **Not queued, with reasons** (so the next run need not re-reason them): the eight YoDaTV "Why
  Your Tank is Dying in …" dungeon-mechanic guides and Tactyks'/Bansherz' Mythic Ula'tek boss
  guides (guide-shaped, no spec-strength read); Shadarek's bonus-roll/crest PSA (gearing PSA);
  the leak/Critcake/Whispyr/Kalamazi key-run and prog streams; everything titled "WoW: Forever"
  (a different product); Dalaran Gaming's 5v5 duel series and Supatease's "Midnight PVP Tier List
  Update" (PvP lens, out of scope). None of these was written into `seen[]` — they remain unseen
  so a later run can still verify by transcript if one looks worth it.
- **No creator opinion touched a tier, a consensus or the frozen forecast.** `npm run
  audit:creators` → **HIGH 0 · MED 0 · INFO 9** (8 zero-take transcribable entries + the standing
  "expert lane dormant between cycles" note).

## 2026-10-02 (local, scheduled) — queue **2 → 2**: 0 captions fetched (persistent 429, sixth day); 0 takes, 0 metaNotes; run BEFORE today's nightly, which had not fired by 14:48Z

- Queue on entry: Tactyks `QsYJEKOp-dA` (Supadata `review-required`, untouched) and izen `LKzPqYFo6dw` ("2/5 New Meta Specs? | Mythic+ Week 6", 09-30, queued by the 10-01 nightly). Dratnos `eetDj-TI5UM` left the queue in the 10-01 nightly (`skipped[]`).
- One caption download attempted, on izen `LKzPqYFo6dw` (the newer item, never probed locally), default client, `--sleep-requests 3`: the android-vr player fetch succeeded and the subtitle request returned **HTTP 429** — the same timedtext shape as 09-25 through 10-01. **Caption traffic stopped there**; no second probe, no breadth sweep (same endpoint).
- yt-dlp still 2026.07.04 against the 2026.8.19 pin, not changed in-run. No authenticated fallback (needs a cookies.txt from Riley). `data/` unchanged; manifest left alone (partial run).

## 2026-10-01 (nightly) — 44/44 feeds polled, 660 entries, 400 unseen in-cycle; **1 transcript read → `skipped[]`, 1 queued; 0 takes, 0 metaNotes**; Tactyks still `review-required`

**Discovery.** Every configured YouTube feed polled inline in the foreground — 44 unique
`channelId`s behind the 79 transcribable creator entries (76 class-scoped + 3
`generalCreators`), up to 3 attempts each with backoff: **44 of 44 HTTP 200, 0 failures, 0
entries missing a channelId**. The 40 `transcribable: false` entries were skipped by design.
660 feed entries, `media:description` parsed alongside the title on every one.

**Seen-set from STRUCTURED DATA only** (never a regex over this file): `seen[]` 551 +
`skipped[]` 447 + `videos[]` 2 + 315 distinct `youtu.be` ids cited by a take or metaNote =
**1,315 ids**. 400 entries are unseen, and **every one of them is on or after the cycle bound
2026-06-18**, derived as `Math.min` over the dates in `data/ptr-builds.json` (never
`builds[0]`, which is the 09-29 hotfix). 251 of the 400 pass the nightly keyword cut
(class/spec names + Midnight/12.1/Season), which stays ON because the queue is drained by the
metered provider.

**No YouTube or transcript-API request was made by this agent.**
`transcript-fetch/summary.json` verdict **`review-required`** (requested 1 / fetched 1 /
cached 0):
- `QsYJEKOp-dA` (Tactyks, "Kith'ix Raid Testing on the 12.1.5 PTR…", 09-17, queued 09-26)
  remains `review-required` on *"request-timeout: provider may have consumed a request; no
  automatic retry"*, `failures: 1`, `nextAttemptAt: null`. It **stays queued with its retry
  state untouched** and no replacement was fetched. The verdict is neither `unauthorized` nor
  `limit-exceeded`, so no API-key problem is flagged in the manifest summary.
- Usage receipt: 35 counted requests / 1 uncertain in the 30-day window, `limit: null`.

**DISTILLED 0 takes and 0 metaNotes.**

**SKIPPED with a transcript-verified reason (1):** `eetDj-TI5UM` — Dratnos, "Weekly Vault:
Passion Raids" (2026-09-29), all **381** chunks read. It is a Great Vault loot-selection
walkthrough across his six tanks: neck/bracer/helmet/belt item-level arithmetic, socketed-vs-
unsocketed comparisons, bonus-roll sequencing against the new Nebulous Voidcore cadence, crest
saving until the Myth achievement, and an aside that he ran no M+ keys last week. That is
gear-level content, and the rule is explicit that an item- or gear-level claim never mints a
take. His registered scope here is **Warrior Arms/Fury**, and the warrior passage is purely
"which vault slot rolled what". The one comparative line in the whole transcript —
*"surprisingly the auto attacks were not anywhere near as bad as I thought … my fears were a
little overblown on playing Brewmaster on those fights once we have a decent chunk of gear"* —
fails on two independent tests: it is a single-encounter, gear-conditional survivability
observation (a fight artifact, not a spec-strength call), and **Brewmaster is outside his
registered scope**. Minting a neutral to record that the video was watched would have asserted
a directional view he never expressed and diluted his live Warrior reads through `expertRead`'s
per-creator averaging. 0 takes, 0 metaNotes. Moved out of `videos[]` into `skipped[]` in the
same edit, so the one-record rule holds (overlap check across all four lanes: 0).

**QUEUED 1, chosen on its `media:description`, not its title:** `LKzPqYFo6dw` — izen
(Izenhart), "2/5 New Meta Specs? | Mythic+ Week 6 - 2 Weeks From 12.1.5" (2026-09-30). The
description is a per-spec chapter list — *01:25 The Unholy Growth · 02:34 Damage Profiles ·
03:32 But if UH is growing… · 05:18 …then one is falling · 07:14 The 5 DPS · 08:23 The 2xRed
Question · 10:02 Guardian Druid · 16:14 Different Comps?* — and names "2 More DPS Specs up as
potential TOP 3 Picks in M+ as well as the major growing of the potential new Meta Tank". That
is the `metaNotes[]` archetype for a `generalCreators` entry, and the firewall holds: izen can
never receive a specialist `takes[]` attribution.

**Declined on description and left UNSEEN** (a budget/description judgment is not a durable
dismissal, so `seen[]` took nothing and stays at **551**): AutomaticJak `kbnF2DNzQjU` "Three
BIG Holy Priest Tips You Need To Know" and `qk4eaZ6-bHM` (guide-shaped how-to — the documented
zero-take shape); Critcake `oIbrnsfwEOc` "+21 RLP Arms Warrior" (a key run whose description is
a gear-level claim, "all that new gear is definitely making a big difference"); NeekapHere
`oSbpQvomOuo` and Dalaran Gaming `3W6JY-T4MYw` / `AB40BDcU1Pk` (12.1.5 release-date and
patch-notes recaps — content summaries with no spec-strength read); Bansherz `WQu3KIFOdOc`
(Mythic Ula'tek boss guide, MM-focused but a kill breakdown); Obli `Vz0gSsUBZEE` (San'layn
opener how-to); Whispyr `_RqREgnO62w` "Kith'ix First Look - Patch 12.1.5" (boss first-look);
Tettles `e-1ucW1ZjUA` / `Gt0Zgk1l3Fk` / `1Ndtl2Z8A4I` and Shadarek/Megasett/Sha key VODs
(stream re-uploads). **Supatease `_8GdxRs5OpI` "Midnight PVP Tier List Update 12.1" is a
triage-out, not a budget cut** — PvP is out of scope and a PvP-lens read must never vote in
PvE; same for his duel-tournament and WoW: Forever uploads, and for Dalaran Gaming's "5v5 1v1
Duels" series. A large share of this week's keyword hits are **WoW: Forever beta** content
(class deep dives, legacy-talent reviews, Forever class updates) — a different product
entirely, and it is why the unseen count is high while the distillable set is near empty.

No `community.json` `latest` was advanced, because nothing was distilled to advance one to.
Nothing read published a tier list or rank order, so `data/creator-predictions.json` was not
written. No creator opinion moved any rating.

## 2026-10-01 (local, scheduled) — queue **2 → 2**: 0 captions fetched (persistent 429, fifth day); 0 takes, 0 metaNotes; run BEFORE today's nightly, which had not fired by 14:15Z

- `--list-subs` (never rate-limited) on both queued videos: Dratnos `eetDj-TI5UM` and Tactyks `QsYJEKOp-dA` each carry an English auto-caption track (`en` + `en-orig`), so neither is a durable no-caption dismissal and both stay in `videos[]`.
- One caption download attempted, on Dratnos `eetDj-TI5UM` (the shorter of the two), without `player_client=android` at `--sleep-requests 3`: **HTTP 429** while the player fetch succeeded — the persistent timedtext shape again (09-25, 09-26, 09-27, 09-30, now 10-01). **Caption traffic stopped there**; no second probe. Tactyks' `review-required` Supadata state left untouched.
- yt-dlp still 2026.07.04 against the 2026.8.19 pin, not changed in-run. No authenticated fallback (needs a cookies.txt from Riley) and no breadth sweep (same caption endpoint). `data/` unchanged.

## 2026-09-30 (nightly) — 44/44 feeds polled; **0 takes, 0 metaNotes**; 1 transcript-verified skip (Sha's Brewmaster kill breakdown); 1 queued (Dratnos "Weekly Vault", per-class chapters)

- **Discovery: 44 of 44 channel ids HTTP 200, 0 failures**, up to 3 attempts each with backoff, polled inline in the foreground. 44 unique ids behind the **79** transcribable creator entries (76 class-scoped + 3 `generalCreators`); 0 entries missing a `channelId`; the 40 `transcribable: false` entries skipped by design. **660** feed entries.
- **Seen-set from STRUCTURED DATA only** — `seen[]` 551 + `skipped[]` 446 + `videos[]` 2 + 315 distinct `youtu.be` ids inside take/metaNote urls = **1,314** ids. Never a regex over this file. **391 unseen**, and every one of them is on or after the cycle bound **2026-06-18**, derived as `Math.min` over `ptr-builds.json` dates (never `builds[0]`, which is now the 2026-09-29 hotfix entry). **127** pass the nightly keyword cut, which stays ON because the queue is drained by the metered provider.
- **No transcript fetched by this agent; no YouTube or transcript-API request made.** `transcript-fetch/summary.json` verdict `review-required`, requested 1 / fetched 1 / cached 0. Usage receipt: 34 counted + 1 uncertain requests in the 30-day window, `limit: null`. Neither `unauthorized` nor `limit-exceeded`, so **no API-key problem flagged**.
  - `QsYJEKOp-dA` (Tactyks, 09-17) stays `review-required` on *"request-timeout: provider may have consumed a request; no automatic retry"* — **left queued with its retry state untouched**, no replacement fetched. Fifth night in that state.
  - `Wo69fFji8fc` (Sha) was **fetched: 235 chunks** and is the one thing read this run.
- **SKIPPED with a transcript-verified reason → `skipped[]` 446 → 447: `Wo69fFji8fc` (Sha, "Mythic Nymrissa Wavecaller | Brewmaster Commentary", 2026-09-19).** All 235 chunks read. It is a **kill-breakdown guide** — three-tank strategy with double Blood DK, taunt timing on the water-jet debuff, bubble soaking discipline, gripping Frost Scales onto the boss for their ~99% damage-reduction aura, which pools to clear — and carries **no spec-strength read**. Three tempting passages, all declined:
  1. the only comparative analysis is **INTRA-spec hero talents** — Shado-Pan against Master of Harmony (`t=187`–`t=235`) — and he explicitly says both are very good with competitive logs on almost all fights and to play whichever you prefer, so there is no direction in it. This is the **2026-09-29 Critcake `2zGgllzxL3U` precedent** exactly;
  2. *"I had the rank one damage parse … I believe I've been knocked down to rank two"* (`t=286`) is a **personal log placement on a single encounter**, not a claim about Brewmaster's strength — and per the skill a spec topping one fight is a fight artifact, not a meta read;
  3. *"pretty fun fight for brewmaster if you are not on add-control duty"* (`t=299`) is enjoyment, and *"thinking about possibly playing my BDK for this fight"* (`t=305`) is **anticipation**, which the skill names as not a read.
  It had been queued on 09-29 against the documented **raid-scoped TANK coverage gap**, and that is precisely when fabrication is most tempting: minting a filler `neutral` would have asserted a directional view he never expressed AND diluted his live 2026-08-21 raid read through `expertRead`'s per-creator average. Reporting nothing is the honest outcome. **His `community.json` `latest` was NOT advanced** — nothing was distilled to advance it to.
- **QUEUED 1 → `videos[]` stays at 2: `eetDj-TI5UM` (Dratnos, "Weekly Vault: Passion Raids", 2026-09-29).** Chosen on its **`media:description`, not its title**: the description is nothing but a per-class chapter list — `0:00 Death Knight / 2:24 Paladin / 5:13 Demon Hunter / 7:30 Monk / 10:12 Druid / 11:37 Warrior` — so there is a dedicated Warrior segment from a registered M+ analyst, inside his recorded Arms/Fury scope, and he carries **no bracket firewall** (unlike Tactyks on Method M+). His registry `latest` is still a 2026-07-01 PTR video, so the lane is overdue.
- **Declined on description rather than on title**, and all left **UNSEEN** because a description judgment is not a durable dismissal: `g7TrCPeGJK4` (izen, "Mythic+ Runs Down 30%!") — its full chapter list is Bonus Rolls / Playrate / Week 4-5 / Better Rewards / Heroic over M+ / M+ Loot / 2 Seasons Upside Down / Seasons Playrate, i.e. **participation and playrate**, with no per-spec chapter, and popularity is not a strength read; `oIbrnsfwEOc` (Critcake, "HUGE Overall in +21 RLP!") — a key run whose whole description is *"All that new gear is definitely making a big difference"*, an **item-level claim**, which the skill forbids minting a take from; the 12.1.5 release-date recaps (`oSbpQvomOuo` NeekapHere "Patch Notes … highlighted by the mega delve", `3W6JY-T4MYw` / `AB40BDcU1Pk` Dalaran Gaming) — news recaps, no spec-strength read; `Ljq_r4zAa0g` (LBNinja7, "They did it… Mistweaver BUFFED!!") — empty description and `#shorts`-style hashtag title, so almost certainly sub-minute, but **duration could not be verified** (yt-dlp is bot-walled on this runner and was not attempted), and an unverified duration is not the durable fact `seen[]` requires; plus the usual out-of-scope shapes — YoDaTV's nine "Why Your Tank is Dying in <dungeon>" guides, Dalaran Gaming's 1v1-duel PvP series, Supatease's dueling-tournament rankings, and the large "WoW: Forever" beta lane, which is a different product entirely.
- **`seen[]` took nothing this run and stays at 551.** The remaining 126 keyword hits are a budget cut, not a judgment, so they stay genuinely unexamined and will be reconsidered.
- **No creator opinion moved any rating.** No tier list or rank order was published by anything read, so `data/creator-predictions.json` was not written.

## 2026-09-30 (local, scheduled) — queue **3 → 2**: 1 durable no-caption dismissal, 0 captions fetched (persistent 429, fourth day); 0 takes, 0 metaNotes; run BEFORE today's nightly, which had not fired by 14:06Z

- `--list-subs` (never rate-limited) on the three queued videos: Sha `Wo69fFji8fc` and Tactyks `QsYJEKOp-dA` both carry an English auto-caption track; **Obli `5Itu4dmNP8M` has no automatic captions and no subtitles at all**, which the same client in the same session listed normally for the other two (and for leak `5LF-JYAo8j0` as a control), so this is the video and not the transport. Metadata: 414 s, `live_status: not_live`, `was_live: False`, uploaded 2026-09-17, which is 13 days, far past any auto-caption lag. **Moved `videos[]` → `seen[]`** as a durable fact ("no caption track of any kind"), so tonight's Supadata drain does not spend a metered request on a video that has no native captions to return. Its description's "definitely the weaker spec" line was NOT distilled: a description is a triage signal, never a take source (the 09-29 Critcake lesson).
- One caption download attempted, on Sha `Wo69fFji8fc`, without `player_client=android` at `--sleep-requests 3`: **HTTP 429** while the player fetch succeeded. That is the persistent timedtext shape (09-25, 09-26, 09-27 and now 09-30), so **caption traffic stopped there**. Sha and Tactyks stay in `videos[]` for Supadata; Tactyks' `review-required` state was left untouched.
- Installed yt-dlp is 2026.07.04 against the 2026.8.19 pin, with no JS runtime; not changed in-run (the skill forbids it). No authenticated fallback, because that needs a cookies.txt from Riley, and no breadth sweep, because it uses the same caption endpoint.

## 2026-09-29 (nightly) — 44/44 feeds polled; **1 leak RAID take** from 5LF-JYAo8j0; 1 transcript-verified skip; 2 queued; 0 metaNotes

- **Discovery: 44 unique channel ids behind 79 transcribable entries (76 class-scoped + 3 `generalCreators`), 44 of 44 HTTP 200, 0 failures, 0 entries missing a `channelId`.** Seen-set rebuilt from STRUCTURED DATA only (`seen[]` 550 + `skipped[]` 445 + `videos[]` 3 + every distinct `youtu.be` id in a take or metaNote url) = **1,312 ids**. 660 feed entries, **384 unseen**, all on or after the cycle bound **2026-06-18** (derived as the OLDEST date in `ptr-builds.json`, never `builds[0]`); **170** pass the nightly keyword cut, which stays on because the queue is drained by the metered provider.
- **Transcripts: none fetched by this agent, and no YouTube or transcript-API request made.** `transcript-fetch/summary.json` verdict `review-required`, requested 2 / fetched 2 / cached 0 — `2zGgllzxL3U` fetched:407, `5LF-JYAo8j0` fetched:308, and **`QsYJEKOp-dA` (Tactyks, 09-17) is still `review-required` on "request-timeout: provider may have consumed a request; no automatic retry"**, its third night in that state, so it STAYS QUEUED with its retry state untouched and no replacement fetched. Verdict is neither `unauthorized` nor `limit-exceeded`, so no API-key problem was flagged in the manifest summary. Usage receipt: **33** counted requests / 1 uncertain in the 30-day window, limit null.
- **DISTILLED — leak `5LF-JYAo8j0`, "Mythic Twin Fangs | Rank 1 Survival Hunter PoV and Commentary" (2026-09-21) → 1 RAID take, Hunter|Survival, `nerf`, deep-linked `t=543`.** The video is mostly a boss VOD review, but it closes with an explicit standing read: Mythic Twin Fangs is a miserable encounter for Survival (pet, Harpoon and Takedown pathing plus Wildfire Bomb unable to cleave both bosses — every historical Survival problem on one boss); he then **discounts his own rank-one parse himself** — "rank one of four", because almost nobody plays the spec on it — and reads the all-specs view for the encounter with Marksmanship far above his rank-one Survival parse. Verdict distilled as his: not the worst spec in the game, but pretty bad next to Marksmanship, simply not very good, "just play marksman if you have the choice", and he is being beaten inside his own raid group by people not parsing well. The **one strength he names is add damage** on the Spawn of Vexxol adds, which the claim carries as the fight-scoped bright side he offers it as — not as a revision. Identity is anchored by self-reference throughout. **Supersedes his 2026-09-05 raid take** (same raid lens, different date — the legitimate different-date supersede) and nothing else; he holds no other live Survival lens.
  - Sentiment stayed `nerf` rather than `mixed` on purpose: the add-damage carve-out is scoped to one encounter's adds and is the documented **fight-artifact** shape, so promoting it into the sentiment would soften a read he states three separate ways as negative.
- **SKIPPED with a transcript-verified reason — Critcake `2zGgllzxL3U`, "THANE Blasts?? - +21 Temple of Sethraliss" (2026-09-27).** ⚠️ **Queued on 09-28 on the strength of its `media:description`, which promised "Arms' ST/prio/2T damage is still higher though" — and the word "Arms" appears ZERO times in the transcript.** What is actually there is intra-spec: Mountain Thane was buffed ~3%, does less single target than **Slayer** and more AoE than Slayer, and he calls it solid on overall — Fury Mountain Thane against Fury Slayer, i.e. the hero-talent-within-one-spec standing skip (YoDaTV `qIIE4KDp_uU` precedent). Substance worth keeping: he plays a bloodthirst-focused variant over the standard raging-blow build and drops Blood Craze for Enrage Regeneration; you get **five globals inside an Improved Whirlwind window** when the final stack is consumed by Rampage, because the buff-consumption is delayed; and **recent sims have retired the Thunder Clap-spam rotation above six targets** (Thunder Blast stays high priority, Thunder Clap only to refresh). No read on Fury against any other spec, so a sentiment would have been the distiller's; a filler neutral would also dilute his substantive 09-16 Arms and 09-17 Fury reads through `expertRead`'s per-creator average. **The description being wrong about its own video is the lesson** — it is a good triage signal and not a substitute for the transcript.
- **QUEUED (2, keyword-relevant, no fetched transcript), both chosen on `media:description`:** **Obli `5Itu4dmNP8M`** "THE TWIN FANGS MYTHIC / Unholy DK POV" (2026-09-17 — its description says outright "Its **DEFINITELY the weaker spec**" and that he had already killed it on Frost, i.e. an explicit Unholy-against-Frost read inside his registered Frost/Unholy scope); and **Sha `Wo69fFji8fc`** "Mythic Nymrissa Wavecaller | Brewmaster Commentary" (2026-09-19 — a kill breakdown from the registered Brewmaster specialist, queued specifically at the documented raid-scoped **TANK** coverage gap).
- ⚠️ **yt-dlp metadata is unavailable on this runner and was abandoned after two calls.** Probing `5Itu4dmNP8M` and `Ljq_r4zAa0g` for `duration`/`live_status` returned the settled datacenter bot wall ("Sign in to confirm you're not a bot"), plus a new warning that **no JS runtime is present, so extraction is deprecated and metadata may be missing**. Stopped immediately rather than hammering, per the skill. Consequence: **LBNinja7 `Ljq_r4zAa0g`** "They did it… Mistweaver BUFFED!!" (09-19) could NOT be checked for the sub-minute Short shape its hashtag title and empty description suggest, so it was **not** queued and stays **UNSEEN** — an unverifiable candidate is an uncertainty dismissal, not a durable one.
- **The other 168 keyword hits stay UNSEEN, not `seen[]`** — a budget cut is not a durable dismissal, and `seen[]` took nothing this run. The backlog is overwhelmingly raid and key PoVs (Shadarek, Bansherz, Whispyr, Clandon, AutomaticJak, Reholy, Musguete, Preheat, Baze, J-Funk), Dratnos/Tactyks boss guides, Dalaran Gaming's and Supatease's PvP duel series, and the large **"WoW: Forever"** wave. Also examined and deliberately not queued: izen `g7TrCPeGJK4` (M+ participation counts, no per-spec reads); Musguete `gpE3J7s5_zM` (Fatebond vs Deathstalker — intra-Assassination hero talents, same skip as Critcake tonight); YoDaTV `qIIE4KDp_uU` (Deathbringer vs San'layn, intra-Blood); Whispyr `WtRqmNBkcEo` (trinket-nerf sims — an item-level claim, which never mints a take); Musguete `M0C9Y8x-Ll0` ("Sub Rogue IS PUMPING" on Mythic **Nymrissa**, the world boss — a fight artifact by construction); Supatease `Z8txiZ6jSPY` (PvP lane); Sha `5B5XWvXrNFY` and Dorki `eoh6M6x0ohU` (guide-shaped).
- **`latest` advanced on leak only**, to state what was actually distilled tonight. Critcake's was left as his 09-17 distilled read rather than overwritten with a verified skip — the rule is that `latest` states what is KNOWN, not what is newest. Neither video published a tier list or rank order (leak reads a third-party Warcraft Logs ranking, which is not his own prediction panel), so `data/creator-predictions.json` was not written. **No creator opinion moved any rating.**

## 2026-09-28 (nightly) — 44/44 feeds polled; **16 izen raid metaNotes** from jBVWrW2ibOw; 1 transcript-verified skip; 2 queued; 0 takes

- **Discovery: 44 unique channel ids behind 79 transcribable entries (76 class-scoped + 3 generalCreators), 44 of 44 HTTP 200, 0 failures, 0 entries missing a `channelId`.** Seen-set rebuilt from STRUCTURED DATA only (`seen[]` 550 + `skipped[]` 444 + `videos[]` + every `youtu.be` id in a take or metaNote url) = **1,310 ids**. **380 unseen videos**, all on or after the cycle bound **2026-06-18** (derived as the OLDEST date in `ptr-builds.json`, never `builds[0]`); **225** pass the nightly keyword filter, which stays on because the queue is drained by the metered API.
- **Transcripts: none fetched by this agent.** `transcript-fetch/summary.json` verdict `review-required`, requested 2 / fetched 2 / cached 0 — `jBVWrW2ibOw` fetched:446, `6PSzZBIDrYc` fetched:105, and **`QsYJEKOp-dA` (Tactyks, 09-17) is `review-required` on "request-timeout: provider may have consumed a request; no automatic retry"**, so it STAYS QUEUED with its state untouched and no replacement fetched. The verdict is neither `unauthorized` nor `limit-exceeded`, so no API-key problem was flagged in the manifest summary. Usage receipt: 31 counted requests / 1 uncertain in the 30-day window, limit null.
- **DISTILLED — izen `jBVWrW2ibOw`, "Raid Top DPS & HPS Results Post-Tuning | Week 6 | New Rising Faces" (2026-09-26) → 16 raid-lens metaNotes.** General-creator lane only, never `takes[]`. Unholy DK **positive** (bottom three → first overall; buffs weighted to single target, Red Plague + the Blightfall fix), Frost DK **positive but far smaller** (Obliterate ~15-20% of a single-target boss), Augmentation **positive** (personal-damage buff on a spec ~80%+ buff damage; he walks a Coilfang Darter log where ~17% is the player's own buttons), Marksmanship **positive** (the only small buff visibly landing; best of the three Hunters), Frost Mage **positive** against Fire, Resto Druid **positive** (HoT build, closing on Preservation), Havoc **mixed** (Aldrachi Ripper adopted for Wounded Quarry funnel, standings unmoved), Devastation **mixed**, Windwalker / Subtlety / Retribution **neutral** (Trickster and Templar still unplayed), Survival **negative** (no increase at all), Preservation / Fire Mage / Shadow Priest / Balance **negative**.
- ⚠️ **Supersede was scoped to the UNAMBIGUOUS raid lens and no further — 15 notes retired, not 40.** The new video is raid-only, so it superseded izen's live `raid outlook` / `RAID meta predictions` / `raid-meta recap` notes for those 16 specs. His **mixed-lens tuning walkthroughs were deliberately left live** (the 09-19 "announced September 22 tuning pass" and 09-23 "how the September 22 tuning is actually landing" notes cover *Mythic+ AND raid*), because a raid-only read does not replace their M+ half — the over-supersede failure the skill records from the Kalamazi bracket pass. Under-superseding costs drawer clutter; the meta nudge reads the NEWEST non-superseded note anyway.
- **Two claims declined from the same video, on the rules:** **Devourer DH** appears only inside the opening enumeration of buffed specs and is never analysed → list-mention, dropped; and the **Mountain Thane** remark is class-wide ("we are not going to be playing Mountain King in the raid regardless") and was **not** attributed to Arms or Fury.
- **SKIPPED with a transcript-verified reason — leak `6PSzZBIDrYc`, "Wildfire Bomb is Bugged... Again." (2026-09-26).** Substance worth keeping: the September 22 **+20% Wildfire Bomb buff did not apply to the periodic portion of REGULAR Wildfire Bomb** (it did apply to the initial hit and to the Shrapnel Bomb dot), read off the AP coefficients — 20.988% against Shrapnel's 25.2%, exactly 20.988% x 1.2 — with **no raid impact** because raid builds already ran Shrapnel Bomb, and in M+ grenade-juggler now 1.5-4.3% behind flanked at 5 and 8 targets, so he recommends flanked with Shrapnel Bomb and the Flanker's Advantage point moved to Shell Shock. **No take**: every comparison is intra-spec between two Survival builds, with no read on Survival against any other spec and no tier or meta call. Writing a sentiment would have meant the distiller supplying the direction, and a filler neutral would have diluted his substantive 08-22 live M+ standing read through `expertRead`'s per-creator average. It is a bug claim, not Blizzard's notes, so it is not feed material either.
- **QUEUED (2, keyword-relevant, no fetched transcript):** Critcake `2zGgllzxL3U` "THANE Blasts?? - +21 Temple of Sethraliss" (2026-09-27 — its own description carries an explicit comparative read, "first impression of Thane after buffs is surprisingly good... Arms' ST/prio/2T damage is still higher though"), and leak `5LF-JYAo8j0` "Mythic Twin Fangs | Rank 1 Survival Hunter PoV and Commentary" (2026-09-21, description states a spec-standing read). `media:description` was parsed on the discovery pass and is what settled both.
- **The rest of the 380 stayed UNSEEN on purpose.** They are budget dismissals, not durable ones: the sweep is overwhelmingly stream VODs, key-run PoVs, Dalaran Gaming's PvP duel series (out of scope) and **"WoW: Forever" beta content**. Tempting as it is to retire the Forever videos wholesale, marking a budget cut as seen is the failure that silently abandons a handed-forward backlog — anything not in one of the four lanes is genuinely unexamined and gets reconsidered.
- `generalCreators` `latest` for izen advanced to state what was actually distilled tonight. No creator take moved any tier.

## 2026-09-27 (local, scheduled) — 0 captions (persistent 429, third day); 0 takes, 0 metaNotes; queue left to the nightly's Supadata lane

- Probed once at 14:07Z, before today's nightly, on izen `peDmFfrUZeg`. The caption download returned HTTP 429 while the player fetch succeeded. One paced retry without `player_client=android` at `--sleep-requests 3` also returned 429. **Caption traffic stopped there.** This is the persistent timedtext shape (09-25, 09-26 and now 09-27).
- The nightly then drained that queue itself (published `af66dfd`: 4 izen metaNotes + 3 12.1.5 takes) and left 3 in the queue: Tactyks `QsYJEKOp-dA` (carried over from 09-26), plus two it queued today, izen `jBVWrW2ibOw` and leak `6PSzZBIDrYc`. **None were attempted here**, because the IP flag has not cleared. All three stay in `videos[]` for Supadata. `data/` was not touched by this skill.
- No authenticated fallback: this was an unattended run, and that lane needs a cookies.txt from Riley. No breadth sweep, since it needs the same caption endpoint.

## 2026-09-27 (nightly) — 44 feeds, 0 failures; 2 of 3 transcripts resolved → **4 metaNotes + 3 takes**, 2 queued; 1 left `review-required`

- **Transcripts.** `summary.json` verdict **`review-required`**: 2 of 3 fetched natively (`peDmFfrUZeg` 449 chunks, `GWaPC3CyfwI` 336), 0 cached, **29 counted requests** in the 30-day window, no configured limit. `QsYJEKOp-dA` (Tactyks) returned `review-required` on a **request-timeout that may have consumed a provider request** — so it **stays in `videos[]`** with its retry state untouched and no replacement was fetched. No YouTube or transcript-API request was made by this agent.
- **izen `peDmFfrUZeg` "EMERGENCY BROADCAST: Unholy DK now S Tier M+ DPS" (09-25) → 4 M+ `metaNotes`.** His follow-up on the September 23 Blightfall bug fix actually landing.
  · **Unholy DK `positive`** — the 09-23 asterisk resolved his way: every new top Unholy key is dated to this reset and every one runs Blightfall, against Arcane results spanning ten days. Play rate 0.7%→11% at all levels, 2%→5.6% at 15+, 0.2%→**3.4%** at 20+. Profile: priority damage inside AoE pulls ahead of Elemental and matching Arcane on the Altar of Fangs and Murder Row openers; pure single target ahead of Elemental, just behind Subtlety; one clear hole, short burst windows. His own two caveats are in the note (a handful of top keys only; Blizzard may nerf it back). **Supersedes his 09-23 `mixed` Unholy note**, which was explicitly conditional on this fix.
  · **Guardian Druid `positive`** — 12%→22% on like-for-like first-three-days windows; he names it the likeliest tank to make room for an Unholy DK, on Mark of the Wild's neutral versatility. Supersedes his 09-22 note.
  · **Elemental Shaman `mixed`, not negative** — he still calls it currently meta, but argues the comp case against it for the first time ("what's the point in keeping an elemental"), noting the swap costs no Bloodlust and the real loss is Arms' Windfury. `mixed` is the faithful read; `negative` would overstate a spec he calls meta in the same breath. Supersedes his 09-22 `positive` note.
  · **Blood DK `mixed`** — directly contradicts the "flat play rate" half of his 09-22 note: ~60% down by nearly 10 points this reset. The causal claim is **explicitly his speculation** (drop the Blood tank to fit a DK as DPS) and is labelled as such; the observed double-DK groups are reported as the intermediate state. Supersedes 09-22; his 09-23 note (the aura cut is immaterial, Blood still top tank damage) is a different subject and stays live.
  · **NOT distilled:** Demonology, whose only content is second-hand ("warlocks have been crying") plus the same squishiness point his 09-22 `negative` note already carries; Arcane and Subtlety, which appear only as the benchmarks Unholy is measured against; and his closing "as a healer, I'm biased, I prefer DKs over elementals, arms, wind walkers, demos, BM hunters" — self-declared bias and a bare enumeration, twice disqualified.
  - ASR note: this transcript writes Unholy as **"Anoli"/"Anholi"** and Blightfall as **"bllightfall"/"blindfold"/"Bllightfold"**. Paraphrased with the real names; no caption text quoted.
- **Dalaran Gaming `GWaPC3CyfwI` "WoW 12.1.5 PTR: Demon Hunter Rework, Rogue Buffs & More!" (09-26) → 3 takes**, all framed **"12.1.5 PTR preview — NOT LIVE"** (the patch has no launch date; `PHASES.livePatch` and `LABEL_FLIP_DUE` both null, so the live framing does not apply). It reviews the **2026-09-15** update of thread 2344395, i.e. content already in the notes-only preview ledger, so the video is a creator read and not a notes source.
  · **Outlaw `buff`** — the Deft Maneuvers rework (flat Blade Flurry surcharge → per-target cost) as the fix for maintaining Blade Flurry on one or two extra targets without high haste; "a very good convenience change that should result in a decent damage increase".
  · **Subtlety `mixed`** — he declines to score it in his own words: buff "potentially", nerf "conceivably"; wants the double-dip cleanup, expects consistency and possibly a tuning pass afterwards.
  · **Restoration Druid `buff`** — Nature's Bounty's Regrowth cleave read as "potentially good", compared to Glimmer Paladin, with the three-target cap named as its limit.
  · **Out of scope and NOT written:** Devourer DH (the video's headline), Holy Priest's Ultimate Serenity move, and the Protection Warrior Execute rollback deferred to 12.2/13.0 — none of Demon Hunter, Priest or Warrior is in his registered scope. Frost Mage IS in scope and still yielded nothing: the segment is bug-fix description with "it's hard to say honestly" as its only verdict, and minting a `neutral` there would be the placeholder the skill forbids.
  - ASR note: the transcript says "death maneuvers"; the talent is **Deft Maneuvers**.
- **Discovery.** 44 unique channel feeds behind 79 transcribable entries (76 class-scoped + 3 `generalCreators`), up to 3 attempts each, **44/44 HTTP 200, 0 errors**; the 40 `transcribable: false` entries skipped. Seen-set **1,308** ids from structured lanes only (`seen[]` 550 + `skipped[]` 444 + `videos[]` 3 + every distinct `youtu.be/<id>` in a take or metaNote). **374** unseen videos on or after the cycle bound **2026-06-18** (oldest date in ptr-builds.json, never `builds[0]`); **221** pass the nightly keyword cut.
- **2 queued**, both checked against `media:description` first: izen **`jBVWrW2ibOw`** "Raid Top DPS & HPS Results Post-Tuning | Week 6" — the chaptered per-spec RAID recap, and the raid counterpart to tonight's M+ notes; **`6PSzZBIDrYc`** leak "Wildfire Bomb is Bugged... Again." — his own description says it does not impact raid but can impact M+ and names the affected builds, i.e. a Survival Hunter read, inside his scope.
- **Deliberately not queued:** Zorthas `2VZwadTw-xU` "Why Was The Venomous Abyss So Bad?" (chaptered boss-by-boss raid DESIGN critique — no spec-strength content in the take model); AutomaticJak `N_1_KyNkFt4` (recurring stream VOD, description is links only, and his Disc/Holy reads were distilled 09-26); Sha `5B5XWvXrNFY` (first-pull dungeon guide); Shadarek `R5M0HJ-y0Q0` (Havoc commentary guide; his 09-23 Havoc reads stand); YoDaTV `qIIE4KDp_uU` (Deathbringer-vs-San'layn, hero-talent WITHIN Blood — the standing skip precedent); Obli `-nCfBUSYIU8` and AutomaticJak `dNwsLGq631M` (guide-shaped, held over from 09-26); Supatease `1UzY0mbiO-s` (PvP lane); the large **WoW: Forever** wave (Psybear, Supatease, Kalamazi, Dalaran Gaming, Nintern, Bansherz, Shindigg, NeekapHere) — a different product, and "different game version" is a content judgment, so they stay **unseen**.
- **The other 219 keyword hits stay UNSEEN, not `seen[]`** — a budget cut is not a durable dismissal, and `seen[]` took nothing this run. The backlog is mostly Mythic raid and key POVs (Shadarek, Bansherz, Critcake, Whispyr, Megasett, Preheat, Hopeful, Clandon, Tettles), Dratnos/Tactyks boss guides, Dalaran Gaming's PvP duel series, and the Forever wave.
- `latest` advanced on izen and on all five Dalaran Gaming class entries to the videos actually distilled. Neither video published a tier list or rank order — izen's "S Tier" is a TITLE and the skill forbids deriving a tier from one — so `creator-predictions.json` was not written. No creator opinion moved any tier.

## 2026-09-26 (nightly) — 44 feeds polled, 3 transcripts resolved: 2 takes, 1 verified skip, 1 prediction panel, 3 queued

- **Discovery.** All **44 unique channel feeds** behind the 79 configured transcribable entries polled (76 class-scoped + 3 `generalCreators`; most creators are registered under several classes and share one feed), **0 feed errors**. Seen-set **1,305 ids** from the four structured lanes. **372** unique unseen videos on or after the cycle bound **2026-06-18** (oldest date in ptr-builds.json, not `builds[0]`); **219** pass the nightly keyword filter. The remainder stay **UNSEEN** — a budget cut, not a durable dismissal.
- **Transcripts.** The deterministic step fetched all 3 queued videos (`summary.json` verdict `ok`, 3/3 fetched, 0 cached, **26 counted requests** in the 30-day window, no configured limit). No transcript was fetched by this agent. The runner's YouTube bot-wall was re-confirmed on a 4-video `yt-dlp` metadata probe (all four "Sign in to confirm you're not a bot") and the probe was then **abandoned rather than retried** — settled behaviour, not a new finding.
- **AutomaticJak `WglElpwZpZ4` "Is Disc BACK in Mythic+?" → 1 take (Discipline Priest, M+, `buff`).** Four +20 keys across both hero trees on the live dungeon-only Atonement buff: Atonement heals again, "no longer dead in keys", the 1% is reachable now; Voidweaver over Oracle on mana and AoE Atonement (he cites the Priest Discord's 27% vs ~17.5% split); explicitly **not meta** — binary one-dimensional healing with no fallback layer, weak scaling past Evangelism/Archangel, personals worse than Holy's against the season's bleeds, bad on the gather, Ruby Life Pools and Voidscar Arena heal checks a struggle where Den of Nalorakk and Murder Row were comfortable. Supersedes his **09-22** stream-VOD M+ read (same lens, different date); his 09-22 **raid** take stays live.
  - ⚠️ **No Holy Priest take was minted from this video, deliberately.** He makes real comparative Holy claims here (Serenity as a lay-on-hands, passive Renew/PoM/Echo trickle, 54k as Holy on Sept 9 against 53.2k as Disc on the same 20 Voidscar), but they are the *baseline* he measures Disc against, not a fresh Holy read — and writing them as a take would have **superseded his fuller 09-10 B-tier Holy placement** with a fragment. Flagging rather than distilling.
- **YoDaTV `tnwOizGhvU0` "Emergency Mythic+ Tierlist Update" → 1 take (Guardian Druid, M+, `mixed`) + 1 prediction panel.** He moves bear to one tier below Vengeance DH after viewer objections, explicitly on other players' key results, while saying he has not played much bear this season and still rates Vengeance better — `mixed`, not `buff`, because the upgrade and the caveats are the same sentence. Supersedes his 09-22 Guardian read.
  - **Out of scope and NOT written as takes:** his headline Unholy DK placement, Holy Priest → A+, Restoration Druid, Devourer DH. YoDaTV's declared scope is Blood DK / Vengeance / Guardian / Brewmaster / Paladin (all) / Prot+Arms Warrior. The Unholy DK read in particular is the loudest content in the video and the easiest scope violation to make.
  - **Prediction panel `yodatv-tnwOizGhvU0-2026-09-24`** (accounting-only ledger, never a rating input): Unholy DK **S** (he explicitly declines S+ — has not seen an Unholy take rank-one in any dungeon), Holy Priest **A+**, and three explicit `tier: null` rows with reasons — Guardian (relative placement only, no letter), Restoration Druid ("same with resto druid" is genuinely ambiguous between the tier and the decision to leave it), Devourer (bounded below S, no tier named). `nativeOrder` records only the tiers the audio evidences (S+/S/A+); the on-screen list is not readable from a transcript, so the rest of his roster is **absent rather than reconstructed**.
- **Obli `CtKL4uOPUIk` → `skipped[]`.** A Blightfall PLAY guide: one +17 walkthrough of hero-talent decision-making (when to cast Blightfall inside a burst window, Dark Transformation and Essence upkeep, Putrify charges after the dots are consumed), cut short when his recording died. Every comparison is Blightfall vs Rider/San'layn **within** Unholy. Same disposition as his and YoDaTV's hero-talent comparisons.
- **3 queued** (keyword-filtered, because the queue is drained by the metered API): izen **`peDmFfrUZeg`** "EMERGENCY BROADCAST: Unholy DK now S Tier M+ DPS" — description is an explicit chaptered meta read, the `metaNotes` lane; **`GWaPC3CyfwI`** Dalaran Gaming "WoW 12.1.5 PTR: Demon Hunter Rework, Rogue Buffs & More!"; **`QsYJEKOp-dA`** Tactyks "Kith'ix Raid Testing on the 12.1.5 PTR…" (raid scope only — he authors the Method M+ list).
- **Deliberately not queued:** Obli `-nCfBUSYIU8` and AutomaticJak `dNwsLGq631M` (both self-described guides/tips — "fetch broadly, queue narrowly"); Supatease `1UzY0mbiO-s` (`#classic`-tagged, and his lane is PvP); Whispyr `_RqREgnO62w` Kith'ix first look (his own description says "no one was online", so little to read); LBNinja7 `Ljq_r4zAa0g` (hashtag-only, no description — a probable Short, left **unseen** because the bot-wall means the duration could not be confirmed and a title is not a durable dismissal); the WoW: Forever beta uploads that dominate the window (Psybear's two Feral/bear-in-Forever videos among them) — left unseen rather than marked seen, since "different game version" is a content judgment made off a title.

## 2026-09-25 (nightly) — queue **4 → 3**: all four pre-fetched transcripts resolved (2 distilled, 2 verified-skipped), **2 takes + 22 metaNotes** added, 3 new videos queued; 79 feeds polled with 0 errors

- **Transcript step healthy again after the local run's 429.** `transcript-fetch/summary.json` verdict **`ok`**: 4 requested / 4 fetched / 0 cached, per-video `fetched:231/519/281/240` chunks, 23 counted requests in the 30-day window and no configured limit. No transcript was fetched by this agent. All four were read in full and **none was left waiting**.
- **Obli `kB0bop0aUpI` (2026-09-24) → two bracket-split Unholy DK takes.** Raid **`buff`**: the September 23 Blightfall bug fix makes Blightfall "the build everywhere" and puts the top Unholy single-target logs roughly 10% clear of the nearest Frost (he reads 242k against 227k on one boss), a spec he had called "dog water single target" now best in the bracket at it. Three bounds are written into the claim because he states all three himself — cleave and two-target fights still go to Frost, the pets build is close behind, and the sample is under 24 hours and skewed by Asian-server rank-chasing — plus his expectation that Blizzard over-nerfs it within days. M+ **`mixed`**: "kind of a bit neck and neck" with Frost, sample too small to call, "play what you want". Supersedes his 2026-09-23 raid read and his 2026-09-17 M+ read (same creator, same spec, same lens).
  - ⚠️ **No Frost DK take was minted from it**, even though he says "you're playing Frost for everything else" in raid. That line is the comparison baseline inside an Unholy update, and writing it would have retired his substantive 2026-09-19 Frost raid read for a sentence of framing. Flagged here rather than distilled.
  - Two ASR hazards handled: the boss names in this transcript are mangled ("Bashnik"/"Vashj'ir"/"Entomb Sentinel"), so the claim carries the numbers without asserting a boss name, and "Blightful" is written as Blightfall.
- **izen `mYt-nBOsKus` (2026-09-23) → 22 metaNotes across 17 specs**, his post-live walkthrough of the September 22 tuning with each buffed spec weighed against current raid and M+ results. Bracket-scoped with an explicit `bracket` field (`raid` / `mplus` / `both`) rather than left to the patchContext heuristic, because the video TITLE names both brackets and would have made every note read as both. Headlines: Discipline's atonement buff is "the biggest buff of the season" and compounds via the return to Voidweaver to ~20-25% M+ healing, with the other side argued at equal length ("a long climb", "still a very long shot"); Windwalker's single-target buff hits its real M+ gap rather than padding its strength; Shadow should improve in raid; Blightfall stays the big asterisk for Unholy (recorded **before** the 09-23 fix); the Havoc, Devourer, Retribution and Subtlety buffs mostly equalise hero talents rather than lift specs; both Mages and both DPS Evokers are too far back for AoE buffs to matter; Marksmanship splits raid-positive / M+-negative.
  - **Supersession:** the 11 same-spec notes from his 2026-09-19 pre-live read of this exact pass (`sFNCt1mNb7U`) were retired. The four `sFNCt1mNb7U` notes for specs this video does not revisit (Frost DK, Vengeance, Brewmaster, Protection Warrior) stay live, as do the weekly-recap notes from other videos — those are a different lens.
  - **Deliberately NOT distilled:** Retribution Paladin and Subtlety Rogue, whose content is hero-talent viability ("can you play Templar / Trickster now") rather than spec strength; Frost DK, where the only claim is "DPS DKs were having less of a good time" — the bare-group shape the list-mention rule refuses; Balance and Feral Druid, where he says the changes are simply not relevant and gives no standing read.
- **YoDaTV `dtQ0MnB9FxI` → `skipped[]`.** "Is Deathbringer BETTER Than San'layn Now?" is a hero-talent comparison entirely WITHIN Blood — rotation differences, a half-dungeon 262.6k/269k side-by-side he calls meaningless himself, a survivability comparison, and a note that swapping costs one ring and a flask. No claim about Blood against any other tank, no season call. Build-guide shaped.
- **Shadarek `UZrdIj5WLIw` → `skipped[]`.** A two-bug explainer for Aldrachi Reaver's Mark (the target-swap removal script stripping the re-applied mark 20 s later and daisy-chaining; the same-server-tick vanish) with a workaround. Mechanics PSA, not a strength read — his Aldrachi strength reads are the 2026-09-23 takes already on file.
- **Discovery: 79 transcribable feeds polled (every `classes[].creators` entry with a channelId plus all 3 `generalCreators`), 0 feed errors.** Seen-set **1,302** ids, built from the four structured lanes only. **366 unique unseen videos on or after the cycle's opening build 2026-06-18** (derived as `Math.min` over ptr-builds dates, never `builds[0]`), 244 of them keyword-matching.
- **3 queued, keyword-filtered as the nightly requires** (Supadata is metered): Obli `CtKL4uOPUIk` "Breaking down Blightfall in M+", AutomaticJak `WglElpwZpZ4` "Is Disc BACK in Mythic+?" — which is the direct test of izen's biggest call this week — and YoDaTV `tnwOizGhvU0` "Emergency Mythic+ Tierlist Update for 12.1!".
- **The other 363 stay UNSEEN, not `seen[]`** — a budget cut is not a durable dismissal. For the record of what the backlog actually is: Supatease, Psybear, NeekapHere, Kesslive, Jedith and Dalaran Gaming are publishing **WoW: Forever Classic-beta** content, Dalaran Gaming's WoW output is a PvP duel series, and the bulk of the rest is stream VODs and Mythic raid POVs (Tactyks, Tettles, Bansherz, Megasett, Clandon, Shindigg, Whispyr, Kalamazi, Preheat, Critcake, Maximum). Obli's `-nCfBUSYIU8` "Quick Unholy DK Blightfall Guide" was left unqueued as guide-shaped, its analysis sibling queued instead.
- **No tier moved.** `npm run audit:creators`: HIGH 0 / MED 0 / INFO 9 (8 zero-yield transcribable creators, plus the standing between-cycles coverage note).

## 2026-09-25 (local, scheduled) — queue **4 → 4** (0/4 captions: persistent 429); 0 takes, 0 metaNotes; run BEFORE today's nightly, which had not fired by 15:25Z

- **Captions: 0 of 4.** The first id, `kB0bop0aUpI` (Obli), drew HTTP 429 on the caption download while the webpage and player fetches succeeded. **Caption traffic stopped there**, as this skill requires (yesterday's run did not stop). One paced retry 20 s later, without `player_client=android` and at `--sleep-requests 3`, also returned 429. That is the persistent timedtext shape (2026-08-23/24), now on a second consecutive day. The other three (`mYt-nBOsKus` izen, `dtQ0MnB9FxI` YoDaTV, `UZrdIj5WLIw` Shadarek) were not attempted.
- All four **stay in `videos[]`** for the nightly's Supadata lane: a transport failure is not a durable judgment. `data/` untouched.
- No authenticated fallback: this was an unattended run, and that lane needs a cookies.txt from Riley.
- No breadth sweep. It needs the same caption endpoint.

- **Transcript step:** `transcript-fetch/summary.json` verdict **`ok`**, 3 of 3 requested fetched natively (`yDyEKvcZ3VM` 576 chunks, `Xs9g7fYCbCU` 91, `gUa2OZ2awWE` 410), 19 counted requests in the 30-day window, no limit configured. No YouTube or transcript-API request was made agent-side.
- **YoDaTV — “ANOTHER Blood DK Nerf? Is it Over?” (Xs9g7fYCbCU, 2026-09-22) → 3 M+ takes.** Blood DK `nerf`: the 09-21 revision (Death Strike +15% rather than the posted +25%) is a nerf against the first announcement, ST ~0.1%, priority flat, 5-/10-target AoE down 5–6%, but “the important damage is not really going down” and it will not change the meta. Vengeance `mixed`: the Aldrachi buff was trimmed too, and with ~6% off Blood the damage gap closes a lot (his scuffed Temple +20 at 217–218k, ~250k with Chaos Brand, against a rank-one 284k) — he still keeps Blood ahead and stays on Annihilator. Guardian `neutral`: “not a bear believer”, below both even after the nerfs. Superseded his three 2026-09-19 M+ takes on the same specs; his 09-19 tier-list **predictions ledger entry is untouched** (this video publishes no list).
- **Shadarek — Aldrachi Reaver Havoc guide (gUa2OZ2awWE, 2026-09-23) → 2 bracket-split Havoc takes.** ⚠️ Guide-shaped, and normally that means `skipped[]` — but this one carries an explicit post-buff strength read, so it yields. Raid `buff`: after the ~9% buff his sims put Aldrachi **~17% ahead** in pure single target and **13% ahead** at two targets (previously within a couple of percent), boss damage “drastically ahead” of the other melee, soul generation making it far more consistent; he recommends it on essentially everything, Fel-Scarred possibly kept for Ula’tek add-pad phases. M+ `mixed`: “not a good AoE spec — you will lose to basically everything in Mythic Plus”, but funnel and priority damage insane; no AoE talents; he has **not yet run real keys**, which the claim says. Superseded his two 2026-09-19 Havoc takes (same lenses); his Devourer take is untouched, that spec is not discussed.
- **izen — Mythic+ Week 5 recap (yDyEKvcZ3VM, 2026-09-22) → 12 M+ metaNotes** (general-creator lane, never `takes[]`). Elemental the standout riser and the only DPS spec in all three top comps; Holy Paladin ~75% of 20+ keys and still climbing against Resto Shaman’s ~20% at ~100 score behind; Blood DK flat at ~79% and still the top tank damage after the ~5–6% cut; Guardian 11% → 25% play rate, tankier than Blood but ~50k DPS behind (~30k recovered via Mark of the Wild); Brewmaster a 20+ melee-comp hipster pick only; Demonology’s early growth has not stuck at 20+; Arcane, Arms and Assassination hold; Retribution and BM broadly popular but fall off at the top. Superseded his same-lens Week 4 / Week 3 / 09-01 M+ notes for those specs; his 09-19 **tuning-walkthrough** notes are a different lens and were left live.
  - **Deliberately NOT distilled:** Windwalker, whose only appearance is as an example in a “generic constant AoE specs” grouping — a damage-profile remark reached by list membership, which is the 2026-08-07 rule. Same for the bare enumeration of who got buffed in the 09-22 round.
- **Discovery:** all **44** transcribable channels polled, 44/44 HTTP 200, against a **1,298-id** seen-set union (`seen[]` 550 + `skipped[]` 441 + `videos[]` + every `youtu.be/<id>` in a take or metaNote). **361 unseen**, 66 keyword-matching.
- **Queued 4** (nightly keeps the keyword filter; PER_RUN_CAP 25): `kB0bop0aUpI` Obli “Single target damage is INSANE / Unholy DK Midnight Season 2 update”, `mYt-nBOsKus` izen “How Did The Buffs Affect Specs?”, `dtQ0MnB9FxI` YoDaTV “Is Deathbringer BETTER Than San’layn Now?”, `UZrdIj5WLIw` Shadarek “Return of Aldrachi Reaver’s Mark Bug”.
- **Left UNSEEN, not `seen[]`:** the remaining 357 — PoV key/raid VODs, Dratnos/Tactyks boss guides, Dalaran Gaming’s PvP duel series, and the large WoW: Forever wave. A keyword/budget cut is not a durable dismissal, so they stay reconsiderable; `seen[]` took nothing this run.
- `npm run audit:creators`: **HIGH 0 / MED 0**, INFO 9 (8 transcribable-zero-yield creators, plus the expected “expert lane dormant between cycles”). No creator opinion touched a tier. No transcript published a tier list or rank order, so `creator-predictions.json` was not written.
## 2026-09-24 (local, scheduled) — queue **5 → 3** (2/5 captions, then 429); **3 takes, 0 metaNotes**; run BEFORE today's nightly, which had not fired by 15:06Z

- **Captions: 2 of 5.** `9pmu8UGX7TM` (Obli) and `UW8ADRksKps` (AutomaticJak) landed; `yDyEKvcZ3VM` (izen), `Xs9g7fYCbCU` (YoDaTV) and `gUa2OZ2awWE` (Shadarek) drew HTTP 429 on the caption download. **Self-correction:** the loop did not stop on the first 429 as this skill requires — it carried on through the remaining ids (the last one then succeeded). One paced retry of izen without `player_client=android` also 429'd, and caption traffic stopped there. All three **stay in `videos[]`** for the nightly's Supadata lane: a transport failure is not a durable judgment.
- **Obli — `9pmu8UGX7TM` (2026-09-23), 1 take:** Unholy **raid**, `mixed` — with the Sept 22 changes live, realistic +3-4% ST / +1% AoE; Blightfall bugged so badly it can do zero damage (fixed, he says ~15% ST / 7% AoE); the core problem is low/spread-target AoE anyway; Frost for bosses. Supersedes his 09-19 pre-live Unholy raid take (same lens). **Deliberately NOT distilled:** his Frost line ("a season of Frost… wins all around") restates his 09-19 Frost raid/M+ buff takes and adds nothing, and superseding those richer reads with a one-sentence reprise would lose information; his "on keys it doesn't matter which DK" is consistent with his live 09-17 Unholy M+ take. The caption track reads like an auto-translation ("Hello, spooky people. It's me, Ugly") — paraphrased only, and every number checked against its own timestamp.
  ⚠ **Freshness caveat for the next reader:** Wowhead's "Massive Buff to Unholy DKs Due to Bug Fix — Patch 12.1 Hotfixes for September 23rd" (pubDate 2026-09-24 00:24Z) may be exactly the Blightfall fix Obli is asking for. The take is correct as of its date; if the hotfix is that fix, expect Obli's next video to supersede it.
- **AutomaticJak — `UW8ADRksKps` (2026-09-22 stream VOD, ~5.7 h), 2 takes, both Priest/Discipline:** M+ `buff` from his own end-of-stream verdict (t=19564: Voidweaver > Oracle, both massively better after the dungeon-only Atonement buff, four 20s timed, 1% reachable, but Holy Priest still better and Disc not meta at the very top) — supersedes his 09-10 C-tier M+ read; raid `buff` from his answer to a chat question at t=6141 (buffs were M+ only, but Disc is good in raid — anchored to him by "I got a video already on raid healing as disc", seven of eight Mythic bosses as Disc) — supersedes his 08-26 raid read. Speaker discipline: only self-anchored passages used; the relayed "Voidweaver has no layers" point is attributed in the claim as a fellow player's that he endorses; "it's an H pal season" (t≈20161) is unanchored banter and was NOT used. Holy Priest: he says Holy is still better than both Disc builds, but that is a within-Priest comparison, not a read against the healer field, so his 09-10 B-tier Holy Priest take stays the live one.
- `latest` advanced on Obli (Death Knight entry) and AutomaticJak (Priest entry) to the distilled videos. No tier list was published in either video, so no `creator-predictions.json` panel.
- `npm run audit:creators`: HIGH 0 · MED 0 · INFO 9.

## 2026-09-23 (nightly) — 44 feeds, **0 failures**, 357 unseen; **5 queued**, 0 takes, 0 metaNotes (the queue was empty when the transcript step ran)

- **Seen-set from structured data only: 1,293 ids** = `seen[]` 550 + `skipped[]` 441 + `videos[]` 0 + **302 distinct `youtu.be/<id>`** cited by takes and metaNotes. No prose was regexed.
- **44 distinct channel feeds polled** (79 registry entries collapse to 44 channelIds — creators registered under several classes share one channel), up to 3 attempts with backoff each, **0 feed failures**. 357 unseen videos, **0 pre-cycle**.
- **Nightly lane ⇒ keyword filter KEPT and the queue stays narrow** (Supadata drains it at `PER_RUN_CAP` 25). Of the 357: **61 are WoW: Forever / Classic** content outside this tracker’s scope (the beta launched this week and it dominates the feeds), 10 PvP-framed, 40 stream/reset-day VOD titles, **152 pass the keyword cut**.
- **5 queued**, each chosen for a plausible spec-strength or meta read INSIDE the creator’s registered scope, and each cross-checked against its `media:description` before queueing:
  · `9pmu8UGX7TM` **Obli** — “Unholy DK COULD be 15% stronger… if Blightfall wasn’t broken.” Description confirms a changes breakdown plus an explicit Frost-vs-Unholy raid comparison; Obli’s scope is Frost/Unholy DK. Highest-value item tonight.
  · `yDyEKvcZ3VM` **izen** — “Elemental Even Higher | Mythic+ Meta & Specs Performance Recap - Week 5”. Chapter list (M+ Healers / M+ Tanks / Guardian Growth / Popular DPS & Ret / Fall of Demo / Biggest Grower / Best Picks / Incoming Tuning) confirms per-spec reads. **generalCreator ⇒ metaNotes lane only, never `takes[]`.**
  · `Xs9g7fYCbCU` **YoDaTV** — “ANOTHER Blood DK Nerf? Is it Over?”, in scope (Blood). Description is a bare Twitch link, which is the restream shape, so it may well end up a verified skip — that answer is durable and costs one request once.
  · `gUa2OZ2awWE` **Shadarek** — “Quick Guide to Aldrachi Reaver for Havoc Demon Hunter”. Guide-shaped, so the prior is `skipped[]`, but the AR buffs landed the day before and his previous video asked “Is Havoc entering an Aldrachi Reaver Season?”, so it is worth settling BY TRANSCRIPT rather than by title.
  · `UW8ADRksKps` **AutomaticJak** — “DISC BUFFS ARE IN - 19+ Disc Keys”, in scope (Discipline/Holy Priest).
- **The other 147 keyword-passing videos were deliberately left UNSEEN, not marked `seen[]`.** They are a budget cut, not a durable judgment, so the next run reconsiders them. Same reasoning for the shorts-shaped `Ljq_r4zAa0g` (LBNinja7, “They did it… Mistweaver BUFFED!!”, empty description): a sub-minute duration would be a durable `seen[]` fact, but **duration could not be measured tonight**, so it stays unexamined.
- **No take or metaNote added, and that is not a miss.** `transcript-fetch/summary.json` reads verdict `ok`, requested 0 / fetched 0 / cached 0 — the queue was **empty** when the deterministic step ran (the 09-22 local run drained it), so there was no transcript to distil. Nothing was removed from any lane.
- **yt-dlp: one metadata probe, then stop.** `--print` on `9pmu8UGX7TM` returned the settled datacenter bot wall (“Sign in to confirm you’re not a bot”). Backed off immediately; the pinned version was not touched and no caption request was made. Consequence worth knowing: on the runner there is **no duration/live_status signal at all**, so the live/short triage has to run on title + `media:description` alone.

## 2026-09-22 (local, scheduled) — queue **3 → 0** drained at home (3/3 captions, no 429); **1 take, 0 metaNotes**; two videos verified-skipped — run AFTER the nightly, which today started 4.5 h late at 15:08Z

- **Ordering: the nightly had NOT pushed when this run started.** Its schedule event fired at
  **15:08:44Z instead of the 10:37 cron** (the known degraded-cron drift), so at bootstrap the tip was
  `4a1d2d1` (the weekly gearing refresh) and `df8d35c` was still the newest nightly. The run therefore
  **waited for the nightly to reach a terminal state** rather than racing it — collect/refresh/publish all
  green, `0b660ed` pushed — then reset to it and worked on its output. Two rules made that the only
  correct move: a local run must not independently regenerate what CI is producing (unmergeable, proven
  2026-07-31), and a push into the publish window can red Gate 0 on a file the agent never touched.
- **Captions: 3/3 on the anonymous yt-dlp lane, no 429 at all** (`player_client=android`, json3,
  `--sleep-requests 1.5`). The only stderr was the standard SABR-formats and impersonation warnings,
  which do not affect subtitle retrieval. No authenticated fallback needed, no cookies used.
- **Jedith `sYjd851J9Ow` → 1 TAKE** (Demon Hunter Devourer, `both`, **buff**, dated 2026-09-21). His read of
  the **September 22 weekly-reset tuning** — Collapsing Star primary-target +25%, Consume/Devour +8%, both
  PvE only — which is the pass already logged in this tracker's **2026-09-18** build entry; the stored line
  was checked against his account before distilling and matches, including the PvE-only qualifier he states
  as "does not affect PvP combat". He reads it as a real buff landing almost entirely on **Annihilator**:
  raid now "fully viable" and much closer, but still Void-Scarred on the earlier fights with Annihilator
  easier on roughly the last three bosses; in **M+** he goes further and says everyone will simply play
  Annihilator from now on, because the buff closes what had been Void-Scarred's priority-damage edge through
  Devour's Bite against Annihilator's stronger mass AoE. Logged `bracket: "both"` rather than split raid/M+
  rows because the SENTIMENT is positive in both brackets and his previous six takes all use `both`; the
  per-bracket nuance lives in the claim text.
  **Superseded his 2026-08-17** post-sim Season 2 read (same creator/spec/lens, different date — the
  dilution case the supersede rule exists for). **His 2026-09-03 take was deliberately LEFT LIVE**: its lens
  is the *12.1.5 PTR preview, NOT LIVE*, a different subject from a live tuning read, so superseding it
  would have destroyed his only 12.1.5 record. For the same reason his closing 12.1.5 aside (that Annihilator
  and Void-Scarred are "pretty much equal" there) was **not** folded into this live take — a live take must
  not carry a PTR claim.
- **Preheat `4NEaLcoFYSw` → verified skip.** Transcript read in full: an alternative "scripted" Arcane
  cast-sequence method for coaching (open on Missiles, close on Barrage, three Barrage rules, the 4+-target
  AoE variant). He says outright it is about teachability and mental bandwidth rather than damage, and offers
  it beside Por's guides rather than against them. Rotation-guide shaped, no spec-strength or tuning read —
  the same disposition as AutomaticJak's Disc guide on 09-21. The nightly's own entry predicted this.
- **izen `nN28Rxe40_Y` → verified skip.** Despite a description framing it as a "Mythic+ DPS Survivability
  Census", the transcript is **pure player-skill coaching** on defensive and health-potion timing from a
  healer's seat — the thesis being that deaths come from overlapping mechanics, worked through pulls in
  Blinding Veil, Murder Row and Voidscar Arena. The spec mentions are the example players in his group, not
  reads on those specs, so there is **nothing for the `metaNotes[]` lane** and nothing that could be. A
  census would have been metaNote material; this is not one.
- **Lane hygiene:** all three ids left `videos[]`; two entered `skipped[]`; `sYjd851J9Ow` is now cited by its
  take url, i.e. the distilled lane. Each id sits in exactly one lane, so the one-record precedence ladder
  holds. Nothing was added to `seen[]` — a transcript was read in every case, which is never a `seen[]`
  judgment. The 354-entry local backlog the nightly recorded stays **UNSEEN** and untouched.
- **Verification.** `npm run validate` clean (40 specs). `freeze-season` — "8 source/bracket pairs still
  describe the live season, nothing to freeze", archive not rewritten. `npm run test:quiet`
  **636 pass / 2 fail / 1 skip**; the 2 fails are the PRE-EXISTING WCL ui-invariants fixture tests, and they
  were **re-confirmed red on clean `0b660ed` via `git stash` before any edit of mine was in the tree** —
  owner fix still pending (Kith'ix encounter 3513 in zone 53). `npm run build` OK.
  `node src/snapshot.mjs` wrote `2026-09-22.json` **byte-identical to the nightly's committed one** (takes
  are not snapshot state — same result as 09-20), then rebuilt per the snapshot-before-rebuild ordering.
  New take present once in `dist/index.html` and absent from `HEAD:dist/index.html`.
- **Manifest deliberately NOT touched** — partial run, and the nightly rewrote it hours earlier with a fresh
  `startedAt`. `check-refresh --manifest` therefore does **not** raise the usual local `startedAt` line; its
  single failure is the gitignored local `wcl-fetch/evidence.json` still being the **09-08** leftover, which
  cannot vouch for this run — a local artifact the nightly regenerates, not a data finding (identical to
  09-21). Every "degraded" row below it is the nightly's own honest record.
- **Gearing harvest skipped, correctly:** the weekly workflow succeeded today at 13:37Z and all three guide
  files read `harvestedAt` **2026-09-22** with 40 specs each. Nothing to catch up.
- **Standing owner items, unchanged and worth repeating:** `wcl-leaderboard-raid` is now on its **seventh
  consecutive night** of `parse_error`/`invalid` for the one-line `excludedEncounters` recipe edit (add
  `{ id: 3513, name: "Kith'ix" }`, the Nymrissa precedent) — coverage frozen at 09-16 against a 2-day
  threshold, and the two red UI invariants are downstream of exactly this. The **Archon wall** held again
  (day 28; both a 403 and a 200 human-verification shape measured, which is why the `__NEXT_DATA__`
  assertion is load-bearing). `gearing-verify-tierBonuses` reads **review-required** with the SOURCE digest
  unchanged since the 09-06 review but the CURATED digest moved, so only a human can re-bless it.
- **Housekeeping flag, not done here:** this log is **47 entries / 200,249 bytes** against the header's
  "newest ~20" and the 262,144-byte Read gate that broke it once at 270KB — roughly 15 entries of headroom.
  A correct prune must first audit the out-of-range entries for durable traps that exist nowhere else (the
  2026-08-15 prune had to promote ~31KB of them into SKILL.md first), which is a reviewable change rather
  than data-run work, so it is flagged here with numbers instead of done silently.

## 2026-09-22 (nightly) — 44/44 feeds polled, **3 videos queued**, 0 takes / 0 metaNotes (the transcript step ran on an EMPTY queue)

- **Discovery: 44 of 44 channels returned 200 on the first attempt**, retry/backoff available and unused; 660 feed entries, `media:description` parsed alongside the title on every one. Seen-set rebuilt from STRUCTURED DATA only — `seen[]` 550 + `skipped[]` 439 + `videos[]` 0 + **301** distinct `youtu.be` ids cited in `creator-takes.json` = **1,290**. No regex over this log.
- **354 unseen entries on or after the cycle's opening build date 2026-06-18** (derived as the MINIMUM date in `ptr-builds.json`, never `builds[0]`). That is the standing local-run backlog and it stays **UNSEEN** — a nightly keyword cut is a budget dismissal, not a durable judgment. **53** of them landed since the previous nightly started.
- **Queued 3** for the metered step to drain: Jedith `sYjd851J9Ow` *Devourer DH is BACK TO BASICS!* (Devourer is in his registered scope; lands the day after the Devourer buffs were announced — though its description is chaptered What Build To Play / Import Codes / How To Play It, so a verified skip is a real possibility and that is fine); Preheat `4NEaLcoFYSw` *12.1 Arcane Mage Rotation Guide* (guide-shaped by its own description — "a new version of playing Arcane Mage that is completely scripted" — which is exactly the case the rules say to verify by transcript and then file in `skipped[]` rather than dismiss on the title); izen `nN28Rxe40_Y` *SURVIVE! | Your Mythic+ Deaths* (registered `generalCreators` entry, description frames it "Midnight Season 2, Patch 12.1, Week 5 — Mythic+ DPS Survivability Census", so it may carry per-spec metaNote material or may be pure mechanics). All three verified against the live RSS with an author match; none sits in any existing lane; all three >24 h old so captions should exist.
- **Triaged out of the 53 (left UNSEEN, not `seen[]`):** WoW: Forever beta content is a different product (Supatease ×5, Psybear ×3, Bansherz ×3, Dalaran Gaming ×2, Kalamazi, Whispyr, Kesslive, NeekapHere) — note NeekapHere's *This Week In WoW September 22nd* is settled by its description alone ("Brewfest Harvest Festival Forever Beta"), no class content; PvP duels out of scope (Dalaran Gaming); raid/key PoVs, prog streams and boss/dungeon guides carry no spec-strength read (Tactyks' Mythic Coiled Altar guide, Dratnos' Mythic Coiled Altar guide, Sha's Temple of Sethraliss first-pull breakdown, Shadarek ×4, Whispyr ×2, Bansherz ×2, Clandon ×2, Shindigg ×2, YoDaTV ×2, Maximum ×2, Megasett, Critcake, Hopeful, Tettles, AutomaticJak's R1 HPriest key push).
- **leak `5LF-JYAo8j0`** (*Mythic Twin Fangs | Rank 1 Survival Hunter PoV*) — its description literally opens "Survival is not very good at this boss", which is a **boss-scoped** read and therefore a fight artifact, not a spec-strength call. Same disposition the 09-21 nightly reached on his previous Twin Fangs upload. Left unseen.
- **Transcript step: `verdict: "ok"`, requested 0 / fetched 0 — the queue was EMPTY when it ran** (15:10:19Z), because the 09-21 local run drained the two videos the previous nightly queued (`kEorL6oVefU`, `2FgeUweFdXQ`, both transcript-verified into `skipped[]`). So there was nothing to distil this run: **0 takes, 0 metaNotes**, and no `latest` field advanced. Usage tracking reads 16 counted requests in the 30-day window. The agent fetched no transcript from YouTube or any API.
- With `PHASES.ptr` null the whole `expertRead` lane is **dormant by design**, not under-covered — the takes stay intact in `creator-takes.json` and the coverage claims re-arm when the next cycle opens.

## 2026-09-21 (local, scheduled) — queue **2 → 0** drained at home (2/2 captions, one isolated 429 cleared on a single retry); **0 takes, 0 metaNotes**, both videos verified-skipped — run ~2.5 h AFTER today's nightly

- **Scope: residential-only catch-up, started ~02:05Z Sept 22 UTC on `df8d35c`** (the 09-21 nightly published 16:54Z and queued two videos). Both fetched with yt-dlp (pin still 2026.07.04, nothing installed; `--extractor-args youtube:player_client=android`, `--sleep-requests 3`, one video per invocation). Metadata printed in a SEPARATE invocation first: both `not_live`, `was_live=False`, 27 and 11 min. **One caption probe first** (LBNinja7 `kEorL6oVefU`) → 549 KB json3 clean, so the IP-scoped `timedtext` flag is still clear. The SECOND download (`2FgeUweFdXQ`) drew **HTTP 429 on the caption fetch while the info fetch succeeded** — the ISOLATED shape the skill says to retry once — and the retry landed 246 KB moments later. Stopped there (nothing else to fetch). Authenticated cookies lane NOT needed, NOT touched. Nothing queued for the metered lane.
- **LBNinja7 `kEorL6oVefU`** (*Healer Hero Tree Data You WON'T Like*, 27 min, 5,249 words) → **verified-skipped.** It is a WITHIN-spec hero-talent-tree share comparison from top logs (M+ then raid) for all seven healers: Lightsmith ~93/7 over Herald in M+ and Herald 100% in raid, Oracle 90/9 over Voidweaver in M+ and Voidweaver 99/<1 in raid, Wildstalker ~94/6 both brackets, Oracle 100% for Holy Priest in both, Conduit 98/2 over Master of Harmony, Flameshaper over Chronowarden, Totemic ~100% over Farseer. That is build data, not spec strength. The only cross-spec remarks restate his 2026-09-18 data read (Holy Priest strong in both brackets; Mistweaver "needs" the coming buffs), and the Disc / Resto Druid / Mistweaver tuning mentions are anticipation of the Sept-22 pass ("I do expect this number to change"), which the skill says is not a read. Distilling a Disc M+ "buff" from it would have superseded his stronger same-lens 09-18 leaderboard-count read with a passing forecast — declined. `skipped[]` reason records all of this.
- **AutomaticJak `2FgeUweFdXQ`** (*Secrets of Disc Raid Healing Midnight Season 2*, 11 min, 2,346 words) → **verified-skipped.** A Discipline raid rotation guide (Penance clipping for Greater Smite uptime, 5–12 atonement float, ~4 Flash Heals/min for self-atonement, Mind Blast before Penance, haste vs GCD cap with PI/Bloodlust/pot, Evangelism and Ultimate Penitence sequencing). His one spec-choice remark — he moved from Holy to Disc for the damage checks on Twin Fangs and Coiled Altar — is a fight-driven pick, not a comparative read. Guide-shaped, no take.
- `pending-transcripts.json`: `videos[]` 2 → 0, `skipped[]` 437 → 439, `seen[]` untouched. No creator `latest` advanced (nothing distilled). No new RSS sweep this run — the nightly's 44/44 poll is ~2.5 h old and its 345-video local backlog stays UNSEEN and is not re-litigated here.
- **Also this run (ptr-watch, same commit):** the Sept 21 hotfix batch logged (Evoker Unravel fixes, Ula'tek nerf) and the Sept 22 tuning post's v3 edit folded into the 09-18 entry (Blood DK Death Strike +15% not +25%, Vengeance Reaver's Glaive +25% not +30%, Warrior Mountain Thane lines PvE-only). Details in ptr-watch's log.
- **Manifest deliberately NOT touched** (partial run — the 16:37Z nightly manifest is the record). Gearing guide harvest SKIPPED: all three guide files are 6 days old (09-15), the weekly workflow is green and runs again tomorrow (Tue 08:37 UTC), no provider failed.
- Verification: `freeze-season` nothing to freeze. `npm run test:quiet` **636 pass / 2 fail / 1 skip** — the two fails are the PRE-EXISTING ui-invariants WCL fixture tests, re-confirmed red on clean `df8d35c` via `git stash` before any edit (owner fix pending: Kith'ix encounter 3513 in zone 53; CI's Tests run on the nightly commit was already red for the same reason). `npm run build` OK. `check-refresh --manifest`: the only failure line is the gitignored local `wcl-fetch/evidence.json` being stale (09-08, not from this run) — a local leftover the nightly regenerates, not a data finding; every degraded row is the nightly's own honest record. `check-official-notes --base=HEAD` passes.

## 2026-09-21 (nightly) — 44/44 channels polled, 2 queued, 0 takes (queue was empty when the transcript step ran)

- **44 of 44 configured channels polled inline**, all 200 on the first attempt; **660** feed entries read, `media:description` parsed alongside every title.
- **Seen-set rebuilt from STRUCTURED DATA** (pending-transcripts `seen[]`/`skipped[]`/`videos[]` + every `youtu.be` id cited in `creator-takes.json`): **1,288**. log.md prose was not regexed.
- **345 unseen entries** fall on or after the cycle's OPENING build date **2026-06-18** — derived as the MINIMUM date in `ptr-builds.json`, never `builds[0]` (which is the newest hotfix round-up). That is the standing local-run backlog and it is deliberately left **UNSEEN**: a nightly keyword cut is a budget dismissal, not a durable judgment, and marking it seen would silently abandon the hand-forward.
- **37 of those were published since the previous nightly started.** Triage of that window: **WoW: Forever beta content is a different product** and carries no Midnight 12.1 S2 spec read (Supatease ×6, Bansherz ×5, Whispyr ×3, NeekapHere ×2, Psybear, Kalamazi, MadSkillzzTV, Dalaran Gaming) — note Psybear's *"Feral Druid Is BROKEN in WoW Forever!"* names a roster spec in its title and is still out of scope, which is why the description is read and not just the title; PvP duel content out of scope (Dalaran Gaming); raw key/prog PoVs and boss guides carry no spec-strength read (YoDaTV ×6, Shadarek, Shindigg, Tactyks, Clandon, Critcake, Maximum, Sha, Dratnos ×2, Bansherz).
- **`leak`'s Twin Fangs commentary (`5LF-JYAo8j0`) declined on the fight-artifact rule**, and it is the interesting case of the night: its description says outright *"Survival is not very good at this boss"*, which reads like a spec-strength call but is BOSS-scoped — the same shape the skill records as a fight artifact rather than a meta read. Left unseen, not skipped.
- **2 videos QUEUED** to `pending-transcripts.json` for the deterministic step to drain: **`kEorL6oVefU`** (LBNinja7, *"Healer Hero Tree Data You WON'T Like"*, 2026-09-21 — a cross-healer hero-tree comparison; he is scoped to seven healer specs) and **`2FgeUweFdXQ`** (AutomaticJak, *"Secrets of Disc Raid Healing Midnight Season 2"*, 2026-09-21 — Discipline is in his registered scope and the lens is raid). Both ids came off the live RSS with an author match; neither sits in any existing lane. Both are hours old, so captions may still be lagging.
- **0 takes, 0 metaNotes.** `transcript-fetch/summary.json` (attemptedAt 16:35:45Z) reports verdict `ok` with **requested 0 / fetched 0** — the queue was EMPTY when the deterministic step ran, because the 2026-09-20 local run had drained it. So there was nothing to distil this run; tonight's two entries are for the next drain. The agent fetched no transcript from YouTube or any transcript API.
- No creator `latest` field advanced — none names a video distilled this run, and advancing one to a merely-newer title trades information for recency.


## 2026-09-20 (local, scheduled) — queue **5 → 0** drained at home (5/5 captions, no 429); **18 takes** + **15 metaNotes**, 1 verified skip, **2 tier-list panels** captured — run 1.5 h AFTER today's nightly

- **Scope: residential-only catch-up, started 16:02Z on `bc95c6b`** (the 09-20 nightly published 14:37Z and had queued five Sept-22-tuning reaction videos for Supadata). All five were fetched here with yt-dlp instead (pin still 2026.07.04, nothing installed; `--extractor-args youtube:player_client=android`, `--sleep-requests 3`, one video per invocation, 4 s pause). Metadata printed in a SEPARATE invocation first: all five `not_live`, `was_live=False`, 5–27 min. **One caption probe first** (Dorki `HuVu1eVqq98`) → 530 KB json3, so the IP-scoped `timedtext` flag is still clear; then **4/4 more landed** (84–508 KB). The batch loop matched `^ERROR` / `HTTP Error 4` only (the 09-19 false-stop lesson). Authenticated cookies lane NOT needed, NOT touched. Nothing queued for the metered lane.
- **Dorki `HuVu1eVqq98`** (*FINAL SEASON 2 M+ TIER LIST*, 24 min, 5,102 words, published 09-20) → **6 M+ takes, tank scope only** (his registered specs). Built on Tiercraft with five tiers — S raid buffs / S "natty strong" / A raid buffs / A natty strong / F "why even play" — and his shorthand matters for reading placements: "natty strong" unqualified is the S half, "**a** natty strong" is the A half (he says so for Arms and Unholy). Blood DK **buff** (natty strong; the tuning is "kind of fake" as a nerf — ~+2% ST vs ~−1% overall off his own logs; cracks at 21–22s but still best or close), Guardian **buff** (slammed to his top tier, underrated: Blood's tankiness plus the only Mark of the Wild), Vengeance **mixed** (no longer sold on S until it does 22s comfortably; "when you're not tanky, you're kind of dead"), Brewmaster **neutral** (A raid-buffs placement, no commentary), Protection Paladin **mixed** ("A natty strong", worse than Blood at everything), Protection Warrior **nerf** (F, realistically B). All six 09-05 M+ takes superseded. **Panel captured** in `creator-predictions.json` (`dorki-HuVu1eVqq98-2026-09-20`, `scope.keys` = the six tanks): Blood S, Guardian S, Brewmaster A, Prot Paladin A, Prot Warrior F, **Vengeance `tier: null`** — demoted from S on screen with no spoken destination. His DPS/healer placements (Ret "best DPS in the game", Frost DK a dark horse, Shadow F, Disc "has to be OP", …) are out of his registered scope and were NOT distilled or captured; the transcript is on record here if the owner wants them.
- **YoDaTV `tNPYXq3elsI`** (*ZERO NERFS? Tierlist Update*, 10 min) → **9 M+ takes** inside his scope (six tanks + Arms + Holy/Ret Paladin): Blood DK **buff** (S+, tuning a damage shuffle — <5% AoE loss, +5–7% ST, "basically unchanged"), Holy Paladin **buff** (the other S+), Vengeance **buff** (S on its own, "probably the second best tank", survivability now above Guardian's), Guardian **nerf** (split below VDH, "basically no damage"), Arms **buff** (S, still really good), Retribution **buff** (A+, deserved), Protection Paladin **nerf** (A; 6% damage, survivability at an all-time low), Brewmaster **nerf** (A; physical comps only, worse than last season), Protection Warrior **nerf** (A; "don't play it this season"). 7 of his 08-29 M+ takes and the 08-22 Holy/Ret M+ pair superseded. **Panel captured** (`yodatv-tNPYXq3elsI-2026-09-19`, native order S+/S/A+/A): 8 explicit letters, **Guardian `tier: null`** (only "separate from Vengeance", no letter spoken). Out-of-scope reads (Unholy "might take over", Devourer S, Feral maybe A+, Havoc a funnel pick, Resto Druid A+, Preservation A+, Holy Priest A+) not distilled.
- **Obli `q4sDG0siKnU`** (5 min) → **3 takes**: Frost raid **buff** (Obliterate up + Frostreaper doubled → "king of all damage profiles", a hard shift to Frost for the raid; Unholy keeps one cooldown-timing Mythic boss and maybe Coiled Altar's execute cleave), Frost M+ **buff** ("already one of the best melee specs … now insane"), Unholy raid **mixed** (Blightfall 200% still bugged, the San'layn lines "tiny onto tiny", single target "really hasn't" gone up, Unholy needs a lot of help). Superseded his 09-17 Frost raid, 09-14 Frost M+ and 09-17 Unholy raid takes; his 09-17 Unholy M+ neutral is a different lens and stays. The ASR boss name at 1:11 ("Vashj'ir") was NOT written as a name — the claim says "the Mythic boss where cooldowns must be sent on cooldown".
- **izen `sFNCt1mNb7U`** (general creator → `metaNotes[]` only; 27 min, 4,809 words) → **15 notes** in the tuning-walkthrough lens, each with an explicit `bracket` (13 `both`, Resto Druid `raid`, Discipline `mplus`): Blood neutral, Frost DK / Unholy / Devourer / Havoc / Vengeance mixed, Resto Druid positive (net buff that should carry it past Preservation in raid HPS — ~1.1% apart last week), Devastation mixed (Azure Strike worth pressing again; Flameshaper may pass Scalecommander; Mass Disintegrate is an anti-funnel), Fire / Frost Mage mixed (Frost's numbers mislead — Comet Storm +50% is 0%), Brewmaster negative (got nothing while struggling), Mistweaver mixed (under halfway to viable), Prot Paladin / Prot Warrior mixed, Discipline positive (the round's biggest buff, warranted for M+). **Deliberately NOT noted:** Shadow, Marksmanship, Augmentation, Windwalker — each already carries his same-day (09-19) raid-lens note from `iXjoMyr1LAs`, same-date supersession is forbidden, and the tuning read adds nothing the raid note lacks; Ret/Sub/Fury (hero-talent build reads, not spec reads); Survival/Feral/Arms (no read). Superseded: his five 08-22 `both`-lens notes on the specs re-read here, Resto Druid's 08-29 + 09-08 raid-lens notes, Discipline's 08-29 + 09-07 M+-lens notes — and, found in passing, his **08-29 Frost Mage raid note**, a stale same-lens duplicate of the live 09-08 raid read that an earlier run should have retired (both were live at once).
- **Supatease `lvXugC_JcAY` → `skipped[]`** (14 min read in full). The title says 12.1.5 but it is the Sept 22 LIVE post read aloud with PvP asides; every in-scope spec (Shaman, Affliction, Arms, Prot Warrior) is discussed only inside the PLAYER VERSUS PLAYER section from ~8:33. Same shape as his verified-skipped `hvxrLgUQk1w`. 0 takes, 0 metaNotes.
- **Lane hygiene**: 5 distilled/skipped ids removed from `videos[]`; queue **5 → 0**, skipped 436 → 437. One-record gate: `npm run validate` clean, `audit:creators` **HIGH 0 / MED 0 / INFO 9** (unchanged set). Registry `latest` advanced on 14 entries (Dorki ×6, YoDaTV ×6, Obli, izen), each to what was actually distilled. No RSS re-poll this run — the nightly polled all 44 feeds 1.5 h earlier and its 172 un-queued keyword hits stay UNSEEN as designed.
- **Every claim re-read against its own transcript at the deep-linked offset before the merge**; two placements written as `tier: null` rather than inferred (above). Takes are display-only while `expertRead` is dormant (`PHASES.ptr` null) → 0 projection movement.
- Verification: `npm run test:quiet` **636 pass / 2 fail / 1 skip** — the two fails are the PRE-EXISTING ui-invariants WCL fixture tests, re-confirmed red on clean `bc95c6b` via `git stash` before any edit (owner fix pending: Kith'ix encounter 3513 in zone 53). `freeze-season` nothing to freeze. Snapshot `2026-09-20.json` byte-identical to the nightly's (takes are not snapshot state), rebuilt; all 33 new entries present in dist, 0 in `HEAD:dist`.

## 2026-09-20 (nightly) — all 44 feeds polled (660 entries, 0 errors); **5 queued**, 0 distilled because the queue was empty when the transcript step ran

- **Discovery**: every transcribable creator with a `channelId` — 41 specialists + izen/Maximum/Zorthas — polled inline, no retries needed. Seen-set rebuilt from structured data only (queue `videos[]`/`skipped[]`/`seen[]` + every `youtu.be` id in a take or metaNote url): **1,283 ids**, 297 of them distilled. **346** unseen entries fall on or after the cycle-opening build **2026-06-18** (the OLDEST date in `ptr-builds.json`, never `builds[0]`); **177** pass the nightly keyword filter, which this run KEEPS — the queue is drained by the metered captions API, so breadth belongs in local runs.
- **Queued 5**, chosen as the analysis pieces rather than the POV/gameplay bulk: Dorki `HuVu1eVqq98` *FINAL SEASON 2 M+ TIER LIST* (09-20 — its `media:description` is a per-spec chapter list, so this is a real list read and a `creator-predictions.json` candidate when it is distilled), YoDaTV `tNPYXq3elsI` *ZERO NERFS? Tierlist Update & Patch Notes (September 22)* (09-19), Obli `q4sDG0siKnU` *Strange Unholy Buffs & BIG Frost ST Buff next reset!* (09-19), izen `sFNCt1mNb7U` *Keywords: BUFFS ONLY | Season 2's Last Balance Tuning Before 12.1.5* (09-19, **general lane** → metaNotes/leads only, never `takes[]`), Supatease `lvXugC_JcAY` *12.1.5 Emergency Class Tuning Update* (09-18 — flag at distillation: this creator's reads are routinely PvP-framed, and a 12.1.5-lens read is preview material, not a live-season take).
- **0 takes / 0 metaNotes, and that is not a gap.** `transcript-fetch/summary.json` reads verdict `ok`, **requested 0 / fetched 0 / cached 0** — the queue was empty when the deterministic step ran, so no transcript exists on this runner to read. The five drain next run. Usage receipt: 16 counted requests in the 30-day window, 0 uncertain.
- **One yt-dlp metadata probe, then stop.** Confirmed the settled datacenter-IP wall ("Sign in to confirm you're not a bot") on the first id and did not repeat it, install anything, or attempt a workaround — the decision is closed.
- **Deliberately left UNSEEN, not written to `seen[]`:** the 172 keyword hits not queued, the WoW:Forever beta uploads (a different product, but that is a title judgment), and LBNinja7 `Ljq_r4zAa0g` *"They did it… Mistweaver BUFFED!!"* — empty description and hashtag styling read as a Short, but the bot wall means the duration could not be **proved**, and only durable facts earn a `seen[]` entry.


## 2026-09-19 (local, scheduled) — CAPTION 429 CLEARED (one-day relapse, 09-18 only); queue **9 → 0** drained at home (9/9 captions), **19 takes** + **9 metaNotes**, 1 verified skip — run AFTER today's nightly

- **Scope: residential-only catch-up, 30 minutes after the 09-19 nightly finished** (publish 14:23Z; this run reset onto `51efd6a`). The nightly had
  queued 9 Sept-22-tuning reaction videos for Supadata; all nine were fetched here with yt-dlp instead, so the metered lane spends nothing on them.
  Metadata printed in a SEPARATE invocation first for every id (all `not_live`, `was_live=False`, 4–23 min). **One caption probe first** (izen
  `iXjoMyr1LAs`) → 407 KB json3 landed, so the IP-scoped `timedtext` flag that relapsed yesterday has decayed after one day of zero caption
  traffic; the other eight were then fetched one per invocation, `--sleep-requests 3` plus a 4 s pause, **9/9 landed** (61–505 KB), no 429, no
  client shuffling, nothing installed (yt-dlp still 2026.07.04). The authenticated cookies lane was NOT needed and NOT touched.
  ⚠️ Process slip worth writing down: the first batch loop grepped for `ERROR|429` case-insensitively and stopped on yt-dlp's impersonation
  WARNING ("If you encounter **errors**…") — a false stop, the caption had landed. Match `^ERROR` / `HTTP Error 4xx`, not the word.
- **izen `iXjoMyr1LAs`** (general creator → `metaNotes[]` only; 22 min, 3,974 words, published 2026-09-18/19) → **9 raid-lens metaNotes**,
  each anchored to its own passage: Balance **mixed** (#2 overall on two spread-add bosses, outdone on every other profile), Shadow **negative**
  (last Zoroak, last Vashnik, bottom third Twin Fangs), Arms **positive** (top of Twin Fangs on two-target uptime + early execute; named a
  cross-boss consistency), Demonology **positive**, Affliction **positive** (#1 Coiled Altar with real single target in every phase), Augmentation
  **mixed** (its Coiled Altar #1 is the intermission window; irrelevant elsewhere), Marksmanship **positive**, Fury **mixed**, Windwalker **mixed**.
  11 older izen RAID-lens notes on those specs superseded (lens read off `patchContext`; his M+-lens and unscoped 08-22 tuning notes untouched).
  **Abstentions:** Arcane (named only inside the "Demo, Arms and Arcane" consistency list — list-mention rule), Beast Mastery ("honorary melee",
  list only), Survival / Retribution / Unholy (two list-mentions each, no spec-specific read), Frost Mage (one fight-profile description on Twin
  Fangs), and the three Rogues ("all of the rogues" have very high single target on Zoroak — class-level, so no per-spec note).
- **MadSkillzzTV `KYrUOokbzHc`** (09-19, 11 min) → **10 bracket-scoped takes**: Resto Druid raid **mixed** / M+ **mixed**; Mistweaver raid **buff**
  / M+ **buff**; Discipline M+ **buff** (the 40% out-of-raid Atonement; 20%+ of an Oracle's healing, ~50% of a Voidweaver's; "not S tier with Holy
  Paladin"); Holy Priest raid **mixed** (tier-set crit bug fix → HPS dips, still very good); Holy Paladin M+ **buff** (still the S-tier healer) /
  raid **nerf** (deserved an HPS buff, got none); Resto Shaman M+ **mixed** (A tier on Skyfury/Bloodlust, not healing) / raid **nerf**. **10 older
  same-lens takes superseded**, including his 09-16 M+ reads on Resto Druid, Holy Paladin and Resto Shaman — a 09-19 video outdates a 09-16 one
  in the same lens. Preservation is not mentioned in the video and got no take. `latest` NOT advanced (managedBy overrides, owner-only).
- **Shadarek ×2, same day, and the second REVISES the first** — handled by lens split rather than same-date supersession (forbidden): the
  first-reaction video `UOTX7JIDhfo` supplies the **Devourer both/buff** take (Annihilator ~5% ST / ~5% raid, all on the priority target it lacks);
  the follow-up `TupcXnUY65E`, recorded after he simmed the buffs, supplies **both Havoc takes** — raid **buff** (~9% ST, "very strong in raid",
  boss-by-boss predictions; Fel-Scarred on the lower end and untouched) and M+ **mixed** (50% more priority damage but AoE still poor, comp- and
  dungeon-specific) — with the first video's superseded read ("tiny buff, Havoc struggling in raid") recorded inside each `patchContext`. His
  08-22 + 09-03 Devourer and 08-28 raid + M+ Havoc takes superseded.
- **Nintern `9Q-7rLk1vFU`** (09-18, 4 min) → Devourer **both/mixed** (welcome ST buff; "12.1.5 then 12.2 waiting room") and Havoc **both/mixed**
  ("not particularly confident" Aldrachi is playable; DH "not great in raid" for fight-structure reasons). His 08-09 Devourer and 08-10 Havoc live
  takes superseded; the 09-16 12.1.5-PTR-preview Devourer take is a different lens and stays live.
- **NeekapHere `tE55Y-E3ljE`** → Ret **both/buff** (Templar +4–6% ST, "extremely competitive" with Herald, which stays best in raid and his M+
  pick); 08-22 take superseded. The WoW: Forever half of the video is out of scope.
- **Kesslive `zqsyJMYa9q0`** → Augmentation **both/mixed** (buffs "basically do nothing", favour a dead Scalecommander build; spec "good for
  about ten guilds") and Devastation **both/mixed** (Pyre and Shattering Star real, the rest air; "fundamental issues" a tuning post cannot fix).
  His two unscoped 07-22 12.1-PTR takes superseded — first live reads from him this season.
- **Dalaran Gaming `-OuQUMzzWTE`** (23 min, 4,750 words) → **1 take**: Arcane **both/buff** ("everybody's playing Arcane, we all know this spec is
  really good"); 08-24 Arcane take superseded. Everything else inside his Druid/Hunter/Mage/Rogue/Shaman scope is the tuning post read aloud with
  "really good to see" — no comparative read, no take (Fire/Frost: "we'll see if it's enough"; Subtlety: Deathstalker "pretty solid ST" but the
  passage is hero-talent commentary). PvP section skipped.
- **Dratnos `H8jFWzDNKSs` → `skipped[]`** (21 min read in full). His registered scope is Arms/Fury and the Warrior passage is the dev note read
  aloud, nothing of his own — a neutral would be a placeholder. **⚑ Owner flag, not actioned:** his substantive reads are all out of scope and
  several are strong — Augmentation "secretly the best spec in the game for really high-end play" (Mythic Coiled Altar / Ula'tek boss damage) yet
  mid for 95% of players; Devastation "better than the numbers look", a possible sleeper M+ spec; DPS DKs unused in raid for lacking a raid buff;
  Aldrachi funnel a dangerous profile to balance; Protection Paladin already fine. If Riley wants Dratnos widened (he is a Liquid raider and reads
  the whole roster), that is a `community.json` scope decision; the transcript is on record here.
- **Lane hygiene**: 8 distilled ids removed from `videos[]`; Dratnos added to `skipped[]` with the reason above; queue **9 → 0**, skipped
  435 → 436. One-record gate: `npm run validate` clean, `audit:creators` **HIGH 0 / MED 0 / INFO 9** (unchanged set). Registry `latest`
  advanced for Shadarek, Nintern, NeekapHere, Kesslive, Dalaran Gaming (all five class entries) and izen — each to what was actually distilled.
- **Every claim re-read against its own transcript at the deep-linked offset before the merge**; two wordings tightened in that pass (Balance's Twin
  Fangs position was gestured on screen, not spoken — written as "outdone on two-target cleave", which he does say; Kesslive does not say
  Devastation's standing "will not move", so the claim says he treats the package as padding). No ASR name was written as a person.
- Verification: `npm run test:quiet` **636 pass / 2 fail / 1 skip** — the two fails are the PRE-EXISTING ui-invariants WCL fixture tests (red on
  `51efd6a` before any edit; owner fix pending, see refresh-metrics 09-18). `expertRead` dormant (`PHASES.ptr` null) → display-only, 0
  projection movement. Snapshot written (byte-identical to the nightly's — takes are not snapshot state), rebuilt, all 28 entries present in dist.

## 2026-09-19 (nightly) — 44/44 feeds polled, 2 pre-fetched transcripts → **5 takes** (4 MadSkillzzTV, 1 Critcake), 0 metaNotes, **9 queued**

- **Discovery**: 44 unique channelIds, **44/44 HTTP 200**, 0 failures, **660 entries**. Seen-set rebuilt from structured data only = **1,274 ids**. Cycle bound `Math.min` over ptr-builds = **2026-06-18** → **348 unseen in-cycle**, 238 keyword-matching.
- **Transcripts**: `summary.json` verdict **ok**, requested 2 / fetched 2 / cached 0, usage **16** counted requests over 30d, 0 uncertain. No API-key problem to surface. No yt-dlp invocation and no transcript-API call by me.
- **MadSkillzzTV `VZH4oZxZI-U`** (10h Preservation Evoker stream, 4,228 chunks / 19,249 words, published **2026-09-14**) → **4 bracket-scoped takes**. Holy Paladin **mplus/buff** ("I want to play resto shaman but I am fully aware holy paladin is better" — more comps, better spot healing, less restrictive); Resto Shaman **mplus/mixed** (second-most-popular "legitimately raid buffs", comp-restrictive, overlaps Elemental; level with Pres/HPriest/MW on pure healing); Preservation **mplus/mixed** (damage with the new tier set is "probably the only thing that could make it desirable in really high keys"; healing good but harder, no raid buff); Preservation **raid/mixed** (the main ramp healer right now, and the missing raid buff — not throughput — is why it was absent from the race).
  - ⚠️ **Three of the four are recorded SUPERSEDED ON ARRIVAL.** The video is 09-14 but his own **09-16** M+ reads on those three specs are newer in the same lens. Only the raid Preservation take is live; it supersedes his 09-04 Preservation raid read. Worth remembering as a shape: a queued backlog can deliver a video *older* than takes already on file, and the date-sort must still be right.
  - **Abstentions.** "Elemental is doing really well" **dropped** — Elemental Shaman is outside his registered scope (healer specialist; his Shaman scope is Restoration). His Resto Druid ramp remark is a mechanics description, not a strength read. And an ASR line at **1,082s** whose subject could be read as either Holy Paladin or Resto Shaman was **not used at all** — the Holy Paladin take rests entirely on the unambiguous 5,908s passage. `latest` **not** advanced: his six entries are `managedBy: "overrides"` and that file is owner-only.
- **Critcake `OkopAG80pXg`** (pug keys into reclear raid, 5,277 chunks / 28,628 words, 2026-09-17) → **1 raid take on Fury**: objectively the worst, lowest on the raid rankings, "needs like a 50% buff", the mid-season weapon helps but changes nothing meaningful, Blizzard will likely buff it soon — **and he then checks live and corrects himself**, Fury has climbed off the bottom while Heroic is still bottom. The correction is in the claim; a read that ends where the speaker stopped talking would have been wrong. Anchored to him by self-reference ("Blizzard would likely buff **us**"). Supersedes his 08-10 `both` Fury read, whose M+ half his 08-29 M+ take already replaced. `latest` advanced.
- **Queued 9 of the 25/run cap**, all 09-18/19 and all dedicated tuning or meta analysis rather than gameplay: izen `iXjoMyr1LAs` (S2 raid DPS meta, the metaNotes archetype), MadSkillzzTV `KYrUOokbzHc` (12.1 healer changes), Shadarek `UOTX7JIDhfo` + `TupcXnUY65E`, NeekapHere `tE55Y-E3ljE`, Kesslive `zqsyJMYa9q0`, Dratnos `H8jFWzDNKSs`, Nintern `9Q-7rLk1vFU`, Dalaran Gaming `-OuQUMzzWTE`. The Sept 22 tuning pass generated an unusually rich crop of spec-level reaction videos — worth spending the budget on.
- **Declined, and NOT marked seen** (229 other keyword matches): stream VODs, key/boss PoVs, guides, *WoW: Forever* beta content. Two named declines: **Supatease `lvXugC_JcAY`** ("12.1.5 Emergency Class Tuning Update") — PvP-framed creator, and 12.1.5 is the notes-only lane; **LBNinja7 `Ljq_r4zAa0g`** ("They did it… Mistweaver BUFFED!!") — hashtag title with an **empty `media:description`**, the clip-short shape.
- Both distilled ids removed from `videos[]` in the same edit; one-record gate passes. `audit:creators` **HIGH 0 / MED 0 / INFO 9**. `expertRead` still dormant (`PHASES.ptr` null), so these takes are display-only.

## 2026-09-18 (nightly) — 44/44 feeds polled, 1 pre-fetched transcript → 10 LBNinja7 healer takes, 2 queued, 0 metaNotes

- **Discovery**: 44 unique channelIds (116 class entries + 3 generalCreators), **44/44 HTTP 200**, 0 failures. Seen-set rebuilt from structured
  data only — **1,272 ids**. Cycle bound `Math.min` over ptr-builds = **2026-06-18**. **341 unseen in-cycle**, 244 keyword-matching.
- **Transcripts**: none fetched by me. `transcript-fetch/summary.json` verdict **ok**, requested 1 / fetched 1 (`ALQD4CucMB0`, 553 chunks),
  usage 14 counted requests / 30d. No API-key problem to surface.
- **Distilled**: LBNinja7 "Healer Balancing is... CONCERNING!!!" (2026-09-18) → **10 bracket-scoped takes**. M+ (his own hand count of the
  leaderboard top 500): Holy Paladin **buff** (354 of 500), Resto Shaman **buff**, Holy Priest **buff** (1→20 across the range), Disc Priest
  **nerf** (absent through top 400), Resto Druid **nerf**, Mistweaver **nerf** (5→13). Raid (WCL Mythic HPS chart): Holy Priest **buff**
  (highest average, max AND min), Mistweaver **nerf** (lowest; his own parse 70k HPS behind a Holy Priest for a 12% worse parse), Resto Shaman
  **nerf**, Disc Priest **nerf** (chart position flattered by a ~1,000-log die-hard sample, on his own reading).
- **Deliberate abstentions**: **Preservation Evoker got no take** — its only appearances are membership in representation lists, which is not a
  read. His closing M+ tuning ask contains two ASR-mangled ability names; only Vivify and "spot healing" were written, the mangles paraphrased.
- **Supersession**: 9 of his older live takes retired — same-lens replacements plus the general `both`/unscoped reads for the four specs where
  this run lands both brackets. His Holy Paladin and Resto Druid general reads stayed live as complementary (only M+ landed for those).
- **Lane hygiene**: `ALQD4CucMB0` removed from `videos[]` in the same edit. Validation's one-record gate reds on the overlap and it fired
  during this run before the merge — it works. Six LBNinja7 registry `latest` strings advanced to what was actually distilled.
- **Queued (2)**: MadSkillzzTV `VZH4oZxZI-U` (healer M+/raid stream, 09-14) and Critcake `OkopAG80pXg` (keys/raid stream, 09-17) — both
  creators whose streams yielded takes this month. The other 242 keyword matches were **not** queued and **not** marked seen: Blizzcon recaps,
  WoW: Forever beta coverage, boss/dungeon PoVs and guides carry no live-season spec-strength read, and a budget/keyword cut is not durable.
- yt-dlp probed **once** for metadata → the known datacenter bot wall ("Sign in to confirm you're not a bot"). No further YouTube requests, no
  version change. `audit:creators` HIGH 0 / MED 0.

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
