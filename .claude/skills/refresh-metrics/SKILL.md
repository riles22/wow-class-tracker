---
name: refresh-metrics
description: Refresh the tracker's quantitative layer — Warcraft Logs medians, Archon scores, Murlok top-50 ceilings, Bloodmallet target-count sims / fight profiles. Use when the user says "refresh metrics", "update the numbers", "refresh sims/fight profiles", or metric asOf dates are older than ~a week.
---

# Refresh quantitative metrics + fight profiles

Fetch live numbers and merge via `node src/apply-metrics.mjs <file>` (input shape:
`{ "metrics": [...], "profiles": [...] }` — see the header comment in that script).
Numbers stay numbers — **never convert metrics to letter tiers.**

## WCL API (preferred when configured)

**Nightly CI (2026-07-14 re-audit): the agent has NO WCL credentials.** A deterministic
pre-agent workflow step runs `src/fetch-wcl.mjs` with `WCL_CLIENT_ID`/`WCL_CLIENT_SECRET`
scoped to that step alone and writes `wcl-fetch/evidence.json` — on the runner, read
that file and record the WCL manifest rows named in required-sources.json (currently
wcl-live-raid and wcl-live-mplus) from it; never fetch warcraftlogs.com
yourself there (the publish gate cross-checks a pre-agent copy of the evidence, so a
fabricated WCL "success" fails the publish). Everything below applies to LOCAL runs.

Local credentials come from these sources, checked in this order:
1. **Environment variables** `WCL_CLIENT_ID` + `WCL_CLIENT_SECRET` (also what
   `src/fetch-wcl.mjs` reads — you can run it locally to reproduce the CI evidence).
2. **`.claude/skills/refresh-metrics/config.json`** (see `config.json.example`) — the
   local path. Its keys are **`wclClientId` / `wclClientSecret`**, which are NOT the
   env-var names above. Nothing under `src/` ever reads this file — `fetch-wcl.mjs` and
   `wcl-probe.mjs` take `process.env.WCL_CLIENT_ID` / `WCL_CLIENT_SECRET` and nothing
   else — so if you are driving either script from the file, map the keys across
   yourself. Reading it as `clientId`/`clientSecret` silently yields `undefined` and the
   token POST fails with a bare **401** that looks exactly like revoked credentials; that
   misread cost a local run on 2026-08-13 and was logged as a doc nit on 08-08 before
   this line was corrected.
3. **`.agents/skills/refresh-metrics/config.json`** — the ignored machine-local legacy
   adapter location, used only if the environment and canonical `.claude` config are
   absent. It has the same `wclClientId` / `wclClientSecret` keys. Preserve this local
   credential file when regenerating skill adapters; never copy it into tracked skills.

If credentials are present, use the sanctioned v2 GraphQL API: POST
client-credentials to `https://www.warcraftlogs.com/oauth/token`, then query
`https://www.warcraftlogs.com/api/v2/client` (zone rankings/statistics by encounter,
difficulty, metric). If none are present, leave every Warcraft Logs row as it is, record the
requirement honestly, and remind the user ONCE per session that a free client can be registered
at warcraftlogs.com/api/clients/. There is no HTML fallback: those pages answer with a
verification challenge.
Never commit config.json or echo the secret (env or file) into logs, commits, or reports.

## Sources & recipes

