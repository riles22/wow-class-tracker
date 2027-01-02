# 12.2 launch and Season 3 switch runbook

**Status:** written 2026-12-21, before Blizzard dated anything. Every value that Blizzard or a
publisher has not announced reads **to be filled in**. Fill it from the official page on the day,
never from memory. The model is `docs/s2-flip-runbook.md`, the August switch.

There are two separate days, and one job that sits between them:

| Day | What changes | What stays |
|---|---|---|
| **12.2 launch** | The forecast is frozen, then the page says "12.2" is live | Season 2 is still the season: its letters, sets and Warcraft Logs boards |
| **Season 3 opens** | Nothing in the repository by itself | The page keeps showing Season 2 |
| **The switch** (Season 3 open, and at least two tier lists describe it) | Season 3 becomes the live season, in one commit | The frozen forecast, history and archives |

**Who does what.** *Owner* means the maintainer decides it and either makes the edit or orders it in that
session. *Agent* means Claude may prepare or run it. The freeze, the launch label, the switch and
every `PHASES`, `SNAPSHOT_PHASE`, `PHASE_FLIP_DUE` and `LABEL_FLIP_*` value are the owner's. An
agent may write them on a branch when told to, and never decides them.

**Values to fill in**

| Value | Where it goes | Now |
|---|---|---|
| 12.2 US release date | `NEXT_PATCH.release`, `src/normalize.mjs` | 2027-02-16 since 2026-12-25 (Blizzard: "likely the 16th, subject to change") |
| Season 3 opening date (US) | `NEXT_PATCH.seasonStart` when announced; `PHASES.liveSince`, `src/normalize.mjs`, and `liveSince`, `src/wcl-live.mjs` | to be filled in |
| Raid zone: id, name, partition, bosses | `LIVE_LEADERBOARDS`, `src/wcl-live.mjs` | to be filled in from the probe (step 5) |
| Mythic+ zone: id, name, partition, dungeons | the same | to be filled in from the probe (step 5) |
| Season 3 sim tier and report address | step 24 | to be filled in |
| 12.2 hotfix topic | step 11 | to be filled in |

---

## A. Now until the 12.2 launch

**1. Read the 40 tier sets** (agent writes, owner reads). Season 2's set stays on the page until the
switch, and the switch cannot be made without all 40 Season 3 sets. **All 40 are written** in
`docs/s3-tier-sets.json`, as Blizzard's notes stood on 2026-12-22. None is reviewed yet.

```
node src/season-sets.mjs --draft docs/s3-tier-sets.json
node src/season-sets.mjs --check docs/s3-tier-sets.json
```

- **After new builds** (agent): `--draft` keeps the wording and puts each newer change behind it. Fold the
  change into `set2` or `set4`, place or drop an entry marked "not placed", and move `written` to that day.
  A change to an amount the notes never state ("damage increased by 15%") stays out of the text.
- **To finish** (owner): read each set, then write the date in `reviewed`. Best once 12.2 is out, when the
  tooltips are final. An agent never fills in `reviewed`.
- **Three have a question only the tooltip in the game answers** (`open`): Guardian Druid (does Mangle still
  give 2 more Rage?), Marksmanship Hunter (what grants the Shadow Hunter effect?) and Elemental Shaman (are the
  numbers right?). Correct the text, then remove `open`. `--check` refuses a review while one stands.

*Check:* `--check` says `40 of 40 ready`. Today it says 0 of 40, all waiting for a person.

**2. Rehearse** (agent), monthly and in the week before each of the two days:

```
node src/rehearse-season-flip.mjs --tests
```

It clones the last commit outside the repository, makes the whole switch with invented zones, leaves
each requirement out in turn to see it refused, runs the nights after it, and runs the test suite
before and after. *Check:* the only failures are the tests named in "Test edits" below.

**3. Expect two age alerts** (agent reports, no edit). They are warnings and stop nothing.
- `icyveins-published` from **2027-01-15**: its pages say 2026-11-30, and the limit is 45 days.
- `wowhead-published` from **2027-02-11**: its pages say 2026-10-13, and the limit is 120 days.

