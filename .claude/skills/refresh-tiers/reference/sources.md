# Refresh tiers: what each source does wrong

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when a source refuses, moves,
rebuilds its list, or shows a date that does not fit.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Gotchas (hard-won — trust these over intuition)

- **Archon outage retention (owner-confirmed 2026-09-05):** last verified in-season
  letters remain in consensus during failed fetches, with their original dates. An
  outage does not silently remove Archon; earlier three-source claims were wrong.
  In CI read `source-health/evidence.json` first. It checks ordinary representative
  raid/M+ routes and catches HTTP-200 verification pages; it does not certify every
  feed, season, page date, or any fresh observations. Never bypass a challenge or
  stamp dates from a diagnostic.

- **Archon raid pages carry THREE tierLists** (popularity/throughput/survivability).
  The default view groups by popularity — read the `metric: "throughput"` tierList.
  M+ pages use `metric: "score"`. Select by the `metric` name, never by position:
  popularity is the FIRST list and gave the same letter as throughput for only 15 of 40
  raid specs (2026-10-27), so a first-list read looks like an upstream rebuild rather than
  an error. A browser read goes through `src/archon-capture.mjs`: its snippet picks the
  list by name and its checker refuses any other (local-run skill, browser lane).
  Parse the `<script id="__NEXT_DATA__">` JSON from raw HTML; WebFetch's markdown
  conversion silently drops it.
  **Raid letters use Mythic throughput** from 2026-12-12 (consensus v7).
  Read the six unlabeled registry pages for letters. The three ancillary "Heroic
  rankings" pages supply Heroic numbers only. Use the same browser pass for the
  separate Mythic numbers, raid Popularity and survivability on the Mythic pages.
  Let `src/archon-capture.mjs` check the registered difficulty before merging.
- **Wowhead guide URLs move.** The tier lists live under
  `/guide/classes/tier-lists/{role}-rankings-{raids|mythic-plus}`; older URL shapes 404.
  Body is JS-rendered. **Transport, in this order — the r.jina.ai proxy is DEAD on
  `wowhead.com/guide/*` (IP-403 since 2026-08-03) and must not be tried first:** fetch with
  the FULL browser header set (a UA-only request is Cloudflare-403), then parse the embedded
  `WH.markup [tier-list=rows]` block out of the raw HTML. **Keep the WH.markup instruction** —
  it is the current working parse, and the zero-row incidents on record were parser-anchoring
  bugs, not transport drift, so "the parse is broken" is the wrong first conclusion.
  Wowhead's M+ DPS scale includes **A+**; role pages can have empty tiers.
- **Method's raid list URL is `/guides/tier-list/raiding`** (not `/raid`), and it may
  omit specs entirely (Vengeance DH was absent 2026-03) — omit, don't invent.
- ✅ **WoWMeta is NO LONGER a tier-list source — do not fetch it here** (retyped to
  `kind: "metrics"` 2026-07-31, owner-approved; recipe now lives in **refresh-metrics**).
  It was removed from the letter consensus because two defects made its letters unusable:
  (a) they are Ckmeans clusters of an undocumented "Popular Choice"/"Optimized Potential"
  toggle that defaults to **player count**, so they ranked representation rather than
  performance (hard rule 3) — Augmentation had the highest lb_ci of all 27 M+ DPS specs
  while sitting in B; and (b) the HTML transport served a stale S3 prerender
  (`dateModified 2026-03-23`) that committed data matched 27/27 against the live view's
  9/27 — 130 days old under a `2026-07-31` stamp (hard rule 1). The tracker now publishes
  its `lowerBound` as a NUMBER from the JSON API. **Consensus is four tier-list sources:
  Icy Veins, Method, Wowhead, Archon.**
