import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { MIN_RANK_N, EXPERT_QUORUM, PROJECTION_VERSION } from "../src/render.mjs";

/* Pin the NUMERIC claims CLAUDE.md makes about values that live in code or data
   (2026-08-15 context audit).
 *
 * WHY. CLAUDE.md is loaded into every session and is the first thing any agent
 * believes about this project, but until now nothing checked it against reality —
 * `grep -rn "CLAUDE.md" test/` returned zero hits. The audit that added this file
 * found three live drifts by hand: it described the Icy Veins PTR scale as "6-band"
 * after commit 521ceaf widened it to seven, refresh-tiers/SKILL.md still called the
 * LIVE Icy Veins scale five-band when it is also seven, and the UI-invariant count
 * was wrong. All had been wrong for days in the file every run reads first.
 *
 * SCOPE — deliberately narrow. Only claims that are (a) written as a specific number
 * or tier list in CLAUDE.md and (b) mechanically owned by a file that can be read
 * here. Prose judgements are not pinnable and are not pinned.
 *
 * NOT PINNED ON PURPOSE: the test/skip COUNTS in the Layout section. Those move with
 * every added test — this very file moved the total from 392 to 398 the hour it was
 * written — and CLAUDE.md already tells the reader to "treat any pass/skip COUNT
 * written here as stale on sight and read it off the run instead". A disclaimer is the
 * honest handling for a genuinely volatile number; pinning it would red the suite every
 * time someone adds a test.
 *
 * NEVER PINNED: a value the nightly can move. The nightly ships data/ and skill logs and
 * never CLAUDE.md, so a pin on agent-writable data fails publish Gate 1 the night the
 * data moves and discards that night (2026-12-07, the take-coverage counts). Every owner
 * below is code, the gate contract or the scales, which Gate 0 keeps out of the agent's
 * reach. The last test in this file holds that line for the coverage counts.
 *
 * WHEN THIS FAILS: the owning value moved and the prose did not. Fix the prose — do
 * NOT relax the assertion. That is the whole point of the file.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const claudeMd = await readFile(path.join(ROOT, "CLAUDE.md"), "utf8");
const scales = JSON.parse(await readFile(path.join(ROOT, "data/scales.json"), "utf8"));
const specs = JSON.parse(await readFile(path.join(ROOT, "data/specs.json"), "utf8"));
const required = JSON.parse(
  await readFile(path.join(ROOT, "data/required-sources.json"), "utf8"),
);

/* Locate a claim by a distinctive phrase and pull the number out of it, so the failure
   message can quote the actual sentence rather than just a line number. */
function claim(pattern, label) {
  const match = claudeMd.match(pattern);
  assert.ok(
    match,
    `CLAUDE.md no longer contains the ${label} claim (pattern ${pattern}). If the ` +
      `sentence was reworded, update this pattern; if the claim was deliberately ` +
      `removed, delete this assertion.`,
  );
  const line = claudeMd.slice(0, match.index).split("\n").length;
  return { value: Number(match[1]), text: match[0].replace(/\s+/g, " "), line };
}

test("CLAUDE.md: projection constants match src/render.mjs", () => {
  const quorum = claim(/`EXPERT_QUORUM` = (\d+)/, "EXPERT_QUORUM");
  assert.equal(
    quorum.value,
    EXPERT_QUORUM,
    `CLAUDE.md:${quorum.line} says "${quorum.text}" but render.mjs exports ` +
      `EXPERT_QUORUM = ${EXPERT_QUORUM}.`,
  );

  const minRank = claim(/`MIN_RANK_N` is (\d+)/, "MIN_RANK_N");
  assert.equal(
    minRank.value,
    MIN_RANK_N,
    `CLAUDE.md:${minRank.line} says "${minRank.text}" but render.mjs exports ` +
      `MIN_RANK_N = ${MIN_RANK_N}.`,
  );

  const version = claim(/PROJECTION_VERSION (\d+)/, "PROJECTION_VERSION");
  assert.equal(
    version.value,
    PROJECTION_VERSION,
    `CLAUDE.md:${version.line} says "${version.text}" but render.mjs exports ` +
      `PROJECTION_VERSION = ${PROJECTION_VERSION}. The version log beside the constant ` +
      `is authoritative; CLAUDE.md's prose is not.`,
  );
});

