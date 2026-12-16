import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { outline, readSession } from "../src/agent-outline.mjs";

const SECRET = "PRIVATE page text, caption or agent writing";
const line = (timestamp, ...content) => JSON.stringify({ type: "assistant", timestamp, cwd: SECRET, message: { content } });
const use = (id, name) => ({ type: "tool_use", id, name, input: { command: SECRET, url: "https://example.test/" + SECRET } });
const done = (id, is_error) => ({ type: "tool_result", tool_use_id: id, content: SECRET, ...(is_error === undefined ? {} : { is_error }) });

const primary = [
  line("2026-12-16T10:50:00.000Z", { type: "text", text: SECRET }),
  line("2026-12-16T10:50:05.000Z", use("a", "Read")),
  line("2026-12-16T10:50:06.400Z", done("a")),
  line("2026-12-16T10:51:00.000Z", use("b", "Bash"), use("c", SECRET)),
  line("2026-12-16T10:53:30.000Z", done("b", true)),
  line("2026-12-16T10:53:31.000Z", done("c", false)),
  line("2026-12-16T12:09:00.000Z", use("d", "WebFetch")),
  '{"timestamp":"2026-12-16T12:10:00.000Z","message":{"content":"' + SECRET, // cut off by the kill
].join("\n");
const recovery = line("2026-12-16T12:20:00.000Z", use("e", "Edit")) + "\n" + line("2026-12-16T12:20:01.000Z", done("e"));

test("an agent outline lists each call's tool, start, duration and result, and nothing else", () => {
  // Given out of order: the earlier session is always pass 1.
  const text = outline([readSession(recovery), readSession(primary)]);
  assert.equal(text, `Pass 1: 2026-12-16T10:50:00Z to 2026-12-16T12:09:00Z (01:19:00), 4 tool calls, 1 failed, 1 without a result
started   took      tool       result
00:00:05  00:00:01  Read       ok
00:01:00  00:02:30  Bash       failed
00:01:00  00:02:31  other      ok
01:19:00  -         WebFetch   no result

Pass 2: 2026-12-16T12:20:00Z to 2026-12-16T12:20:01Z (00:00:01), 1 tool calls, 0 failed, 0 without a result
started   took      tool       result
00:00:00  00:00:01  Edit       ok
`);
  assert.ok(!text.includes("PRIVATE") && !text.includes("example.test"));
});

test("the outline command reads a projects folder, and a missing or empty one says so", t => {
  const root = mkdtempSync(join(tmpdir(), "outline-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = dir => {
    const printed = execFileSync(process.execPath, [fileURLToPath(new URL("../src/agent-outline.mjs", import.meta.url)), dir, join(root, "out.txt")], { encoding: "utf8" });
    return { printed, written: readFileSync(join(root, "out.txt"), "utf8") };
  };
  assert.equal(run(join(root, "missing")).written, "No agent session record was found.\n");
  mkdirSync(join(root, "projects/-home-runner-work"), { recursive: true });
  writeFileSync(join(root, "projects/-home-runner-work/one.jsonl"), primary);
  writeFileSync(join(root, "projects/-home-runner-work/notes.txt"), SECRET);
  const { printed, written } = run(join(root, "projects"));
  assert.match(printed, /^Pass 1: .* 4 tool calls, 1 failed, 1 without a result\n$/);
  assert.match(written, /Bash       failed/);
  assert.ok(!(printed + written).includes("PRIVATE"));
});
