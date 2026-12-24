# Refresh metrics: Archon numbers in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when the capture checker
refuses a page, or when someone proposes per-boss survivability.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Archon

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

## On the runner

- **Archon on the runner: decide by body, not by status.** The M+ route answers HTTP 200
  with a human-verification page while the raid routes answer 403 (2026-09-19, 2026-10-03).
  `blocked` means `__NEXT_DATA__` is absent; a status-only check reads the wall as success.
  Never backfill an Archon family from another source.
