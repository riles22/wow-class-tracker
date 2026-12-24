# Refresh metrics: traps shared by every source

Moved out of [SKILL.md](../SKILL.md) on 2026-12-24, word for word. Open it when a whole series looks
moved, a value gate fires, or a date looks fresher than the data.
"Above", "below" and "this file" mean SKILL.md as it stood before the move. SKILL.md holds the
rule and this file its reasons: where the two differ, SKILL.md wins.

## Gotchas

- **Bumping a `snapshot` date in `sources.json` no longer makes a source look fresh.**
  Since the 2026-07-24 audit (D3) the staleness gate for murlok, mythicstats,
  simulationcraft, bloodmallet and the WCL cuts reads the **data's own coverage date** —
  the min-th-freshest `asOf` across the actual rows (or `fightProfile.asOf` for sims) —
  not the page snapshot an agent writes by hand. Before that, rewriting 106 metric rows
  to 53 days stale while leaving the snapshots at today produced **zero** violations from
  either gate. Practical consequence: if a parse fails, say so in the manifest row and
  leave the data alone — you cannot paper over it, and you no longer need to, because the
  gate now measures the thing that matters.

### Traps promoted from `log.md` (2026-08-15 context audit)

Each was learned by a run merging something wrong on a healthy HTTP 200. They lived only
in run-log prose until the log outgrew the Read tool and had to be pruned.

- **Match each series' STORED precision — read it off `data/specs.json` before merging.** The
  convention is per-series and it CHANGES (WoWMeta's `lowerBound` was 2 dp in early August and is
  1 dp now; Archon Popularity is 1 dp against a 2-dp payload; WCL is integers against a 2-decimal
  fragment). A mismatch reports the whole series as moved — 39 of 40, 36 of 40 and 127 of 127 have
  all been seen against byte-identical upstream data — and writes a phantom movement story into
  history.
- **A correction big enough to trip `maxValueMovePct` (0.6) must be HELD BACK, not worked
  around.** Exclude those rows from the apply-metrics input (cleaner than merge-then-revert),
  leave stored data byte-identical, and record that requirement `partial` with the fix
  instructions in the detail. The value-move gate has **no agent-writable proposal channel** —
  unlike `anomalyAckProposal`, only a human `value_move_ack` re-run or a reviewed local run can
  land it (see the local-run skill: a person approves the finding by its id, and the commit
  message is the ack record).

### Lessons promoted from `log.md` (2026-12-08 prune)

The 2026-12-08 prune dropped the entries from 2026-09-15 to 2026-11-30 that carried these.
Most of them made a healthy fetch look like an outage, or an outage look healthy.

## After merging, as it was

After merging: `npm run test:quiet && npm run build`, then `node src/snapshot.mjs` (movement
baseline; loadData skips baselines identical to the current state, so ordering vs the
build is safe); **PREPEND** date + row counts to `.claude/skills/refresh-metrics/log.md` —
insert directly under the header block, never `cat >>` at the end. The log is NEWEST-FIRST
and says so in its own header; this line said "append" until 2026-08-15, and the first
nightly after the prune duly re-scrambled it.
A local run uses `node src/add-log-entry.mjs <dir>/refresh-metrics.md`, which puts it there.
In the nightly, put these notes in
`data/run-manifest.json` under `runNotes["refresh-metrics"]` instead (CLAUDE.md, "Run manifest"):
the runner cannot write under `.claude/`, and publish copies them here.
