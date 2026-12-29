# Supported Warcraft Logs collection

Reviewed September 5, 2026. The existing client-credentials API works for WoW `dps`
and `hps`. The [official enum documentation](https://rpglogs.github.io/RPGLogsApiSdk/enums/CharacterRankingMetricType.html)
defines `rdps` as FFXIV-only. Earlier diagnoses of a WoW rDPS outage were incorrect.

## Published statistic

Each row is the integer-rounded median of the first **up to 100 leaderboard entries
for one spec on one encounter**, with at least 10 entries required. Rankings may
repeat characters; the collector preserves those entries and does not claim a
unique-player population. This is a capped leaderboard sample, not the population
median, a 95th percentile, or a random sample. Each boss/dungeon remains separate.

- Raid: zone 53, partition 2 (12.1.5) since the reviewed switch of October 26, Mythic
  difficulty 5, size 20. Nine reviewed raid bosses: the eight 12.1 bosses and Kith'ix
  3513, which joined in that switch. Nymrissa Wavecaller, a world boss listed in the same
  API zone, is excluded.
- M+: zone 55, partition 1 (Season 2), difficulty 10, size 5, exactly key level +10.
  API bracket 9 selects +10 because bracket numbering begins at 1 for key level 2.
  Both metadata and every returned row's key level must match. Eight dungeons.
- DPS and tanks use `dps`; healers use `hps`, always with class/spec filters.
  DPS retains WCL's attribution; it is not relabeled raw damage or rDPS. Tank damage
  does not measure defensive strength, and healing throughput is not overall healer
  quality. These values never enter tier-letter consensus or the frozen forecast.
- Page 1 is explicit. `count` is page-local. `hasMorePages` discloses truncation.
  Empty or fewer-than-10 cuts are explicit omissions, retaining any older observation.
- Entries that recorded no damage or healing (amount 0) are skipped and counted (owner
  decision, October 27). The median and `n` cover only the positive entries; the receipt
  and the row's sample record `zeroAmountEntries`, and the drawer says how many sat on the
  page. Before that, one such entry voided its whole cut. A negative amount, or a zero
  ranked above a positive entry, still voids the cut. The probe counts entries the same way.
- The window is the named partition's ranked entries, with mixed run dates and M+
  affixes. No rolling-week claim. `asOf` is the newest included log date; the UI also
  shows the oldest included log and the separate collection time.

Metric names and sample metadata distinguish these rows from all retained historical
WCL series. Old population-median requirements remain unresolved because no equivalent
sanctioned aggregate endpoint has been verified. The new receipts cannot clear them.

## Regular collection and verification

`src/fetch-wcl.mjs` holds credentials only in its deterministic pre-agent workflow step.
`src/wcl-live.mjs` validates live phase, zone, partition, encounter, size, difficulty,
spec identity, key bracket, sorted finite values, pagination shape, and log timestamps.
Five spec aliases share each request: at most 136 ranking requests, plus zone discovery
and repeated hourly-budget checks. Requests pause 600 ms; transport retries once with
a 20-second deadline. Three consecutive failures or the 12-minute total budget stop
remaining queries. A partial response cannot authorize invented or relabeled values.

The collector merges valid cuts, preserves failed/sparse cuts, and emits aggregate-only
`wcl-fetch/updates.json` plus `evidence.json`. No player names, report IDs, or credentials
are saved. These files upload independently before the agent runs. Publication downloads
that copy after the agent's output and runs `src/check-wcl-metrics.mjs`, verifying the
baseline hash, exact updates, cut coverage, manifest claims, and retention of every
historical or unrefreshed WCL row. If canonical validation refuses the merge
(`merge-failed`), nothing lands. Since October 27 (owner decision) the night still
publishes: the gate then requires every WCL row to equal the baseline exactly, no
`landed` or `retired` count and no manifest `success` for either leaderboard bracket,
while the public coverage marks every cut failed. The refresh job's final gate still goes
red as the alert. Before that, a refused merge blocked the whole night, as on October 26.
Canonical schema validation also requires sample
provenance and the correct role/metric relationship.

The new requirements are `wcl-leaderboard-raid` and `wcl-leaderboard-mplus`. The original
`wcl-live-raid/mplus` requirements still describe exact population medians and retain
their unresolved status. Source access and data freshness remain separate facts.

For a local run, load existing credentials without printing them and run the same
collector, then `node src/check-wcl-metrics.mjs --base HEAD`, normal tests/build, and
the local-run snapshot/publication procedure. Keep receipts paired with their original
pre-collection baseline; a later commit is not the same baseline.

Archon's exact tiers, percentiles, survivability, and encounter aggregates are a separate
access question. The [prepared support request](archon-access-request-2026-09-05.md)
asks for a sanctioned feed/export and terms; the owner chose to send it personally. A paid
subscription, indexed page, or schema type alone does not establish aggregate access.

## A new season

`LIVE_LEADERBOARDS` in `src/wcl-live.mjs` is the whole recipe since 2026-12-21: season, label,
start date, both zones and the row minimums. The metric names, validation's name check, the
collector's status and the two `wcl-leaderboard` requirements all read it, so a season switch
edits that one object. A new season's boards start empty, so the switch also sets `firstWeeks`:
lower minimums with an end date at most 42 days after the season starts. The day after that
date the normal minimums (200 raid rows, 280 Mythic+ rows) apply again without an edit. It is
null in Season 2. The steps are in `docs/s3-flip-runbook.md`.

## Partition supersession and the switch

Added September 25, 2026, ahead of 12.1.5. WCL has added a partition per patch to its raid
zones and kept the older ones listed. The September 25 zone probe recorded zone 46 listing
12.0, 12.0.5, 12.0.7 and 12.1; zone 50 listing 12.0.7 and 12.1; and PTR zone 54 listing
12.1 PTR and 12.1.5 PTR. M+ zones do not reliably follow that pattern: zone 43 (The War
Within M+ Season 2) lists a single partition, "Season 2", and other M+ zones add only
seasonal ones such as "Post-Season". Zones 53 and 55 each listed one partition (12.1 and
Season 2). The `default` flag is not a usable signal: zone 46 still marks 12.0.7 as
default, and zone 50 likewise, although PTR zones 52 and 54 mark their newest partition.
The October 26 probe confirmed the raid pattern: zone 53 listed 12.1 (id 1) and 12.1.5
(id 2, marked default), while zone 55 still listed only Season 2.

**The guard (dormant today).** `reviewedPartitions` in `src/wcl-live.mjs` lists every
partition each zone listed at the last review. When zone discovery lists a partition with
an id above the pinned one, or any partition outside that set, the bracket's receipt is
`partial`, carries `supersededBy`, and its detail names the new partition, the pinned one
and what the switch waits for. Rows are still collected from the pinned partition and still
merge; `check-wcl-metrics.mjs` refuses a manifest `success` for that bracket. With today's
zone shape the receipt is unchanged. The drawer shows a reviewed partition's name and falls
back to the bare id for any other.

**The 12.1.5 trigger (owner decisions, September 25 and 26).** The raid bracket was held on
partition 1 until the reviewed switch, which waited for Kith'ix Mythic to open, not for a
set number of resets. The September 25 decision asked for Mythic Kith'ix ranked entries
plus parity on the other 8 bosses, both on the new partition. Parity means every (spec,
boss) cut stored today reaches 10 entries on the new partition. On September 26 the owner
settled the Kith'ix half: any Mythic Kith'ix ranking at the reviewed cut counts ("Kith'ix
just has to exist"), and a Kith'ix cut with fewer than 10 entries simply stays absent. The
probe's `shortOfTrigger` and `atMinimum` counts apply the superseded September 25 reading
(10 or more per Kith'ix spec cut) and are informational. The October 26 probe met the
trigger: zone 53 listed 12.1.5 as partition 2, every stored (spec, boss) cut had 10 or
more entries there, and Mythic Kith'ix at size 20 returned a full first page. M+ has no
recorded trigger; a new zone 55 partition, like the next raid partition, waits for owner
review.
`wcl-probe.yml` (dispatch-only, read-only) makes a trigger observable. It prints each
Midnight zone's partitions with the guard's verdict, then Kith'ix entry counts for every
zone 53 partition, difficulty and size, including size omitted. For each raid partition it
adds per-spec Kith'ix counts at Mythic size 20. For a partition the guard reports it also
prints the reviewed bosses' parity counts, never querying Kith'ix a second time.

**PTR coverage (added 2026-12-05 for the 12.2 cycle; probe only).** While `PHASES.ptr` is
set, the probe also counts per-spec ranked entries on the open cycle's PTR zones, so the
owner can read them before any PTR recipe is written. It chooses zones by partition label,
never by zone name or id: a zone that is not frozen, at each partition whose label names
the cycle's patch ("12.2 PTR") or no patch ("PTR"). A label naming another patch is a
closed cycle's. A bare "PTR" label cannot date itself (zone 51, a 12.1 lair zone, still
listed one beside the 12.2 lair on 2026-12-04), so every cut also counts entries that
predate `PHASES.ptr.since`. It prints each candidate zone with its verdicts, and whether
Dummy Dome (found by the reviewed 12.1 encounter ids) lists a partition for the cycle. The
cuts mirror the retired 12.1 recipes: every listed difficulty at its one listed size, or
with size omitted, and M+ with no keystone bracket plus each cut's key levels. Each board
is read once unfiltered; an empty one skips its spec batches. Spec counts use the
collector's query (page 1, dps for DPS and tanks, hps for healers, zero-amount entries
skipped) against `MIN_RANK_N` (10), per encounter and as summaries of every encounter, any
encounter and pooled. The hourly budget is read before the spec counts, which are withheld
when it cannot cover them. The job's timeout is 25 minutes for this section.
The first run on master (2026-12-05, run 47615308876) read no counts: every board on every
PTR zone answered "Invalid raid zone specified." while zones 53 and 55 answered in the same
run, and a refusal is an answer, so the run was green. The 12.1 recipes never sent a PTR
zone a partition (zone 54's raid recipe sent difficulty only; zone 56's M+ and the Dummy
Dome recipe sent neither), so since then the probe tries four query shapes on each selected
partition's first encounter: partition, difficulty and size; difficulty and size;
difficulty; none. It prints every try and reads the partition's cuts with the first shape
whose boards hold entries, else the first that answered; a shape without difficulty reads
one cut per encounter at the zone's default. A partition no shape answers gets no cuts and
is named in the `done` line. A control read of the closed 12.1 Dummy Dome (encounter 3591,
metric and page only, as the August recipe sent it) says whether the API still serves PTR
rankings to this client at all.

**PTR raid testing from the website (owner decision 2026-12-17).** Every probe since
2026-12-05 was refused on every PTR zone, the closed 12.1 Dummy Dome included, while the site
shows the same zones' statistics. So a local run reads three pages of zone 60 (The Worldcore)
in the owner's browser, and `src/wcl-ptr-capture.mjs` checks and combines them. The nightly
does not take part. What was measured that day, and why the recipe is shaped as it is:
- **Median, not the default view.** The default "All Percentiles" score is roughly the 75th
  percentile. The recipe asks for the 50th and refuses a page that does not say so.
- **Normal, Heroic and Mythic together** (owner request). DPS medians spanned 50 to 82 on Normal
  and 34 to 73 on Heroic, so raw scores are never averaged. Each spec is placed within its role
  per difficulty, and the places are averaged by parses, counting at most 50 per difficulty.
- **One week for raid, not two.** The default range mixes builds. Every Heroic log in it predated the
  12-10 tuning of 18 specs, so the recipe asks for seven days and refuses any other range.
- **Two weeks for M+** (owner decision 2026-12-25). The 85 runs below were measured on two-week pages:
  the 12.1 addresses asked for 14 days. Until that day the 12.2 read asked for seven, so it waited for
  about twice the testing that had been measured. No weight changed, but the one for these logs grows
  with a spec's own number of runs, and two weeks hold more of them than one.
- **DPS only.** Damage done is not how good a tank is: it put Blood Death Knight last of six.
- **Shown, not forecast.** Fed to the forecast it would have been about 82% of a DPS spec's raid
  score and moved 19 of 27 letters, on a weight no graded raid data supports. The published
  model leaves it out and an unpublished trial (v16) reads it, so the 12.2 report card can judge
  it. The reasons are in `src/render.mjs`, the v15 amendment. Since 2026-12-23 the published model
  (v18) also reads how many of these logs a spec has beside its live popularity, at a small weight.
  It never reads the score.
- **M+ testing feeds the forecast once there is enough of it** (zone 64, the same read). Replayed
  from the 12.1 snapshots, its order of the 27 DPS specs against the +28 settled M+ consensus was
  .29 to .31 (Spearman) while the median spec had 56 to 70 runs, and .52 to .72 from 85 up. The
  live consensus managed .21 to .27. So the recipe holds it until the median spec has 85 runs. On
  2026-12-17 it had 20 in one week, and landing it would have moved 20 of 27 M+ letters. One cycle only, and
  the later 12.1 builds were also nearer launch, so part of the gain may be time, not runs.
- **Not the Dummy Dome (zone 66) yet.** Its statistics split by enemy count, and the composite
  needs 10 parses at three counts. At 2 and 3 enemies almost every spec had one or two, so no
  spec would have qualified. WCL's all-setups score cannot stand in: it only includes setups
  with 50 or more kills.
- **Terms.** Section 5.4 of Archon's terms (updated 2026-06-29, covering their websites) allows
  automated access through the API or with written permission. The owner was told and decided to
  read these pages, with credit and links. If Archon objects or a page challenges, stop.

**A switch is one reviewed recipe commit, never an agent edit.** The 12.1.5 switch
(October 26; the full checklist is step C2 of `docs/1215-launch-runbook.md`) made these
changes:
- Raid config: point `partition`/`partitionName` at the new partition, append it to
  `reviewedPartitions` (keeping 1), and move 3513 from `excludedEncounters` to `encounters`.
- `validate.mjs` requires each rank pool to sit on one partition. Merge each family
  wholesale from the new partition. A cut that is sparse or fails there would keep its
  partition-1 row and mix the pool, so drop that row or hold the whole family. The October
  26 parity counts found no sparse cut. The switch dropped the 12.1 rows of the four cuts
  that had failed every nightly since October 6 to 12 (the refresh log blames a zero-amount
  entry for the earliest, Feral on The Twin Fangs), so a repeat failure leaves a gap, not a
  mixed pool. Sparse is not the only risk: the first nightly on partition 2 found 19 invalid
  cuts (a zero-amount entry on a board under 100 entries), 9 of them still held a 12.1 row,
  and the all-or-nothing merge refused every WCL row that night. The follow-up commit dropped
  those 9 rows and 15 more whose new board was under one full page. The nightly now does
  this itself (owner decision 2026-10-27). Once a pool has a row refreshed on the pin,
  `partitionRetirements` in `fetch-wcl.mjs` lists the older-partition row of each cut in it
  that WCL answered as sparse or invalid there. The list rides in `updates.json` as
  `retire`, sealed by `updatesSha256`. `apply-metrics.mjs` drops those rows in the same
  merge, `evidence.retired` counts them per bracket, and `check-wcl-metrics.mjs` checks each
  one against the baseline and its cut receipt. An unreachable cut retires nothing, so that
  night's merge still refuses. Zero-amount entries no longer void a cut (same date), so a
  switch commit no longer drops rows by hand.
- The update ceiling and the sample-provenance checks follow the config (40 specs x 17
  encounters = 680 rows). Literal count pins are deliberate tripwires and changed in the
  same commit: `test/wcl-live.test.mjs` (row, cut and batch counts),
  `test/check-wcl-metrics.test.mjs` (the ceiling and its one-more-boss fixture),
  `test/wcl-coverage.test.mjs` (cuts and raid encounters), `test/validate.test.mjs` (its
  unreviewed-partition cases, moved to id 99) and `test/wcl-probe.test.mjs` (the zone
  shape). The committed `data/wcl-coverage.json` must match the new encounter inventory in
  that commit, because `validateWclCoverage` checks it against the recipe, so the switch
  added the 40 Kith'ix cuts as `failed` (not yet collected) for the first nightly to replace.

**Kith'ix outside zone 53 (owner decision, September 25).** The recipe holds one zone,
difficulty and size per bracket, and raid membership follows the Encounter Journal. Had the
probe shown WCL filing Kith'ix outside zone 53 / difficulty 5 / size 20, the switch commit
would have added a per-boss zone/size override inside the raid bracket config. The October
26 probe found it in zone 53 at Mythic size 20, so no override was built.
