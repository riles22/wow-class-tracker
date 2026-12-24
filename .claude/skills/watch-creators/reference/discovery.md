# Watch creators: step 1, discovery, in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when a sweep
looks empty, too large or wrong, or before changing how videos are found or dismissed.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

1. **Discovery**: `node src/sweep-videos.mjs <out.json>` (2026-12-24) reads the feed of every
   registered creator with a YouTube channel
   (`https://www.youtube.com/feeds/videos.xml?channel_id=<id>`, no auth), compares it with
   the seen-set below and writes every unseen video published since the cycle opened. Its
   printed list is a reading aid, never a filter: the file holds the rest. A feed that
   failed is named, and its videos are missing from the list. Resolve an unknown channel_id
   once by grepping `"channelId"` from the raw watch-page HTML (browser UA) and cache it on
   the creator entry as `channelId`. **The seen-set is STRUCTURED DATA, never log prose** (2026-08-08).
   It is the union of four lanes, all machine-readable:
     · `data/pending-transcripts.json` → `seen[]` (considered, no richer record)
     · `data/pending-transcripts.json` → `skipped[]` (transcript read, nothing to distil)
     · `data/pending-transcripts.json` → `videos[]` (queued, still waiting)
     · `data/creator-takes.json` → every `youtu.be/<id>` in a take or metaNote url
   Do NOT regex log.md for ids. That was the old method and it matched any 11-character
   token, so it had silently absorbed **231 ordinary English words** ("residential",
   "substantial", "speculative") into a 950-entry set that could not be reconciled against
   anything. (Recompute the real size rather than trusting a number written here.)
   **`seen[]` takes DURABLE dismissals ONLY.** Append an id only for a judgment that cannot
   change: pre-cycle by an EXACT date, obviously not WoW, or a fact about the video that
   rules it out (a 20-second duration, no caption track of any kind). **Budget and transport
   dismissals stay UNSEEN** — the tail below a newest-first window, the nightly's keyword
   cut, a fetch that failed on transport, and any date that is only approximate (yt-dlp
   `approximate_date` rounds older uploads to mid-month, so 103 "pre-cycle" videos on
   2026-08-15 were deliberately NOT retired). Marking a budget cut as seen silently abandons
   a handed-forward backlog: three runs left 151, ~120 and 116 in-cycle videos out of the
   lanes on purpose, and it is the same failure that skipped Tactyks and J-Funk on "dungeon
   guide" titles. That is what makes the next run's accounting auditable: anything not in
   one of the four lanes is genuinely unexamined and will be reconsidered.
   **Title-filtering is RUN-MODE dependent** (Riley,
   2026-08-08) — the two transcript sources have wildly different costs:
   · **LOCAL run (yt-dlp): replace the keyword filter with a DATE bound.** Do not judge on
     the title — judge on whether the video could possibly contain current-cycle content.
     Fetch every unseen video **published on or after the current CYCLE's start**, and
     read that start from one of two places (re-keyed 2026-12-01, runbook Phase 1 item 9):
     · **While a PTR cycle is open (`PHASES.ptr` is set, as now): `PHASES.ptr.since`**,
       the start date the open commit records in `src/normalize.mjs` (2026-12-03 for the
       12.2 "Eclipse" cycle, opened 2026-12-04). It is the same date the
       forecast's evidence window opens on. Print it with
       `node -e "import('./src/normalize.mjs').then(m => console.log(m.openCycle()?.since))"`.
       An open cycle with no `since` is a defect (a test pins the field): report it, and
       do not fall back to the feed file.
     · **Between cycles (`PHASES.ptr` is null, as from the 2026-08-18 flip to the 12.2
       open): the OLDEST date in `data/ptr-builds.json`**, which is 2026-06-18. The 12.1
       PTR and the live season it became are one stretch of content, so that bound was
       right for Season 2 until the next cycle opened.
     A live Season 2 read published before `since` was already in scope of the earlier
     bound; the open cycle's sweep does not go back for it.
     The feed file cannot bound an open cycle. It is not replaced when a cycle opens:
     12.2's builds join 12.1's in the same file, so its oldest date stays 2026-06-18, and
     a 12.2 sweep read from it would fetch six months of 12.1 video. (This paragraph said
     the bound "moves with the new file automatically" until 2026-12-01. It does not.)
     Ignore anything older, because a video that predates the cycle cannot discuss it.
     **For the feed date, take the date, do not take an index.** That file is stored NEWEST-FIRST, so
     `builds[0]` is the most recent entry (the newest hotfix round-up, post-launch) and using it would bound the
     sweep two months too late and silently drop most of the cycle — this line said "the
     FIRST entry" until 2026-08-14 and meant the opposite of what it read as. Derive it:
     `Math.min(...builds.map(b => b.date))`, or `builds.at(-1).date` while the file stays
     sorted. This bound matters: measured 2026-08-08, dropping the title filter alone exposed
     **435 unseen videos**, because every newly-added creator has their whole 15-entry feed
     unseen and RSS reaches back years. The cycle bound cuts that to ~253, and it is a hard
     fact rather than a guess — unlike a title. If a sweep is still too large, tighten by
     taking the newest first; never re-introduce keyword filtering as the limiter.
     Transcripts are free here, and the title is a bad predictor: the 2026-08-08
     run filtered out **42 of 47** videos on titles and, in doing so, skipped **Tactyks and
     J-Funk entirely** — the two creators added days earlier specifically to close
     Protection Paladin and Windwalker — because their uploads were labelled "dungeon
     guide". A Method guide author's dungeon guide routinely carries spec analysis; a
     title cannot tell you that. Skip only what is obviously not WoW at all.
     Expect this to grow the `skipped[]` lane fast, which is the point: a verified skip is
     a durable record that costs one fetch once, whereas a title guess costs the take
     forever.
   · **NIGHTLY (Supadata): KEEP the keyword filter** — class/spec/Midnight/12.1/12.2/Eclipse/Season.
     ("12.2" and "Eclipse" joined the list on 2026-12-01, owner decision: a video titled
     only for the next patch, with no class or spec name, was otherwise cut before step 4's
     "12.2 PTR — …" framing rule could apply to it.)
     Provider requests are metered and `PER_RUN_CAP = 25` is the per-run guard.
     Durable usage tracking and an optional configured rolling allowance govern
     the nightly; do not assume a current subscription from older free-plan prose.
     Breadth belongs in local runs, which do not spend this API allowance.
