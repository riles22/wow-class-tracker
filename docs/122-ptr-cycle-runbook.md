# 12.2 "Eclipse" PTR cycle runbook

**Status:** the cycle is OPEN since 2026-12-03 (`PHASES.ptr`, set by the open commit of
2026-12-04), so Phases 1 and 2 are done. The text below was written on 2026-12-01 (Pacific), two
days before the PTR opened, and still speaks from that day. Do not edit history into it.

Midnight "Eclipse" is patch 12.2 and brings Season 3. Unlike 12.1.5 and 12.1.7 it is a
new forecast cycle: a new raid, a new Mythic+ pool and new class sets. Opening the cycle is
one line (`PHASES.ptr`), but **that line must not land on today's tree**: simulated on
`f9631c4`, it replaces the published frozen 12.1 forecast with a recomputation that still
reads the closed cycle's inputs, and 48 of 80 forecast letters change. The 2026-10-04
audit found the same thing (F8) and scheduled the fix "before the 12.2 PTR opens"; it has
not been done. So the order is: prerequisites, then the open commit, then the lanes.

## What the sources say (read 2026-12-01, about 19:10 Pacific)

| Source | Dated | What it says |
|---|---|---|
| Blizzard news 24315285, "World of Warcraft: Midnight "Eclipse" Overview" (forum stub: topic 2434760, category 171) | 2026-12-01 17:00 UTC | Final chapter of Midnight. New zone (the Mantle Vault), new 8-boss raid (the Worldcore), new lair (the Gearhold: Noctinaxx), new 3-boss dungeon (Thraegar's Stand), legendary caster dagger (Midnight's Edge), **Midnight Season 3**. "Join the Public Test Realm (PTR) on Thursday, December 3". |
| Topic 2434846, "Midnight: Eclipse Testing Schedule" (category 353) | 2026-12-01 18:06 UTC, edited 18:30 | Raid tests: Heroic 12-03 and 12-04, Mythic 12-10 and 12-11, then the Worldcore on Normal and the Gearhold on World from 12-11 15:00 PST to 12-14 10:00 PST. The final boss is not tested. Class Set vendors are on the PTR. |
| PTR forum category 353, slug `midnight-1220-eclipse`, under In Development | read 2026-12-01 | One topic: the testing schedule. **No development-notes thread exists yet.** |
| Wowhead news RSS (`/news/rss/all`) | 2026-12-01 | Calls it "Patch 12.2" (news 384032, 384037). Separate items: Season 3 tier set appearances (384033), "Fabled" gear with new stats in Season 3 (384031), Mythic+ top-rank rewards by spec (384038). Article pages answer 403 to a plain fetch; the RSS bodies were read instead. |

What that settles:

- **Patch number 12.2.** Blizzard's article never prints the number. It comes from
  Blizzard's own category slug (`midnight-1220-eclipse`) and from Wowhead.
- **PTR opens Thursday 2026-12-03.**
- **A season change.** "Shortly after the launch of Eclipse, Season 3 kicks off", with a
  new raid, a PvP season and a new Mythic+ pool: Thraegar's Stand, The Underrot, Iron
  Docks, Sanguine Depths, The Stonecore, Uldaman: Legacy of Tyr, Magisters' Terrace and
  Maisara Cavern.
- **Class sets return** for Season 3 (raid and PvP), so new set bonuses are coming.
- **Calibration Chamber**: a private training space for 1 to 20 players with a chosen
  number of target dummies. It may play the part the Dummy Dome played in 12.1; nothing
  says whether Warcraft Logs will rank it.

Not stated anywhere yet, so recorded as unknown and not guessed:

