import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs, { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SPLIT, declaredNames, partsOf, plainReason, splitProblems } from "../src/run-tests.mjs";

/* The local run splits slow test files by test name. What matters is that a split run is the same
   run: the same tests, each once, the same counts and the same verdict as plain `node --test`. */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/* package.json allows Node 20, where run-tests.mjs starts a plain run. An empty object, because a
   `skip` key skips whatever its value is. */
const splits = fs.globSync ? {} : { skip: "Node before 22 cannot split a run" };
const RUNNER = pathToFileURL(path.join(ROOT, "src", "run-tests.mjs")).href;

/* A small project in a temporary folder, never under test/, where the real suite would run it. */
function tree(t, files) {
  const dir = mkdtempSync(path.join(tmpdir(), "run-tests-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), text);
  }
  return dir;
}

/* Each run gets a process of its own, without the mark `node --test` leaves in the environment:
   with it, a nested run reports nothing (test/quiet-reporter.test.mjs). */
function node(dir, ...args) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8", env });
  return { code: r.status, out: r.stdout + r.stderr };
}
// From a file, not -e: run() hands this process's own flags on to every test file it starts.
const splitRun = (dir, split) => {
  writeFileSync(path.join(dir, "driver.mjs"), `import { runTests } from ${JSON.stringify(RUNNER)};
const { ok, jobs } = await runTests({ split: ${JSON.stringify(split)} });
console.log("RAN " + JSON.stringify(jobs.map(j => [j.file, j.names])));
process.exitCode = ok ? 0 : 1;`);
  return node(dir, "driver.mjs");
};
const ranIn = out => JSON.parse(out.match(/^RAN (.*)$/m)[1]);
const counts = out => Object.fromEntries(["tests", "pass", "fail", "skipped"].map(key =>
  [key, Number(out.split("\n").filter(l => l.startsWith("# ")).join("\n").match(new RegExp(`\\b${key} (\\d+)`))?.[1])]));

const MIXED = `import { test } from "node:test";
import assert from "node:assert/strict";
const ui = (name, fn) => test(name, fn);
test("plain", () => {});
test("signs: (a|b) [c] 1.5 — \\"quoted\\" / $x ^y", () => {});
ui("through a helper", () => {});
test("has subtests", async t => {
  await t.test("one of a kind", () => {});
  await t.test("shares a name", () => {});
});
test("shares a name", () => {});
test("skips itself", t => t.skip("not today"));
for (const n of [1, 2]) test(\`generated \${n}\`, () => {});
`;

