# Refresh tiers: parser traps, with the runs they cost

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when `src/tier-pages.mjs`
or `src/archon-capture.mjs` refuses a page, or before changing either script.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

### Parser traps promoted from `log.md` (2026-08-15 context audit)

Every rule below was learned by a run getting it wrong, and each one produced HTTP 200
with plausible-looking output. They lived only in run-log prose until the log outgrew the
Read tool and had to be pruned; they are here because losing them risks fabricated
letters, not just a wasted run.

**Since 2026-12-24 `src/tier-pages.mjs` applies the Icy Veins, Wowhead and Method parsing
rules below and refuses a page that breaks one.** They stay here as the reasons, for when a
page is refused or its markup changes.

- **Print per-page row counts every run and reconcile them against the roster shape** —
  27 DPS + 7 healer + 6 tank = **40** per source-bracket (a 40/40 source only LOOKS partial
  next to the DPS page). Nothing mechanical catches a per-page shortfall: ratings UPSERT, so
  a page that parses zero rows leaves the previous letters standing, the stored count never
  drops, and both `required-sources`' row floor and `maxRowDropPct` stay green on a run that
  fetched nothing. Every silent parser failure on record returned HTTP 200 and surfaced ONLY
  because a count was printed — the Wowhead decoy `printHtml` (33/40 raid, 2026-08-01), the
  Method `findall` that ate the last tier block (29 rows of 39, all ten C-tier specs gone,
  0 "unmatched" reported, 08-04), the double-space era check (74/80, 07-27), the missing
  open paren (26/27, 07-30).
- **Wowhead: unescape first, then find the block — never anchor on the `printHtml` call.**
  Inside the `WH.markup` payload the BBCode is JSON-escaped (closing tags read
  `[\/tier-label]`), so a literal search for `[tier-list]` finds *nothing* and the page looks
  like it changed shape when it has not (2026-07-31). Unescape `\/` → `/` across the whole
  document, then search it for `[tier-list=rows] … [/tier-list]`. Anchoring on
  `WH.markup.printHtml(` is what produced the zero-row incidents the transport bullet above
  alludes to: the raid-HEALER page carries **two** such calls and the first is a 1.2 KB
  decoy, which returned 0 rows for that page while the other five parsed fine (2026-08-01).
  Also **match the tier label with tolerant whitespace** — Wowhead writes
  `[tier-label bg=q3]B [/tier-label]` with a trailing space inside the tag, and a strict
  regex mis-mapped 16 B-tier M+ DPS specs up to A before a cross-check caught it (07-20).
  If the prose `N. Spec Class (X Tier)` list is ever used as a fallback it is typo-ridden:
  normalise `X-Tier` → `X Tier` and match `[SABCDF]\+?` (a `[+-]?` pattern invented 13
  phantom `S-`/`A-`/`B-` moves, 07-30 / 08-02) and tolerate a missing `\(?`.
- **Icy Veins transport: curl from a home connection.** GitHub's runners have drawn a
  Cloudflare 403 ("Attention Required!", about 5.5 KB, no `tier-list-entry`) on all six
  pages since 2026-09-23, so the nightly records the row `blocked` and changes nothing, and
  every local run does the refresh (local-run skill, Scope). From home, curl with a browser
  user agent plus `Accept` and `Accept-Language` returns 200, while Node's `fetch` with the
  same headers still gets the 403, so the block keys on the client as well as the IP
  (2026-09-27). No proxy and no challenge solving. Count `tier-list-entry` in each body
  before parsing: a 403 page is not an empty list.
- **Wowhead and Archon transport: the owner's browser** (owner decision 2026-10-27). The
  runners draw Wowhead's AWS WAF challenge and Archon's human-verification page, while
  the owner's Brave loads both as ordinary pages, so a local run reads them through
  Claude in Chrome (local-run skill, browser lane). Same parse, same merge, same gates.
  Ordinary loads only: the first challenge ends that site's read, and it is never solved,
  waited out or reloaded past. Log the transport, as "Transport can silently change the
  DATA" requires of every run.
- **Icy Veins: take the FIRST `alt=` after each `class="tier-list-entry"`, and look the
  `"Spec Class"` string up WHOLE.** The first-alt rule is what excludes the spell-icon alts
  inside the expandable details blocks without needing an allow-list (2026-07-31). Splitting
  the alt positionally is the other half: at the LAST space `"Vengeance Demon Hunter"` yields
  class `Hunter` (2026-08-02). It cannot mislabel a spec — measured against the current
  roster the six two-word-class specs (Death Knight, Demon Hunter) go UNMATCHED and step 4
  refuses the whole file — so a positional split costs a run, not the truth. Wowhead's
  `[spec-badge=<spec>-<class>]` kebab slug (`vengeance-demon-hunter`) sidesteps the question.