- **Warcraft Logs**: `node src/fetch-wcl.mjs` performs the supported, bounded WoW
  leaderboard collection and applies it before the nightly agents run. Locally map
  credentials as above without printing them. `src/wcl-live.mjs` pins the S2 identity,
  roster, encounters, page cap, minimum sample, and exact +10 bracket mapping. Read
  `wcl-fetch/evidence.json` plus `updates.json`; never recompute or edit these metrics
  agent-side. Run `node src/check-wcl-metrics.mjs` after any merge.
  New metric names start **Leaderboard median DPS/HPS (S2 Mythic/M+10: encounter,
  top 100)**. They are per-encounter first-page medians of up to100 ranked entries
  (minimum10), not population medians or unique-player medians. Entries may repeat
  characters. The date range spans the partition's included logs, not a rolling week;
  `asOf` is the newest log date and `sample.observedAt` is the check instant. Empty or
  sparse cuts remain missing/retain prior observations, except an older-partition row after
  a reviewed switch: the collector retires it once its pool has refreshed on the pin
  (`updates.retire`, owner decision 2026-10-27). No pooling across encounters.
  Raid: zone53, partition2 (12.1.5, reviewed switch 2026-10-26), difficulty5, size20, nine
  pinned raid bosses (Kith'ix 3513 joined in the switch) excluding Nymrissa3379. M+: zone55, partition1, difficulty10, size5, **bracket9 = key+10**;
  validate `brackets.min=2,bucket=1` and each returned `hardModeLevel=bracketData=10`.
  Five spec aliases per request, inter-request pause, one bounded transport retry,
  hourly-budget checks, three consecutive failures stop, and12-minute total budget.
  Success for `wcl-leaderboard-raid/mplus` requires the collector's successful bracket
  status and matching landed rows; exact trusted updates and retained rows are checked
  independently on publication. On `merge-failed` nothing landed: record both rows
  `parse_error` with `evidence.detail`. Publication then holds every WCL row exactly and
  still publishes the rest (owner decision 2026-10-27). The old `wcl-live-raid/mplus` requirements remain
  unreachable until a genuine aggregate endpoint is validated. New leaderboard data
  cannot refresh their old medians. **Partition supersession (guard since 2026-09-25):**
  when WCL lists a zone partition above the pinned one or outside the recipe's
  `reviewedPartitions`, that bracket's receipt is `partial` with `supersededBy` and a detail
  naming it, while rows are still collected from the pinned partition. Write the manifest
  row `partial` with that detail. Never switch the partition agent-side: a switch is a
  reviewed recipe change (the raid's 12.1.5 switch landed 2026-10-26), and the next one
  waits for owner review of the new partition. The dispatch-only `wcl-probe.yml` prints
  the evidence.
  See [the reviewed recipe](../../../docs/wcl-supported-collection.md).
- **Archon numbers** (same `__NEXT_DATA__` JSON as tiers): "95th pct DPS (Mythic)",
  "95th pct HPS (Mythic)", "95th pct DPS (Heroic)", "95th pct HPS (Heroic)",
  "M+ score (95th pct)", "Popularity" (fraction × 100, unit "%").
  **The route is the local run's browser lane** (owner decisions 2026-10-27). The runners
  draw Archon's human-verification wall, so the nightly records these rows `blocked`, and
  the numbers and survivability tiers sat at 2026-08-25 until the lane took them on. A
  local run reads the six letter pages and the three "Heroic rankings" pages in the
  owner's browser and checks them with `src/archon-capture.mjs` (local-run skill, browser
  lane). That checker carries the recipe below: the column by role, the rounding,
  `parses` as `n`, the date part of `lastUpdated` as `asOf`, Heroic popularity never
  merged, the Popularity shape check, and survivability only from the Mythic pages' tier
  lists. Merge its metrics file with `apply-metrics.mjs`; never hand-write the rows.
  Per-boss and per-dungeon pages stay out of the lane.
  **Read them from `props.pageProps.page.specRankingsSection.table.data[]`** — each row is
  `{item: "<ActorIcon type='Class-Spec'>…", dps, survivability, popularity, parses}` (raid
  DPS/healer pages carry `dps`/`hps` + `popularity`; the M+ page carries the score +
  `popularity`). **NOT the `tierList` structure** — that holds only letter tiers, no
  numbers. (2026-07-21 stall root cause: an agent looked for popularity in `tierList`,
  didn't find it, and left ALL four numeric series stale at 07-20 rather than refreshing
  the ones it could — popularity is and was cleanly in `specRankingsSection`, verified by
  runner probe 2026-07-23.)
  **The HEROIC raid families (added 2026-08-25, owner decision)** come from the three
  `.../raid/heroic/all-bosses` rankings pages labeled "Heroic rankings" since
  2026-12-12. The unlabeled Mythic pages supply the raid letters, Mythic numbers,
  raid Popularity and survivability. Use the same numeric parse, `/heroic/` path; tank rows merge under the DPS family name (both difficulties);
  asOf = the page's own `lastUpdated` date. **DIFFICULTY IS PART OF THE NAME** — Heroic
  numbers under a Mythic name are the exact mislabel the Robydoby rule below forbids, and
  the measured scales are close enough (Heroic ≈ 0.88–1.01x Mythic) that nothing else
  would catch it. Heroic popularity is deliberately NOT merged — the stored "Popularity"
  family is the Mythic cut.
  Refresh every run that reaches the pages; **emit a manifest row for ALL SIX Archon
  numeric requirements — `archon-metrics` (95th-pct DPS, Mythic raid), `archon-hps`
  (95th-pct HPS, Mythic raid healers), `archon-heroic-dps`, `archon-heroic-hps`,
  `archon-mplus-score` (M+ score 95th pct) and `archon-popularity`** — each
  is separately gated in required-sources.json, and a missing row fails the publish. They
  are split deliberately: one combined row would hide which of the six series failed.
  (`archon-hps` and `archon-mplus-score` were added by the 2026-07-24 audit, D4 — 47
  published rows had neither a date gate nor a row floor and could vanish silently.)
  If a series ever genuinely can't be parsed, mark just that requirement `parse_error`
  with a detail; never leave the others stale by coupling. (Those are the six NUMERIC
  keys. Archon's other keys, `archon-tiers` and `archon-survivability`,
  each owe a row of their own; local-run's browser lane, step 7,
  lists them all.)
  **`dps`/`hps` are FLOATS** (175006.94183143) — round them, or the diff rewrites every row
  as a long decimal. Each row's **`parses` IS the series' `n`**: omitting it silently DELETES
  `n` from all 80 stored rows (it surfaced as 290 deletions against 170 insertions). Before
  merging **Popularity**, shape-check — every value a plausible percentage, each of the six
  (role × bracket) groups summing to ~100 (~600 across all 80 rows; the checker allows
  rows × 0.05, the most that rounding to 0.1 can explain), and no row equal to that
  spec's "95th pct DPS (Mythic)". A prior run merged the `dps` column in and 40 rows carried
  DPS magnitudes under unit `%` (Devourer 178,800%) through **three consecutive nights**.
- 🛑 **PER-BOSS survivability is NOT a substitute for the aggregate — measured dead end,
  2026-08-21, do not re-run.** `spec.survivability` is Archon's **raid** survivability tier and
  its registered page is the raid AGGREGATE (`.../raid/mythic/all-bosses`). Since 2026-08-16
  that page has published the `survivability` tierList EMPTY across all three roles, and the
  tempting move is to source it from a per-boss page instead, because some of them are
  populated. Do not. Four independent reasons, any one sufficient:
  (a) **Coverage is 2 of 9 bosses** — only Nek'zali and Nymrissa publish survivability at all;
  the other seven and all three aggregates are empty.
  (b) **The only COMPLETE 40/40 set is a WORLD BOSS.** Nymrissa Wavecaller was settled as a
  world boss by this project on 2026-08-18 (`docs/gearing-s2-scope.md`, Phase E addendum: no
  live boss page, Icy Veins files her under world bosses, her loot left the raid catalog
  104→101). Archon nonetheless lists her in the Venomous Abyss `encounterOptions`, so the
  category error is easy to make and invisible afterwards.
  (c) **Per-boss survivability is a FIGHT ARTIFACT, and the size of it was measured**: across
  the 38 specs present on both bosses, **21 tiers disagree (55%)** and **14 swing two or more
  bands** — Fury Warrior C→S, Guardian C→S, Brewmaster A→C. Picking Nek'zali alone would
  publish one fight's hazard profile as a spec property.
  (d) **The sample is 1-2 parses.** Nek'zali's numeric `survivability` column exists for 13 of
  27 DPS at `parses` 1-2 — the floor `archon-metrics` already declines on. Nymrissa is worse:
  a full 40/40 letter list on a page whose `specRankingsSection.table.data` has **zero rows**,
  so those letters have no visible parse basis at all.
  The correct behaviour is the Bloodmallet/WCL precedent — leave the stored aggregate standing,
  merge nothing, and let the staleness red be the honest signal that upstream has not rebuilt.
- **Murlok and Mythicstats now have deterministic collectors (2026-09-05).** Nightly
  CI runs `node src/fetch-stable-metrics.mjs` before the agent and uploads a separate
  trusted artifact containing `metrics-fetch/evidence.json` plus `updates.json`.
  LOCAL runs execute that same command first. Review the receipts, then merge ONLY
  `node src/apply-metrics.mjs metrics-fetch/updates.json`; do not reimplement either
  parser in an agent or hand-write rows. `node src/check-stable-metrics.mjs` checks the
  merged data against the trusted receipts and Git HEAD. A failed/partial provider
  must stay unchanged; successful rows must match exactly. The source receipts'
  `status: success` means the complete parse succeeded, not that its source date is
  today's date: the existing manifest freshness rules still decide success/partial.
  The parser fixtures and regression tests live under `test/fixtures/stable-metrics`
  and `test/stable-metrics.test.mjs`; changed upstream markup needs a reviewed parser
  fix plus fixtures, never an ad-hoc bypass of the receipt checker.
- **Murlok** meta pages (plain GET; **r.jina.ai does NOT work on murlok**):
  "Top-50 avg M+ rating (ceiling)" is the avg rating of each spec's own top-50
  players, NOT popularity; keep "(ceiling)" in the name. The script validates all
  **27 DPS / 7 healer / 6 tank** rows, contiguous ranks, matching href/labels, and
  current-season page titles. Attribute order is irrelevant: the top-ranked link may
  put `href` before `class`. `asOf` is the source's **`<time datetime>` date**;
  rendered "Updated N hours ago" can be stale. Same-date value changes are merged
  with that unchanged source date, without assigning a sample size the page omits.
- **Mythicstats** (mythicstats.com): per-spec representation % in the top 2000 keys per
  weekly period — metric name "Top-2000 keys representation", unit "%". **Server-rendered:
  fetch `https://mythicstats.com/period/latest` directly — r.jina.ai is Cloudflare-403 on
  this host** (the old "JS-heavy, fetch via r.jina.ai" line here was stale), and the site
  root has no data table. Note the period id in the refresh log. If `/period/latest`
  redirects to a period that 404s, the deterministic collector records **pending** and
  preserves the entire prior series until the next retry. An older period must not be
  given today's date to make that half-landed weekly roll look fresh.
  · **Bound the parse to the "Spec representation in top keys" section**, ending at the next
    `## ` heading or the enclosing `<section>`. Scanning the whole page for the spec-image
    pattern yields **59** rows, because the "Classes and specs" block and the per-dungeon
    sections repeat it — you then merge the wrong chart under the right series name.
  · **The column is the representation SHARE and the whole series sums to ≈100%** (role
    subtotals ≈ 30/30/20/20). The site's `/meta` widget serves a per-key-PRESENCE figure
    instead — measured 7–10× the historical series (max 87 against ~12) with 16 exact zeros.
    Sum the ingest and the role subtotals before merging; that sum is the ONLY thing telling
    the two columns apart under one metric name.
  · **Labels are lowercase-hyphenated per class and the value is a BARE number** —
    `devourer demon-hunter`, `unholy death-knight`. Normalise `[-\s]+` on both sides or 7
    rows silently drop, and allow `\s*` around the number: a whitespace-strict regex returns
    **0 specs** and would zero the roster. The bar's `height: NN.NNNN%` style PRECEDES the
    value, so a "first percentage in the block" regex reads the bar height instead.
  · **Dates and genuine absences:** current pages publish no update timestamp. The
    receipt records `sourceAsOf: null` and `dateBasis: observed-undated-source` rather
    than inventing a publication date. Changed/new observations use the fetch date;
    identical values keep their existing `asOf` when it is on or after `PHASES.liveSince`,
    and take the fetch date when it is older (audit 2026-12-21, B1). If a source-owned update timestamp
    or Last-Modified date becomes available, it is preserved. Missing chart specs get no fabricated zero,
    and no stored share is carried into a period that did not print it. **Owner decision
    (Riley, 2026-09-25): "Show those specs as blank."** An omitted spec whose stored share
    is at most `MYTHICSTATS_RETIRE_MAX_SHARE` (0.5 percentage points, defined once in
    `src/fetch-stable-metrics.mjs`), a stored 0 included, is RETIRED: the collector lists
    it under `updates.retire` and `receipt.retiredSpecs`, `apply-metrics.mjs` removes that
    one row, and the rest of the period lands. The drawer then lists no Mythicstats line
    for that spec and Compare all shows "—" (its tooltip still says "pending fetch"). An omitted stored
    share ABOVE the bound still holds the whole provider for review (`partial`, 0 rows),
    exactly as the 2026-09-05 rule did for every nonzero share. `apply-metrics.mjs` accepts
    `retire` for the Mythicstats representation series only and refuses a stored share
    above the bound; `check-stable-metrics.mjs` re-derives the required set from Git HEAD
    and accepts exactly that set, never a zero written in its place and never any other spec.
    Report retired specs in the run log. A retired spec returns by itself when a later
    period prints it again.
- **Robydoby PTR raid sheets** (community Google Sheets, no auth — public CSV export;
  registered 2026-07-23, owner-approved): per-boss tabs of curated WCL zone-54
  testing parses with per-spec 90/95/99th-pct raw DPS. Fetch
  `docs.google.com/spreadsheets/d/1HpszfQOHqDQj8gacsID5Wq7OP6ndpGXoD2PgIs_dGB8/htmlview`
  and parse the tab map from the `items.push({name: "...", ...gid=N` script blocks —
  tab names are `<d/m> <HC|M> <Boss> (#n)`. Take the NEWEST **Mythic (`M`)** week's tabs
  (SKIP Tidebound Grotto tabs — that is zone 57, not tracked; skip Backend/Template/
  Data tabs). The metric name hardcodes "Mythic", so if the newest week is Heroic-only
  (`HC`), either keep the last Mythic week or relabel — never merge HC numbers under the
  Mythic name. Fetch each `export?format=csv&gid=<gid>` with **`curl -sL`** — the export URL
  307-redirects, and without `-L` you get a ~429-byte "Temporary Redirect" body and a silent
  zero-row parse that reads as an empty sheet. **Split on `\r?\n`** (the CSV is
  CRLF — a plain `\n` split leaves a trailing `\r` that breaks the last column) and use a
  **real quote-aware reader** (`csv.reader`, never `split(',')`): the numbers are
  comma-thousands-separated inside quoted cells, so a naive split turns `305,041` into `305`
  — a 1000× collapse that merges as data. Locate the percentile block by
  **`lastIndexOf('Class')` in the header row** (Class | 90th | 95th | 99th; class-spec is
  CamelCase like `DeathKnight-Frost`) — the sheet is row-RAGGED, so the block's column index
  moves week to week (18 and 21 both observed) and a fixed `cols[n-4]` offset finds nothing.
  Robydoby also **recalculates in place**: the same six cells moved up on 2026-08-01 and
  reverted on 08-02 at an unchanged week date, so re-parse and re-merge at the week's own
  date every run rather than short-circuiting on the tab map.
  Merge ONE row per DPS-roster spec: max 99th-pct across that
  week's bosses as "99th pct DPS (12.1 PTR Mythic raid testing, Robydoby)" (bracket raid,
  unit DPS, asOf = the week date from the tab names, era auto-ptr from the name). The
  HEALER sheet (id 1MBadxaZWpwj7h_3HcOtteypK3WSgp6o9sUIqvTryju4, same tab layout) merges
  the same way for Healer-roster specs as "99th pct HPS (12.1 PTR Mythic raid testing,
  Robydoby)" (unit HPS). A DPS spec absent from every boss that week (e.g. Marksmanship
  Hunter had zero logged parses the 16/7 week → 26/27 DPS landed) is a legitimate upstream
  absence, NOT a parse error — don't force it. **No tank series**: the sheets have no tank
  tab, and the tank specs that appear in the per-boss DPS lists are logged as tank-DPS
  (not a meaningful tank metric) — do not ingest them. No `n` — the sheet does not expose
  per-percentile parse counts; never fabricate one.
  **Posture — best-effort, deliberately OUTSIDE the refresh contract**: robydoby is NOT in
  required-sources.json by design. It is one volunteer's manually-updated community sheet;
  its going quiet must never redden a nightly. Refresh it opportunistically during metric
  runs, tolerate staleness, and do NOT propose it into required-sources.json. The sheets
  ask for visible credit — the registry entry + drawer label carry it; keep them.