- The release date, and the Season 3 start date.
- Whether class tuning is in scope. No class change is in the overview or the schedule.
- The official development-notes thread. For 12.1 it was topic 2317811 ("Midnight: Curse
  of Ula'tek PTR Development Notes"), which is still the `thread` key in
  `data/ptr-builds.json`. Expect the Eclipse one in category 353 or as a Blizzard post
  indexed on the blue tracker; ptr-watch's RSS sweep already filters for it.

## Where the tracker stands (read from `f9631c4`, 2026-12-01)

- `PHASES`: `liveSeason` "s2", `liveLabel` "12.1", `ptr` null, `livePatch` 12.1.7 since
  2026-12-01, `patchName` "Echoes of the Worldcore", `seasonOrder` s1 and s2 only.
- `SNAPSHOT_PHASE` "12.1-live". `PHASE_FLIP_DUE` "2026-08-20", and its heartbeat gate
  compares against the literal `"12.1-ptr"` (`src/check-refresh.mjs:615`), so it cannot
  fire for a 12.2 cycle as written.
- The forecast column renders the frozen 2026-08-11 artifact (`frozenForecastActive`), at
  `PROJECTION_VERSION` 13. Both report-card checkpoints are graded.
- The closed cycle's inputs are still in the data: 39 of 40 specs carry a 12.1 `ptr`
  writeup, 27 carry `ptrDummy` dated 2026-08-10, and the feed holds 55 entries from
  2026-06-18 to 2026-11-06, 36 of them with no recorded `realm` and 53 with no `patch`.
- No Warcraft Logs PTR recipe runs (the code of the 12.1 ones, `RAW_RECIPES`, was removed on
  2026-12-21 because nothing called it), the PTR rows are out of `data/required-sources.json`,
  and no `era: "ptr"` tier list is registered. `icyveins-ptr`'s scale is still in
  `data/scales.json` as the template.
- `npm run test:quiet`: 688 tests, 684 pass, 0 fail, 4 skipped (UI invariants ran).

## What opening the cycle does today (simulation, not committed)

Method: in a worktree, `ptr: null` was changed to
`ptr: { marker: "12.2 PTR", label: "12.2 PTR" }` and nothing else; the payload was dumped
before and after with `loadData` and `buildPayload`, and `npm run test:quiet` was run. The
edit was reverted. The page was not rebuilt or opened in a browser in that state.

| Measured | Result |
|---|---|
| Frozen forecast lane | stands down (`frozenForecastActive` false) |
| Forecast letters that differ from what the page publishes now | **48 of 80** |
| Recomputed cells that differ from the live consensus letter with no 12.2 evidence at all | **29 of 80** |
| Cells whose basis names the 2026-08-10 Dummy Dome | 26 |
| Cells carrying a general-creator meta read (up to ±3) | 15 |
| Outlook arrows | 40 of 40 unchanged: still the 12.1 verdicts and "touched in N of 53 PTR builds" |
| `expertRead` cells | 0 of 80: it keys on the marker, so it re-arms clean |
| Confidence | 60 low, 20 prior-only |
| `validate` | 0 errors |
| Tests | **17 fail** of 688 |

A freshly opened cycle with no 12.2 evidence should print the live consensus letter on all
80 cells. It prints something else on 29, which is the audit's F8 ("about 28 letters").

The 17 red tests, by cause:

- 10 in `test/snapshot.test.mjs`: `predictionSeason` throws because no season label
  resolves to "12.2". `seasonOrder` needs "s3" and `seasonLabels` needs `s3: "12.2"`. Only
  `--frozen` calls it, so a plain nightly snapshot is not affected.
- `test/normalize.test.mjs`, the `PHASES` vocabulary pin: deliberate, it makes the edit a
  reviewed one.
- `test/build.test.mjs`, "every PTR metric-name key resolves against real data": all 12
  derived names ("Median rDPS (12.2 PTR M+ testing)", …) match nothing, because no 12.2
  series exists. It needs an empty-cycle allowance or it is red from the open until data
  lands.
- `test/claude-md.test.mjs`, the take-coverage pin: re-arms and finds 40 specs with no
  raid take against prose that says zero. The CLAUDE.md paragraph is rewritten in the
  open commit. (Gone since 2026-12-07: the counts are computed by `npm run coverage` and
  the test refuses a hand-kept one, so the next cycle's open has no coverage prose to
  rewrite. The pin failed the first nightly that moved a count.)
- `test/official-notes.test.mjs`, "12.1.5 going live must not reopen the old forecast
  cycle": a guard that is right between cycles and needs a cycle-aware form.
- 3 in `test/render.test.mjs` (the zone-56 series, the confidence ratio, the empirical
  anchor): fixtures that name 12.1 series.

## Owner decisions (2026-12-01, do not re-ask)

Each was put to the owner as its own question on 2026-12-01, with the recommendation first.
The owner took the recommended option on all six.

1. **Eclipse is a full forecast cycle.** `PHASES.ptr` is set, with a PTR build feed,
   per-spec writeups, creator takes and a live forecast column, then a freeze and a +14
   and +28 report card. Not a notes-only watch like 12.1.5, and not "nothing until
   launch".
2. **The cycle opens when both are true:** the Phase 1 prerequisites are merged, and
   Blizzard's first Eclipse development-notes post exists. Not on PTR day as the tree
   stands, and not on the fixes alone. Until then PTR material stays in the run report.
3. **The 39 closed-cycle 12.1 writeups are archived, then cleared.** The open commit
   copies them to an append-only archive file (proposed: `data/ptr-writeups/12.1.json`)
   and sets each `spec.ptr` to null. `spec.ptr` is a single slot, so the first 12.2
   writeup would otherwise overwrite a 12.1 one with no record. Not "keep and ignore by
   date".
4. **The 12.2 forecast model is v14 = D3, with v13 frozen beside it as a shadow** (audit
   2026-10-04, F34 and F36, its decision row 18). D3 as the audit defines it: the M+
   testing percentile for DPS only, the prior weight .35 to .10, the next-patch list
   weight .60, and the Dummy Dome term recentred. It is registered before any 12.2
   evidence is read in, and v13 keeps computing unpublished so the next report card grades
   both out of sample. The audit's own caution stands: one cycle of about 80 correlated
   cells, every candidate chosen after the answer was known.
   *Update 2026-12-21:* the published model is v17, which keeps these weights and changes what
   happens when evidence is missing (`docs/forecast-research-2026-12-21.md`). v13, v15 and v16
   compute beside it unpublished and are frozen with it. A cell with no 12.2 evidence shows
   "No read", so a cycle now opens with no forecast letters at all.
   *Update 2026-12-23:* the published model is v18 (`docs/forecast-research-2026-12-23.md`), and v17
   joins the three unpublished ones. A cycle now opens on live standing alone, marked ○○○, and "No
   read" is left for a cell with no input at all.
5. **The live-only view gates on realm** (audit F76, row 19). With a cycle open it keeps
   live-realm feed entries and their NEW badges and hides only PTR-realm entries.
6. **The masthead keeps the built behaviour.** While the cycle is open the chip reads
   "12.2 PTR — ECLIPSE" and the stamp "PTR: 12.2", and the baseline line and column
   qualifiers keep naming the live 12.1 / Season 2 data. No second "PTR open" tag.

Settled without a question, because existing decisions or the code already answer them:

- `SNAPSHOT_PHASE` is "12.2-ptr" while the cycle is open and "12.2-live" from the Season 3
  flip (the 2026-08-15 naming decision).
- WCL PTR collection is decided after the probe, as a reviewed recipe commit.
- An era-gated tier list is registered only when an outlet publishes a 12.2 list.
- The freeze, the launch label, the Season 3 flip and the Season 2 archive page get their
  own runbooks when Blizzard dates the release.

## Plan

### Phase 0: now, while `PHASES.ptr` is null

Nothing in the pipeline changes. The existing rules already cover this window:

- ptr-watch records Eclipse PTR material (the development-notes thread when it appears,
  PTR builds, PTR hotfix rounds) in the run report and its `log.md`, and logs none of it
  to `data/ptr-builds.json`. Validation refuses a `realm: "ptr"` entry naming 12.2 while
  no cycle is open.
- **A gap, not a rule:** the watch-creators skill has no wording for a next-season PTR
  video. Its only precedent is the in-season one ("12.1.5 PTR preview — NOT LIVE"). An
  Eclipse video distilled tonight could be framed "Season 2 live", which would be a
  permanent provenance error, since takes are never reframed. The skill gets a 12.2 line
  first (Phase 1, item 0). Nothing reads such a take before the open: `expertRead`
  returns null while `ptr` is null and the forecast column is the frozen artifact.
- No outlet letter about Season 3 enters anything. If a tier-list page turns out to
  describe Season 3, the agent cannot record `seasonVerified: "s3"` until "s3" is in
  `seasonOrder` (validation rejects it). That is the one time-sensitive piece: for
  Season 2, Wowhead published early, nine days before the season opened. "s3" goes in with
  Phase 1.
- On or after 12-03, dispatch the read-only probe and keep its output for Phase 3:

  ```powershell
  gh workflow run wcl-probe.yml
  ```

### Phase 1: prerequisites (one or two reviewed code PRs, before the open)

0. **Creator framing, first and by itself if need be.** One paragraph in the
   watch-creators skill and both nightly prompts: Eclipse PTR content is framed
   "12.2 PTR — …" (the marker text, which is what `expertRead` matches on), is never a
   Season 2 live read, and supersedes nothing in the creator's live lens. A take written
   that way before the open joins the expert panel when the marker is set, which is the
   intent. Skill adapters regenerate with `npm run instructions:sync`.
1. **Cycle-scope the forecast inputs (audit F8).** Give the cycle a start date
   (`PHASES.ptr.since`) and make every input answer to the open cycle only:
   writeups (`ptr.asOf` on or after it; decision 3 also clears the old ones), `ptrDummy`
   (`asOf` on or after it), the outlook tally and the drawer's PTR list (entries with
   `realm: "ptr"` and the cycle's `patch`), and the general-creator meta nudge (notes
   dated on or after it). Replace the two string-literal testing-score lookups
   (`render.mjs`, in `outlookFor` and `projectionFor`) with `PTR_METRIC_NAMES`.
