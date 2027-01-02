---
name: refresh-tiers
description: Refresh the tracker's tier-list ratings from every tier-list source in data/sources.json (currently Icy Veins, Method, Wowhead, Archon). Use when the user says "refresh tiers", "update the tier lists", "pull new rankings", or when snapshot dates in data/sources.json look stale (tier lists move weekly-ish).
---

# Refresh tier-list ratings

Fetch the current Midnight tier lists live and merge them into `data/specs.json`.
**Never fill ratings from model memory** — Midnight postdates training cutoffs.

This file is the whole daily procedure. The long versions are below; open one only for its case:

| File | Open it when |
|---|---|
| [sources.md](reference/sources.md) | a source refuses, moves, rebuilds its list, or shows a date that does not fit |
| [parsing.md](reference/parsing.md) | a script refuses a page, or its markup changed |
| [steps.md](reference/steps.md) | an era or season case is not covered here |

## Where each source is read

Consensus is four tier-list sources: Icy Veins, Method, Wowhead and Archon. The registry
(`data/sources.json`) is the source of truth for the pages, not this table.

| Source | Local run | Nightly runner |
|---|---|---|
| Method | `node src/tier-pages.mjs fetch method <dir>` | the same |
| Icy Veins | `node src/tier-pages.mjs fetch icyveins <dir>` | the same; a 403 is expected: `blocked` |
| Icy Veins' Season 3 list (`icyveins-ptr`) | `node src/tier-pages.mjs look <dir>`, daily while the PTR is open, then the `check`, `apply-ratings` and `stamp-sources` commands it prints | never |
| Wowhead | the owner's browser (local-run, browser lane) | one curl per page with the full header set (`HEADERS` in `src/fetch-published.mjs`; a user agent alone is refused); a 202 or 403 without a `[tier-list=rows]` block is `blocked` |
| Archon | the owner's browser (local-run, browser lane) | read `source-health/evidence.json` first; a page counts only with `__NEXT_DATA__` in its raw HTML (WebFetch drops it), and a verification page is `blocked` |

- **Blocked means blocked.** Ordinary loads only: the first challenge ends that site's read for the
  run, and it is never solved, waited out, reloaded past or sent through a proxy. A diagnostic never
  stamps a date. The source keeps its last verified letters **with their original dates** and stays
  in the consensus.
- **A 2xx is not a page.** Decide on the ranking block, never on the status. Log the transport every
  run: another transport can serve other data, not just the same data another way.

## Procedure

1. Read `data/sources.json` for the pages of each `kind: "tier-list"` source. **Fetch each page
   inline, one source at a time.** Do NOT fan out subagents: the nightly runner disallows them.
2. **Era-verify every page**, from its title, h1 and ranking body: "Midnight", the season in
   `PHASES.liveSeason`, and Devourer Demon Hunter present in DPS (in the parsed rows: a text search
   misses it on Method). When they disagree the ranking BODY wins; site furniture (a PTR
   switcher, comments, a changelog, meta tags) is not evidence.
   Unverifiable → skip that page, never guess.
   - **Store what the page shows** as `seasonVerified`: `"s1"`, `"s2"` or `"s3"` (s3 is Eclipse,
     12.2). It decides whether the list counts, so a wrong label either averages in a stale list
     or silently shrinks the consensus. `ancillary` pages get it too; never add or remove that flag.
   - **The day a list moves to the next season, compare its byline with the page's `author`.** From
     then on the forecast leaves that person's own videos out. Another name goes in the report for a
     person; never change `author`.
   - **Except backwards.** A page that shows an OLDER season than its committed label changes
     nothing: keep that label and the stored letters, apply none of its rows, and record the row
     `partial` with the season the page shows.
   - **Except forwards while the list stands still.** A page that names the coming season while
     under a quarter of its letters changed keeps its old label ("When a gate stops the run").
   - **A patch inside the season does not change the season.** A live list retitled "12.1.7" that
     still ranks Season 2 stays `"s2"`. It counts from Blizzard's release date of that patch,
     whatever the page's wording or the tracker's chip says. Before that day it is a preview, even
     with no "PTR" in its title. A page that describes the next SEASON is a different case: record
     the season it shows.
   - **A preview, or a list labelled "<patch> PTR", is not a live ranking.** Never write its
     letters as live ones or take a date from it. If a registered URL serves only that, skip the
     page, stamp nothing and say so in the manifest row.
   - An era-gated source (`era: "ptr"`: `icyveins-ptr`, registered 2027-01-01) must verify the OTHER
     way, as the coming season; no option gets past that. `look` prints the commands that load it.
   - Record each page's OWN date in `published`: JSON-LD `dateModified`, then the in-body "Last
     updated" line, never the visible changelog. **A 200 is not freshness:** if that date
     does not fit what you fetched (an old prerender, a cached copy), say so and do not stamp today.
     In the nightly, compare it with `published-evidence/evidence.json`: a stored date that
     contradicts it fails the publish gate.
