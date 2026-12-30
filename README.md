# Spec Tracker

[WoW Spec Tracker](https://wowspectracker.com/) compares all 40 **World of Warcraft:
Midnight** specs in raids and Mythic+. The live rankings cover **Season 2, patch 12.1.7
“Echoes of the Worldcore”**. A separate forecast tracks **12.2 “Eclipse”** for Season 3
as evidence arrives on the public test realm (PTR).

[![Deploy](https://github.com/riles22/wow-class-tracker/actions/workflows/deploy.yml/badge.svg)](https://github.com/riles22/wow-class-tracker/actions/workflows/deploy.yml)

Made by **[riles22](https://github.com/riles22)**. A personal project — if you fork, share, or repost it, please keep the credit.

[More WoW tools](https://github.com/riles22#world-of-warcraft)

## What it shows

- **Consensus tiers** average the available grades from Icy Veins, Method, Wowhead
  and Archon on a 0–100 scale. Every site's own raid and Mythic+ letter stands
  beside the average, with its list's date. Select **Leave out outdated lists** to
  recalculate the live view. The published grades, history and forecast stay unchanged.
- **One patch switch** — during a PTR cycle, switch between the live rankings and
  the forecast for the next patch. A second switch picks raid, Mythic+ or both.
- **Performance data** includes Warcraft Logs leaderboard medians (DPS/HPS),
  Archon 95th-percentile throughput and M+ score, Murlok top-50 ratings and
  Bloodmallet fight profiles. These numbers stay separate from consensus grades.
- **Patch history** separates live hotfixes and tuning from launch notes and PTR
  development history. Each spec also shows its live tier-set bonuses.
- **12.2 forecast** starts each spec at the average for its role and moves it with
  the evidence so far: next-season tier lists, PTR tests, creators who compare
  classes, class specialists and today's top-key ratings. The rankings show today's
  letter beside each estimate, say how much evidence is behind it, and list who else
  has ranked the patch. Each spec's card shows the estimate as a sum. Full details and
  Compare all give the chance that the spec ends up S or A.
  [Forecast rules](SOURCES.md#forecast) explain which inputs can move a grade.
- **[Forecast report card](https://wowspectracker.com/forecast-report.html)** compares
  the frozen 12.1 forecast with other predictions against settled Season 2 grades.
  See the [December review](docs/forecast-review-2026-12-12.md) for the results
  and the [12.2 plan](docs/122-ptr-cycle-runbook.md) for the next freeze.
- **History and comparisons** — follow consensus and forecast scores over time in
  each spec drawer. Spec and role pages show score changes and link to the closest
  rated alternative in the same role.
- **Watchlist and sharing** — star specs in your browser, pin up to three side by
  side and share a comparison link. Your stars stay private.
- **Movement** — arrows in the consensus rankings and the What changed box show
  changes across snapshots. Biggest movers lists
  the specs whose forecast letter changes because of evidence from the coming patch.
- **Past seasons** — the [Season 1 archive](https://wowspectracker.com/s1.html)
  preserves that season's final standings.
- **The Ladder** ranks specs within a role by one metric at a time.
  **Compare all** opens on the same specs in the same order as the main table and
  adds metric ranks, sims and the forecast's inputs. A dot (`·`) marks an inapplicable metric and a dash (`—`) marks missing data.
- **Community** — find dated creator opinions, class Discords and known spec bugs.
  Eligible opinions can inform the forecast. They never count as live tier lists.

Every row opens a short card with each site's letter, and Full details holds the rest.

## Quick start (development)

Use **Node 20+**. The build and core tests need no package installation. Tests
that require Playwright skip when it is absent. [CI](.github/workflows/ci.yml)
runs browser checks separately.

```sh
npm run validate     # check source data
npm run build        # generate the site in dist/
npm run test:quiet   # tests and build smoke test, with named skips
npm run serve        # preview at http://localhost:8317
```

## How it works

[`src/build.mjs`](src/build.mjs) inlines the
[forecast and source disclosures](src/tracker-disclosures.js) into
`src/template.html` before inserting data and hashing the script. The
self-contained `dist/index.html` works offline. The build also generates spec
and role pages, the forecast report, season archives and a sitemap.
Edit files in `data/` or `src/` and rebuild.

- `data/specs.json` — the 40-spec roster (Midnight-era, includes Demon Hunter · Devourer)
  with per-source ratings, metrics, fight profiles, PTR writeups, tier sets, playstyle, and
  Dummy Dome data
- `data/sources.json` — source registry (tier lists, metrics sources, the PTR notes feed)
- `data/scales.json` — each source's tier scale mapped onto the shared 0–100 axis that
  produces the consensus
- `data/ptr-builds.json` — dated PTR builds, tuning, hotfixes and launch notes.
  Each new entry identifies its realm, and PTR entries also identify the patch.
- `data/history/`, `data/forecasts/` and `data/predictions/` — snapshots, frozen
  forecasts and comparison records
- `data/creator-takes.json` — the cited creator-take layer
- `data/community.json` — class Discords, verified creators and their areas of expertise

Consensus, movement, fight-profile labels, and the Dummy Dome composite are all computed at
build time — never hand-written.

## Auto-updating

Start with the [daily checklist](CLAUDE.md#daily-checklist) and
[source inventory](SOURCES.md). Only verified observations can update game data.
When a read fails, keep the prior values and dates or leave missing data blank.

- The [nightly workflow](.github/workflows/nightly.yml) separates collection,
  agent edits and publication. The agent has read-only repository access.
  The publish job verifies receipts and the run manifest, runs tests and builds
  the site before pushing approved paths. Site changes trigger a Pages deployment.
- The [desktop refresh](.claude/skills/local-run/SKILL.md) checks sources that
  need local access. The nightly digest includes desktop changes.
- The [freshness workflow](.github/workflows/freshness.yml) checks nightly and
  desktop publications independently and tracks overdue sources in one alert issue.

## Data sources

Tier and performance data comes from publishers including [Icy Veins](https://www.icy-veins.com/),
[Method](https://www.method.gg/), [Wowhead](https://www.wowhead.com/),
[Archon](https://www.archon.gg/wow), [Warcraft Logs](https://www.warcraftlogs.com/),
[Murlok.io](https://murlok.io/), and [Bloodmallet](https://bloodmallet.com/).

Creator opinions are summarized, dated and linked to their authors. The tracker
does not republish full transcripts.

## License

The build scripts, template and workflows are [MIT-licensed](LICENSE). Tier ratings,
log medians, simulations and creator opinions remain under the terms of the publishers
and authors credited above and in [the source inventory](SOURCES.md). The typefaces (Cinzel,
Inter and JetBrains Mono) are under the SIL Open Font License, with each license beside its
font in `src/assets/fonts/`.