2. **The synthetic-cycle test.** A freshly opened cycle with no new evidence yields the
   live consensus letter on all 80 cells and confidence "prior-only". This is the check
   that says Phase 2 is safe; the 29-of-80 figure above must read 0.
3. **Season vocabulary.** Append "s3" to `seasonOrder` and `s3: "12.2"` to
   `seasonLabels`, with the `normalize` pin. Clears the 10 snapshot reds and lets an early
   Season 3 page be recorded as ahead instead of failing validation.
4. **Generalise the phase gate.** `check-refresh` tests any `SNAPSHOT_PHASE` ending
   "-ptr" against `PHASE_FLIP_DUE`, and `PHASE_FLIP_DUE` becomes null (inert) until
   Blizzard dates Season 3, the way `LABEL_FLIP_DUE` works.
5. **The stale-artifact guard** the flip runbook left for this cycle
   (`docs/s2-flip-runbook.md`, "12.2-cycle note"): after the Season 3 flip, a missed
   12.2 `--frozen` must not let the 12.1 artifact become the forecast column again.
6. **The live-only view (audit F76)**, decision 5: gate `showCycle` and the NEW badge on
   the entry's resolved realm, with UI invariants for both era views.
7. **The model (audit F34, F36)**, decision 4: v14 = D3 with v13 as an unpublished
   shadow, registered before any 12.2 evidence is read into the tracker.
   `PROJECTION_VERSION` moves in this PR, not later. With `ptr` null the page still
   renders the frozen 12.1 artifact, so no published letter moves when it merges.
