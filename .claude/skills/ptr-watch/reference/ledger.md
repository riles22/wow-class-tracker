# PTR watch: the official revision ledger in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it for a receipt
marked `invalid`, a removed section, or a section you are not sure how to resolve.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Official revision ledger (2026-09-05; the notes-only preview retired at the 12.1.5 launch)

**Run this before the RSS/date sweep.** A post can be edited without acquiring a new
date or reply. The missed September 4 Enhancement set fix was such an omission; the
ledger inventories every class section rather than trusting the latest feed date.

1. Read `official-notes/evidence.json` and `official-notes/pending.json`, produced by
   the trusted pre-agent `node src/fetch-official-notes.mjs` step. In an interactive
   local run, run that command first. Do not overwrite a nightly's trusted receipts.
   The configured sources are Blizzard's running live hotfix compilations, each read at
   post 1: 12.1 (topic 2336376, `live-hotfixes`), 12.1.5 (topic 2382684,
   `live-hotfixes-1215`, opened 2026-10-15 UTC and configured after the launch) and
   12.1.7 (topic 2437078, `live-hotfixes-1217`, opened 2026-12-03 UTC and configured on
   2026-12-04). New 12.1.7 hotfixes land in 2437078. The 12.1.5 development thread (topic
   2344395, the `ptr-preview` source) was retired at the 12.1.5 launch together with its
   ledger block and its contract entry. Public replies are excluded. Source IDs and patch
   identity are pinned in code; a new topic or forecast cycle is an owner configuration
   change.
   **Watch for a NEW "Midnight Hotfixes" compilation topic** every run (blue tracker,
   Wowhead news, the forum's hotfix listings). Every configured compilation still passes
   the title check, so when Blizzard opens a fresh one (as it did for 12.1.5 and 12.1.7)
   the collector keeps reading the old ones and nothing reds. Report a new topic in the
   run report and `log.md` (URL, first post date); adding it is a new
   `OFFICIAL_NOTE_SOURCES` row, its `required-sources.json` entry and a reviewed ledger
   block, one owner change, never an agent edit.
2. Run `node src/compare-official-notes.mjs` (2026-12-24). It compares the pending sections
   with `data/official-notes.json` and names every new, edited or removed one, and it lists
   the open cycle's staff posts that have no feed entry or were edited since theirs was read.
   When only check times moved, `--install` writes the pending ledger: go on to step 5.
   Each source records its check time and every official post's revision/updated time/body
   hash. Each class section preserves date, category, class/spec scope, and its own outline
   hash.
   Only an identical section hash retains its prior resolution. New or edited sections
   are `resolution.disposition: "unresolved"`; removals survive in `removedSections`
   as unresolved tombstones. Read the corresponding receipt's **text**, including
   nested spec and hero-talent context; neither a class-name match nor a changed post
   version is a substitute for reading all changed sections.
   Struck-through source text (`<s>`, `<del>`, `<strike>`) arrives as `[reverted: …]`.
   It is a WITHDRAWN change, never a current one: say it was withdrawn and distil only
   what stands. A struck class or spec heading is marked the same way in the text, but
   headings still match on their unmarked text, so the section keeps its id and spec
   scope. (Since 2026-09-26. The parser used to flatten strikes into plain text,
   so the 2026-09-16 review of post 4 published two struck Protection Execute lines as
   current changes.)
3. Resolve every obligation with a specific `reason`:
   - **Applied live tuning:** follow the existing feed/tier-set procedure below.
     Record `references: [{kind:"build", date, highlight}]`, using the exact stored
     highlight and the section's date. The referenced entry must be a live hotfix/build
     after this source cycle's launch date, citing this official topic in its `forumUrl`
     or its label's canonical-source URL. An unrelated old PTR line cannot satisfy
     current live coverage. Every spec explicitly covered by the section must reach a referenced
     highlight. Class-wide notes retain class-wide attribution. An existing reference
     that no longer resolves fails the publish check.
   - **Applied preview (DORMANT: no era "ptr" source is configured since the 12.1.5
     launch; this applies again only if the owner configures one):** record
     `notes: [{specKey:"Class|Spec", summary}]` with
     concise, faithful paraphrases of the fetched official notes. Cover the section's
     spec scope. These summaries render as **<patch> PTR preview — not live** only in
     the affected drawers and footer. They never enter `ptr-builds.builds`, `spec.ptr`,
     tier sets, live ratings, or model inputs. Keep `PHASES.ptr` null: this is not a new
     forecast cycle, and the frozen 12.1 forecast stays unchanged.
   - **Irrelevant:** explain the actual exclusion (for example, PvP-only UI behavior
     outside tracked PvE scope). Do not call an unread section irrelevant. Removed
     sections require review of retained tracker facts and an explicit exclusion reason;
     preserve their tombstones. The initial pre-September-4 historical baseline was
     explicitly excluded without claiming exhaustive backfill. That reason is not an
     automatic exemption for future edits to those old sections.
   - **Unresolved:** retain the obligation and explain what is missing. It stays
     visible in the review queue and fails the publish gate; do not manufacture a
     disposition to make the run green.
4. Propose the data diff in an interactive run, then write the reviewed pending ledger
   to `data/official-notes.json` along with any live feed/tier-set edits. Keep source
   identities, section inventories/hashes, and check times exactly as received. A failed
   ordinary source fetch must preserve that source's prior ledger unchanged. The check
   reports the outage and the freshness heartbeat keeps aging its last successful check.
   A receipt marked `invalid` means the fetched source identity, layout, or inventory
   needs review; it fails the run immediately. Preserve the ledger and report that
   failure for a reviewed parser/configuration fix. Do not patch gatekeeper code inside
   a data refresh or turn an invalid receipt into an outage to bypass the gate.
5. Run `node src/check-official-notes.mjs --base=HEAD` (or the run's trusted committed
   base), relevant tests, and the normal build/snapshot workflow. Publish downloads the
   independent receipt artifact after the agent's output and repeats this check. Missing
   sections, invented source dates, silently deleted obligations, stale receipts, and
   unresolved sections cannot pass. Never modify the source policy or raise an age
   threshold to clear an outage.
