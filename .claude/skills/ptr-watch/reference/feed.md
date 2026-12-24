# PTR watch: steps 1 to 3e and 8 in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open the matching step for
its worked cases: a hotfix round, a standalone blue post, a PvP line, a set change, a bug fix. Written
in the 12.1 cycle: where it names "12.1 PTR" or a "12.1 <spec>" article, read the open cycle.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Procedure

1. **Last state**: read `data/ptr-builds.json` (newest build date) and this skill's
   `log.md` (last run).
2. **New builds?** Run `node src/sweep-news.mjs <dir>` (2026-12-24). It reads the Wowhead news
   RSS (`wowhead.com/news/rss/all`), the news index, the blue tracker (step 3b) and the
   forum's staff posts, and lists what is dated on or after the newest logged PTR entry;
   `--read <dir> <newsId>` prints an article in full from the saved feed. A source that
   fails is named, and then "nothing new" is not proven. Filter the
   titles for the open cycle's marker ("12.2 PTR"; Wowhead also writes "Patch 12.2 PTR")
   + (Development Notes | Class Tuning | Datamined | Hotfixes) with pubDate after the
   newest logged PTR-realm entry.
   **RSS transport facts, verified 2026-08-01 — the script follows them; do not re-derive:**
   · Items are `<title>` THEN `<link>`. A regex keyed on `<link>...</link>` followed by
     `<title>` matches ZERO items and looks exactly like an empty feed. Parse per
     `<item>` block, never by tag adjacency. This cost two probe rewrites.
   · Each item carries `<content:encoded>` with the FULL article body (longest seen
     ~36 KB). ONE RSS fetch gives you all ~40 article texts — no per-article fetching,
     which also makes Cloudflare on the article pages irrelevant.
   · `wowhead.com/guide/*` IS Cloudflare-403 to plain urllib regardless of User-Agent.
   · Build-recap articles carry a navigation index listing every spec name in a row
     ("...Feral DruidGuardian DruidRestoration Druid..."), which matches any spec filter.
     Require a change verb near the match or strip nav blocks, or one article "mentions"
     all 40 specs.
   · **Icy Veins is fetchable but NOT discoverable**: `/wow/news` is JS-hydrated (200,
     ~42 KB, zero `/wow/news/` hrefs) and `/wow/rss/news.xml` 404s. Direct article URLs
     fetch fine. Discovery therefore comes off Wowhead RSS or a search engine; Icy Veins
     is where you READ once you already hold a URL.
   The development-notes thread's staff posts are already saved: `compare-official-notes`
   (revision ledger, step 2) lists those with no feed entry and those edited since their
   entry was written. To read the thread itself, fetch its Discourse JSON
   (thread URL in `data/ptr-builds.json` + `.json`) and read `post_stream.posts` for
   new Linxy posts.