- **WoWMeta** (population-wide M+ rating — retyped from tier-list to metrics 2026-07-31):
  **The manifest step and the rankings step run independently — a frozen `snapshotDate` is
  NOT evidence the data is frozen.** On 2026-08-04 `manifest.json` had been pinned at
  2026-07-28 for eight days while `rankings/midnight/mplus/all/0.json` carried
  `Last-Modified: 04 Aug 2026` and **all 40 `lowerBound` values had changed**; a cache-busted
  re-fetch reproduced them, ruling out CDN variance. Always fetch and diff the rankings file,
  ingest moved values under the source's own lagging date, and record `partial`.
  fetch the **JSON API**, never the web page. Two plain `curl` calls, no headers, no proxy,
  no auth (AmazonS3 behind CloudFront — no Cloudflare, so it should work from CI too,
  though that is high-confidence-unproven until the first nightly):
  ```
  curl -sf https://data.wowmeta.com/manifest.json                          # -> snapshotDate = the asOf
  curl -sf https://data.wowmeta.com/rankings/midnight/mplus/all/0.json     # -> one file, all 3 M+ pages
  ```
  The rankings file is an array of **44 blocks**; select
  `categoryType ∈ {dps, hps, tank}` **+** `sortField === "lowerBound"` **+**
  `keyRange === undefined` (All Keys) → 27 + 7 + 6 = **40 rows**. **WHITELIST those three
  categoryTypes — do not merely blacklist "dungeon"**: `melee` and `ranged` are SUBSETS of
  `dps` and silently double-count 27 specs. Merge `lowerBound` as
  **"M+ lower-bound 95% CI rating (Blizzard API, population-wide)"** (bracket mplus, unit
  `rating`, `n` = `numberOfCharacters`, `asOf` = `manifest.snapshotDate`).
  `classSpec.className`/`.spec` are byte-identical to the roster — 40/40, no mapping table.
  - **`asOf` is the SOURCE's snapshotDate, never today.** It legitimately lags the run
    (07-28 on a 07-31 run), so the manifest success cross-check (stored date must be
    within 1 day of the run) will reject a `success` claim on a lagging day. Record
    **`partial`** with the upstream date in the detail — the real staleness alarm is
    wowmeta's `maxAgeDays` in required-sources.json, not the success claim. (This line said
    `maxAgeDays: 4` until 2026-08-15; the value is **8**. It was wrong when it was promoted
    out of the run log on 5547e6b — read the number off the contract rather than trusting
    this sentence, which is why it no longer restates it.)
  - **Never fetch wowmeta.com HTML**: it is a stale S3 prerender (`dateModified`
    2026-03-23) that the tracker unknowingly ingested for a week, and r.jina.ai is
    non-deterministic about executing the page JS. Both are untrustworthy transports.
  - Its published LETTERS are not ingested and must not be: they are Ckmeans clusters of an
    undocumented "Popular Choice"/"Optimized Potential" toggle defaulting to **player
    count**, so they rank representation, not performance. `lowerBound` is the CI lower
    bound of a spec's **mean** Blizzard rating across all logged players — a
    sample-size-penalised population mean, **not a ceiling** (that is `maxAmount`). Keep it
    clearly distinct from Murlok's top-50 ceiling.
  - The raid endpoint (`/rankings/midnight/raid/all-bosses/5.json`) is live, but its
    `lowerBound` is **DPS throughput** (~180k), a different quantity on a different scale —
    do not merge it under the M+ rating name.