- **A 200 is not freshness — check the page's OWN published date.** The wowmeta freeze
  went unnoticed for a week because every run fetched successfully, parsed 40/40 rows,
  logged "0 moves", and wrote today's date. The age check reads our own
  `snapshot`, so it cannot see this. Since August 2026 the heartbeat also checks the date a
  page prints about itself, where its requirement carries a `published` block
  (`method-published`, `icyveins-published`), but only from what was recorded. So for
  every tier source, read the date the page publishes about itself — JSON-LD
  `dateModified`, a "Last updated" string, Archon's `lastUpdated`, WoWMeta's
  "Last updated:" — and log it. If it disagrees with the transport you used, say so and
  do not stamp the snapshot with today. Archon's label is a page date, not a data date: it
  has moved without the data and stood still while the data moved (see "Lessons promoted
  from `log.md`" at the end of this file).
- **Transport can silently change the DATA, not just the delivery.** Direct-vs-proxy on
  wowmeta returns different datasets (March-23 prerender vs July-28 live), which is why
  the 07-17→07-24 "WoWMeta reclustering" entries (26/40, 24/40, 18/40, 28/40 moves) are
  **transport-induced view flips, not upstream movement** — they nonetheless fed
  consensus, the ▲▼ engine and `data/history/`, so the movement narrative for those
  dates is not trustworthy. Record which transport you used, every run.
- **`icyveins-ptr` returned for 12.2 on 2027-01-01** (owner decision 2026-12-25: a written Season 3
  list joins the forecast the day it appears, with its author named). Through 2026-12-31 its three
  pages still described Season 2, with the page date 2026-08-09. On 01-01 all three named "Patch 12.2 /
  Season 3" and the date 2026-12-20, so `register icyveins-ptr <dir>` added the reviewed entry
  (`preparedSources` in `src/tier-pages.mjs`) with 35 letters and five explicit nulls: Fire, Fury,
  Marksmanship, Holy Priest and Vengeance. `register` works once and now refuses. Every local run
  reads the list like this: `look <dir>` saves the three pages, says which season each ranks and
  prints the next commands, then `check`, `apply-ratings` and `stamp-sources` load the pages that
  pass. A page passes only when its heading names 12.2 or Season 3 and nothing else, and its page
  date is from this cycle (a new heading over the old letters is refused). A refused page keeps its
  stored letters and dates. The heartbeat warns after `nextSeasonList.maxAgeDays` without a read.
  Only the local run can read it, and it feeds the 12.2 M+ forecast, never the consensus. No other
  test-server list may be added this way: that is a reviewed edit.
- **The 12.1 `icyveins-ptr` — RETIRED at the 2026-08-18 flip** (history, kept for the next PTR
  cycle's source): it was the era-gated (`era: "ptr"`) M+-only PTR list, never in the
  consensus, feeding only the 12.1 forecast. At the flip it left the registry, the
  ratings and the contract; the live `icyveins` pages carry the S2 letters now. Rules
  that outlive it, for whichever source occupies the next-patch slot at 12.2: era-verify
  the OTHER way (the page must self-identify as the NEXT patch); `TBD` is a real
  upstream state written as explicit `null`, never omitted; a NEW band appearing
  upstream is an owner escalation (`scales.json` is CODEOWNERS-owned); and re-read
  `published` from the page every run — the published gate
  (docs/published-gate-scope.md) reds the night a carried-forward value contradicts it.
- **murlok-style numbers are NOT tiers.** Only the four LIVE tier-list sources feed
  consensus; era-gated lists are shown and feed the projection, never the mean.
- A new source first needs a scale in `data/scales.json` (check each tier round-trips
  through the consensus bands) and a registry entry — config only, no code.
- **One source rewriting much of its own list fails the per-source churn gate** (added
  2026-10-06, audit 2026-10-04 F2). `check-refresh --manifest` fails when a source+bracket
  changes more than `sourceChurn.maxChangedLetters` of its letters against HEAD, or more
  than `maxTwoStepChanges` of them by two or more places on its own scale (limits in
  `data/required-sources.json`). That is the whole-list parse-bug shape of the 2026-07-09
  Method shift, which the consensus anomaly gate cannot see. A bracket whose
  `seasonVerified` advanced this run is exempt. Otherwise check the parse first. If the
  outlet really rebuilt its list, leave the letters as verified and put the evidence in
  `anomalyAckProposal`: each `source:bracket` pair the gate named, the outlet's page URL,
  the page's own date and what changed, then the `source_churn_ack` value a human would
  re-run with (it waives only the pairs it names). Never pass `--churn-ack` yourself. If
  the parse is wrong, re-parse, or revert that source's letters and record `parse_error`.
  Never change `seasonVerified` to earn the exemption.
- **A page's `seasonVerified` only moves forward in a run** (added 2026-12-01, audit
  2026-10-04 F27). `check-refresh --manifest` fails with "season label regression" when a
  page's label is an earlier season than the committed registry records, or is missing
  where the registry had one. If a page reads as an OLDER season than its committed label
  (an outlet that previewed the next season and went back, or an earlier run that misread
  it), do not write the older label: leave the committed value, keep the letters as
  verified, record the source's row `partial` with the season the page shows, and say so
  in the run report. Only a person corrects a label backwards, by hand in a reviewed
  commit. Never delete a label. The gate takes no ack.