Each clears when the publisher updates. Read the page. If it really has not changed, leave the alert
or let the owner accept it by date (`acceptedStale`). Never raise a date by hand.

**4. When Blizzard dates or moves something** (owner), one small pull request. First done on 2026-12-25,
with Blizzard's likely date.
- `src/normalize.mjs`, `NEXT_PATCH`: `release` is the US date, and both the sentence under the grid and the
  alert `live-patch-label` read it. `said` and `source` name the post that gives it. Set `mayMove: false`
  when the date is final, and `seasonStart` when Season 3 is dated.
- `src/render.mjs`: `PHASE_FLIP_DUE` = the Season 3 opening plus two days. Until Season 3 is dated it is the
  release plus nine days ("2027-02-25" today), because Season 2 opened a week after its patch.

*Check:* `npm run validate`, `npm run build`, `npm run test:quiet`; the section under the grid gives the new
date. From the release date the heartbeat alert
`live-patch-label` stays red until step 8 is done. That is its job.

**5. Find the Warcraft Logs zones** (agent): start `wcl-probe.yml` by hand. It only reads. Do it when
the zones first show data, and again on the day of the switch. As listed on 2026-12-04, and not to be
trusted until read again: raid zone 59 "The Worldcore" with a partition named "12.2", and zone 63
"Mythic+ Season 3" with a partition named "Season 3". Both were closed and empty.
- The live zone and the PTR zone share a name (60 and 64 were the PTR ones). **Tell them apart by the
  partition's name**, never by the zone's name or number.
- Partition numbers start again at 1 in every zone.

**6. Choose the lists to wait for** (owner). The switch needs at least two tier lists on Season 3 in
**both** brackets. One list would make the whole consensus one outlet's opinion, and none is refused.
In August, Wowhead moved nine days before the season. Read each list's byline again that day and compare it
with the page's `author` in `data/sources.json`: that name decides whose videos the forecast leaves out, and no
script checks it. Lists change hands, and a correction is a reviewed edit.

---

## B. The 12.2 launch

Do 7 before 8: the freeze before the maintenance starts, the label once 12.2 is live (step 8) and before
the next nightly run (planned 10:37 UTC, 2:37 am Pacific, often hours later). That run may log live 12.2
notes, and validation refuses them until the label says 12.2. Follow the push rule in
`docs/1215-launch-runbook.md`, and keep the `wow-ptr-watch` desktop task off master while you work.

**7. Freeze the forecast** (owner), on the last refresh before the patch is live:

```
npm run validate
node src/snapshot.mjs --frozen
npm run build
```

It writes `data/forecasts/frozen-<date>.json` and `data/history/<date>.json`. Commit both, with `dist/`.
This is the forecast that will be graded, so nothing measured after the launch may be in it.
- The date is a UTC date. The freeze and the switch's snapshot (step 21) must be on **different UTC
  dates**, because a snapshot on the freeze's own date is skipped.
- A late freeze, made from an older commit, takes that commit's own date, the one of its newest
  `data/history/` file: `node src/snapshot.mjs <date> --frozen`. Without it the record gets today's date. The
  page calls that day "before release", so a date after `NEXT_PATCH.release` is refused.
- Running it again on the same date with the same data is safe and keeps the first record.
- A second freeze on a later date is refused. If the launch slips and the owner wants a newer one, add
  `--refreeze`. The later one is then graded, and the earlier file stays.
- It is refused once the launch label says 12.2 (step 8), and once `SNAPSHOT_PHASE` no longer ends in "-ptr".

*Check:* both files are committed, and `"frozen": true` is in the history file. The home page's line "12.1
forecast: 41 of 80 right" is now gone, and `forecast-report.html` shows the 12.2 forecast with two checks to
come. Both are expected, until 14 days after the switch.

