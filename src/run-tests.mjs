/* The local test run, `npm run test:quiet`: the same suite as `npm test`, in about half the time,
   with one compact report (src/quiet-reporter.mjs).

   WHY. `node --test` runs FILES side by side and the tests inside one file one after another, so
   the slowest file sets the time: test/ui-invariants.test.mjs was still going long after the others
   had finished (2026-12-28).

   HOW. Each file named in SPLIT runs as several processes, each with a share of its tests. A share
   is a list of names, taken from the lines that declare a test with a plain string. The last part
   is told to SKIP what the others hold instead of being given a list, so a test with a generated
   name, or one declared in a way this file does not know, still runs there.

   A split can go wrong quietly, so three things turn a run red that a plain run cannot have: a
   test that ran in two parts, a declared name that ran in none, and a part in which nothing ran.

   This is the LOCAL lane. `npm test`, CI, the deploy and the publish gates still run plain
   `node --test`, and so does this script wherever a split is no use: with arguments, in CI, or
   without Playwright, which is also how the nightly's agent runs it.

   Usage: npm run test:quiet
          npm run test:quiet -- test/build.test.mjs      any `node --test` argument, in one plain run
          npm run test:quiet -- --test-concurrency=1     one file at a time, nothing split */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { run } from "node:test";
import { fileURLToPath } from "node:url";
import quietReporter from "./quiet-reporter.mjs";

/* The files that would otherwise set the time, each with its number of parts. Each part of a browser
   file opens a browser of its own. More parts save nothing: the processor is already the limit for
   all but the last seconds of a run (2026-12-28). */
export const SPLIT = {
  "test/ui-invariants.test.mjs": 5,
  "test/landing-ui.test.mjs": 4,
  "test/validate.test.mjs": 2,
};

/* Node's own default (kDefaultPattern in its test runner), which it does not export.
   test/run-tests.test.mjs compares the two on a small tree. */
const TEST_FILES = "**/{test,test/**/*,test-*,*[._-]test}.{js,mjs,cjs}";

const testFiles = () => fs.globSync(TEST_FILES, { exclude: name => name === "node_modules" })
  .map(file => file.replaceAll("\\", "/")).sort();

/* The names declared by a plain string at the start of a line: test("…"), or the helpers that
   pass their first argument on to it. */
