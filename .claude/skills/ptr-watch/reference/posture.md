# PTR watch: the open-cycle posture in full

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it before logging
anything the table in SKILL.md does not name, or before changing a rule of the cycle.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## ⚑ OPEN-CYCLE POSTURE (2026-12-04, the 12.2 open commit — read this first)

**The 12.2 "Eclipse" PTR forecast cycle is OPEN** (owner decisions of 2026-12-01,
`docs/122-ptr-cycle-runbook.md`). `PHASES.ptr` is `{ marker: "12.2 PTR", label: "12.2
PTR", since: "2026-12-03" }`; `since` is the creation date of Blizzard's first
development-notes post, "Midnight: Eclipse PTR Development Notes" (topic 2437748, which
is the `thread` key in `data/ptr-builds.json`). Eclipse brings Season 3, but Season 2 is
still the live season until the Season 3 flip: `liveSeason`, `liveLabel`, `livePatch`
(12.1.7) and `spec.tierSet` (the Season 2 set) describe the live game. Never edit
`PHASES`, `SNAPSHOT_PHASE` or the frozen 12.1 artifact; they are owner edits.

**12.1.7 is LIVE inside Season 2** (since `PHASES.livePatch.since`, 2026-12-01, set by
the owner launch commit; 12.1.5 was live from 2026-10-13 until then). It is a mid-season
patch, not a forecast cycle. Its notes and hotfixes are LIVE material: log them per steps
2-3 with `realm: "live"`. An in-season patch never opens a cycle, so the rules below that
kept 12.1.5 and then 12.1.7 PTR material out of the feed before each launch still bind the
NEXT in-season patch while it is on the PTR (none is announced).

**The 12.1 PTR cycle is CLOSED, not quiet.** 12.1 went live 2026-08-18; its PTR realm,
its forum thread (topic 2317811), and its WCL zones (54 raid / 52 Dummy Dome / 56 M+ / 57
grotto) are history. Its 39 writeups were archived by the open commit to
`data/ptr-writeups/12.1.json` (append-only, Gate-0 immutable: never edit it) and every
`spec.ptr` was set to null for 12.2. The 12.1.5 notes-only preview (2026-09-05 until the
12.1.5 launch) is retired too.

- **12.2 PTR lanes (run every time):** step 2's RSS sweep filters for "12.2 PTR" +
  (Development Notes | Class Tuning | Datamined | Hotfixes), and the thread's Discourse JSON
  (`thread` + `.json`) is read for new Linxy posts. Each development-notes post is a
  `kind: "build", realm: "ptr", patch: "12.2"` entry (`forumUrl` = the post,
  `forumPostNumber` = its number); a PTR hotfix round (a Wowhead round-up, or a standalone
  blue post per step 3b) is `kind: "hotfix", realm: "ptr", patch: "12.2"`, cited by
  `wowheadUrl` with no `forumUrl`. The `specsAffected` ↔ `highlights` coverage gate applies
  exactly as in 12.1 (step 3d: distil every spec the post touches). At the open, posts 1
  (2026-12-03, the full notes) and 6 (2026-12-04, class adjustments pushed to the PTR by
  hotfix ahead of raid testing) were the thread's Linxy posts and neither was logged yet.
  Both are replies in the development-notes thread with their own post URL, so both log
  as `kind: "build"` (validation refuses a `forumUrl` on a hotfix), newest first, on the
  first run after the open.