- **Archon: resolve every entry from its `icon` "Class-Spec" token, never the display name**,
  and note `tiers[].entries` is a list **of lists**. Archon writes display names as
  `"BeastMastery Hunter"` / `"Blood DeathKnight"`, which match no roster entry; the icon reads
  `"DemonHunter-Devourer"` (2026-07-26 / 08-01). *(Corrected 2026-10-06: this bullet said
  Archon still described S1 and its S2 pages had yet to land. All six letter pages were
  verified `s2` by 2026-08-25, and Archon has fed the live consensus since, its last
  verified letters retained through the wall (outage bullet above). A first read after
  weeks behind the wall may move many letters at once: check the parse, then follow the
  per-source churn gate bullet.)*
- **Method's M+ page carries more than one tierlist and the extras are dungeon-difficulty
  blocks.** Reject by ROSTER MATCH — the eight dungeon names and the site logos simply fail
  to map — never by position: "take the first" and "take container[2]" are both on record and
  neither survives a page rebuild (2026-07-24 / 07-30 / 08-15).
- **Era-verify from the page's own title, changelog and ranking body — never a substring
  count, and never an exact-spacing literal.** The raid-HEALER page once titled itself
  "Midnight  Season 1" with a DOUBLE space, and a strict `/Midnight Season 1/` check silently
  dropped that page (74 rows instead of 80, 2026-07-27). Recorded false positives on the
  other side: editorial `[-- Season 2 --]` markers in Wowhead's markup and Icy Veins changelog
  rows for Dragonflight / TWW. Step 2 records what a misread costs. When they disagree, the
  ranking BODY wins over the title and the meta tags: the Icy Veins raid-healer page has kept
  the title "(Patch 12.0.7 / Midnight)" since at least 2026-08-28, and since 2026-09-13 both
  Method pages' `og:description` / `twitter:description` have named "The War Within Season
  3", while each of those bodies ranks Midnight Season 2.

### Lessons promoted from `log.md` (2026-10-06 prune)

The 2026-10-06 prune dropped the entries that carried these. As in the section above, each
one came from a run that got it wrong at HTTP 200.

- **Icy Veins: the tier letter is the first `<td>` of each row, and no class names it.** Each
  page has one `<table class="tier-list">`, and each `<tr>` is `<td>S</td><td>…entries…</td>`.
  A selector keyed on a `tier-list-tier-label` class found all 80 specs and returned every
  letter null (2026-09-12): the row count was perfect and the data was not. Print each page's
  count of NON-null letters beside its row count; the only legitimate null is a TBD row
  (below). Specs still come from the first-`alt` rule above.
- **Icy Veins: strip every `<style>…</style>` block before looking for the table, and assert
  exactly one `<table class="tier-list">` per page.** Cutting the document at the LAST
  `</style>` works on five pages and not on raid-healer, where a `</style>` sits at byte
  215,504 and the table at 152,329: 0 rows at HTTP 200 (2026-09-08). Ratings upsert, so the
  stored healer letters would have stood and every row gate stayed green; only the printed
  count caught it. It is the Wowhead `printHtml` decoy again in another form.
- **Icy Veins: a live list can carry a `TBD` row.** It is a literal `<tr><td>TBD</td>` row
  (Windwalker Monk and Frost Death Knight on the M+ DPS page in late August 2026, both rated
  on 2026-08-31). Write each spec in it as explicit `null`; never omit it and never guess. The
  parse then reads 80 while the RATED count that `required-sources` checks reads 78, and that
  gap is expected. A later letter for one of those specs is an arrival (null → letter), not a
  move.
- **Read a scale's `tiers` as the array it is: `new Set(scales.scales.<id>.tiers)`.**
  `Object.keys` on it gives `"0".."6"`, so every real letter fails the membership test and all
  six healthy Icy Veins pages parse 0 rows (2026-09-17), which looks exactly like an upstream
  rebuild until the printed count says otherwise.
- **Archon's `lastUpdated` is not its data date, in either direction.** On 2026-08-12 it
  advanced on all six aggregate pages while every parse count held; on 2026-08-16 it stayed
  pinned while every raid number moved, and five letters with them. The parse counts are the
  re-cut detector: compare them with the stored counts before calling a night "no change".