test("CLAUDE.md: the consensus S band threshold matches data/scales.json", () => {
  const sBand = scales.consensus.bands.find((b) => b.tier === "S");
  assert.ok(sBand, "data/scales.json has no S band in consensus.bands");

  /* This number is mirrored in prose in THREE places by design — CLAUDE.md, the
     always-visible note above the grid, and the legend's band line — because a visitor
     reading a stale threshold off the page is the misattribution problem the column
     qualifiers exist to prevent. */
  const stated = claim(/S from (\d+) up/, "consensus S band");
  assert.equal(
    stated.value,
    sBand.min,
    `CLAUDE.md:${stated.line} says "${stated.text}" but scales.json puts the S band at ` +
      `min ${sBand.min}. src/template.html mirrors this number twice more — fix all three.`,
  );
});

test("CLAUDE.md: the retired icyveins-ptr scale is retained in data/scales.json", () => {
  // The band-count prose pin retired with the source (post-flip routines pass,
  // 2026-08-18): CLAUDE.md no longer states a band count because the source left the
  // registry at the flip. The scale itself is DELIBERATELY kept as the template for the
  // next cycle's era-gated source — this assertion is what stops a cleanup pass from
  // deleting it, and CLAUDE.md's sources.json section documents the retention.
  const scale = scales.scales["icyveins-ptr"];
  assert.ok(scale, "data/scales.json has no icyveins-ptr scale — it is retained on purpose (see CLAUDE.md's sources.json section)");
  assert.ok(
    /scale deliberately REMAINS in\s*`data\/scales\.json`/.test(claudeMd.replace(/\r\n/g, "\n")),
    "CLAUDE.md no longer documents that the icyveins-ptr scale is deliberately retained",
  );
});

test("CLAUDE.md: the roster size matches data/specs.json", () => {
  const stated = claim(/The (\d+)-spec roster is Midnight-era/, "roster size");
  assert.equal(
    stated.value,
    specs.length,
    `CLAUDE.md:${stated.line} says "${stated.text}" but data/specs.json holds ` +
      `${specs.length} specs.`,
  );
});

