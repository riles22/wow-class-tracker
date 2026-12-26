---
name: refresh-metrics
description: Refresh the tracker's quantitative layer — Warcraft Logs medians, Archon scores, Murlok top-50 ceilings, Bloodmallet target-count sims / fight profiles. Use when the user says "refresh metrics", "update the numbers", "refresh sims/fight profiles", or metric asOf dates are older than ~a week.
---

# Refresh quantitative metrics + fight profiles

Fetch live numbers and merge via `node src/apply-metrics.mjs <file>` (input shape:
`{ "metrics": [...], "profiles": [...] }` — see the header comment in that script).
Numbers stay numbers — **never convert metrics to letter tiers.**

This file is the whole daily procedure. The long versions are below; open one only for its case:

| File | Open it when |
|---|---|
| [sims.md](reference/sims.md) | a SimC report or Bloodmallet chart does not parse, or a new sim tier or patch arrives |
| [wcl.md](reference/wcl.md) | a Warcraft Logs receipt is not in the table below, or before touching credentials |
| [archon.md](reference/archon.md) | the capture checker refuses a page, or someone proposes per-boss survivability |
| [murlok-mythicstats.md](reference/murlok-mythicstats.md) | a receipt is not a success, or a spec was retired |
| [wowmeta.md](reference/wowmeta.md) | the rankings file changes shape, or its dates disagree |
| [traps.md](reference/traps.md) | a whole series looks moved, a value gate fires, or a date looks fresher than the data |
| [robydoby.md](reference/robydoby.md) | never in a normal run: the closed 12.1 cycle's community sheets |

## Rules for every source

- **`asOf` is the SOURCE's own date, never the run's.** Staleness is measured on the rows' own
  dates, so a date that is only the day of the run hides a stalled source.
- **`success` needs a stored date within 1 day of the run**; the manifest gate refuses it otherwise.
  Anything older is `partial` with the source's date, even when its values moved. That is normal.
- **Match each series' STORED precision** before merging: read it off `data/specs.json`. A mismatch
  reports a whole series as moved against identical data.
- **Print the mapped row count of every parse.** A wrong regex on a healthy 200 looks like an outage.
- **A value past `maxValueMovePct` (0.6) is HELD BACK, not worked around.** Leave those rows out of
  the input, keep the stored data as it is, and record the row `partial` with what a person needs
  to approve it. An agent cannot ack it.
- If a parse fails, say so in the manifest row and leave the data alone. If one Archon series fails,
  mark only its own requirement `parse_error` and refresh the others. Never fill a gap with another
  source's numbers, and never read past a verification page.
- PTR metric names carry their cycle's marker and `era: "ptr"`. The closed 12.1 rows (WCL zones 52,
  54 and 56, Robydoby) are history: never refresh, relabel or delete them. The only 12.2 PTR rows
  come from local-run's browser lane, step 9.

## WCL API (preferred when configured)

**Nightly: the agent has NO WCL credentials** and never fetches warcraftlogs.com. A step before it ran
`src/fetch-wcl.mjs`, which merged its own rows. Read `wcl-fetch/evidence.json` and record the four
manifest rows from it. **Local:** run `node src/fetch-wcl.mjs` yourself, with credentials from the
first of these that exists:
1. The environment: `WCL_CLIENT_ID` and `WCL_CLIENT_SECRET`, the only names the scripts read.
2. `.claude/skills/refresh-metrics/config.json`, whose keys are `wclClientId` and
   `wclClientSecret`: map them to the environment names yourself. A wrong key gives a bare 401 that
   looks like a revoked client.
3. `.agents/skills/refresh-metrics/config.json`, the old location with the same keys. Leave the file.

Never commit a config file, and never print the secret into a log, commit or report. With no
credentials, leave the rows, record the requirement honestly, and tell the user ONCE that a free
client can be made at warcraftlogs.com/api/clients/.

After either, run `node src/check-wcl-metrics.mjs`. Never edit, recompute or pool these rows. They
are medians of up to 100 ranked entries (at least 10) for one boss or dungeon, not of the whole
population or of unique players. The recipe (season, partition, bosses) is `LIVE_LEADERBOARDS` in
`src/wcl-live.mjs`; changing it is a reviewed commit, never part of a data run.

