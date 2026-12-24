/* Put a local run's entry at the top of each skill log it names.
   Usage: node src/add-log-entry.mjs <dir>/<skill>.md [<dir>/<skill>.md …]
            each file holds one entry, and its name says which log it goes to:
            ptr-watch.md goes to .claude/skills/ptr-watch/log.md

   An entry opens the way that log's others do: "## 2026-12-24 (~15:00 UTC, local run) — …",
   or "- 2026-12-24 (…" in discord-scan's log. All files are checked before any log changes,
   the log keeps its own line endings, and an entry that is already there is refused.
   A video that a watch-creators entry names for the next run must be in the queue, because
   nothing reads a name out of a log. One that no lane holds is printed, not refused.
   Local runs only: the nightly may not write under .claude/, so its notes go in the
   manifest's runNotes and the publish step copies them here.

   Exit 0: every entry is in its log. Exit 1: refused; no log changed. */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { knownVideos } from "./sweep-videos.mjs";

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

/* The videos an entry names for the next run that no lane holds. Only a reminder for the run
   that writes the entry, never a record: a channel called "Kiratank_tv" has the shape of an id,
   and reading ids out of this prose once took in 231 ordinary words. */
export function unqueued(entry, known) {
  const named = lf(entry).split(/\n(?=[ \t]*- |[ \t]*\n)/).filter(part => /\bnext run\b/i.test(part)).join("\n");
  const ids = (named.match(/(?<![\w-])[\w-]{11}(?![\w-])/g) ?? []).filter(t => /[a-z]/.test(t) && /[A-Z]/.test(t) && /[\d_-]|[a-z][A-Z]/.test(t));
  return [...new Set(ids)].filter(id => !known.has(id));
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
    const data = name => JSON.parse(readFileSync(path.join(ROOT, "data", name), "utf8"));
    const lost = files.filter(file => path.basename(file) === "watch-creators.md")
      .flatMap(file => unqueued(readFileSync(file, "utf8"), knownVideos(data("pending-transcripts.json"), data("creator-takes.json"))));
    for (const [log, text] of updates) writeFileSync(log, text);
    console.log(`✓ entry added to ${updates.map(([, , skill]) => skill).join(", ")}`);
    if (lost.length) console.log(`! named for the next run but not queued: ${lost.join(" ")}\n  nothing reads a name in the log: queue each finished video worth reading (videos.queue in the land-creators batch)`);
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
