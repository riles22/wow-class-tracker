# Project record: the full guide as it stood on 2026-12-15

> **History, not instructions.** The current rules are in [CLAUDE.md](../CLAUDE.md), which wins
> wherever the two differ. This is the text of that file before it was shortened, kept word for word
> because it holds the reasons, measurements, rejected ideas and dated owner decisions behind the
> rules. Search it by heading. Paths in it are relative to the repository root. Add a dated entry
> under "Added since" when a rule changes; leave the rest as written.

## Added since

- **2026-12-15: the guide was shortened and this record made** (owner request). `CLAUDE.md` had
  reached 189 KB and loads in every session, the nightly's included. The rules stayed; the history
  moved here. The same day the owner decided that code, test, workflow and docs changes go through a
  pull request, whichever agent wrote them: on 2026-12-12 and 12-13, 16 code changes were pushed
  straight to `master`, so their tests ran only after the site had been updated.
- **2026-12-21: preparing the 12.2 launch and the Season 3 switch** (owner approved, findings B2 to B8
  and E4 of that day's audit). The steps are in `docs/s3-flip-runbook.md`. A simulated switch had
  failed for reasons nobody would have seen until the day:
  - *Warcraft Logs recipe in one place.* It was spread over `src/wcl-live.mjs`, `src/validate.mjs` and
    two patterns in `data/required-sources.json`. New boards start empty (Season 2's first rows landed
    on day 18), so the normal minimums of 200 and 280 rows would have stopped every night. `firstWeeks`
    lowers them until a date, at most 42 days after the season starts, and expires by itself: the
    source minimum lowered for Season 2 had its restore date moved twice.
  - *A bracket with no letters is refused*, not published as dashes. Validation judges raid and Mythic+
    separately, because one empty column is as wrong as two.
  - *The freeze has guards.* `--frozen` refuses once the phase is live, and refuses a second freeze in
    the cycle without `--refreeze`, since the newest freeze is the graded one. A live phase whose cycle
    was never frozen is a validation error and not a heartbeat alert: only a reviewed edit can cause it,
    so it should stop that edit. An equivalent retry on the same date still keeps the first record.
  - *`live-patch-label` reads the patch the page shows* (`displayedLivePatch`). It read `livePatch`,
    so the correct launch label "12.2" could never have cleared it.
  - *Tier sets.* `src/season-sets.mjs` drafts all 40 from the feed, word for word with citations, into a
    file outside `data/`, because the nightly's agent may write `data/`. A person dates each one before
    `--apply` accepts it, and `--apply` works only once the season has changed.
  - *The rehearsal* (`src/rehearse-season-flip.mjs`) makes the whole switch in a throwaway clone. It is in
    `src/` because `node --test` runs every file under `test/`. It found that the switch commit must
    contain a snapshot, dated after the freeze: without one, each later night compared Season 3 letters
    with Season 2 ones, 34 moves against a limit of 25. Tests that failed only because the season or
    the phase had changed now plant their own data. Four pinned tests stay, so that the season
    cannot change unnoticed.
  - *Page size.* The digest warns from 90% of the home page's 416 KiB gzip limit, which now lives in
    `src/page-weight.mjs`.
- **2026-12-21: how a patch line's direction is read** (audit A1). The reader took a price for an
  effect and a drawback for a gain: "Shield Block now reduces damage taken by 15% (was 20%)" read as
  a buff, and 10 of 19 constructed phrasings came out backwards. Now 0 of 19 do. The changes: damage
  taken runs the other way, a removed effect ("no longer increases …") flips, a cost stays a cost in
  a "(was N)" comparison, a developers' note and a "rather than …" tail are not read, and a
  redesign with no before-and-after numbers casts no vote. A redesign still dates the spec's latest
  tuning; the first version dropped that too, and an old Affliction writeup counted again. Measured
  on `5f28753`: 36 of 636 stored lines read differently and 4 specs' forecasts move, by 3 to 11
  points (Feral, Beast Mastery, Assassination, Affliction). `PROJECTION_VERSION` stays 15: this
  changes what counts as evidence for every model alike, the 2026-12-05 precedent.
- **2026-12-21: Archon's letters count after two agreeing days** (audit A5, owner go-ahead the same
  day). From December 5 to 21 the consensus changed letter 40 times. Archon caused all 40, and 18
  went straight back, while its numbers moved about 1%. Replayed with the shipped code, the rule
  gives 21 changes and 6 reversals. Three days gave 17 and 3 for a longer delay, and was not chosen.
  The waiting letter is stored apart (`pendingRatings`), so `ratings` stays the letter that counts
  and the grading, history and churn checks read it unchanged. `CONSENSUS_VERSION` stays 7: the audit
  expected a bump, but nothing is re-scored when the rule lands, so there is no boundary to mark.
- **2026-12-21: one meaning of "behind"** (audit A6). The count above the grid used 14 days for every
  tier list while "Exclude outdated lists" used each list's own limit. Both now use the list's own.
- **2026-12-21: the source warning names test cuts only when a forecast cell reads them** (audit A2).
  It said the forecast's test term "still comes from the frozen … cuts" while no cell read any.
- **2026-12-21: a rival forecast, v17, is recorded beside the published one** (owner request: find the
  best way to forecast). The study is [forecast-research-2026-12-21.md](forecast-research-2026-12-21.md).
  Last season's letters had a .06 correlation with the settled Season 2 lists, yet renormalizing gave
  them the whole forecast wherever evidence was missing, which was all 80 cells that day. v17 keeps
  the D3 weights, lets the role's average fill the gap instead, counts creators who rank every spec
  as an input (.53), counts class specialists only as a panel of three (.49 against .00 for one), and
  stops scoring writeup verdicts and line counts. On 12.1 it tied v15 once next-season lists existed
  (50 and 51 of 80) and beat it before they did (39 against 33). It was designed with that answer
  known, so it was first recorded unpublished, as `rivalProjection`.
- **2026-12-21: v17 becomes the published forecast and v15 the unpublished rival.** This reopens "do not
  retune before both 12.2 checkpoints are graded" (2026-12-12), which only the owner can do, by
  merging the change. The reason is the gap, not the weights: with no next-season list yet, v15 repeated
  the live letter in 64 of 80 cells under the name of a forecast. The weights stay, and both models
  are frozen at launch, so the report card still settles it out of sample.
  - **A cell with no 12.2 evidence prints "No read" and the live grade.** v17 would otherwise print the
    role's average as a letter, the same one for every such spec. That is 62 of 80 cells on the day.
    The Timeline, the arrows, the digest and the spec pages follow the same test, `hasForecast`. The
    hidden scores are still saved and graded.
  - **Lists alone were tried and not chosen.** They matched 55 main letters against v17's 50, but only
    41 against 43 when graded on the two outlets that had supplied no list.
  - `forecastOf` treats a record with no `evidenceWeight` as whole, so the 12.1 record is unchanged.
- **2026-12-21: publish safeguards** (audit 2026-12-21, owner-approved). Wrong entries
  planted one at a time passed every gate and moved forecast letters. What each new rule stops:
  - *PTR feed numbers (A3).* Subtlety's "-13%" typed as "+13%" passed every gate. Every new or
    changed PTR line's numbers must now be in the cited official post, read by the same collector
    as the live hotfix posts (`src/ptr-note-numbers.mjs`). All 92 lines of the cycle pass. It
    cannot see a wrong ability name, two right numbers swapped inside one spec, or a line with no
    number. An unreachable topic stops only a night that adds or changes a PTR line.
  - *Page dates (A4).* A `success` row for a page source needs a `snapshot` on or after the UTC day
    of the run's `startedAt`; the old one-day margin let yesterday's read vouch for tonight.
  - *Archon's season (D7).* Only its M+ pages print "Season N", so a raid page is refused when
    another page of the same capture shows a different season, and `--season=sN` is the way to
    file a real move.
  - *Mythicstats dates (B1).* An unchanged share keeps its date only when that date is on or after
    `PHASES.liveSince`. Otherwise a new season's equal share would carry last season's date.
  - *Local pushes (E7).* They ran no publish gate. `npm run gates:local` compares with the
    published commit, not `HEAD`, so committing first cannot hide a change. Approvals are by
    finding, never blanket, and row drops, season labels and unread sources have none, as in the
    nightly. Replayed over the 23 local runs since 2026-12-06, it had no false finding.
- **2026-12-21: the heartbeat keeps its 19:23 slot and counts Mondays by slot.** The audit proposed a
  22:30 cron (A8) after judging the run as if it started on time. It never does: its last 80
  scheduled runs started 0.8 to 20.3 hours late, median 4.5. With those delays the present slot would
  have caught a missed night on all 49 days since October 28, so the move was dropped. The same delays
  put most runs past UTC midnight, and the reminder read the clock: 6 of 13 Mondays had none.
- **2026-12-21: the typefaces are served from this site** (owner decision, "Download them"). The
  2026-07 audits had deferred this because embedding fonts would bloat the page; these are separate
  files, 106 KB in all, so the page does not grow. Google's stylesheet held up the first paint of
  the script-free pages and its fonts then re-wrapped their text. Measured with Chromium on a
  throttled phone: layout shift 0.049 to 0.239 on spec, role and archive pages and 0.019 on the
  forecast report before, 0.000 on all after, with the first paint slightly earlier on most. The
  files are Google's own latin subsets, unchanged, one variable file per family, each with its Open
  Font License. Static pages preload them and use `font-display: optional`: a font that is not ready
  at once is skipped for that view. With files answering in 80 ms, Safari's engine used all three on
  2 of 6 first pages and 15 of 18 later ones, Firefox on 4 of 6 and 13 of 18, Chromium on all; at
  20 ms nearly every page had them. `fallback` was tried instead: every engine then showed the
  fonts, but a throttled phone got blank text first and the old jump back. The home page keeps
  `swap` behind its page-start hold and has no preload: that made its first paint later in the same
  test, and Safari refuses preloaded fonts in a page opened from disk. The `media="print"` stylesheet and `window.__fontCss` are gone
  with the stylesheet. GitHub Pages caches the files for ten minutes, then checks them again.
- **2026-12-21: the home page's data is packed, and its limit is 1800 KiB** (same owner go-ahead).
  Googlebot reads the first 2 MB of a page, counted uncompressed; the page was 2,000,616 bytes on
  12-19 and the limit of 2240 KiB would have let it grow further. `src/payload-pack.mjs` writes each
  field list and each repeated string once: 1,988,065 bytes became about 1,344,000, and 365 KB
  compressed became 343 KB, with nothing dropped. Unpacking takes about 4 ms on a desktop. Dropping
  or joining fields was measured too and saved at most 125 KB, so it was left alone.
- **2026-12-22: the heartbeat watches the local run's PTR testing read** (`wcl-ptr-testing`). The first
  12.2 raid rows landed on 2026-12-18 (27 DPS specs, `f1122b9`), and nothing would have noticed the
  reads stopping: `desktop-age` sees only whether the local run published at all.
  - *A held read is not a missed one.* The 12-21 read found no raid logs that week and a median of 24
    M+ runs where 85 are needed, so nothing landed. An age check on the rows would have called that
    stale. The check reads the pages' `snapshot`, which moves on every read, and the report line says
    which series were held. The skill now says never to stamp a blocked or refused read.
  - *Six days.* The run reads at most every third day and tries again daily after a failure, so day 7
    means four failed tries, what `maxAgeDays` 4 already allows the lists the same run reads daily. Day
    7 is also the last day on which a one-week page still covers every log since the last read.
  - *It has its own block, `ptrTesting`,* because a requirement needs a manifest row from the nightly,
    which never reads these pages. It ends when the launch label drops "PTR" or the cycle closes.
- **2026-12-23: seven fixes from that day's audit** (owner request). Each fault was confirmed on the
  live page first.
  - *Compare all columns say what they measure.* The 12.2 raid-testing score was headed "Season 2",
    because a column's season came from its dates and a test is dated inside the live season. A column
    now names its season, its PTR test or list, or "our estimate" (Forecast and the change beside it).
  - *The Ladder search* read spec names only, so "Warrior" dimmed all 27 entries. It uses the main
    search's `matchesSpec`, says what it found, and fades the bar and never the name, because faded
    names fell below the contrast minimum.
  - *Focus under the floating buttons.* At 1024×500 with two cards open, Top and Close all hid 6
    keyboard stops in Chromium, 9 in Firefox and 3 in WebKit; now none, with the compare tray showing
    too. The buttons stay where they were. Close all passes focus to the card opened last and keeps it
    on screen while the others fold, because a browser holds the reader's place there only some of the
    time.
  - *An Overall resting on one bracket* says "Raid only" or "M+ only", in the row and in its spoken name.
  - *Phone start-up.* On a slow phone (4× CPU, 200 KB/s, 150 ms) the controls worked after 3.04 s, now
    2.36 s. The wait was the download, so the longest texts moved to the page's last script and
    everything above it runs first. It is still one file that works offline, with nothing dropped. Lines
    that announce a tier set stay early, because Compare all counts them.
  - *Short screens.* Every dialog keeps its title and Close in view. At 500px of height or less
    only the column names stay pinned in Compare all, so at least two whole rows fit.
  - *The forecast can be found.* The patch chip opens it in place, and a folded table under the grid
    puts its letters into the served page. It added no page and no sitemap entry, because Google was
    still working through the last ones.
- **2026-12-23: v18 becomes the published forecast and v17 the unpublished `former` model.** Owner
  request: "the best and most informative prediction model that we can have". This reopens "do not
  retune before both 12.2 checkpoints are graded" a second time, and the rule stands again from here.
  The evidence, the tables and the limits are in `docs/forecast-research-2026-12-23.md`.
  - *Why so soon.* v17 dropped every opinion older than a spec's latest tuning. Eclipse post 11 had just
    tuned 24 specs, so 67 of 80 cells said "No read" beside the live grade. On 12.1 the cells v17 would
    have left blank were .81 letter steps off under v18 and 1.30 off at the live grade.
  - *What it was tested on.* 92 saved tier-list pages back to 2022, 21 older videos by one creator who
    ranks every spec, Warcraft Logs rankings back to 2013, and seven dates of 12.1. The averages for
    v18 and v17: order .45 and .40, main letters 39.6 and 39.7, letter steps off .77 and .83. So it
    orders specs better and lands closer, and does not get more exact letters.
  - *Tried and refused:* set strength (−.13), size of buffs and nerfs (.06), tuning lines (.05), writeup
    verdicts (.17), M+ logs as a hint for raid, heavier class specialists, a curve for each creator, and
    forcing the usual number of each letter.
  - *Petko joined the general creators.* Petko writes Icy Veins' M+ lists, and the rule had been that a
    list's own author is not read a second time. The page's `author` keeps that promise more exactly: the
    videos count until the list they became is read for that cell, and then they stand aside.
  - *Murlok and Archon ratings are now a forecast input.* They stay numbers everywhere else: hard rule 3
    is about what feeds the live letters.
  - *The chance is printed beside what it would be with no evidence*, because 64% of settled Season 2
    grades were S or A and "65% likely" sounds like praise without it. A B can show 50% or more for the
    same reason, and every place that explains the chance says so.
  - *"Biggest movers" lists a spec only when the cycle's own evidence points the same way.* Otherwise a
    pull toward the role's average would read as a prediction of buffs or nerfs.
  - *What an independent review changed before release.* It found 13 problems. ○○○ now says "too little"
    evidence, because the card can show a writeup or two tank specialists that do not count. The saved
    reasons name the season they read, because a frozen forecast is still on the page after the switch.
    The chance stays visible after the switch too. A list's author is now also left out of the
    specialists and of the other bracket's read. "What changed" says when the method changed.
  - *No smallest number of logs for raid testing interest.* One log takes raid Outlaw from A to B. A floor
    of ten was tried on 12.1 and made the raid damage order worse (.30 against .38): hardly being tested
    is the signal.
- **2026-12-23, evening: three things the day's audit found on a second look** (owner request). Each was
  confirmed on the live page first.
  - *Forecast grades that rest on live results alone.* The table under the grid gave their number in a
    sentence (nine that day) and did not say which they were. Each such cell now says "live data only".
  - *Close all with a mouse* still sent the next Tab to the top of the page, because the morning's fix
    was for a key press. A click now hands focus on as well, without an outline, to the open card on
    screen or else the one opened last. It holds the reader's place too. At 30 spots (five places in the
    list, two screen sizes, three engines) the card being read stayed on screen 27 times, up from 9.
  - *The patch chip without scripts* changed the address and nothing else. It is now served with the
    address of that table, and the page's script gives it the forecast view's. Once scripts run,
    `#forecast-summary` means the forecast view, or a tap before the page is ready would lead nowhere.
- **2026-12-23, night: Close all moved the card being read** (owner request). The evening's fix held the
  open card on screen, and the reader is often on another one. Its check had five places and looked only
  at the end, so it put this down to one case on a phone.
  - *What it did.* The new check has 28 places from above the grid to below it, five window sizes and
    three engines, with three cards open. The card across the middle of the window moved at 49 of the 132
    spots where its name showed. Some flew up to 4,100px away and came back. Others ended off the screen:
    between two open cards on a phone or in a 1024×500 window, and below the grid in WebKit.
  - *Now* that card is the one that stays, in every frame, and it moved at none of the 132. All above it
    folds at once, one scroll makes up for that, and the rest still slides shut. When its name had
    scrolled off, the name comes back on screen: at all 288 such spots, up from 272.
  - *A key press* on Close all still goes to the card opened last, with an outline.
- **2026-12-24: the daily run's repeated work became scripts** (owner go-ahead: "All three").
  - *Why.* In the 30 daily runs from 11-24 to 12-24 the same helpers were written from scratch nearly
    every day: an Icy Veins parser in 29 runs, a Wowhead parser and a caption fetcher in 28, a date
    stamper in 26, a forum-notes comparison and a script that files creator takes in 20, a news sweep
    and a log prepender in 17. They were about 16% of what a run writes. No wrong letter was traced to
    one, but every copy was a new chance to repeat a parsing fault already on record.
  - *What.* Nine scripts with tests, named in `CLAUDE.md` under "Commands", and a `--stamps` option on
    `src/archon-capture.mjs`. Each carries the rules its skill had in prose, and refuses a page or a
    batch rather than guess. Judgement stays with the run: which season a page ranks when its heading
    does not say, which older take a partly overlapping one replaces, what an edited hotfix means.
  - *New with them.* A page or browser capture read over a day ago is refused, Archon's included, and
    `snapshot` is the day the page was read. An old file could otherwise be filed as today's, or pass
    for the second day a new Archon letter waits for.
  - *Checked* on that day's real input. Icy Veins, Method and Wowhead gave the same 240 letters as the
    stored ones, and the creator batch came out byte for byte as it had been committed. A live caption
    download was not tried.
- **2026-12-24: the five refresh skills became short, with reference files** (the same go-ahead).
  - *Why.* About 40% of what a daily run read was skills and their logs. The skills alone had doubled
    since September, from 125,000 characters to 250,000, and most of that was the story behind each
    rule. The nightly reads four of the same files.
  - *What.* The five `SKILL.md` files went from 244 KB to 86 KB, and hold what every run needs. All of
    the old text is kept word for word in 24 `reference/` files. Each is linked with the case it is
    for, and `SKILL.md` wins over it. No step, command or rule was meant to change.
  - *Checked.* A script found every old line again. That proves the text is kept, not that the short
    version says enough, so five fresh agents each compared one short skill with its original. They
    found 33 rules missing or loosened (a page that goes back a season, a preview without "PTR" in
    its title, when `success` may be claimed). All 33 were checked against the old text and put back.
    A sixth agent then answered 30 real situations from the short files alone: 29 right, one half
    right. Its doubts led to ten clearer passages. Five had lost something in the shortening, and
    five were just as unclear before.
  - *Held by* `test/skill-references.test.mjs`: the links, a length limit for each `SKILL.md`, and
    every step or heading that code, workflows, runbooks and other skills point at. It found one
    pointer to a heading that no longer exists. When a file reaches its limit, move a story out. Raise the
    limit only when the procedure itself has grown.
  - *Not tried yet:* a real run with the short files.
- **2026-12-24, afternoon: an unread video is handed on through the queue** (owner: "Open the PR").
  - *Why.* The first real run with the short files, at 1:38 pm, took 19 minutes and never ran out of
    context, and missed two small things, both about videos. YouTube refused its third caption, and it
    wrote the videos it had not reached into its log instead of the queue. That third request had gone to
    a Priest video by a creator registered for five other classes. Checking it showed a gap in the old
    files too: names for the next run were only written in the log, and nothing reads a log for them.
  - *What.* The rule is in watch-creators, step 2(c). The caption script says so when it stops, and the
    log script prints any video named for the next run that no lane holds. The sweep lists the specs that
    count for a creator with more than two classes, where it printed only "5 classes".
  - *Not done:* reading the names out of the log. That once took in 231 ordinary words as video ids.
- **2026-12-25: what 12.2's launch week would have shown and allowed** (owner asked for an audit). Found by
  building that week in a clone: forecast saved, label "12.2", one live note, the clock on February 17.
  - *Cards.* Between the launch label and the season switch all 40 opened cards said 12.2 was "on the PTR,
    not live" and could still change. The wording now follows the label (`cycleShipped`). The Ladder and
    Compare all call the test realm "12.2 PTR" in that window (`ptrName`), and so do 18 spec pages, above the
    bugs reported there. Before the launch the page reads as before, with one exception: "What changed" no
    longer gives a live hotfix's date as the latest PTR build.
  - *The graded forecast.* `--frozen` refused only once the phase had changed, a week or more after the
    launch, so a forecast saved on February 18 would have counted as one from before it. The launch label
    now refuses it too, and every instruction to freeze names the label. The rehearsal takes a forecast
    already on file, which it used to report as two failures.
  - *The heartbeat's comment* on its issue gave only code names, and that comment is all the mail shows.
    It now opens with what was found, in the report's own sentences, or says that the check itself failed.
  - *The link picture* said "Every major WoW tier list" for a site that averages four, and the Season 1
    archive "every major tier list". Both words are gone.
  - *Not done here:* the dates of the label alarm (`LABEL_FLIP_DUE`) and of the Season 3 alarm, which are the
    owner's to set, and what the title and the forecast table say in launch week, an open owner decision.