| The receipt says | Manifest row for `wcl-leaderboard-raid` / `-mplus` |
|---|---|
| bracket success, rows landed; cuts under 10 entries on a new boss | `success` |
| `merge-failed` | both `parse_error`, with `evidence.detail`; nothing landed |
| `supersededBy` (a newer partition exists) | `partial` with that detail; never switch it yourself |
| whole bracket `invalid`, "metadata differs from reviewed configuration" | `parse_error`: WCL added a boss; the fix is a reviewed recipe edit |
| one cut "timestamp is in the future" | `partial`; it clears by the next night |
| `oauth-failed` or no credentials | both `unreachable`; stored rows stay |

- `wcl-live-raid` and `wcl-live-mplus` stay `unreachable`: no aggregate endpoint exists, and the
  leaderboard rows never refresh their old medians.
- **WCL API correction:** `rdps`, `ndps` and `cdps` are FFXIV-only. Their failure is not an outage.
  There is no HTML route: no statistics page, proxy or replayed challenge cookie.
- A leftover `wcl-fetch/` from an earlier local run fails the manifest gate: move it aside, never
  delete it. [The reviewed recipe](../../../docs/wcl-supported-collection.md) has the numbers.

## Archon

**Local run: the browser lane** (local-run skill). `src/archon-capture.mjs` checks the pages and
writes the rows; merge its file and never hand-write one. **Runner:** `blocked` when the body has no
`__NEXT_DATA__`, whatever the status says.

- **Each of these owes a manifest row of its own:** `archon-metrics`, `archon-hps`,
  `archon-heroic-dps`, `archon-heroic-hps`, `archon-mplus-score`, `archon-popularity`, and also
  `archon-tiers` and `archon-survivability`.
- Difficulty is part of the name: a Heroic number never goes under a Mythic one. Heroic popularity
  is not merged. Tanks merge under the DPS name.
- 🛑 **Per-boss survivability is not a substitute for the aggregate** (measured dead end), and no
  other source backfills an Archon family. When the aggregate is empty, keep what is stored.

## Murlok and Mythicstats

`node src/fetch-stable-metrics.mjs` (local runs only; the nightly has its files already). Read the
receipts in `metrics-fetch/evidence.json`, merge ONLY
`node src/apply-metrics.mjs metrics-fetch/updates.json`, then run
`node src/check-stable-metrics.mjs`. Never write a second parser or a row by hand. A provider that
failed or came back partial stays unchanged as a whole: one bad role holds the other two.

- `status: success` means the parse was complete, not that the date is today's: the 1-day rule above
  still decides between `success` and `partial`.
- Mythicstats `invalid` on the first receipt of a new week, and Murlok `invalid` with "Source date
  regressed" → `parse_error`. Both clear by themselves in a night or two. A Mythicstats `pending`
  (the new period answers 404) → `unreachable`.
- Report the specs the receipt retired in the run log. A printed 0 is a real row; never write one in
  place of a missing spec.
- Murlok's name keeps "(ceiling)": it is the average of each spec's own top 50, not popularity.

## WoWMeta

Two plain requests to the JSON API, never the web page:
```
curl -sf https://data.wowmeta.com/manifest.json                          # -> snapshotDate = the asOf
curl -sf https://data.wowmeta.com/rankings/midnight/mplus/all/0.json     # -> one file, all 3 M+ pages
```
- From the array of blocks take `categoryType` `dps`, `hps` or `tank` **and**
  `sortField === "lowerBound"` **and** `keyRange === undefined`. Whitelist those three: `melee` and
  `ranged` are subsets of `dps`. Rows are in `block.rankings[]`: 27 + 7 + 6 = **40**.
  `classSpec.className` and `.spec` match the roster exactly.
- Merge `lowerBound` as `{ source: "wowmeta", bracket: "mplus", name: "M+ lower-bound 95% CI rating
  (Blizzard API, population-wide)", unit: "rating", n: numberOfCharacters, asOf: snapshotDate }`.
- **The two files move independently.** Always fetch and diff the rankings, even when `snapshotDate`
  stands still. Merge moved values under the source's own lagging date and record `partial`. Never
  take the date from `Last-Modified`.