- **SimulationCraft nightly** (`SimC nightly Patchwerk DPS`; 23 DPS specs at the 2026-09-03
  wholesale MID2 adoption — Balance, Feral, Augmentation and Devastation had no MID2 profile
  upstream and were DROPPED, not held; each joins the pool on the night it appears. Feral
  did in mid-September, so the pool has been **24** since, read from 45-46 profiles, and
  Balance, Augmentation and Devastation are still absent as of 2026-12-08):
  - **The report NAME follows the sim tier.** `MID1_Raid` through Season 1; **`MID2_Raid`** since
    the 2026-09-03 adoption (Riley, value_move_ack in a reviewed local run). `MID1_Raid.txt` has
    been a 272-byte in-progress stub carrying the SAME build header as MID2 since 2026-09-01 — it
    is not a fallback and must not be read as one.
  - **Transport:** prefer the plain-text `MID2_Raid.txt` `DPS Ranking:` block (~1.4 MB) when
    it HAS one — it is sometimes a live in-progress log of a newer run with no ranking block,
    in which case parse `MID2_Raid.html`. In the HTML take the `"data":[…]` array **enclosing
    the FIRST big-value `"name":"MID2_…","y":…` hit**; a fixed byte window after `"series"`, or
    a max across all blocks, reads the later burst/DTPS charts — ~2.2–2.5× inflated (Frost DK
    137,711 → 296,861), which cost a merge-and-revert on 2026-07-26 and was caught only by a
    pre-merge diff. Skip the leading `Raid` aggregate row; 43 profiles (2026-09-03) → best
    hero-variant per DPS spec = **23** (tanks/healers excluded; Augmentation absent by design,
    Balance/Feral/Devastation absent upstream as of the adoption).
  - **Map profile names by LONGEST-PREFIX, and allow a hyphen.** `MID2_Death_Knight_Frost_Rider`
    has underscores in both class and spec, so a `MID2_(w+)_(w+)_(w+)` regex maps nothing at
    all — a silent zero-row parse on a healthy fetch. A name class without `-` drops
    `MID2_Demon_Hunter_Havoc_Fel-Scarred` entirely and reads Devourer off its lesser build
    (115175 instead of 118341), which looks exactly like a real sim move.
  - **Era-verify off the header build string, not the visible version.** The "12.3.0" on the
    HTML report is the **Highcharts JS** version, not the WoW build; the real header reads e.g.
    `12.0.7.68974 Live (hotfix 2026-08-03/68974, git build HEAD f4719d79e8)`. That `HEAD <sha>`
    is also the freshness detector — f7ed532cb8 → ab7b0b85b0 moved 25 of 26 values, an
    unchanged 8b483e2e60 moved none — and an unchanged hash is the honest explanation for an
    unchanged parse, said plainly rather than dressed up as a fresh sim.
