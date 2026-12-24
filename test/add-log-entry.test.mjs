import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { addEntry } from "../src/add-log-entry.mjs";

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

test("the CLI refuses the nightly and a skill without a log", async () => {
  const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "add-log-entry.mjs"), dir = await mkdtemp(path.join(tmpdir(), "log-entry-"));
  const run = (args, actions = "") => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: actions } });
  try {
    const file = path.join(dir, "no-such-skill.md");
    await writeFile(file, entry);
    assert.match(run([file]).stderr, /no log for a skill called "no-such-skill"/);
    assert.match(run([file], "true").stderr, /runNotes/);
    assert.match(run([]).stderr, /Usage/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
