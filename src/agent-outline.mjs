/* A safe outline of each nightly agent pass (owner decision 2026-12-15).
   Raw agent transcripts left the public artifacts on 2026-12-12 because they can carry
   third-party captions and page text, which also left a failed night with nothing to read.
   This writes one line per tool call: when it started, how long it ran, the tool's name and
   whether it failed. Nothing else leaves: no input, command, address, result or agent
   writing, and a tool name outside KNOWN_TOOLS prints as "other".

   It reads Claude Code's own session files. They are written line by line with a time on each,
   so a pass that was killed still has an outline; the action's execution file is written only
   when a pass ends, and the recovery pass overwrites it.
   Usage: node src/agent-outline.mjs <projects dir> <output file> */
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const KNOWN_TOOLS = Object.freeze(["Read", "Glob", "Grep", "Write", "Edit", "Bash", "WebFetch", "WebSearch"]);

const clock = ms => [3600000, 60000, 1000].map((unit, i) =>
  String(Math.floor(ms / unit) % (i ? 60 : 1000)).padStart(2, "0")).join(":");
const iso = ms => new Date(ms).toISOString().slice(0, 19) + "Z";

/* One session file → { start, end, steps }, or null when no line in it has a time. A line cut
   off by a kill, or any other line that is not JSON, is skipped. */
export function readSession(text) {
  const steps = new Map();
  let start = null, end = null;
  for (const line of text.split("\n")) {
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    const at = Date.parse(entry?.timestamp);
    if (!Number.isFinite(at)) continue;
    start = Math.min(start ?? at, at);
    end = Math.max(end ?? at, at);
    const content = entry.message?.content;
    for (const block of Array.isArray(content) ? content : []) {
      if (block?.type === "tool_use" && !steps.has(block.id)) {
        steps.set(block.id, { tool: KNOWN_TOOLS.includes(block.name) ? block.name : "other", at, took: null, result: "no result" });
      } else if (block?.type === "tool_result" && steps.get(block.tool_use_id)?.took === null) {
        const step = steps.get(block.tool_use_id);
        step.took = Math.max(0, at - step.at);
        step.result = block.is_error === true ? "failed" : "ok";
      }
    }
  }
  return start === null ? null : { start, end, steps: [...steps.values()] };
}

/* Sessions in the order they ran: the primary pass, then recovery when there was one. */
export function outline(sessions) {
  const passes = sessions.filter(Boolean).sort((a, b) => a.start - b.start);
  if (!passes.length) return "No agent session record was found.\n";
  return passes.map(({ start, end, steps }, i) => {
    const count = result => steps.filter(s => s.result === result).length;
    return [
      `Pass ${i + 1}: ${iso(start)} to ${iso(end)} (${clock(end - start)}), ` +
        `${steps.length} tool calls, ${count("failed")} failed, ${count("no result")} without a result`,
      "started   took      tool       result",
      ...steps.map(s => [clock(s.at - start), s.took === null ? "-".padEnd(8) : clock(s.took), s.tool.padEnd(9), s.result].join("  ")),
    ].join("\n") + "\n";
  }).join("\n");
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [dir, out] = process.argv.slice(2);
  if (!dir || !out) { console.error("usage: agent-outline.mjs <projects dir> <output file>"); process.exit(2); }
  const files = (await readdir(dir, { recursive: true }).catch(() => [])).filter(f => f.endsWith(".jsonl"));
  const text = outline(await Promise.all(files.map(async f => readSession(await readFile(path.join(dir, f), "utf8")))));
  await writeFile(out, text);
  console.log(text.split("\n").filter(line => /^(Pass|No agent)/.test(line)).join("\n"));
}
