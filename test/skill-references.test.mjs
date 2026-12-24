/* The five refresh skills were split on 2026-12-24: a SKILL.md that a run reads in full, and
   reference/ files that hold the reasons, old cases and rare branches word for word. These tests
   hold what such a split can lose without anything turning red: a reference no run is sent to, a
   SKILL.md that grows back, and a pointer to a step or heading that is no longer there.
   None of them reads anything a nightly can change. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = file => path.join(ROOT, file);
const read = file => readFileSync(at(file), "utf8").replace(/\r\n/g, "\n");
const list = (dir, pattern) => existsSync(at(dir))
  ? readdirSync(at(dir)).filter(file => pattern.test(file)).map(file => `${dir}/${file}`) : [];

const skillFile = skill => `.claude/skills/${skill}/SKILL.md`;
const skills = readdirSync(at(".claude/skills")).filter(name => existsSync(at(skillFile(name))));
const referencesOf = skill => list(`.claude/skills/${skill}/reference`, /\.md$/);

/* Bytes with LF line ends, about a fifth above each file's size at the split. When a file reaches
   its limit, move the story into a reference and keep the rule in one line. Raise a limit only
   when the procedure itself has grown. */
const LIMIT = {
  "local-run": 30_000, "ptr-watch": 22_000, "watch-creators": 24_000,
  "refresh-tiers": 12_000, "refresh-metrics": 15_000
};

test("every reference file is linked from its SKILL.md, and says that SKILL.md wins", () => {
  for (const skill of Object.keys(LIMIT)) assert.ok(referencesOf(skill).length, `${skill} has no reference files`);
  for (const skill of skills) {
    const text = read(skillFile(skill));
    for (const file of referencesOf(skill)) {
      const link = `](reference/${path.basename(file)})`;
      assert.ok(text.includes(link), `${skillFile(skill)} never sends a run to ${file}: link it, with the case it is for`);
      assert.match(read(file).slice(0, 900), /SKILL\.md[\s\S]*wins/, `${file} does not say which file wins`);
    }
  }
});

test("every relative link in the skills resolves", () => {
  for (const file of skills.flatMap(skill => [skillFile(skill), ...referencesOf(skill)])) {
    for (const [, target] of read(file).matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)[^)]*\)/g)) {
      assert.ok(existsSync(path.resolve(path.dirname(at(file)), target)), `${file} links to ${target}, which does not exist`);
    }
  }
});

test("the daily part of each skill stays short", () => {
  for (const [skill, limit] of Object.entries(LIMIT)) {
    const bytes = Buffer.byteLength(read(skillFile(skill)));
    assert.ok(bytes <= limit, `${skillFile(skill)} is ${bytes} bytes, over its ${limit}: move the story into a reference/ file and keep the rule here in one line`);
  }
});

/* The rest finds its own cases: every "<skill> step N" and every <skill>, "Heading" written in the
   code, the workflows, the live runbooks and the skills themselves. The reference files are not
   read for pointers: they are kept as they were written. */
const names = `(${skills.join("|")})`;
const flat = text => text.replace(/\n[ \t]*(?:\/\/|\*|#|>)?[ \t]*/g, " ");
const NUMBERS = "(\\d+[a-z]?(?:(?:,? and |, )\\d+[a-z]?)*)";
const STEP_AFTER = new RegExp(`\\b${names}(?:'s)?(?: skill(?:'s)?)?(?:,? browser[- ]lane)?,? steps? ${NUMBERS}`, "g");
const STEP_BEFORE = new RegExp(`\\bsteps? ${NUMBERS} of the ${names} skill`, "g");
const HEADING = new RegExp(`\\b${names}(?: skill)?(?: SKILL\\.md)?(?:,| \\() ?"([^"]{4,80})"`, "g");

const stepsIn = text => [
  ...[...flat(text).matchAll(STEP_AFTER)].map(([, skill, steps]) => ({ skill, steps })),
  ...[...flat(text).matchAll(STEP_BEFORE)].map(([, steps, skill]) => ({ skill, steps }))
].flatMap(({ skill, steps }) => steps.split(/,? and |, /).map(step => ({ skill, step })));
const headingsIn = text => [...flat(text).matchAll(HEADING)].map(([, skill, heading]) => ({ skill, heading }));
const hasStep = (text, step) => new RegExp(`^(?: *(?:- )?(?:\\*\\*)?${step}[.)]|#+ (?:Step )?${step}\\b)`, "m").test(text);

const SELF = "test/skill-references.test.mjs";
const pointing = [
  ...list("src", /\.(?:mjs|js|html)$/), ...list("test", /\.mjs$/).filter(file => file !== SELF),
  ...list(".github/workflows", /\.yml$/), ...skills.map(skillFile),
  ...["CLAUDE.md", "README.md", "SOURCES.md", "docs/122-ptr-cycle-runbook.md", "docs/s3-flip-runbook.md"].filter(file => existsSync(at(file)))
];

test("the pointer patterns read the forms the repository uses", () => {
  assert.deepEqual(stepsIn("(refresh-tiers steps 2 and 5b)"), [{ skill: "refresh-tiers", step: "2" }, { skill: "refresh-tiers", step: "5b" }]);
  assert.deepEqual(stepsIn("the local-run\n   skill's step 5"), [{ skill: "local-run", step: "5" }]);
  assert.deepEqual(stepsIn("// local-run's\n// browser lane, step 7,"), [{ skill: "local-run", step: "7" }]);
  assert.deepEqual(stepsIn("browser-lane step 9 of the local-run skill"), [{ skill: "local-run", step: "9" }]);
  assert.deepEqual(stepsIn("watch-creators step\n   2(b)'s lane"), [{ skill: "watch-creators", step: "2" }]);
  assert.deepEqual(headingsIn("(ptr-watch, \"Official\n   revision ledger\")"), [{ skill: "ptr-watch", heading: "Official revision ledger" }]);
  assert.ok(hasStep("1. One\n   3e. **Bugs**", "3e") && hasStep("### 4 Land it", "4"));
  assert.ok(!hasStep("13. Thirteen\nsee step 3.", "3"));
});

test("every step another file points at is in the SKILL.md it names", () => {
  let found = 0;
  for (const file of pointing) {
    for (const { skill, step } of stepsIn(read(file))) {
      found++;
      assert.ok(hasStep(read(skillFile(skill)), step), `${file} points at ${skill} step ${step}, which ${skillFile(skill)} does not have`);
    }
  }
  assert.ok(found, "no pointer found: the patterns no longer read this repository");
});

test("every heading another file quotes is in the skill it names", () => {
  let found = 0;
  const words = text => text.replace(/[*`#]/g, "").replace(/\s+/g, " ").toLowerCase();
  for (const file of pointing) {
    for (const { skill, heading } of headingsIn(read(file))) {
      found++;
      const held = [skillFile(skill), ...referencesOf(skill)].some(target => words(read(target)).includes(words(heading)));
      assert.ok(held, `${file} points at ${skill}, "${heading}", which that skill does not have`);
    }
  }
  assert.ok(found, "no quoted heading found: the pattern no longer reads this repository");
  // The nightly's prompts name this block without quotes.
  if (read(".github/workflows/nightly.yml").includes("ptr-watch's open-cycle posture block")) {
    assert.match(read(skillFile("ptr-watch")), /^## .*OPEN-CYCLE POSTURE/m);
  }
});