- Its letters are never ingested (they follow player count), nor its raid file (another quantity).

## SimulationCraft

`https://www.simulationcraft.org/reports/MID2_Raid.txt` → `{ source: "simulationcraft", bracket:
"raid", name: "SimC nightly Patchwerk DPS", unit: "DPS" }`, DPS specs only.

- Read the `DPS Ranking:` block with `/^\s*(\d+)\s+[\d.]+%\s+(\S+)/`, end at the first line that does
  not fit, and skip the `Raid` row.
- **Map profile names by LONGEST PREFIX and allow a hyphen** (`MID2_Death_Knight_Frost_Rider`,
  `MID2_Demon_Hunter_Havoc_Fel-Scarred`). Keep the best variant per spec: **24** specs from about 46
  profiles. Balance, Augmentation and Devastation have no profile; one joins when it appears.
- **No ranking block, or a file of about 272 bytes:** a newer run is not finished. Read the `.html`
  beside it, the PREVIOUS run, and compare its `HEAD <sha>` with the one the last run's notes name.
  The same: it is stored already, so merge nothing as new and record `partial`. A different one: merge
  it under its own date. `Generating Baseline … n/N` lines are also in a finished file: check n = N.
- Reading the `.html`: take the `"data":[…]` array ENCLOSING the first big-value
  `"name":"MID2_…","y":…` hit.
  Any other chart on the page reads more than twice too high.
- Take era and freshness from the header's build string and `HEAD <sha>`, not from "12.3.0", which is
  the chart library. An unchanged hash explains an unchanged parse: say so.
- `asOf` is the date of the report's `Last-Modified` header. Name in the manifest detail which date
  you used, the header's hotfix date and the HEAD: the owner has not chosen between the two dates.
- `MID1_Raid` is a dead stub, and a TLS failure on `downloads.simulationcraft.org` is not an outage.

## Bloodmallet (fight profiles)

`GET https://bloodmallet.com/chart/get/talent_target_scaling/castingpatchwerk/{class}/{spec}`,
names in snake_case (`demon_hunter`, `beast_mastery`), DPS specs only → `profiles[]`:
`{ class, spec, source: "bloodmallet", asOf, tier, targets: { "1", "2", "3", "5", "8", "15" } }`.

- The targets are `data[<simc_settings.tier>][<targetCount>]`, already the best build.
  `simc_settings.ptr` is the STRING `"0"`: compare it explicitly.
- `asOf` is the date part of the chart's own `timestamp`, **per spec**.
- **`tier` is REQUIRED, read off the chart, and one pool holds one tier.** Adopt a new tier for every
  spec at once or not at all: a mix publishes who was re-simmed as if it were strength. While only
  part of the roster shows a new tier, merge nothing and record `partial`.
- **After an in-season patch, hold the pool.** The hold date is the LATER of `PHASES.livePatch.since`
  and `LABEL_FLIP_DUE` once today is on or after it (both in `src/normalize.mjs`). Merge only when
  EVERY chart of the stored pool is dated on or after it; one that returns the error body has not
  been re-simmed. Until then merge nothing, not even the newer charts, and write `partial` with the
  hold date and how many charts are on each side of it. If the run's evidence shows a newer patch
  live that neither date covers, hold too and name that evidence.
- On a normal night (every chart on the stored tier) merge the charts that exist. The
  `{"status": "error"}` body is ambiguous: retry, then treat the spec as absent and name it with
  its stored date in the manifest detail.
- Upstream re-sims about weekly, so `partial` between re-sims is normal. Dropping a stored spec to
  complete a pool is an owner call.
- Healers and tanks have no profiles. The build computes the labels: never write one.

## After merging

`npm run build && npm run test:quiet`, then `node src/snapshot.mjs`. **PREPEND** date + row counts to
`log.md`, newest first: a local run uses `node src/add-log-entry.mjs <dir>/refresh-metrics.md`. In the
nightly, put these notes in `data/run-manifest.json` under `runNotes["refresh-metrics"]` instead
(CLAUDE.md, "Run manifest"): the runner cannot write under `.claude/`, and publish copies them here.

A new lesson goes in the matching reference file with its date and case, and its rule here in one
line, both through a pull request.