**8. Set the launch label** (owner), when Blizzard's own page says 12.2 is live in the US.
- `src/normalize.mjs`: in `PHASES.ptr`, `label: "12.2 PTR"` becomes `label: "12.2"`. **Do not change
  `marker` or `since`.** Do not set `livePatch` to 12.2: while the cycle is open the label speaks for it.
- `test/normalize.test.mjs`: the test named in "Test edits", launch row.
- The launch wording in the prompts and skills ("Text that names the season", launch column).

*Check:* `npm run validate`, `npm run build`, `npm run test:quiet`; the page's patch switch and stamp say
12.2 without "PTR"; an opened spec card nowhere calls 12.2 "not live"; `node src/check-refresh.mjs --age`
no longer lists `live-patch-label`.

*Check the forecast too* (since 2026-12-25 it stays through launch week). The title and the section under the
grid still say "12.2" and "forecast", and the section no longer gives a release date. The forecast column, the
section, Compare all and the spec cards show the letters of step 7's file and say it was saved on that date,
before release. If no date shows, step 7 was missed: the page then keeps the computed forecast. Freeze from the
last commit before this one, with that commit's own date (step 7).

**9. Merge** (owner). Editing `nightly.yml` starts a nightly by itself. Push nothing else until its
publish, deploy and Tests have finished.

**10. Log the shipped 12.2 notes** (agent, local run): `kind: "patch-notes"`, `realm: "live"`,
`patch: "12.2"`. Then two things about tier sets, because **live** entries count for the set shown now:
- Validation will say that every spec with a set line in these notes needs a newer `tierSet`. Until the
  switch that field is still the **Season 2** set. Do not put the Season 3 text there. Check that the
  Season 2 text still stands and move only its `asOf` and `source`. Change the text only where the
  notes change a Season 2 bonus.
- `season-sets --check` will list the same specs as "changed since the review". Compare the shipped
  text with `docs/s3-tier-sets.json`, correct it, and move `reviewed`.

**11. Add the 12.2 hotfix topic** (agent prepares, owner merges). Blizzard opens a new topic for each
patch, usually within days, and the collector cannot notice it. One pull request, on the model of `5c0735fc`
(12.1.7):
- a `live-hotfixes-122` row (`patch` "12.2", `since` = the release date) in `src/official-notes.mjs`, and its
  id in `data/required-sources.json`;
- its block in `data/official-notes.json`. The collector builds it, the way the ptr-watch skill installs any
  ledger, and every section in it needs a review. A block without posts is refused;
- in `test/official-notes.test.mjs`, the fourth compilation: the lists of configured sources and requested
  topics, its fixture date and its feed entry. Five tests fail until then;
- the topic number in `CLAUDE.md`, `SOURCES.md` and the ptr-watch skill.

**12. Leave the sims alone** (agent). From the release date nothing from Bloodmallet is merged until
every stored chart has been re-simmed on or after it (`refresh-metrics` skill).

---

## C. Between the launch and the switch

The season is still "s2", so lists that move to Season 3 leave the consensus. Their last Season 2
letters are kept by `freeze-season.mjs`, which every publish runs, and the page keeps a full column. The
forecast column is the one saved in step 7, with its date, until the switch and through both grades. A later
take, test log or tier list no longer moves it. Nothing has to be edited. Each day, look at which season the lists describe:

```
node -e "const d=JSON.parse(require('fs').readFileSync('data/sources.json'));for(const s of d.sources??d)if(s.kind==='tier-list')console.log(s.id,JSON.stringify(s.pages.filter(p=>p.seasonVerified&&!p.ancillary).map(p=>[p.bracket,p.role,p.seasonVerified].join(' '))))"
```

When Archon's Mythic+ pages first say Season 3, its capture is refused until a person has looked at the pages and
the check is run again with `--season=s3` (`local-run` skill). That guard stops Season 3 letters being filed as
Season 2, so do not work around it.

Warcraft Logs may add a "12.2" partition to the Season 2 raid zone (53). The raid row then reads `partial` and names
it, while rows keep coming from the old partition. Leave it alone: the switch replaces the whole zone. It does mean
one success fewer each night, so if nights stop with "only … sources succeeded", do step 18 early.