- **Bloodmallet** (fight profiles, DPS specs only):
  - **`simc_settings.ptr` is the STRING `"0"`**, which is truthy in JS — a naive
    `if (ptr) reject` throws away all 26 profiles. Compare explicitly. The target map is
    `data[<simc tier>][<targetCount>]` (read the tier key off `simc_settings.tier`) and is
    **ALREADY best-build**: treating `data[<targetCount>]` as the top level, or expecting a
    per-build sub-object to max over, yields **0 profiles from 26 successful HTTP 200s** —
    which looks exactly like an outage and would be recorded as one.
  `GET bloodmallet.com/chart/get/talent_target_scaling/castingpatchwerk/{class}/{spec}`
  — take BEST build DPS per target count (1/2/3/5/8/15) into `profiles[].targets`.
  - **`asOf` is the CHART's own timestamp, never today** — same rule as WoWMeta above, and it
    is easier to get right here because the date is sitting in the payload: every chart carries
    `timestamp` ("2026-07-08 02:52") and `metadata.timestamp` (microsecond precision), and the
    `subtitle` restates it as `UTC <ts> | SimC build: <hash>`. Take the DATE PART, **per spec** —
    they genuinely differ (on 2026-08-08: 25 specs at 2026-07-08, Elemental Shaman alone at
    2026-07-15).
  - **`profiles[].tier` is REQUIRED for bloodmallet, and a mixed pool never merges**
    (2026-08-15; requirement added 2026-08-20). Do NOT hard-code the expected tier — it
    changes each season (`MID1` → `MID2` for Season 2). Read it off each chart and pass it in
    the profiles row; `apply-metrics.mjs` stores it as `fightProfile.tier`, and `validate.mjs`
    now fails the run **both** when a bloodmallet profile lacks a tier and when one source's
    pool contains more than one.
    The requirement exists because uniformity alone was not enough: an absent tier is its own
    bucket, so a pool where NOBODY carried the field passed as a single null group. That was
    the live state until 2026-08-20 (0 of 26 profiles carried one) — verified, a partial merge
    that simply OMITTED the tier passed validation with **0 errors**, which is precisely the
    failure the guard exists to stop. The stored 26 were backfilled to `MID1` from this log's
    own contemporaneous record (see the 2026-08-12 entry: "against MID1 in stored data").
    Why this is a gate and not advice: `fightLabels` (render.mjs) pools every DPS spec's
    profile into one flat array with **no provenance key** and derives the ST/cleave/AoE
    labels and row tag as within-role percentiles over it. Tiers are not comparable —
    measured 2026-08-15, MID2 runs a mean **1.79×** MID1 (range 1.114–2.563, varying by both
    spec and target count, so no scale factor reconciles them; percentiles are scale-invariant
    anyway, so "normalising" is a no-op). With the 14-of-27 roster available that day, merging
    the re-simmed specs alone would have handed **all 24 "strong" labels to those 14 and none
    to the other 12**, moved a label on 21 of 26 specs, and published two specs as "Low-sims"
    purely for not having been re-simmed. **Adopt a new tier wholesale across every spec of
    the source, or not at all** — a partial upstream roster means you merge nothing and record
    the row `partial`.
    **DONE 2026-09-03: MID2 adopted wholesale** in a reviewed local run with the human
    `value_move_ack` — 23 charts merged (all `tier = MID2`, ptr `"0"`, per-chart timestamps
    09-02/09-03), and the three MID1-only stored profiles (Balance, Feral, Devastation) DROPPED
    so the pool stays uniform (26 -> 23; 24 since Feral's chart returned with the
    2026-09-09 re-sim). The stored pool IS MID2 now: a normal night merges
    whatever charts are current (their tier matches), records the specs still returning the
    error body, and needs no ack; a returning spec joins on its night. The row floor (15) and
    row-drop gate (25%) still bound every merge.
  - **12.1.5 keeps the tier, so the tier gate cannot see a patch mix** (added 2026-09-25).
    Measured that day: all **24** stored bloodmallet profiles read `MID2` (every `asOf`
    2026-09-23), and the only tier directories in the SimC `midnight` branch's `profiles/`
    are `MID1` and `MID2`, so no `MID3` exists to move to. Treat the tier as unchanged across
    12.1.5: a pool mixing 12.1 and 12.1.5 sims passes the uniformity gate while `fightLabels`
    publishes which specs were re-simmed as if it were spec strength (the defect described
    above).
    **The rule keys on the release date of the newest in-season patch**: the LATER of
    `PHASES.livePatch.since` (when set) and `LABEL_FLIP_DUE` (once today is on or after it),
    both in src/normalize.mjs; `LABEL_FLIP_DUE` is the announced release date the owner
    records. **It applies to 12.1.7 as it did to 12.1.5** (owner decision 2026-11-29):
    `LABEL_FLIP_DUE` is 2026-12-01, so from that day the hold date is 2026-12-01 even while
    `livePatch.since` still reads 12.1.5's 2026-10-13, and the 12.1.7 launch commit then sets
    `since` to the same day. Taking the later date matters because the patch can go live
    before the launch commit moves `since`. Keyed on that commit alone, a night in the gap
    would merge a partial re-sim, which is the mix this rule exists to prevent. If the
    run's own evidence says a newer patch is live while neither date covers it (none
    recorded yet, or the release came before the recorded date), hold as below and name
    that evidence in the row's detail; holding costs only freshness. While no date applies
    and nothing says a newer patch is live, nothing changes (merge current charts as above). Otherwise read the date part of
    every chart's own `timestamp`. **Adopt re-sims wholesale only when every chart's date is
    on or after that release date.** "Every chart" means every spec in the stored pool; a
    spec whose chart still returns the error body has not been re-simmed. Until then, **hold
    the whole stored pool** (merge nothing, not even the charts already dated after the
    release) and write the manifest row `partial`, with the date the hold used and how many
    charts are dated on or after it and how many before. If an earlier night already merged
    part of a re-sim, the pool is mixed; the wholesale adoption replaces it, and until then
    the row stays `partial` and says so. Dropping a never-re-simmed spec to complete an
    adoption is an owner call in a reviewed local run (the 2026-09-03 precedent), never a
    nightly decision. The adoption itself may need the human `value_move_ack`, as the MID2
    adoption did; the row floor and row-drop gate still bound it.
  - Why this is written down (2026-08-08): for a month every run stamped `asOf` with the RUN
    date while the sim values sat byte-identical. That defeats the staleness alarm *precisely* —
    `required-sources.json` measures bloodmallet via `date.type "fightProfiles"`, i.e. off
    `fightProfile.asOf`, the very field being overwritten, so `maxAgeDays: 5` never fired against
    a true age of 31 days. The gotcha below ("the gate reads the data's own coverage date, not a
    hand-written snapshot") does NOT protect sims, because for sims the coverage date IS
    hand-written. The incentive to get this wrong is real: `check-refresh.mjs:218` rejects a
    `success` row unless the stored date is within 1 day of the run, so honest dates mean the
    manifest row is **`partial`** on any day Bloodmallet has not re-simmed. Record it as partial
    and let the age gate go red — a red heartbeat is the true signal that upstream has stalled.
    Since 2026-09-25 that gate is `maxAgeDays: 8`, not 5: upstream re-sims about weekly (chart
    dates 09-02, 09-05, 09-09, 09-16, 09-23), so a `partial` row between re-sims is normal and
    only a missed weekly cycle reds. The bloodmallet label in `required-sources.json` has the
    measurement; do not "fix" a quiet mid-week `partial` by touching dates.
  - **The 76-byte `{"status": "error", ...}` body is AMBIGUOUS — retry, but do not assume
    transient.** Beast Mastery once returned the identical body and then succeeded on retry
    with real data, so a single error never proves absence. But the body is equally the
    signal for a spec upstream has not re-simmed yet, and that state can persist for weeks:
    measured 2026-08-20, ten specs (Havoc, Devourer, Balance, Feral, Augmentation,
    Devastation, Windwalker, Retribution, Arms, Fury) errored on **8/8 retries each** across
    four fight styles and four chart types, while control specs succeeded interleaved in the
    same minutes — the endpoint was demonstrably healthy throughout. Retry before concluding
    absence; then record the persistent set in the manifest row rather than re-litigating it
    every night. While the stored pool was MID1 the answer was the same either way — **merge
    nothing** — because the tier gate forbade a partial MID2 pool. Since the 2026-09-03 wholesale
    adoption the pool is MID2, so the erroring specs are simply absent that night and the charts
    that exist merge; only the row floor (15) and row-drop gate (25%) still bound the merge.

## Gotchas

- **Bumping a `snapshot` date in `sources.json` no longer makes a source look fresh.**
  Since the 2026-07-24 audit (D3) the staleness gate for murlok, mythicstats,
  simulationcraft, bloodmallet and the WCL cuts reads the **data's own coverage date** —
  the min-th-freshest `asOf` across the actual rows (or `fightProfile.asOf` for sims) —
  not the page snapshot an agent writes by hand. Before that, rewriting 106 metric rows
  to 53 days stale while leaving the snapshots at today produced **zero** violations from
  either gate. Practical consequence: if a parse fails, say so in the manifest row and
  leave the data alone — you cannot paper over it, and you no longer need to, because the
  gate now measures the thing that matters.
- Bloodmallet class names are **snake_case** (`demon_hunter`, `beast_mastery`); the
  `targets` chart type and `hecticaddcleave` fight style return errors — use
  `talent_target_scaling`. Read `simc_settings.tier` off every chart and carry it through
  (see the tier-uniformity rule above) — do not assert a specific expected value, it moves
  each season. It does NOT move for a mid-season patch; see the 12.1.5 rule above.
- **WCL fetching**: pull each cut fresh every run — no at-most-daily cap (policy
  2026-07-08: pull everything every run). The server replies "Use the API … instead of
  scraping HTML" without the XHR header, so always send the XHR header + browser UA +
  Referer. The sanctioned path is a free v2 GraphQL client (warcraftlogs.com/api/v2/client)
  — the runner uses it (datacenter IPs get Cloudflare-blocked on the HTML endpoint).
  *(Corrected 2026-10-06: the HTML endpoint no longer works from a residential IP either.
  curl has been redirected to `/human-challenge` since 2026-08-10 (the `curl` bullet
  below), and the 2026-09-05 correction rules out working around that, so it is not a
  local-run lane.)*
- **WCL API correction (2026-09-05):** the official schema defines `rdps`, `ndps`
  and `cdps` as **FFXIV-only**. Their rejection was incorrectly diagnosed as a WoW
  outage in older logs and instructions. Supported WoW `dps`/`hps` work with existing
  credentials. Do not probe unsupported enums to diagnose WoW health. `dps` means
  WCL-ranked DPS; neither a `default` match nor successful Augmentation rows establish
  raw damage or exact equivalence to an old statistics table.
  The new reviewed leaderboard series above is the regular sanctioned API route.
  Exact per-parse population medians and Archon aggregates still lack a verified
  public API/export route; a listed GraphQL type does not imply a Query entrypoint.
  Ordinary statistics pages return verification challenges. Never use proxies, replay
  challenge cookies, scrape restricted fragments, or relabel another source to fill gaps.
  Archived PTR raw-DPS recipe names are preserved as historical identifiers only.
  Their recipe code is gone (2026-12-21); never rerun or reinterpret closed-zone data in a live refresh.
- **Zone 54 is the 12.1 PTR raid** (Venomous Abyss), zone 56 M+ S2 PTR — PTR-quality
  data. **Zone 52 is "Dummy Dome"** — a target-dummy sim harness (Sinister Single 1T /
  Diabolical Duo 2T / Terrible Trio 3T / Fearsome Five 5T / Hazardous Healer), NOT a raid;
  it's real-player fixed-target-count DPS/HPS (a logged analogue of Bloodmallet's target
  scaling). Don't confuse 52 with 54. (52 fed `spec.ptrDummy` in the 12.1 cycle, through
  ptr-watch step 6, which is dormant in 12.2; boss ids 3591=1T / 3590=2T / 3592=3T / 3593=5T, `aggregate=amount`
  → median rDPS. Merge via `apply-metrics.mjs` `ptrdummy` key.)
