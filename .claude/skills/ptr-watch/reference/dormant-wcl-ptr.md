# PTR watch: steps 5 to 7b, the closed 12.1 cycle's Warcraft Logs recipes

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Dormant: never
run them against a 12.2 zone. They are kept for the transport lessons in them.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

   **WCL runner status (2026-07-14, corrected 2026-10-06; applies to steps 5-7):** the
   HTML statistics URLs below no longer work from residential IPs either (curl has been
   redirected to `/human-challenge` since 2026-08-10); on the nightly runner the agent holds
   NO WCL credentials (re-audit) — a deterministic pre-agent step (`src/fetch-wcl.mjs`)
   performs the standing WCL check and writes `wcl-fetch/evidence.json`; read that file
   for the WCL manifest rows and do not fetch warcraftlogs.com yourself there. The old
   reading that the rDPS-family metrics fail server-side was wrong: the 2026-09-05
   correction found `rdps` is FFXIV-only in WCL's schema. The transport recipe, the
   correction and the probe workflow are documented ONCE in the refresh-metrics SKILL.md
   ("WCL API (preferred when configured)" and its Gotchas) — read that before spending any
   run time re-deriving WCL behavior.
5. **WCL PTR raid testing (zone 54)**: verified working URL (2026-07-01, Heroic —
   where testing currently happens; Mythic is empty until those windows open):
   `warcraftlogs.com/zone/statistics/table/54/dps/0/4/10/1/1000/1/14/0/DPS/Any/All/0/normalized/single/0/-1/?keystone=15&dpstype=rdps`
   **All three roles every run (2026-07-09 — feeds projection confidence for healers/tanks):**
   healers = same URL with `hps` metric + `Healers` role token; tanks = `dps` + `Tanks`.
   All three cuts merge under the SAME metric name "12.1 PTR raid testing score
   (normalized)" — ranks are computed within-role at build, so one name serves all roles.
   Fragment gotcha: rows have NO anchor tags — spec comes from the sprite class
   (`actor-sprite-Druid-Restoration`), class from the row's `td nowrap class="…"`
   (CamelCase → spaced); values are Score / Max / Parses in `main-table-number` cells.
   (XHR header recipe as in refresh-metrics; zone 54 has NO partitions — that segment
   is always 1; difficulty 4=Heroic size 10, 5=Mythic size 20; `aggregate=normalized`
   → Score is 0–100 points, not raw DPS). Ingest EVERY run (policy 2026-07-08: no
   change-detector gate — re-ingest the current values regardless of whether the parse
   count moved; still log the parse count in log.md for the record). Merge as metrics
   named "12.1 PTR raid testing score (normalized)" with `n` = parses — the tiny-n caveat
   (n ranges ~3–100; world-first testers, templated gear, tuning in flux) lives in the
   name, the `n`, and NEVER in the live baselines. Empty = nothing to ingest (skip that,
   it's not an error); otherwise always ingest the live values.
6. **WCL Dummy Dome real-player logs (zone 52)**: the real-player counterpart to the sim
   fight profiles — median rDPS by fixed target count (feeds `spec.ptrDummy`). Zone 52 has
   NO partitions, one difficulty (3 = Normal) and one size (10); the partition segment is
   always 1, and `aggregate=amount` → the Score column is median **rDPS** (raw, not the
   normalized 0–100 that zone 54 uses). Fetch each of the four DPS dummies fresh every run
   (no at-most-daily cap — policy 2026-07-08; XHR header recipe as in refresh-metrics):
   `warcraftlogs.com/zone/statistics/table/52/dps/{bossId}/3/10/1/50/1/14/0/DPS/Any/All/0/amount/single/0/-1/?keystone=15&dpstype=rdps`
   Boss id → target count: **3591** Sinister Single = 1T · **3590** Diabolical Duo = 2T ·
   **3592** Terrible Trio = 3T · **3593** Fearsome Five = 5T. (3594 Hazardous Healer is a
   healer dummy — skip it for the DPS ptrDummy.) **The raw fragment SOMETIMES doubles each
   spec row (54 rows → 27 specs) and sometimes does not — never blind-halve.** Count unique
   spec sprites and dedupe on first occurrence, every run. Verified 2026-08-05 with zone 46
   as a control: one `summary-table`, 28 `<tr>`, **27 unique sprites, max duplicate count 1**
   — halving there would have written every value and every count wrong. The doubling has
   not recurred in four consecutive clean runs; the dedupe stays because the two cases are
   indistinguishable without counting. **Two different EMPTY shapes also come back, and both
   mean "ingest nothing, bump no snapshot":** a ~9,140-byte header-only fragment (the
   `<th>Class Spec Score Max Parses</th>` row present, zero `actor-sprite-` rows) is
   valid-but-empty — zone 54's shape between testing windows — while the literal 114-byte
   "No statistics have been collected for this zone, difficulty, size and region yet." is
   never-aggregated, zone 57's shape. Neither is a parse failure. Ingest EVERY run (policy
   2026-07-08: no change-detector gate — always re-merge the current medians regardless
   of whether the parse count moved up, down, or held; still log the count). Merge by writing
   `{"ptrdummy":[{"class","spec","source":"warcraftlogs","asOf":<today>,"targets":{"1":dps,"3":dps,…}}]}`
   to a scratch file → `node src/apply-metrics.mjs <file>` — include only the counts a spec
   actually logged (missing counts are fine; the build's coverage floor decides which specs
   earn a ranked composite). The composite score/rank + per-target percentiles are computed
   at build time (`dummyDomeScores` in render.mjs) — never hand-write them. Empty = nothing
   to ingest (not an error); otherwise always ingest the live values, even if unchanged.
