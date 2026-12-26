# Refresh metrics: SimulationCraft and Bloodmallet in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when a report
or chart does not parse, when a new sim tier or patch arrives, or before holding or adopting a pool.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## SimulationCraft and Bloodmallet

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
    `LABEL_FLIP_DUE` was 2026-12-01, so from that day the hold date is 2026-12-01 even while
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

## Bloodmallet names and types

- Bloodmallet class names are **snake_case** (`demon_hunter`, `beast_mastery`); the
  `targets` chart type and `hecticaddcleave` fight style return errors — use
  `talent_target_scaling`. Read `simc_settings.tier` off every chart and carry it through
  (see the tier-uniformity rule above) — do not assert a specific expected value, it moves
  each season. It does NOT move for a mid-season patch; see the 12.1.5 rule above.

## Labels

- Fight-profile labels are computed at build time (within-role percentiles) — you only
  supply raw `targets`; don't hand-write labels.
- Healers/tanks get no Bloodmallet profiles (DPS sims only) — that's by design.

## Lessons from the 2026-12-08 prune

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
