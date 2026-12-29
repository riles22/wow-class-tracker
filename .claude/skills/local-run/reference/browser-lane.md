# Local run: the browser lane in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open the matching step
when a page or a series is refused, when Archon's season moves, when a full refresh owes Archon's
manifest rows (step 7), or before changing the lane.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

**Browser lane, every local run** (owner decisions 2026-10-27). The runners draw Wowhead's
AWS WAF challenge and Archon's human-verification page, so the nightly refreshes neither;
the owner's own browser loads both as ordinary pages. A local run with Claude in Chrome
connected reads them there, right after Icy Veins. For Archon that is the only route to
its letters, its numeric families and its survivability tiers: the numbers and tiers had
not moved since 2026-08-25 when the lane took them on.
1. Check the browser first (`list_connected_browsers`, then `tabs_context_mcp`). No Chrome
   tools, no connected browser, or a site-permission prompt nobody answers: skip the lane
   and say so at the top of the report.
   - **Brave only, chosen by device id.** The extension's "Browser N" labels are positional
     and change between listings. On 2026-10-27 the label led to another connected browser,
     whose first Archon load drew the verification page; Brave then loaded all nine pages as
     ordinary pages. So `select_browser` by `deviceId`, open a tab on the tracker's own
     page (https://wowspectracker.com/, harmless in any browser), read
     `typeof navigator.brave` and close the tab: `"object"` is Brave. Anything else: try
     the next browser. No Brave among them: skip the lane and say so, and never read it
     through another browser.
2. Ordinary page loads only, one registered page at a time, each in a tab this run opens
   and closes. The registry (`data/sources.json`) is the page list:
   - the six Wowhead tier-list pages;
   - the six Archon pages without a `label`. Take raid letters, "95th pct DPS/HPS
     (Mythic)", raid Popularity and survivability from the Mythic raid pages.
     The Mythic DPS page also serves the "Survivability tiers (Mythic raid)" entry.
     Take M+ letters, "M+ score (95th pct)" and M+ Popularity from the M+ pages.
   - the three "Heroic rankings" pages, for "95th pct DPS/HPS (Heroic)" only.

   Reading a page's result back (promoted from refresh-tiers' log at its 2026-12-09
   prune): in a `browser_batch`, a `javascript_tool` call made right after `navigate` can
   run on the page before (2026-11-02), so have each read wait until `location.pathname`
   is the page just opened and `document.readyState` is "complete". The tool's output stops
   at about 1,000 characters: write a long result into this run's own tab as a `<pre>` and
   read it with `get_page_text`, or keep it on `window` and read it in 900-character slices.

   Never the per-boss or per-dungeon Archon pages (the checker refuses them), and never
   the Warcraft Logs website beyond step 9's four pages (the API is its lane).
3. **Stop at the first challenge.** A page without its data (Archon: no `__NEXT_DATA__`;
   Wowhead: no `[tier-list=rows]` block) or showing a verification or "checking your
   browser" page ends that site's read for the run. Never click, wait out, reload past or
   solve one, never ask the owner to clear one so the run can go on, and never replay
   cookies or use a proxy. Pages already read are applied as usual; the rest keep their
   stored letters, numbers and dates, and the report names the page and what it showed.
   For Archon, a series that needed a page the read never reached is refused whole.