8. **Tripwire tests** from the simulation: the metric-name test's empty-cycle allowance,
   the official-notes guard, the three render fixtures.
9. **The creator sweep bound.** watch-creators bounds a local sweep by the oldest date in
   `data/ptr-builds.json`, which is 2026-06-18 and stays so. Re-key it on
   `PHASES.ptr.since` while a cycle is open.
10. **The two questions items 6 and 7 left** (added 2026-12-04, owner decisions of that
    day): the forecast scorecard chip stays visible through the cycle, relabeled to name
    the 12.1 forecast, and the general-creator meta nudge counts only reads that name
    "12.2 PTR". Item 8 was already the tripwire tests, so this one is numbered 10.

Done means: with `ptr` set in a scratch copy, `npm run test:quiet` is green and the
synthetic-cycle test passes; with `ptr` null, the built page is byte-identical to today's.

**Status, 2026-12-01.** Item 0 is on master. Items 1 to 5, 8 and 9 are built in the change
that added this paragraph: `openCycle` and `cycleAdmits` (`src/normalize.mjs`),
`forecastScope` and `phasePatch` (`src/render.mjs`), `phaseFlipViolation`
(`src/check-refresh.mjs`), and the acceptance test in `test/build.test.mjs` ("a cycle that
opens with no evidence of its own reads live standing and nothing else"). Items 6 and 7 are open.
Three things read differently from the wording above:

- With `ptr` set in a scratch copy the suite is green apart from two pins that are red on
  purpose and are rewritten in the open commit: the `PHASES` vocabulary pin
  (`test/normalize.test.mjs`) and the `CLAUDE.md` take-coverage pin. That count is without
  Playwright. With it, a page built with the cycle open reds two UI invariants more, and
  both are red on any open cycle, with or without this change: "a settled forecast report
  is reachable" (the template shows the "X of Y right" chip only while the frozen artifact
  is the forecast column, so it disappears for the length of an open cycle; decided
  2026-12-04, item 10) and "a spec with takes but no writeup" (no
  writeup-less spec holds a live take naming a PTR on today's data; the open commit clears
  the writeups, which changes that fixture). Four more go from pass to skip while the
  cycle has no evidence of its own, each naming its reason: the movers strip, the
  12.0.7-only view, the frozen-column fixture's movers line (it stays a pass, minus that
  line) and the build-feed lanes.