export function declaredNames(source) {
  const names = [];
  for (const [, literal] of source.matchAll(/^(?:test|ui|wclUi)\(("(?:[^"\\\r\n]|\\.)*")/gm)) {
    // A few JavaScript escapes are not JSON. Such a test is left to the last part.
    try { names.push(JSON.parse(literal)); } catch { /* see above */ }
  }
  return names;
}

const exactly = names => new RegExp(`^(?:${names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})$`);

/* Options for run(), one object per part. Names are dealt out like cards, so that neighbours,
   which often test the same slow thing, land in different parts. */
export function partsOf(source, count) {
  const names = declaredNames(source);
  /* A pattern also reaches subtests, and cannot tell two tests of one name apart. So a name that
     stands in the file more than once is never given to a part, which leaves it to the last. */
  const own = names.filter(n => source.split(JSON.stringify(n)).length === 2);
  const parts = Math.max(1, Math.min(count, own.length));
  const shares = Array.from({ length: parts - 1 }, (_, i) => own.filter((_, at) => at % parts === i));
  return [...shares.map(share => ({ testNamePatterns: [exactly(share)] })),
    parts > 1 ? { testSkipPatterns: [exactly(shares.flat())] } : {}];
}

/* What went wrong with a split, as lines to print. `ran` holds the top-level names each part reported. */
export function splitProblems(file, source, ran) {
  const parts = new Map();
  ran.forEach((names, i) => { for (const name of new Set(names)) parts.set(name, [...(parts.get(name) ?? []), i + 1]); });
  const list = names => names.length <= 5 ? names.join("; ") : `${names.slice(0, 5).join("; ")} +${names.length - 5} more`;
  const twice = [...parts].filter(([, at]) => at.length > 1).map(([name, at]) => `${name} [parts ${at.join(", ")}]`);
  const never = [...new Set(declaredNames(source))].filter(name => !parts.has(name));
  const empty = ran.flatMap((names, i) => names.length ? [] : [i + 1]);
  return [
    ...(twice.length ? [`✖ ${twice.length} ran in more than one part: ${list(twice)}  (${file})`] : []),
    ...(never.length ? [`✖ ${never.length} declared but never ran: ${list(never)}  (${file})`] : []),
    ...(empty.length ? [`✖ nothing ran in part ${empty.join(", ")} of ${ran.length}  (${file})`] : []),
  ];
}

async function runJob(job) {
  const file = path.normalize(job.file), events = [];
  let summary = null;
  for await (const event of run({ files: [file], concurrency: false, ...job.options })) {
    if (event.type === "test:pass" || event.type === "test:fail") events.push(event);
    else if (event.type === "test:summary" && !event.data.file) summary = event.data;
  }
  // A process that ran no test, or crashed, is reported as one test named after the file.
  const names = events.filter(e => e.data.nesting === 0 && e.data.name !== file).map(e => e.data.name);
  return { ...job, events, summary, names };
}

/* The whole suite of the current folder. Prints the report, and returns { ok, jobs }. It runs fewer
   processes at once than `node --test` would (all logical cores but one): with several browsers among
   them, 15 took as long as 11 on 16 logical cores and twice the memory. */
export async function runTests({ split = SPLIT, atOnce = Math.max(1, Math.floor(os.availableParallelism() * 3 / 4)) } = {}) {
  const started = performance.now(), print = text => process.stdout.write(text);
  const sources = new Map();
  const jobs = testFiles().flatMap(file => {
    if (!split[file]) return [{ file, options: {} }];
    sources.set(file, fs.readFileSync(file, "utf8"));
    return partsOf(sources.get(file), split[file]).map(options => ({ file, options }));
  });

  // The split files go first: they are the long ones. Every run() listens on the process while it lasts.
  process.setMaxListeners(Math.max(process.getMaxListeners(), atOnce + 10));
  const waiting = [...jobs.keys()].sort((a, b) => sources.has(jobs[b].file) - sources.has(jobs[a].file) || a - b);
  const done = [];
  const work = async () => { for (let at; (at = waiting.shift()) !== undefined;) done[at] = await runJob(jobs[at]); };
  await Promise.all(Array.from({ length: atOnce }, work));

  // One report in file order, whichever finished first, so two runs of the same tree read the same.
  const counts = {};
  for (const { summary } of done) for (const [key, n] of Object.entries(summary?.counts ?? {})) counts[key] = (counts[key] ?? 0) + n;
  const events = done.flatMap(job => job.events);
  events.push({ type: "test:summary", data: { counts, duration_ms: performance.now() - started } });
  for await (const text of quietReporter(events)) print(text);

  const problems = [...sources].flatMap(([file, source]) =>
    splitProblems(file, source, done.filter(job => job.file === file).map(job => job.names)));
  for (const job of done) if (!job.summary) problems.push(`✖ ended without a summary  (${job.file})`);
  if (problems.length) print(`\n${problems.join("\n")}\n# The split run is not a full run. \`npm test\` runs the same tests unsplit.\n`);
  return { ok: done.length > 0 && !problems.length && done.every(job => job.summary.success), jobs: done };
}

/* Why a plain `node --test` serves better here, or null. */
export function plainReason({ args, env, playwright }) {
  if (args.length) return "arguments";
  if (env.CI) return "CI";
  if (!playwright) return "no Playwright";
  if (!fs.globSync) return "Node before 22";
  return null;
}

const hasPlaywright = () => {
  try { return !!createRequire(import.meta.url).resolve("playwright"); } catch { return false; }
};

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (plainReason({ args, env: process.env, playwright: hasPlaywright() })) {
    const plain = spawnSync(process.execPath, ["--test", "--test-reporter=./src/quiet-reporter.mjs", ...args], { stdio: "inherit" });
    process.exitCode = plain.status ?? 1;
  } else {
    // Red until the whole run has said otherwise: a run that stops half way must not read as a pass.
    process.exitCode = 1;
    if ((await runTests()).ok) process.exitCode = 0;
  }
}