4. **Archon:** run the expression `node src/archon-capture.mjs --snippet` prints in each
   of the nine pages (javascript_tool), save the outputs as
   `{ capturedAt, transport, pages: [...] }` in the scratchpad (`capturedAt` from `date -u` as
   the reads end; the checkers refuse one over a day old), then check the capture:
   ```
   node src/archon-capture.mjs <capture.json> <ratings.json> <metrics.json> --stamps=<stamps.json>
   ```
   - **Letters**, from the unlabeled pages only: it takes the raid **throughput** and M+
     **score** lists by metric name and refuses any other. Popularity is the FIRST list on
     a raid page and gave the same letter as throughput for only 15 of 40 specs
     (2026-10-27), so a first-list read looks like an upstream rebuild, not like an error.
   - **Numbers**, one line per rankings row at stored precision: the role's column rounded
     (`dps` on DPS and tank pages, `hps` on healer pages, `score` on M+), popularity × 100
     at 0.1, and `parses`, which becomes `n`. `asOf` is the date part of the page's
     `lastUpdated`. Heroic popularity is read but never merged.
   - **Survivability**: the Mythic pages' `survivability` tier lists, never the numeric
     survivability column and never a per-boss page (refresh-metrics).
   - **Season**: a page showing another "Season N" than its registry `seasonVerified` is
     refused. Only the M+ pages print one, so the raid pages of that capture are refused
     with them. When Archon really has moved, check it on the pages (raid bosses, dungeon
     pool) and run the checker again with `--season=s3`: the stamps then carry the new
     `seasonVerified`. If only M+ or only raid moved, check the two in separate captures.
     On that day run `stamp-sources` before `apply-ratings` (2026-12-25): the two-read rule stands
     aside only for a page whose label has already moved. The other way round it holds back every
     new letter, and `gates:local` refuses a new label on an unchanged list. Then run
     `node src/freeze-season.mjs`, before step 6's gate (2026-12-26): without it Archon's letters leave
     the consensus unsaved, the gate reads a mass movement, and an unattended run undoes the read
     every day.
   - Its hash covers every line it reads, so it refuses lines mistyped in the copy.

   It reports per page and per series, and writes each series whole or not at all: six
   letter series, seven number series (`archon-popularity` is raid plus M+ Popularity) and
   survivability. A spec missing upstream refuses its series: apply-metrics has no archon
   retire path, and dropping or holding a spec is an owner decision. A series whose values
   and parse counts all equal the stored rows prints `=` and is not written, because
   `lastUpdated` is a page date, not a data date. An empty survivability list prints `–`
   and writes nothing (Archon published it empty 2026-08-16..21); the stored tiers stand.
   Exit 0: everything passed, unchanged or empty. Exit 2: something was refused (✗) and
   the two files hold only the ✓ series. Exit 1: nothing written.
   Era-verify the raid pages from their titles and bosses (refresh-tiers step 2; the checker
   compares the M+ season and requires the full roster, Devourer included), then merge both
   files and date the pages:
   ```
   node src/apply-ratings.mjs <ratings.json>
   node src/apply-metrics.mjs <metrics.json>
   node src/stamp-sources.mjs <stamps.json>
   ```
   The last command writes the run date as `snapshot` on exactly the entries the checker
   lists under "stamp `snapshot`": a letter page whose letters merged, a "Heroic rankings"
   page whose "95th pct DPS/HPS (Heroic)" family merged, and "Survivability tiers (Mythic
   raid)" only when survivability tiers merged (that `snapshot` is the
   `archon-survivability` date, so any other stamp would fake a refresh). It never writes
   `published`: Archon publishes no page date of its own, and `lastUpdated` is not one.
5. **Wowhead:** run the expression `node src/tier-pages.mjs --snippet` prints in each of the
   six pages, save the outputs as `{ capturedAt, transport, pages: [...] }` in the
   scratchpad, then check, merge and date them:
   ```
   node src/tier-pages.mjs check wowhead <capture.json> <ratings.json> <stamps.json>
   node src/apply-ratings.mjs <ratings.json>
   node src/stamp-sources.mjs <stamps.json>
   ```
6. Before each site's merge, copy `data/specs.json`, `data/sources.json` and
   `data/season-final.json` to the scratchpad; the Icy Veins step 3 gate then applies per site, with every key read so far in
   `--read`. With the owner at the keyboard their approval of the finding is the ack. An unattended run copies the three files back (a
   `git checkout` would also undo Icy Veins), carries on, and reports the counts.
   Archon's numbers add the value-move guard to that gate. After `apply-metrics`,
   `npm run gates:local` compares them with the published copy and prints
   `value move:` for a row past `maxValueMovePct` and `family median move:` for a family
   past `maxFamilyMedianMovePct` (limits in `data/required-sources.json`); the checker's
   `check-refresh --manifest will flag:` lines show the same findings before the merge.
   They are what the nightly would need `value_move_ack` for. With the owner at the
   keyboard, show them each finding with the checker's series line (median and largest
   move, parse counts, Archon's `lastUpdated`); their approval of each by its id, recorded in
   the commit message, is the ack (see "Human-acked fixes"). An unattended run cannot
   ack: it copies the three files back, which also undoes that run's Archon letters, and
   reports the findings at the top. The first refresh after 2026-08-25 spans two months
   of gear growth and may trip the family-median limit, so run that one attended.