- **PTR data stays labeled**: metric names carry "(12.1 PTR …)" AND rows carry
  `era: "ptr"` (apply-metrics preserves it; validation enforces name↔era agreement).
  Keep PTR series out of live baselines.
- Live raid zone 53: Mythic requires `size=20`; `difficulty=4` is HEROIC, Mythic is 5.
  (Same rule as retired zone 46 — the difficulty enum is global, the zone is not.)
- Fight-profile labels are computed at build time (within-role percentiles) — you only
  supply raw `targets`; don't hand-write labels.
- Healers/tanks get no Bloodmallet profiles (DPS sims only) — that's by design.


### Traps promoted from `log.md` (2026-08-15 context audit)

Each was learned by a run merging something wrong on a healthy HTTP 200. They lived only
in run-log prose until the log outgrew the Read tool and had to be pruned.

- **Match each series' STORED precision — read it off `data/specs.json` before merging.** The
  convention is per-series and it CHANGES (WoWMeta's `lowerBound` was 2 dp in early August and is
  1 dp now; Archon Popularity is 1 dp against a 2-dp payload; WCL is integers against a 2-decimal
  fragment). A mismatch reports the whole series as moved — 39 of 40, 36 of 40 and 127 of 127 have
  all been seen against byte-identical upstream data — and writes a phantom movement story into
  history.
