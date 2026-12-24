# Refresh metrics: WoWMeta in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when the rankings file changes
shape, or its dates disagree.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## WoWMeta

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

## Lesson from the 2026-12-08 prune

- **WoWMeta: each selected block's rows are in `block.rankings[]`.** Looking under `data`,
  `rows` or `entries` gives 0 rows on a healthy fetch (2026-09-17, 2026-09-24). `asOf`
  stays `manifest.snapshotDate` even when the rankings file's `Last-Modified` is newer
  (2026-09-22); never take the date from Last-Modified.
