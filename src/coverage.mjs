#!/usr/bin/env node
/* Open-cycle coverage: which specs still have no writeup and no bracket-scoped take
 * for the PTR cycle that is open. `npm run coverage` prints it; the nightly digest
 * prints the counts and what moved.
 *
 * WHY THIS IS COMPUTED AND NEVER WRITTEN DOWN (owner decision 2026-12-07). CLAUDE.md
 * used to state two of these counts by hand, and test/claude-md.test.mjs pinned them
 * against the data. The nightly ships data/ and skill logs only, so it can move the
 * data and never the prose: the first night of the 12.2 cycle that landed a spec's
 * first raid-scoped take (2026-12-07, run 47949597099, Fury Warrior, 24 -> 23) failed
 * publish Gate 1 on that pin and the whole night was discarded. A count nobody keeps
 * cannot go stale and cannot block a publish, so this function is the one place the
 * numbers come from, and the test now refuses a hand-kept count in CLAUDE.md.
 *
 * Writeups and opinions from before a spec's latest tuning do not cover it: the lists say where
 * a fresh read is worth most. (Since v18, 2026-12-23, the forecast still reads those opinions, as
 * half a voice.) Set reviews are informational. They can cover the set without a verdict.
 *   - no raid / M+ take: `expertRead` returns null for that bracket, i.e. no
 *     non-superseded take framed with the cycle's marker reaches it. A take scoped
 *     "both", or naming neither bracket, covers both.
 * Between cycles the take lane is dormant, not under-covered: `cycle` is null and
 * every list is null, so nothing reads as a 40-spec gap.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { eligibleWriteup, expertRead, forecastScope, latestSpecTuning, PHASES } from "./render.mjs";

const nameOf = s => `${s.spec} ${s.class}`;

export function cycleCoverage(specs, takes, phases = PHASES, ptrBuilds = null) {
  const label = phases?.ptr?.label ?? null;
  if (!phases?.ptr?.marker) {
    return { cycle: null, total: (specs ?? []).length, noWriteup: null, noRaidTake: null, noMplusTake: null, noSetReview: null };
  }
  const scope = forecastScope(phases);
  // Digests have decorated specs, the CLI has the raw build feed.
  const cutoff = new Map(specs.map(s => [s, ptrBuilds
    ? latestSpecTuning(s, ptrBuilds, scope) : s.outlook?.latestTuning ?? null]));
  const gaps = bracket => specs.filter(s => !expertRead(s, takes ?? [], bracket, scope, cutoff.get(s))).map(nameOf);
  const current = s => eligibleWriteup(s, scope, cutoff.get(s));
  return {
    cycle: label ?? phases.ptr.marker,
    total: specs.length,
    noWriteup: specs.filter(s => !current(s)).map(nameOf),
    noSetReview: specs.filter(s => {
      const p = current(s), r = s.ptrSetReview;
      return !(p?.set2 || p?.set4 || (r?.marker === scope.marker && r.asOf >= (scope.cycle.since ?? "")));
    }).map(nameOf),
    noRaidTake: gaps("raid"),
    noMplusTake: gaps("mplus"),
  };
}

/* What changed between two coverage reads of the same cycle, per list: specs that
   left a gap list (now covered) and specs that entered one (a take superseded or a
   writeup cleared). Null when either side has no open cycle. */
export function coverageDelta(before, after) {
  if (!before?.cycle || !after?.cycle) return null;
  const diff = key => ({
    was: before[key].length,
    now: after[key].length,
    covered: before[key].filter(n => !after[key].includes(n)),
    uncovered: after[key].filter(n => !before[key].includes(n)),
  });
  return { noWriteup: diff("noWriteup"), noSetReview: diff("noSetReview"), noRaidTake: diff("noRaidTake"), noMplusTake: diff("noMplusTake") };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const read = file => JSON.parse(readFileSync(path.join(root, "data", file), "utf8"));
  const coverage = cycleCoverage(read("specs.json"), read("creator-takes.json").takes ?? [], PHASES, read("ptr-builds.json"));
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(coverage, null, 2));
  } else if (!coverage.cycle) {
    console.log("No PTR cycle is open: the writeup and take lanes are dormant, not under-covered.");
  } else {
    const line = (title, list) =>
      console.log(`${title}: ${list.length} of ${coverage.total}${list.length ? `\n  ${list.join(", ")}` : ""}`);
    console.log(`${coverage.cycle} coverage from specs, creator takes and the patch feed`);
    console.log("Only opinions since a spec's latest tuning count here; the forecast counts an older one as half a voice. Set reviews are listed separately.");
    line("No writeup", coverage.noWriteup);
    line("No set review", coverage.noSetReview);
    line("No raid-scoped take", coverage.noRaidTake);
    line("No M+-scoped take", coverage.noMplusTake);
  }
}
