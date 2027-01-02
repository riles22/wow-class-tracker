# Source inventory

Use the [source registry](data/sources.json) for pages, the [community directory](data/community.json)
for creators and the [refresh contract](data/required-sources.json) for required checks.
Follow the [daily checklist](CLAUDE.md#daily-checklist). Only verified source data
can fill a gap or advance a date. Never infer game data from model memory.

## 1 · Tier lists → the letter columns + Consensus

Live tier lists supply the consensus. [Source scales](data/scales.json) map their
letters to a common 0–100 scale. Lists marked `era: "ptr"` stay separate.

| Source | Scale | Lens | Cadence | Notes |
|---|---|---|---|---|
| **Icy Veins** | S+/S/A+/A/B+/B/C (7-band since 2026-08-14, `521ceaf` — was S/A+/A/B/C) | Broad meta, general population | editorial (weeks) | per role × raid/M+ pages |
| **Method** | S/A/B/C | Raid with Method raiders, M+ by Tactyks | editorial | Keep ungraded specs blank. The [December 12 review](docs/forecast-review-2026-12-12.md#source-decisions) verified the stored grades and retained the original publication dates. |
| **Wowhead** | S/A+/A/B/C/D/F | Class-writer rankings | editorial | per role pages; also the PTR datamining mirror |
| **Archon** | S/A/B/C | Statistical (Warcraft Logs parses / Blizzard leaderboards, 14-day window) | **daily** | Mythic raid *throughput* since the [December 12 paired review](docs/forecast-review-2026-12-12.md#source-decisions) and M+ *score*. Heroic rankings supply separate numeric metrics. U.GG is a separate provider. |
| **Icy Veins (Season 3)** | S+/S/A+/A/B+/B/C (`icyveins-ptr`) | One author, Petko, writing from the test server | editorial; read daily, by the local run only | **M+ only**, one page per role, registered 2027-01-01. It feeds the 12.2 forecast and never the consensus. A spec with no place yet is stored as `null`. See [Next-season tier lists](#next-season-tier-lists). |

**Outage retention (owner-confirmed 2026-09-05).** Keep the last verified
in-season letters and dates. Published consensus identifies older contributors.
**Leave out outdated lists** recalculates only the affected roles and brackets
using the contract's publication and collection limits at the latest registry
snapshot. Frozen votes remain eligible. If no votes remain, show no grade.
The optional view leaves saved rankings, history and forecasts intact.

Nightly availability evidence uses ordinary public Archon routes and the sanctioned WCL
API. It detects recovery but is not fresh game data; only a validated data merge may
clear a data-age failure.

**Publisher dates:** Icy Veins, Method and Wowhead participate in the deterministic
publication-date check. Method's two pages expose a `Last Updated` body date (for
example, `13th August 2026`); preserve it separately from the date we captured the
rankings. Method's publication-age alert uses the same 45-day editorial window as
Icy Veins. Older publisher dates remain visible and do not remove a source from
consensus or advance its capture date.

### Historical prediction accuracy

The [forecast report](https://wowspectracker.com/forecast-report.html)
also scores preserved earlier site lists and dated creator panels against fixed settled
consensus checkpoints. These records add no new independent publisher and never enter the
live consensus or forecast weights. The report separates equal-cutoff predictions,
older-season carry-forward benchmarks, later prelaunch lists and partial creator panels;
publisher holdouts and explicit coverage expose the limits of each comparison.
See [capture and methodology](docs/source-predictions.md) for immutable receipts and future intake.

### Next-season tier lists

One 12.2 list is registered: Icy Veins' Mythic+ list for Season 3 (`icyveins-ptr`), written by
Petko. The local run found it on 2027-01-01, with the pages' own date 2026-12-20, and added the
entry reviewed beforehand (`preparedSources` in `src/tier-pages.mjs`, owner decision 2026-12-25).
That day it placed 35 of the 40 specs. Fire, Fury, Marksmanship, Holy Priest and Vengeance had no
place and were stored as `null`. It feeds the 12.2 M+ forecast only, never the live consensus,
and only the daily local run reads it.

Any other list needs owner review under the [PTR runbook](docs/122-ptr-cycle-runbook.md).
Give it its own scale, keep shared tiers aligned with live scores, name its author and store its
letters in `spec.ratings`. It can inform the forecast and appear in the forecast view.

Icy Veins' 12.1 PTR list illustrates why. On 2026-07-31 it differed from the
live M+ list for 33 of 40 specs and used B+ before the live scale supported it.
That list retired when Season 2 opened on 2026-08-18, and the Season 3 list now
uses its `icyveins-ptr` scale. A missed publisher update also prompted the
[2026-08-04 publication checks](docs/published-gate-scope.md). These compare
`published` with independent evidence at publish time and check its age separately.

### Forecast

The tracker computes the **12.2 forecast** separately from live rankings. Each
spec starts at the average for its role, and evidence moves it. An input counts
by how well it has matched where specs ended up in past seasons. A match of 1 is
the same order and 0 is chance.

| Input | Read for | Past match |
|---|---|---|
| Next-season tier lists | every grade | .55 for one list, .605 for more |
| PTR M+ logs | M+ damage, once the median spec has 85 in two weeks | up to .65 |
| Creators who compare classes | every grade | .35 for one, .38 for two, .40 for three |
| Class specialists | every grade; tanks need three | .20 for one, up to .45 |
| Murlok and Archon M+ ratings | M+ | .30 damage, .40 healers, .25 tanks |
| Live tier lists | raid tanks | .25 |
| Number of PTR raid logs | raid damage | .20 |

- A match of r weighs r²/(1−r²), and the role's average weighs 1.
- A creator counts once, by their newest read. A read from before a spec's
  latest PTR tuning counts as half a voice.
- Writeups, official tuning lines and set reviews are shown and are not scored.
  Murlok's and Archon's ratings never feed a live grade.
- Each written list names its writer as `author` in `data/sources.json`: all of
  Icy Veins' and Wowhead's pages and Method's M+ page. Method's raid list is a
  team's and Archon's are statistics. Once the forecast reads a page as a
  next-season list, the same person's videos no longer count beside it.
- "Live results only", in the rankings and in Compare all, means a forecast rests
  on live results alone: there may be a writeup, or one or two tank specialists, but nothing the forecast counts. "No
  read" means there was no input at all.
- The [forecast study](docs/forecast-research-2026-12-23.md) explains the
  published v18 model and what each input was worth over many seasons. The
  [earlier study](docs/forecast-research-2026-12-21.md) covers v17 and the
  [December review](docs/forecast-review-2026-12-12.md) covers v15. Both models
  keep running unpublished. The next freeze saves all five models and a benchmark
  using only next-season lists, for grading at days 14 and 28.

## 2 · Quantitative metrics → numbers in drawers (never letters)

| Source | What we take | Honest label |
|---|---|---|
| **Warcraft Logs** | Season 2 DPS/HPS medians per encounter, using 10–100 leaderboard entries for Mythic raid and exactly +10 dungeons | Log dates and collection time stay separate. Season 1 and closed PTR records retain their original dates. |
| **Archon (numeric layer)** | 95th-pct DPS/HPS (Mythic AND Heroic — separate families, never mixed; Heroic added 2026-08-25 as the dense early-season series), M+ score, popularity % (Mythic) | top-end throughput + representation; difficulty is part of the metric name |
| **Murlok.io** | Avg M+ rating of up to 50 top-ranked active players per spec | "top-50 ceiling" — NOT popularity, NOT a tier |
| **Bloodmallet (SimC, MID2)** | Best-build DPS at 1/2/3/5/8/15 targets | DPS fight profiles. Verify the tier and timestamp on each chart. Hold mixed tiers or pre-patch updates for review. |
| **SimulationCraft nightly** | Best hero-variant Patchwerk DPS per DPS spec from the official `MID2_Raid` report | Single-target simulation with fixed gear. Both sim sources moved to MID2 on 2026-09-03. |
| **Robydoby PTR raid sheets** | Historical 12.1 PTR raid testing, 99th-percentile raw DPS and HPS from curated WCL zone 54 parses | Optional public CSV outside the refresh contract. Credit Robydoby with a visible link wherever used. |
| **WoWMeta** | Lower bound of the 95% confidence interval for each spec's mean Blizzard M+ rating across logged players | Use `lowerBound` from `data.wowmeta.com`. Reclassified on 2026-07-31 because the default letters clustered by player count and the HTML served a stale prerender. |
| **Mythicstats** | Representation % in the top 2000 keys per weekly period | true meta-share (the axis Murlok's sample, capped at 50, can't measure); ordinary HTML at `/period/latest`, following its current-period redirect |

The build ranks eligible measurements within each role. Keep the dates and
warnings on older Bloodmallet and WoWMeta data until fresh evidence passes
the [source checks](docs/forecast-review-2026-12-12.md#source-decisions).

**Murlok and Mythicstats collection (2026-09-05):**
`src/fetch-stable-metrics.mjs` uses fixed ordinary public routes and tested parsers.
Murlok is read from its `/rankings/specs/` pages (since its redesign of 2026-12-27).
It requires all 27 DPS, 7 healers and 6 tanks and uses the source's `<time
datetime>` value, never its relative age label. Mythicstats reads only the
"Spec representation in top keys" section, checks roster and role totals, and
distinguishes visible percentages from bar geometry. An undated unchanged
observation keeps its original `asOf`; changed values get an explicitly
observation-based date. A spec the period omits never gets a made-up zero. Since
the owner decision of 2026-09-25 ("Show those specs as blank"), an omitted spec whose
stored share is at most 0.5 percentage points (a stored 0 included) has that stored row
retired: the drawer drops its Mythicstats line and Compare all shows "—", while the
rest of the period lands; an omitted share above
0.5 still blocks that source for review, as every nonzero share did under the
2026-09-05 rule. No failed or partial
source replaces published data. Receipts and prepared updates travel in a
separate pre-agent artifact, checked by `src/check-stable-metrics.mjs` at publish.

**The gearing SimC lane is RETIRED (2026-08-18, gearing-s2-scope Phase A), and the gear
explorer it served was removed from the project on 2026-10-28.** The MID2 scale-factor
ledger, its curated run manifest, the curated-same-gear provenance campaign, and the
provider-neutral healer ledger (Questionably Epic was the candidate; it never contributed
an accepted record) were all removed with the pipeline; from then until its removal the
explorer ranked by harvested guide consensus with SCOPED stat priorities. The two ADRs
under `docs/` record why the lane existed and why it went, and the explorer's code stays
in git history (last present at `59d1c85`).

## 3 · Per-fight tiers (removed)

Archon's per-boss and per-dungeon tiers fed a Fight selector until 2026-12-15. Its data was
still Season 1's, so the control had been hidden all of Season 2, and the owner chose to
remove it. The code and data are in git history, last at `649bf2b`.

## 4 · Survivability

**Archon raid survivability tier list** (S/A/B/C per spec) — the roster-cut axis;
shown in each card's Full details, under Survivability and tools.

## 5 · Live tuning and PTR evidence

**Season 2 is live on 12.1.7** since 2026-12-01. Record live tuning and hotfixes
with `realm: "live"`. **The 12.2 Eclipse PTR opened on 2026-12-03** for Season 3.
Record its builds and hotfixes with `realm: "ptr"` and `patch: "12.2"`.
Run `npm run coverage` to see gaps in writeups, set reviews and specialist opinions.

| Source | Role |
|---|---|
| [Blizzard Eclipse development notes](https://us.forums.blizzard.com/en/wow/t/midnight-eclipse-ptr-development-notes/2437748) | Primary evidence for 12.2 changes by build. Identify the official thread again each cycle. |
| **Wowhead news RSS and articles** | Discover tuning and datamining. Keep whole-spec writeups separate from set reviews. |
| **Icy Veins news** | Secondary mirror for announcements. |
| **[Warcraft Logs PTR raid statistics](https://www.warcraftlogs.com/zone/statistics/60)** | DPS specs on Normal, Heroic and Mythic, [combined into one score](docs/wcl-supported-collection.md) for the last week, and read in the desktop browser at most every third day. The score is shown and not used by the forecast, which reads only how many logs a spec has. The Dummy Dome and API lanes stay probe only. Never carry prior-cycle samples into the current forecast. |
| **[Warcraft Logs PTR M+ statistics](https://www.warcraftlogs.com/zone/statistics/64)** | Median DPS for DPS specs over all dungeons and key levels, last two weeks, read with the raid pages. The M+ forecast uses it once the median spec has 85 runs. |

The 12.1 PTR closed on 2026-08-18. Zones 52, 54 and 56 remain historical
observations. The [12.1 writeups](data/ptr-writeups/12.1.json) are archived.

The deterministic official-note collector reads Blizzard's live hotfix compilations,
[12.1](https://us.forums.blizzard.com/en/wow/t/2336376),
[12.1.5](https://us.forums.blizzard.com/en/wow/t/2382684) (opened 2026-10-15 UTC, configured
after the 12.1.5 launch) and [12.1.7](https://us.forums.blizzard.com/en/wow/t/2437078)
(opened 2026-12-03 UTC, configured after the 12.1.7 launch), through ordinary Discourse JSON. The [12.1.5 PTR development
notes](https://us.forums.blizzard.com/en/wow/t/midnight-1215-ptr-development-notes/2344395)
were a second, notes-only preview source from 2026-09-05 until the 12.1.5 launch retired
it with its ledger block and contract entry; their summaries no longer render. `data/official-notes.json` records source revisions
and class-section hashes, with applied references, explicit irrelevant reasons or
unresolved sections. Source edits invalidate the affected section's prior
resolution. Historical sections seeded before September 4 are explicitly a
baseline, not a claim of exhaustive backfill. When a preview source is configured,
its summaries are attributed notes in their own display lane; they never become tier
letters or PTR verdicts.
`src/check-official-notes.mjs` checks the ledger against a separate pre-agent artifact.
While a PTR cycle is open the same collector also saves the staff posts of its
development-notes topic ([12.2](https://us.forums.blizzard.com/en/wow/t/2437748), set in
`PTR_NOTE_SOURCES`), and the same check compares the numbers in new PTR feed lines with
the post each entry cites. Those posts need no ledger row.
The heartbeat alerts when intake verification is more than 48 hours old.

## 6 · Community and expert opinions

- **13 class Discords** (index: wowhead.com/discord-servers, verified 2026-07-01):
  Acherus (DK) · The Fel Hammer (DH) · Dreamgrove (Druid) · Wyrmrest Temple (Evoker) ·
  Trueshot Lodge (Hunter) · Altered Time (Mage) · Peak of Serenity (Monk) ·
  Hammer of Wrath (Paladin) · Warcraft Priests (Priest) · Ravenholdt (Rogue) ·
  Earthshrine (Shaman) · Council of the Black Harvest (Warlock) · Skyhold (Warrior).
  Since 2026-12-06 (owner decision, replacing "links only") only the
  [Discord scan](.claude/skills/discord-scan/SKILL.md) reads them in the owner's
  signed-in Brave after a new PTR build or hotfix. Never use the nightly, an API,
  a bot or a token. Limit contributions to the open cycle's writeups,
  takes from authors the server itself marks as experts (`discordMark` in
  community.json — Theorycrafter, Expert, a spec's Staff/Team, MVP, a spec veteran role),
  and **`data/known-bugs.json`** (dated, sourced, display-only bugs: a drawer section
  and a BUG row mark, never a letter). Distilled, never transcribed; a player the server
  does not mark is never named.
- **Verified creators** (`data/community.json`) — guide authors and
  theorycrafters with dated Midnight content (Kalamazi, AutomaticJak, Azortharion,
  Tettles/Gamz, Bicepspump, Obli, …). The watch-creators skill distills dated,
  linked opinions into `data/creator-takes.json`. Apply the [forecast](#forecast)
  rules to specialist takes. No creator opinion counts as a live tier list.
- **General PTR-news creators** (`generalCreators` in `data/community.json` — e.g. izen, Petko):
  a cross-class news lane, deliberately NOT specialist take authorities. They feed two
  things: build/tuning **leads** (verified against the official forum before logging) and
  a separate **`metaNotes[]`** lane — per-spec season/meta OUTLOOK reads (which specs look
  strong/weak), cited + dated, rendered as a distinct "Meta outlook" drawer section.
  A `metaNotes` author must be a `generalCreators` entry. The [forecast](#forecast)
  reads each creator's newest note on a spec.
- **Per-spec expertise** — distinguish authors with eligible videos or documents
  from reference links such as guide bylines or SimC developers. A name in the
  directory alone supplies no forecast evidence.
- **Secondary spec-Discords** (`altDiscords`): Death's Advance (Blood DK), Warcraft
  Hunter's Union (Hunter), Focused Will (Priest), Ancestral Guidance (Resto Shaman).
- **Class community sites** (`sites` in community.json, all era-verified 2026-07-01):
  Peak of Serenity (Monk) · Dreamgrove.gg (Druid) · Warcraft Priests sim charts
  (Priest — underlying sim JSON fetchable) · Wings Is Up (Paladin) · Spiritbloom.pro
  (Evoker, also hosts HPal/RSham guides) · Fuu's Simulation Sheet (Rogue).

## 7 · Reference links (no data extracted)

- **Liquid Armory** — SimulationCraft guild-simmed trinket/BiS data. A gearing axis,
  not a spec-strength axis — deliberately not a tier column.
- **Raidbots** — run-your-own-sims tool; no public per-spec aggregates (re-verified).
  Linked as a Tools row in every spec drawer.
- **QE Live** — Voulk's client-side healer gear evaluator. It WAS the candidate provider
  for the old gear explorer's healer-reference ledger; that ledger retired unfilled with the
  SimC lane (2026-08-18, gearing-s2-scope Phase A), and the explorer itself was removed on
  2026-10-28, so QE stays a linked tool and a research reference, never an ingestion
  source. Its blog publishes dated Midnight healer articles. Voulk
  himself is a creator entry (Wowhead Healing Expert — Prevoker/Resto Druid).
- **u.gg/wow** — separate provider with different methodology/filters; not a verified Archon mirror or dependable export.

## Audited and skipped (re-check later)

- **Mage Hub (mage-hub.com)** — high-quality Mage guides + fetchable sim JSON, but
  frozen at TWW 11.2.0 as of 2026-07-01 (TWW trinkets/dungeons, no Midnight content).
  Re-audit if Toegrinder updates it; the /sims JSON would then be a Mage metrics source.

## Access & etiquette

Check each source assigned to the run, even when its stored data is recent.
Follow the [desktop refresh](.claude/skills/local-run/SKILL.md) for local sources
and `npm run sources:check` for pending retries. Stop at an access challenge.
Preserve the last verified observations and dates when a read fails.

- **Warcraft Logs**: sanctioned OAuth/GraphQL `dps` and `hps` collection works.
  The pre-agent `src/fetch-wcl.mjs` holds credentials and writes independently uploaded
  receipts; `check-wcl-metrics.mjs` checks exact numeric updates and retained data.
  [Reviewed supported recipe](docs/wcl-supported-collection.md): nine Mythic raid bosses
  (zone 53, partition 2 for 12.1.5 since the 2026-10-26 switch, difficulty 5, size 20,
  including Kith'ix 3513 and excluding world boss 3379) and eight +10 dungeons
  (zone 55, partition 1, difficulty 10, size 5, API bracket 9). Use the first
  100 ranked entries per spec and encounter, with at least 10 required for a median.
  Repeated characters are possible.
  Included log ranges, latest-log date, and collection time are displayed separately.
  A partition WCL lists outside the reviewed recipe holds that bracket `partial` on the
  pinned partition until a reviewed switch; the drawer names the partition a row came from.
  These are partition leaderboard samples, not whole-population medians or a weekly
  window. Tank DPS/HPS alone are not overall role effectiveness; no letter grades derive
  from them. WCL's DPS attribution is retained without asserting 'raw' or 'rDPS'.
  **Correction 2026-09-05:** [the official enum](https://rpglogs.github.io/RPGLogsApiSdk/enums/CharacterRankingMetricType.html)
  defines rdps as FFXIV-only; earlier WoW-outage diagnoses based on its errors were wrong.
  The old S1 population medians and closed PTR52/54/56 records retain their values,
  dates, and historical identifiers. The unsupported exact aggregate requirements stay
  visibly unresolved in every run manifest; new leaderboard receipts cannot clear them.
  Since 2026-10-06 the freshness heartbeat no longer age-checks them (`maxAgeDays` null),
  because their age measures the missing endpoint, not a lapse in collection. Ordinary statistics
  pages still present verification challenges, which are not bypassed. An Archon aggregate
  [access request](docs/archon-access-request-2026-09-05.md) was sent on September 6, 2026.
- **Icy Veins** — check the registered tier pages first on each desktop run.
  Hosted reads have returned 403 since 2026-09-23. Use the normal home connection
  and `src/tier-pages.mjs` (`fetch`, then `check`). No proxies or challenge solving.
- **Wowhead and Archon** — use ordinary page loads in the designated Brave session for the
  registered tier pages. For Archon, `src/archon-capture.mjs` checks Mythic
  throughput and M+ score lists, popularity, survivability and numeric metrics.
  Heroic rankings supply separate numbers only. Skip per-boss and per-dungeon pages.
- **Method** — if queued after the browser pass, check both registered lists
  with the [tier refresh](.claude/skills/refresh-tiers/SKILL.md). Verify coverage
  and run the same change checks before publishing.
- **Murlok / Bloodmallet / Blizzard forums / YouTube RSS**: plain fetches every
  run, retry-with-backoff on transient 404s (reliability, not a cap).
- **YouTube transcripts**: two transports, same captions. On the nightly runner the
  deterministic `src/fetch-transcripts.mjs` step (the only holder of the optional
  `TRANSCRIPT_API_KEY`) pulls YouTube's own auto-captions through the Supadata API
  (`mode=native`, at most 25 requests/run with durable usage and retry tracking) for videos queued in
  `data/pending-transcripts.json` — datacenter IPs can't reach YouTube directly
  (bot-wall; the android-client workaround failed 2026-07-17). Local/residential runs
  still use yt-dlp with a short sleep between requests. The nightly reuses encrypted
  cached captions after publication failures and holds uncertain consumption for
  review; its optional rolling allowance does not assume a provider billing plan.
  See [transcript operations](docs/transcript-operations.md). Either way: low volume, store
  summaries + short excerpts with links — never redistribute full transcripts.