7. **WCL PTR M+ testing (zone 56 = "Mythic+ Season 2 (PTR)")**: the M+ counterpart to the
   zone-54 raid series — real-player Season 2 keys on the PTR. Same table recipe as the
   LIVE M+ zone 47 (**difficulty 10 / size 5 / partition 1**; role tokens are plural —
   `DPS` / `Tanks` / `Healers`; `aggregate=amount` → median rDPS/HPS, NOT the normalized
   0–100 that zone 54 raid uses). Fetch three cuts fresh every run (policy 2026-07-08 — no
   cap; XHR header recipe as in refresh-metrics):
   `warcraftlogs.com/zone/statistics/table/56/dps/0/10/5/1/1000/1/14/0/DPS/Any/All/0/amount/single/0/-1/?keystone=15&dpstype=rdps`
   (swap `/DPS/`→`/Tanks/` for the tank cut; for healers use `.../56/hps/0/10/5/1/1000/1/14/0/Healers/...`).
   Value = the Score column (median), `n` = the Parses column. Merge as **metrics** (era
   `ptr`, bracket `mplus`) named exactly: DPS → "Median rDPS (12.1 PTR M+ testing)"
   (27 specs), tank → "Median rDPS (12.1 PTR M+ testing, tank)" (6), healer → "Median HPS
   (12.1 PTR M+ testing)" (7). Write `{"metrics":[…]}` to a scratch file →
   `node src/apply-metrics.mjs <file>`. The "12.1 PTR" in the name auto-tags era ptr
   (validation enforces name↔era); rank/of are build-computed; keep it OUT of the live
   baselines and label it PTR. Ingest EVERY run regardless of parse-count movement (no
   change-detector gate); empty table = nothing to ingest (not an error). Note the zone-56
   total parse count in log.md for the record. (Zone **55** = "Mythic+ Season 2" non-PTR,
   for when S2 goes live.)
7b. **WCL Tidebound Grotto (zone 57)**: the S2 single-boss flex raid — boss id **3379**
   "Nymrissa Wavecaller" (boss segment 0 works too; one encounter). Zone structure
   verified 2026-07-28: difficulties LFR **1**/Normal **3**/Heroic **4**/Mythic **5**;
   sizes so far Normal/Heroic/LFR = 10, Mythic = **25** (NOT the size-20 Mythic of
   zones 46/54); NO partitions (segment stays 1). Check the three cuts each run at the
   difficulty where testing is happening (probe Normal 10 first, then Heroic 10,
   then Mythic 25 — same fallthrough logic as zone-54's Heroic→Mythic move):
   `warcraftlogs.com/zone/statistics/table/57/dps/0/{diff}/{size}/1/1000/1/14/0/DPS/Any/All/0/amount/single/0/-1/?keystone=15&dpstype=rdps`
   (healers = `hps` + `Healers`; tanks = `dps` + `Tanks`; `aggregate=amount` → median
   rDPS/HPS, matching zone-56 style — a single boss makes raw medians more honest than
   the normalized 0–100 used for zone-54's multi-boss pool). Merge as metrics (era
   `ptr`, bracket `raid`) named exactly: DPS → "Median rDPS (12.1 PTR Tidebound Grotto)",
   tank → "Median rDPS (12.1 PTR Tidebound Grotto, tank)", healer → "Median HPS
   (12.1 PTR Tidebound Grotto)". These names are NOT consumed by the projection
   (`projectionFor` reads its inputs by exact name) — display-only by construction.
   **As of 2026-07-28 every table is empty** — 34 combos probed (all difficulties ×
   sizes 0/10/15/20/25 × partitions 1–2 × boss 0/3379) all return WCL's honest
   "No statistics have been collected" message even though testing occurred (~07-14+;
   the raid is noted to open Aug 18) — WCL simply hasn't aggregated statistics for the
   zone yet. Empty = nothing to ingest (not an error); ingest the moment rows appear
   and log the first-ingest parse counts.