- **2026-12-25: creators, their bios, and what a spoken tier means** (owner approved, that day's audit).
  - *Bios.* Six printed our working notes on the home page, four with the owner's name. All 143 were read:
    the notes moved to `scopeNote` and `laneNote`, `publicationPayload` drops every creator field ending
    in "Note", and validation refuses such words in a printed one. No letter or score moved.
  - *A spoken tier.* Two healers with the same letter in one list had landed as `buff` and `neutral`, and
    that word moves a healer's forecast by 8 to 10 points. When a creator ranks at least half of a role,
    the word now comes from the place in that list: top, middle or bottom third, ties sharing the mean
    place. `land-creators` counts it from `lists`, one patch at a time, and validation refuses a
    contradiction. Saved reads keep theirs.
  - *Guests.* A registered expert in someone else's video is recorded without asking when the description
    and the transcript both name them. Until then each one waited for the owner to confirm the voice.
  - *Registry.* Azortharion is followed on YouTube (written-only since 2026-08-08; the channel posts
    12.2 videos). Kyrasis and Woxtoxic left, having stopped posting; Psybear and Supatease are not polled.
  - *Run instructions.* Every skill now builds before it tests: the browser tests read the built page, so
    the old order checked yesterday's. discord-scan alone says when a scan is due, and the owner step for
    Warcraft Logs PTR is a new recipe, not the read itself, which a local run has done since 12-17.
- **2026-12-25: a written Season 3 list joins the forecast the day it appears** (owner decision). It was
  an owner step, and nothing looked: `src/tier-pages.mjs` refused `icyveins-ptr` as an unknown source.
  - *The heading rule turns round for a test-server list.* On 12-25 Icy Veins' three PTR pages still said
    "Patch 12.1 / Season 2", so "PTR" proves nothing. A page passes only when every season and patch in its
    heading is the coming one, and no option gets past that. Live pages are read as before.
  - *The entry is reviewed before the list exists.* It waits in code as `preparedSources`, with Petko named
    on each page. `register` adds it word for word, with the letters of the pages that passed, once. The
    author matters because without it one person counts twice, and nothing complained; validation now does.
  - *The pages may turn on different days.* One still on Season 2 gives no letter and gets no date, and
    `check` loads it later. A spec such a page holds back is stored as null, and an undated page does not
    stop a later grade.
  - *Age limit 4 days* (`nextSeasonList`), what the live Icy Veins pages have, since the same run reads both.
  - *Planted lists* moved Mythic+ forecasts only: no live letter, raid forecast or outlook changed.
- **2026-12-25: PTR M+ logs are asked for over two weeks, not one** (owner decision). The threshold of 85
  runs was read off 12.1 pages that covered 14 days: their medians were 56 on 07-08, 85 on 07-28 and 118
  on 08-07. The 12.2 read asked for 7, so it waited for about twice the testing that was measured. Raid
  stays at one week, because its older logs predate a tuning round. No weight changed, but a spec's own
  number of runs also sets how much its logs count, and two weeks hold more of them.
- **2026-12-25: a local push is held to Gate 0, and both gate commands catch three more kinds of wrong
  data** (audit 2026-12-25, owner go-ahead). Planted, a changed letter in the August forecast, the ±
  threshold and a source's address passed `gates:local`. It now refuses what the nightly's Gate 0
  refuses, from one list that a test compares with `nightly.yml`. A freeze or a season archive passes only
  as its script writes it, and of the history files only the day's own snapshot may change, unless a saved
  forecast is graded from it. A new source passes only as reviewed code prepared it, and a new PTR line
  only with Blizzard's saved post. A new creator is printed, not refused.
  - *Both commands* refuse deleted opinions, notes and bugs (400 deleted opinions had moved 13 forecast
    letters), changed playstyles, and tier-set text with no new live entry for the spec.
  - *A false season advance* is refused when under a quarter of the page's own letters changed. This
    replaces "it does not catch a false advance" below. Method raid marked s3 had moved 28 forecast
    letters. Of the 20 real advances in August 2026, 16 changed 33% to 100%; the other four, Icy Veins on
    August 11, changed none, and would have waited for a person. A wrong label on a day when the list
    really moved still passes: 145 of 8,503 ordinary page readings changed that much.
  - The last 30 nightly and local data commits, replayed through both, gave no finding from a new check. None
    of the 444 commits that touched these files since July 3 had removed an opinion, a note or a bug.
  - *Archon's season move* needs its dates stamped before its letters. In the usual order the two-read rule
    held back every new letter, and the new season's label then stood over the old list.
  - *Not done:* one source's raid list saved as its Mythic+ list, and a bug closed with a post that does not
    exist, still pass both commands.
- **2026-12-25: the nightly digest says first whether anybody must act** (audit F3 and F4, owner
  go-ahead). It opened with commit hashes and mixed a new fault into about 14 sources that never
  answer at night. The first line is now "Needs you: nothing." or the names: a source that
  succeeded in the manifest of the last delivered digest and did not in this one, and what the
  run left for a person, read from words such as "for a human", "owner action" or
  "review-required". Replayed on the 90 runs to 2026-12-25: 51 said nothing, and every note it picked
  up was a real request. Known limits: Bloodmallet and SimulationCraft go to `partial` when a
  publisher simply has no newer run, and that is named too; a source still down the next night is
  only in the last line. Warcraft Logs rows that landed with a bad cut or two are not named since 2026-12-26: the
  first real digest opened with one (318 of 320 landed), and in 95 runs all six such nights asked for nobody. Every new take and meta note is printed (the limits were 12 and 8). Hashes,
  desktop commit titles and the failed sources come last. In `nightly.yml` the deploy start gets three
  tries and still ends red; the failed-publish comment uses the quiet reporter and prints the failing
  tests' names before its last 60 lines, because a failed match on a page is longer than that, with
  lines cut at 600 characters, because one planted failure printed 210 KB and GitHub refuses a comment
  over 64 KB; the rescue prompt keeps the first pass's `runNotes`; the sentence telling the runner to
  use yt-dlp is gone. The digest itself is cut at 65,000 characters since 2026-12-26 and names the command
  that prints all of it: a refused digest moves no receipt, so the next one would have covered more days
  still, and the mail would have stopped for good.
- **2026-12-25: how good the forecast was, and how 12.2 will be judged** (owner request, from that day's audit).
  No weight or letter changed.
  - *The simplest guess.* A for every spec matched 43 of 80 in 12.1, where our forecast matched 41 and the old
    tiers 27, and no page said so. The report and the home page now do. Its rule is fixed before the 12.2 grades:
    the main letter most common among our own live grades on the day of the freeze, and the better one on a tie.
    Counted with plus grades, B was the most common on 12.1's day. The average miss is folded on
    the report: ours .69 steps, one letter .81, old tiers 1.23.
  - *The rule for the 12.2 grades* is in step 26 of `docs/s3-flip-runbook.md`, and the report card applies it. Damage
    specs decide, order first, then the average miss. A gap under .20 is a tie and keeps v18. The size comes from
    redrawing the damage specs of 12.1's seven replayed dates 3,000 times: the gap between v18 and each
    other model moved by ±.20 in order and ±.17 steps on average (±.10 in order on the freeze day). On that day the
    models stood only .00 to .12 apart, so a tie is likely, and three earlier forecasts are graded as a side check.
  - *Saved from now on:* `typical`, the chance of S or A with no evidence, beside each printed chance. It never counts as
    movement and is never added to an older file. The report shows how the chances did once a graded forecast saved them.
  - *Checked* with a freeze and both grades in a throwaway clone, and with the season switch rehearsal.
- **2026-12-25: three wrong 12.2 labels** (audit B2 to B4, owner go-ahead).
  - *A smaller saving is a nerf.* "The cooldown granted to Dancing Rune Weapon reduced to 1 second (was
    2 seconds)" read as a shorter cooldown, a buff, and it was Blood Death Knight's only vote, so its
    arrow pointed up. The reader now treats a cooldown or cost reduction, recovery, grant or refund as an
    effect. 2 of 661 stored lines read differently: that one, and a Survival line of 2026-07-21 (nerf to
    mixed: it also speeds up a cooldown). No published letter moved. The unpublished v15 and v16 drop
    Blood from 95 to 87 in raid and from 100 to 94 in Mythic+. `PROJECTION_VERSION` stays 18.
  - *Compare prints a writeup's verdict only when the arrow comes from it*, as Compare all did, and says
    what the arrow rests on. It had shown "Negative ↗ improving" where later tuning overtook a writeup.
  - *The next season's set box splits a line at every bonus it names.* The rest of a line used to go under
    the first bonus, and "Set Bonuses" lines went nowhere. A change to both, or to the set in general, has
    its own row. An edit runs on while the next change is about the set ("it", the set, an effect the set
    created, or no new name, as in "damage reduced by 5%"). A name that the live set or other notes also
    use is the class's own spell and ends it. 15 specs' boxes changed. Every line that mentions a set now
    travels with the page's first data.
- **2026-12-25: a link to one spec lands on it** (audit 2026-12-25, owner go-ahead). The page scrolled smoothly
  to where the row was, and then the page start, the opening drawer and the fonts moved the row. Every
  opening of one spec now goes through `landOn`: it waits until the page shows, opens the drawer at once,
  goes there without sliding, and looks again when the fonts and late text are in and after two seconds.
  It stops as soon as the reader scrolls, taps or types (`readerActs`, counted from the head script);
  a click without a pointer, which is all a screen reader sends, counts too.
  Measured on local builds, a fresh browser per load, 1440x900 and 375x812 together, name on screen:
  - Live, forecast and spec page links: Chromium 54 of 54 before and after, Firefox 0 of 54, WebKit 20 of
    54, now all 54 in both. Jumps out of Compare all: 12 of 18 in Chromium and Firefox, 18 in WebKit, now 18.
  - A link followed in a tab already scrolled: 1, 0 and 4 of 12, now 12 in all three. The page loads
    again there, and the browser put its old scroll back over the jump, so that load turns scroll
    restoration off for two seconds. A reload with a card open therefore goes to that card's top.
  The row now sits just below what is pinned to the top, not in the middle of the window. A NEW badge
  still slides, because its card is already on screen.
- **2026-12-25: creator opinions on the home page** (audit 2026-12-25, owner go-ahead).
  - *What.* A card lists opinions and meta reads newest first. `src/opinions.mjs` splits the saved
    `patchContext` at build time: the patch and the video beside the name and date, the rest in a fold.
    Clauses about our own record (what replaced what, who is registered) are not in the page. New ones go
    in `bookkeeping`, which `publicationPayload` drops. A preview of a patch now live says "written before
    12.1.5 shipped", dated by the hotfix threads in `OFFICIAL_NOTE_SOURCES`. The footer says "short
    summaries" instead of "quoted", and promises a link rather than one to the moment, because six opinions
    link to a page or a whole video.
  - *Why.* 35 of 40 cards opened with their oldest opinion, and the notes were often longer than the opinion.
  - *Trimmed.* Live opinions from before the season opened stay in the data, and the card counts them. Each
    spec keeps its newest live one in each list. 71 of 290 takes and 42 of 221 meta reads left the page; all
    133 on 12.2 stay. The home page went from 352.5 to 324.1 KiB compressed. Every other page is unchanged.
  - *Checked.* All 239 different contexts were read through the rule by eye, twice. A clause goes only when it
    has the whole form of one of our remarks. A first version matched single words ("recorded", "registered",
    "out of scope") and would have lost "Recorded only a day after the build". So a remark in new words shows
    up in the fold: add its whole form to `BOOKKEEPING`, never a bare word.
  - *Not used:* `PHASES.livePatch` for the release date. It is display only, and a test holds it to that.
  - *Held by* `test/opinions.test.mjs` and the "creator opinions" invariants.
- **2026-12-25: movement lines say what caused them, and search knows short names** (owner approved,
  findings B5, B6 and E1 of that day's audit). Display only: no score, weight or letter changed.
  - *"Biggest movers" counts what the coming patch's evidence did.* It counted every letter change that
    evidence pointed the same way as: 29 specs on 12-25, 9 of which had their letter without it. Now a
    cell is listed only when taking the evidence's points away changes its letter, and those points are
    printed and sorted: 20 specs. A frozen record still shows the gap to live.
  - *The lists behind a change are named* (`listsBehind` in `src/grade-context.mjs`), on the role pages
    and in "What changed". From 12-18 to 12-25 all 14 raid moves among damage specs came from Archon's
    list. It replays both saved days, so a day it cannot prove is never explained. It never says
    "regraded": a list that moves its letters may be right about the specs.
  - *One list of short names* serves the search, the Ladder and Compare all. A short name is a whole
    word and means exactly its specs, so "demo" alone no longer finds Demon Hunters.
    Unclear ones ("bear", "cat") were left out.
- **2026-12-25: four fixes to the spec and role pages** (owner go-ahead on that day's audit).
  - *Forecast links.* The role pages never named the open patch, and a spec page's words "See the 12.2
    PTR forecast" were plain text. Both now link to the forecast view (`&role=`, `&spec=`) while a cycle
    is open, launch label included. A link and no letters: these pages stay about the live season.
  - *Method's raid list* was described as a race-to-world-first judgement. Its own page is dated August
    10 and says it was written from raid testing on the PTR. The text says so now, and "Without Method, …"
    opens with that reason, worked out from the list's own date and `PHASES.liveSince`. The list still
    counts. The source's `summary` and `methodology` name August 10 by hand, and a nightly may not edit
    them: when Method dates a newer raid list, change both in a pull request.
  - *Live updates* showed the newest entry and the newest hotfix, so a small bug fix hid the last real
    change on 16 of 40 pages. They now show the newest change and the newest hotfix (`isTuningLine`). It
    asks less than the outlook's reader: "reduced to 30 seconds (was 1 minute)", "absorb +25%" and a
    redesigned talent give that reader no direction and are still changes. "Damage buff can now be
    tracked" is not one. It is for display only; no forecast input moved.
  - *No Compare boxes in the role tables on a phone* (560px and narrower). At 375px the DPS raid table
    went from 3,111 to 1,681px and its rows from 107–126 to 60–61px. Spec pages keep theirs.
- **2026-12-25: what is known about 12.2, and the forecast through launch week** (owner order that day).
  - *The section under the grid* is headed "12.2 tier list: our Season 3 forecast". It names the best three of
    each role in the forecast view's own order (level scores go by the live score), dates its data, and gives
    Blizzard's likely release date, the dungeons and the raid. Five patch names and three spreads were empty in
    the script-free text, and the build now fills them.
  - *One date.* `NEXT_PATCH` (`src/normalize.mjs`) feeds that sentence and `live-patch-label`, armed for
    2027-02-16. `PHASE_FLIP_DUE` moved to 2027-02-25: Season 2 opened seven days after its patch, plus two.
  - *Launch week.* The launch label removed the title's "12.2", the section and the chip's link, and the column
    kept moving until the switch. All of it now stays, with the letters saved before release and their date.
    With the live key ratings turned upside down after a freeze, 17 of 80 computed letters moved, and the grid,
    section, Compare all and cards still showed the 80 saved ones. The era views, the gap to live and the live
    grades work as on the PTR until the switch (`FC_SWITCHED`).
  - *The phone chip* says "12.2 forecast". In its old face it wrapped the bar at 390, 380, 350, 340 and 320px,
    and at 760px in Chromium; the text face keeps it on one line. Page weight: 352.5 to 353.0 KiB gzipped.
- **2026-12-25: the 40 Season 3 tier sets are written, and none is reviewed** (owner go-ahead on that day's
  audit). `docs/s3-tier-sets.json` holds each set as the test server stood on December 22. One agent folded
  Blizzard's later changes into the first text, and a second rebuilt every set from the posts alone.
  - *`written` is not `reviewed`.* An agent may date `written`; the season switch still refuses a set until a
    person dates `reviewed`. A new draft keeps the wording and adds only later notes behind it.
  - *`open` holds a question the notes cannot answer.* Three sets have one (Guardian Druid, Marksmanship
    Hunter, Elemental Shaman): only the tooltip in the game settles them, and `--check` refuses a review
    while a question stands.
  - *Left out:* changes such as "damage increased by 15%" where no note states the amount they start from.
  - The draft tool dropped what a line says about the set before it names a bonus (Survival, December 22).
- **2026-12-26: the patch feed and the creator links stop printing our own log** (`src/opinions.mjs`). The page
  held 98,024 characters of feed labels, and 15,754 of them said what the entries are. The rest was how each
  post was read and logged, shown as hover text. The page now prints a label's first sentence, and a
  creator's `latest` up to "— distilled". The stored records are unchanged. The home page fell by another
  25 KiB gzipped.
- **2026-12-26: what the final review of that work changed.** Five reviewers read the combined change before the
  merge, and what they proved was fixed.
  - *Our own notes in a creator's name, credential, mark or newest video:* the check reads only the part of
    `latest` that the page prints, and says where a note belongs. As first written it could refuse a normal
    night, and its message told the nightly to edit a field that Gate 0 locks.
  - *A page that names Season 3 over a list from before the cycle* gives no letters (`checkPage` in
    `src/tier-pages.mjs`). A publisher can change a heading months before the list behind it.
  - *A moved page address* is named in the report. The guide had the run correct it, and both gates refuse that.
  - *A line that edits the new set and changes something else* counts in both parts of a card's opening line.
    Eleven specs hid a real change, "All damage reduced by 10%" for Havoc among them.
  - *Before the new season*, the forecast report says when each check comes. In launch week it would have said
    that the launch had not happened.
  - *On the first day of a season* the Ladder opens on a metric that has numbers and calls an empty board
    "Awaiting collection", not "Collection failed". The strip above the grid says that the season's baseline is
    new. It said "0 tier moves" whenever any spec had fresh info, which on that day is always.
  - *A card opened near the end of the grid* stays where it was clicked. In Chrome the page moved 1,300 to
    4,600px past it: 12 of 40 specs on a desktop, most healers and every tank, and likewise a link to one of
    them whose notes came late. Chrome holds the first element it finds in the page's own order, and three
    sections come before the grid there but stand below it. They may no longer hold the page
    (`overflow-anchor`). An unsteady browser test on GitHub led to it.
  - *The day an outlet moves to the next season.* Two guides and two scripts told every run to run
    `node src/freeze-season.mjs`. A nightly whose agent does so is refused at publish. The desktop run's
    browser lane never named it, so its gate would have read a mass movement and undone the read, day after day.
  - *A late forecast freeze* takes the date of the commit it is made from, and a date after the release is
    refused, because the page calls that day "before release".
  - *Compare all on a phone, on a day without Warcraft Logs:* the notice in one cell made every row twice as tall,
    and a phone on its side showed no whole row.
  - *Two tests would have failed on ordinary nights*: one while a list moves to the next season a page at a time,
    one as soon as a Restoration Druid had a new opinion (it opened the Shaman's card).
  - *Step 11 of the switch runbook* now names the tests and texts that the new hotfix topic changes.
- **2026-12-26: the season switch keeps `data/wcl-coverage.json`.** The runbook deleted it, for the next
  collection to write again. A nightly's publish takes in only files the repository already holds, so every
  night after the switch would have been refused. The switch now writes an empty receipt
  (`node src/wcl-coverage.mjs --start`), the rehearsal does the same, and a test fails if the file is missing.
- **2026-12-28: captions are read from the video's own English track** (owner request).
  - *Why.* The caption script asked for the automatic track `en`. On a video YouTube has dubbed, yt-dlp
    lists every dub's captions under that name too, translated back into English, and downloads the last
    one. Four videos are known to have been read that way since September, two of them behind eight live
    reads. All eight refused videos that were measured would have been translations as well.
  - *What.* `src/fetch-captions.mjs` first reads the track list, which costs no caption request. Then it
    takes the creator's own English subtitles, else `en-orig`, else `en` when nothing translated it. A
    video with only a translation is named and nothing is saved. A file the browser lane saved is judged
    by how its lines break, and the nightly's summary names such a transcript under `notOriginal`.
  - *Checked live* with two caption requests the owner allowed, 1NlIHBC-gh8 and yYMvIw1Arn8. Both landed at
    the first try, and all eight reads hold up against the original words, so none was changed. The
    measurements are in watch-creators' `reference/captions.md`, the last section.
- **2026-12-25: where that day's audit went** (`docs/audit-2026-12-25.md`). The owner approved its list, its own
  pick for every open decision, and doing all of it at once instead of on the dates it proposed. Eleven parts
  were built apart, and a second agent tried to break each one. The evidence quotes private visit and search
  figures and stays out of this public repository.
- **2026-12-28: a waiting Archon letter is confirmed only by new data.** The two-read rule compared UTC days.
  That day a run started by hand at 4:42 pm Pacific read Archon again at 00:47 UTC, on the next UTC day, nine
  hours after the morning run. Every raid and M+ value and parse count was the same, and four letters would
  have been confirmed by the numbers that raised them (Devourer and Arms S to A, Holy Paladin and Discipline
  B to C). The run left the letters out by hand.
  - *The rule now.* `archon-capture.mjs` puts a `cut` on each letter row: a hash of every value and parse count
    on that page. The waiting letter keeps the `cut` it was first seen in, and a later day's read confirms it
    only with another one. The same data read again changes nothing: the letter waits on, with its first date.
    A page whose table has an unreadable number or a missing spec gives no `cut`, so it confirms nothing (review
    of the pull request: the letters still pass there, and a damaged table would have looked like new data).
  - *Why not compare with the stored numbers,* as the checker's "unchanged" line does. Letters and numbers are
    refused apart: a DPS page with a spec missing refuses the tanks' numbers but not their letters. The stored
    numbers are then older than the waiting letter, and the same data read twice would look new.
  - *Why not `lastUpdated`:* it is a page date and moves without new data (2026-12-24, all nine pages).
  - *What it costs.* From December 21 to 28 all seven morning reads after the first found new data on all six
    letter pages, so none of the 31 letters confirmed by then would have waited longer. A letter already
    waiting without a `cut` takes one from the next read and is confirmed by the one after.
  - *The gates are unchanged.* Archon is blocked in the nightly, so its letters must equal the last commit
    there. `gates:local` compares stored letters and cannot see how one was confirmed, so the merge holds the rule.
- **2026-12-28: `npm run test:quiet` splits the slowest test files** (owner order that day, `src/run-tests.mjs`).
  `node --test` runs files side by side but the tests in a file one by one, so `ui-invariants` set the time.
  - *Measured* one after the other on the owner's PC (16 logical cores, nothing else running): 146 s plain, 72 s
    split. Firefox took 111 s, WebKit 79 s. Memory in use rose by 4.2 GB at most (Firefox 7.2 GB). Each engine
    ran the same tests as the plain run, subtests included, with the same outcomes.
  - *More would not help.* The processor is the limit for all but the last seconds. Fifteen processes took as long
    as eleven and twice the memory; starting other long files early saved two seconds.
  - *After `ui-invariants` the slowest was `landing-ui`* (79 s by itself for 7 tests), then `validate` (55 s).
    Both are split too. Two of the `landing-ui` tests came from a loop, which a name list cannot take apart, so
    they are declared by name now.
  - *The last part is told what to skip*, not what to run, so a new or generated name can never be left out. A
    negative lookahead in `--test-name-pattern` did not work for that: it ran the other parts' tests again.
  - *Nothing else changed.* `npm test`, CI, the deploy and the nightly run plain `node --test`, and so does this
    command with an argument, in CI or without Playwright.
- **2026-12-29 · Simpler rankings (PR #221).** The row chart tracked live consensus even when the letters
  were forecasts. It and the live fight profile now stay in spec details. As on Forever, a role
  heading identifies the group once. This only changes presentation.
  - *What left the forecast rows:* the trend chart, the fight profile, the chance of S or A, the "Changes"
    column with its ▲▼, and the confidence of every single grade. The chances are on each spec's card and
    in Compare all.
  - *The live grade stays beside each forecast grade.* On this snapshot 55 of 80 letters differed from the
    live one, and the PR's first version no longer said so. "Changes" compared today's forecast with our own
    of December 27: Augmentation showed a red "Raid A+→A" while live was B, so the forecast was up, and Arms
    fell from S in both brackets and showed nothing. Our own day-to-day moves stay in "What changed", with
    their date.
  - *"up from" and "down from" are for the patch's own evidence only*, 26 grades on 20 specs that day. The
    rest of a gap can be our model starting at the role's average, which is not news from the patch. The rule
    is the one "Biggest movers" had since 2026-12-25, now one function (`evidenceMove`), so the two agree.
    A saved forecast's rows say plain "live B" in launch week: the live grade can still move after the save,
    and that is no news in the record.
  - *Confidence is said once per role*, because it barely varies inside one: 26 of 27 DPS were low in both
    brackets, all 7 healers low and medium, all 6 tanks medium in M+. A grade that differs says so itself,
    five that day. A tie takes the weaker level. A grade on live results alone is marked even when it is the
    most common: with "Raid live only" as the tank heading, the two better supported tanks carried "low
    confidence" and read as the doubtful ones. By class and Rank all mix the roles, so they keep the column:
    one label when both brackets agree, one for each otherwise.
  - *The caveat's claim is back in plain sight.* The first version put "not settled fact" and "not a source"
    behind "How it works". Only the explanation folds now. The legend defines each level, which until then was
    in `title` text alone, and phones have none.
  - *The sticky stack measures the tallest role heading.* It read the first one only, and the confidence text
    can wrap in one role and not in another.
  - The forecast drawer pairs each chance with its baseline and shows the live grade until the season switch.
    Its inputs expand on demand. Compare all still shows per-bracket odds and dots.
- **2026-12-29 · Ranking notes and forecast explanations (follow-up to PR #221).**
  - At 900px, Consensus cut off 11 of 26 notes by role and all 26 by class or rank. The last
    grade was only available on hover. Notes now wrap with each outlet beside its grade. The
    two views with a Role column give Notes more room on wide screens.
  - The legend explains why the tank Raid heading can say "low" even when four of six grades
    use live results alone. Those grades set the heading only when every read in that bracket
    relies on live results alone.
  - "How it works" explains when patch evidence earns a green or red comparison. Saved
    forecasts have no such comparisons, so the explanation stays out of their wording.
- **2026-12-29 · Every site's letter in the row, one patch switch and a short card (owner request).** The owner
  was still confused by the forecast, "especially when looking at the table and then the compare all section",
  and found the Forever tracker easier to read because its table shows what each source says. Two decisions
  were put to them with mockups: letters in every row (chosen over a two-line row and over letters in the card
  only), and one patch switch in place of three controls. This reopens "New comparison features and a new card
  design for phones" on the audit of December 25's "Leave alone" list.
  - *What confused.* The table and Compare all described different things under the same words. Compare all
    opened on raid alone with the roles mixed, so its top specs were not the table's; it put the live average,
    the forecast and an outlook arrow side by side, and in about a quarter of the cells the arrow pointed away
    from the estimate, which never read it. In the table a site's letters needed a menu, one site at a time.
    Three controls picked a patch (View, Era and the gold chip), and two of them could disagree: 12.2 cards
    under 12.1 letters.
  - *A column a site.* The letters come from the votes the average counted (`perSource`), so a column cannot
    show a letter the average left out. A list that has moved to the next season has no column. The dates moved
    into the role headings, since a site can update its healers and leave its tanks. With every letter in
    view, the ± mark and the Notes column said nothing new, and both went. `spreadThreshold` stays in the data.
  - *Raid / M+ / Both.* Ten letters a row is the densest this table has been. One tap cuts it to five, which is
    Forever's table.
  - *The forecast row is three plain columns:* today, our estimate, and what the coming patch's evidence did.
    "live B" and "up from B" inside one cell became a column and a mark. Our letters are dashed everywhere, so
    none passes for a published one. "Tied 5th of 24" replaced nothing: the places creators gave were only in
    their notes. Equal places are stored as their middle, and are printed as the tie they are.
  - *Who has not ranked it.* The forecast names the sites with no list for the coming patch. The switch that
    leaves out outdated lists leaves out creators' rankings older than a spec's latest tuning there. The
    estimate itself does not change: it already counts such a read for half.
  - *The short card.* The older card opened on a column of folded sections. The estimate is now a sum (average for the role,
    then each kind of evidence, then the total), which adds up exactly because the model reports whole points.
    Blizzard's buffs and nerfs are counted there with the reason the estimate does not read them, said only
    where the two point apart.
  - *Compare all* is the same table with more columns. "Change" calls a letter up or down only where the
    patch's evidence moved it. The outlook column went; the arrow is still in the side-by-side comparison, and
    says that our estimate doesn't read it. Confidence is in words, not dots.
  - *The gold chip went* while a cycle is open: the switch names both patches. Without scripts the served
    table's caption leads to the forecast's letters. Old links keep their meaning (`applyHash`).
  - *Found by the review:* cards still told the reader to press "Both", which had become the raid and M+
    switch; an old Compare all link opened both rankings instead of raid; a Ladder bar opened a forecast card
    without the number it came from; and a site already on the next season would have shown its new list's
    date over its final letters. Each has a test.
  - *Found by the new tests:* a card's row moved 3px as it opened, because the closed drawer took a share of
    the row's minimum height; the confidence line covered 6px of the role page's link on phones; and at
    1060px the forecast table was 22px wider than its frame.
- **2026-12-30 · Murlok's new address (owner request).** Murlok's v4 redesign of 2026-12-27 moved its spec
  rankings from `/meta/<role>/m+` to `/rankings/specs/<role>/m+` and changed the markup, so four nights
  got a 404 and held the 12-26 numbers, as designed. The reader, the registry and the footer link moved
  together, with new recorded pages for the tests. The page now says it averages "up to 50" active players
  and adjusts small samples, so the number was checked before it was trusted: for ten specs the score is
  the plain mean of the 50 players Murlok lists, rounded down. The series name stays. The reader now also
  refuses the page if it stops describing that average.
- **2026-12-31 · "Ranked by others" reads whole rankings (owner request).** The owner asked who counts there and
  whether more people were available. The column read the places stored on takes (`listPlace`), and that hid
  rankings already on file, in three ways.
  - *What was wrong.* AutomaticJak's raid healer list of 12-25 landed a day before takes carried a place, so the
    page said "Nobody has ranked raid for 12.2 yet". Sha ranked all six tanks and the page showed one: four are
    outside Sha's registered scope, and the sixth left when a remark of 12-30 superseded that one take. The same
    remark was all the run kept of a new tank list in that video. And the line counted stored places as if they
    were all a person had ranked.
  - *Why the saved rankings.* `data/creator-predictions.json` already keeps every ranking whole, for grading.
    Adding places to old takes was the other way, and it would have failed: validation ties a take's word to its
    place, AutomaticJak's Mistweaver is saved as `buff` at a middle place, and changing the word moves the forecast.
  - *Who counts:* a ranking of at least half a role, by someone we follow for that role. Registration for one of its
    specs is enough, because a place means nothing without the rest of the list. Kiratank also ranked the damage
    specs on 12-28. The owner left that list out: Kiratank is followed for tanks, and built it beside the test logs
    that the forecast already reads. Sha's damage list of 12-30 stays out by the same rule. Andybrew's tank list of
    12-07 was never saved as a ranking. Awoo ranked all six tanks on 12-08, but our panel holds five: Brewmaster
    was outside Awoo's registered specs, so the panel names its specs in `scope.keys` and is not shown. Both are
    from before the December 22 tuning and the creators' own later reads, so neither was added.
  - *What the review of the change found.* Kiratank's edited video of 12-29 had takes but no panel, so the column
    fell back to the 12-28 stream: it has a panel now, and `land-creators.mjs` and `audit:creators` name such a
    list. A refresh that deletes a saved place fails the kept-records gate, as a deleted take does. A creator who
    writes an outlet's list stands aside only in the roles that list has letters for. After the freeze the page
    speaks of the day the forecast was saved, because later rankings are not shown beside it.
  - *Words.* "Nobody has ranked" became "We have no … ranking of", role by role, because we know only what we hold.
    "Not ranked yet" became "not placed yet": Petko ranked the damage specs and held three of them back. The line also says
    who is listed, since most of the 38 creators with an opinion on 12.2 speak for one class and give no order. The
    estimate reads those opinions and the listed creators' too.
  - No letter, score or forecast changed. Older text here that calls `listPlace` the source of the column is superseded.
- **2027-01-01 · Who the creator registry credits and follows (owner approved).** The owner asked for a review of a
  comparison between the registry and 120 guide bylines. Every byline named here was read on its own page that day.
  - *Wrong credits.* Guides change hands, and no run reads a byline again. Five people were credited with a guide that
    someone else writes now: Bicepspump (Icy Veins' Unholy guide is Taeznak's), Gamz (Wowhead's Balance guide is
    chickenxd's, Method's is still Gamz's), Eleem (Icy Veins' Outlaw guide is Seliathan's, Subtlety is Eleem's), Hype
    (Method's Havoc guide is Seqq's, Devourer is Nintern's) and Jensen (Method's Destruction guide is Omnithic's).
    Hype and Jensen left the registry: written-only, with no opinion, ranking or other record on file. Hype still
    raids for Method, so only the guide credit was wrong.
  - *Two channels are followed now:* Khaelt for all three Mage specs and chickenxd for Balance. The Khaelt video that
    was proposed (12-18) is older than the tuning of 12-22, but two streams of 12-29 judge all three specs after it.
    Fire is in the entry because of them, since Method's Fire guide is Tamir's. chickenxd was proposed as a written
    source and turned out to have a channel with a 12.2 Balance review.
  - *Three written names* took over the guides above: Seqq, Omnithic and Seliathan. Five more guide authors (Dorovon,
    Kuni, Guiltyas, Weber, Loozy) and Preheat under Evoker were left out (owner decision). No run opens a written
    guide, so such a name closes no gap, and each one is another credit to keep right.
  - *What the registry is not measured by.* The comparison counted how many of its own picks were registered. Adding
    all of them closed none of the 30 gaps `npm run coverage` showed that day. A gap closes when somebody we
    follow judges the spec after its latest tuning.
  - *Looked at and left alone:* Dratnos and Tactyks for more tank specs (Brewmaster and Protection Warrior had their
    three raid voices), Sam and Reholy as they are, BOND (only WoW: Forever videos) and Waves (none since September).
  - *Links.* Twelve entries of five people opened one old video or document, and open the channel now.
  - No letter, score or forecast changed.
- **2027-01-01 · A list that one person writes names that person (owner decision).** Since v18 a page's `author` has
  made the forecast count a list and its writer's own videos as one person, but only Icy Veins' M+ pages had the field.
  Ten more pages have it now: Icy Veins' raid lists (Petko for damage, Seksi for healers, Panthea for tanks), all six of
  Wowhead's (Dratnos for raid damage and raid tanks, Voulk for raid healers, Tettles, AutomaticJak and YoDaTV for M+)
  and Method's M+ list (Tactyks). Each byline was read on its page that day.
  - *The rule it replaces.* On 2026-10-06 the owner decided that a Wowhead list counts as the site's, not its writer's.
    That was about takes, before the forecast could tell the two apart. It still holds for takes: Wowhead's writers are
    logged and shown in every bracket. Only the forecast now counts each of them once.
  - *When it acts.* Not until a list moves to the next season, and then by itself, because the season label a refresh
    stores is what makes a list a next-season list. No live letter ever reads the field.
  - *What it will change*, tried on that day's data with the lists moved to Season 3 and their letters kept:

    | Lists on Season 3 | Scores that change | Letters | Confidence |
    |---|---|---|---|
    | none (that day) | 0 | 0 | 0 |
    | Icy Veins' raid lists | 12 | 1 | 0 |
    | Wowhead's | 9 | 3 | 2 |
    | every list with a named writer | 22 | 2 | 2 |

    No score moved by more than 3 points. Five of the six M+ tank panels are left with exactly three voices, the fewest
    that count, so one specialist fewer drops such a panel. In "Ranked by others" YoDaTV's own M+ tank ranking gives way
    to Wowhead's letters that day.
  - *Not a gain in accuracy.* v18 was replayed on the files of the day 12.1 was frozen, when Wowhead's lists had already
    moved. With and without Wowhead's six names it matched 51 of 80 main letters on September 15, and the order of the
    specs was as good (.781 against .782). The reason is that one person should not be counted as two.
  - *Left without a name:* Method's raid list, which the page credits to its raiders together, and Archon's, which are
    statistics.
  - *What can go wrong.* No script reads a byline. Step 6 of `docs/s3-flip-runbook.md` and the refresh-tiers skill have it
    compared on the day a list moves.
  - No letter, score or forecast changed.
- **2027-01-01 · The dates over the sites' columns keep their distance (owner approved).** The switch rehearsal failed the
  layout test on a day when a moved list read "final Jan 2". Each date had a band of window widths, 20 to 30px wide
  between 840 and 960px, where it just fitted its column and stood against the next one, and two lists that give no
  date ("read Dec 30") would have overlapped on any wide window. A date now has 2px of room on each side and wraps at every width.
  The headings keep their height. The layout test plants such dates, so it no longer depends on the day it runs.

---

# Midnight Spec Tracker — Season 2 live, Season 3 on the PTR

The [Retail tracker](https://wowspectracker.com/) compares WoW Midnight specs.
The [daily checklist](#daily-checklist) covers routine work. Dated sections below
record earlier releases and decisions.

`src/build.mjs` combines the saved data with `src/template.html` and
`src/tracker-disclosures.js`. The interactive page (`dist/index.html`) works
offline. The build also writes spec and role pages, the forecast report and
season archives. A push to `master` deploys the site through GitHub Pages.

**The site has its own domain since 2026-12-07** (owner decision): `wowspectracker.com`,
registered at Porkbun, whose DNS holds an ALIAS on the root and a `www` CNAME, both to
`riles22.github.io`; the WoW: Forever tracker is `forever.wowspectracker.com` (a CNAME
there too). The domain is a Pages setting on each repo, not a `CNAME` file: a workflow-built
site ignores that file. The page is now served from the domain's root, so the icon links
are `/favicon-192.png` and `/apple-touch-icon.png` (they carried the old
`/wow-class-tracker/` project path) and every absolute address in the templates names the
domain. The old `riles22.github.io/wow-class-tracker/` address redirects here. Enforce
HTTPS must stay on: `src/verify-deployment.mjs` refuses a base URL that is not `https:`
and accepts no redirect, so a deploy verified against an `http://` page URL fails.

This file and `.claude/skills/*/SKILL.md` are the canonical operating instructions.
`AGENTS.md` and the seven tracked `.agents` skill adapters link here instead of
maintaining separate procedures. `npm run instructions:check` detects adapter
drift before both test commands; regenerate after discovery metadata changes with
`npm run instructions:sync`. Local credentials and scratch remain ignored.

**The 12.2 "Eclipse" PTR forecast cycle is OPEN (since 2026-12-03)**, the open commit of
`docs/122-ptr-cycle-runbook.md` (Phase 2; its owner decisions of 2026-12-01 are settled).
Eclipse is patch 12.2 and brings Season 3; Season 2 is still the live season, so
`liveSeason` "s2", `liveLabel` "12.1", `liveSince` and `livePatch` (12.1.7) do not move
until the Season 3 flip. `PHASES.ptr` is `{ marker: "12.2 PTR", label: "12.2 PTR", since:
"2026-12-03" }`: `since` is the creation date of Blizzard's first development-notes post,
"Midnight: Eclipse PTR Development Notes" (topic 2437748, the feed's `thread` key, post 1
at 2026-12-03T17:52Z). `patchName` is "Eclipse", so the chip reads "12.2 PTR — ECLIPSE"
and the stamp "PTR: 12.2". `SNAPSHOT_PHASE` is "12.2-ptr"; `PHASE_FLIP_DUE` is
"2027-02-16", for a 12.2 launch planned in mid-February (owner decision 2026-12-15; Season 3 itself has no date
yet). What the open changed:
- **The forecast column is live again**: v15 with D3 weights, with v13 computing as the unpublished
  shadow. The frozen 12.1 artifact stood down (`frozenForecastActive`), its banner with it;
  `forecast-report.html` keeps the 12.1 grades, and the "12.1 forecast: X of Y right" chip
  still links it. In the absence of evidence the forecast falls back to the live
  consensus at prior-only confidence. Use the cycle marker for creator takes
  and the date window for date-scoped inputs. Later tuning can retire a take.
- **The 12.1 writeups are archived** in `data/ptr-writeups/12.1.json`, keyed
  `Class|Spec` and immutable under Gate 0. The opening reset `spec.ptr` for
  12.2. New writeups require `asOf` on or after `PHASES.ptr.since`.
- **Eclipse PTR material is loggable**: ptr-watch logs each development-notes build as
  `kind: "build", realm: "ptr", patch: "12.2"` and PTR hotfix rounds as `kind: "hotfix",
  realm: "ptr", patch: "12.2"`; creator takes and meta notes framed "12.2 PTR — …" join the
  expert panel and the meta nudge. Live 12.1.7 tuning keeps `realm: "live"`. A 12.2 PTR
  set-bonus line owes the live Season 2 `spec.tierSet` nothing: the tier-set upkeep gate
  counts live-realm entries only while a cycle is open (the `spec.tierSet` bullet).
- **Still owner-reviewed edits, not agent work** (runbook Phase 3): WCL PTR collection
  (probe first, then a recipe commit and contract rows), an era-gated 12.2 tier list when
  an outlet publishes one, and the freeze, launch label and Season 3 flip, each with its
  own runbook once Blizzard dates the release.

**12.1.7 "Echoes of the Worldcore" is live (since 2026-12-01)** (Blizzard topic 2419657,
posted 2026-11-17), another in-season patch inside Season 2, not a new season or forecast
cycle. Its PTR notes (topic 2383391) carry no class tuning and no raid or dungeon change.
The chip read "12.1.7 — ECHOES OF THE WORLDCORE" through `PHASES.livePatch` and
`PHASES.patchName` (renamed from 12.1's "Curse of Ula'tek" in the launch commit, owner
decision 2026-11-30) until the 12.2 open, when it moved to the cycle. `livePatch` stays
12.1.7, so the label-flip heartbeat (`LABEL_FLIP_EXPECTED` 12.1.7, `LABEL_FLIP_DUE`
2026-12-01), which reads `livePatch` rather than the chip, is quiet. Live 12.1.7 notes and
hotfixes are logged per ptr-watch with `realm: "live"`. Everything 12.1.5 left in place
stays, the official-note sources and the pinned 12.1.5 WCL raid partition included, until
a reviewed after-launch change moves one. The first did: Blizzard opened a 12.1.7 hotfix
compilation on 2026-12-03 UTC (topic 2437078), configured as `live-hotfixes-1217` (`since`
2026-12-01) beside the two older ones. `docs/1217-launch-runbook.md` holds the owner
decisions of 2026-11-29 and the after-launch steps (a new hotfix thread, the WCL partition
parity trigger, the Bloodmallet hold).

**12.1.5 went live 2026-10-13**, the first mid-season patch inside Season 2. An in-season
patch never sets `PHASES.ptr` (only a forecast cycle does, as 12.2 now has), and
`liveSeason`, `liveLabel`, `LIVE_LEADERBOARDS`, the live S2 rankings and the frozen 12.1
forecast artifact keep their existing inputs through every in-season patch; archived PTR
observations retain their old scope. Its launch commit retired the 12.1.5 notes-only
preview (the `ptr-preview` official-notes source, topic 2344395, which ran from
2026-09-05): live notes and hotfixes are logged per ptr-watch with
`realm: "live"`, and the official-note ledger in `data/official-notes.json` tracks the
live hotfix compilations only: the 12.1 thread (topic 2336376, `live-hotfixes`), the
12.1.5 thread Blizzard opened on 2026-10-15 UTC (topic 2382684, `live-hotfixes-1215`,
added after launch per runbook Phase C1) and, since 2026-12-04, the 12.1.7 thread (topic
2437078, `live-hotfixes-1217`). `docs/1215-launch-runbook.md` holds the launch and
post-launch checklist, the WCL raid partition switch included. The 2026-09-05 preview
policy this replaces, and any older paragraph about waiting for 12.2, are history.

## Daily checklist

1. Check the [nightly run](.github/workflows/nightly.yml) and the desktop
   catch-up separately. On an up-to-date checkout with full history, run
   `node src/check-refresh.mjs --age`. Check whether a warning concerns a
   missed run, an overdue source or a page that needs a browser retry.
2. Run `npm run sources:check` and `npm run coverage` to inspect saved data.
   Keep gaps visible until credible evidence arrives. A quiet PTR day is normal.
3. For a requested refresh, follow [local-run](.claude/skills/local-run/SKILL.md)
   and its linked procedures. Only a full refresh rewrites the run manifest.
   Keep the original dates on unavailable sources.
4. For changes, run `npm run validate`, `npm run build`, then `npm run test:quiet`.
   Review the diff and named skips. After publication check both Pages verification
   and the separate [browser jobs](.github/workflows/ci.yml).

## Commands

- `npm test` — schema validation + unit tests + build smoke test
- `npm run test:quiet` runs the same suite with a compact report. Prefer it
  for interactive work. Read the names of skipped cases and the line saying
  whether UI invariants ran. Some tests require a particular season or data
  source. Browser tests need Playwright and a current build.
- `npm run build` generates the offline tracker and all companion pages.
- `npm run validate` — data checks only
- `npm run audit:creators` — creator/expert-layer audit (scope, firewall, supersession,
  discovery reachability). A REPORT, not a gate; `--strict` exits 1 on any HIGH finding.
- `npm run coverage` — the open cycle's gaps in spec writeups, set reviews and opinions,
  split by raid and M+ for opinions (`--json` for the lists as data). A REPORT, not a
  gate; between cycles it says the lane is dormant.
- `npm run serve` — preview `dist/` at http://localhost:8317 (serves every published
  page: `/` → index.html, `/forecast-report.html` → the forecast report card, `/s1.html` →
  the frozen Season-1 archive, plus `/robots.txt`, `/sitemap.xml`, `/favicon.ico` and `/og-card.png`;
  serve.mjs allowlists each by name, including `/roles/{dps,tank,healer}.html`, and serves `/specs/<name>.html` only for a file that
  is in `dist/specs/`; any other path under `/specs/` is a 404, with no index fallback)
- `npm run report-card` grades the frozen forecast against the first eligible
  snapshot at least 14 days after launch. For the 12.1 forecast the default
  uses September 1, 2026. Run `npm run report-card -- --settled 2026-09-15`
  for the 28-day comparison. Treat output marked DRIFT as a preview.
- `node src/check-refresh.mjs --manifest|--age` — refresh integrity gates (nightly
  publish contract / staleness heartbeat) against `data/required-sources.json`
- `npm run sources:check` — the heartbeat summary lists tier pages awaiting a
  desktop retry. A later verified page clears its own entry, even when the
  publisher has made no edits. The summary also shows which live letters would
  change if an overdue tier list were omitted. Add `-- --live` for an independent
  comparison of saved WoWMeta ratings and Bloodmallet charts with their publishers.
  Both modes are read-only and preserve the original data dates and grades.

After a data edit, rebuild before testing so the browser checks exercise the new
pages. Keep generated files in `dist/` synchronized through the build.

## Hard rules

1. **All game data is fetched live, never filled from model memory.** Midnight / 12.1
   postdates every model's training cutoff. Unfetchable → leave absent/null ("pending
   fetch" in the UI) rather than guessing.
2. **The 40-spec roster is Midnight-era and includes Demon Hunter · Devourer.** Do not
   "correct" it to a 39-spec pre-Midnight shape.
3. **Honest source typing.** Only `kind: "tier-list"` sources feed the letter-tier
   consensus. `kind: "metrics"` data (log medians, sim DPS, ratings ceilings) is displayed
   as numbers and NEVER converted to letter grades. Murlok's number is a *top-50 ceiling*
   (avg rating of each spec's best 50 players), not popularity, and must stay labeled so.
   Archon raid tiers come from its **throughput** tier list (not the default popularity
   grouping); Archon M+ tiers from its **score** tier list. A browser read takes them only
   through `src/archon-capture.mjs`, which selects both lists by metric name and refuses
   popularity, the raid pages' FIRST list (2026-10-27). On 2026-12-12 the verified 40-spec
   comparison restored **Mythic** throughput for raid letters (consensus v7).
   The ancillary Heroic rankings feed only Heroic numbers. Keep the two difficulties
   separate.
4. Keep `src/template.html` and `src/tracker-disclosures.js` presentation only.
   The latter owns forecast labels, input disclosures, retained ratings and
   the grade link. The build inlines it before inserting data and hashing
   the script for the Content Security Policy.
5. Data-changing workflows run **plan-first**: propose the diff, then apply. *(Interactive
   sessions only — the unattended nightly routine has no one to propose to; its
   substitute guardrails are the validation-gated merges, the test suite, the
   run-manifest completeness/honesty/anomaly gates (`src/check-refresh.mjs` vs
   `data/required-sources.json`), explicit path staging, rollback on failure, and the
   run report.)*
6. **Discord is read only through the `discord-scan` skill** (owner decision 2026-12-06,
   which replaced "Discord content is never fetched"): a local, signed-in browser read of
   the class servers in the designated Brave session, never the nightly, an API, a bot or a token.
   The owner accepted the account-flag risk. What it reads lands in three lanes and no other:
   the open cycle's `spec.ptr` writeups, creator takes from authors the server itself
   marks as experts (`discordMark`, below), and `data/known-bugs.json`. Posts are
   distilled, never transcribed; raw text stays in the session scratchpad; and a player
   the server does not mark is never named in the repo (a bug they reported is cited by
   server and channel). Nothing from Discord writes `ratings` or a consensus letter.
   Creator videos are opinion/analysis, not tier data.

**`SOURCES.md` is the canonical human-readable source inventory** — every source by
layer, with honesty rules and access etiquette. Keep it in sync when adding sources.

## Data model

### `data/specs.json` — array of 40 specs
```json
{
  "class": "Rogue", "spec": "Outlaw", "role": "DPS",
  "ratings": { "raid": { "icyveins": "A", "archon": "B" }, "mplus": { "...": "..." } },
  "metrics": [
    { "source": "warcraftlogs", "bracket": "raid", "name": "Median rDPS (Mythic, all bosses)",
      "value": 118000, "unit": "rDPS", "n": 25000, "asOf": "2026-07-01" }
  ],
  "fightProfile": { "source": "bloodmallet", "asOf": "2026-07-01",
                    "targets": { "1": 104255, "3": 197715, "8": 320000, "15": 543931 } },
  "ptr": null
}
```
- `ratings` keys are tier-list source ids; tiers must exist in that source's scale (null = unrated → "—").
  A source carrying `era: "ptr"` is stored here like any other but is **excluded from the
  consensus** (`consensusFor`) and hidden in the live-only view — see the sources.json
  section. Adding one does NOT bump `CONSENSUS_VERSION`: the live source set is unchanged,
  so no movement baseline is invalidated.
- `metrics` rows upsert by (source, bracket, name) — see `src/apply-metrics.mjs`. Each
  may carry `era: "live" | "ptr"`. Without an explicit era, the tracker infers
  PTR from the active `PHASES.ptr.marker` in the metric name and otherwise
  defaults to live. At build time every metric gets `rank`/`of` — its position within
  (role, bracket, name), #1 = highest value; all current metrics are higher-is-better
  (extend `metricRanks` in render.mjs with a direction flag before adding one that isn't).
  The UI's Era toggle (which filters verdicts, writeups, era-tagged metrics, creator takes and,
  with a cycle open, the drawer's feed lanes and live sections, across Both / the live
  baseline / the cycle's PTR, and in the PTR position also switches the tier columns to our
  forecast) is HIDDEN while `PHASES.ptr` is
  null, because there is no second era to toggle to; it was hidden from the 2026-08-18
  flip until the 12.2 open, and with the cycle open it is back, its PTR position labelled
  "12.2 PTR" from `PHASES.ptr.label`.
- `fightProfile.targets` maps target count → sim DPS (best build per count). The build
  derives ST/cleave/AoE labels (canonical counts 1/3/8; a spec missing a count gets a
  null label) as **within-role percentiles across DPS specs** (≥70th = strong, ≤30th =
  weak) plus a row tag (AoE-lean / ST-lean / All-round / Flexible / Low-sims; null when
  no canonical count is comparable). DPS specs only — healers/tanks have no sim basis.
- `ptrDummy` = real-player Dummy Dome logs (WCL zone 52): `{ source, asOf,
  targets: {"<count>": medianRDPS} }`, merged via apply-metrics.mjs `ptrdummy` key.
  A parallel **"Median raw DPS (12.1 PTR Dummy Dome, NT)"** metric series (plain
  `dps`, best-parse-per-player medians) WAS fetched AND merged by the deterministic
  `src/fetch-wcl.mjs` step through the 12.1 PTR cycle (frozen recipe, owner-approved
  2026-07-17; the zone-52/54/56 recipes retired at the 2026-08-18 flip — the stored rows
  are history now) — agents never wrote it, and it never substitutes for the rDPS series
  (honest source typing).
  The build computes a 0–100 composite + rank across target counts (`dummyDomeScores`
  in render.mjs, coverage-floored) — never hand-write score/rank/perCount.
- `ptr` is the per-spec writeup of the OPEN cycle: `{ verdict: "Positive|Mixed|Negative",
  theme, summary, changes[], set2, set4, watch, source|sourceLabel, asOf }`. It is ONE slot,
  so a new cycle archives the closed cycle's writeups before reusing it (owner decision 3,
  2026-12-01): the 12.1 writeups are in `data/ptr-writeups/12.1.json`, keyed "Class|Spec",
  append-only and Gate-0 immutable, and every `spec.ptr` was null at the 12.2 open. `asOf`
  is required on every writeup (the `UNDATED_WRITEUPS` grandfather list in validate.mjs has
  been empty since that commit), and only a writeup dated on or after `PHASES.ptr.since`
  counts toward the forecast. **Writeups are
  attributed distillations and auto-confirm on landing** (policy 2026-07-06: the owner
  defers to the cited theorycrafters — no review gate). The honesty lives in the
  mandatory provenance: every writeup MUST carry `source: <url>` (or
  `sourceLabel: "<who> — Discord"` for unlinkable posts); validation enforces it.
  Distill faithfully — the verdict is the SOURCE's read, never the distiller's own
  editorial call. The old `draft: true` flag is retired (treated as confirmed if ever
  encountered).
  **Creator takes ARE the writeup fallback — but as an aggregate, never promoted into
  `ptr.verdict`** (owner, 2026-08-03, superseding the 08-02 note that kept them out
  entirely: "we picked these experts for a reason: they are experts"). The distinction is
  the whole point. Writing one take's sentiment into `ptr.verdict` would hand a single
  YouTube video the full dated-verdict outlook shift — Feral has exactly one take — which
  is the "weakest evidence steers" inversion already rejected on the meta nudge. Instead
  `expertRead()` in render.mjs uses one vote per creator. PROJECTION_VERSION 15
  keeps D3 weights and the historical v13 comparison. The active model ignores
  writeups, takes and meta notes older than the latest recognized tuning for that
  spec in the current PTR cycle. Same-day reads remain eligible. Changing a DPS
  grade through specialist opinion requires three distinct non-abstaining voices
  for that bracket, including when there is no writeup. Tanks and healers need one.
  A review of the set alone goes in `spec.ptrSetReview` with `marker`, `asOf`, `source`,
  `author` and `summary`. It carries no verdict or score. The drawer displays only
  reviews matching the current cycle. Retire these slots with the cycle's writeups.
  **Coverage is computed, never written here** (owner decision 2026-12-07). `npm run
  coverage` (`src/coverage.mjs`) prints, for the open cycle, the specs with no writeup, no
  set review, no raid-scoped take and no M+-scoped take. The nightly digest carries those counts
  and the specs that moved that night. This file states no count, and
  `test/claude-md.test.mjs` fails if one is written back in. It used to hold two, pinned by
  that test against the data after the sentence had gone stale four times (once naming three
  raid gaps that were all closed while missing the open one). The pin could not tell a
  person from the nightly: the nightly ships `data/` and skill logs and never this file, so
  on 2026-12-07 the first night of the 12.2 cycle that gave a spec its first raid-scoped
  take (Fury Warrior, 24 to 23) failed publish Gate 1 on the pin, and nothing from that
  night was published. The agent had corrected the sentence on its own runner, so the
  refresh job passed and only publish failed. A count nobody keeps cannot go stale and
  cannot block a publish. Chasing a closed gap wastes a run and missing an open one is
  worse, so run the command before choosing which specs to chase.
  **BETWEEN CYCLES THE WHOLE LANE IS DORMANT, NOT UNDER-COVERED** (2026-08-19
  audit, E1): `expertRead` era-filters on `PHASES.ptr.marker`, so while `PHASES.ptr` is
  null (as from the 2026-08-18 flip to the 12.2 open) it returns null for every spec, and
  `npm run coverage` says the lane is dormant where a raw recomputation would list all 40
  specs as gaps. None of that is data loss (all takes stay intact in creator-takes.json).
  **The 12.2 cycle is open, so the lane is ARMED again**, keyed on "12.2 PTR". The 12.1
  takes stay in creator-takes.json under their own marker and do not count for 12.2, and
  both gap lists started the cycle at the whole roster: the open commit archived the 39 12.1
  writeups to `data/ptr-writeups/12.1.json` and cleared every `spec.ptr`. The cycle's first
  12.2 writeup is Holy Paladin's, from Clarius's Discord post (2026-12-06, verdict Mixed by
  owner decision, since the post gave no grade). The raid list is the one that matters,
  because raid is the bracket with the least PTR empirical evidence: in 12.1 it took until
  08-15 to close the last raid gap (Brewmaster Monk, a TANK, in the local drain `a97e260`),
  and tanks had no PTR raid signal of any other kind. (12.1 ended with a single spec lacking
  a writeup, Demonology Warlock, whose null was deliberate since its source reported no
  changes, and with no raid gap.) Since v8 the PROJECTION's
  read is **bracket-scoped** (an explicit `bracket: "raid"|"mplus"|"both"` on the take wins;
  else the patchContext text decides via the same regexes as the meta nudge; naming neither
  → both) — a creator's M+ tier-list read no longer moves raid forecasts. The whole-spec
  outlook ARROW stays unscoped. Take `sentiment` (buff|nerf|neutral|mixed), `patchContext`
  and `date` are validation-enforced model inputs. Since v9 a **quorum panel**
  (≥`EXPERT_QUORUM` = 3 shrunk creators) may move a projection letter by ONE band —
  disclosed in the basis — while smaller panels stay within-tier. **Do not** hand-write a
  `ptr` writeup from a creator take to "fill the gap" — the model already reads them, and
  a fabricated writeup would double-count.

### Computed at build time (never hand-written)
- **Movement (▲▼)**: `build` compares consensus tiers + metric ranks + the Dummy Dome
  composite rank against the movement baseline — the most recent `data/history/*.json`
  snapshot that DIFFERS from the current state (`pickBaseline` in render.mjs skips
  post-refresh snapshots identical to now, so CI rebuilds show real movement). **Every
  refresh that changed data ends with `node src/snapshot.mjs`.** Zero movement means
  nothing actually moved since the last change — that's honest, not broken.
- **12.1 outlook (↗→↘)**: from the spec's `ptr.verdict` when present (writeups
  auto-confirm — see the ptr bullet), else the balance of buff/nerf tuning lines classified by
  `classifyHighlight` (render.mjs — resource-aware: "cooldown reduced" is a buff, and
  the "X% (was Y%)" idiom is decided by the values). **Classification requires UNANIMITY
  across a line's clauses** (2026-08-01): a line carrying both a buff and a nerf returns
  null and does not vote, because the feed's consolidated one-line-per-spec style makes
  mixed lines common and first-clause-wins scored them off whichever change happened to
  be written first. **A NEW set bonus's description does not vote** (2026-12-05,
  `tallyText`): the feed logs next season's sets after the marker "Season N class set
  (new design):", and the tally drops the text from there on, because set wording reads
  as buffs with nothing to compare against. That text lifted 7 specs' 12.2 forecast letters
  on its first night. A later change TO a set carries no marker and votes. The zone-54
  raid-testing rank is named in the basis string for context but never drives the
  direction.
- **12.1 projection ("Ours: 12.1")**: the tracker's OWN forecast tier list for raid+M+,
  computed in `projectionFor` (render.mjs) — live consensus baseline (w .35 since the v9
  owner reweight, 2026-08-04 — the 12.0.7 prior deliberately takes a minority stake)
  blended with PTR empiricals (zone-54/56 testing percentile w 2 : Dummy Dome w 1;
  total .45 — the percentile is **recentred onto the bracket's live consensus mean** since
  v12, see below) and the external era-gated PTR tier list (w .30, `ptrTierRead`), all
  renormalized when absent (a cell with no PTR evidence still reads 100% prior), shifted
  by outlook direction (±10 at the cap: dated verdict 10 · tally 4/7/10 by line balance ·
  expert-driven ≤9), adjusted by the bracket-scoped expert panel (±6; a ≥3-creator quorum
  may cross one band) and the newest
  general-creator meta read (±3, within-tier), clamped and mapped through the consensus
  bands, with a confidence tag. A projection derives from the consensus and
  never feeds it. The live-only view hides open-cycle forecasts. A frozen
  forecast can appear there as a dated record during grading.
  **From the 12.1 flip to the 12.2 open the RENDERED "Ours: 12.1" column was the FROZEN
  2026-08-11 artifact, not a live recomputation** — `frozenForecastActive` (render.mjs)
  switches the lane so post-launch data cannot leak into the graded record. **With the
  12.2 cycle open the live computation is back as the 12.2 forecast** (the column reads
  "Ours: 12.2"; the artifact stands down because `PHASES.ptr` is set, and the 12.1 grades
  live on in `forecast-report.html`). Every page label that names the forecast reads
  `FC_PATCH` (tracker-disclosures.js, the frozen record's patch while it is the column, else the
  open cycle's, else the next season's). Until the open commit 44 literal "12.1"s in them
  named it outright, so the live 12.2 column would have rendered as "Ours: 12.1". The
  closed cycle's PTR numbers stay on the page but say whose they are: a PTR metric heading
  names the patch in its series name ("(12.1 testing)", a literal until then), the Ladder
  files them under "Earlier PTR", and drawer sections, Dummy Dome box and Ladder caption add
  "measured before the 12.2 PTR opened on 2026-12-03 — not part of the 12.2 forecast"
  (`preCycleMetric`/`preCycleDate`; between cycles the page renders exactly as before,
  compared against `f125adc` on 2026-12-05). An artifact renders only while the
  running phase belongs to its own patch (`phasePatch`, 2026-12-01): after the Season 3
  flip a missed 12.2 freeze cannot bring the 12.1 artifact back as the forecast column.
  **The Ours view's intro says what the forecast is made of** (2026-12-05, visitor audit):
  `forecastInputs()` reads the projection parts on the page and names the inputs present
  ("the live consensus, shifted by the 12.2 tuning outlook") and the ones not in it yet
  (testing logs, Dummy Dome, outside 12.2 lists). It used to list every input as if all
  were feeding it, which on the open's first days none but the outlook did.
  Tune weights in code only — never hand-write `spec.projection`.
  **The weights above are v13's. The 12.2 forecast opened with v14 "D3"** (2026-12-04, owner
  decision 4 of 2026-12-01; audit 2026-10-04 F34/F36, pre-registered before any 12.2
  evidence was read): prior .10, empirical .45, next-patch list .60; the M+ testing
  percentile reads DPS only (raid keeps every role); the Dummy Dome score is recentred
  like v12's percentile. `PROJECTION_MODELS` in render.mjs holds both tables. v13 still
  computes beside it as an **unpublished shadow** (`spec.shadowProjection`, stripped from
  the page by `publicationPayload`): `snapshot.mjs --frozen` records both, in the
  artifact (`cells[*].shadow`, `shadowProjectionVersion`) and the history snapshot, and
  `npm run report-card` prints the shadow's grade on the same rows. D3 beat v13 on the
  12.1 record only in hindsight (one cycle, ~80 correlated cells, every candidate chosen
  after the answer was known), so the 12.2 card is the real test. Between cycles nothing
  published moved: the frozen 12.1 column was v13's own artifact, and history and movement
  compare against the version the page renders, so the open commit's first snapshot stamps
  v14 and the projection timeline restarts there rather than comparing across versions.
  **A cycle reads only its own evidence** (2026-12-01, audit 2026-10-04 F8;
  `docs/122-ptr-cycle-runbook.md` Phase 1). Every input above used to answer to
  `PHASES.ptr` being set and nothing else, so opening a cycle re-armed the model on the
  last cycle's files: simulated for 12.2 on 2026-12-01, 29 of 80 cells left the live
  consensus letter with no 12.2 evidence anywhere. An open cycle now records its start,
  **`PHASES.ptr.since`**, and `forecastScope(phases)` (render.mjs) is the one object every
  forecast function takes its era from. With a cycle open: a writeup counts when its
  `ptr.asOf` is on or after `since`; a `ptrDummy` row is scored when its `asOf` is; the
  outlook tally and the drawer's PTR list read feed entries with resolved `realm: "ptr"`
  and the cycle's `patch`; a meta read counts when dated on or after `since` and its
  `patchContext` carries the cycle's marker ("12.2 PTR — …"; owner decision 2026-12-04,
  so a "Season 2 live" read dated inside the window no longer nudges a 12.2 cell, under
  v14 and its v13 shadow alike; not a `PROJECTION_VERSION` bump, reasoning beside the
  constant); the testing
  series are keyed by the cycle's marker through `ptrMetricNamesFor` (the raid score was a
  "12.1 PTR" string literal in two places). An undated item, or a cycle with no `since`,
  reads as outside the window. Creator takes stay keyed on the marker in `patchContext`
  and are deliberately not date-filtered: a take framed "12.2 PTR — …" before the open
  joins the panel when the marker is set. Between cycles (`ptr` null) nothing is filtered
  and every stored value is what it was. The acceptance test is in `test/build.test.mjs`:
  a synthetic cycle nothing on file can belong to must forecast the live consensus on
  every cell, at confidence "prior-only". Run it green before any open commit.
  **Confidence is a RATIO, not a count** (v3, 2026-07-31): signals present ÷ signals
  *obtainable* for that spec+bracket — all → high, more than half → medium, any → low,
  none → prior-only. A raw count breaks whenever a signal type arrives with near-universal
  coverage (the PTR tier list rates 38 of 40, and counting it moved 39 of 40 M+ specs to
  "high"), and it permanently capped healers/tanks below "high" for lacking a DPS-only
  Dummy Dome signal they can never have.
  ⚠️ **THE v10 BLOCK BELOW IS HISTORY — ITS CENTRAL MEASUREMENT NO LONGER HOLDS** (checked
  2026-08-15). It says 27 raid cells renormalize to 100% of the 12.0.7 prior. **The real
  number is now 0 of 40**: v13 admitted Wowhead's season-ahead list to `nextPatchTierSources`,
  so every raid cell carries a PTR-era letter opinion, and the v13 note beside
  `PROJECTION_VERSION` records the same thing from the other side ("`noPtrEvidence` cells go
  28→0"). Two consequences of reading it as current: the "Still open — tanks have no PTR raid
  signal of any kind" line at the end of the block is **false**, and the v10 remedies it
  describes (confidence capped at "low", the expert ceiling doubling to ±12) now fire on
  **nothing**, because both are keyed on `noPtrEvidence`. Kept rather than deleted because the
  REASONING is still the best account of why the raid bracket is structurally thin and why
  Robydoby's cut was rejected — but do not quote its numbers, and do not re-open the actions.
  **The raid bracket has almost no PTR empirical evidence, and that is the real reason
  creators read as out of step with us on healers and tanks** (v10, 2026-08-07). Measured:
  M+ is healthy (32% prior for every role), but in RAID the zone-54 series reaches NOBODY
  — `MIN_RANK_N` is 10 and all 34 rows carry n of 1..9 — there is no PTR raid tier list by
  design, and Dummy Dome is DPS-only. So healers 7/7, tanks 6/6 and 14 of 27 DPS raid
  cells renormalize to **100% of the 12.0.7 prior**. Two consequences to keep in mind:
  (a) **lowering the prior weight cannot fix this** — with the other terms absent,
  renormalization gives the prior 100% whatever its weight is, so `.35`→`.20` changes
  nothing; (b) Robydoby's PTR raid cut was tried as the fix and **rejected on measurement**
  (r = −0.43 against Dummy Dome, no sample size on any row, 21 forecasts moved with
  40-point swings) — reasoning is inline at `projectionFor`'s testing lookup, and it must
  not be re-added without new evidence. What shipped instead: confidence caps at "low"
  (never "prior-only", which keeps its v8 meaning of "nothing moved it") whenever a cell
  has no PTR empirical term and no PTR list, and the expert ceiling doubles to ±12 on
  exactly those cells, since specialists are then the only 12.1-aware evidence we hold.
  Band discipline is unchanged. **Still open:** tanks have no PTR raid signal of any kind,
  and the ±12 headroom moves scores but rarely letters, because crossing a band still
  needs a ≥3-creator quorum and most panels are 1–2 creators.
  **The percentile term had a UNITS bug and it was the main reason our letters read low**
  (v12, 2026-08-08). `rankPct` returns a within-(role,bracket) percentile — a uniform grid whose
  mean is **exactly 50 by construction** (verified: DPS/Tank/Healer all 50.00). It carries ORDER
  and no LEVEL, yet it was averaged at ~41% effective weight against two quantities living on the
  letter axis (12.0.7 consensus mean 59.9; the PTR tier list 70.9), dragging every M+ cell toward
  50. It accounted for **−8.9 of the measured −10.5** gap against the external 12.1 read. Fix is a
  LOCATION shift only — `raw − 50 + empiricalAnchor`, the anchor being that bracket's live
  consensus mean, derived per build by `empiricalAnchors()` so no constant can go stale (null when
  a bracket has no consensus, e.g. the S2 window, in which case nothing is shifted). Spread and
  ordering untouched, so this is **not a reweight and does not lift the frozen-weights rule**.
  Measured: out-of-sample level gap −15.2 → −10.2, Spearman 0.552 → 0.541 (noise), sd unchanged;
  **10 published letters moved, all M+, all one band, all upward; raid identical** (the zone-54
  series reaches nobody, so there is no percentile to recentre) and **0 consensus letters**.
  **Two dead ends recorded so they are not re-run.** (a) *Source generosity* — the four live lists
  have mean mapped scores 17 points apart (method 53.4 … icyveins 67.0) and Method's M+ list has no
  S tier at all, so it looks like a stingy source drags the consensus down. It does not:
  mean-centring every source moves **0 of 40** consensus scores, max delta 0.000000, because
  `consensusFor` is an unweighted mean over an identical source set and the offsets cancel
  algebraically. (b) *Rank/Borda aggregation* — agrees with the current consensus at rho 0.985;
  there is nothing to extract. **And the premise to check before any future "our ranks are wrong"
  pass:** held out (icyveins-ptr stripped so it cannot feed our own forecast), this model predicts
  the external 12.1 M+ ordering at Spearman **0.549**, against **0.053** for the carry-forward
  baseline the report card demands we beat, 0.207 for the best single list we hold, and **−0.279**
  for Method. The ordering is the part that works; when the tracker looks out of step, measure
  LEVEL before touching rank.
  **Quorum REMOVED for healers and tanks** (v11, 2026-08-07, owner — decided against a
  stated objection): one creator may now cross a band edge for those two roles; DPS still
  needs `EXPERT_QUORUM`. Coverage was attempted first and came up empty — a sweep of all
  14 transcribable tank/healer creators found no raid-scoped 12.1 content to distil, and
  all six tanks together hold 8 takes with ZERO raid-scoped. What this knowingly trades is
  the v6 bound against single-source authority: a lone creator can move a published healer
  or tank letter, and for tanks that creator is often the only take on file. Shrinkage
  (1 creator ⇒ ×.33) and the one-edge clamp still apply, so the failure mode is a letter
  one band off on one person's read, not a runaway. It moved two cells on landing — Holy
  Paladin raid A→A+ (2 creators) and **Protection Warrior raid A+→S on ONE creator**,
  which is the cost of the decision made visible. Revisit if take coverage improves.
- **History snapshots are ENRICHED** (2026-07-09): `snapshotStateOf` stores exact
  consensus scores + the projection (tier/score/confidence, no basis strings) alongside
  the classic tiers/ranks. Movement/baseline comparison stays tier/rank-grained — the
  enrichment feeds the drawer **Timeline** sparklines (`historySeries` → payload
  `history`) and is the raw data for the post-launch **forecast report card** (grade the
  frozen pre-launch projection against the first settled S2 consensus).
- **Live trends** (`src/trends.mjs`) compare the first and last exact Raid and
  Mythic+ scores in each uninterrupted consensus version within 7 or 30 calendar
  days of the newest saved date. Restrict comparisons to the live season. The
  overview and Timeline share those dates and deltas. Show only participating
  sources' recorded grade and coverage changes. The drawer preserves dated
  changes between adjacent snapshots even when the net change is zero. A scoring reset breaks the
  consensus plot and restarts the grid spark. Trends never feed scoring.
- **Two one-shot OWNER actions at 12.1 launch — BOTH EXECUTED** (freeze declared
  2026-08-11, phase flip 2026-08-18; kept because the reasoning generalizes to every
  future cycle). `node src/snapshot.mjs --frozen` on the LAST pre-launch
  refresh declares which forecast the report card grades — and also writes the immutable
  forecast artifact `data/forecasts/frozen-<date>.json` (all 80 cells with component
  values + eligibility flags, git SHA, data hash, per-source snapshot dates): the record
  a post-launch audit re-derives the grade from, committed once by the owner and never
  regenerated. The grade itself reports coverage before accuracy, ranking metrics
  (Spearman / NDCG / top-k within role, S-A+ recall) and a carry-forward baseline —
  if the model cannot beat a forecast that just copies the frozen live consensus forward,
  the projection machinery added nothing; the `SNAPSHOT_PHASE` flip below
  says 12.1 is live. One boolean cannot encode both — flip at launch and the first live
  snapshot is a week-one guess rather than an outcome, flip after settlement and
  post-launch data has already leaked into the "frozen" forecast. Without `--frozen`,
  `launchPair` infers the freeze point from recency and a late pre-launch refresh silently
  moves what gets graded (it reports `frozenExplicit: false` when it had to guess).
  The settled side is chosen by date, not by the flip: `SETTLE_DAYS = [14, 28]` after
  launch, because tier lists churn hard in week one.
- **Forecast accountability (2026-09-08):** `forecast-report.html` puts both checkpoint
  summaries before expandable methods and evidence, with labeled cell cards on phones.
  Grading method 2 handles tied NDCG/top-k fairly and labels whole-group top-k as
  non-informative; it does not change `PROJECTION_VERSION` or frozen predictions. The CLI
  validates explicit dates and reserves GRADE for an explicit frozen declaration and the
  exact first-eligible +14/+28 outcome; other pairs are exploratory DRIFT. The optional
  immutable `data/predictions/` ledger adds historical source comparisons, publisher
  holdouts and native-order creator panels. [Source capture and comparison rules](docs/source-predictions.md)
  define the accounting-only `data/creator-predictions.json` intake and raw receipts saved
  by future snapshots/freezes. Never rewrite old forecasts, histories or source ledgers to
  add newer information. `test/forecast-report-ui.test.mjs` runs in the three-browser CI matrix.
- **Plain forecast results (owner choice, 2026-09-08):** lead with “X of Y right” and
  show Spec / Content / Predicted / Actual / Result directly when a source is opened.
  The owner selected main-letter matching (A−/A/A+ count as A; S+ counts as S), while
  every source's original label remains visible. Numeric creator predictions remain
  ranks within their recorded group, with ambiguous ties unscored. Keep statistics,
  publisher holdouts and technical receipts below the breakdown in closed disclosures.
  This reader-facing count is separate from the original exact-tier grading metrics;
  it never changes frozen data, native source scales or model weights.
- **UI/UX follow-up (2026-09-09):** the tracker forecast banner uses the same
  main-letter `X of Y right` scorecard as the report; exact-tier statistics remain
  in technical evidence. **The scorecard (`#forecast-grade`) links to
  `forecast-report.html` below the rankings whenever the report has a comparable
  settled grade, between cycles and during one.** It used to show
  only while the frozen artifact was the forecast column, so it vanished for the length of
  every open cycle. It names the graded forecast's own patch, "12.1 forecast: X of Y
  right", from `meta.forecastReport.forecastPatch` (`phasePatch` of the artifact's
  `phase`, never a literal), so beside an open cycle's live column it cannot read as that
  column's grade. Since 2026-12-05 (owner choice after a visitor audit) it also shows what
  the count is measured against, on the same cells and rule: keeping the old tiers
  (`baselineScorecard`) and each same-cutoff site list that covers every cell
  (`meta.forecastReport.sameCutoffSites`, today Wowhead's 44). Alone, "41 of 80" read as a
  coin flip. Checkpoint shortcuts focus the native Our predictions /
  Creators / Sites disclosures. Compare all uses keyboard-operable sort and spec
  buttons and preserves control focus after filtering; role search includes the
  displayed abbreviations. Supporting text uses readable text tokens in all views.
  Keep the snapshot and source count visible. The source warning opens retained
  dates, shares and affected grades. Keep scale details in How to read.
  `src/grade-context.mjs` checks each counted vote separately in the spec drawer.
  Only attribute changes to publishers when the saved consensus can be reproduced.
  Filtered views use their own votes and omit published movement. At 375×812 the
  first complete tracker card now fits on the opening screen; older Console
  measurements below are historical. With a cycle open it fits only because, under
  760px, the PTR caveat folds to a one-line chip ("PTR read — early evidence, not
  settled fact"), whose body is a startup clone of the full caveat with its explanation
  open, and the count drops "· 0 tracked" while no spec has a writeup (owner decision
  2026-12-05). At the 12.2 open the full caveat (82px on Windows, more on CI's Linux
  fonts) plus a NEW badge on the first card put the card below 812px and reddened CI's
  Chromium job; the chip saves 54px. Archive navigation wraps on phones, and its named
  table regions scroll by keyboard.
  [Implementation and verification](docs/ui-ux-audit-fixes-2026-09-09.md).
- **`SNAPSHOT_PHASE` (`render.mjs`) — the 12.1 flip is DONE** (2026-08-18: `"12.1-ptr"`
  → `"12.1-live"`, and the gate below self-silenced as designed; this bullet is the
  playbook for the NEXT cycle's flip). **Gated since 2026-08-02**: `check-refresh --age`
  (the daily heartbeat) fails red once `PHASE_FLIP_DUE` passes with the flip undone, so
  the one action nothing else can detect after the fact now announces itself. The gate
  tests the phase VALUE, so flipping it silences the check permanently — it cannot become
  a standing nag. Update `PHASE_FLIP_DUE` alongside the flip if launch slips. Since
  2026-12-01 the gate is `phaseFlipViolation` (check-refresh.mjs) and covers any phase
  ending `-ptr`, where it used to compare against the literal `"12.1-ptr"` and would have
  stayed silent on a missed 12.2 flip. **`PHASE_FLIP_DUE` is "2027-02-16"**, the planned
  12.2 launch, which Blizzard calls likely and subject to change (owner decision 2026-12-15;
  null, which keeps the gate inert, until then). Season 3 has no announced date, so from
  February 17 the gate asks for the flip or for a new date. The first snapshot after the PTR
  phase establishes the launch boundary. The report uses that boundary to
  locate the 14- and 28-day outcomes.
- **`PHASES.livePatch` (`normalize.mjs`) — the in-season patch label,
  `{ label: "12.1.7", since: "2026-12-01" }` since the 12.1.7 launch commit** (added
  2026-09-25, `null` until 12.1.5's launch commit set it to 12.1.5 on 2026-10-13). Each is
  a mid-season patch inside Season 2,
  not a new season: `liveSeason`, `liveLabel` "12.1", `liveSince`, `SNAPSHOT_PHASE`,
  `LIVE_LEADERBOARDS.label` and the frozen 12.1 forecast do not move. **For the label, the
  owner launch commit made three edits** (it carried more than the label — the ptr-preview
  retirement and the nightly prompt wording among them; `docs/1215-launch-runbook.md`
  lists the whole commit): it set `livePatch`, updated the literal pin in
  `test/normalize.test.mjs`, and changed the gear explorer's hand-kept chip. That page was
  removed on 2026-10-28, so a future label flip is the first two edits only. On the page it
  is **display-only**: `eraTokensFor`
  (build.mjs) reads it for exactly three tokens, the masthead chip (`__ERA_CHIP__`), its
  phone form (`__ERA_SHORT__`) and the "Live:" stamp. `__ERA_BASELINE__`, the column
  qualifiers, lag chips and frozen-lane text stay on `liveLabel`, and the drawer headings
  ("Current numbers · Raid (Season 2)", "Live Season 2 tuning") name the season, because all
  of them describe the Season 2 data; `meta.phases` strips the field, so no client-side label
  can read it. Off the page it has two readers, neither of which changes a rendered value:
  validate.mjs bounds the build feed's `patch` by the patch the page shows as live
  (`displayedLivePatch`: this field, else `liveLabel`, outside a launched cycle), and the
  label-flip heartbeat below. A build test sets it and proves the page changes in
  those three places and nowhere else; its fixtures force `ptr` and `livePatch`, so it
  proves the same thing after the launch commit. `since` is the one recorded launch date;
  the watch-creators framing rule and the refresh-metrics Bloodmallet adoption rule both
  read it, keyed on the later of `since` and `LABEL_FLIP_DUE` once that date has passed, so
  the next patch's recorded release date takes over on its day, before the launch commit.
  **Label-flip heartbeat** (owner decision for 12.1.5, re-armed for 12.1.7 on 2026-11-29):
  `check-refresh --age` reports the
  fingerprint key **`live-patch-label`** from `LABEL_FLIP_DUE` (inclusive) while the live
  patch the chip names (`PHASES.livePatch?.label`, else `liveLabel`) is still OLDER than
  `LABEL_FLIP_EXPECTED` ("12.1.7"; it was "12.1.5" until 2026-11-29). Dotted labels compare
  segment by segment; a label that is
  not purely dotted numbers falls back to exact equality. Both constants sit beside `PHASES`
  in `normalize.mjs`. **`LABEL_FLIP_DUE` is `"2026-12-01"`**, the 12.1.7 release date in
  Blizzard's own 2026-11-17 announcement (owner decision 2026-11-29; for 12.1.5 it was
  `"2026-10-13"`, recorded 2026-10-06, and `null` before that, which keeps the gate
  inert). If the release slips, move it. The heartbeat's cron
  is 19:23 UTC (`freshness.yml`; runs often start hours later), so a launch commit that
  lands after that day's heartbeat on release day costs a red run, and `live-patch-label`
  is a pipeline key there, red every day it persists. Because the gate tests "older"
  rather than "different", it goes quiet once the chip reaches the expected patch and stays
  quiet at later in-season patches and after the next season flip. That flip must set
  `livePatch` back to `null` (a normalize test reds while its `since` does not postdate
  `liveSince`); nothing else needs retiring. The 12.1.7 launch commit moved the chip to
  12.1.7 on release day, so the gate is quiet; re-arm it (both constants) when the next
  in-season patch's release date is announced.
- **`dataHealth()` (`render.mjs`)** computes the frozen-series banner: every metric,
  `ptrDummy` and `fightProfile` date, grouped BY SOURCE so a stalled non-WCL feed is never
  announced as a Warcraft Logs outage. Staleness is relative to the data's own newest
  date — deliberately clock-free, which keeps it honest when page snapshot dates lie.
  **The chip counts sources BEHIND, not series** (2026-12-05, owner choice after a visitor
  audit). It read "24 data series are stale or frozen" while 20 of the 24 were history kept
  on purpose. Now: a PTR series dated before `PHASES.ptr.since` belongs to an earlier cycle
  and drops out exactly as it does between cycles, and Warcraft Logs' historical aggregates
  (the `redistributed` family) are named inside the banner as "no longer refreshed, kept
  with their own dates" rather than counted. The headline counts the remaining clauses, one
  per source. Template-only; `dataHealth()` itself is unchanged.
- **`retainedRatings()` (`render.mjs`)** names the older lists that still count in full,
  in the "Older ratings still in the consensus" note above the grid (audit 2026-10-04,
  F13; owner option (a): keep those letters and disclose their share, rather than decay
  or drop them). Two kinds, page by page: **verified** means the page's snapshot is older
  than the newest snapshot in the registry, so the last refresh could not re-read it;
  **published** means the page dates itself before `PHASES.liveSince`, so it is a
  pre-season read of the live season. Which cells a page reaches is read off the
  consensus's own `perSource` (live lane only, role-matched) and never re-derived from
  `seasonVerified`, so the note cannot name fewer lists than a mean averages. A share is
  1/n of that cell's mean, with the frozen lane counted in n. The template only words the
  payload, and a UI invariant checks every named date and share against it.
- **Zone-54 raid testing covers ALL ROLES** (2026-07-09): healer (hps) and tank cuts
  merge under the SAME metric name as DPS — "12.1 PTR raid testing score (normalized)" —
  so within-role ranks and the projection consume them with no special-casing.
- **The grid is "Console"** (2026-08-22 UX audit, direction C — chosen by the owner from three
  candidates; the audit canvas records the two that lost and why). The row went from five
  columns to **eleven grid items** — star+rank · spec · class · role · overall · raid · M+ ·
  trend spark · profile · notes · chevron — with a mono body at 12px and a 33px row. Measured:
  **27 specs per screen at 1440x900 against 18** before, **13** on a 375px phone against 6, and
  the whole document 10,533px -> 9,564px.
  ⚠️ **The spark header is DERIVED, never a literal.** It read `30d` until 2026-08-23, but
  `SPARK_POINTS` is a point COUNT and the two only agree at a daily cadence — at the real
  one (48 snapshots over 54 days) the window is **11 days**, so the column header was simply
  false, and the true span lived only in a per-row `title=` on a column that renders at
  >=980px, i.e. every landscape tablet, where a title does not exist. `sparkHeadLabel()`
  reads the same `history.dates` the tips do; a UI invariant recomputes it from the payload,
  so no cadence change can make it lie again. Do not hard-code a duration here.  **The two new columns cost NO new data, which is why the direction was affordable.** The
  spark reads `history.specs[key].raid/.mplus` (already shipped by `historySeries()` for the
  drawer Timeline) and the notes line joins `consensus[bracket].perSource`, which already
  carries each source's `label` and `tier`. Two rules on them:
  (a) the spark **starts at the first `history.enriched` point or latest scoring reset, whichever is later** and never plots the earlier
  tier-midpoint reconstruction — render.mjs is explicit that drawing them alike "reads as a
  score move that never happened", and at 72x14px there is no room for two line styles;
  (b) the notes line shows the **spread**, not the roll-call — `± m+ — Icy Veins S+ ↔ Method A`
  — because listing all four sources overflowed 308px on 9 of 40 rows and ellipsed mid-list.
  The full per-source list stays in the `title`.
  **The notes column is also the touch fix**: it is visible text where a `title=` used to be,
  and the audit counted 367 of the page's 407 tooltips inside the grid.
  (Those were the AUDIT-TIME counts of the problem, not a promise the total would fall. It is
  **490 of 539** now, re-counted 2026-08-23 — the notes cells and spark labels the audit added
  are themselves `title`-bearing, and that is the documented design, since each one has visible
  text beside it. Do not chase the total downwards; check that a new tooltip has a visible
  counterpart, which is the rule that actually matters.)
  Two things the row deliberately GAVE UP: the per-tier `.tscore` within-band meter (the 0-100
  Overall already carries position) and the tier badge plate — the letter is now the only
  saturated colour in the row body. The badge treatment survives in the legend and the drawer,
  where it reads as a swatch rather than as data.
  **Contracts the rebuild had to preserve, and did** (the UI invariants read these by class,
  never by position): exactly **two `.tier` elements per row in raid-then-mplus DOM order**
  with the letter as `textContent`, plus `.spec-txt`, `.cls`, `.newbadge`, `.conf`, `.mv`,
  `.head .hqual` and `.row[data-idx]`. Each `button.spec-txt` owns `aria-expanded` and
  `aria-controls` for its drawer. Keep the star, badges and drawer links outside that
  button. Closed drawers are `inert`.
  `.metaline{display:contents}` is STILL the mechanism that lets the two tier cells be direct
  grid items on desktop and one flex line on the phone — do not remove it.
  **Breakpoint trap, hit once and fixed:** `.sparkcell` declares `display:flex` LATER in the
  sheet than the media query that hides it, so an unqualified `.sparkcell{display:none}` lost
  on source order at equal specificity and the column never hid — 10 grid items in 9 columns
  at 920px. The hide rules are qualified (`.head .sparkcell, .row .sparkcell`) for that reason.
  Item count must equal column count at every width: **11 at >=980px, 9 at 860-979** (spark +
  profile drop), **8 below** (notes drop), and the card layout under 760px.
  **Grouping** defaults to role. By class and Rank all preserve filters and sort order.
  The static table follows the default role and overall order. Lay out the full roster
  so offscreen rows keep their real height. With `content-visibility:auto`, jumping
  between roles could shift a row during a click. Drawer contents still load on demand.
  **A phone card with no notes line spans its star rail over three lines, not four**
  (`.row:has(> .notecell:empty) .idcell`, 2026-12-05). The hidden fourth line still added
  its 5px row gap, so the rail ran 5px past the body on every card without a ± or a move.
  The phone invariant measures only the first card and caught it once Blood lost its ± at
  the 40-point threshold.
- **Page weight and reading order** (same audit, stage 3). Measured before: the desktop
  document was **10,533px**, of which the footer was **7,200px (68%)** and the grid 22%; the
  first spec row sat at **890px**, the whole fold on a 1366x768 laptop. After: **5,382px**,
  footer 50%, grid 31%, first row at **637px**.
  Three changes got there.
  (a) **The data-first reading order is no longer phone-only.** The `order` block that fixed
  the phone in Aug 2026 now lives on `.wrap` at every width. Visual order only — DOM order is
  untouched, so the movers-after-caveat invariant still holds — and what stays ABOVE the grid
  is still exactly the honesty surfaces plus the 0-100 note.
  ⚠️ **`.wrap` is now a flex column, and that has a cost that bit once.** Flex items default to
  `min-width:auto`, so a child holding an unshrinkable run of text can push itself wider than
  `.wrap` — which block children never could. `.foot-grid`'s bare `1.1fr .9fr` then sized to
  content and went **582/476 -> 277/916**, wrapping every source row to four lines. Tracks are
  `minmax(0,...)` now and `.wrap > *` carries `min-width:0`. Any new full-width child with
  `white-space:nowrap` inside needs the same care.
  (b) **The patch feed is a dated INDEX.** Each entry was rendering its stored `label`, which
  is a paragraph and not a title — `#buildfeed` alone was 6,535px. The headline is capped on a
  word boundary with the full text in the `title`, and everything past `FEED_OPEN` (4) folds.
  6,535 -> ~700px.
  (c) **The spec drawer is a collapsed accordion**, 4,443px -> ~350px with everything folded.
  The owner chose `<details>` over tabs specifically so find-in-page and a whole-read screenshot
  still reach the content — every section is PRESENT, just closed. **Source ratings opens
  by default** (2026-12-05, visitor audit): it is the answer to "why this letter", and
  one click to reach it was one too many. A section opens when it carries `.dopen`: Source
  ratings, and with a cycle open the cycle's changes and its tier set, plus in the PTR view
  the forecast, takes and meta outlook. The first version keyed on
  `.srcbreak:not(.projbreak)`, which opened Fight profile, Dummy Dome, Timeline, Creator
  takes, Meta outlook and Community too; a UI invariant now pins which sections open in the live-only and Both views. Its dates say which date they are: "published X"
  when the page dates itself, and "published X, checked Y" once the two are more than
  `dataHealth.tierStaleDays` apart, so Method's Aug 10 raid page no longer reads as current.
  **The fold is applied in the DOM after assembly (`foldDrawerColumn`), not at the fifteen
  emit sites, and that is deliberate**: the sections are heterogeneous siblings — `.d-sec`,
  `.metrics` and `.srcbreak` carry their own `.d-h` INSIDE, while `.setbox` is preceded by a
  BARE `.d-h` sibling and `.watch` labels itself with a `<b>`. One pairing pass handles all
  three shapes; fifteen string edits would not have. Three traps it encodes:
  `.watch` must be recognised explicitly or it is swallowed into the fold above it; the
  summary label cuts at the first ` —`/` (`/` ·` with a floor of **6** characters (a floor of
  12 leaves "Timeline (" and "Meta outlook (" explaining themselves in the summary); and a
  heading the summary had to TRUNCATE keeps its full text visible inside the fold as
  `.dfold-full` rather than being demoted to a `title=`, which is the exact failure this
  audit exists to fix. `.dfold .dfold-dupe` is two classes deep on purpose — `.watch b` sets
  `display:block` and outranks a single class.
- **The legend is reachable from the top** (audit stage 4). The stage-3 reading order moved
  `#legendwrap` BELOW the grid, so on a first visit the glyphs arrived before their key —
  which made the `? Legend` button in the controls row load-bearing rather than a nicety.
  The sheet reuses the `.finder-ov` shell (inheriting the dialog role, focus handling, trap
  and Escape the other three overlays already had) and CLONES the children of
  `#legendwrap` rather than restating them: one legend, two presentations, so the sheet
  cannot drift from the inline one. The inline block stays exactly where it is — it still
  remembers its own toggle, which is a pinned invariant.
- **The controls fold can no longer strand itself** (audit stage 4). `.ctlsum` is
  `display:none` at >=760px, and the fold's open state is DOM state no media query can
  reach, so the only route back was a matchMedia change event; observed once at 1440px with
  `.controls` 25px tall and every filter, the search and both overlay buttons unreachable.
  `@media(min-width:760px){ .ctlfold:not([open]) > .ctlsum{display:flex} }` makes it
  self-healing — a visible control beats a correct-looking but unusable toolbar.
- **The source list folds per outlet** (audit stage 4; layout updated 2026-09-09):
  names and labeled latest-snapshot dates occupy separate columns. Source type/page
  count sits beneath the name; mixed dates and undated pages are explicit. Credits
  live inside the disclosure beside the page links. Each page distinguishes its
  captured snapshot from the publisher's update date when recorded; reference tools
  and missing dates never acquire fabricated dates. Gold retains its existing meaning
  of a snapshot older than `META.latestSnapshot`. The stage-4 measurements (68 rows:
  2,185px → 842px) are historical, not a current layout requirement.
  **A source with an out-of-step page defaults to OPEN.** Its `.lagchip` is an honesty
  marker and must not be something you go looking for — and the chip is deliberately NOT
  copied onto the summary, because exactly one chip per out-of-step page is a pinned
  invariant that a duplicate would break.
  ⚠️ **The working tree is CRLF** (git autocrlf rewrites it on checkout/merge), so any patch
  script matching multi-line anchors must normalise its newlines to the file's or it
  silently finds 0 matches. This cost a cycle in stage 4.
- **NEW badges are direct actions** (2026-09-09): the newest visible, non-superseded
  creator take or spec-scoped tuning entry inside the three-day window is the target.
  Activating the badge opens the spec drawer and its containing disclosures, scrolls
  to that exact entry and focuses it. Badge selection shares the drawer's visibility
  rules; raw build membership without a rendered scoped line is not a destination.
  Source dates and the expiry window remain unchanged. The badge has no era gate of its
  own since 2026-12-04 (audit 2026-10-04 F76): takes follow their era and feed entries
  their realm, so with a cycle open the live-only view badges live content only, where
  it used to show no badge at all. **A feed post that reaches more than `NEW_MAX_SPECS`
  (20, half the roster) badges no row** (2026-12-05, owner choice after a visitor audit):
  the 12.2 cycle's first notes post reached all 40 specs and every row wore NEW. Reach is
  counted off the payload's `buildChanges`, so class-wide lines count. The post stays in
  every drawer and the feed; creator takes always qualify. Measured then: median 7 specs
  per post, 8 of 43 posts above 20.
- **The masthead is a 60px command bar** (audit stage 5, the owner's call after seeing it mocked
  against the shipped grid). The 302px masthead and the 100px health banner were 402 of the
  637px that preceded the first spec row; the page now reaches the grid at **363px** and
  shows **15 specs above the fold** on a 1440x900 screen (27 once the grid is scrolled to the
  top — the two figures answer different questions and both are quoted here deliberately).
  The bar carries the mark, the name in Cinzel at 18px, the patch chip, search, and all
  three tools — **Ladder, Compare all AND the ? legend** (it also carried both site tabs
  until the gear explorer was removed on 2026-10-28). The other seven
  controls stay in two tight rows below it, unchanged. Nothing moved into an overflow menu.
  **Deliberately spent:** the 46px Cinzel wordmark, the `#stars` starfield canvas (and its
  43-line animation IIFE), the animated `.rule`, and the eyebrow. Keeping the starfield
  behind a 60px bar was considered and rejected — it read as a strip of a header that was
  not there.
  **The lede survives, and had to.** It is the only place the premise is stated, so a
  one-line version is always visible in `.pitch` and the full paragraph folds behind
  "How to read it" — which is also where `#tlcount` lives, and a pinned invariant reads it.
  Since 2026-12-05 the pitch and its toggle share one line at desktop width, the ± clause
  left the pitch (the note above the grid explains ±, with its threshold), and the note's
  snapshot stamp hides at >=760px, where the controls block already shows it; the phone
  keeps it because the controls fold there. A follow-up the same day left ONE count line on
  desktop: the note's spec count (`#count`) hides there too, and `#toolstatus` puts its
  snapshot date in a `.ts-snap` span that hides at >=760px, because the stamp beside it says
  "Latest snapshot". Without that repeat the stamp and the status share one line (first row
  512px -> 486px at 1440x900). Both still show on the phone, and `textContent` is unchanged,
  so the count invariants read what they did. The older-ratings note and the forecast line
  stay two lines: they measured 824px and 900px in a 1080px column, and even cut to the
  facts the invariants pin they came to about 1,060px, so one line would drop dates and
  comparisons the page exists to show.
  **The health summary** (`.dh-fold`) now shares a row with the outdated-list filter.
  A caveat should not be the largest thing in the header.
  Two mobile traps this hit, both fixed: the bar wrapped to **253px** on a 375px phone until
  the tool labels were wrapped in `.btw` and dropped to their glyphs under 560px; and the
  patch chip is 192px, which forced its own row — so it has a **short form** (`.pc-short`,
  fed by the new `__ERA_SHORT__` token) rather than being hidden, because era attribution
  has to survive on the device most likely to screenshot the page. Phone bar: 148px.
  ⚠️ **The motion invariant was re-pointed, not weakened.** It probed `.rule`'s animation and
  the `#stars` canvas pixels, both of which are gone; it now reads the `.switch` and `.chev`
  transition durations, which flip with the same control and survive every layout. Its
  stronger checks — overlay/chart entrance classes and animation names — are untouched.
  Note `.chev` transitions two properties, so its duration reads `"0.18s, 0.15s"`.
- **The gear explorer was removed on 2026-10-28** (owner decision: it was not living up to
  what the owner wanted from it). It was a second self-contained page, `gearing.html`, built
  from the `gearing/` subproject and reached through a two-tab strip in both mastheads and a
  ⚙ Gearing link in every spec drawer. All of it went in one change: the subproject, its two
  weekly workflows, the nightly's mirror sync, the tier-set mirror gate in validate.mjs, its
  freshness block in `data/required-sources.json`, and the tab strip, since one page needs
  no tabs (the archive page keeps its two). `gearing.html` now returns 404. The design
  record this file held for it (the 2026-08-22 bar, density, slot-sheet and reference-row
  passes) is in git history, the code last at `59d1c85`; `docs/gearing-s2-scope.md` and the
  SimC ADRs are history. One lesson from that work applies to any page here: a media query
  measures the viewport, not the column an element sits in, and that gap bit the explorer
  three times in one week.
⚠️ **`.tiercell` sizing is coupled to the tier COLUMN width, and the coupling is silent.**
  It is a `34px auto` grid, sized when the tier was a badge plate in a 70px column. Console
  made the tier a bare glyph in a 40px column, which left the `.tind` marker slot **4px**,
  so the ±, the ▲▼ arrows and the projection's ●●● dots all overflowed into the 30d column
  — visible, ugly, and nothing errored. In the row it is a flex run now and the tier
  columns are **54px**; the worst case measured is 32px (projection view, letter + arrow +
  ± + three dots). Re-measure `scrollWidth` against `clientWidth` across all 80 cells in
  BOTH the consensus and projection views if either width changes again.
- **Between-cycles copy residue** (same audit, stage 3). None of these is keyed on a literal
  that has to be remembered, so each self-heals when the next cycle opens. The masthead stamp
  keys on the newest feed entry's resolved realm, falling back to `PHASE.ptr`; the footer
  heading and the "PTR verdict" sort key on `PHASE.ptr`; the movers strip keys on the frozen
  forecast, which is active only while no cycle is open; and the lede's count keys on the
  per-bracket source counts themselves. In detail: the masthead stamp says **"Latest class
  tuning"** rather than "Latest PTR build" for a live tuning post (a live tuning post is
  `kind: "build"`, so the kind alone could not tell — this was the mislabel render.mjs's own residue note exists to catch; since 2026-09-26 the newest
  entry's RESOLVED realm decides — `META.latestBuildRealm`, which is its recorded `realm`
  where it has one and otherwise the kind default (a hotfix with no recorded realm reads
  live) — and `PHASE.ptr` is only the fallback for a payload
  without the field; `buildStampLabel` in template.html, pinned by its own invariant); the footer
  heading is a **"patch feed"** between cycles, named for the season since 2026-09-25
  (**"Season 2 patch feed"**: it is the season's one list, and 12.1.5's entries join
  12.1's there after launch); the
  **"PTR verdict" sort option hides** when
  the era filter is rendering no verdict chips; the lede states **both bracket counts** when
  the consensus is split, because a single figure contradicted the toolbar two rows below it;
  and the movers strip reframes from "Into 12.1" to **"Forecast vs. live consensus"** once the
  forecast is frozen, labelled **"not yet a grade"** — week-one tier lists churn hard and the
  report card only scores after `SETTLE_DAYS`, so a verdict there would overclaim.
- **Accessibility baseline** (same audit, stage 1). `.wrap` is `<main id="main">` with a
  focus-revealed `.skiplink` targeting the focusable `#matrix`. The footer stays INSIDE main because the phone reading order is
  a flex `order` on `.wrap` and moving it out would break that, so it carries an explicit
  `role="contentinfo"`. `#result-status` announces results outside the closed phone
  filters. `#toolstatus` shows the desktop counts. On phones the same role buttons move
  above the fold and the Ladder offers a native metric selector. **Clear filters**
  clears role, search, starred and PTR-only and returns focus to search.
  `@media(pointer:coarse)` now reaches `.starbtn` (32x44; it measured **15x13**), the
  disclosure summaries (44) and footer links (26, above the 24x24 AA floor — 44 each would add
  thousands of px to a footer we are trying to shrink).
  **`CLASS_COLOR_TEXT`** lifts the three official class colours that miss 4.5:1 as 11px text —
  Death Knight 3.27, Demon Hunter 3.48, Shaman 3.97 — to `#D45E76`/`#BE5AE0`/`#3E93E8`. The
  canonical `CLASS_COLOR` stays on the 4px `.cbar` and the compare dots, where the small-text
  ratio does not apply. Every other colour on the page already passes.
  **Two audit findings were RETRACTED on implementation, and must not be "fixed" again.**
  (1) The three overlays are already correct dialogs: `role="dialog"` + `aria-modal` + a label
  on the **panel** (not the backdrop), focus to the close button on open, restore to the opener
  on close, and a Tab trap. An audit that inspects the backdrop, or checks `activeElement`
  synchronously before the `setTimeout` that moves focus, will wrongly report all four missing.
  (2) Ignoring `prefers-reduced-motion` is DELIBERATE, not an oversight — `ui-invariants`
  emulates `reducedMotion: "reduce"` and then asserts motion stays ON, because the reference
  site does and this one ships a persisted control instead. Changing it reds that invariant by
  design; it is an owner decision. (The main argument for revisiting it was that the gear
  explorer honoured the OS setting while the tracker did not; that page was removed on
  2026-10-28.)
- **Client-side UX lanes** (template-only, no build step): URL-hash deep links (state +
  open drawer, `applyHash`/`writeHash`), localStorage watchlist (★ + Starred filter),
  the "What changed" strip (narrates the movement-baseline diff), and Compare (pin ≤3
  specs side by side; era-gates the projection rows like every other surface).
  **⊞ Compare all** is the full-roster matrix (built 2026-08-03, `docs/compare-all-scope.md`):
  40 specs as rows against every source letter, the consensus, the forecast and the metric
  ranks, sortable and filterable per column. Its one non-obvious idea is the
  **role-polymorphic rank column** — 28 metric families collapse to ~5 because ranks are
  already computed within (role, bracket, name), so "WCL median" resolves to rDPS / tank
  rDPS / HPS by the row's role. Two absences render differently and must stay that way:
  `·` = no such measurement exists for that role, `—` = it exists but has not landed.
  Covered by six UI invariants. **It has its own Era switch while a cycle is open**
  (2026-12-07, owner request): Both / the live patch / the cycle's PTR, the same setting
  as the page's Era, so the grid behind it, the URL and a card opened from a row follow
  (`openSpecFromOverlay` keeps the era for this overlay). Each view draws its own columns.
  The live view is the tier lists and live ranks. The PTR view leads with the forecast,
  then the consensus under the heading "12.1 consensus", then the cycle's columns
  (`cycleCols`, keys prefixed `c:`): the forecast's gap to the live consensus in points,
  the outlook arrow and what set it, expert takes counted by sentiment, the official note
  lines, and open bugs. Each restates what the row and the drawer already show; none is a
  source. Both draws all of them. A PTR measurement column shows only once a spec has a
  row for it (`ptrColHasData`): the series are keyed to the open cycle, so on 2026-12-07
  the PTR view was the consensus, the forecast and six columns of dashes, and visible text
  now says no logs are on file. A sort or filter on a column the view does not draw is
  dropped at render, and until the reader picks a sort the PTR view orders by the
  forecast. Three more invariants ("Compare all: …") pin all of it, fixture-driven. The overlays (Ladder / Compare / Compare all)
  deep-link via `view=` + short per-overlay params since the 2026-08-03 UI/UX pass;
  exploration state (search text, column filters) deliberately stays out of the URL.
  A `view=` naming an overlay that no longer exists is an inert no-op — the param is
  dropped and the rest of the link still applies (verified when the Finder was removed).
- **Site audit fixes** (2026-12-07; `docs/audit-2026-12-07.md`, findings 1 to 5). A
  `hashchange` listener reloads the page when the address moves to a hash the page did not
  write itself (`lastHash`) and that is not an in-page anchor, so a deep link followed in a
  tab already on the site applies; `writeHash` uses `replaceState`, which fires no
  `hashchange`, so the page's own writes never trigger it (a test or probe that calls
  `goto` with a new hash on a loaded page now gets a reload). Under 760px the live
  forecast's view note is hidden (`.viewnote[data-chip]`) and rides in the PTR caveat
  chip: the summary gains "our forecast," (`.cv-fc`) and the body opens with the note's
  sentence (`.cv-fcbody`). As its own block it put the PTR view's first card at 715 to
  831px of an 812px screen; as a second chip it read 789px on Windows and 839px on CI's
  Linux fonts, which run about 50px taller above the grid; in the one chip it is 739px on
  Windows. A take or meta read the live view shows but dated before `PHASES.liveSince`
  carries a visible "· before Season 2" (`beforeSeasonNote`; display only, and it covers
  pre-launch PTR reads as well as last season's). All three pages carry a description and
  Open Graph tags, patch-agnostic on the tracker so no label there can go stale. Four text
  styles lost an opacity that put them under 4.5:1.
  **Crawler basics** (2026-12-08, owner go-ahead). `robots.txt` and `sitemap.xml` returned
  404 and the tracker had no canonical link. The build now writes both files
  (`robotsTxt`, `sitemapXml` in build.mjs): the sitemap lists exactly the pages that
  build wrote, and the tracker carries a `lastmod`, the registry's newest snapshot
  date. Spec and role pages use that date or the newest evidence shown on the page,
  whichever is later. The forecast report and archive state none.
  Every page has one `rel="canonical"` equal to its `og:url`, and its `og:image` is
  `og-card.png`, a 1200x630 card shown large (`summary_large_image`), where the 192px icon
  drew a thumbnail. The card's source is `src/assets/og-card.html`, which is not
  published: edit it, screenshot it at 1200x630 with web fonts loaded, and save over
  `src/assets/og-card.png`. Like the description, the card names no patch. The tracker's
  title leads with the search phrase, "WoW Tier List Consensus for Raid and Mythic+ —
  Spec Tracker". The link-preview build test pins all of it.
  **`/favicon.ico`** (2026-12-08, owner go-ahead). The site's root answered 404 for it.
  Google reads the page's icon links and already held the mark, but other crawlers and
  link-preview tools ask the root for `/favicon.ico` without reading the page. The build
  now copies `src/assets/favicon.ico` to `dist/`: the brand mark at 16, 32 and 48px,
  rendered from the SVG in the template's first icon link and packed as 32-bit BMP
  entries. No page links it, so the icon links and the tests that pin them are unchanged.
  If the mark changes, regenerate the file from the new SVG together with
  `favicon-192.png`. The build test pins the copy and the three sizes.
  **Static grid** (2026-12-08, owner choice: a plain visible table). The 40 specs and
  their letters existed only in the script-drawn payload, so the HTML a crawler received
  named no spec. The build now writes a table into the grid's mount (`staticGridHTML` in
  build.mjs, through the `__STATIC_GRID__` token inside `#matrix`): spec, class, role and
  the raid and Mythic+ consensus letters, in the page's default order (overall, then
  class, then spec), with the live season and the registry's newest snapshot date in its
  caption. It is made from the publication payload that same build serialises for the
  page, so a static letter cannot differ from the drawn one, and the template still holds
  no data. `render()` overwrites `#matrix` on startup, so with scripts on the page is what
  it was: the first screens at 1440x900 and 375x812 were pixel-identical before and after,
  and the booted body markup differed by one HTML comment. With scripts off the table is
  the grid. It adds 6 KB and uses only `.sgrid` and `.sg-t`, none of the row classes the
  invariants read. Its only links are the 40 spec names, each to that spec's own page
  (below; it held no link until the pages existed). With scripts on it is never shown:
  since the page-start hold (below, same day) everything under the top bar stays invisible
  until the grid has replaced it. The markup a crawler or a no-script reader receives is
  unchanged, and there the table is plainly visible, which is the choice that was made
  over hidden text. A build test pins the 40 rows and each letter against the
  payload in the same file, and a UI invariant ("static grid: …") pins that with scripts
  off it is visible and fits 375px, that it matches the default grid row for row, and
  that with scripts on it is gone. If the template's default sort or default view
  changes, `staticGridRows` must follow; that invariant reds until it does.
  **Page-start hold** (2026-12-08, owner go-ahead after a PageSpeed run). The markup under
  the top bar was painted before the script at the end of the body had arrived; that
  script then filled the notes above the grid, folded the phone controls and swapped the
  table for the grid, and the web fonts, requested by that same script, landed later and
  re-wrapped lines. PageSpeed Insights read the result as layout shift 0.45 on desktop and
  0.254 on mobile (0.1 is its "good" line), performance 74 and 59. Now the head script
  sets `html.js`, one rule keeps `.controls`, `.pitch` and `main` at `visibility:hidden`
  (laid out, so nothing moves when it lifts), and the main script's last line calls
  `window.__unveil()`, which adds `html.booted`, once the fonts are in or after
  `FONT_WAIT_MS` (800), whichever is first. The font stylesheet is requested from the head
  script, so the fonts download beside the page. It is requested with `media="print"` and
  switched to `all` on load, and that must stay: WebKit holds every later script while a
  stylesheet that applies to the screen is pending, so requested plainly a font host that
  never answered left Safari with no grid (the WebKit run of the invariant caught it on
  the pull request; Chromium and Firefox do not block). The hold also lifts on any script error
  and 1.5s after the document is parsed, so a failed start shows the page instead of a
  blank one. The top bar is never held, so first paint is where it was. Measured locally
  on the gzipped page with Chromium (a slow-4G phone, a fast phone, a desktop): layout
  shift 0.609, 0.112 and 0.447 before, 0.000 on all three after; largest paint 3.05s to
  3.52s on the slow phone and about 0.07s later on the other two, the price of waiting for
  the fonts. With scripts off nothing is held. A UI invariant ("page start: …") pins that,
  the exact region held, and that the page still shows when the fonts never answer or
  fail. With the font stylesheet 700ms late the shift is still 0.000; 3s late the cap
  shows the page in fallback fonts and the swap shifts it as it always did (0.03 desktop,
  0.28 on the slow phone, where the pitch line re-wraps). **A UI test must wait for
  `pageStarted`** (rows drawn and `html.booted`; the helper at the top of
  `test/ui-invariants.test.mjs`), never for rows alone: held text is `visibility:hidden`
  and its `innerText` is "", so a rows-only wait read empty strings whenever the fonts
  were slower than the grid (7 Chromium and 2 WebKit failures in one local run, 0 in the
  run before it). Anything new that the script fills in above the grid is covered without further
  work; a new element outside those three containers that changes size at start is not.
  **First readable rankings** (2026-12-21). Waiting for the whole offline payload
  left the phone screen mostly empty. The linked consensus table now appears as
  the file arrives and stays usable through the font wait. The interactive rows
  are drawn underneath it. Once ready, they replace the table and the focused
  spec keeps keyboard focus. The filters, notes and footer still wait. The streaming
  test in `test/landing-ui.test.mjs` pauses a real response between the table and
  the data script. Keep using `pageStarted` to test interactive controls.
  **A page per spec** (2026-12-08, three owner choices the same day). Deep links are
  hash-based, so the site was one URL and a search for one spec had no page to land on.
  The build now writes 40 static pages, `dist/specs/<spec>-<class>.html`
  (`specs/frost-mage.html`, `specs/beast-mastery-hunter.html`), from
  `src/render-spec-page.mjs` and `src/spec-page-template.html`. The address is spec first,
  the way a spec is searched for; the tracker's own drawer slug stays class first
  (`#spec=mage-frost`). A page has no script, like the archive, so its policy is
  `default-src 'none'`.
  - **What a page shows** (owner choice: letters, numbers, tier set). The raid and Mythic+
    consensus letter with its 0–100 score and the ± mark; one row per tier list that counts
    for the spec, with that list's own letter, score, published and checked dates and a
    link to the list (a frozen-lane letter says so and gives its freeze date); the live
    season's numbers; the Bloodmallet target-count sims for a DPS spec; `spec.tierSet`; and
    links to the class's other specs and the role's.
  - **Where it comes from.** `renderSpecPages` takes the publication payload, the object
    that same build serialises for the tracker and makes the static grid from, and reads
    `spec.consensus[bracket]` off it. Nothing is recomputed, so a letter on a spec page
    cannot differ from the grid's. Every letter carries a `data-letter` key (`cons-raid`,
    `lede-mplus`, `icyveins-raid`); the build test and the UI invariant read letters by it.
    The template is presentation only, and everything data-driven passes through `esc()`.
  - **Numbers stay numbers** (hard rule 3). Each row keeps its source's name, its date,
    its sample size where the source gives one, and its rank within role, and none is drawn
    as a letter. A page is about the live season, so `currentNumbers` shows a number only
    when it is live-era and dated on or after `PHASES.liveSince`, the tracker's own season
    test. PTR test numbers, Warcraft Logs' retained aggregates and anything older are
    counted in one sentence ("Not shown here: …") and stay on the tracker under their own
    dates. A leaderboard row is dated by its newest included log and says "leaderboard
    entries".
  - **Score history and context** (2026-12-12). Each spec page uses the last 30 days
    of saved live trends. It separates scoring methods and records coverage changes
    and grade changes, including reversals. Where available, show the latest live
    tuning or patch entry and hotfix, and one specialist and one broader opinion
    dated within the live season. Keep the date and citation for each.
  - **Known bugs** show reports and confirmed fixes for the current PTR cycle and
    live season separately. Keep the review date and any pending checks visible.
    Role pages show Mythic boss leaderboard medians with within-role ranks, sample
    sizes and dates. These selected logs and bug reports never change a grade.
  - **What is left on the tracker**: the forecast, PTR writeups, full patch and opinion
    history. The page's button,
    "Open {spec} in the tracker", goes to `../#spec=<class-spec>` for them. That
    slug is `specHashSlug`, which restates the template's `slugOf`; a build test reds if
    the template's line changes, and a UI invariant compares the link with `slugOf` run in
    the page.
  - **How a visitor and a crawler reach them** (owner choice: table and footer). The
    static grid's spec names link to them, and the tracker's footer carries a folded "Spec
    pages" list (`specPageLinksHTML`, the `__SPEC_PAGE_LINKS__` token) that is still in the
    page once the script has replaced the table. The sitemap lists all 40 with
    the per-page dates described under Crawler basics.
    `src/serve.mjs` serves `/specs/<name>.html` for a file that is in `dist/specs/`
    (`fileFor`, pinned by `test/serve.test.mjs`; the module listens only when run
    directly, so the test can import it), and the deploy check (`src/verify-deployment.mjs`) adds every page in that folder to its
    manifest. Each deploy verifies 45 pages, including the three role pages.
    `.gitattributes` pins `dist/specs/*.html` and `dist/roles/*.html` to LF.
  - **Role rankings** (`src/render-role-pages.mjs`). The tracker footer links to
    `roles/dps.html`, `roles/tank.html` and `roles/healer.html`. Each spec links to
    its own role. Both tables use the published scores and letters, keep unrated
    specs visible, and show the comparison dates for the latest uninterrupted
    segment of the 7-day window. The pages link to the corresponding Forever roles,
    share the script-free spec template and join the sitemap on every build.
  - **Title and description** name the spec, its class and the live season ("Frost Mage
    Tier List | WoW Midnight Season 2"), and the description
    states both letters. Unlike the tracker's, they name the season, so they move at a
    season flip with `PHASES`, not by hand.
  - **The nightly rebuilds and commits them** with the rest of `dist/`, so a letter that
    moves overnight moves on the spec's page too. A branch that lives past a nightly
    conflicts on them as it does on `dist/index.html`: merge master and rebuild. The build
    empties `dist/specs/` before writing, so a spec that left the roster leaves no page.
  - **Tests.** `test/spec-pages.test.mjs`: every spec has exactly one page; each page's
    letters equal the payload's and the static grid's; each number row equals the season's
    numbers, value for value; the sitemap lists exactly the pages written; a hostile
    fixture prints as text. It asserts no floor on how many letters or numbers it compared,
    because those counts belong to data the nightly moves. Two UI invariants ("spec
    pages: …") read all 40 with scripts off at 375px against the drawn grid and follow the
    button into the drawer; the static grid invariant pins the table's 40 links and the
    footer list; the injection invariant probes the poisoned spec's own page. Each page is
    about 33 KB, 1.3 MB for the 40, and the links add 7 KB to the tracker.
  Each spec page uses `BreadcrumbList` microdata with canonical URLs and no scripts.
  The tracker footer links directly to the forecast report when the build generates it.
  **Visit counting** (2026-12-08, three owner choices: GoatCounter, a separate GoatCounter
  site per tracker, an image pixel on the script-free pages). The dashboard is
  https://wowspectracker.goatcounter.com/ (owner account; the Forever tracker gets its
  own site there, wired in its own repository). `src/analytics.mjs` is the only place the
  site code and the script's address and hash are written, and it holds the reasons.
  - **The tracker page** loads GoatCounter's script. The head script injects it (the
    `__GC_ENDPOINT__`, `__GC_SCRIPT__` and `__GC_INTEGRITY__` tokens), so the build's count
    of authored script tags is unchanged. It is the versioned file `count.v5.js` with its
    `sha384` integrity hash, so the browser refuses any other bytes; a newer version is an
    edit to the address and the hash together. The policy gains exactly three sources:
    that one script file in `script-src`, the endpoint in `connect-src`, and the endpoint
    in `img-src` (the script's own fallback). The script sends the canonical path, the
    title, the referrer and the screen size, never a hash deep link, and it declines to
    count localhost, private addresses and `file:` pages.
  - **The spec pages, the forecast report and the season archives** stay script-free and
    carry a 1x1 image from the counter (`visitPixelHTML`): the page's own path and a title,
    percent-encoded. It records no referrer and no screen size, and filters fewer bots.
    Each page's `img-src` gains the endpoint and nothing else.
  - **A test run records nothing.** A pixel fires wherever its page is opened in a
    browser, and the suites open every spec page in three engines, so each browser test
    file wraps its browser in `withoutVisitCounting`, which refuses the counter's two
    hosts. A new browser test file must do the same. The "visit counter: …" UI invariant
    proves the block (the request is made and fails) and pins the injected script's
    address, hash and endpoint. A spec page previewed locally in an ordinary browser does
    record a visit; GoatCounter's settings can ignore an IP address.
  - Every counted page says so in its footer ("Page visits are counted with GoatCounter,
    which sets no cookies"). The tests that refuse an image on a script-free page remove
    that page's own pixel by exact text first, so any other image still fails.
  - Checked in Chromium from `npm run serve` before it shipped: the policy and the hash let
    the script run, it reported "not counting because of: localhost" and would have sent
    the path `/`; a spec page asked the endpoint once for its own path. Layout shift
    stayed 0.000. Not checked until it is live: a visit appearing on the dashboard.
  **Fan-site notice** (2026-12-08, owner go-ahead). Every published page's footer carries
  two more lines: that World of Warcraft and Blizzard Entertainment are Blizzard's
  trademarks and this fan-made site is not affiliated with or endorsed by Blizzard, and
  that a correction or removal request goes to the repository's public issues page. The
  footer credited its outlets and creators and said nothing about Blizzard.
  `src/site-notice.mjs` is the only place the wording and the issues address are written;
  the three templates take it through the `__SITE_NOTICE__` token and the forecast report
  through `siteNoticeInlineHTML`. The build tests pin it once on each page type. Left out
  on purpose: terms of use (no accounts, nothing sold), a cookie notice (no cookies) and a
  privacy page (the visit-counting line is the whole of it). The Forever tracker carries
  its own copy of the notice with its own issues address.
  **Game version switch on spec and role pages** (2026-12-12). The header
  offers a direct Forever link. In `src/sister-site.mjs`, `FOREVER_SPEC_SLUGS`
  lists 25 identical names. Retail Feral Druid links to Forever Feral DPS.
  Other specs link to the matching role and name the destination role in the
  switch. Role pages always go to the same role. Keep the address list in
  sync with Forever's spec page tests when changing the roster.
  **IndexNow** (2026-12-09, owner go-ahead). `src/indexnow.mjs`. After the deploy's page
  check passes, the `verify` job's last step reads the live sitemap and posts every
  address in it to `api.indexnow.org`, which Bing takes (and through Bing's index,
  DuckDuckGo and ChatGPT search; 4 of the site's first 11 counted visits came from
  `chatgpt.com`). Google does not take IndexNow; it reads the sitemap. The build writes
  the key file, `dist/<key>.txt`, holding the key and nothing else. The key is public on
  purpose: it only proves the sender can put a file on this host, so it is a constant in
  the module and not a repository secret. The step checks the live key file before it
  sends, sends only addresses that start with the site's own, refuses a sitemap past
  `INDEXNOW_MAX_URLS`, makes one attempt, and is `continue-on-error`, so a refusal or an
  outage never fails a deploy; its one log line says what happened ("IndexNow: 46 pages,
  accepted (HTTP 200)"). The whole sitemap goes every time, because a nightly moves the
  snapshot date every page prints. `test/indexnow.test.mjs` runs it against stand-in
  fetches and pins the step's place in `deploy.yml`; no test talks to the network. The
  Forever tracker has the same step with its own key.
  Findings 6 to 8, 11 and 12 followed the same day. The footer section labels are `h2`s
  and the grid has a visually hidden one (`.vh`); the archive page has a `main`. A row
  carries an `aria-label` (`rowLabel`: spec, class, role, overall, and both letters with
  their column qualifier), because a `role=button` otherwise takes its name from all of its
  content, the open drawer included. The star is a 24px target on a mouse (negative margins
  keep the row height), and `.conf` and `.hqual` are 10px. A community source's "Latest
  data" is the newest date an entry was checked (`communityNewest`), not its registry
  pages' capture date. The grade line reads "X of Y right at +28 days · keeping the old
  tiers: N", and the count says "PTR-tracked", the toggle's own word. The report page has
  the site icon (its CSP gains `img-src 'self'`, and its link allowlist test names the two
  icon files) and its table links are 25px tall on touch. Left as they are, on purpose: the
  163px sticky controls block, the floating Top and Close-all buttons over an open phone
  drawer, and the Google Fonts requests. Five UI invariants and one build test pin the
  fixes. Measured that day at 1440x900 with web fonts loaded: first row at 505px with 9
  whole rows in Both, 457px and 10 in the live view, 578px and 7 in the PTR view, rows 41px
  tall; the 363px, 486px, 15-spec and 33px figures elsewhere in this file predate the
  cycle's caveat, the older-ratings note and the grade line.
- **Touch legibility** (2026-08-05, from external mobile feedback): `title` does not
  exist on a phone, and **262 of the page's 288 tooltips sit inside the grid** — so every
  hover-only explanation is invisible on touch. Two consequences were fixed and both must
  be preserved: (a) the 0–100 Overall score is explained in VISIBLE text directly above
  the grid (a tester read the column as arbitrary; the honest answer is that 100 = every
  source's top tier and the consensus letter turns S at 88, so "100 = S" is wrong); and
  (b) `.head` is `display:none` under 760px, which meant the column qualifiers ("12.0.7" /
  "12.1 forecast" / "<boss> · Archon") — added precisely so a screenshot cannot
  misattribute the letters — were invisible on mobile. `fightHead` now also returns a bare
  `qual`, threaded into `rowHTML` as `quals` and rendered in the mobile-only `.mtag`.
  **Any new explanatory `title=` in the grid needs a visible counterpart or it does not
  exist for half the audience.**
- **Footer order** (2026-08-05, owner; amended at the 2026-08-18 launch review): the
  footer opens with **Sources & snapshot dates** and the build feed, then the "Past
  seasons" archive links and the credits. The `.footbrand` identity block this bullet
  used to place was REMOVED entirely at the launch review — do not reintroduce it.
- **Site tabs** (2026-08-05 to 2026-10-28): the masthead ended in a two-tab strip linking
  the tracker and the gear explorer, and each spec drawer carried a ⚙ Gearing deep link;
  both left with that page. Two things outlived them: `src/serve.mjs` routes an allowlisted
  page set (`/`, `/forecast-report.html`, `/s1.html`) instead of always serving
  `index.html`, and the injection UI invariant's relative-href allowlist is exactly
  `index.html`, `forecast-report.html` and `s1.html`, with no fragment, because the gearing
  deep link was the only relative href that carried one. Since 2026-12-08 the allowlist
  also admits the spec pages, by one anchored shape, `specs/<words-joined-by-hyphens>.html`,
  and the invariant counts them: one a spec, all in the footer's list. The three fixed
  role-ranking addresses are allowed too (2026-12-12). Any other relative
  href is still a finding.
- **Tracker switch** (2026-12-07, owner decision): the masthead's identity line carries a
  two-item switch, `.gameswitch`: "Retail" as plain text (this page) and "Forever" as the
  page's one link to the owner's WoW: Forever tracker, https://forever.wowspectracker.com/.
  That tracker is a separate public repo (`riles22/wow-forever-tracker`) with its own
  data, rules and deploy, and its
  masthead links back here. Links are the only tie: no data of either tracker is written
  into the other. Static spec and role pages also offer a version switch using
  `src/sister-site.mjs`. On the tracker the switch must never
  cost the bar a row. Measured before it shipped, the two-word form wrapped the bar at
  1000px (60px to 94px) and took a row of its own at 375px (87px to 126px), so under 1100px
  only the link shows, as a chip the height of the patch chip ("Forever ›"), and from 760 to
  1099px the search's flex basis drops from 220px to 150px. On phones it fits because the
  brand mark stays 26px (it used to grow to 32px with a 9px margin under 560px). After the
  change the bar is the same height as before at 1440, 1024, 800 and 600px and 5px shorter
  at 375px. A UI invariant pins the href and that the switch shares the identity line at
  1440, 1024 and 375px. An absolute https href needs no entry in the injection invariant's
  relative-href allowlist.
- **No per-fight view** (removed 2026-12-15, owner decision). The Fight selector read Archon's
  per-boss and per-dungeon tiers, whose data was still Season 1's, so it had been hidden all of
  Season 2. Its code, `data/encounter-tiers.json` and its contract row are in git history, last
  at `649bf2b`. An old `fight=` link is ignored and the rest of the link still applies.
- `spec.tierSet` = the Season 2 set bonuses as fact: `{ set2, set4, asOf, source }`,
  official-notes/datamine-sourced (host-allowlisted). The drawer's "Season 2 tier set"
  box renders it as the primary line with the writeup's `ptr.set2/set4` as commentary
  beneath. **ptr-watch must update it whenever a build's notes touch a set bonus**
  (asOf = build date, source = the forum post) — the tier-set upkeep gate in
  validate.mjs fails the run when a set-touching build highlight lands without the
  spec's `tierSet.asOf` catching up. **While a PTR cycle is open the gate counts
  live-realm entries only** (`tierSetUpkeepBuilds`, since the 12.2 open commit): a
  `realm: "ptr"` set line describes the next season's bonuses, or PTR edits to the live
  ones, so it goes in the cycle's writeup `set2`/`set4` and moves to `tierSet` at the
  season flip. Counted 2026-12-05 UTC, the first Eclipse development-notes post carries
  92 set-keyword lines, which the cycle-blind gate would have forced into the Season 2
  field. Between cycles every entry counts, as before.
  **The next season's set has a box of its own while a cycle is open** (`cycleSetHTML`,
  owner decision 2026-12-05). It is read off the feed at page time (`cycleSetOf`): the
  newest "Season N class set (new design): 2-Set Bonus: … 4-Set Bonus: …" line in the
  spec's cycle entries, plus each later line naming one of that set's bonuses ("Midnight
  Season 3 4-Set Bonus: …"), shown under its piece as "Changed {date}". The writeup's
  `set2`/`set4`/`watch` sit in that box with the cycle's label, and the live box holds
  `spec.tierSet` alone. The cycle's box opens with the drawer and shows in the Both and
  PTR views; the live box shows in the live-only and Both views. Nothing is stored: the
  set stays in the feed until the season flip moves it to `tierSet`.
  `data/specs.json` is the only copy again. The gear explorer kept its own mirror of
  `set2/set4/asOf`, compared by a validate.mjs mirror gate from 2026-08-23 and synced by the
  nightly from 2026-09-05; the mirror, the gate and the sync left with that page on
  2026-10-28.
- `spec.survivability` = Archon's raid survivability tier (merge via apply-metrics.mjs
  `survivability` key) — shown in the drawer's Source ratings box.
- `spec.playstyle` = `{ range: "Melee"|"Ranged", mobility: 1-5, utility: 1-5, complexity: 1-5, notes }`,
  guide-sourced (Icy Veins strengths/weaknesses + difficulty ratings); merge via
  apply-metrics.mjs `playstyle` key (or `complexity` key to merge just that field).
  Surfaced in the **Compare** overlay's Mobility / Utility / Complexity rows.
  It used to feed the **Spec Finder**, a weighted-scoring quiz over the whole roster —
  **removed 2026-08-05** (owner) along with its CSS, its 281-line IIFE and its
  `view=finder` deep link. `.fopt`/`.fopts` and the `.finder-*` overlay shell survive it:
  The Ladder's series picker uses the former, every modal on the page uses the latter, so
  the names are legacy rather than dead code. Keep harvesting playstyle — Compare reads
  it — but there is no longer a quiz to feed, and `docs/finder-audit.md` is history now.

### `data/sources.json` — source registry
Kinds: `tier-list` (toggle button + consensus; needs `scale`), `metrics` (numbers in
drawers), `notes-feed` (PTR build feed), `reference` (footer link only), `community`
(community-layer registry entries). Each has `pages[]` with `bracket`, `role`,
optional `label`, `url`, `snapshot` (ISO date) and optional `published` (the date the PAGE
states about itself — never later than `snapshot`).
Optional **`seasonVerified`** (`"s1"|"s2"`, per page — written by refresh-tiers'
era-verify step) records which SEASON the page actually described at refresh. The
permanent rule (S2 transition, DECISION 1): a list feeds a bracket's consensus only when
its page for that bracket describes the current live season (`PHASES.liveSeason`,
normalize.mjs — the single era vocabulary; the 12.1 launch and every later cycle is a
config edit there + SNAPSHOT_PHASE, pinned by a test so the flip is deliberate).
Mid-transition the consensus honestly shrinks ("consensus of 2") and recovers as pages
update; the toolbar count, Source select and footer registry all say who is lagging —
and since 2026-08-19 the toolbar says BOTH brackets' counts when a transition splits
them ("consensus of 3 (raid) · 4 (M+) sources"), because one number would overstate a
bracket. Pages marked **`ancillary: true`** (Archon's survivability and Heroic-rankings
pages — metric inputs, never letter inputs) are OUTSIDE the season gate
in both `sourceSeasonOk` and `aheadSeasonFor` (2026-08-19 audit, C1: Archon's retired,
un-reverifiable S1 per-dungeon page was keeping its fully S2-verified M+ lists dark).
The flag is registry structure — Gate-0 protected, added only as a reviewed human edit.
**The rule cuts BOTH ways, and until 2026-08-09 only one direction existed.** Seasons were
compared for equality alone, so "behind" and "ahead" were the same fact — then Wowhead
published its Season-2 lists early and every surface said it was *lagging*. `PHASES` now
carries **`seasonOrder`** (oldest first, declared — never string-compared, or "s10" sorts
below "s2") and **`seasonLabels`** (`s3`, label "12.2", was declared on 2026-12-01, ahead
of its cycle: a page that turns out to describe Season 3 can be recorded as ahead instead
of failing validation, and `--frozen` can resolve the 12.2 season; `liveSeason` did not
move); `aheadSeasonFor(source, bracket, liveSeason)` returns
the season an outlet has moved ahead to, or null. Two refusals are deliberate: a bracket
whose pages are split across seasons (mid-rebuild) returns null and the source goes DARK
for that bracket — out of the consensus and out of the forecast, never mixing two seasons
in one term; and a bracket carrying `seasonVerified` on some pages but not others THROWS,
because the field is agent-writable and an unwritten one would silently switch 27-46% of
a raid forecast.

**Two things consume "ahead", and they are different lanes:**
- **`nextPatchTierSources`** (= `era: "ptr"` OR season-ahead) is the 12.1 forecast's
  external-letter input — see `ptrTierRead` under the projection. Keying on SEASON rather
  than `era` is what makes the flip free: the outlet leaves the forecast and re-enters the
  consensus with no owner action. **Do not "fix" this by retyping a live source to
  `era: "ptr"`** — measured, that nulls 80 of 80 consensus cells at the phase flip, because
  `consensusFor` drops non-live era BEFORE the season test.
- **The FROZEN LANE** (`data/season-final.json`, `frozenLettersFor`) supplies that outlet's
  LAST letters about the live season, so the mean keeps its composition. Contributors are
  tagged `lane: "frozen"` with `frozenAsOf`. Without it, an outlet flipping recomposes the
  mean and the ▲▼ engine narrates a registry decision as spec movement (16 cells the night
  Wowhead flipped, the largest on record); if all four flip before the phase flip the column
  blanks entirely (measured: 80 of 80 null). Restoration is exact — 0/80 tier, score, spread
  and perSource-set diffs against the pre-flip commit. Staleness cost at Wowhead's own
  observed rate of S1 change: **0.24 letters of 80** over nine days.
  The archive is **derived and append-only**: `node src/freeze-season.mjs` walks git history
  for the newest commit whose own `sources.json` still verified that page at the live season
  and lifts that commit's letters, never overwriting an existing record, erroring rather than
  guessing. **Never hand-write it.** It runs in the nightly's publish job between Gate 0 and
  Gate 1 (publish has `fetch-depth: 0`; the refresh job's shallow checkout cannot answer the
  question, which is why it is not agent-side) and as step 4 of a local run. Gate 0 treats it
  as immutable alongside `required-sources.json`/`scales.json`, so an agent that writes it
  fails the night red. The READ side goes cold by itself at the flip: the lookup is keyed by
  season, so `seasonFinal[liveSeason]` is simply absent — measured, consulted in 0 of 80 cells.
  **The WRITE side does not, and that asymmetry was a real defect** (fixed 2026-08-11).
  `sourceSeasonOk` is a bare inequality: it is equally false for an outlet that has moved
  AHEAD and one lagging BEHIND, so freeze-season froze both. Simulated at the flip, method and
  archon — both still s1 — each gained raid+mplus records lifted from `e65332a`, the commit
  that *added* `seasonVerified` and where no page carried it, because the loose test matches
  vacuously wherever the field is absent. That is 159 letters of stale opinion written as a
  permanent record (the archive is append-only), moving 36 of 80 consensus letters, with no
  self-repair and nothing in validation to catch it — `validate.mjs` checks membership, era,
  roster and scale, never direction. The gate is now `aheadSeasonFor(...) != null`, and the
  history walk requires an **explicit** `seasonVerified === liveSeason` so it throws "Refusing
  to guess" rather than landing on a pre-2026-08-05 commit. A lagging outlet simply drops out
  of the consensus, which is what DECISION 1 already specifies.
Optional **`era`** (`"live"` by default) distinguishes PTR lists. An
`era: "ptr"` list can supply its own letters and inform the forecast.
`consensusFor` excludes it and the live-only view disables its dropdown
option. Validation rejects unknown eras and a registry with no live tier list.
The `icyveins-ptr` source (the 12.1 cycle's M+-only PTR list) was retired
in the 2026-08-18 flip commit — removed from the registry, ratings and contract, its
letters superseded by the live Icy Veins S2 pages. Its scale deliberately REMAINS in
`data/scales.json` (test-pinned) as the template for the next cycle's era-gated source,
and the retirement one-shot's pin now guards the next flip rather than this one. All URLs must be https:// —
validation enforces it, plus host allowlists on every agent-writable URL field
(creator-take/metaNote citations, writeup + tier-set sources, community discord/creator
links, PTR build-feed links — the approved-host sets live in `src/validate.mjs`; a new
legitimate host fails the run red and is added there as a reviewed code edit).

### `data/scales.json` — tier scales + normalization
Each scale maps tiers onto one 0–100 axis; consensus = mean of available tier-list scores
mapped through `consensus.bands`, divergence dot when spread ≥ `spreadThreshold`.
The letter comes from the exact mean. The printed score is that mean rounded, held inside its
letter's band (`shownScore`, 2026-12-15): Brewmaster Mythic+ had read "B 58" beside "A from 58".
Older snapshots keep their saved scores, and `savedScore` corrects them when they are read.
**`spreadThreshold` is 40 since 2026-12-05** (owner choice after a visitor audit; it was
22, which marked 66 of 80 cells, 37 of 40 in raid, so ± stopped meaning anything). At 40 it
marks 24 of 80 on that day's data. Display only: it changes no letter, score or snapshot,
and the frozen Season 1 archive keeps the 22 it recorded. Every sentence on the page that
explains ± reads the number from the payload (`SPREAD_MIN`), so it needs no prose edit.
Adding a tier-list source = config edit here + registry entry + backfill. No code changes.
**`consensus.bands` is mirrored in prose in two places in `template.html`** (2026-08-05):
the always-visible note above the grid ("S from 88 up") and the legend's full band line.
Editing the bands means editing both — a visitor reading a stale threshold off the page
is the same misattribution problem the column qualifiers exist to prevent. Adding a
*source* still needs no code change; only moving the BANDS does.

### `data/ptr-builds.json` — the patch feed: PTR builds, live tuning, hotfixes, patch notes (newest first)
Per entry: `{ date, kind, realm, patch?, label, forumPostNumber, forumUrl, wowheadUrl,
icyveinsUrl, specsAffected[], highlights[] }`.
**`realm` (`"live"` | `"ptr"`) records WHERE an entry happened, and it — not `kind` —
places the entry in the drawer** (2026-09-26, 12.1.5 prep). Kind describes the citation:
a live "Class Tuning Incoming" post is `kind: "build"` because it has a forum post, and a
PTR hotfix round is `kind: "hotfix"` because it has only a Wowhead round-up. Placing by kind
misfiled six entries, verified against the live pages: the 07-16 and 07-31 PTR hotfixes sat
under the live heading, and the live 08-15, 08-22, 08-28 and 09-18 tuning posts under "PTR
development notes". Those six carry an explicit realm now; every other entry keeps the kind
default (`build` → ptr, anything else → live — `buildRealmOf` in render.mjs), which is
correct for each of them. **validate.mjs requires `realm` on every entry dated on or after
`BUILD_REALM_REQUIRED_FROM`** (the landing date; that constant is its only home — the tests
import it, so moving it is a one-line change; the `SIM_TIER_REQUIRED` pattern) — an explicit
field rather than a date rule, because a liveSince rule misfiles the 08-15 post and a rule
keyed on the patch-notes date breaks at the next PTR cycle. An entry dated BEFORE the cutoff
still validates without one, so a merge or backfill of a live `kind: "build"` post must add
`realm: "live"` by hand: without it the post lands in the PTR lane and, while it is the
newest entry, flips the masthead stamp to "Latest PTR build:". Realm is presentation only: the
outlook tally, projection and consensus are unchanged by it (deep-compared on landing).
**`patch`** is a dotted version with ONE spelling per patch (`"12.1"`, never `"12.1.0"` or
`"12.01"` — the Shipped blocks group by the string), required on `kind: "patch-notes"`,
whose realm is always live, and on every `realm: "ptr"` entry from the same cutoff. On
EVERY kind it is never newer than the displayed live patch (`displayedLivePatch` in
normalize.mjs: a cycle's label once it has dropped " PTR" at launch, else
`PHASES.livePatch?.label`, else `liveLabel` — whatever the masthead's "Live:" stamp names,
and a build test holds the two in step; while a cycle is on the PTR the stamp reads "PTR:"
and the live patch is livePatch, else liveLabel). The one exception is a `realm: "ptr"` entry while a PTR cycle is open, bounded
instead by the cycle's patch: `PHASES.ptr.label` with a trailing " PTR" stripped (the label
reads "12.2 PTR" while the patch is on the PTR and "12.2" after launch, and both mean 12.2,
as in `predictionSeason` in snapshot.mjs). So a patch's consolidated notes cannot enter the
feed as patch notes before the site shows that patch live, and between cycles not as a PTR
build either, provided the entry names the patch its source names. **Validation checks the
labels, never the content**: `realm` and `patch` are read off the post by whoever logs the
entry and never verified, so any mislabel to an accepted value passes with 0 errors and,
outside patch notes, votes in the outlook tally — a PTR entry naming the live patch; a
`realm: "live"` build or hotfix with no `patch` (optional on live entries) or naming the live
patch, carrying next-patch material; and, while a cycle is open, the cycle patch's
consolidated notes logged as a PTR build (log them as patch notes once the patch launches).
All are on the logger. Next-patch material posted early goes in the run report instead, and while
`PHASES.ptr` is null PTR builds and hotfix rounds for an upcoming in-season patch (as
12.1.5's were before it went live) are not logged here at all (ptr-watch skill). Canonical source: the official forum thread
(`thread` key) — each PTR build is a new reply post, machine-readable via Discourse
`.json`. **A new patch cycle means a NEW thread** — re-discover via Wowhead news RSS.
**`specsAffected` and `highlights` must agree** — a coverage gate in validate.mjs fails
the run when a spec named in `specsAffected` receives no line that `specBuildChanges`
would surface (class-wide lines count, via build membership). Added 2026-08-01 after an
audit found the four earliest builds under-distilled at seeding: build #1 named 39 specs
but carried 6 lines, so 30 specs' 12.1 changes reached no drawer and never entered the
outlook tally for six weeks — every field individually well-formed, the two just never
checked against each other. All four (#1/#6/#10/#11) were backfilled from the forum
posts; drawer coverage went 118 → 190 spec-build entries.
Dense builds use ONE consolidated line per spec (see #16) — which is why
`classifyHighlight` requires clause unanimity; see PROJECTION_VERSION v4.

**`kind: "patch-notes"` is the consolidated LAUNCH notes and is a different animal**
(2026-08-07). Kinds are `build` (default) | `hotfix` | `patch-notes`. The patch notes are
the **authority on what actually ships** — where they differ from a PTR build, they win,
and the drawer says so: they render in their own gold "Shipped in {patch}" block above a
"How it got here — PTR development notes" list, because stacking them as one undated pile
read as redundant AND implied the superseded incremental figures were still live (Holy
Priest's +10% then +5% are superseded by the notes' +16%). The drawer's three lanes, as of
2026-09-26: **"Live Season N tuning"** (every live-realm entry, named for the season since
it spans that season's patches), then **one "Shipped in {patch}" block per patch, newest
patch first** — every block but the newest adds that the newer patch notes supersede it
where they touch the same values — then the PTR history. (Until 2026-09-26 this was a
single "Shipping/Shipped in 12.1" block and a hotfix-only live lane keyed on kind.)
**The era views place feed entries by realm too** (audit 2026-10-04 F76, owner decision 5
of 2026-12-01). With a cycle open, the live-only view keeps the live lane, the Shipped
blocks and their NEW badges and hides only PTR-realm entries; the Both view shows the
whole feed; and **the PTR view shows the PTR-realm entries only** (owner decision
2026-12-05, which replaced decision 5's "the Both and PTR views show the whole feed" for
the PTR view: "if you are looking at the 12.2 PTR tab, you should mainly see stuff for
12.2"). One predicate, `feedEntryShown` in template.html, decides for both the
drawer lanes and the badge, from the payload's resolved realm. Until decision 5, both gates
(`showCycle` in drawerHTML, `newBadgeHTML`) hid the WHOLE feed and every badge in the
live-only view during a cycle, live entries included. Between cycles nothing changed, and
fixture-driven "cycle open:" UI invariants pin all three views.
**With a cycle open, its entries lead the drawer** (owner decision 2026-12-05, after the owner
found no 12.2 content in the cards): a fourth lane, "{cycle label} changes" (`cycleEntry`:
realm `ptr` while a cycle is open, which render.mjs `specBuildChanges` already limits to the
cycle's patch), comes first and opens with the drawer, in the Both and PTR views. Before it
the cycle's notes sat last and folded under "How it got here — PTR development notes", a
heading written for a patch that had shipped. A line describing the next season's set
("Season N class set (new design):") keeps what it says before the marker and points at the
tier-set box for the bonuses instead of repeating them. Between cycles there is no such lane
and every PTR-realm entry is "How it got here" history, as before.
**The PTR view keeps to the cycle** (same decision): beyond the feed, it drops the live set,
the Fight profile, Source ratings and a closed cycle's PTR numbers (metrics and Dummy Dome,
which stay in Both with their "measured before" note), and opens the cycle's forecast, takes
and meta outlook. `cycleOnlyView()` in template.html is the one test. The opening line counts
what the cycle's notes give the spec ("12.2 PTR: a new Season 3 tier set and 2 other
changes", `cycleChangeCount`) where it said "No 12.2 analysis has surfaced" beside 50 lines
of Blizzard notes.
**The PTR view's tier columns are our forecast for the cycle** (owner decision 2026-12-05,
"Yes, switch them"; they had stayed the live consensus, so 12.1 letters sat over cards that
keep to 12.2). `setEra` in template.html moves the lens to "Ours" on entering the tab and
remembers the one it replaced; leaving restores it, unless the reader picked another lens
inside the tab, which stays. A deep link with `era=ptr` and no `src` opens on the forecast,
and an explicit consensus pick in the tab is written to the URL so a reload keeps it. Only
while the live computation is the forecast (`ptrTabLens`: a cycle open and no frozen record
as the column). Both and the live tab show whatever the View picker names, as before. The
note above the grid speaks only when the reader has picked other letters in the tab, and
names the live patch (it said "12.0.7" outright until the change before this one).
**They are excluded from the outlook tally, and being authoritative is exactly why.**
The tally counts LINES; the notes are one paragraph per spec restating the whole patch, so
mechanically they are unreadable to it: 34 of 49 lines classify null (a paragraph holding
both buffs and nerfs fails the unanimity rule), which would silence 28 of 40 specs if they
were the only input, and the ones that do classify can be flat wrong — Holy Priest's line
("All healing +16% … mana cost -30%") scored as a **nerf**. Counting them *alongside* the
builds also double-counts, since every launch line restates builds already tallied.
Verified before the change: all 40 specs present in the notes also appear in earlier
builds and none relies on them as its only source, so excluding them loses no signal;
0 outlook directions moved, 12 specs' stated line counts were corrected, and a phantom
nerf disappeared from Holy Priest. `PROJECTION_VERSION` deliberately NOT bumped — outputs
are numerically identical, so the snapshot series stays comparable.
**The honest limitation this leaves:** the tally measures the direction of tuning ACROSS
THE PTR, not the shipping delta. Revisit after the forecast report card, with the weights
unfrozen.

### `data/community.json` — curated community links
Per class: verified Discord (name + invite from wowhead.com/discord-servers, render via
r.jina.ai) and creators `{ name, credential, url, latest, verifiedDate, specs? }`. Add
only verified entries; prefer Wowhead/Icy-Veins/Method guide authors. **`specs`** is
optional per-creator spec scoping — the specs of that class the creator is actually
credible on (absent = whole class). Creators specialize (Obli = Frost/Unholy DK, not
Blood); watch-creators only attributes takes within a creator's scope so a DPS creator
never lends authority to their class's tank/healer spec. `transcribable: false` marks a
guide-byline/Discord-only authority (SimC devs, guide writers) — a display "who to read"
link the transcript pipeline skips (shown with a 📖). `sites[]` holds class
community-site links (Peak of Serenity, Dreamgrove, etc.); `altDiscords[]` holds
secondary spec-specific Discords (Death's Advance, Focused Will, …). Top-level
**`generalCreators[]`** is the cross-class PTR-news lane (e.g. izen): polled by
watch-creators for build/tuning LEADS (verified against the official forum before
logging) and linked under the build feed — never a specialist per-spec take authority, by
construction (the take-scope validation only reads `classes[].creators`). Their per-spec
season/meta OUTLOOK reads land in a SEPARATE `creator-takes.json` `metaNotes[]` lane
(sentiment positive|negative|neutral|mixed, cited + dated), rendered as a distinct "Meta
outlook" drawer section — validation requires a `metaNotes` author be a `generalCreators`
entry, so the news-lane generalists stay firewalled out of the specialist `takes[]` /
consensus layers while their meta commentary still surfaces per spec. One disclosed
exception: the newest bracket-scoped, non-superseded read nudges the 12.1 projection
±3, named in that projection's basis string. With a cycle open, only reads dated inside
it whose `patchContext` names its marker count (the forecast section above).

**Discord takes** (owner decision 2026-12-06, "server-marked experts"). A take may come
from a class-Discord post: it carries `via: "discord"` and `sourceLabel` "<Who> (<Server>
#channel) — Discord" and no `url`, and it joins the expert panel exactly as a video take
does (one vote per creator, same shrinkage, same bracket scoping, same healer/tank
band rule). Its author must be a `classes[].creators` entry carrying **`discordMark`**
`{ server, role, verifiedDate }`: the role the server itself gives them (Theorycrafter,
Expert, a spec's Staff or Team, MVP, a spec veteran role), read off their profile in
that server, and `server` must be the class's `discord.name` or one of its
`altDiscords`. The scan adds the entry with the mark when it finds a marked author, so
there is no separate registry step, and the usual spec scope applies. A creator with a
mark and no link carries no `url` and must be `transcribable: false`. A take whose
author has no mark fails validation, as does a `sourceLabel` without `via`, or a Discord
take carrying a `url`. Discord takes so far are all `sentiment: "mixed"` because none of
the posts graded the spec overall; a buff or nerf sentiment needs the post to say so.

### `data/known-bugs.json` — bugs in a spec's kit (display only)
`{ _comment, checkedThrough?, bugs: [...] }`, each `{ id, class, spec?, realm, patch, title, detail?,
reported, source | sourceLabel, status, fixed?, fixedSource? }` (owner decision
2026-12-06, "Drawer + row marker"). A bug with no `spec` is class-wide and shows on every
spec of the class. `realm`/`patch` follow the patch feed's vocabulary and place the bug
in the era views by the same `feedEntryShown` predicate, so the live-only view never
shows a 12.2 PTR bug. Exactly one of `source` (a `WRITEUP_HOSTS` URL) or `sourceLabel`
("… — Discord"); `reported` is the date the source said it. `status: "fixed"` needs
`fixed` (not before `reported`) and `fixedSource`, the official hotfix or notes post
that says so; ptr-watch marks a bug fixed from those notes and never deletes one.
**Bugs never move a letter**: nothing in render.mjs's consensus, projection or outlook
reads them. The page shows them twice: a "Known bugs" section in the drawer's left
column (open first, newest first, fixed below with the fix date) and a red **BUG** mark
in the row beside NEW (`BUG·2` for two) counting the open bugs the current era view
shows. Activating the mark opens the drawer on that list through the NEW badge's
`openFreshInfo`. The digest lists new bugs and bugs marked fixed. A UI invariant
("known bugs: …") pins the count per era view, class-wide reach, the focus target and
the order.
**Open bugs are re-checked, and the check leaves a receipt** (owner request 2026-12-08).
Until then ptr-watch's step 3e (then numbered 3c) left a trace only when it closed a bug, so a run that
skipped the step and a run that found nothing looked the same, and a Discord scan only
looked for new posts. Now `checkedThrough` is the date of the newest patch-feed entry the
open bugs were compared with: ptr-watch compares them with every entry of their realm (and
PTR patch) dated after it, moves the date and logs the ids, whether or not one closed.
Validation refuses a date after the newest feed entry. The digest carries one line from it
(`bugCheckLine` in digest.mjs): "Known bugs: N open, compared with the patch feed through
…", or, when an entry that could hold a fix is newer than the check, the entries still
owed. That line is a report, not a gate: a skipped check reaches the owner's morning email
and blocks nothing. The page does not show the date. Each `discord-scan` goes back to
where every open bug was reported (its step 3). A fix the server reports with no official
note behind it does not close the bug, since `fixedSource` is an official citation: the bug
stays open and its `detail` says "Reported fixed in … on …; no official note says so yet."
First check 2026-12-08: the eleven open 12.2 PTR bugs against development-notes posts 6
and 7, none named as fixed.

## Refresh workflows

### Run manifest + integrity gates (2026-07-14 security audit + same-day re-audit)
`data/required-sources.json` is the machine-readable refresh contract — every source a
full refresh must account for, with staleness thresholds, row-count floors, a
row-drop limit (`maxRowDropPct` vs the last committed state), mass-movement
anomaly limits, and per-source churn limits (below). `data/run-manifest.json` is the per-run status file: one
honest result row per requirement (`success | partial | unreachable | blocked |
parse_error | skipped`; everything but success needs a `detail`; every row carries
`previousAsOf`/`newAsOf` — the stored dates before/after the run, null for undated
feeds, never regressing), plus `run`, a full
ISO `startedAt` (required — the heartbeat's precision signal; must be a FRESH
instant, ≤12h old at gate time), `summary`
(becomes the nightly commit message), and optional `anomalyAckProposal` (the agent's
cited evidence FOR a human ack — **the anomaly gate itself only accepts the
human-supplied `anomaly_ack` workflow input**, and the churn gate only its own
`source_churn_ack`, never anything agent-written; a
manifest carrying the old `anomalyAck` field is rejected outright).
**The nightly's run notes go in `runNotes`** (2026-12-15): one optional list of plain
strings per skill, `{ "ptr-watch": ["…"], "watch-creators": […], "refresh-tiers": […],
"refresh-metrics": […] }`, saying what that skill did, found and left open. Since the
2026-12-12 switch to the default permission mode the runner cannot write under
`.claude/` (Claude Code protects that path and no allow rule overrides it), so four days of
`log.md` entries were lost. Publish copies the notes into each `log.md` as one entry
(`src/check-skill-logs.mjs`: one line each, at most 20 of 1,500 characters), and writes a
receipt of source results for a skill with none. Write them fresh each run; a recovery agent
keeps the primary's and adds its own. A malformed note is dropped and never fails the night.
Local runs edit `log.md` directly and leave the field out.
`node src/check-refresh.mjs --manifest` enforces the contract in
the nightly publish gate — "success" claims are cross-checked against the actual stored
snapshot/asOf dates (metric families use COVERAGE dates: the min-th-freshest row, so
one fresh row can't vouch for a stale cut) and, for WCL rows, against
`wcl-fetch/evidence.json` from the deterministic fetch step — so quiet skips and
dishonest rows fail the publish. **Every full refresh — nightly or local —
ends by updating the manifest**. A partial desktop catch-up leaves it intact.
The [heartbeat](.github/workflows/freshness.yml) checks first-parent history
for a nightly manifest update and a desktop source-registry update separately
(`src/refresh-history.mjs`). A snapshot alone advances neither clock.
The heartbeat keeps one auto-closing alert issue listing every violation
past thresholds, and comments only when the violating set changes. Its RUN goes red
only on a new key, a pipeline-level key, an untrustworthy check (fail-closed), or a
Monday reminder for a key no dated `acceptedStale` entry covers (a lapsed acceptance
counts as a new key) — see the heartbeat paragraph under the nightly automation below.
The committed manifest is always the PREVIOUS run's record — never evidence about the
current run, and its standing skip/unreachable explanations never excuse skipping
again: each run attempts every requirement fresh and rewrites the file (fresh `run` +
`startedAt`); the nightly publish gate hard-fails on an unchanged manifest file.

**The per-source churn gate** (2026-10-06, audit 2026-10-04 F2). The anomaly limits count
CONSENSUS moves, and the consensus is a mean of four lists, so one outlet rewriting its
own list arrives diluted to about a quarter. Replayed, the 2026-07-09 Method incident (a
one-tier shift on 35 of 40 M+ letters) made 9 consensus moves, and an all-S rewrite of
Method's raid list made 23 with no two-band move: both pass. The anomaly gate never
caught July 9; the agent did. `checkSourceChurn` (check-refresh `--manifest`) counts each
tier-list source's own letter→letter changes per bracket against HEAD (a letter arriving
or leaving, or a spec added or removed, is a coverage event and does not count) and
fails when more than 25 of its letters changed or more than 10 of them moved two or
more places on the source's OWN scale (`sourceChurn` in `required-sources.json`; a
letter the scale does not hold counts as two-step). A
source+bracket whose `seasonVerified` advanced that night, ranked by
`PHASES.seasonOrder`, is exempt for that night only, so a re-merge landing a night later
needs the ack. The waiver is a THIRD human-only input, `source_churn_ack`, with no
fallback to `anomaly_ack` or `value_move_ack`, forwarded to the same three check-refresh
steps as they are. It waives exactly the `source:bracket` pairs it names
(`method:mplus — <reason + citation>`); the agent's evidence still goes in
`anomalyAckProposal`. The error text starts "mass-movement anomaly", so both agent
prompts' single completion exception covers it. Calibration: 25/10 fires on none of the
64 commits that changed `specs.json` from 2026-08-20 to 2026-10-06, but the margin is
thin (two changed exactly 25 letters, two reached 9 two-step), and the first proposal,
20/8, fires on four of them.

**The season-label ratchet** (2026-12-01; audit 2026-10-04 F27, delta audit 2026-12-01 N2).
`seasonVerified` is agent-writable, and the label alone decides whether a whole list is in
a bracket's consensus. `checkSeasonRatchet` (check-refresh `--manifest`) compares every
registry page with its HEAD self and fails when a label went back to an earlier season
(ranked by `PHASES.seasonOrder`) or lost a label it had. Forward moves, first labels and
pages new that night pass. Before it, Method going from s2 to s1 made 9 consensus moves on
2026-12-01 and passed every gate, and a deleted label changed nothing that night but would
have re-admitted a lagging outlet at the next season flip. It also closes a route through
the churn gate's exemption: a rewritten list plus one page marked s3 passes as a season
advance, and setting the label back the next night would have put that list in the live
consensus with 0 errors (replayed with "s3" in the order). Now the label cannot return, so
the list stays out of the live consensus. There is no ack and no workflow input. The agent
restores the committed label, keeps the letters as verified and records the row `partial`
with the season the page shows; if the committed label is the wrong one, a person corrects
`data/sources.json` by hand in a reviewed commit and checks that source's letters against
the page, and removes any `data/season-final.json` record the wrong night froze. Replayed
over the 227 commits that changed `sources.json` from 2026-07-02 to 2026-12-02 (49 label
changes), it fires on none. It does not catch a false advance itself: nothing here can
tell a real s3 page from a page wrongly marked s3.

**The degraded-source hold** (2026-12-05, audit 2026-10-04 F3). Hard rule 1 says a source
the run could not read keeps its stored data, and only the collector-fed families were held
to it (`check-stable-metrics.mjs`, `check-wcl-metrics.mjs`). `checkDegradedHold`
(check-refresh `--manifest`) holds every requirement whose row is `unreachable`, `blocked`,
`parse_error` or `skipped` to HEAD: everything it owns must equal the committed state, its
data and its registry page fields (`snapshot`, `published`, `seasonVerified`, …) alike.
What a requirement owns is read off its own probes in `required-sources.json`, never a
field list: a `pages` date probe owns the pages it matches, `ratings` the source's letters,
`metrics` and `leaderboardChecks` the rows they match, `fightProfiles`, `ptrDummy` and
`survivability` those spec fields.
Registry pages no `pages` probe matches (Archon's three "Heroic rankings" pages, every page
of a metrics source) belong jointly to that source's requirements without a `pages` probe,
and anything owned jointly is held only when every owner is strictly degraded. The PTR
feed and creators have no probes and own nothing here; the closed-cycle PTR series and
Robydoby belong to no requirement. Absent equals null and key order is ignored. `partial`
is left out on purpose: it means some of the source landed. Before this, a run that
changed Icy Veins letters under a `blocked` row, or moved an Archon number 3% under
all-`blocked` Archon rows, passed every gate (the value-move limit is 60% a row). Replayed
over the 182 commits that changed `data/run-manifest.json` from 2026-07-14 to 2026-12-05
(177 of them nightlies), it fires on none of 1,741 strictly degraded pairs, every one of
which owns data; held to the same rule, 147 of 593 `partial` pairs would have fired. There
is no ack and no workflow input. The agent restores what the source owns from HEAD, or,
if the run did read some of it (a page's `published` date, say), records the row `success`
or `partial` with what it read. A local catch-up that keeps the nightly's manifest prints
one such line for each source it refreshed (local-run skill, step 5).
Since 2026-12-28 a `ratings` probe also owns the letters waiting for a second read (`pendingRatings`).
Archon is blocked in every nightly, and until then a waiting letter could be dropped, added or
changed there without a finding. None ever was: replayed over the ten nightlies from 2026-12-21 to
12-28, seven of which carried 1 to 13 waiting letters, the wider hold fires on none.

### Tier lists (every `tier-list` source — currently Icy Veins / Method / Wowhead / Archon)
*(WoWMeta was retyped to `kind: "metrics"` on 2026-07-31 — its letters clustered on player
count, not performance, and its HTML transport served a 130-day-old prerender. It now
publishes `lowerBound` as a number; recipe in the refresh-metrics skill.)*
Follow [refresh-tiers](.claude/skills/refresh-tiers/SKILL.md) for the
registered pages, transport, era checks, application and verification. For
Archon, use `src/archon-capture.mjs` on browser reads. Only Mythic throughput
and M+ score supply letters. The extra Heroic pages supply numbers only.

**`icyveins-ptr` LEFT this loop at the 2026-08-18 flip** (added 2026-07-31, retired with
the cycle): the live Icy Veins S2 pages carry its letters now, and the source is out of
the registry and the contract. The rules it taught survive for the NEXT cycle's era-gated
source: era-verify the OTHER way (the page must self-identify as the NEXT patch, never
the live season), **TBD is written as explicit `null`** (never omitted, never guessed),
and the page's own `published` date rides alongside `snapshot`.

### Metrics (Warcraft Logs / Murlok / Archon numbers / SimC / Mythicstats / Bloodmallet / Robydoby)
1. WCL: the deterministic pre-agent `src/fetch-wcl.mjs` now collects supported WoW
   `dps`/`hps` via `src/wcl-live.mjs`. Read `wcl-fetch/evidence.json` and `updates.json`;
   only the credentialed collector may fetch or derive these values. It merges separate
   **Leaderboard median DPS/HPS (S2 Mythic/M+10: encounter, top 100)** rows with sample
   provenance. Run `node src/check-wcl-metrics.mjs` before finishing; publication checks
   against the independent pre-agent artifact. These numeric series never feed letters.
   A refused merge (`merge-failed`) lands nothing: both leaderboard manifest rows are
   `parse_error` with `evidence.detail`, every WCL row stays exactly as committed, and
   the rest of the night still publishes while the refresh job goes red as the alert
   (owner decision 2026-10-27; before that it blocked the whole night).
   **A thin board does not answer to the per-row value-move limit** (2026-11-11). A row
   whose COMMITTED value came from a board under one full page (`sample.hasMorePages:
   false`) is a median of a handful of entries and steps hard as kills land, so
   `checkValueMove` prints a move past `maxValueMovePct` on it as a `thin leaderboard:`
   note instead of an error. Fury Warrior's Mythic Ula'tek row (12941 on 14 entries, then
   152026 on 30) blocked six nightlies, 11-05 to 11-10, before this. Full boards keep the
   row limit and every family keeps the family-median limit; a row with no collector
   `sample` gets no pass.
   The fixed recipe covers 9 raid bosses (zone 53, partition 2 "12.1.5" since the reviewed
   switch of 2026-10-26, Mythic difficulty 5, size 20: the eight 12.1 bosses plus Kith'ix
   3513, which joined in that switch; excludes world boss Nymrissa 3379) and 8 dungeons
   (zone 55, partition 1, difficulty 10, size 5, exactly +10). WCL bracket **9** selects
   +10; bracket 10 selects +11. Validate the source bracket metadata AND returned key
   levels every run.
   It reads page 1, up to 100 ranked ENTRIES per spec per encounter, with at least 10
   required. An entry with a zero amount (no damage or healing recorded) is skipped and
   counted as `zeroAmountEntries`, never part of `n` (owner decision 2026-10-27; it used to
   void the cut). Entries may repeat characters. Keep each encounter separate; no pooled
   raid median, no unique-player claim, no all-population percentile, no recent-week
   claim. `asOf` is the newest included log date; `sample.observedAt` is the collection
   time and the visible range shows the oldest/newest included log. DPS means WCL-ranked
   DPS (including the provider's attribution rules), never inferred raw DPS or rDPS.
   **Correction 2026-09-05:** the official API schema defines `rdps` as FFXIV-only.
   Earlier 'WCL rDPS outage' diagnoses were incorrect. OAuth/GraphQL WoW dps/hps work.
   Exact aggregate population medians still have no verified sanctioned endpoint, and
   public statistics pages return verification challenges. Keep `wcl-live-raid/mplus`
   honestly unreachable and their old values/dates unchanged. Since 2026-10-06 (owner
   decision) their `maxAgeDays` is null, so the freshness heartbeat no longer age-checks
   them; the manifest row, the evidence cross-check and the row floor still apply. The NEW requirements
   `wcl-leaderboard-raid/mplus` report the supported series independently, based on the
   collector's bracket status and landed rows. Never use a new leaderboard receipt to
   green the old aggregate requirements. No challenge bypasses or proxy scraping.
   Zones 46/47 are S1 history; zones 52/54/56 are the closed PTR cycle. Their stored
   names and values are retained as historical receipts, not refreshed or reinterpreted.
   The old PTR 'raw DPS/player' labels are historical terminology, not a verified
   description of current WoW rankings. Their recipe code was removed on 2026-12-21 (it had
   been retired since 2026-08-18 and nothing called it). `wcl-probe.mjs` is a
   read-only supported-API diagnostic, not a data refresh. New cycle/zone configuration
   needs a reviewed recipe change; never infer identity from shared names or ID patterns.
   **Partition supersession (guard since 2026-09-25):** WCL has added a partition per
   patch to its raid zones (not reliably to M+ zones), and the `default` flag is not a
   usable signal. When discovery lists a partition above the pinned one or outside the
   recipe's `reviewedPartitions`, that bracket's receipt is `partial` with `supersededBy`,
   rows are still collected from the pinned partition, and the manifest row cannot be
   `success`. A switch is a reviewed recipe commit, never an agent edit. The raid switched
   to 12.1.5 on 2026-10-26, once the probe showed Mythic Kith'ix ranked at all (owner
   decision 2026-09-26) plus parity on the reviewed bosses, both on the new partition. The
   next partition waits for owner review; `wcl-probe.yml` prints its evidence.
   Validation, the update ceiling and the drawer's partition name read `LIVE_LEADERBOARDS`;
   a rank pool may not mix partitions; a test pins `PHASES` and `LIVE_LEADERBOARDS` in
   lockstep. After a switch the nightly retires the older-partition row of each cut WCL
   answered as sparse or invalid on the pin, once that pool has a refreshed row
   (`partitionRetirements` in `fetch-wcl.mjs`, sealed as `retire` in `updates.json`; owner
   decision 2026-10-27). An unreachable cut retires nothing, and the merge still refuses.
   Procedure: `docs/wcl-supported-collection.md`.
2. Murlok meta pages: plain GET (r.jina.ai does NOT work on it).
3. Write `{ "metrics": [...], "profiles": [...] }` to a scratch file →
   `node src/apply-metrics.mjs <file>`; `npm run test:quiet && npm run build`.

### Fight profiles (Bloodmallet)
`GET https://bloodmallet.com/chart/get/talent_target_scaling/castingpatchwerk/{snake_case_class}/{spec}`
per DPS spec; take best-build DPS at target counts 1/2/3/5/8/15. Merge via
`apply-metrics.mjs` (`profiles` key).
**A source's fight-profile pool may only ever hold ONE sim tier, and for bloodmallet that
tier must be RECORDED** (uniformity gated in validate.mjs since 2026-08-15; the recording
requirement — `SIM_TIER_REQUIRED` — since 2026-08-20). Read `simc_settings.tier` off each
chart into `profiles[].tier` — never hard-code the expected value, it moves each season
(`MID1` → `MID2` for S2). Uniformity alone was NOT enough: an absent tier is its own
bucket, so a pool where nobody carried the field passed as one null group. That was the
real state until 2026-08-20 — 0 of 26 profiles had a tier, and a partial merge that simply
OMITTED it passed validation with **0 errors** (verified; with the requirement in place the
same merge now reds with 18). The stored 26 were backfilled to `MID1` from the
refresh-metrics log's own contemporaneous record, changing no sim value or date. `fightLabels`
pools every DPS profile into one flat array with **no provenance key** and derives the
ST/cleave/AoE labels and row tag as within-role percentiles over it, and the tiers are not
comparable: MID2 measured a mean **1.79×** MID1 (range 1.114–2.563, varying by spec AND
target count, so no scale factor reconciles them — and percentiles are scale-invariant, so
"normalising" is a no-op). Merging a partial re-sim therefore publishes *which specs the
source has re-simmed* as if it were spec strength: on the 14-of-27 roster of 2026-08-15,
all 24 "strong" labels would have gone to the 14 re-simmed specs and none to the other 12,
with two specs published as "Low-sims" purely for not being re-simmed yet. **Adopt a new
tier wholesale or not at all.** This is the only gate aimed at MIXING; `check-refresh`'s
value-move guard measures MAGNITUDE and takes a human `value_move_ack`, so the night that
ack is given for a legitimate wholesale adoption is exactly the night a partial merge would
otherwise sail through. Note a wholesale adoption WILL need that ack (64 of 156 sim rows
move >60%), and the "adopt what exists, null the rest" shape is separately blocked by the
row floor (`rows.min` 15) and the row-drop gate (floor 19 of 26, which takes no ack).
**`fightProfile.asOf` is the CHART's own timestamp, per spec — never the run date.** It is in
the payload (`timestamp` / `metadata.timestamp`), and the specs genuinely differ. Stamping today
defeats the staleness gate exactly, because `required-sources.json` measures bloodmallet off
`fightProfile.asOf` itself — for a month that hid 31-day-old sims behind a 5-day threshold
(corrected 2026-08-08). Honest dates mean the manifest row is `partial` whenever upstream has not
re-simmed, and the heartbeat goes red the day the chart dates pass the requirement's
`maxAgeDays` (and on each Monday while they stay past it — `bloodmallet` carries no
`acceptedStale`); that red IS the signal. The threshold is sized to upstream's roughly weekly re-sim cadence
(raised 2026-09-25 — the label in `required-sources.json` records why), so a `partial` row
between weekly re-sims is normal and only a missed cycle reds. Recipe and the transient-error
gotcha live in the refresh-metrics skill.

### Log a new PTR build
Use [ptr-watch](.claude/skills/ptr-watch/SKILL.md) for the full procedure.
Check official notes first. Use the active `PHASES.ptr` marker for the RSS
search, including hotfixes, and check the development thread's JSON for new
posts. Keep live tuning separate. When there is no open forecast cycle,
follow the in-season preview rules.

### Creator transcript breadth — local vs nightly (2026-08-08, owner)
Title-filtering before a transcript fetch is **run-mode dependent**, because the two
transcript sources cost wildly different amounts. A **local run uses yt-dlp and must NOT
keyword-filter** — fetch every unseen video from a tracked creator and let the transcript
decide, bounded by DATE instead of title: only videos published on or after the cycle's
start. **While a PTR cycle is open, as now, that is `PHASES.ptr.since`** (re-keyed
2026-12-01; 2026-12-03 for 12.2); the feed file is not replaced when a cycle opens, so its
oldest date stays 2026-06-18 and cannot bound a 12.2 sweep. **Between cycles it was the
cycle's OPENING build — the OLDEST date in `data/ptr-builds.json`**, 2026-06-18 for 12.1,
since a video predating the cycle cannot discuss it. Take the DATE, never an index: that file is
stored newest-first, so `builds[0]` is the most RECENT build and reading it as the bound
would cut the sweep two months short (this sentence said "first entry" until 2026-08-14).
That bound is load-bearing. Dropping the title
filter alone exposes **435 unseen videos**, not the ~42 the change was reasoning about,
because every newly-added creator has their ENTIRE 15-entry RSS feed unseen (Tactyks 15/15,
J-Funk 15/15, Dorki 15/15, and eleven more) and RSS reaches back years; 182 of those predate
the 12.1 cycle outright. The cycle bound cuts the sweep to ~253. (This said the bound
"moves with the cycle automatically at 12.2" until 2026-12-01; read from the feed it does
not, which is why an open cycle reads `since`.) If a sweep is still too large take
newest-first — never re-introduce keyword filtering as the limiter.
The title is a bad predictor: the 2026-08-08 local run filtered 42 of 47 videos on
titles and thereby skipped **Tactyks and J-Funk entirely**, the two creators added days
earlier to close Protection Paladin and Windwalker, because their uploads read "dungeon
guide" — and a Method guide author's dungeon guide routinely carries spec analysis. The
**nightly keeps the filter**: Supadata requests are metered (`PER_RUN_CAP = 25`
per run), with durable usage tracking and an optional configured rolling allowance.
Do not infer a current subscription from older free-plan limits.
Corollary that is easy to get wrong: **fetch broadly, queue narrowly** —
`pending-transcripts.json` is drained by the paid API, so a local run must not queue the
title-irrelevant videos it happened to fail on. Expect `skipped[]` to grow; that is the
point, since a verified skip costs one fetch once while a title guess costs the take
forever.

### Community link health (occasional)
Re-render the Wowhead Discord index via r.jina.ai; check creator links via YouTube oEmbed
(`youtube.com/oembed?url=...&format=json`). Flag dead invites for manual review — never
auto-replace.

## Ranking comparisons

**Exclude outdated lists** is optional. The build checks each voting page against
the publication and collection limits in `data/required-sources.json` as of the
latest registry snapshot. The broader age banner uses separate display thresholds.
The alternative uses the same consensus math, omits only affected roles and brackets,
and preserves frozen votes. No votes means no grade. Affected spec pages show the
comparison and link to the filtered grid with `fresh=1`. Comparison links preserve
that choice. Published rankings, saved history, forecasts and spec previews stay intact.

The next approved forecast freeze captures a lists-only benchmark alongside the
model. See `docs/122-ptr-cycle-runbook.md` for eligibility and paired grading
at days 14 and 28. A missing prediction stays ungraded.

## Sharing

The drawer's sharePath comes from the same page name as the live spec rankings.
The search title stays stable while the link preview shows the current live raid and
Mythic+ grades. A comparison link reopens the latest data for the selected specs in order.
Copy for Discord also includes the current grades in text because the server never
receives a URL fragment. Neither action posts or includes personal filters or stars.
Spec and role pages offer the nearest rated spec in the same role by published score
for each bracket. Ties favor a higher score, then the first page slug. A shared Raid
and Mythic+ pick gets one link on a spec page. An unrated bracket gets no link.

## Page weight and usability

The build drops standalone maintainer notes in authored style and script blocks
before substitution and hashing. Reserve lines starting with `// ` or `/* ` for those
notes. The home page uses UTC days for log samples and cuts, skips repeated success
text and carries only the forecast inputs used by the UI. Full data stays available
to reports. The feed creates older entries on first expansion.
Build tests limit the home page to 2240 KiB raw and 416 KiB gzipped, and individual
spec and role pages to 160 and 24 KiB respectively. Allow for regular data growth.
`test/landing-ui.test.mjs` checks keyboard and touch navigation at 320px, verifies
rankings at DOM ready and checks the first role filter by the next frame. Timings
are local diagnostics.

## Layout

```
data/     specs.json · sources.json · scales.json · ptr-builds.json · community.json ·
          community-overrides.json (OWNER-curated community edits, applied at prebuild; agents
          may not edit it — Gate 0 checks the file itself before applying it, so an agent edit
          fails the night red —
          see apply-community-overrides.mjs) ·
          creator-takes.json (qualitative layer — cited specialist takes[] + general-creator
          metaNotes[] season/meta outlook, never tiers) ·
          required-sources.json (refresh contract: required sources, staleness thresholds,
          row floors, anomaly and per-source churn limits) · run-manifest.json (per-run status file — see
          "Run manifest + integrity gates") ·
          pending-transcripts.json (machine transcript queue: agents append/remove,
          the deterministic fetch step drains) ·
          season-final.json (each source's FINAL letters about the live season —
          derived + append-only, written ONLY by src/freeze-season.mjs, immutable to
          the nightly agent via Gate 0; feeds consensusFor's frozen lane) ·
          season-archive/ (frozen per-season FINAL STANDINGS records — written ONLY by
          src/freeze-season-archive.mjs, a one-shot owner action in flip week BEFORE the
          flip commit touches PHASES; append-only, Gate-0 immutable. Each <season>.json
          renders as the static archive page dist/<season>.html + a footer "Past
          seasons" link — DECISION 6, s2-transition-scope.md) ·
          ptr-writeups/ (each CLOSED cycle's `spec.ptr` writeups, archived verbatim
          when the next cycle cleared the slot — `12.1.json` since the 12.2 open commit,
          keyed "Class|Spec"; append-only, Gate-0 immutable, read by nothing on the page) ·
          history/ (enriched movement/timeline snapshots written by snapshot.mjs)
src/      build.mjs · template.html · tracker-disclosures.js ·
          render.mjs · normalize.mjs · validate.mjs ·
          apply-ratings.mjs · apply-metrics.mjs · apply-community-overrides.mjs
          (prebuild/prevalidate — hard-fails if absent) · snapshot.mjs · serve.mjs ·
          freeze-season.mjs (deterministic season freeze — publish job + local-run step 4) ·
          freeze-season-archive.mjs + render-season-archive.mjs +
          season-archive-template.html (the season-archive lane: one-shot freeze →
          script-free static page with its own default-src 'none' CSP; refuses
          non-current seasons and overwrites) ·
          render-spec-page.mjs + spec-page-template.html (the per-spec pages: 40
          script-free static pages written by every build from the publication payload) ·
          render-role-pages.mjs (the three role pages built with the same template) ·
          analytics.mjs (the visit counter: GoatCounter's site code, pinned script and hash,
          the pixel for script-free pages, and the browser tests' block on its hosts) ·
          site-notice.mjs (the footer's fan-site notice: the Blizzard trademark and
          not-affiliated line and the contact line, one wording for every page) ·
          sister-site.mjs (the game switch for spec and role pages, with a hand-kept
          list of matching Forever specs) ·
          indexnow.mjs (the IndexNow key, its key file's name, and the deploy's last step:
          post the live sitemap's addresses to api.indexnow.org, never failing a deploy) ·
          digest.mjs (per-run change digest) ·
          agent-outline.mjs (the nightly's safe outline of each agent pass, one line per tool call) ·
          coverage.mjs (`npm run coverage` — the open cycle's writeup and take gaps,
          computed; the digest's coverage line and the claude-md test read the same function) ·
          check-refresh.mjs (manifest/freshness/anomaly/per-source churn/season-label/
          degraded-source hold gates) ·
          fetch-wcl.mjs + fetch-transcripts.mjs (deterministic pre-agent stages —
          the only WCL / transcript-API credential holders) ·
          fetch-published.mjs (deterministic pre-agent page-self-date evidence —
          no credentials; feeds check-refresh's published gate) ·
          report-card.mjs (`npm run report-card` — grades the frozen pre-launch projection
          against the settled post-launch consensus; pre-settlement it runs in DRIFT mode,
          where the answer key is the CURRENT live consensus the forecast is designed to
          diverge from, so "misses" there are expected and only GRADE mode scores accuracy) ·
          audit-creators.mjs (`npm run audit:creators` — the creator-layer invariants) ·
          assets/ (favicon + apple-touch icons, favicon.ico and og-card.png, copied into dist/ by
          build.mjs; og-card.html is the card's unpublished source) ·
          quiet-reporter.mjs (the AGENT lane's `node --test` reporter — `npm run test:quiet`;
          counts + full red diagnostics in 63 bytes against TAP's 84KB. No gate uses it and
          `npm test` is deliberately not redefined) ·
          wcl-probe.mjs (dispatch-only WCL/diagnostic probe, no standing role — also carries
          the S2 zone ENUMERATION the flip's WCL contract swap reads its zone ids from, and,
          while a PTR cycle is open, per-spec entry counts on that cycle's PTR zones, chosen
          by partition label; see docs/wcl-supported-collection.md, "PTR coverage")
test/     normalize · validate · render · build · apply-metrics · apply-ratings · agent-outline ·
          check-refresh · claude-md (pins THIS file's numeric claims against the code and
          data that own them — added 2026-08-15 after an audit found nothing checked
          CLAUDE.md against reality and it had been calling a 7-band scale 6-band since
          521ceaf; when it reds, fix the prose, never the assertion. It pins only values
          the nightly cannot move: since 2026-12-07 it REFUSES a hand-kept coverage count
          here, because a pin on agent-writable data fails publish the night the data moves) ·
          community-overrides · coverage · digest · escaping · fetch-transcripts ·
          fetch-wcl · fetch-published · freeze-season · indexnow · report-card · season-archive ·
          serve · snapshot · spec-pages · tracker-disclosures ·
          ui-invariants · forecast-report-ui · season-archive-ui · landing-ui
          (browser suites read the built pages and skip without Playwright.
          For a local run with Playwright and Chromium available, use
          `npm run build && npm run test:quiet`.)
dist/     index.html  (generated — open directly in a browser; the one LIVE page, which
          the gear explorer's gearing.html joined until its removal on 2026-10-28)
          + forecast-report.html — the forecast report card the forecast banner links to
          + s1.html — the frozen Season-1 archive page (footer-linked; one
          <season>.html per season-archive record — serve.mjs and the injection
          invariant's href allowlist name each one explicitly)
          + specs/<spec>-<class>.html — one static page per spec, 40 of them, rebuilt and
          committed with the rest of dist/ since 2026-12-08
          + roles/{dps,tank,healer}.html — role rankings, rebuilt alongside the spec pages
          + robots.txt, sitemap.xml, favicon.ico and og-card.png (the link-preview image), written
          by the build since 2026-12-08
          + <key>.txt — the IndexNow key file, written by the build since 2026-12-09
docs/     working notes (finder-audit.md — HISTORY, the Spec Finder was removed
          2026-08-05 · security-audit-2026-07.md ·
          cloud-routine.md · portfolio-audit-2026-07-18.md · audit-2026-07-23.md ·
          audit-2026-07-24.md · audit-2026-07-25-premerge.md ·
          audit-2026-08-19.md (the post-flip audit) — audit dispositions.
          Read the NEWEST audit before proposing work: its "Still open" and "Leave alone"
          sections record what has already been decided, and re-litigating them wastes a
          run. **Do not take this list's ordering as the recency ordering** — it is
          hand-maintained and has already fallen behind once (until 2026-08-14 it stopped
          at 07-24 while 07-25-premerge existed, so an obedient reader picked the wrong
          "newest"). `ls docs/` is the authority. ·
          adr-simc-reference-pipeline.md + adr-simc-curated-profiles.md — the gearing SimC
          lane's ADRs, which gearing-s2-scope Phase A RETIRED (2026-08-18) — history, as is
          the whole gear explorer since its removal on 2026-10-28 ·
          era-prose-scope.md — the launch-label mechanism (build-time era tokens) ·
          archive/ — preserved run logs from a retired agent runtime; a RECORD, not
          instructions, and historically wrong about the project as it now stands.
          token-audit-2026-08-15.md — the context/token audit: the Read tool's 262,144-byte
          hard gate (specs.json and creator-takes.json are still over it), why the skill logs
          were pruned and why the parser traps had to be promoted into SKILL.md first, and
          the agent-lane quiet test reporter.
          projection-audit-2026-08.md — the 12.1 model audit, with the frozen-weights
          recommendation. compare-all-scope.md — the design record for ⊞ Compare all
          (BUILT 2026-08-03), including the deltas between scope and build.
          s2-transition-scope.md — the SCOPED Season-2 transition plan (2026-08-04,
          owner decisions locked inline): launch-week machinery, the
          transition-window consensus rule (S2-verified sources only + count chip),
          the frozen forecast's on-page grading, the PTR-surface sunset (AMENDED
          2026-08-12: happens AT the flip, not +14 — ptrSunset is deleted in the flip
          commit), the Season-1 archive page (DECISION 6, 2026-08-12), the
          12.2-cycle generalization (PHASES constant), and the gearing-lane stub.
          Phase-1 machinery LANDED and the flip executed 2026-08-18 (the runbook's
          checklist is fully done; see git log around 5e92824).
          s2-flip-runbook.md — the operational 08-18 flip checklist (execution mode:
          LOCAL RUN, chosen 2026-08-12); read it before touching anything flip-related.
          1215-launch-runbook.md — the 12.1.5 launch checklist (written 2026-09-26): the
          push rule, the launch-morning data edits and release-date replacement for the
          pre-staged `claude/1215-launch` branch, and the WCL raid switch trigger and pins.
          s2-flip-test-patch.diff + s2-flip-test-patch-verify.md — the PRE-STAGED flip-day
          test patch and its verification log. The patch is applied INSIDE the flip commit
          (`git apply docs/s2-flip-test-patch.diff`) and is what makes `npm test` land green
          at the flip state; it is LF-pinned in .gitattributes so its hunks stay byte-exact.
          Re-verified 2026-08-14: applied to the current tree it reds exactly the two
          deliberate flip-only pins (check-refresh's age gate, normalize's PHASES
          vocabulary) and nothing else — that is the check to re-run if it is ever edited.
          gearing-s2-scope.md — HISTORY since the gear explorer was removed on
          2026-10-28 (code last at `59d1c85`). The SCOPED gearing overhaul (2026-08-12, eight owner
          decisions G1-G8 locked): guide-consensus ranking replaces sim-derived weights, the
          SimC reference pipeline is REMOVED from gearing (it also un-pins the six gear
          data files blocking the re-harvest), three guide sources (Icy Veins + Wowhead
          + Method) are harvested with SCOPED stat priorities (hero talent × bracket ×
          fight profile), and the per-boss/dungeon "game plan" joins the ranked
          candidates to the `droppedBy` field the client already carries and never
          reads. Also: the healer model lane retires with SimC, `custom` weights survive
          as a full override that must ANNOUNCE itself on ranked surfaces, one "Build"
          selector replaces the two SimC-fed ones (the guides' scoping axes are ragged —
          1 to 3 published priorities per spec — so a 2-axis grid would invent cells),
          and trinket letter tiers stay per-source, which keeps trinkets deliberately
          OUTSIDE the top-5 ranking. **ALL FIVE PHASES LANDED 2026-08-18** (after the
          flip, honoring the sequencing constraint — gearing's tests run under the root
          `npm test`, so landing earlier would have broken the nightly publish gate),
          plus the G9 enhancements lane 2026-08-19: the SimC pipeline is GONE from
          gearing/, guide-consensus ranking is live, and the memory note "Gearing S2
          overhaul complete" records the same from the session side.
          published-gate-scope.md — the page-self-date integrity gate (2026-08-04,
          both owner decisions locked; BUILT same day): deterministic published-evidence
          step + staleness threshold, severity split dishonesty-red/lag-heartbeat.
          Closes the gap that let the 08-02 icyveins-ptr rebuild go unseen for two
          days while the manifest claimed success.)
**Creator-layer invariants** (audit 2026-08-08, `npm run audit:creators`). The qualitative
layer spans three surfaces — `classes[].creators`, `generalCreators[]`, and
`takes[]`/`metaNotes[]` — with rules that lived only in prose until an audit found FOUR
HIGH defects that all passed `npm run validate`:
1. **A transcribable creator MUST carry a `channelId`.** Without one, RSS discovery skips
   it every run while the flag advertises a video lane that is never polled. Azortharion
   and Gamz sat that way for weeks; both turned out to be WRITTEN authorities (their takes
   cite hackmd and Wowhead) and are now `transcribable: false`. Kyrasis' id was sitting
   unparsed inside his own url.
2. **The firewall runs BOTH directions.** A creator may hold specialist `takes[]` OR sit in
   `generalCreators[]`, never both — otherwise `projectionFor` counts one voice twice, in
   the expert lane (up to ±12 on a prior-only cell) and again as the ±3 meta nudge. Only
   the metaNotes direction was enforced; validate.mjs now blocks both. Dratnos tripped it
   the day it landed and stayed a Warrior specialist.
3. **Supersede only across DIFFERENT dates.** Several live takes sharing one date are one
   video yielding several discrete claims, which is allowed. Different-dated live takes for
   one (creator, spec, lens) are a real defect — `expertRead` averages a creator's live
   takes, so a stale one dilutes the current read.
4. **An unscoped entry is not automatically wrong** — Kalamazi genuinely covers all three
   Warlock specs, confirmed by four Maximum panels. The defect is an entry implying breadth
   the content does not show; the audit reports those as phantom authority rather than
   narrowing anything by itself.
**Twitch VODs cannot feed the take pipeline** (tested 2026-08-08): enumeration works with
no auth (`yt-dlp --flat-playlist twitch.tv/<user>/videos`, titles are informative), but
Twitch serves NO captions — `--list-subs` returns "has no subtitles". The distiller runs on
captions, so Twitch is a manual LEADS signal at best, never an automated take source.

(gearing/  REMOVED 2026-10-28: the Season 2 gear & loot explorer, a self-contained
          subproject imported 2026-08-04 and published as dist/gearing.html. Its code,
          data, harvesters, tests and two weekly workflows are in git history, last at
          `59d1c85`. The root .gitignore ignores `gearing/`, so the ignored scratch an
          older checkout still holds there is never staged.)
legacy/   original single-file tracker (pre-conversion reference)
.github/  workflows/deploy.yml (build+deploy Pages on push) · workflows/ci.yml (tests on
          every push) · workflows/freshness.yml (daily staleness heartbeat → alert issue) ·
          workflows/nightly.yml + workflows/dispatch-nightly.yml (the refresh + its
          auto-kick) · workflows/wcl-probe.yml (dispatch-only WCL/diagnostic probe) ·
          workflows/dispatched-run-alert.yml (reusable last job of ci/deploy/nightly: a
          bot-started run that fails comments on issue 15) ·
          dependabot.yml (weekly grouped action-SHA + pip bumps; requirements.txt pins
          yt-dlp) · CODEOWNERS (declares the human-owned boundary: workflows, gate
          contract, scales, registries, gatekeeper code)
.claude/skills/   refresh-tiers · refresh-metrics · ptr-watch · watch-creators ·
                  local-run · paste-discord · discord-scan
                  (each has the procedure + hard-won gotchas + a log.md memory)
```

**Browser checks after a nightly publish.** A push with `GITHUB_TOKEN`
does not trigger push workflows. The publisher explicitly dispatches `ci.yml`
for the pushed commit. The nightly test environment omits Playwright, so
check the separate browser run even when publication succeeds. A dispatch
failure warns without reversing publication.
Nobody receives that red run by email, though: GitHub mails a failure only to whoever
triggered the run and starts no `workflow_run` listener for a run github-actions[bot] began
(observed 2026-10-06), so ci.yml, deploy.yml and nightly.yml now end with a
`dispatched-run-alert.yml` job that comments on issue 15 when a bot-started run fails.
That job needs a run to exist. On 2026-10-14 the nightly's dispatch for 8ddbe61 returned
HTTP 500 and created none, and nothing alerted, so the dispatch step now confirms a run
after each try (the run URL GitHub returns, else a ci.yml run at the pushed commit),
dispatches up to three times, and when no run appears warns and comments on issue 15
itself. It still never fails the publish, and it runs after a failed deploy dispatch too.

The browser job's install is bounded (2026-10-26). The runner's apt mirror once trickled
WebKit's system packages for 50 minutes, so `ci.yml` downloads them in up to three
3-minute attempts (apt in download-only mode, so a kill never interrupts dpkg; each retry
cuts the image's mirror list, `/etc/apt/apt-mirrors.txt`, down to archive.ubuntu.com and
security.ubuntu.com), installs them once from apt's cache, and gives the browser download
two 3-minute attempts. The retry used to delete only the Azure mirror's line. On
2026-12-08 the list's first line was a regional EC2 mirror (`us-west-2.ec2` or
`us-east-1.ec2.archive.ubuntu.com`), that edit matched nothing, and `ui-invariants` jobs
on four commits (`b4e7323`, `3d09144`, `b054cdf`, `450d691`) spent all three attempts on
the same slow mirror. Now the retry keeps the two canonical hosts and deletes every other
line, whatever the regional mirror is called; a list with no archive.ubuntu.com line is
left as it is, with a notice. The step prints the list before the first attempt and after
each edit, so a failed job's log names the mirror it used. A `ui-invariants` job that
fails in an install step is a mirror or CDN outage, not a UI break: re-run the job.

Nightly automation lives in `.github/workflows/nightly.yml` (cron 10:37 UTC).
**Since the September 15 isolation fix, collection, agent work, and publication use
three separate runners.** The trusted `collect` job runs WCL, public source-health,
Murlok/Mythicstats, official-note, published-date and transcript collectors. It never
executes an agent. WCL credentials and `TRANSCRIPT_API_KEY` stay step-scoped on that
runner; the latter also authenticates a reviewed existing caption during explicit
state reconciliation, without sending a provider request.

Individual `wcl-evidence`, `source-health`, `stable-metrics`, `official-notes` and
`published-evidence` artifacts remain diagnostic records. Consumers instead download
one **exact collector bundle ID** from `needs.collect.outputs`, along with the
producer's archive digest and file-manifest digest. `src/collector-receipts.mjs`
checks artifact identity, run/commit metadata, every file hash and the exact allowed
inventory before installing anything. Publication downloads agent output into an isolated temporary directory and
`src/install-refresh-output.mjs` admits only HEAD-tracked data and skill logs; it
never extracts untrusted files over gate code and ignores all agent history. It then
independently repeats the collector check **after** this safe overlay and installs
only receipt files; it does not overwrite the
agent's canonical data with the collector's initial snapshot. WCL's deterministic
pre-agent metric merge and coverage travel to the agent in the same sealed bundle.
A deleted/replaced named artifact cannot supply a different trusted receipt.

The transcript collector preserves the existing 25-request cap, 45-second request
deadlines, six-minute stage budget, unavailable-caption backoff, conservative
uncertainty holds, and encrypted persistent cache. Reservation state is uploaded
before collection; outcomes are saved even if later publication fails. Durable
state is authenticated with a separate **collector-only**
`TRANSCRIPT_STATE_SIGNING_KEY`; future restores verify that signature before usage
and confirm the artifact was created during its signed attempt's completed collector
job, preventing a later agent upload from replaying an earlier signed state.
The only unsigned migration exceptions are exact reviewed artifact IDs and state
hashes in the verifier, never arbitrary older artifacts. See
`docs/transcript-operations.md` for initialization and reviewed reconciliation.

Cross-job caption transfer uses a different `TRANSCRIPT_HANDOFF_KEY`: captions are
AES-256-GCM encrypted and bound to repository, commit, run and attempt. A deterministic
step on the agent runner materializes these already-fetched captions before the
agent starts; it never receives the metered API key or durable-state signing key.
The collector uploads no plaintext caption files or provider secrets. Both new keys must be
independent random 32-byte hexadecimal secrets; collector preflight validates them
before any provider request. `docs/collector-isolation-2026-09-15.md` covers the
boundary, artifact lifecycle and rerun requirements.

The prompts read the collector's availability receipts before attempting normal
refreshes. A reachable payload still needs the usual season, coverage and source-date
checks; a blocked page never advances a stored data date. Publication's
`check-wcl-metrics.mjs`, `check-stable-metrics.mjs` and `check-official-notes.mjs`
continue to verify exact values, failed-source preservation and complete class-section
dispositions. Ordinary source unavailability produces a degraded receipt, not a
collector infrastructure failure. The published-date gate likewise preserves its
existing severity split: unreachable source pages degrade verification rather than
blocking solely because the collector could not reach the publisher.

Then the **refresh** job runs a PRIMARY agent and — when a deterministic
completion check finds the manifest unwritten or failing (the recurring 07-15→07-17
early-stop failure) — a RECOVERY agent, both Claude
Code headless with a READ-ONLY token (no push/dispatch scopes, checkout credentials
not persisted, yt-dlp preinstalled at the `requirements.txt` pin, action pinned by
commit SHA, NO WCL credentials — the evidence file is their only WCL input) —
ptr-watch + watch-creators + a full tier/metric refresh **every run**
(policy 2026-07-08: no staleness gate — every source is pulled fresh nightly) — then
a final deterministic completion gate (manifest rewritten + tests + build +
check-refresh + WCL-credential health) fails the job with the real reason if the
night is incomplete, and `data/` + skill logs go to the **publish** job as
an artifact. Check the refresh job summary for the primary, recovery and completion
outcomes. **For a bad night, download the `nightly-outline` artifact** (owner decision
2026-12-15; kept 7 days, on every run): `src/agent-outline.mjs` writes one line per tool call
from Claude Code's own session files, with its start, duration, tool name and whether it
failed, and it survives a pass that timed out. It never carries a command, an address, page
text, a caption or agent writing. Raw agent logs and caption text stay off every artifact and
failure log path. Both agent actions request subprocess scrubbing. The
temporary refresh runner installs and verifies Bubblewrap and socat for
agent isolation. (`dispatch-nightly.yml` auto-kicks a nightly run when a
change to **`nightly.yml` or `dispatch-nightly.yml` specifically** lands on master (its
`push.paths` filter — NOT any workflow file; e.g. a `wcl-probe.yml` edit does not
trigger it), via `gh workflow run` as github-actions[bot] —
`allowed_bots` on the agent steps permits that actor.) A `workflow_dispatch` input
`agent_model` overrides both agents' model for a single run (default
`claude-opus-5-5`) — one-off model trials without editing the workflow. Publish (deterministic,
no AI, holds the write token) first runs `src/check-refresh-base.mjs` against the immutable
workflow `${{ github.sha }}` BEFORE downloading refresh output. It requires that base to
be an ancestor of current master and rejects newer `data/` or skill-log edits, so an older
artifact cannot overwrite them; code-only advances may proceed through the full rebuild.
It then gates on a
boundary guard ("Gate 0", 2026-07-18 portfolio audit: the artifact may not alter the
gate contract `required-sources.json`, `scales.json`, or registry structure in
`sources.json`/`community.json` beyond their agent-updatable fields — those fail the
night red; `data/season-final.json`, `data/forecasts/`, `data/season-archive/`,
`data/predictions/` and `data/ptr-writeups/` are immutable to the agent for the same reason
and by the same gate; agent-shipped `data/history/` snapshots are reset so movement/anomaly
baselines always come from committed history) → **`node src/freeze-season.mjs`** (the
deterministic season freeze: any outlet whose pages flipped season tonight has its final
live-season letters lifted from git history, so the consensus keeps its composition
instead of publishing a recomposition as spec movement — needs publish's `fetch-depth: 0`,
which is why it cannot run agent-side) → `npm test` →
`npm run build` → `node src/check-refresh.mjs --manifest --publication` (requires committed
history, roster and registry baselines plus WCL and publisher receipts, cross-checks WCL rows
against the pre-agent evidence artifact and takes its anomaly ack ONLY from the
human `anomaly_ack` workflow input and its per-source churn ack ONLY from
`source_churn_ack`), then snapshots, stages
explicit paths, commits (title = the manifest summary, sanitized), pushes, and
dispatches deploy.yml (GITHUB_TOKEN pushes don't auto-trigger workflows). Publish
checks out CURRENT master (not the trigger sha), subject to the refresh-base guard above.
**A rejected push now fails RED and requires a full refresh against current master**
(2026-09-05): no automatic rebase or partial rebuild may publish an untested merged tree.
After a successful push, `src/digest.mjs --daily` compares with the last delivered
nightly across the current and closed digest threads. Only an unedited Actions bot
receipt for a prior nightly on an exact-title owner or bot thread can advance
that checkpoint. The report includes intervening desktop runs and
net changes to grades, takes, builds and coverage. On initial rollout it starts with
the last nightly before the change. Failed posts leave the interval open.
The daily heartbeat checks the two first-parent histories independently. A
`Nightly refresh YYYY-MM-DD:` commit updating the manifest supplies its start time.
A `Local run YYYY-MM-DD:` commit updating the source registry supplies its commit
time. A history snapshot alone advances neither clock. The heartbeat maintains
one alert issue when either exceeds `maxRunAgeHours` (26h since 2026-09-26) or a source exceeds
its max age. **Red is reserved for news** (owner decision 2026-09-25, "red on new
problems + weekly" — a failed scheduled run is what emails the owner, and red on every
stale day hid a new problem inside an already-red signal). The run fails only when:
a fingerprint key is NEW (absent from the issue's previous fingerprint; no readable
previous fingerprint counts every key as new); a pipeline key is present (`run-age`,
which also annotates `NIGHTLY MISSED`, `desktop-age`, `snapshot-phase`, `min-sources-floor`,
`live-patch-label`, `accepted-stale-invalid` — red every day they stay); the check cannot be trusted (a crash, or a stale exit without a usable
fingerprint — fail closed); or it is Monday (UTC) and any key that no dated acceptance
covers remains. Otherwise a stale run passes with a `::warning::`, and the issue still
lists everything. Replayed against September 2026's real fingerprints when the rule
landed (2026-09-25, under the accepted-key pattern described next), 14 of 26 runs would
have been red instead of 26.
**Acceptance is dated data, not a workflow pattern** (owner decision 2026-10-06). It
replaced the workflow's `ACCEPTED_KEYS` regex, which accepted every `archon-*` key and
`wcl-live-raid`/`wcl-live-mplus` with no end date, so nothing ever asked whether a
standing condition was still worth accepting. A requirement in
`data/required-sources.json` may carry `acceptedStale: { since, reason, reviewBy }`; a
`published` block may carry its own, which accepts only `<key>-published`. From `since`
through `reviewBy` (inclusive, UTC dates) a stale key is still listed in the issue but is
fingerprinted as `<key>.accepted`, and the Monday reminder ignores those tokens. The day
after `reviewBy` the plain key returns and the workflow reads it as NEW, so a lapse reds
once, on its own, and then joins the Monday reminder: fix the source, or renew the entry
with a new `reviewBy` and reason, or remove it. The opposite move is not news, because a
plain key in the previous fingerprint also covers its `.accepted` form. Acceptance covers
staleness only; a requirement with no dated state at all is never accepted. A malformed
entry (a date that is not a real `YYYY-MM-DD`, `reviewBy` before `since`, an empty
reason, an unknown field, an entry on a pipeline key, or one placed anywhere but those two
positions) accepts nothing and raises the pipeline key `accepted-stale-invalid`, checked
every day even while its key is fresh.
**Two entries are in force, both through 2027-02-16** (owner decision 2026-12-15), the planned
12.2 launch: `method-published`, for Method's raid page, which still dates itself 2026-08-10, and
`wowmeta`, whose publisher has put out nothing newer than 2026-09-15. On February 17 both return
as new alerts. Method's page stays in the consensus (owner decision 2026-11-29: dropping it moved
9 of 40 raid letters). `archon-tiers` carries none, because the browser lane refreshes
it, and since 2026-10-28 neither do the other seven `archon-*` keys: the lane's Mythic-page
extension (#114) refreshed them on 2026-10-27, so their 2026-11-01 entries (`since`
2026-09-25, not renewed) were removed, and a stale one now reds the heartbeat as a plain
key.
`wcl-live-raid`/`wcl-live-mplus` no longer age at all: their `maxAgeDays` is null, the
same form `blizzard-ptr` and `creators` already used, so the heartbeat skips them while
the manifest row, the WCL evidence cross-check and the row floor still hold them to
account.
The old combined snapshot/manifest age rule was retired on 2026-12-12.
Alerts cover published changes. A delayed checker or a same-day rerun can still
change when a missed publication is noticed.
The agent step's only secret is
`CLAUDE_CODE_OAUTH_TOKEN` (~1-year validity — renew), the documented inherent
residual in `docs/security-audit-2026-07.md`. YouTube transcripts may be
IP-blocked on runners; those videos queue as "pending" and catch up in local runs. The
claude.ai cloud routine is retired (docs/cloud-routine.md records why). The local
scheduled task runs again (the owner's desktop task `wow-ptr-watch`, daily, verified
2026-10-04) and catches up transcripts, Icy Veins and the browser lane (local-run skill,
Scope).

**Weekly guide publishing** (`gearing-refresh.yml`, 2026-09-05) and the weekly gear source
verification (`gearing-verify.yml`) served only the gear explorer and were removed with it on
2026-10-28; both are in git history at `59d1c85`, with `src/check-gearing-guides.mjs` and
`src/surface-guide-refresh.mjs`.

**Browser and release verification.** The independent CI job exercises the
tracker, forecast report, archive and landing pages in Chromium, Firefox
and WebKit. Pages verification compares the live index, forecast report,
each spec page and all three role pages against the build hashes for the
deployed commit. It fails on a persistent mismatch. Check archive pages,
`sitemap.xml` and `robots.txt` separately when they change.

**Runner image pin (2026-10-06):** every job runs on `ubuntu-24.04`, not `ubuntu-latest`.
GitHub moves `ubuntu-latest` to Ubuntu 26.04 in a rollout from 2026-10-19 to 11-19
(actions/runner-images issue 14748), inside the first weeks after 12.1.5 launches, and a
job on the floating label would change OS when the rollout reached it rather than in a
reviewed commit. `test/refresh-workflows.test.mjs` requires every `runs-on` to be one
explicit `ubuntu-NN.NN` image, shared by all workflows. Moving to 26.04 is one commit
that edits every `runs-on` line together, best tried once launch week and the WCL raid
switch are behind us.
