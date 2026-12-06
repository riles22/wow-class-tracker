# Source inventory

Every source feeding the tracker, by layer. Machine-readable registry: `data/sources.json`
(+ `data/community.json` for the community layer). The golden rule for all of them:
**fetched live, never from model memory** — Midnight postdates every model's training cutoff.

## 1 · Tier lists → the letter columns + Consensus

Only these tier-list sources feed the consensus (**four** today — the table below is the list; the count is derived on the page, never written down). Scales are normalized via `data/scales.json`. A tier list carrying `era: "ptr"` is a source in every other respect but is **excluded from the consensus** — see the era-gated table below.

| Source | Scale | Lens | Cadence | Notes |
|---|---|---|---|---|
| **Icy Veins** | S+/S/A+/A/B+/B/C (7-band since 2026-08-14, `521ceaf` — was S/A+/A/B/C) | Broad meta, general population | editorial (weeks) | per role × raid/M+ pages |
| **Method** | S/A/B/C | Race-to-world-first output (raid w/ Method raiders; M+ by Tactyks) | editorial | may omit specs (e.g. Vengeance DH) — omitted, never invented |
| **Wowhead** | S/A+/A/B/C/D/F | Class-writer rankings | editorial | per role pages; also the PTR datamining mirror |
| **Archon** | S/A/B/C | Statistical (Warcraft Logs parses / Blizzard leaderboards, 14-day window) | **daily** | raid tiers = *throughput* list, M+ = *score* list; U.GG is a separate provider, not a verified equivalent mirror. **Raid letters read from the HEROIC list since 2026-08-25** (owner decision, early-S2: Heroic carries ~170× the Mythic parses and all 27 DPS specs; switch back — a reviewed registry edit + `CONSENSUS_VERSION` bump — once Mythic reaches 27/27 with healthy samples) |
| ~~**WoWMeta**~~ | — | **Retyped to a metrics source 2026-07-31** — see layer 2. Its letters were Ckmeans clusters of an undocumented toggle defaulting to PLAYER COUNT (representation, not performance), and its HTML transport served a stale 2026-03-23 prerender. Consensus is now four tier-list sources. | | |

**Outage retention (owner-confirmed 2026-09-05):** freshness alarms do not expire
in-season tier-list letters. Retain each outlet's last verified observations and dates;
the tracker explicitly names older contributors still in consensus. Archon's current
human-verification wall therefore leaves its last verified S2 letters included. Earlier
three-source claims in run notes were incorrect. Failed fetches never renew snapshot
dates, and other providers' values are never published as Archon's. The encounter archive
remains Season 1 and is quarantined from current fight views until S2 data actually lands.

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