- **Write PTR build lines from the saved post, and only from it** (2026-12-21).
  `official-notes/evidence.json` holds the thread's staff posts as text under `ptrNotes`,
  saved before the agent ran (a local run's `fetch-official-notes` saves them too).
  `check-official-notes` compares every new or changed PTR line with the post its entry
  cites and fails the run when a number is not in that class's part of the post, moves the
  other way, or has its "(was N)" reversed: "-13%" once passed every gate as "+13%". So
  copy numbers and directions as the post gives them, and add none you worked out yourself.
  When `ptrNotes` is not a `success`, or a post is newer than the saved copy, log no PTR
  build line this run and report it; the next run has the post. The check cannot see a wrong
  ability name, or a PTR hotfix round, which cites no forum post: compare those with the
  source a second time yourself. A new cycle's topic is a `PTR_NOTE_SOURCES` row in
  `src/official-notes.mjs`, an owner edit made when the cycle opens.
- **Writeups (step 4) WRITE again**, for 12.2 only: every new `spec.ptr` carries `source`
  or `sourceLabel` AND `ptr.asOf` (the SOURCE's date; the `UNDATED_WRITEUPS` grandfather
  list is empty since the open), and only a writeup dated on or after `since` counts
  toward the forecast. Never restore a 12.1 writeup from the archive.
- **Tier sets during the cycle.** `spec.tierSet` is the LIVE Season 2 set as fact. A set
  line in a `realm: "ptr"` entry — the "Season 3 class set bonuses" section, and 12.2 PTR
  edits to the Season 2 bonuses — is still a highlight (never optional, step 3) but does
  NOT touch `spec.tierSet` and owes it no upkeep: the tier-set gate counts live-realm
  entries only. **Write a NEW set's text after the exact marker
  `Season N class set (new design):`, at the END of the spec's line, after its class
  changes** (as Eclipse post 1 was logged). The outlook tally drops everything from that
  marker on (`tallyText` in render.mjs, 2026-12-05): a new design has nothing to compare
  against, but its wording reads as buffs, and on its first night it lifted 7 specs'
  forecast letters. A later build that CHANGES a set ("Midnight Season 3 4-Set Bonus:
  … reduced by 50%") is tuning: write it without that marker so it votes. Never put a
  class change after the marker, because it would not be counted.
  Season 3 bonuses go in the 12.2 writeup's `set2`/`set4` commentary when
  the spec has a writeup, and move to `tierSet` at the Season 3 flip (an owner step). A
  LIVE-realm set change still updates `tierSet` exactly as step 3 says.
- **WCL has one 12.2 recipe, and it is not in this skill.** A local run reads the PTR raid
  and M+ statistics pages for DPS specs (local-run, browser lane step 9; `src/wcl-ptr-capture.mjs`).
  The API stays probe-only, and so does the 12.2 Dummy Dome zone. Steps 5–7b are the
  closed 12.1 cycle's recipes; never run them against 12.2 zones, and never write a "12.2 PTR"
  metric row any other way. Another series needs an owner-reviewed recipe commit (runbook
  Phase 3). There are no 12.2 PTR rows in `data/required-sources.json`, so there
  is nothing to mark in the manifest.
- **One era-gated 12.2 tier list is approved** (owner decision 2026-12-25): Icy Veins' Mythic+
  list for Season 3, registered on 2027-01-01; each local run reads it (refresh-tiers,
  `reference/sources.md`). If any other outlet publishes a 12.2 or Season 3 list, report it (URL,
  date) in the run report; registering that one is an owner edit.
- **Live lanes (run every time):** the same RSS sweep also filters for LIVE 12.1.7
  tuning ("Class Tuning", "Hotfixes", tuning round-ups, the consolidated 12.1.7 notes),
  plus step 3's feed logging. Live notes never enter `spec.ptr` (step 4). The official
  revision-ledger step above also runs every time. Live tuning
  logs as `kind: "hotfix"` (Wowhead round-up = citation, NO forumUrl/forumPostNumber)
  or `kind: "build"` when a scheduled pass has its own citable Blizzard forum topic (a
  "Class Tuning Incoming" post; `forumUrl` = that topic) — and **either way
  with `realm: "live"`**. Kind names the citation, not the realm; `realm` is what places
  the entry in the drawer's live lane (2026-09-26 — six entries were misfiled by kind
  before it existed). The `specsAffected` ↔ `highlights` coverage gate applies to these
  exactly as to PTR builds, and the tierSet upkeep gate binds exactly these: it counts
  live-realm entries only, since `tierSet` is the live season's set.
- **Every new feed entry records `realm`** (`"live"` | `"ptr"`), and every new
  `realm: "ptr"` entry also records `patch` — the patch under test, read off the post:
  validate.mjs fails any entry dated on or after its `BUILD_REALM_REQUIRED_FROM` cutoff
  without them. Read the realm off the source, never off the kind — during an open
  forecast cycle a hotfix round pushed to the PTR is `kind: "hotfix", realm: "ptr"`, and
  a live "Class Tuning Incoming" post is always `kind: "build", realm: "live"`.
- **Only the OPEN cycle's PTR material enters `data/ptr-builds.json`.** Between cycles
  (`PHASES.ptr` null, as from 2026-08-18 to the 12.2 open) that meant none at all. With 12.2
  open, 12.2 PTR builds and hotfix rounds are logged (above); PTR material for an
  in-season patch on the PTR (12.1.5 was one until its launch) is still never logged as a
  feed entry of ANY kind or realm, because an in-season patch is not a forecast cycle (this
  rule binds nightly and local runs alike). Record such material in the run report and
  this skill's `log.md` (URL, date, what it covers). No preview source is configured since
  the 12.1.5 launch, so that material does not reach the site before its patch is live,
  and that is intended. Every `realm: "ptr"` instruction in steps 3, 3a and 3b below
  applies to the open 12.2 cycle, with `patch: "12.2"`.
- **12.1.7's consolidated patch notes are LOGGABLE now** (the displayed live patch is
  12.1.7; 12.1.5's are the entry dated 2026-10-13 with `patch: "12.1.5"`). Log them only if they
  carry class changes: 12.1.7's PTR notes carried no class tuning, so if the shipped notes
  have no class section there is nothing to log, and the run report says so. Otherwise log
  them once, newest first, as `kind: "patch-notes"`, `patch: "12.1.7"`, `realm: "live"`,
  citing a us/eu Blizzard forums `forumUrl` or a Wowhead `wowheadUrl`;
  never worldofwarcraft.blizzard.com, which the host allowlist refuses (widening it is a
  reviewed code edit, not a data workaround). `specsAffected` and `highlights` must agree
  (Midnight roster names, Devourer included), and a set-bonus line bumps `tierSet` as in
  step 3. Never distil hotfix posts into a patch-notes
  entry. If the notes are not posted yet, say so in the run report and log them later.
- **Consolidated notes for a FUTURE in-season patch posted before it is live go in the
  RUN REPORT, never in `data/ptr-builds.json`.** A `kind: "patch-notes"` entry must carry `patch`
  and is always `realm: "live"`; a new `realm: "ptr"` entry must carry `patch` too; and
  validation refuses a `patch` newer than the displayed live patch
  (`PHASES.livePatch?.label ?? liveLabel` between cycles; normalize.mjs
  `displayedLivePatch`) on EVERY kind, except that a `realm: "ptr"`
  entry may name the upcoming patch while a PTR cycle is open (`PHASES.ptr` set; the
  ceiling is then `PHASES.ptr.label` with a trailing " PTR" stripped, so "12.2 PTR" and
  "12.2" both mean 12.2) — and an in-season patch on the PTR is not a cycle. So logging
  them early, as patch notes or as a PTR build, reds the run — as long as the entry names
  the patch its source names. Validation checks the labels, never the content: `realm` and
  `patch` are read off the post by you and never verified, so any mislabel to an accepted
  value validates with 0 errors — a PTR entry that names the live patch for next-patch
  material, or a `realm: "live"` build or hotfix carrying next-patch material with no
  `patch` (optional on live entries) or naming the live patch, each of which votes in the
  outlook tally; and early notes logged as `kind: "patch-notes"` naming the live
  patch, which render as shipped content of the live patch (patch notes never vote in the
  tally).
  All are on you. Record the post (URL, date,
  what it covers) in the run report and this skill's `log.md`. Nothing carries their
  per-spec content onto the site before launch (no preview source is configured, and
  12.1's consolidated notes were a standalone topic, 2333514, not a dev-thread reply).
  They enter the feed as a
  `kind: "patch-notes"` entry once the displayed live patch has moved, which is not an
  agent action.
- **Dormant lanes (skip; do NOT mark them unreachable in the manifest — their contract
  rows were removed at the flip):** steps 5–7b, the four 12.1 WCL PTR zone sweeps. Their
  recipes below are kept verbatim as transport lessons that cost weeks to learn, NOT as
  the 12.2 recipe (above).
  Stored zone-52/54/56 rows in specs.json are the closed cycle's final receipts; never
  refresh or delete them.
- **Thread rediscovery**: the 12.2 thread is topic 2437748 and the `thread` key already
  points at it (set by the open commit, an owner edit). The 12.1 thread (2317811) going
  quiet is not a lost thread. If 2437748 goes quiet while Wowhead keeps reporting 12.2
  tuning, sweep for standalone blue posts and PTR hotfix round-ups (steps 3a/3b) before
  suspecting a new thread; if Blizzard really opens a new development-notes topic for
  12.2, report it (URL, first post date) in the run report and `log.md` — moving the
  `thread` key is an owner edit, not an agent one.

Everything below this block is written in the 12.1-cycle voice; read it through the
posture above. Where it names the cycle ("12.1 PTR", "12.1 tuning", a "12.1 <spec>"
article), read the open cycle: "12.2 PTR", patch 12.2.