test("CLAUDE.md: the heartbeat threshold matches data/required-sources.json", () => {
  /* CLAUDE.md names required-sources.json as "the single source of truth for the
     number", which is exactly the kind of claim that rots silently. */
  /* \s+ not a literal space: CLAUDE.md hard-wraps, and this claim happens to straddle
     a line break. Every pattern here must survive rewrapping. */
  /* The date is matched, not pinned: the threshold moved (36 -> 30 -> 28 -> 26), and the
     claim re-anchors on each change's date. The NUMBER is what this test holds. */
  const stated = claim(/\((\d+)h since\s+\d{4}-\d{2}-\d{2}/, "maxRunAgeHours");
  assert.equal(
    stated.value,
    required.maxRunAgeHours,
    `CLAUDE.md:${stated.line} says "${stated.text}" but required-sources.json sets ` +
      `maxRunAgeHours = ${required.maxRunAgeHours}.`,
  );
});

test("CLAUDE.md: the per-source churn limits match data/required-sources.json", () => {
  /* The limits live in the contract file (sourceChurn, audit 2026-10-04 F2) and CLAUDE.md
     states both in prose, the same rot risk as the heartbeat number above. */
  const changed = claim(
    /fails\s+when\s+more\s+than\s+(\d+)\s+of\s+its\s+letters\s+changed/,
    "sourceChurn.maxChangedLetters",
  );
  assert.equal(
    changed.value,
    required.sourceChurn.maxChangedLetters,
    `CLAUDE.md:${changed.line} says "${changed.text}" but required-sources.json sets ` +
      `sourceChurn.maxChangedLetters = ${required.sourceChurn.maxChangedLetters}.`,
  );
  const twoStep = claim(
    /or\s+more\s+than\s+(\d+)\s+of\s+them\s+moved\s+two\s+or\s+more\s+places/,
    "sourceChurn.maxTwoStepChanges",
  );
  assert.equal(
    twoStep.value,
    required.sourceChurn.maxTwoStepChanges,
    `CLAUDE.md:${twoStep.line} says "${twoStep.text}" but required-sources.json sets ` +
      `sourceChurn.maxTwoStepChanges = ${required.sourceChurn.maxTwoStepChanges}.`,
  );
});

test("CLAUDE.md: every tier-list scale it names still exists in data/scales.json", () => {
  /* Guards the other direction: a source removed from scales.json while CLAUDE.md
     still describes it as live. */
  const named = ["icyveins", "icyveins-ptr", "method", "archon", "wowhead"];
  for (const id of named) {
    assert.ok(
      scales.scales[id],
      `CLAUDE.md describes "${id}" as a scale but data/scales.json has no such entry. ` +
        `Either the source was removed and CLAUDE.md still names it, or the id changed.`,
    );
  }
});

test("CLAUDE.md: coverage counts are computed, never hand-kept", async () => {
  /* Until 2026-12-07 this test pinned two hand-kept counts in CLAUDE.md ("**N** specs have
     no writeup", "**N** specs have no RAID-scoped take") against what expertRead returns.
     The pin did its job against people: the sentence had gone stale four times before it
     existed. It also did something nobody intended. The nightly ships data/ and skill
     logs and can never ship CLAUDE.md, so a night that landed a spec's first raid-scoped
     take moved the data and could not move the prose: publish Gate 1 failed here and the
     whole night was thrown away (run 47949597099, Fury Warrior, 24 -> 23). The agent had
     corrected the prose on its own runner, which is why its completion gate passed and
     why the failure only showed in publish. With a cycle open that happens on every night
     coverage moves.

     Owner decision 2026-12-07: the counts are computed (src/coverage.mjs: `npm run
     coverage`, and a line in the nightly digest) and CLAUDE.md states none. So the pin is
     turned around. A coverage count written into CLAUDE.md fails here whether it is
     right or wrong today, because the first night it becomes wrong nothing automated can
     fix it. That keeps a stale claim out of a human commit, which is what the old pin
     was for, and it cannot be moved by anything the nightly is able to write.

     WHEN THIS FAILS: delete the count from the prose and point at `npm run coverage`.
     Do not restore the old assertion. History that carries no present-tense count ("one
     spec with no writeup" about a closed cycle) is fine and does not match. */
  const NUMBER = "(?:\\*\\*)?(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|\\d+)(?:\\*\\*)?";
  const GAP = "(?:writeup|(?:raid|RAID|M\\+|mplus)(?:-scoped)?\\s+(?:take|one))";
  const handKept = new RegExp(`${NUMBER}\\s+specs?\\s+(?:has|have)\\s+no\\s+${GAP}`, "g");
  const found = [...claudeMd.matchAll(handKept)].map(m => {
    const line = claudeMd.slice(0, m.index).split("\n").length;
    return `CLAUDE.md:${line} "${m[0].replace(/\s+/g, " ")}"`;
  });
  assert.deepEqual(found, [],
    `CLAUDE.md states a coverage count by hand again: ${found.join("; ")}. The nightly ` +
      `cannot edit CLAUDE.md, so a hand-kept count fails publish the first night coverage ` +
      `moves (2026-12-07). Remove the count and point at \`npm run coverage\`.`);

  /* The prose has to say where the numbers DO come from, or removing them just hides the
     gap list from every session that reads this file first. */
  assert.match(claudeMd, /npm run coverage/,
    "CLAUDE.md no longer names `npm run coverage`, the computed source of the coverage counts.");
  const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.scripts?.coverage, "node src/coverage.mjs",
    "package.json no longer defines the `coverage` script CLAUDE.md points at.");

  /* And the computed source must agree with the definition the old pin used, on the real
     data: expertRead per bracket for takes, a null spec.ptr for writeups. */
  const { expertRead, PHASES } = await import("../src/render.mjs");
  const { cycleCoverage } = await import("../src/coverage.mjs");
  const takes = JSON.parse(
    await readFile(path.join(ROOT, "data/creator-takes.json"), "utf8"),
  ).takes ?? [];
  const coverage = cycleCoverage(specs, takes);
  if (!PHASES.ptr) {
    // Cycle closed: the lane is dormant, and the computed read says so instead of 40 gaps.
    assert.deepEqual(
      [coverage.cycle, coverage.noWriteup, coverage.noRaidTake, coverage.noMplusTake],
      [null, null, null, null]);
    return;
  }
  const name = s => `${s.spec} ${s.class}`;
  assert.deepEqual(coverage.noWriteup, specs.filter(s => !s.ptr).map(name));
  assert.deepEqual(coverage.noRaidTake, specs.filter(s => !expertRead(s, takes, "raid")).map(name));
  assert.deepEqual(coverage.noMplusTake, specs.filter(s => !expertRead(s, takes, "mplus")).map(name));
});

test("CLAUDE.md stays short enough to load in every session", () => {
  /* It reached 189 KB by 2026-12-15 because every change added its history here. Only people
     edit it (the nightly never ships it), so this cannot cost a night. WHEN THIS FAILS: move
     the reasons and measurements to docs/project-record.md and keep the rule. */
  const GUIDE_LIMIT = 40 * 1024;
  const size = Buffer.byteLength(claudeMd.replace(/\r\n/g, "\n"));
  assert.ok(size <= GUIDE_LIMIT,
    `CLAUDE.md is ${size} bytes, over the ${GUIDE_LIMIT} limit. Move history to docs/project-record.md.`);
});