The [forecast report](https://riles22.github.io/wow-class-tracker/forecast-report.html)
also scores preserved earlier site lists and dated creator panels against fixed settled
consensus checkpoints. These records add no new independent publisher and never enter the
live consensus or forecast weights. The report separates equal-cutoff predictions,
older-season carry-forward benchmarks, later prelaunch lists and partial creator panels;
publisher holdouts and explicit coverage expose the limits of each comparison.
See [capture and methodology](docs/source-predictions.md) for immutable receipts and future intake.

### Era-gated tier lists → their own column, never the consensus

A tier list whose letters describe **12.1**, not the patch we are running. Stored in
`spec.ratings` like any other source, shown as its own column and in the drawer's source
box, and consumed by the 12.1 projection — but never averaged into the 12.0.7 consensus,
and hidden entirely in the 12.0.7-only era view.

| Source | Scale | Lens | Cadence | Notes |
|---|---|---|---|---|
*(A fifth row lived here through the 12.1 PTR cycle: **Icy Veins (12.1 PTR)** — retired
at the 2026-08-18 flip when its letters were superseded by Icy Veins' live S2 pages. Its
scale stays in `scales.json` as the next cycle's template. The history below is kept
because the reasoning re-applies to whatever source occupies the next-patch slot at 12.2.)*

Three things about it were load-bearing:

- **Its own scale.** Icy Veins' PTR lists published a band (**B+**) their live lists THEN
  did not, so `icyveins-ptr` is a separate entry in `scales.json`. Reusing the then-5-band
  `icyveins` scale would have silently squashed B+ into a neighbour. (The live scale has
  since widened to 7 bands itself — S+ and B+ arrived with the S2 rebuild, 2026-08-14 —
  but the lesson stands: the next cycle's PTR list gets its own scale first, merged never.)
  Shared tiers keep the
  live anchors exactly, so the same author's live and PTR reads are comparable on the axis.
- **It disagrees with its own live list — hard.** At adoption (2026-07-31) 33 of 40 specs
  sat in a different band than Icy Veins' live 12.0.7 M+ list, including multi-band swings
  in both directions (Marksmanship C→A+, Blood DK C→A+, Guardian S→B+). That divergence is
  the argument for carrying it *and* the argument for never letting it near the consensus.
- **It is the only EXTERNAL 12.1 letter opinion the tracker holds.** Every other PTR signal
  is either raw measurement (zone 54/56, Dummy Dome) or our own computation, so this is the
  one input that can flag a spec the empiricals cannot see yet — a rework whose logs have
  not landed. It enters the projection at the lightest weight for the same reason it is
  valuable: it is one outlet's subjective forward read.

**Gap CLOSED (2026-08-04, docs/published-gate-scope.md):** the refresh contract's
`pages` date probe reads the agent-written `snapshot`, not the page's own `published`
date — and the predicted failure happened in reverse: the nightly kept *claiming* a
stale `published` for four runs while the page had rebuilt (02 Aug "Update #4", missed
for two days). The gate now has two halves: a deterministic pre-agent step
(`src/fetch-published.mjs`) records what each published-bearing page says about itself
and the publish gate fails red the same night a stored `published` contradicts it or
regresses; and the heartbeat alarms once `published` exceeds the contract's
`published.maxAgeDays` (9 for this list — one weekly cycle + slack), which covers the
original "upstream goes quiet while fetches stay green" shape too.

### Not a source: the "Ours: 12.1" projection
The tracker also renders its OWN computed 12.1 forecast (projection lane). It is deliberately absent from this inventory: it fetches nothing, feeds nothing — it derives from the sources above (live consensus + WCL PTR testing + Dummy Dome + the era-gated PTR tier list + outlook + cited meta reads) and is labeled, styled, and era-gated as a projection everywhere it appears. See CLAUDE.md → "Computed at build time."

## 2 · Quantitative metrics → numbers in drawers (never letters)

| Source | What we take | Honest label |
|---|---|---|
| **Warcraft Logs** | S2 per-encounter DPS/HPS medians of up to100 leaderboard entries at Mythic raid/exactly+10 dungeons; explicit sample provenance | nightly sanctioned API collection; separate retained S1 population medians and closed PTR records keep historical dates |
| **Archon (numeric layer)** | 95th-pct DPS/HPS (Mythic AND Heroic — separate families, never mixed; Heroic added 2026-08-25 as the dense early-season series), M+ score, popularity % (Mythic) | top-end throughput + representation; difficulty is part of the metric name |
| **Murlok.io** | Avg M+ rating of each spec's top-50 players | "top-50 ceiling" — NOT popularity, NOT a tier |
| **Bloodmallet (SimC, tier MID1)** | Best-build DPS at 1/2/3/5/8/15 targets | powers ST/Cleave/AoE fight profiles (DPS only; Augmentation unsimmable) |
| **SimulationCraft nightly** | Best hero-variant Patchwerk DPS per DPS spec from the engine-official MID1_Raid report (daily) | pure ST, fixed profile — a sim baseline next to Bloodmallet, never a tier |
| ~~**SimulationCraft MID2 reference profiles** (`gearing/` only)~~ | **RETIRED 2026-08-18** — gearing-s2-scope Phase A removed the entire SimC reference pipeline from `gearing/`; guide-consensus ranking (Icy Veins + Wowhead + Method harvested stat priorities) replaced sim-derived weights, and the gear explorer itself was removed on 2026-10-28. The ADRs (`docs/adr-simc-*.md`) are history. | |
| **Robydoby PTR raid sheets** (Google Sheets, public CSV) | Per-spec 99th-pct raw DPS + HPS from curated WCL zone-54 testing parses, newest Venomous Abyss week (separate DPS & Healer sheets) | community-curated top-end percentile; DPS + healer specs; **best-effort — deliberately NOT in the refresh contract** (`required-sources.json`), so a volunteer sheet going quiet never reddens a night; **credit Robydoby with a visible link wherever used** (the sheets ask for it) |
| **WoWMeta** | `lowerBound` — the 95% CI lower bound of a spec's MEAN official Blizzard M+ rating across ALL logged players | population-wide MEAN, sample-size-penalised — **not a ceiling** (Murlok is the ceiling) and not popularity. Fetch the JSON API (`data.wowmeta.com`), never the HTML: the page is a stale prerender and its letters cluster on player count. |
| **Mythicstats** | Representation % in the top 2000 keys per weekly period | true meta-share (the axis Murlok's fixed-50 sample can't measure); ordinary HTML at `/period/latest`, following its current-period redirect |

Every metric gets a computed within-role **rank** (#n/of) at build time.

**Murlok and Mythicstats collection (2026-09-05):**
`src/fetch-stable-metrics.mjs` uses fixed ordinary public routes and tested parsers.
Murlok requires all 27 DPS, 7 healers and 6 tanks and uses the source's `<time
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

## 3 · Per-fight tiers → the Fight selector

**Archon per-encounter pages** — 9 raid bosses (throughput) + 8 dungeons (M+ score),
single-source by design (nobody else publishes per-fight tiers); always labeled Archon
in the UI, no consensus applies. Stored in `data/encounter-tiers.json`. The registry
pages behind this section (and survivability below) carry **`ancillary: true`** in
`sources.json` — they feed this file and drawer metrics, never the letter consensus, so
their `seasonVerified` no longer gates it (2026-08-19 audit, C1). The Fight selector is
**season-gated**: it hides while the file's `season` stamp trails `PHASES.liveSeason`.

## 4 · Survivability

**Archon raid survivability tier list** (S/A/B/C per spec) — the roster-cut axis;
shown in each drawer's Source ratings box.

## 5 · 12.1 PTR layer → build feed, outlook, PTR metrics
### ⚑ CYCLE CLOSED 2026-08-18 — this layer is now HISTORY + the live-tuning lane

12.1 launched 2026-08-18. The zone-54/56/52 series are frozen final receipts (their
contract rows were removed at the flip; the fetch recipes are retired in
`src/fetch-wcl.mjs` awaiting the 12.2 zone ids), and the dev-notes thread is closed.
What stays LIVE from this layer: the Wowhead RSS discovery lane, now watching for
**live 12.1.7 tuning** (12.1.7 is live inside Season 2 since 2026-12-01, after 12.1.5;
hotfix round-ups → `kind: "hotfix"` feed entries; each new one
records `realm: "live"`, while older live hotfixes rely on the kind default — the realm,
not the kind, decides where an entry is shown) and for the
future PTR announcements. **The 12.1.5 notes-only preview (2026-09-05 until the
12.1.5 launch) is retired**; a new notes thread never reopens the closed empirical or
forecast cycle automatically.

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
`check-official-notes.mjs` checks the ledger against a separate pre-agent artifact;
the heartbeat alerts when intake verification is more than 48 hours old.

| Source | Role |
|---|---|
| **Blizzard PTR dev-notes forum thread** (Linxy) | canonical per-build tuning notes; Discourse `.json` machine-readable; ~weekly; **new patch = new thread** |
| **Wowhead news RSS + datamined posts** | discovery (exact pubDates) + mirrors; Wowhead's per-spec 12.1 articles are also the source of the tracker's `ptr` writeups |
| **Icy Veins news** | secondary mirror (dates in slug) |
| **Warcraft Logs zone 54** (The Venomous Abyss) | Archived 12.1 PTR raid-testing scores from the closed cycle; always "(12.1 PTR …)"-labeled, never mixed into live baselines or refreshed as live S2 data |

## 6 · Community / qualitative → drawers only, never ratings

- **13 class Discords** (index: wowhead.com/discord-servers, verified 2026-07-01):
  Acherus (DK) · The Fel Hammer (DH) · Dreamgrove (Druid) · Wyrmrest Temple (Evoker) ·
  Trueshot Lodge (Hunter) · Altered Time (Mage) · Peak of Serenity (Monk) ·
  Hammer of Wrath (Paladin) · Warcraft Priests (Priest) · Ravenholdt (Rogue) ·
  Earthshrine (Shaman) · Council of the Black Harvest (Warlock) · Skyhold (Warrior).
  Since 2026-12-06 (owner decision, replacing "links only") the **`discord-scan` skill**
  reads them in Riley's own signed-in browser, locally, after a new PTR build or hotfix;
  never the nightly, an API or a bot. Three lanes only: the open cycle's writeups,
  takes from authors the server itself marks as experts (`discordMark` in
  community.json — Theorycrafter, Expert, a spec's Staff/Team, MVP, a spec veteran role),
  and **`data/known-bugs.json`** (dated, sourced, display-only bugs: a drawer section
  and a BUG row mark, never a letter). Distilled, never transcribed; a player the server
  does not mark is never named.
- **Verified creators** (1–2 per class, `data/community.json`) — guide authors and
  theorycrafters with dated Midnight content (Kalamazi, AutomaticJak, Azortharion,
  Tettles/Gamz, Bicepspump, Obli, …). The watch-creators skill pulls their video
  transcripts (yt-dlp) and distills **creator takes** into `data/creator-takes.json`:
  paraphrased, sentiment-tagged, timestamp-linked. Opinion ≠ tier data; 2+ independent
  creators required before calling anything "consensus".
- **General PTR-news creators** (`generalCreators` in `data/community.json` — e.g. izen):
  a cross-class news lane, deliberately NOT specialist take authorities. They feed two
  things: build/tuning **leads** (verified against the official forum before logging) and
  a separate **`metaNotes[]`** lane — per-spec season/meta OUTLOOK reads (which specs look
  strong/weak), cited + dated, rendered as a distinct "Meta outlook" drawer section.
  Validation firewalls it: a `metaNotes` author must be a `generalCreators` entry, so a
  generalist can never lend authority to the specialist `takes[]` / consensus layers.
- **Per-spec authority coverage**: every one of the 40 specs now has at least one named
  creator/authority, live-verified and spec-scoped. ~half are **transcribable** (real
  video/doc channels the pipeline pulls takes from — Reholy, VooDooSaurus, Publik,
  Clandon, Whispyr, LBNinja7, Obli, Kalamazi, …); the rest are **reference** (📖 —
  guide-byline / SimC-dev / Discord-only authorities like Archimtiros, Motoko, Saeldur,
  shown as "who to read" links, not transcribed).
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

Policy 2026-07-08: **pull every source fresh on every run** — no staleness gate and no
at-most-daily cap. The retry-with-backoff and inter-request sleeps below are kept purely
as reliability mechanics (so fetches succeed / avoid bot-blocks), not as pull limits.

- **Warcraft Logs**: sanctioned OAuth/GraphQL `dps` and `hps` collection works.
  The pre-agent `src/fetch-wcl.mjs` holds credentials and writes independently uploaded
  receipts; `check-wcl-metrics.mjs` checks exact numeric updates and retained data.
  [Reviewed supported recipe](docs/wcl-supported-collection.md): nine Mythic raid bosses
  (zone53, partition2 = 12.1.5 since the reviewed 2026-10-26 switch, difficulty5,size20; Kith'ix 3513 joined in that switch, world boss3379 excluded) and eight +10 dungeons
  (zone55,partition1,difficulty10,size5,API bracket9). Per-spec per-encounter medians use
  the first up to100 ranked **entries**, minimum10; repeated characters are possible.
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
  [access request](docs/archon-access-request-2026-09-05.md) is prepared for Riley to send.
- **Icy Veins tier lists**: GitHub's runners have drawn a Cloudflare 403 on all six pages
  since 2026-09-23, so the nightly records the source `blocked` and keeps the stored
  letters and dates. Every local run refreshes them from a home connection with curl and
  ordinary browser headers (Node's `fetch` gets the same 403 there, 2026-09-27). No proxy
  and no challenge solving.
- **Archon**: the runners draw its human-verification wall, so the nightly records the
  `archon-*` rows `blocked` and keeps the stored data and dates. Since the owner decisions
  of 2026-10-27, a local run with Claude in Chrome reads the six letter pages and the three
  Mythic rankings pages in the owner's own browser as ordinary page loads: letters, the
  Mythic and Heroic numbers, Popularity, M+ score and the survivability tiers, checked by
  `src/archon-capture.mjs` (local-run skill, browser lane). The first verification page
  ends the read; none is solved, waited out or reloaded past. Per-boss and per-dungeon
  pages stay out.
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