- **A correction big enough to trip `maxValueMovePct` (0.6) must be HELD BACK, not worked
  around.** Exclude those rows from the apply-metrics input (cleaner than merge-then-revert),
  leave stored data byte-identical, and record that requirement `partial` with the fix
  instructions in the detail. The value-move gate has **no agent-writable proposal channel** —
  unlike `anomalyAckProposal`, only a human `value_move_ack` re-run or a reviewed local run can
  land it (see the local-run skill: a person approves the finding by its id, and the commit
  message is the ack record).
- **A leftover `wcl-fetch/` from an earlier local run will red the manifest gate — move it aside,
  do not delete it.** `check-refresh --manifest` fails with *"wcl evidence: attemptedAt … is not
  from this run — a stale or malformed wcl-fetch/evidence.json must not vouch for anything"*
  (2026-08-05, recurred 08-12). The directory is gitignored and untracked, so it never travelled
  with any commit. Deleting it makes the check print "expected for local runs" and pass, trading
  auditability for a green line — and the artifact is the evidence for an open owner question
  raised 2026-08-03 (should local runs skip the cross-check, or simply not produce an evidence
  file?). This is NOT the `startedAt is Nh old` line the local-run skill predicts; that check
  passes independently.
- **`curl` and Node's global `fetch()` are not interchangeable on warcraftlogs.com.** With the
  identical documented XHR + browser-UA + Referer header set, `fetch()` drew HTTP 403 +
  `challenge-platform` on all five URLs while `curl` returned HTTP 200 with full tables — a TLS
  fingerprint block, not headers and not the IP, so "the HTML endpoint works from residential"
  was only ever true through curl. Since 2026-08-10 curl itself 302s to `/human-challenge`, so
  treat this as the recipe to resume from if the endpoint reopens, not a promise that it works
  today.
- **Historical diagnostic correction:** the retired `rdps-broken` verdict cannot
  establish a WoW outage: the API enum is FFXIV-only. Use the supported deterministic
  collector above; do not resume restricted HTML extraction from older run recipes.
- **`dpstype=dps` and `dpstype=rdps` return byte-identical tables for the zone-46 healer-DPS
  cut** (verified 2026-08-01), so "Median DPS (Mythic, healer)" carries no methodology ambiguity
  — do not rename it and do not re-derive the question.

### Lessons promoted from `log.md` (2026-12-08 prune)

The 2026-12-08 prune dropped the entries from 2026-09-15 to 2026-11-30 that carried these.
Most of them made a healthy fetch look like an outage, or an outage look healthy.

- **SimC: fetch `https://www.simulationcraft.org/reports/MID2_Raid.txt`** (the registry
  host, with the `.html` report beside it). `downloads.simulationcraft.org/nightly/reports/`
  failed its TLS check (curl exit 60) on 2026-10-06 and again on 2026-11-11, and its
  `http://` form returns 404. A TLS failure there is not a SimC outage.
