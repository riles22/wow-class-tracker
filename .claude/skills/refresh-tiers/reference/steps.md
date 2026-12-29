# Refresh tiers: the steps in full, with their reasons

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when an era or
season case is not covered by SKILL.md, or before changing a step.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Procedure

1. Read `data/sources.json` for the pages of each `kind: "tier-list"` source
   (currently icyveins, method, wowhead, archon — the registry is the source
   of truth, not this list). **Fetch each page inline, one source at a time.** Do NOT fan
   out subagents: the nightly runner passes `--disallowedTools "Agent,Task"`, so the call
   fails, and backgrounding slow work to "wait" for it was the root cause of the
   2026-07-15→17 lost nights. Era-verify as you go (step 2).
2. Era-verify every page: "Midnight", the CURRENT live season per `PHASES.liveSeason`
   (S2 / 12.1 since the 2026-08-18 flip — the 12.0.x cue this line carried until
   2026-08-19 was one season stale), and Devourer DH present in DPS
   — and STORE the observation: write `seasonVerified` on the page entry in
   sources.json: whichever season the page actually described, `"s1"`, `"s2"` or `"s3"` (the
   ids in `PHASES.seasonOrder`; s3 is Eclipse, 12.2). This is not bookkeeping:
   `consensusFor` drops a source from a bracket's consensus when its page's season does
   not match the current live season (PHASES.liveSeason, normalize.mjs) — the DECISION-1
   transition rule. Mis-recording it either keeps a stale list averaged in or silently
   shrinks the consensus. Pages flagged `ancillary: true` (Archon's survivability and
   Heroic-rankings pages) still get `seasonVerified` written for the record, but they no longer
   gate the letter consensus (2026-08-19 audit, C1) — never add or remove that flag in a
   run; it is Gate-0 registry structure.
   lists. Unverifiable → skip that source, never guess.
   **A patch inside the season does not change the season** (added 2026-09-25, for
   12.1.5; 12.1.7, live since 2026-12-01, is the same case). A live list retitled "12.1.5"
   or "12.1.7" (or "Patch 12.1.7") that still ranks Season 2 records `seasonVerified: "s2"`,
   exactly as its "12.1" title did — `PHASES.liveSeason` does not move for a mid-season
   patch, and reading the new number as a new season would drop the outlet from the
   consensus. A list labelled **"<patch> PTR"** (or any pre-launch preview of the next
   in-season patch) is not a live ranking: never write its letters as that source's live
   ratings, and never take `snapshot` or `published` from it. If a registered URL serves only
   such a preview, that page is unverifiable for this run: skip it and give the reason in the
   manifest row.
   **Except any era-gated source** (`era: "ptr"` in the registry: `icyveins-ptr`, from the day
   its Season 3 list appears; `sources.md` says how): such a source must era-verify the OTHER
   way, as the NEXT patch, and a page reading the current season is the wrong page for it.
   `src/tier-pages.mjs` holds to that, whatever option is given. Record each page's OWN date in `published`
   (JSON-LD `dateModified`, or the in-body "Last UPDATED" line) as well as `snapshot`.
3. **Fetch and check the pages with the tested scripts; never write a parser in a run**
   (2026-12-24). `node src/tier-pages.mjs fetch <icyveins|method> <dir>` saves the
   registered pages, and `check <icyveins|method> <dir> <ratings.json> <stamps.json>` reads
   them. Wowhead and Archon come from the owner's browser (local-run, browser lane):
   `check wowhead <capture.json> <ratings.json> <stamps.json>` and `src/archon-capture.mjs`
   read those captures. Each writes rows
   `[{class, spec, bracket: "raid"|"mplus", source, tier}]` in the EXACT class/spec names of
   `data/specs.json`, and the pages' dates, for the pages that pass and no others. A refused
   page keeps its stored letters and dates: report the reason the script prints. An option
   it names (`--season`, `--era-checked`, `--leaves-out`) is your claim after reading the
   page itself, never a way past the message. The notes below say what each check is for. A
   page whose markup changed needs a reviewed fix to the script, with a test.
4. `node src/apply-ratings.mjs <file>` — refuses to write on unmatched rows. **Apply every Archon
   row each day, the unchanged ones included**: a new Archon letter counts only when the reads of two
   different days agree (`consensus.twoReadSources`), and the second read is what confirms it. The
   command lists the letters it is holding. Never edit `pendingRatings` or force one through.
   The second read must also be of new data. On 2026-12-28 a run started by hand read the same,
   un-recut pages again nine hours after the morning run, past midnight UTC, and left its letters out
   by hand to keep them from confirming themselves. The checker now writes a `cut` on each letter
   row, a hash of its page's values and parse counts, and a waiting letter keeps the one it was first
   seen in. Archon's `lastUpdated` cannot do this job: it is a page date and moves without new data.
5. `node src/stamp-sources.mjs <stamps.json>` writes each passed page's `snapshot`,
   `published` and `seasonVerified` to `data/sources.json`. A moved URL is a reviewed edit: Gate 0
   has refused one since it was written, and `gates:local` does since 2026-12-26.
5b. **If this run changed ANY `seasonVerified` value, run `node src/freeze-season.mjs`
   BEFORE the verify below** (audit 2026-08-14 — this step was missing entirely, which is
   how a standalone tier refresh could publish phantom movement). Step 4's era-verify is the
   only thing in the project that writes `seasonVerified`, so this skill is exactly where a
   season flip is first observed. The moment an outlet moves ahead it drops out of
   `consensusFor`, and unless its final live-season letters are lifted into
   `data/season-final.json` first, the mean recomposes and the ▲▼ engine narrates a registry
   decision as spec movement — 16 cells the night Wowhead flipped, the largest on record.
   The nightly runs this in its publish job, so a nightly-driven refresh is covered. Its agent must
   not run it: Gate 0 refuses a changed `season-final.json`, and the night is lost (2026-12-26). A LOCAL
   or standalone run of this skill is not, and pushing without it leaves a day of published
   movement nobody wrote. It needs real git history (it walks for the freeze point) and is
   normally a no-op printing "nothing to freeze". See the local-run skill, step 4.
6. `npm run build && npm run test:quiet`. If any data/ file changed this run, finish with
   `node src/snapshot.mjs` (movement baseline; loadData skips baselines identical to the
   current state, so ordering vs the build is safe). **PREPEND** a line to
   `.claude/skills/refresh-tiers/log.md` (date · sources refreshed · notable tier
   movements) so the next run can diff — insert directly under the header block, never
   `cat >>` at the end. The log is NEWEST-FIRST and says so in its own header. This line said
   "Append" until 2026-08-15; obeying it is what left THIS log chronologically scrambled, so
   that a Read returned a July first page while this skill said to read "the last run".
   A local run uses `node src/add-log-entry.mjs <dir>/refresh-tiers.md`, which puts it there.
   In the nightly, put these notes in
   `data/run-manifest.json` under `runNotes["refresh-tiers"]` instead (CLAUDE.md, "Run manifest"):
   the runner cannot write under `.claude/`, and publish copies them here.
