import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { addEntry, unqueued } from "../src/add-log-entry.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TODAY = "2026-12-24";
const log = "# run log\n\n## How to use this file\n\nNewest first.\n\n## 2026-12-23T17:35:11.000Z — nightly agent notes\n\n- quiet\n";
const entry = "## 2026-12-24 (~15:00 UTC, local run) — one build\n\n- a line\n";

test("an entry goes above the newest dated one, below the log's own headings", () => {
  const out = addEntry(log, entry, TODAY);
  assert.equal(out, log.replace("## 2026-12-23T", entry + "\n## 2026-12-23T"));
  assert.throws(() => addEntry(out, entry, TODAY), /already in the log/);
});

test("the log keeps its line endings, whichever ones the entry came with", () => {
  const crlf = log.replace(/\n/g, "\r\n");
  for (const e of [entry, entry.replace(/\n/g, "\r\n")]) assert.equal(addEntry(crlf, e, TODAY), addEntry(log, entry, TODAY).replace(/\n/g, "\r\n"));
});

test("a log that lists its entries takes one in the same form", () => {
  const list = "# scan log\n\n- 2026-12-23 (local) · scanned\n  more\n";
  assert.equal(addEntry(list, "- 2026-12-24 (local) · scanned\n  - a detail\n", TODAY), "# scan log\n\n- 2026-12-24 (local) · scanned\n  - a detail\n- 2026-12-23 (local) · scanned\n  more\n");
  assert.throws(() => addEntry(list, entry, TODAY), /must open with "- YYYY-MM-DD"/);
});

test("an undated, future or double entry is refused, and so is a log with no entries", () => {
  assert.throws(() => addEntry(log, "- a line", TODAY), /must open with "## YYYY-MM-DD"/);
  assert.throws(() => addEntry(log, entry.replace("12-24", "12-25"), TODAY), /in the future/);
  assert.throws(() => addEntry(log, entry + "\n## 2026-12-22 — another\n", TODAY), /more than one entry/);
  assert.throws(() => addEntry("# empty\n", entry, TODAY), /no dated entry/);
});

test("a video named for the next run that no lane holds is called out; words, held ids and other lines are not", async () => {
  const known = new Map([["heldByALan1", "queued"]]);
  const text = `${entry}- Read 4Lines8ago1 today.\n- **Next run, first:** uYcIqWZNGek, heldByALan1 and\n  youtu.be/-75RUjAWXnk?t=5, then Restoration (speculative), MOARCOOKIEZ and uYcIqWZNGek.\n- Audit clean: aa1-G2YPyeY\n`;
  assert.deepEqual(unqueued(text, known), ["uYcIqWZNGek", "-75RUjAWXnk"]);
  assert.deepEqual(unqueued(text.replace(/\n/g, "\r\n"), known), ["uYcIqWZNGek", "-75RUjAWXnk"]);
  assert.deepEqual(unqueued(entry, known), []);
  const [line] = /- \*\*Next run[^*]*\*\*/.exec(await readFile(path.join(ROOT, ".claude", "skills", "watch-creators", "SKILL.md"), "utf8")) ?? [];
  assert.deepEqual(unqueued(`${entry}${line} uYcIqWZNGek\n`, known), ["uYcIqWZNGek"], "the line the skill asks for must be one this script reads");
});

test("the CLI adds the entry and prints the video that is not queued", async () => {
  // In a copy: a run that succeeds writes to the log beside the script.
  const dir = await realpath(await mkdtemp(path.join(tmpdir(), "log-entry-"))), home = path.join(dir, ".claude", "skills", "watch-creators"), file = path.join(dir, "watch-creators.md");
  try {
    await cp(path.join(ROOT, "src"), path.join(dir, "src"), { recursive: true, filter: from => path.basename(from) !== "assets" });
    for (const folder of [home, path.join(dir, "data")]) await mkdir(folder, { recursive: true });
    await writeFile(path.join(home, "log.md"), log);
    await writeFile(path.join(dir, "data", "pending-transcripts.json"), JSON.stringify({ videos: [{ id: "heldByALan1" }], skipped: [], seen: [] }));
    await writeFile(path.join(dir, "data", "creator-takes.json"), JSON.stringify({ takes: [], metaNotes: [] }));
    await writeFile(file, `${entry}- **Next run, first:** heldByALan1, uYcIqWZNGek\n`);
    const r = spawnSync(process.execPath, [path.join(dir, "src", "add-log-entry.mjs"), file], { encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "" } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^✓ entry added to watch-creators\n! named for the next run but not queued: uYcIqWZNGek\n/);
    assert.match(await readFile(path.join(home, "log.md"), "utf8"), /heldByALan1, uYcIqWZNGek\n\n## 2026-12-23T/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("the CLI refuses the nightly and a skill without a log", async () => {
  const cli = path.join(ROOT, "src", "add-log-entry.mjs"), dir = await mkdtemp(path.join(tmpdir(), "log-entry-"));
  const run = (args, actions = "") => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: actions } });
  try {
    const file = path.join(dir, "no-such-skill.md");
    await writeFile(file, entry);
    assert.match(run([file]).stderr, /no log for a skill called "no-such-skill"/);
    assert.match(run([file], "true").stderr, /runNotes/);
    assert.match(run([]).stderr, /Usage/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