- **SimC: a `DPS Ranking:` line is `<dps> <pct>% <profile>`, and the percent is a decimal**
  (` 225572 100.0%  Raid`). Match `/^\s*(\d+)\s+[\d.]+%\s+(\S+)/` and end the block at the
  first line that does not fit. A regex without the percent column takes the percentage
  as the profile name and maps 0 of 46 lines (2026-09-30); an integer-only `\d+%` fails on
  `120.7%` (2026-09-17). Both happen on a healthy 1.4 MB fetch and look like a missing
  ranking block. Print the mapped row count before merging.
- **SimC: progress lines do not mean the report is in progress** (2026-10-03). A finished
  `MID2_Raid.txt` also holds `Generating Baseline … n/N` lines; check the counter reaches
  N/N and that a `DPS Ranking:` block follows. When the `.txt` is a stub of about 272 bytes
  for a newer run, the `.html` is the PREVIOUS finished run: compare its build HEAD with the
  stored one, merge nothing as new, and record the row `partial` (2026-12-03).
- **SimC `asOf`: two bases are on record and no decision chose between them.** Through
  2026-10-27 runs stamped the report header's own `hotfix YYYY-MM-DD` date, so a re-run on
  the same hotfix moved values but not the coverage date and the row stayed `partial`. From
  2026-10-29 the nightlies have stamped the date of the report's `Last-Modified` header
  ("merged at 2026-10-30" on an unchanged build), which reads `success` on every fresh run;
  the 24 stored rows carried 2026-12-07 on 2026-12-08 under a header hotfix date of
  2026-12-05. Never the run date as such. Until the owner picks one, follow the current
  practice (Last-Modified) and say in the manifest detail which date was used and the
  header's hotfix date and HEAD.
- **Bloodmallet: one run held the whole pool on a mid re-sim outside any patch hold, and
  others did not** (2026-10-28 against 2026-09-23 and 2026-09-30). On 10-28, 22 charts
  carried the new date while Fire Mage and Subtlety Rogue, both in the stored pool and both
  retuned the day before, returned the error body on 6 of 6 tries; the run merged nothing
  so pre- and post-tuning sims would not mix, and that night's re-run found 24 of 24 and
  adopted them. On 09-23 and 09-30 runs merged the 22-23 charts that existed and left the
  erroring stored specs at their older dates, as "a normal night" above says. No owner
  decision settles which is right. Outside the patch-release hold, the written rule is
  still to merge what exists; when a stored-pool spec errors on the first nights after a
  tuning pass, name it and its stored date in the manifest detail so a mixed pool is
  visible. Balance, Augmentation and Devastation are not in the stored pool and never
  count.
- **WoWMeta: each selected block's rows are in `block.rankings[]`.** Looking under `data`,
  `rows` or `entries` gives 0 rows on a healthy fetch (2026-09-17, 2026-09-24). `asOf`
  stays `manifest.snapshotDate` even when the rankings file's `Last-Modified` is newer
  (2026-09-22); never take the date from Last-Modified.
- **Mythicstats: the first receipt of a new weekly period is often `invalid`** ("top-2000
  population could not be verified", 0 rows). Seen on periods 1081, 1083, 1085, 1087, 1088,
  1090, 1091 and 1092, each clearing within a night or two with no action. Record
  `parse_error`, leave the series and its registry page alone, and write no parser in the
  agent. Ask for a reviewed parser look only if the same period stays invalid for several
  nights. (A `pending` 404 is the other weekly-roll shape and is `unreachable`.)
- **Mythicstats: a printed 0 is a real row.** A spec retired earlier lands again when a
  period prints it, even at 0 (Frost Mage, 2026-09-27), so the row count can rise after a
  retirement. An omitted spec with no stored row is neither retired nor held. The shares
  sit under `minValueMagnitude` (100), so the value-move gate never applies to this series.
- **Murlok `invalid` with "Source date regressed"** (2026-10-02, 2026-10-15): a role page
  served a `<time datetime>` older than the stored `asOf`. The collector lands 0 rows.
  Record `parse_error`, merge nothing, never stamp the fetch date, and leave Murlok's
  registry pages untouched. It cleared by itself the next night both times.
- **Reading a Warcraft Logs receipt** (2026-09-18 to 2026-11-16):
  (a) A whole bracket `invalid` with 0 rows and "Zone identity/season/encounter/difficulty/
  keystone metadata differs from reviewed configuration", while OAuth and GraphQL are
  healthy, means WCL added an encounter to the pinned zone: `zoneValid()` in
  `src/wcl-live.mjs` rejects a zone carrying any encounter outside `encounters` and
  `excludedEncounters`. Kith'ix (3513) appeared in zone 53 on 2026-09-17, four weeks before
  its patch. Record `parse_error`; `node src/wcl-probe.mjs` lists the zone's encounters;
  the fix is a reviewed edit to that recipe, never one made in a data run.
  (b) One cut `invalid` with "Ranking run timestamp is in the future" is a provider clock
  artifact: that cut keeps its prior row, the bracket is `partial`, and it does not carry
  to the next night.
  (c) Verdict `oauth-failed` (HTTP 503 on 2026-10-21) gives no bracket receipts: both
  leaderboard rows are `unreachable` and the stored rows stay.
  (d) Sparse cuts under 10 entries are normal on new bosses and still allow `success`.
- **Archon on the runner: decide by body, not by status.** The M+ route answers HTTP 200
  with a human-verification page while the raid routes answer 403 (2026-09-19, 2026-10-03).
  `blocked` means `__NEXT_DATA__` is absent; a status-only check reads the wall as success.
  Never backfill an Archon family from another source.

After merging: `npm run test:quiet && npm run build`, then `node src/snapshot.mjs` (movement
baseline; loadData skips baselines identical to the current state, so ordering vs the
build is safe); **PREPEND** date + row counts to `.claude/skills/refresh-metrics/log.md` —
insert directly under the header block, never `cat >>` at the end. The log is NEWEST-FIRST
and says so in its own header; this line said "append" until 2026-08-15, and the first
nightly after the prune duly re-scrambled it.
A local run uses `node src/add-log-entry.mjs <dir>/refresh-metrics.md`, which puts it there.
In the nightly, put these notes in
`data/run-manifest.json` under `runNotes["refresh-metrics"]` instead (CLAUDE.md, "Run manifest"):
the runner cannot write under `.claude/`, and publish copies them here.
