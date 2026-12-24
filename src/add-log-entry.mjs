/* Put a local run's entry at the top of each skill log it names.
   Usage: node src/add-log-entry.mjs <dir>/<skill>.md [<dir>/<skill>.md …]
            each file holds one entry, and its name says which log it goes to:
            ptr-watch.md goes to .claude/skills/ptr-watch/log.md

   An entry opens the way that log's others do: "## 2026-12-24 (~15:00 UTC, local run) — …",
   or "- 2026-12-24 (…" in discord-scan's log. All files are checked before any log changes,
   the log keeps its own line endings, and an entry that is already there is refused.
   Local runs only: the nightly may not write under .claude/, so its notes go in the
   manifest's runNotes and the publish step copies them here.

   Exit 0: every entry is in its log. Exit 1: refused; no log changed. */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OPENS = /^(## |- )(\d{4}-\d{2}-\d{2})/;
const lf = text => String(text).replace(/\r\n/g, "\n");

export function addEntry(log, entry, today = new Date().toISOString().slice(0, 10)) {
  const text = lf(log), body = lf(entry).trim(), title = body.split("\n")[0], opens = OPENS.exec(title);
  const at = text.search(new RegExp(OPENS.source, "m")), style = OPENS.exec(text.slice(Math.max(at, 0)))?.[1];
  if (at < 0) throw new Error("no dated entry found in the log, so nowhere to put this one");
  if (opens?.[1] !== style) throw new Error(`the entry must open with "${style}YYYY-MM-DD", as the log's others do`);
  if (opens[2] > today) throw new Error(`the entry is dated ${opens[2]}, which is in the future`);
  if (body.split("\n").slice(1).some(line => OPENS.exec(line)?.[1] === style)) throw new Error("the file holds more than one entry");
  if (text.split("\n").includes(title)) throw new Error("an entry with this first line is already in the log");
  const out = text.slice(0, at) + body + "\n" + (style === "## " ? "\n" : "") + text.slice(at);
  return log.includes("\r\n") ? out.replace(/\n/g, "\r\n") : out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const files = process.argv.slice(2);
    if (!files.length || files.some(f => f.startsWith("--") || !f.endsWith(".md"))) throw new Error("Usage: node src/add-log-entry.mjs <dir>/<skill>.md [<dir>/<skill>.md …]");
    if (process.env.GITHUB_ACTIONS === "true") throw new Error("the nightly's notes go in the manifest's runNotes, not in the logs");
    const updates = files.map(file => {
      const skill = path.basename(file, ".md"), log = path.join(ROOT, ".claude", "skills", skill, "log.md");
      if (!existsSync(log)) throw new Error(`${file}: there is no log for a skill called "${skill}"`);
      try { return [log, addEntry(readFileSync(log, "utf8"), readFileSync(file, "utf8")), skill]; }
      catch (error) { throw new Error(`${skill}: ${error.message}`); }
    });
    if (new Set(updates.map(([log]) => log)).size !== updates.length) throw new Error("two of these files are for the same log");
    for (const [log, text] of updates) writeFileSync(log, text);
    console.log(`✓ entry added to ${updates.map(([, , skill]) => skill).join(", ")}`);
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