test("a split run is the plain run: the same files, the same tests once each, the same counts", splits, t => {
  const ok = `import { test } from "node:test"; test("ran", () => {});\n`;
  const dir = tree(t, {
    "test/mixed.test.mjs": MIXED,
    "test/fixtures/helper.mjs": "export const nothing = 1;\n",
    "test/deep/any-name.js": ok, "src/beside_test.mjs": ok, "src/test-first.cjs": `require("node:test")("ran", () => {});\n`,
    "src/not-one.mjs": "throw new Error('not a test file');\n",
    "node_modules/pkg/test/theirs.test.mjs": "throw new Error('not ours');\n",
    ".hidden/worktree/test/theirs.test.mjs": "throw new Error('not ours');\n",
  });
  const plain = node(dir, "--test", `--test-reporter=${pathToFileURL(path.join(ROOT, "src", "quiet-reporter.mjs")).href}`);
  const split = splitRun(dir, { "test/mixed.test.mjs": 3 });
  assert.equal(plain.code, 0, plain.out);
  assert.equal(split.code, 0, split.out);
  assert.deepEqual(counts(split.out), counts(plain.out));
  assert.match(split.out, /# 1 skipped \(UI invariants ran\): skips itself/);

  const parts = ranIn(split.out).filter(([file]) => file === "test/mixed.test.mjs").map(([, names]) => names);
  assert.equal(parts.length, 3);
  assert.ok(parts.every(names => names.length), "every part has work");
  assert.deepEqual(parts.flat().sort(), [...declaredNames(MIXED), "generated 1", "generated 2"].sort());
  assert.deepEqual(parts[1], [`signs: (a|b) [c] 1.5 — "quoted" / $x ^y`, "skips itself"], "a part runs its own share, whatever signs a name holds");
  assert.ok(parts[2].includes("generated 1") && parts[2].includes("shares a name"),
    "a name no part can be given by itself goes to the last one");
});

test("a failure in any part, and a part that crashes, turn the run red", splits, t => {
  const files = body => ({ "test/slow.test.mjs": `import { test } from "node:test";\nimport assert from "node:assert/strict";\n${body}` });
  for (const at of [0, 1, 2]) {
    const dir = tree(t, files([0, 1, 2].map(n => `test("number ${n}", () => assert.equal(${n}, ${n === at ? 9 : n}));`).join("\n")));
    const r = splitRun(dir, { "test/slow.test.mjs": 3 });
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, new RegExp(`✖ number ${at} {2}\\(test/slow\\.test\\.mjs\\)`));
    assert.match(r.out, /# tests 3 \| pass 2 \| fail 1/);
  }
  const dir = tree(t, files(`test("fine", () => {});\ntest("leaves", () => process.exit(7));\n`));
  const r = splitRun(dir, { "test/slow.test.mjs": 2 });
  assert.equal(r.code, 1, r.out);
});

test("a declared test that no part ran turns a run without a failure red, by name", splits, t => {
  const dir = tree(t, { "test/slow.test.mjs": `import { test } from "node:test";
test("first", () => {});
test("second", () => {});
if (process.env.NEVER_SET) {
test("only declared", () => {});
}
` });
  const r = splitRun(dir, { "test/slow.test.mjs": 2 });
  assert.match(r.out, /\| fail 0 \|/);
  assert.match(r.out, /✖ 1 declared but never ran: only declared {2}\(test\/slow\.test\.mjs\)/);
  assert.equal(r.code, 1, "the count line alone looks green, so the exit code has to say it");
});

test("a test that ran in two parts, and a part in which nothing ran, are named", () => {
  const source = `test("a", f);\ntest("b", f);\n`;
  assert.deepEqual(splitProblems("x", source, [["a"], ["b", "generated"]]), []);
  assert.deepEqual(splitProblems("x", source, [["a"], ["a", "b"]]), ["✖ 1 ran in more than one part: a [parts 1, 2]  (x)"]);
  assert.deepEqual(splitProblems("x", source, [["a", "b"], []]), ["✖ nothing ran in part 2 of 2  (x)"]);
  assert.match(splitProblems("x", source, [["a"]])[0], /never ran: b /);
});

test("only a name that stands in the file once is given to a part", () => {
  const source = `test("a", f);\r\nui("b", f);\nwclUi("c", f);\n  test("indented", f);\nother("d", f);\ntest(\`t\`, f);\ntest("a", f);\nx.test("b", f);\n`;
  assert.deepEqual(declaredNames(source), ["a", "b", "c", "a"]);
  assert.deepEqual(partsOf(source, 4), [{}], "one usable name is not worth a split");
  const parts = partsOf(`test("a", f);\ntest("b", f);\ntest("c", f);\ntest("d", f);\n`, 3);
  assert.deepEqual(parts, [{ testNamePatterns: [/^(?:a|d)$/] }, { testNamePatterns: [/^(?:b)$/] }, { testSkipPatterns: [/^(?:a|d|b)$/] }]);
});

test("only a bare local run with Playwright is split; every gate still runs plain node --test", () => {
  const local = { args: [], env: {}, playwright: true };
  assert.equal(plainReason(local), fs.globSync ? null : "Node before 22");
  assert.ok(plainReason({ ...local, args: ["--test-concurrency=1"] }));
  assert.ok(plainReason({ ...local, env: { CI: "true" } }));
  assert.ok(plainReason({ ...local, playwright: false }));

  const { scripts } = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(scripts.test, "node --test");
  assert.equal(scripts["test:quiet"], "node src/run-tests.mjs");
  for (const file of Object.keys(SPLIT)) assert.ok(existsSync(path.join(ROOT, file)), `${file} is gone, so its line in SPLIT does nothing`);
});
