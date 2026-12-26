# Local run: why each rule exists

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open the matching part
when a gate prints a finding, when a push is held or rejected, or before changing a rule.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Introduction

**Since 2026-12-25 `npm run gates:local` also holds the protected files** (Gate 0's list), the source registry and
the saved records. Where a part below says that nothing local guards them, it describes the time before.

The nightly's data passes deterministic gates before it is published. A local run pushes
straight to master and deploys immediately, and nothing on GitHub checks its data on the way.
So **`npm run gates:local` must exit 0 before every push** (audit 2026-12-21, E7; step 5): it
runs the nightly's value-move, churn, movement, row-drop, season-label and page-date gates
here. It does not replace all of CI. There are still no sealed
collector receipts and no publish-side rebuild, so those guarantees hold only if the run
does the things they would have checked. This skill is that checklist. It was written after auditing the 07-28 and 07-30 local
runs (2026-07-31), which were sound but left drift the next nightly had to absorb.

## Why local runs exist

- **Residential IP**: two things work from home and not from GitHub's runners. YouTube
  transcripts are the standing case (see watch-creators — CI-blocked videos queue as
  pending and land in local runs). Icy Veins' six tier-list pages have answered the
  runners with a Cloudflare 403 since 2026-09-23 and a home curl with a 200; see Scope.
  WCL used to be a third (the 07-28 "evening restore" unfroze five WCL series that CI
  could not fetch for 19 days). That lane is closed: a home curl has been redirected to
  `/human-challenge` since 2026-08-10, and the 2026-09-05 correction rules out working
  around the challenge (refresh-metrics, "WCL API correction").
- **Human-acked fixes**: a change the nightly's gates would rightly block — like the
  07-30 Archon Popularity repair, a 40-row ~100% value move — is exactly what a local
  run is for. The human review replaces the `value_move_ack` input (or `anomaly_ack`, or
  `source_churn_ack` for one outlet's rebuilt list). **A person approves each finding, never
  the agent.** Show Riley the line `npm run gates:local` printed, with its id. Only when they
  have approved that finding in the conversation, add `--approve=<id>` for it. The id is made
  from the finding's text, so changed numbers need a new approval. A go-ahead for the run, or
  for the push, approves no finding. **Say so in the
  commit message**: name the approved findings, what was corrupt, what the fix is, and how
  it was verified.
  That commit message is the ack record; without it the history shows a mass value move
  with no explanation, indistinguishable from the corruption it fixed.
  An unattended run (the scheduled task under Scope) has no human review to stand in for
  any of these inputs: it never uses `--approve`. If `gates:local` prints a finding,
  do not push that data. Report it with the evidence the nightly agents would put in
  `anomalyAckProposal` (for a churn breach: each `source:bracket` pair, the outlet's page
  and the page's own date) and stop.

## The procedure as it was

1. **Inspect the working tree and start from current master.** Fetch origin, then
   use `git switch master` and `git pull --ff-only` when the working tree permits.
   Preserve unrelated local work; never reset it away. The nightly may have pushed
   while you slept; a local run must never rebase the night away. If a nightly is
   queued, pending or in progress (the three lists in the push rule below), let it
   finish before you start: you would have to wait for it before pushing anyway, and
   starting after it saves redoing the run on top of its commit.
2. **Do the work through the existing skills** (refresh-tiers / refresh-metrics /
   ptr-watch / watch-creators / paste-discord / discord-scan) **and the scripts they name**.
   The skills carry the per-source gotchas; do not improvise transport recipes here. The
   scripts do the repeated work and are tested (2026-12-24): `tier-pages`, `archon-capture`,
   `stamp-sources`, `sweep-news`, `compare-official-notes`, `sweep-videos`, `fetch-captions`,
   `land-creators`, `add-log-entry` and `shown-changes`, all in `src/`, with the usage in
   each header. Never write your own copy of one in a run. If one refuses a page or breaks,
   keep the stored data, say so in the report and leave the fix to a pull request.
3. **The manifest rule** (this is where the 07-28 run drifted):
   - **Full refresh** (you re-attempted every requirement, like a nightly): rewrite
     `data/run-manifest.json` exactly as the nightly would — fresh `run` + `startedAt`,
     one honest row per requirement. CLAUDE.md's "every full refresh — nightly or local —
     ends by updating the manifest" means this.
   - **Partial run / spot fix** (most local runs): **do not touch the manifest.** It is
     the previous run's record; editing some rows and not others makes it internally
     dishonest, and a fresh `startedAt` would claim a full refresh happened. The drift
     this leaves — manifest rows saying "unreachable" while the stored data is fresh —
     is bounded at one day, because the next nightly re-attempts everything and rewrites
     the file. That bound is the design, not an accident.
4. **Freeze any outlet that moved to the next season** — run this BEFORE the verify
   below, so the build and tests see the frozen letters:
   ```
   node src/freeze-season.mjs
   ```
   Deterministic and append-only: it walks git history for the newest commit whose own
   `data/sources.json` still verified each page at `PHASES.liveSeason` and lifts that
   commit's letters into `data/season-final.json`, never overwriting an existing record.
   Normally a no-op that prints "nothing to freeze". It matters on exactly the run where
   an era-verify step records a `seasonVerified` flip: without it that outlet drops out of
   the consensus, which publishes as spec movement nobody wrote (16 cells the night
   Wowhead flipped), and if every outlet flips before the phase flip the 12.0.7 column
   blanks entirely (measured: 80 of 80 cells null). **The nightly runs this too** — in its
   publish job, between Gate 0 and Gate 1 — so a local run that skips it and pushes leaves
   the flip for the nightly to catch, which means a day of published phantom movement.
   It needs real git history; a shallow clone cannot answer the question and it errors
   rather than writing an empty record.
5. **Verify like the publish job would**:
   ```
   npm run build && npm run test:quiet
   npm run gates:local -- --read=icyveins,wowhead   # the keys THIS run read; must exit 0
   ```
   It compares this checkout with the newest `origin/master` commit it holds, so it gives the
   same answer before and after your commit.
   - `--read` names the requirement keys (`data/required-sources.json`) this run read itself,
     plus `wcl-ptr-testing` for browser-lane step 9. Everything else must equal the published
     copy: a changed letter in a list you did not read fails. Name only what you read. It is
     the claim a manifest row makes, and naming a source to silence a line is a false one.
     The 2026-12-20 catch-up (Icy Veins, Wowhead, the whole Archon lane) names `icyveins`,
     `wowhead` and the eight `archon-*` keys.
   - After a full refresh leave `--read` out: the manifest you rewrote says what was read, and
     its rows are checked as the nightly's are.
   - A finding marked `(cannot be approved)` is fixed or restored. The others need a person
     (see "Human-acked fixes").
   - Its `NOT checked` line lists what only CI can check. It also cannot tell a wrong letter
     from a right one inside a list you did read: compare those with the page.

   For a metric collection, also run `node src/check-stable-metrics.mjs` against the
   fresh isolated receipts before committing. For an official-note pass, run
   `node src/check-official-notes.mjs`; a receipt is not complete while changed or
   removed class sections are unresolved. A source fetch failure preserves its
   existing data and receipt dates; never fabricate a resolution or a fresh date.
6. **Snapshot** with `node src/snapshot.mjs` when data changes. Skip bookkeeping-only
   changes such as the official-notes ledger's `checkedAt` stamps. Snapshots record
   movement and never advance either refresh clock.
7. **Rebuild after the snapshot** (`npm run build`) so the drawer Timeline includes
   the point you just wrote — the same ordering the nightly publish learned on 07-31.
   Then, before the commit, `node src/shown-changes.mjs` lists every letter and score the
   page now prints differently. Use its lines in the log entries and the report.
8. **Put the day's log entries in** with `node src/add-log-entry.mjs <dir>/<skill>.md …`,
   one file per skill log. Then **commit with the subject `Local run YYYY-MM-DD: <summary>`**
   and include the day's actual results. Run `npm run gates:local` once more on that commit,
   with the same arguments, then push master directly only once the push rule below passes.
   Deploy fires on the push. The desktop heartbeat looks for these commits changing
   `data/sources.json`. Leave the source dates alone if all reads failed.
9. **Daily digest.** The next nightly reports local data commits and net changes
   since the last delivered digest. No separate comment is needed.

## Scope — decide this before touching anything

CI runs the full refresh nightly (`.github/workflows/nightly.yml`; the cron says 10:37 UTC,
but GitHub creates the runs hours later, as the push rule below records). **A scheduled local
task exists again**: Riley's Claude desktop task `wow-ptr-watch` runs this skill unattended
daily at 07:00 local time, verified 2026-10-04 and again 2026-12-09 against the machine's
task list. That reverses the 2026-08-14 note here, which said the local task was
retired along with the claude.ai cloud routine (`docs/cloud-routine.md` records why). **No order
holds between the two** (2026-12-25): the scheduled nightly started after the desktop run on 9 of
the 10 days from 2026-12-16, and before it from 2026-12-10 to 12-15. Both orders work: the desktop
queues videos that a later nightly reads the same day, and step 1 and the push rule keep the two
apart. So "after the nightly", which this file said until then, is not a rule.
**Default scope is residential-only catch-up** —
the things a datacenter runner physically cannot do:

- drain `data/pending-transcripts.json` with yt-dlp (datacenter IPs hit YouTube's bot wall);
- refresh Icy Veins, all six registered pages, every run (below);
- read the browser lane (Wowhead letter pages; Archon's letter pages and its three Mythic
  rankings pages, for letters, numbers and survivability; queued captions) when Claude in
  Chrome is connected (below);
- scan the class Discords (`discord-scan`, "When to run"), in the same Brave the browser lane uses
  (owner decision 2026-12-06; the nightly never does this);
- verify-and-log what CI already refreshed today rather than rewriting it.

The WCL rows the nightly records `unreachable` are not in scope: nothing reaches them from
home any more (see "Why local runs exist").

**Recover incomplete nightly lists.** Before any edits run
`node src/source-reliability.mjs --json`. Its `recovery` array identifies each
unrecovered tier page by the last successful check, independent of the outlet's
publication date. Work each missing list once in the normal desktop pass below.
Icy Veins still comes first. Count the regular Icy Veins, Wowhead and Archon
reads as those retries. After the browser pass, if Method is queued, re-read
both of its registered lists (`node src/tier-pages.mjs fetch method <dir>`, then
`check method`, with the same merge and stamp commands as Icy Veins below),
verify complete coverage and run the same churn and anomaly checks. Do not
expand a review-only entry into a new collection recipe. A challenge ends the
site's pass. Never repeat a blocked request in the same pass. Never advance a
date on a failed read.
Re-run the command before reporting and list any remaining source, role and
bracket, with the last check and reason. The next scheduled pass picks those
up from the saved receipts. Do not rewrite the nightly manifest to empty the queue.

**Icy Veins, every local run** (audit 2026-10-04, F1). The nightly records it `blocked`, so
a local run is the only thing that refreshes one of the four consensus lists, and its
heartbeat key goes red once the stored `snapshot` is more than 4 days old (`maxAgeDays` in
`data/required-sources.json`).
1. Do it **first**, before any other skill writes to `data/`, so step 3 can restore two
   whole files without touching anyone else's work.
2. Fetch, check, merge and date the pages with the tested scripts (refresh-tiers says what
   each check is for):
   ```
   node src/tier-pages.mjs fetch icyveins <dir>
   node src/tier-pages.mjs check icyveins <dir> <ratings.json> <stamps.json>
   node src/apply-ratings.mjs <ratings.json>
   node src/stamp-sources.mjs <stamps.json>
   ```
   A page that still answers 403, or that the checker refuses, changes nothing: its stored
   letters and dates stay, and the report says so.
3. Run `npm run gates:local -- --read=icyveins` straight after the merge. Its
   `letters changed:` line counts the letters each list changed. A finding that starts
   `mass-movement anomaly (one source's own list): icyveins:` or
   `tier movement anomaly vs last snapshot` means the change is bigger than the nightly
   would publish without a human ack. With Riley at the keyboard, show them the counts, the
   page dates and the parse checks; their approval of that finding, by its id and recorded in
   the commit message, is the ack (see "Human-acked fixes"). A scheduled run is unattended and cannot ack: restore
   with `git checkout -- data/specs.json data/sources.json`, carry on with the rest of the
   run, and put the pairs, the counts and the page dates at the top of the report.

### Why a second full refresh does not merge

Independently regenerating data CI already produced is what makes a push unmergeable —
two independently regenerated datasets do not merge mechanically (proven 2026-07-31,
conflicts across ~8 data files). Do a **full** refresh only when the nightly did not run
or you intend to replace it; then the manifest rule above applies. The 2026-07-08
no-staleness-gate policy still holds *within* whichever scope you pick.

## The work — each skill's SKILL.md is authoritative

1. **`ptr-watch`** — in its OPEN-CYCLE posture since the 12.2 open (see the ⚑ block in
   its SKILL.md, written 2026-12-04): the 12.2 PTR lanes, and Wowhead news RSS + official forums for
   **live 12.1.7 tuning** (12.1.7 went live inside Season 2 on 2026-12-01, after 12.1.5;
   the owner launch commit moved the chip;
   hotfix round-ups → `kind: "hotfix"`, scheduled passes with their own forum topic →
   `kind: "build"`, both with `realm: "live"`, which every new entry must record; the
   consolidated 12.1.7 notes → one `kind: "patch-notes"` entry with `patch: "12.1.7"`, only
   if they carry class changes, per the ptr-watch skill).
   The 12.1.5 notes-only preview lane was retired at the 12.1.5 launch. **The 12.2
   "Eclipse" cycle is OPEN (`PHASES.ptr` set, since 2026-12-03)**: its development-notes
   builds (topic 2437748, the feed's `thread`) and PTR hotfix rounds ARE feed entries,
   `realm: "ptr"`, `patch: "12.2"`, and 12.2 writeups go in `spec.ptr` with an `asOf` on or
   after `since`, per the ptr-watch skill's open-cycle posture. PTR material for an
   in-season patch would still not enter the feed (an in-season patch is not a cycle); a
   local run has only the skill to hold that rule.
   Read the deterministic official-notes receipts and resolve every changed class
   section; never edit PHASES, SNAPSHOT_PHASE or the frozen 12.1 artifact. The four PTR
   WCL zone sweeps (54/52/56/57) are DORMANT — skip them entirely; their contract rows
   were removed at the flip, so they need no manifest excuse. Stored zone rows are the
   closed cycle's final receipts: never refresh, never delete. Supported S2 WCL
   leaderboard collection now runs through `src/fetch-wcl.mjs` (recipe in refresh-metrics).
   Verify `node src/check-wcl-metrics.mjs` against the pre-collection committed baseline.
   Its new wcl-leaderboard-* requirements are separate from wcl-live-* population
   aggregates, which still lack a verified endpoint. Do not green those older requirements
   with leaderboard samples. The former rdps-outage diagnosis was incorrect: that enum
   is FFXIV-only. Keep all historical values and dates unchanged.
2. **`watch-creators`** — draining the transcript queue is the main reason this run
   exists. Honour the `skipped[]` lane (durable verified-skips), the same-lens supersede
   pass, and the `generalCreators` → `metaNotes[]` firewall.
   Supadata collection belongs in the nightly's durable usage/cache workflow;
   do not run `fetch-transcripts.mjs` with a new local ledger against the same API
   key or clear a review hold. A direct API run requires the latest trusted state
   and coordinated persistence back to the nightly; see
   `docs/transcript-operations.md`. Residential catch-up keeps its existing lane.
3. **`refresh-tiers` / `refresh-metrics`** — scoped per above, which means Icy Veins every
   run, done first, then the browser lane. WoWMeta has been a metrics source since
   2026-07-31: it never gets tier-list rows, and when it is in scope it follows
   refresh-metrics' WoWMeta recipe. (Until 2026-10-06 this line said to hold WoWMeta while
   it was under review, citing a refresh-tiers log entry pruned long ago.)

4. **`discord-scan`** (owner decision 2026-12-06), after ptr-watch, when its "When to run" says so
   (the one place that rule is written since 2026-12-25). It needs
   Brave with Discord signed in; without it, skip and say so. Unattended, it lands takes only
   from a role in its table's Counts column, writes no writeup without a stated verdict, and
   lands bugs; everything else goes to the report.

The gear explorer, and the guide harvest this list carried as its fourth item until
2026-10-28, were removed from the project; there is no gearing step.

## Orchestration limits (a scheduled run is unattended)

- **Never end the turn while a Workflow or background agent is still running.** Workflow
  backgrounds its agents; stopping to "wait" ends the run with a mutated tree, and the
  clean-tree precheck then makes the *next* run refuse to start. One backgrounded turn
  costs two runs — this is the 2026-07-15→17 failure mode. Poll to completion inside the
  turn, or do the work solo.
- Fan-out, if used, is **read-only verification that reports back and never writes**
  (parse verification, era-verification, `log.md` precedent lookups, checking a
  distillation against its cited source). Cap ~4 concurrent.
- **Single-threaded, main agent only:** every `apply-*.mjs` merge and direct `data/*.json`
  write; `npm run build && npm run test:quiet`; `freeze-season.mjs`; `snapshot.mjs`; the final rebuild; the manifest
  rewrite; all git staging, commit and push. (This list is a CONCURRENCY policy, not a
  running order — read it as "none of these may be delegated", not as a sequence. The
  order is steps 1-8 above, and step 7's rebuild-AFTER-snapshot is the part this list
  looks like it contradicts. On 2026-08-02 a local run followed this line's apparent
  ordering, shipped a dist whose Timeline ended on a null point for all 40 specs, and
  needed a follow-up commit to fix it.)
- If a verification agent and the main line disagree, **do not push** — report and stop.

## Push rule: hold while a nightly is queued, pending or in progress

Rewritten 2026-10-04 to follow the push rule in `docs/1215-launch-runbook.md`, which governs
every push to master. The 2026-08-14 version of this section set a clock window, 10:30–12:30
UTC, and the clock was wrong by hours: the cron says 10:37 UTC, but GitHub created the 27
scheduled nightlies of 2026-09-08 → 10-04 between **13:43 and 18:14 UTC** (each finished
18–42 minutes later), and the 69 since 2026-07-28 between 10:53 and 21:14 UTC. No time of
day is safe, so check run state before **every** push:

1. All three lists must be empty:
   ```
   gh run list --workflow nightly.yml --status in_progress
   gh run list --workflow nightly.yml --status queued
   gh run list --workflow nightly.yml --status pending
   ```
   `pending` is not optional. The `nightly-refresh` concurrency group (cancel-in-progress
   false) holds back a run that arrives while another run has the lock, and GitHub's concurrency docs call that state
   `pending`, not `queued`. On 2026-09-15 run 34990700222 waited 5 minutes that way.
2. The previous master commit's runs must be finished, in this order: nightly publish, the
   deploy it dispatches, then the Tests run it dispatches:
   `gh run list --limit 8 --json databaseId,workflowName,status,headSha`
3. `npm run gates:local` must exit 0 on the commit you are about to push (step 5 of the
   procedure). A finding is not a formality to get past: fix it, restore the source, or have
   a person approve it by its id.
4. Push only the commit you tested, with a plain `git push origin master`, never `--force`.
   A plain push is rejected if master moved, which makes it this skill's form of the
   runbook's `--match-head-commit`.

**Any non-empty list means hold.** A local commit is free; only the push races. Wait inside
the turn (`gh run watch <id>`, then the three lists again) and never end the turn to come
back later (see Orchestration limits). When the lists are empty and step 2 holds, fetch and
push. If the push is rejected, master moved, usually because the nightly published: do not
rebase, merge or cherry-pick onto it. Note the held commit's SHA, your record of what to
redo. If `git log --oneline origin/master..master` lists only that commit,
`git switch -C master origin/master` drops it and nothing else (otherwise stop and report);
then start again from step 1 and re-apply only what CI could not do. If you cannot wait,
leave the commit unpushed and report its SHA and the run that held it.

Why every push counts, in today's publish job:
- A run's base commit is fixed when GitHub creates the run. Since 2026-09-05 publish first
  runs `src/check-refresh-base.mjs`, which **fails the night red if master has since gained
  any `data/` or skill `log.md` edit**, and every local data run makes one. A queued or
  pending nightly already has its base, which is why those lists count.
- A push during publish gets the nightly's own `git push origin master` rejected, and the
  night goes red; publish does not rebase, by design.
- A master push cancels the nightly commit's waiting deploy and its in-progress Tests run,
  and that Tests run is the only UI-invariant check a nightly gets.

The 2026-08-14 failure, Gate 0 reading the artifact's older copy of an immutable file as an
agent edit, now stops at the base guard instead. Since 2026-09-15 publish also installs the
agent's output through `src/install-refresh-output.mjs`, which admits only HEAD-tracked data
and skill logs, rather than downloading the artifact over the checkout.

**A red night caused this way is not fixed by a re-run.** A re-run reuses the original run's
commit SHA and fails the same guard; the guard's own message says to start a new refresh on
current master, which means a new run (`gh workflow run nightly.yml --ref master`) once the
three lists are empty. Nothing is lost or corrupted; the cost is a wasted agent run.

**Flip day** is a local run by design and gets no exemption: the flip commit touches
`scales.json` and `required-sources.json`, and it waits for empty lists like any other push.

## What a local run must never do

- Edit `data/community-overrides.json`, `data/required-sources.json`, `data/scales.json`,
  `data/season-final.json`, `data/forecasts/`, `data/season-archive/`, `data/predictions/`,
  `data/ptr-writeups/` (the closed 12.1 cycle's writeups, archived by the 12.2 open
  commit), workflows, or gatekeeper code as part of a DATA run. Those are reviewed code edits with their own paper
  trail — a data commit that also moves the goalposts is exactly what Gate 0 exists to catch
  in CI. Until 2026-12-25 nothing caught it locally; `npm run gates:local` now does, except in
  workflows and code. **That list is Gate 0's immutable set verbatim**
  (`nightly.yml`, the `git diff --quiet HEAD --` guard); the last three were missing here
  until 2026-08-14, which meant the one document telling a local run what CI protects
  under-reported it. The frozen lanes are the dangerous omission: `season-final.json` is
  append-only and written ONLY by `freeze-season.mjs`, and `forecasts/` holds the immutable
  artifact the report card grades — hand-editing either is unrecoverable and silent.
- Approve a finding itself. `--approve` carries a person's decision about one finding, and an
  agent that adds it on its own has skipped the gate.
- Push with `npm test` red, `npm run gates:local` failing or the build broken. The deploy is immediate; there is no
  publish job to save you.
- Fill anything from model memory. Hard rule 1 applies at home too.