**Go** when all of these are true. **Wait** otherwise, and move `PHASE_FLIP_DUE` if waiting passes it.
- Season 3 is open in the US, read from Blizzard.
- At least two lists show `s3` on **every** page in both brackets, and their letters really were merged
  (validation warns when a list's letters are still identical to its frozen Season 2 ones).
- The frozen 12.2 forecast is on master, with an earlier UTC date than today.
- `season-sets --check docs/s3-tier-sets.json` says 40 of 40 ready.
- The probe has shown both live zones, with their partitions, bosses and dungeons.

---

## D. The switch commit

One branch, one commit, one pull request, from an up-to-date master. Prepare it with the agent; the owner
approves it. Start after the day's nightly, deploy and Tests have finished, and stay clear of 10:30 to
12:30 UTC. It has to be a person's run: a scheduled night cannot carry an acknowledgement.

**13. Archive Season 2 first.** It refuses to run after step 14.

```
node src/freeze-season-archive.mjs --season s2
```

- `src/serve.mjs`: add `/s2.html` beside `/s1.html`.
- `test/ui-invariants.test.mjs`: the link allowlist, `index|s1|forecast-report` becomes
  `index|s1|s2|forecast-report`.

*Check:* `data/season-archive/s2.json` exists, and the next build writes `dist/s2.html` and a second link
under "Past seasons". If one more refresh lands before the merge, redo it with `--force`. Never after.

**14. `src/normalize.mjs`, `PHASES`:**

| Field | From | To |
|---|---|---|
| `liveSeason` | `"s2"` | `"s3"` |
| `liveLabel` | `"12.1"` | `"12.2"` |
| `ptr` | `{ marker: "12.2 PTR", … }` | `null` |
| `liveSince` | `"2026-08-18"` | Season 3's US opening date, to be filled in |
| `livePatch` | `{ label: "12.1.7", … }` | `null` |

`patchName`, `seasonOrder` and `seasonLabels` stay.

If `data/sources.json` holds `icyveins-ptr` (the Season 3 list from the test server), take it out here. Icy
Veins' live pages carry that opinion now, and the frozen forecast keeps what the list added to it:

```
node -e "const fs=require('fs'),put=(f,d)=>fs.writeFileSync(f,JSON.stringify(d,null,2)+'\n'),get=f=>JSON.parse(fs.readFileSync(f)),S='data/sources.json',P='data/specs.json',specs=get(P);for(const s of specs)delete s.ratings?.mplus?.['icyveins-ptr'];put(S,get(S).filter(s=>s.id!=='icyveins-ptr'));put(P,specs)"
```

**15. `src/render.mjs`:** `SNAPSHOT_PHASE` `"12.2-ptr"` becomes `"12.2-live"`. `CONSENSUS_VERSION` goes up
by one (7 to 8 today), with a line in its version log. Do not touch the projection versions.

**16. The Warcraft Logs recipe.** First remove Season 2's rows, then replace the recipe:

```
node -e "const fs=require('fs'),f='data/specs.json',d=JSON.parse(fs.readFileSync(f));let n=0;for(const s of d)s.metrics=(s.metrics||[]).filter(m=>!(/^Leaderboard median .*\(S2 /.test(m.name)&&++n));fs.writeFileSync(f,JSON.stringify(d,null,2)+'\n');console.log(n,'rows removed')"
```

- `src/wcl-live.mjs`, `LIVE_LEADERBOARDS`: `season: "s3"`, `label: "12.2"`, `liveSince` as in step 14, and
  both brackets' `zoneId`, `zoneName`, `partition`, `partitionName`, `reviewedPartitions`, `encounters` and
  `excludedEncounters` from the probe. Leave difficulty, size and keystone level unless the probe shows
  they changed. Nothing else holds the recipe: names, validation and the two source requirements read it.
- `minRows` are the normal minimums: 200 of 360 possible raid rows (9 bosses, 40 specs) and 280 of 320
  Mythic+ rows (8 dungeons). With a different number of bosses or dungeons, keep the same share.
- The first weeks. Season 2's first rows took 18 days to arrive, so set lower minimums with an end date:

```js
firstWeeks: { until: "<date, to be filled in>", reason: "Season 3's boards are still filling", minRows: { raid: 0, mplus: 0 } },
```

`until` may be at most 42 days after `liveSince`. The day after it, the normal minimums apply again without
an edit. *Check:* `npm run validate` accepts it. It refuses a wrong shape or a longer window.

Then replace Season 2's collection receipt with an empty one for the new zones:

```
node src/wcl-coverage.mjs --start
```

**Do not delete `data/wcl-coverage.json` instead** (this step said so until 2026-12-26). A night's publish takes in
only files the repository already holds, so the collector's new copy would stop every night after the switch.

**17. The 40 tier sets:**

```
node src/season-sets.mjs --apply docs/s3-tier-sets.json
```

It refuses to run before step 14 or with fewer than 40 ready. *Check:* it reports 40 sets.

**18. The "at least 5 sources" minimum** (owner decides). In 15 of the last 20 nights exactly five sources
succeeded besides Warcraft Logs and Mythicstats, so one more miss would stop the night. If it is lowered,
change **both** values, or the heartbeat turns red at once:
- `data/required-sources.json`: `minSuccessfulSources` 5 becomes 4.
- `src/check-refresh.mjs`: `FLOOR_RESTORE_DUE` = the same date as `until` in step 16. `FULL_FLOOR` stays 5.

**19. Words and tests:** "Text that names the season", switch column, and "Test edits", switch row.

**20. Check it** (agent):

```
node src/freeze-season.mjs
npm run validate
npm run build
npm run test:quiet
```

*Expect:* `freeze-season` reports the Season 3 lists as live again. Validation names what is missing if a set,
the frozen forecast, the lists or a Season 2 row was forgotten. Read `dist/index.html` in the browser: both
letter columns are filled, the PTR view is gone, the drawer shows Season 3 sets, the page still offers the frozen
forecast. Search the built page for "12.1" and "Season 2": a statement about where a number came from may
stay, and a statement about what is live may not.

**21. Save a snapshot in the same commit, then build again:**

```
node src/snapshot.mjs
npm run build
```

**Do not skip this.** Without it every later night compares Season 3 letters with Season 2 ones and is refused
(34 letters moved in the rehearsal, and the limit is 25). *Check:* today's `data/history/<date>.json` says
`"phase": "12.2-live"`.

**22. Merge** (owner), under the push rule. The nightly it starts is the first Season 3 night. *Check:* the live
page, `/s2.html`, a spec page, `sitemap.xml`; then that night's publish, deploy and Tests.

---

## E. After the switch

**23. The first weeks** (agent reports, owner acknowledges).
- Few or no Warcraft Logs rows is normal and publishes honestly. The two rows are `unreachable` or `partial`.
- Every further list that moves to Season 3 changes many letters at once. In the rehearsal Method moved 27
  and Archon 32, and the limit is 25. Read the page, then run that night by hand with
  `anomaly_ack: "Season 3: <list> moved to its Season 3 pages"`. A local run stops at `npm run gates:local` for the
  same reason, and a person approves that finding by its id.
- Before `until` passes, count the rows. If they are below the normal minimum, nights stop the next day with
  `"wcl-leaderboard-raid" has … rows, below the 200 floor`. The owner may set a later `until`, up to the
  42 days, or a lower `minRows` for good with a reason.

**24. The Season 3 sims** (agent prepares, owner acknowledges). When every stored chart names the new tier, adopt
all of them in one run, or none. Read the tier off the charts and open the new SimulationCraft report before
writing its address; do not guess it from the old one. "MID2" is written in `data/sources.json`,
`data/required-sources.json`, `SOURCES.md` and the `refresh-metrics` skill. It needs one `value_move_ack`.

**25. Restore the minimum** (owner), by `FLOOR_RESTORE_DUE`: `minSuccessfulSources` back to 5. After that date the
heartbeat shows `min-sources-floor` every day until it is done.

**26. Grade the forecast** (agent runs, owner publishes): **14 and 28 days after the switch**, counted from the first
snapshot that says "12.2-live", not from the launch.

```
npm run report-card
npm run report-card -- --settled <date of the second checkpoint>
```

Output marked DRIFT is a preview. All five saved models (v18, v17, v16, v15 and v13) are graded. Do not change a forecast weight before both
checkpoints are done.

**How the models are judged.** Written on 2026-12-25, before the freeze. Do not change it once a 12.2 result is known.
The report card prints this rule and applies it.
- **Only damage specs decide**, 27 in each bracket. Seven healers and six tanks are shown, but one spec moves them too
  much to decide anything.
- **Order first:** the average of the raid and the Mythic+ rank correlation (Spearman). **If that is a tie, the average
  miss** in letter steps, over the same 54 grades. The count of right letters decides nothing.
- **A gap under .20 is a tie**, in both measures. On 12.1's seven replayed dates the damage specs were redrawn at random
  3,000 times. The gap between v18 and another model moved by ±.20 in order and ±.17 steps on average (the middle 90%).
- **Shown beside them, never a candidate:** keeping the old tiers, and one letter for every spec (the main letter most
  common among our own live grades on the day of the freeze; on a tie, the better one).

| At both checkpoints | What follows |
|---|---|
| Ties, mixed results, or v18 ahead | v18 stays. |
| v18 clearly behind the same model twice | That model is a candidate, and the owner decides. With several, the one with the best order comes first. |

Nothing changes by itself. Expect ties: with every list in, the models stood .00 to .12 apart in order on 12.1's freeze
day. So the card also grades the forecasts saved on 2026-12-24, 2027-01-15 and 2027-02-01, or the next saved day, as a
**side check, not a grade**. That is where an early advantage of v18 would show. Tell the owner what it says; it does not
change the table.

The chances of S or A are graded against `typical`, the chance with no evidence, which snapshots save since 2026-12-25.

**27. Update `CLAUDE.md`** ("Where things stand"), `README.md` and the project board.

---

## Backing out

| When | What to do |
|---|---|
| Before a merge | Close the pull request. Nothing has changed. |
| The launch label, before any live 12.2 entry is in the feed | Revert that commit. |
| The launch label, after one | Fix forward. Validation refuses live 12.2 entries under the old label. |
| The switch, **before the next nightly** | `git revert` the switch commit only. Rehearsed 2026-12-21: validation and the build pass on the reverted tree. |
| The switch, after a night has saved a "12.2-live" snapshot | Fix forward. The report card starts its 14 and 28 days from the first such snapshot, and history files are not deleted without the owner's decision. |
| The freeze | Never delete it. Replace it only with `--frozen --refreeze` on a later date, before the launch label. |

Keep `data/season-final.json` and the frozen forecast through any revert. The Season 2 archive may be reverted with
the switch: step 13 writes it again.

---

## Red alerts to expect

| Alert | When | What to do |
|---|---|---|
| `icyveins-published`, `wowhead-published` | from 2027-01-15 and 2027-02-11 | Step 3 |
| `live-patch-label` | from the release date until step 8 | Do step 8 |
| `snapshot-phase` | from the day after `PHASE_FLIP_DUE` (2027-02-26 today), daily | Make the switch, or the owner moves the date |
| `method-published`, `wowmeta` | from 2027-02-17, when both acceptances end | The owner reviews each: accept to a new date, or act |
| `bloodmallet`, `simulationcraft` | after the launch, while sims are held | Normal until step 24 |
| `wcl-leaderboard-raid`, `wcl-leaderboard-mplus` "no dated state at all" | from the switch until the first rows | Normal. Do not hide it. |
| `tier movement anomaly` or `source churn` on a night | when a further list moves to Season 3 | Step 23 |
| `min-sources-floor` | after `FLOOR_RESTORE_DUE` | Step 25 |

Not expected, and a real fault: `consensus: no spec has a raid letter`, `no forecast of the 12.2 cycle was frozen`, or
a success minimum failure below the lowered value.

---

## Text that names the season

Find every place, because line numbers move:

```
grep -nE "12\.1\.7|12\.2|Season 2|\bS2\b|MID2" .github/workflows/nightly.yml .claude/skills/*/SKILL.md CLAUDE.md README.md SOURCES.md
```

Read each hit. History and dated examples stay. Instructions about what is live change. Lines are as of 2026-12-21,
and of 2026-12-24 for `ptr-watch`, `watch-creators`, `refresh-metrics`, `refresh-tiers` and `local-run`, which became
short that day.

Their `reference/` files keep reasons and old cases word for word, and `SKILL.md` wins over them, so they can stay as
they are. Two are the long forms of blocks changed here: `ptr-watch/reference/posture.md` and
`watch-creators/reference/landing.md`. Give each a dated line at the top that names the cycle it describes.

| File | Lines | At the launch | At the switch |
|---|---|---|---|
| `.github/workflows/nightly.yml`, both prompts | 457-461, 703-708 | "12.1.7 is LIVE inside Season 2" becomes 12.2; add the tier set rule of step 10 | "12.2 is LIVE and opened Season 3" |
| the same | 495-501, 683-688 | the cycle is open and its forecast frozen; shipped notes are `realm: "live"` | the cycle is closed: no writeups, no PTR entries |
| the same | 507-515, 676-682 | live takes open with "Season 2 live (12.2) — …" | "Season 3 live (12.2) — …"; no "12.2 PTR — …" takes |
| the same | 528-529, 692 | no change | "the live season is S3"; which Archon letters are kept |
| `ptr-watch` | 3, 28, 37, 72-128, 170 | the live patch; step 10's tier set rule | the open-cycle block becomes the between-cycles one |
| `watch-creators` | 3, 51, 70, 117-131 | live takes, as above | live takes, as above |
| `refresh-metrics` | 40, 131-144 | the Bloodmallet hold (reads the dates by itself) | the zones; the sim tier in step 24 |
| `refresh-tiers` | 48, 53-54 | no change | season id and the titles the lists show |
| `local-run` | 229-232, 256-259, 304 | the live patch | season, zones, no PTR statistics pages |
| `discord-scan`, `paste-discord` | 15, 32, 98-104, 139; 91-107, 130-147, 156, 167-172, 215-216 | the live patch | cycle closed; the live wording |
| `CLAUDE.md`, `README.md`, `SOURCES.md`, `docs/wcl-supported-collection.md` | titles, "Where things stand", source tables, zones | the live patch | season, patch, zones |

After a change to a skill's name or description: `npm run instructions:sync`, then `npm run instructions:check`.

---

## Test edits

These tests are pinned on purpose, so that the season cannot change without someone changing them. Everything else in
the suite passes in all three states. In August 30 tests had to be edited.

| Commit | File | Test | Edit |
|---|---|---|---|
| Launch label (step 8) | `test/normalize.test.mjs` | "PHASES is the single era vocabulary and carries the current cycle" | `label: "12.2"` |
| Hotfix topic (step 11) | `test/official-notes.test.mjs` | the five that name every configured compilation | add the fourth |
| Switch (step 13) | `test/ui-invariants.test.mjs` | "no agent-writable field can inject markup or a handler into the rendered page" | add `s2` to the link allowlist |
| Switch (step 14) | `test/normalize.test.mjs` | "PHASES is the single era vocabulary and carries the current cycle" | the new values |
| Switch (step 14) | `test/normalize.test.mjs` | "the declared seasons: s3 (12.2) is known ahead of its cycle, and liveSeason has not moved" | s3 is live; rewrite for the next season when one is declared |
| Switch (step 16) | `test/wcl-live.test.mjs` | "reviewed partitions, the Kith'ix switch and derived ceiling are pinned (a recipe change must edit these)" | the new recipe's partitions and row ceiling |

After the switch some tests are skipped because no PTR cycle is open. That is correct, and they return with the next
cycle.