- **`published`: JSON-LD `dateModified` first, then the in-body "Last updated" line, never the
  visible changelog.** `resolvePage` in `src/fetch-published.mjs` applies that order. The Icy
  Veins raid-tank page has no in-body line and its changelog tops out at "08 Aug. 2026", so a
  changelog read gives 2026-08-08 and looks right; `dateModified` said 2026-08-29
  (2026-09-04). Check the stored value against the pre-agent published-evidence artifact: one
  that contradicts it reds the publish gate.
- **Method: rows come from `div.tier__tier`, the letter from its `tier__title`, and the specs
  from `tier__entries`, each named only in a `data-original-title` attribute (looked up
  WHOLE).** So a text search of the tag-stripped page reports Devourer missing from a list
  that ranks it (2026-09-04). Confirm Devourer from the parsed rows; a failed text search is
  not an era failure.
- **Prune this skill's log only in a local or interactive run** (2026-09-04). A nightly's
  `SKILL.md` edits are never published (the publish job stages `data/`, `dist/` and the skill
  logs), so a nightly prune can delete a lesson but cannot move it here. The log's header says
  the same.

### Lessons promoted from `log.md` (2026-12-09 prune)

The 2026-12-09 prune dropped the entries from 2026-09-18 to 2026-12-01. These lived only
there. As above, each came from a run that could have recorded something false at HTTP 200.

- **Wowhead's pages name other patches and seasons in site furniture, and none of it is the
  ranking's era.** Every live tier page carries the site's PTR switcher, a "View the <patch>
  PTR version of this page" link to a separate `/ptr-2/` page, with the version list in the
  page's JSON. So "12.1.5 PTR" sat on all six live pages from 2026-09-27 on, beside "Season
  1" in retrospective prose and "Season 3" in user comments, while the title, h1 and ranking
  block named Midnight Season 2. Take the era from those, as the era-verify bullet above says.
  A "<patch> PTR" string elsewhere on the page does not make it the preview that step 2 skips;
  expect the switcher to name whichever patch is on the PTR.
- **A spec listed twice on one page is held, not merged.** `apply-ratings.mjs` does not check
  for duplicates: two rows for one spec, bracket and source both apply and the later one wins,
  so the stored letter would depend on row order. From 2026-10-20 to 10-26 Icy Veins' M+ DPS
  page listed Subtlety Rogue in both S+ and A+ with identical commentary (28 entries, 27
  specs). Each run left that spec out of its ratings file, kept the stored letter, said so in
  the log and looked again next run, until the page listed it once (10-27). Print the count of
  unique specs beside the entry count. Archon's checker already refuses a spec listed twice.
- **Wowhead's AWS WAF challenge is an HTTP 202, and it walls a home connection too.** Since
  2026-10-13 a script request for the six tier pages gets a 202 with a 2 KB JavaScript
  challenge (`gokuProps`, `awsWafCookieDomainList`) and no `[tier-list=rows]` block; a home
  curl drew the same on 10-14, while Wowhead news and RSS on the same host still answer 200. A
  2xx is not a page: decide on the block, never on the status, and stamp nothing. The curl
  recipe above is what the nightly attempts; the letters come from the browser lane.
- **For an in-season patch, Blizzard's release date decides when a retitled list is live, not
  the page's wording and not the tracker's chip.** On 2026-10-12, a day before 12.1.5 shipped,
  Icy Veins retitled all six pages "(12.1.5)" with changelog lines "Updated for Patch 12.1.5"
  and no "PTR" anywhere. That run held the nine changed letters and stamped nothing; the 10-14
  run re-read the pages and took them, because the patch had gone live on 10-13, although
  `PHASES.livePatch` still read null (a display label that gates no letters). A page that
  describes the next SEASON is a different case: record the season it shows (step 2).
- **Archon's registered M+ pages are the `this-week` cut** (the URLs end in `/this-week`), and
  early in a week the tank and healer lists move hard on few runs. On 2026-11-17, a Tuesday,
  the M+ tank list read S 2 / A 4 with B and C empty, three tanks up two steps from C; on 11-18
  it read S 2 / B 4, and on 11-21 S 1 / A 1 / C 4. Look at the weekday before reading such an
  M+ churn line as a parse fault; the checker and the churn gate apply as always. (The
  registry's methodology text says "14-day rolling window", which these URLs do not obviously
  match. That is unresolved, so do not rely on either reading.)
- **If a Wowhead page yields more than one `[tier-list=rows]` block, take the one with the
  most roster `[spec-badge=]` entries and print how many blocks there were.** That is the rule
  every nightly used from 2026-09-18 to 10-12, and it keeps the raid-healer decoy from winning
  by position. The runs on record found one block per page.