7. **Archon manifest rows.** A full refresh (the manifest rule above) writes one row for
   each of `archon-tiers`, `archon-metrics`, `archon-hps`, `archon-heroic-dps`,
   `archon-heroic-hps`, `archon-mplus-score`, `archon-popularity` and
   `archon-survivability`. `previousAsOf` and `newAsOf` are the key's stored date before
   and after the lane, read the way `check-refresh` reads it: the rows' `asOf` for the six
   number keys, the registry `snapshot` for the other two.
   - `success` only when the key's series were all written and its stored date is fresh,
     which `--manifest` enforces: a number key's `asOf` within a day of the run, a page key's
     `snapshot` on or after the UTC day the run started. `archon-popularity` needs both Popularity
     series, `archon-survivability` the stamped Survivability entry, and `archon-tiers` all
     six letter pages.
   - `partial`, with a detail, when the key's series were unchanged (`=`), survivability
     came back empty (`–`), a spec was missing upstream, only part of the key landed, or
     Archon's `lastUpdated` trails the run by more than a day (the rows keep Archon's own
     date, as WoWMeta's do; refresh-metrics).
   - `parse_error` with the checker's message when a refusal was about the capture itself
     (hash, column, list, popularity shape); `blocked` with what the page showed when step 3
     stopped the site; `skipped` with the reason when step 1 skipped the lane.

   A partial run leaves the manifest alone and puts the same results in the report.
8. **Captions:** while the anonymous caption lane is 429-blocked, watch-creators step
   2(b)'s interactive lane runs in the same browser, queue-only. Long `was_live` VODs have
   no browser route. Save each json3 as `<dir>/<videoId>.en.json3`;
   `node src/fetch-captions.mjs <dir> <videoId>` then flattens it without fetching.
9. **Warcraft Logs PTR testing** (owner decision 2026-12-17), last in the lane and only
   while the 12.2 cycle is open. The API refuses every PTR zone, so the same browser reads
   four statistics pages: DPS specs on Normal, Heroic and Mythic raid, and in M+.
   - **At most every third day.** Skip it, and say so, when the zone-60 entry's `snapshot` in
     `data/sources.json` is less than 3 days old, unless no "12.2 PTR raid testing score
     (normalized)" row is stored yet. That date is the last read, landed or held.
   - `node src/wcl-ptr-capture.mjs --pages` prints the addresses and the shape to copy. One
     ordinary load each; step 3's rule on challenges applies. The pages must show the median: of one
     week for raid, of two for M+ (since 2026-12-25; the reason is in the file's header).
     "No data available in table" is an empty page, which is allowed.
     Never another WCL page, never a
     link followed from one.
   - **Read with `get_page_text`, not `javascript_tool`.** The browser tool's filter refuses a
     script's output here as "Cookie/query string data". The owner allowed the page-text reader
     for these pages only (2026-12-17). If that is refused too, stop and report it; the
     rule against working around the filter stands everywhere else.
   - Save the capture in the scratchpad, then:
     ```
     node src/wcl-ptr-capture.mjs <capture.json> <metrics.json>
     node src/apply-metrics.mjs <metrics.json>
     ```
     It writes every page's rows or none, and retires the row of a spec with no logs in the window.
     It holds a raid week with too few parses, and M+ until the median spec has 85 runs in two weeks; the
     stored numbers stand. Expect M+ to be held for weeks: it is not a fault. Report the median.
     Any other refusal is reported with its message; never edit a
     capture to make it pass except to correct a copying mistake against the page.
   - Stamp `snapshot` on the zone-60 and zone-64 entries in `data/sources.json` after a read that
     landed or was held, including one where every series was held (the checker then exits 1, and its
     only error is "nothing written"). **Never stamp a read that was blocked or refused for any other
     reason:** that date is how the heartbeat tells a missed read from a held one, and it alerts
     (`wcl-ptr-testing`) when the date is older than `ptrTesting.maxAgeDays`. Report the difficulties
     used. The published forecast reads the M+ numbers for damage specs. Of the raid read it takes
     only how many logs each damage spec has, never a score (v18, 2026-12-23). List the damage
     letters that moved, and report a healer or tank letter that moved with this step as a fault.
     The nightly never runs this step, and it has no
     manifest row.

Bloodmallet, Murlok and Mythicstats answer plain HTTP, so they stay out of the lane.
