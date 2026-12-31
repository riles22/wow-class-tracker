# Refresh metrics: Murlok and Mythicstats in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when a receipt is
not a success, a spec was retired, or the collector itself needs a reviewed fix.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Murlok and Mythicstats

- **Murlok and Mythicstats now have deterministic collectors (2026-09-05).** Nightly
  CI runs `node src/fetch-stable-metrics.mjs` before the agent and uploads a separate
  trusted artifact containing `metrics-fetch/evidence.json` plus `updates.json`.
  LOCAL runs execute that same command first. Review the receipts, then merge ONLY
  `node src/apply-metrics.mjs metrics-fetch/updates.json`; do not reimplement either
  parser in an agent or hand-write rows. `node src/check-stable-metrics.mjs` checks the
  merged data against the trusted receipts and Git HEAD. A failed/partial provider
  must stay unchanged; successful rows must match exactly. The source receipts'
  `status: success` means the complete parse succeeded, not that its source date is
  today's date: the existing manifest freshness rules still decide success/partial.
  The parser fixtures and regression tests live under `test/fixtures/stable-metrics`
  and `test/stable-metrics.test.mjs`; changed upstream markup needs a reviewed parser
  fix plus fixtures, never an ad-hoc bypass of the receipt checker.
- **Murlok** spec rankings, `https://murlok.io/rankings/specs/{dps,healer,tank}/m+` since its v4
  redesign of 2026-12-27; the old `/meta/...` pages answer 404 (plain GET; **r.jina.ai does NOT work
  on murlok**):
  "Top-50 avg M+ rating (ceiling)" is the avg rating of each spec's own top-50
  players, NOT popularity; keep "(ceiling)" in the name. The script validates all
  **27 DPS / 7 healer / 6 tank** rows, contiguous ranks, matching href/labels, and
  current-season page titles. Attribute order is irrelevant: the top-ranked link may
  put `href` before `class`. `asOf` is the source's **`<time datetime>` date**;
  rendered "Updated N hours ago" can be stale. Same-date value changes are merged
  with that unchanged source date, without assigning a sample size the page omits.
  The parser reads only the page's one `<main>`, because the news column beside it has dates and links
  of its own, and refuses the page if it stops describing an average of up to 50 players.
  · **What v4 says the number is:** "the average rating of up to 50 top-ranked active characters",
    "adjusted to account for smaller sample sizes". Checked on 2026-12-30 against ten specs' own
    player lists: with a full 50 the score is their plain mean, rounded down, so it is the same
    series as before. A spec with fewer than 50 ranked players, likely in a new season's first
    days, carries Murlok's adjustment, which it does not explain.
  · Scores fell between the last v3 read (12-26) and the first v4 one (12-30): 31 of 40 did, by
    24 at their median and 112 at most; over all 40 the median change was -12. From 11-21 to 12-26
    that all-40 figure was below zero between two reads only once, at -1.
    Inactive players leaving the lists would explain it; that is not confirmed. All 40 rows land
    together, so ranks within a role still compare like with like.
- **Mythicstats** (mythicstats.com): per-spec representation % in the top 2000 keys per
  weekly period — metric name "Top-2000 keys representation", unit "%". **Server-rendered:
  fetch `https://mythicstats.com/period/latest` directly — r.jina.ai is Cloudflare-403 on
  this host** (the old "JS-heavy, fetch via r.jina.ai" line here was stale), and the site
  root has no data table. Note the period id in the refresh log. If `/period/latest`
  redirects to a period that 404s, the deterministic collector records **pending** and
  preserves the entire prior series until the next retry. An older period must not be
  given today's date to make that half-landed weekly roll look fresh.
  · **Bound the parse to the "Spec representation in top keys" section**, ending at the next
    `## ` heading or the enclosing `<section>`. Scanning the whole page for the spec-image
    pattern yields **59** rows, because the "Classes and specs" block and the per-dungeon
    sections repeat it — you then merge the wrong chart under the right series name.
  · **The column is the representation SHARE and the whole series sums to ≈100%** (role
    subtotals ≈ 30/30/20/20). The site's `/meta` widget serves a per-key-PRESENCE figure
    instead — measured 7–10× the historical series (max 87 against ~12) with 16 exact zeros.
    Sum the ingest and the role subtotals before merging; that sum is the ONLY thing telling
    the two columns apart under one metric name.
  · **Labels are lowercase-hyphenated per class and the value is a BARE number** —
    `devourer demon-hunter`, `unholy death-knight`. Normalise `[-\s]+` on both sides or 7
    rows silently drop, and allow `\s*` around the number: a whitespace-strict regex returns
    **0 specs** and would zero the roster. The bar's `height: NN.NNNN%` style PRECEDES the
    value, so a "first percentage in the block" regex reads the bar height instead.
  · **Dates and genuine absences:** current pages publish no update timestamp. The
    receipt records `sourceAsOf: null` and `dateBasis: observed-undated-source` rather
    than inventing a publication date. Changed/new observations use the fetch date;
    identical values keep their existing `asOf` when it is on or after `PHASES.liveSince`,
    and take the fetch date when it is older (audit 2026-12-21, B1). If a source-owned update timestamp
    or Last-Modified date becomes available, it is preserved. Missing chart specs get no fabricated zero,
    and no stored share is carried into a period that did not print it. **Owner decision
    (owner, 2026-09-25): "Show those specs as blank."** An omitted spec whose stored share
    is at most `MYTHICSTATS_RETIRE_MAX_SHARE` (0.5 percentage points, defined once in
    `src/fetch-stable-metrics.mjs`), a stored 0 included, is RETIRED: the collector lists
    it under `updates.retire` and `receipt.retiredSpecs`, `apply-metrics.mjs` removes that
    one row, and the rest of the period lands. The drawer then lists no Mythicstats line
    for that spec and Compare all shows "—" (its tooltip still says "pending fetch"). An omitted stored
    share ABOVE the bound still holds the whole provider for review (`partial`, 0 rows),
    exactly as the 2026-09-05 rule did for every nonzero share. `apply-metrics.mjs` accepts
    `retire` for the Mythicstats representation series only and refuses a stored share
    above the bound; `check-stable-metrics.mjs` re-derives the required set from Git HEAD
    and accepts exactly that set, never a zero written in its place and never any other spec.
    Report retired specs in the run log. A retired spec returns by itself when a later
    period prints it again.

## Lessons from the 2026-12-08 prune

- **Mythicstats: the first receipt of a new weekly period is often `invalid`** ("top-2000
  population could not be verified", 0 rows). Seen on periods 1081, 1083, 1085, 1087, 1088,
  1090, 1091 and 1092, each clearing within a night or two with no action. Record
  `parse_error`, leave the series and its registry page alone, and write no parser in the
  agent. Ask for a reviewed parser look only if the same period stays invalid for several
  nights. (A `pending` 404 is the other weekly-roll shape and is `unreachable`.)
- **Mythicstats: a printed 0 is a real row.** A spec retired earlier lands again when a
  period prints it, even at 0 (Frost Mage, 2026-09-27), so the row count can rise after a
  retirement. An omitted spec with no stored row is neither retired nor held. The shares
  sit under `minValueMagnitude` (100), so the value-move gate never applies to this series.
- **Murlok `invalid` with "Source date regressed"** (2026-10-02, 2026-10-15): a role page
  served a `<time datetime>` older than the stored `asOf`. The collector lands 0 rows.
  Record `parse_error`, merge nothing, never stamp the fetch date, and leave Murlok's
  registry pages untouched. It cleared by itself the next night both times.