3. **For each new build**: add an entry to `data/ptr-builds.json` (newest first):
   `{date, kind, realm, patch?, label, forumPostNumber, forumUrl, wowheadUrl, icyveinsUrl,
   specsAffected[], highlights[]}` — `kind` is `build` | `hotfix` | `patch-notes` (the
   citation it has), `realm` is `live` | `ptr` (where it happened; required on every
   entry dated on or after validate.mjs's `BUILD_REALM_REQUIRED_FROM`), and `patch` is
   required on a `patch-notes` entry and on every new `realm: "ptr"` entry (a dotted
   version in one spelling — `"12.1"`, never `"12.1.0"` — no newer than the displayed
   live patch, or, for a PTR entry during an open cycle, than the cycle's patch:
   `PHASES.ptr.label` with a trailing " PTR" stripped; see the posture block above).
   While `PHASES.ptr` is null a PTR build is not an entry at all — it goes in the run
   report (posture block). Highlights are verbatim tuning lines naming the spec, in practice
   as a "Spec Class — …" prefix (the older "(Class — Spec)" suffix is also accepted;
   the tier-set gate below matches either form).
   **Write the post's version in a PTR build's `label` once it is past the first** ("version
   3, edited …"): `compare-official-notes` takes the highest `version N` there, 1 when none
   is given, and lists the post again once it has been edited past it. After re-reading an
   edited post, amend the entry in place and write the new version.
   **Tier-set changes are NEVER optional highlights** (2026-07-21 audit: three builds of
   set redesigns silently missed the feed AND the spec cards): every line in the notes
   that changes a set bonus becomes a highlight, and for each affected spec you ALSO
   update `spec.tierSet` in `data/specs.json` — recompose `set2`/`set4` from the
   official wording (verbatim where the notes give the full bonus; a clean value swap
   into the stored text otherwise; a dated parenthetical amendment when neither is
   safe), set `asOf` to the build date and `source` to the forum post URL. A pure
   bug-fix still bumps `asOf` (re-verified). Then re-read the writeup's `ptr.set2/set4`
   commentary: if it reviews a now-replaced design, append a dated "(pre-<date> …)"
   note — attributed commentary about a dead design must say so (a staleness caveat
   only: it is the one `spec.ptr` edit a live change may make, see step 4). `npm test` enforces
   the pairing: a set-touching highlight whose spec's `tierSet.asOf` predates the
   build date fails validation (the tier-set upkeep gate in `src/validate.mjs`).
   Do not defer a fetched set-bonus change, omit its highlight, or weaken that gate.
   (The gear explorer's mirror of the tier sets, and its sync step, were removed with
   the explorer on 2026-10-28.)
3a. **Three channels, not one** (2026-08-01). The feed tracks official forum BUILD
   posts. Wowhead also publishes datamined tuning articles and **PTR hotfix** round-ups —
   "Last night, a few hotfixes were pushed to the Patch 12.1 PTR" — which are neither
   build posts nor live-realm hotfixes. A PTR hotfix is real 12.1 tuning the forum thread
   never carries, so it can be absent from the feed while every gate stays green
   (confirmed case: Ride the Lightning +59%, Wowhead news=382321, 2026-07-31). Before
   logging one, check whether it sits under a bare CLASS heading with no spec qualifier —
   that one does, so attributing it to Elemental is inference. It belongs as a
   `Class (class-wide)` line or not at all. **Only during an open forecast cycle**
   (`PHASES.ptr` set) log a PTR hotfix round, as `kind: "hotfix", realm: "ptr"` with the
   `patch` it was pushed to — without the realm the kind default files it in the drawer's
   LIVE lane (the 07-31 round sat there until 2026-09-26). While `PHASES.ptr` is null
   (as for 12.1.5 before its launch: an in-season patch on the PTR is not a cycle) a PTR hotfix round is NOT
   logged in `data/ptr-builds.json`; record it in the run report and `log.md` (posture
   block).

3b. **The development-notes thread is not the only Blizzard channel** (2026-08-02).
   Blizzard also posts class tuning as **standalone blue posts** in other forum topics —
   confirmed case: Kaivax, "Healer Tuning - July 16", six healer specs of real 12.1
   tuning that reached no drawer for 17 days. Polling `2317811.json` can never surface
   these: they have their own topic id (the number ending the Wowhead blue-tracker slug,
   e.g. `…-2327376`), so they are a different topic, not a reply. Sweep the Wowhead
   **blue-tracker index** as well as the thread. Two traps in that one post:
   - The blue tracker stamps each topic with the patch that was LIVE at posting time —
     this one reads "(Patch 12.0.7)" while the body says "hotfixes to the PTR … in Curse
     of Ula'tek". **Trust the body, not the tag.** Getting this backwards either drops
     real 12.1 data or files live-realm tuning as PTR.
   - Log it by what the post is and the realm its BODY names:
     · a **live tuning pass with its own citable Blizzard forum topic** (the "Class
       Tuning Incoming" posts — exactly the 08-15, 08-22, 08-28 and 09-18 entries) is
       `kind: "build", realm: "live"`, `forumUrl` = that topic, `forumPostNumber: 1`, with
       the Wowhead article as `wowheadUrl`;
     · a **live hotfix round with no forum topic of its own** (a Wowhead round-up or the
       blue-tracker mirror only) is `kind: "hotfix", realm: "live"`, cited via
       `wowheadUrl`;
     · **hotfixes to the PTR** (this one) are PTR material: while `PHASES.ptr` is null
       they are not logged at all (posture block). During an open cycle the precedent is
       `kind: "hotfix", realm: "ptr"` plus the `patch` under test, citing the blue-tracker
       mirror via `wowheadUrl` and saying in the `label` that it was a standalone blue
       post — validation refuses a `forumUrl` or `forumPostNumber` on any hotfix. (Beyond
       that, a `forumUrl` is required only on a build and host-checked against the
       Blizzard forums; nothing ties it to the development-notes thread.)
     The kind default reads every hotfix as live, which is how this very post sat in the
     live lane until 2026-09-26; new entries fail validation without a realm, and new PTR
     ones without a patch.

3c. **PvP-only changes are OUT OF SCOPE** — this tracker rates PvE. A change that only
   alters PvP combat must never be written as a `Spec Class ...` highlight: it would let a
   PvP nerf vote in the PvE outlook tally. Precedent when logging one for the record is to
   prefix it `PvP only (out of scope for this tracker's PvE ratings) - `, which
   deliberately fails the `Spec Class ` prefix and so reaches no drawer. Lines that merely
   CARRY a PvP exclusion ("All damage increased by 6%. This does not apply to PvP
   combat.") are ordinary PvE lines — keep those. Worked example: the 2026-07-31 notes
   contain a Restoration Druid entry, but it is PvP-only (-10% healing in PvP), which is
   why build #18 correctly lists no Restoration Druid line and the coverage gate is right
   to stay quiet.

3d. **Every spec you list in `specsAffected` must get a line in `highlights`.**
   `npm test` enforces it (coverage gate in validate.mjs) — a spec named as affected with
   no line that `specBuildChanges` would surface fails the run. Class-wide lines count,
   scoped by build membership. This gate exists because the four earliest builds were
   seeded with a handful of marquee lines against a full specsAffected list: build #1
   named 39 specs and carried 6 lines, and 30 specs' 12.1 changes were invisible for six
   weeks. Distill EVERY spec the post touches, not just the headline changes.
   **Style for dense builds: one consolidated line per spec** (semicolon-separated, as in
   builds #16 and #18) rather than one line per bullet. Note the consequence — a
   consolidated line that mixes buffs and nerfs classifies as null and does not vote in
   the outlook tally, which is intended: it is genuinely not evidence of a direction.
   If a spec's changes ARE one-directional, keep them in one line so they do vote.

3e. **Known bugs fixed by this post** (`data/known-bugs.json`, owner decision 2026-12-06).
   For each new build, PTR hotfix round or live hotfix you log, read the open bugs of the
   same realm and patch and check whether the post says it fixed one ("now works as
   intended", "fixed an issue where …", "corrected"). When it plainly does, set
   `status: "fixed"`, `fixed` (the post's date) and `fixedSource` (the post's forum URL, or
   the Wowhead round-up for a PTR hotfix round). Never delete a bug, never mark one fixed
   on a post that only touches the same ability, and never ADD a bug from the official
   notes: bugs come from players and theorycrafters (the discord-scan and paste-discord
   skills). Bugs are display-only, so this moves no letter.
   **Leave a receipt every run, closed or not** (owner request 2026-12-08; until then only
   a closed bug left a trace, so a run that skipped this step and a run that found nothing
   looked the same). `checkedThrough` in `data/known-bugs.json` is the date of the newest
   feed entry the open bugs were compared with:
   - Before finishing, compare the open bugs with **every** feed entry of their realm (and,
     on the PTR, their patch) dated after `checkedThrough`, not only the ones this run
     logged: an earlier run may have skipped the step, and this is how it catches up. Read
     the post itself, not the feed's distilled `highlights`.
   - Then set `checkedThrough` to the date of the newest entry in `data/ptr-builds.json`.
     Never later: validation refuses a date after the newest entry.
   - Add one line to `log.md`: the posts read, the ids compared, and what came of each
     group ("Bugs: post #7 (12-07) against all 11 open 12.2 PTR bugs, none named as
     fixed"). With no open bug, move the date and say "no open bug".
   The nightly digest prints the receipt ("Known bugs: N open, compared with the patch feed
   through …") and, when an entry that could hold a fix is newer than the check, names the
   entries still owed, so a skipped check reaches the owner's morning email.
   **Then the Discord scan.** A local or interactive run that logged a new build or hotfix
   this run runs the `discord-scan` skill afterwards (the owner's daily `wow-ptr-watch`
   task does this on its own). The nightly never does: it has no browser and Discord is
   local-only (hard rule 6).

## Step 8 as it was

8. `npm run test:quiet && npm run build`. If any `data/` file changed this run, also run
   `node src/snapshot.mjs` (movement baseline; loadData skips baselines identical to the
   current state, so ordering vs the build is safe), except in a local run whose only data
   change is bookkeeping such as the ledger's `checkedAt` stamps (owner decision 2026-10-06,
   at the end of this file). **PREPEND** to `log.md` — insert the new
   entry directly under the header block, never `cat >>` at the end: the file is NEWEST-FIRST
   and its own header says so. (Corrected 2026-08-15: this line said "Append", and the very
   next nightly after the 08-15 prune re-scrambled three of the four logs by obeying it. A
   mixed-order log is what made `refresh-tiers/log.md` unreadable in the first place — its
   first page was July while the skill said to read "the last run".) A local run uses
   `node src/add-log-entry.mjs <dir>/ptr-watch.md`, which puts it there. Record: date · channels
   swept · ledger state · feed entries added · whether a new PTR cycle has opened. While a
   cycle is open, also record each WCL PTR zone's state (for 12.1 they were zone-54 PTR
   raid, zone-52 Dummy Dome, zone-56 PTR M+ and zone-57 Tidebound Grotto).
   In the nightly, put these notes in
   `data/run-manifest.json` under `runNotes["ptr-watch"]` instead (CLAUDE.md, "Run manifest"):
   the runner cannot write under `.claude/`, and publish copies them here.
   That covers everything else this file says to record in `log.md`.
   Prune `log.md` only in a local or interactive run, after moving any lesson that lives
   only in the entries being dropped into this file (the log's header says why).