- With `ptr` null the built page is the same as before except for the season vocabulary it
  ships: `meta.phases` now lists "s3" (item 3), which also changes the script hash in the
  page's CSP. Nothing rendered moves.
- The meta nudge is windowed by date, as item 1 says, and the lane has no era field. So a
  "Season 2 live" read dated on or after `since` still counts toward the ±3 within-tier
  nudge of a 12.2 cell, and a "12.2 PTR" read dated before `since` does not. Item 0 gave
  those notes a marker to key on; the nudge uses it since 2026-12-04 (item 10).

**Item 6, 2026-12-04.** Built in the change that added this paragraph: `feedEntryShown`
(`src/template.html`) places each feed entry by its resolved realm for both the drawer
lanes and the NEW badge. With a cycle open, the live-only view keeps the live lane, the
Shipped blocks and their badges and hides only PTR-realm entries; the Both and PTR views
show the whole feed as before. With `ptr` null nothing rendered changes (every drawer,
badge, the grid and the strip compared in Chromium); the script hash in the CSP moves.
With `ptr` set in a scratch copy and Playwright present, this branch and master give the
same result: 4 red (the `PHASES` pin, the take-coverage pin, "a spec with takes but no
writeup", "a settled forecast report is reachable") and 6 skipped. The 12.0.7-only
invariant ran on 2026-12-04 rather than skipping, because a live hotfix entry was inside
the NEW window, and passed under its revised assertions. The settled-report invariant was
the owner call above, decided the same day (item 10).

The metric-name test's empty-cycle allowance ends when the first series carrying the
cycle's marker lands, and the full walk then needs every name in `ptrMetricNamesFor` to
resolve. That contract still lists 12.1's families (one is a 12.1 dungeon), so the recipe
commit that lands the first 12.2 series revises it in the same change, or the nightly's
test gate reds on the night the data arrives.

**Item 7, 2026-12-04.** Built in the change that added this paragraph. `PROJECTION_MODELS`
(`src/render.mjs`) holds both weight tables: v14 = D3 (prior .10, empirical .45, next-patch
list .60; the M+ testing percentile reads DPS only, raid keeps every role; the Dummy Dome
score is recentred like v12's percentile), `PROJECTION_VERSION` 14 and
`SHADOW_PROJECTION_VERSION` 13. The shadow computes beside the published model
(`spec.shadowProjection`), never reaches the page (`publicationPayload`), and `--frozen`
records both, in the artifact (`cells[*].shadow`, `shadowProjectionVersion`) and the
history snapshot; `npm run report-card` prints the shadow's grade on the same rows. With
`ptr` null nothing rendered moves: 0 of 80 forecast letters and 0 of 80 consensus letters,
every score and confidence equal, and the page differs only in `meta.projectionVersion`
(13 to 14, read by nothing) and the CSP hash. With `ptr` set in a scratch copy (marker
"12.2 PTR", `since` 2026-12-03, no Playwright) the suite has the same two reds as above,
the synthetic-cycle test passes, and all 80 cells are prior-only on the consensus letter,
under v14 and the shadow alike. Raid testing keeps every role, because the audit defined
D3's role cut on M+ only. The meta-nudge marker question above was not part of D3; it was
decided the same day (item 10).

**Item 10, 2026-12-04.** The owner answered both questions on 2026-12-04, and the change that
added this paragraph builds them.

- *The scorecard chip stays.* `#forecast-grade` is the page's only link to
  `forecast-report.html`. It now shows whenever the report has a comparable settled grade,
  with a cycle open or not, and reads "12.1 forecast: 41 of 80 right · +28 days". The
  patch comes from the artifact (`meta.forecastReport.forecastPatch`, `phasePatch` of its
  `phase`), not a literal, so beside the cycle's live 12.2 column it cannot read as that
  column's grade. The `.mnote`, the link and the invariant's other assertions are
  unchanged; the invariant now also checks the label and that it does not name the open
  cycle's patch.
- *The meta nudge names the cycle.* With a cycle open, a general-creator meta read counts
  only when it is dated on or after `since` **and** its `patchContext` carries the marker
  ("12.2 PTR — …", item 0's framing). The test keys on the window's own marker
  (`scope.cycle`), so between cycles nothing is filtered, and a cycle with no marker
  admits no read. It binds v14 and the v13 shadow alike. `PROJECTION_VERSION` stays 14:
  no output moves between cycles, v14 has produced no recorded output under an open cycle,
  and it is an evidence-window rule like item 1's (reasoning beside the constant).

Measured. With `ptr` null the built page differs from master only in the template script,
its CSP hash and the one payload field `meta.forecastReport.forecastPatch` ("12.1"); the
chip reads "12.1 forecast: …" where it read "Forecast: …"; `forecast-report.html` and
`s1.html` are byte-identical; 0 of 80 forecast letters, scores and confidence tags and 0
of 80 consensus letters move. With `ptr` set in a scratch copy (marker "12.2 PTR", `since`
2026-12-03, Playwright present) the settled-report invariant passes, and the reds left
are the three the open commit owns: the `PHASES` pin, the take-coverage pin and "a spec
with takes but no writeup" (725 tests, 714 pass, 3 fail, 8 skipped). Master in the same
copy has those three plus the settled-report invariant (713 pass, 4 fail, the same 8
skipped). The meta nudge changes on 0 of 80 cells there, under v14 and the shadow alike,
because no note is dated on or after 2026-12-03. As a counterfactual with `since` moved
back, the old date-only rule nudged 2 of 80 cells from 2026-10-13 and 9 of 80 from
2026-08-18, every one on a Season 2 read (no note on file names "12.2 PTR"); the new rule
nudges none, and no letter moves in either case.

### Phase 2: the open commit (one reviewed PR, from a worktree)

Trigger (decision 2): Phase 1 merged, and Blizzard's first Eclipse development-notes post
exists. `since` is that post's date.

- `src/normalize.mjs`: `ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "<date>" }`
  and `patchName: "Eclipse"`. `marker` is a frozen data key for the whole cycle.
  `livePatch`, `liveSeason`, `liveLabel` and `liveSince` do not move.
- `src/render.mjs`: `SNAPSHOT_PHASE` "12.1-live" to **"12.2-ptr"**. The name follows the
  2026-08-15 decision that the field carries the patch phase. The 12.1 report card is not
  disturbed: `createForecastReport` grades within the artifact's own cycle and both
  checkpoints are settled, but re-run `npm run report-card` before and after and compare.
- `data/ptr-builds.json`: the `thread` key moves to the Eclipse development-notes topic.
  Existing entries stay.
- Writeups (decision 3): copy the 39 `spec.ptr` objects to the archive file, keyed by
  class and spec, then set each to null. The archive is append-only and joins Gate 0's
  immutable set, like `data/season-final.json`. Demonology's null stays null. The archive
  stays repo-only, with no page and no link (owner decision 2026-12-05, "Repo is enough").
- `test/normalize.test.mjs` pin; the CLAUDE.md posture paragraphs and take-coverage
  paragraph; the ptr-watch, watch-creators and paste-discord skills' "between cycles"
  blocks; both `nightly.yml` agent prompts where they say no cycle is open.
- `npm run instructions:check`, `npm run test:quiet`, `npm run build`, then open the
  built page: Era toggle present with "12.2 PTR", chip "12.2 PTR — ECLIPSE", no frozen-forecast
  banner, forecast column equal to the consensus letters, no 12.1 writeup shown as current.
  The settled scorecard chip stays and reads "12.1 forecast: X of Y right" (item 10).
- The merge touches `nightly.yml`, so `dispatch-nightly.yml` starts a nightly at once.
  Expect the anomaly gate to need a look that night: the forecast lane changes source.
  The anomaly, churn and value-move acks stay human inputs, given per run.

### Phase 3: lanes while the cycle is open

| Lane | Re-arms by itself when `ptr` is set | Needs a reviewed edit |
|---|---|---|
| Era toggle, PTR column qualifiers, "build feed" heading, "PTR:" stamp | yes (labels come from `PHASES`) | `patchName` |
| Frozen 12.1 forecast column and its banner | stand down | none; `forecast-report.html` keeps the 12.1 grades |
| Live projection | resumes | Phase 1 items 1, 2, 7 first |
| `expertRead`, take era, the creator audit's coverage sweep | yes, keyed on the marker | takes must say "12.2 PTR" in `patchContext` |
| CLAUDE.md take-coverage pin | re-arms | prose rewritten in Phase 2 |
| PTR metric names | derive from the marker | series must exist; test allowance |
| Feed: `realm: "ptr"`, `patch: "12.2"` entries | validation admits them | `thread` key; ptr-watch posture |
| `spec.ptr` writeups | ptr-watch step 4 applies again | archive and clear (decision 3) |
| WCL PTR series | raid and M+ testing, DPS only; raid over one week, M+ over two (2026-12-25) | `src/wcl-ptr-capture.mjs` (2026-12-17); others need a recipe commit |
| An `era: "ptr"` tier list | Icy Veins' M+ list: the local run registers it the day it names 12.2 or Season 3 (2026-12-25) | any other: an entry in `preparedSources` (`src/tier-pages.mjs`), its scale and its age limit |
| Tier-list pages that move to Season 3 early | forecast input and frozen lane, automatic | "s3" in `seasonOrder` (Phase 1) |

Notes on the lanes that need hands:

- **Development notes.** When the thread appears, ptr-watch logs each build as
  `kind: "build"`, `realm: "ptr"`, `patch: "12.2"`, with the coverage gate as before. A new
  cycle is a new thread: never extend topic 2317811. PTR hotfix rounds are
  `kind: "hotfix"`, `realm: "ptr"`. Live 12.1.7 tuning keeps `realm: "live"`. The
  official-notes ledger keeps tracking the live hotfix compilations only; an Eclipse
  preview source there is not part of this plan.
- **Class sets.** `spec.tierSet` is the Season 2 set as fact and the drawer says so.
  Season 3 bonuses read off the notes go in the writeup's `set2`/`set4` during the cycle
  and move to `tierSet` at the season flip. The tier-set upkeep gate fires on any
  set-touching build highlight, so it needs a cycle-aware form before the first one lands.
- **Creator takes.** Window: videos published on or after the cycle's start date. Takes
  are framed "12.2 PTR" and scoped by bracket as now. The local run fetches without a title
  filter inside that window; the nightly keeps its filter and the 25-request cap.
- **WCL.** Probe only until a recipe is reviewed. Read the probe for new zones by
  partition label and encounter count, never by name or id pattern (live and PTR zones
  shared names last cycle). Which series to collect follows the model decision: a series
  the model does not read is display-only and needs its own reason to exist. Contract rows
  in `data/required-sources.json` and the recipe in `src/wcl-ptr-capture.mjs` are
  owner-reviewed edits; the agents never add them. (Corrected 2026-12-21: this line named
  `RAW_RECIPES` in `src/fetch-wcl.mjs`, which nothing read. PTR testing numbers come through
  `src/wcl-ptr-capture.mjs` in a local run.) The zone-52/54/56 rows stay as 12.1 receipts. Since 2026-12-05 the
  probe prints that read itself: per-spec entry counts on each chosen zone's encounters
  and difficulties against `MIN_RANK_N`, the zones it chose and why, and whether Dummy
  Dome lists a 12.2 partition (`docs/wcl-supported-collection.md`, "PTR coverage").
  Its first run refused every PTR board for the partition argument the 12.1 recipes never
  sent, so it now tries four query shapes per zone and reads one control encounter on the
  closed 12.1 Dummy Dome; the same paragraph records both.
- **Sims.** Bloodmallet and SimulationCraft keep describing the live tier. A Season 3
  sim tier is a flip-time adoption, wholesale, as `MID1` to `MID2` was.

### Phase 4: later, each with its own runbook

**The steps are in [`docs/s3-flip-runbook.md`](s3-flip-runbook.md)** (written 2026-12-21):
what to prepare before the launch, the forecast freeze, the launch label, the Season 3
switch, the +14 and +28 report card, how to back out, and which alerts to expect. Values
Blizzard has not announced say "to be filled in" there. Rehearse the switch with
`node src/rehearse-season-flip.mjs --tests`. `docs/s2-flip-runbook.md` is the record of the
August switch.

At that freeze, the writer also saves `listBenchmark` in both the artifact and the
declared history file. Each publisher gets one vote from its verified Season 3
lists available by the cutoff. Unrated specs stay empty. This comparison excludes
live grades, testing, creator opinions and adjustments. It never changes the forecast.

At +14 and +28, check the matched pairs in `forecast-report.html` or run
`npm run report-card -- --settled YYYY-MM-DD` with the first saved live date at
each checkpoint. Compare main letters and exact tiers on those same pairs. Read
the coverage first. Some publishers also contribute to the settled rankings.
Keep the model weights unchanged until both checkpoints have been reviewed.

## Heartbeat and gates involved

- `snapshot-phase` (pipeline key, red every day): armed on 2026-12-15, when the owner set
  `PHASE_FLIP_DUE` to "2027-02-16". Moved to "2027-02-25" on 2026-12-25 (owner order):
  Blizzard's post of 2026-12-14 gives 12.2 "likely the 16th, subject to change" and dates no
  Season 3. From February 26 it reds the heartbeat until the Season 3 flip is made or the
  date is moved.
- `method-published` and `wowmeta`: accepted by date through 2027-02-16 (owner decision
  2026-12-15). Both return as new alerts on February 17 unless refreshed or renewed.
- `live-patch-label` (pipeline key): armed for 12.2 on 2026-12-25 (owner order). From February 16
  it asks for the launch label (`PHASES.ptr.label` "12.2"). The page and this alert read one date,
  `NEXT_PATCH.release` in `src/normalize.mjs`. At the Season 3 flip `livePatch` returns to null.
- New PTR contract rows get their own `maxAgeDays`; a PTR lane that Blizzard closes
  between test windows should be null-aged or carry a dated `acceptedStale`, not red daily.
- The per-source churn gate exempts a source and bracket on the night its
  `seasonVerified` advances. `freeze-season` then lifts that outlet's last Season 2
  letters into the frozen lane; both need "s3" in `seasonOrder`.
- Gate 0: `required-sources.json`, `scales.json`, registry structure and
  `data/season-final.json` stay immutable to the nightly agent, so every contract or
  registry change in this plan is a human-reviewed commit.

## Not verified

- The Wowhead article bodies were read from the RSS feed, not the pages.
- The simulated page was not built or opened; the lane table's "re-arms by itself" rows
  for the template rest on the code and on the 12.1 cycle having run this way.
- The audit's model ablation (F34) was not re-run here; its numbers are quoted from
  `docs/audit-2026-10-04.md` (on its own branch until 2026-12-06, now on `master`).
- No WCL probe was run: the PTR is not open.
- Whether the nightly's anomaly gate passes on the night of the open commit.

## Push rule

Every merge in this plan, this runbook included, follows the push rule in
`docs/1215-launch-runbook.md`: no nightly in progress, queued or pending, the previous
master commit's publish, deploy and Tests finished, and
`gh pr merge <N> --squash --match-head-commit <sha>`. Work from a worktree, never the main
checkout: the local `wow-ptr-watch` task runs there.