3. **Fetch and check the pages with the tested scripts; never write a parser in a run.**
   `node src/tier-pages.mjs check <icyveins|method> <dir> <ratings.json> <stamps.json>` reads the
   saved pages; `check wowhead <capture.json> <ratings.json> <stamps.json>` and
   `src/archon-capture.mjs` read the browser captures. Each writes the rows
   `[{class, spec, bracket: "raid"|"mplus", source, tier}]` and the dates of the pages that pass,
   and no others. A refused page keeps its stored letters and dates: report the reason the script
   prints. An option it names (`--season`, `--era-checked`, `--leaves-out`) is your claim after
   reading the page itself, never a way past the message. A page whose markup changed needs a
   reviewed fix to the script, with a test.
4. `node src/apply-ratings.mjs <file>` — refuses to write on unmatched rows. **Apply every Archon
   row each day, the unchanged ones included**: a new Archon letter counts only when the reads of
   two different days agree, and the second read is what confirms it. The command lists the
   letters it is holding. Never edit `pendingRatings` or force one through.
   A read of data Archon has not re-cut since the first confirms nothing, so apply it like any other.
5. `node src/stamp-sources.mjs <stamps.json>` writes each passed page's `snapshot`, `published` and
   `seasonVerified` to `data/sources.json`. A page that has moved keeps its stored URL: name the old
   and the new address in the report. Correcting it is a reviewed edit, and both gates refuse it here.
5b. **Outside the nightly: if this run changed ANY `seasonVerified` value, run
   `node src/freeze-season.mjs` BEFORE the verify below.** An outlet that moves ahead drops out of
   the consensus, and unless its final live-season letters are saved first, the page reports a
   registry change as spec movement. It needs full git history and normally prints "nothing to
   freeze". **In the nightly never run it:** the publish job does, and it refuses a night whose agent
   wrote `data/season-final.json`.
6. `npm run build && npm run test:quiet`. If any `data/` file changed this run, finish with
   `node src/snapshot.mjs`. **PREPEND** a line to `log.md` (date · sources refreshed · transport ·
   notable tier movements), newest first: a local run uses
   `node src/add-log-entry.mjs <dir>/refresh-tiers.md`. In the nightly, put these notes in
   `data/run-manifest.json` under `runNotes["refresh-tiers"]` instead (CLAUDE.md, "Run manifest"):
   the runner cannot write under `.claude/`, and publish copies them here. Prune the log only in a
   local or interactive run, after moving any lesson into a reference file.

## When a gate stops the run

- **Source churn** ("one source's own list"): one outlet changed more of its letters than
  `sourceChurn` in `data/required-sources.json` allows. **Check the parse first.** If it is wrong,
  re-parse, or revert that source's letters and record `parse_error`. If the outlet really rebuilt
  its list, keep the letters as verified and put the evidence in `anomalyAckProposal`: each
  `source:bracket` pair the gate named, the page URL, the page's own date, what changed, and the
  `source_churn_ack` value a person would use. Never pass `--churn-ack` yourself, and never change
  `seasonVerified` to earn the exemption a real season move gets.
- **Season label regression**: a page's label only moves forward. If a page now reads as an OLDER
  season than its committed label, leave the committed value and the stored letters, record the row
  `partial` with the season the page shows, and say so in the run report. Never delete a label.
  Only a person corrects one backwards, and there is no ack.
- **Season label advance**: a page names the coming season, but under a quarter of its letters
  changed. Do what the line says: put the committed label back, leave the letters as verified,
  record the row `partial` with the season the page shows, and say in the report that a person must
  look at the page. This is the gate's own order, not a way past it.

## Rules that were learned the hard way

Every one of these came back as HTTP 200 with a plausible list. The scripts apply them; you need
them to judge a refusal, a count or a surprising move.

- **Print the counts per page and reconcile them:** 27 DPS + 7 healer + 6 tank = **40** per source
  and bracket, with the number of NON-null letters and of unique specs beside them. Ratings
  upsert, so a page that parses short leaves old letters standing and no gate can see it.
- **Archon:** raid letters come from the Mythic **throughput** list, M+ letters from **score**,
  chosen by `metric` name, never by position (popularity is the first list). The three ancillary
  "Heroic rankings" pages feed Heroic numbers only. Specs come from the `icon` "Class-Spec" token.
- **Archon's `lastUpdated` is not its data date**, in either direction: compare parse counts. Its
  M+ pages are the `this-week` cut, so tank and healer lists swing early in the week.
- **Icy Veins:** a `TBD` row is a real state: write each of its specs as explicit `null`, never
  omit or guess. A letter that arrives later is an arrival, not a move.
- **Wowhead:** find the `[tier-list=rows]` block, never the `printHtml` call. Its M+ DPS scale has an
  **A+**, and a role page can have empty tiers.
- **Method** may leave a spec out of its raid list: omit it, never invent a letter. Its M+ page also
  carries dungeon-difficulty lists: only roster names count.
- **A spec listed twice on one page is held:** keep the stored letter, say so in the log, look again
  next run.
- **WoWMeta is not a tier list.** Its number belongs to refresh-metrics; Murlok-style numbers are
  not tiers either.
- A new source needs a scale in `data/scales.json` and a registry entry, both owner-reviewed. So
  does a new band an outlet starts to use.

A new lesson goes in the matching reference file with its date and case, and its rule here in one
line, both through a pull request.
