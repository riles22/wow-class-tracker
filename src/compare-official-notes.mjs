/* What `node src/fetch-official-notes.mjs` brought back, against what is already reviewed.
   Usage: node src/compare-official-notes.mjs [--install]

   Prints, for each live hotfix compilation, whether anything but the check time moved, and
   names every new, edited or removed section. For the open cycle's development notes it
   lists the staff posts with no entry in data/ptr-builds.json, and those at a newer version
   than the entry's label says it was read at ("version 3"): a post can change without a new
   date or reply. After re-reading one, write the new version into the label.

   --install writes the pending ledger to data/official-notes.json, and only when check times
   are all that moved. A changed section is reviewed by hand first (ptr-watch, "Official
   revision ledger"), so the script refuses to install one.

   Exit 0: nothing to review. Exit 2: something to review, or a source that was not read;
   nothing written. Exit 1: no receipts to compare. */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { noteUrl, openPtrNoteSources } from "./official-notes.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const withoutTime = source => JSON.stringify({ ...source, checkedAt: null });
const sectionsOf = source => new Map((source?.posts ?? []).flatMap(p => p.sections ?? []).map(s => [s.id, s]));
const nameOf = s => `${s.date} ${[s.category, s.class].filter(Boolean).join(" › ")}`;

/* One line per source plus its changed sections. `same` is false when anything needs a
   person's or the run's review. */
export function compareLedger(saved, pending, evidence = {}) {
  const lines = [];
  let same = true;
  for (const id of new Set([...Object.keys(saved.sources), ...Object.keys(pending.sources)])) {
    const was = saved.sources[id], now = pending.sources[id], status = evidence.sources?.[id]?.status ?? "no receipt";
    if (!was || !now) { same = false; lines.push(`✗ ${id}: only in the ${was ? "saved" : "pending"} ledger, an owner change`); continue; }
    if (status !== "success") { same = false; lines.push(`✗ ${id}: ${status}. Its saved ledger stands, last checked ${was.checkedAt}`); continue; }
    if (withoutTime(was) === withoutTime(now)) { lines.push(`✓ ${id}: unchanged, checked ${was.checkedAt} -> ${now.checkedAt}`); continue; }
    same = false;
    const before = sectionsOf(was), after = sectionsOf(now), changed = [];
    for (const [key, s] of after) {
      if (!before.has(key)) changed.push(`    new: ${nameOf(s)} (${s.resolution?.disposition})`);
      else if (JSON.stringify(before.get(key)) !== JSON.stringify(s)) changed.push(`    edited: ${nameOf(s)} (${s.resolution?.disposition})`);
    }
    for (const [key, s] of before) if (!after.has(key)) changed.push(`    removed: ${nameOf(s)}`);
    lines.push(`✗ ${id}: ${changed.length || "no"} section(s) to review${changed.length ? "" : ", but a post's version or text moved"}`, ...changed);
  }
  return { same, lines };
}

/* The development-notes posts against the feed. An entry names its post by topic and number,
   and the version it was read at in its label; a label with no version counts as version 1. */
const versionRead = entry => Math.max(1, ...[...String(entry.label).matchAll(/\bversion (\d+)\b/g)].map(m => Number(m[1])));
export function comparePtrPosts(evidence, builds, sources = openPtrNoteSources()) {
  const lines = [];
  let same = true;
  for (const source of sources) {
    const receipt = evidence.ptrNotes?.[source.id];
    if (receipt?.status !== "success") { same = false; lines.push(`✗ ${source.id}: ${receipt?.status ?? "no receipt"}`); continue; }
    const logged = new Map(builds.filter(b => String(b.forumUrl ?? "").includes(`/${source.topicId}`)).map(b => [b.forumPostNumber, b]));
    const posts = receipt.posts.map(p => ({ ...p, entry: logged.get(p.postNumber) }));
    const open = posts.filter(p => !p.entry || p.version > versionRead(p.entry));
    lines.push(`${open.length ? "✗" : "✓"} ${source.id}: ${posts.length} staff posts, the last is #${posts.at(-1)?.postNumber} (${posts.at(-1)?.updatedAt}, version ${posts.at(-1)?.version})`);
    for (const p of open) lines.push(`    ${p.entry ? `#${p.postNumber} is at version ${p.version} (edited ${p.updatedAt}), its entry was read at version ${versionRead(p.entry)}` : `#${p.postNumber} (${p.updatedAt}) has no feed entry`}: ${noteUrl(source, p.postNumber)}`);
    if (open.length) same = false;
  }
  return { same, lines };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const flags = process.argv.slice(2);
    if (flags.some(f => f !== "--install")) throw new Error("Usage: node src/compare-official-notes.mjs [--install]");
    const read = async (...parts) => JSON.parse(await readFile(path.join(ROOT, ...parts), "utf8"));
    const evidence = await read("official-notes", "evidence.json").catch(() => { throw new Error("no official-notes/evidence.json: run `node src/fetch-official-notes.mjs` first"); });
    const saved = await read("data", "official-notes.json"), pending = await read("official-notes", "pending.json");
    const ledger = compareLedger(saved, pending, evidence), ptr = comparePtrPosts(evidence, (await read("data", "ptr-builds.json")).builds);
    console.log(`receipts read at ${evidence.checkedAt}\n` + [...ledger.lines, ...ptr.lines].join("\n"));
    if (flags.length && ledger.same) {
      await writeFile(path.join(ROOT, "data", "official-notes.json"), JSON.stringify(pending, null, 2) + "\n");
      console.log("✓ check times written to data/official-notes.json; next: node src/check-official-notes.mjs --base=HEAD");
    } else if (flags.length) console.error("✗ not installed: review the sections above first");
    if (!ledger.same || !ptr.same) process.exitCode = 2;
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
