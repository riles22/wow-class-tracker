/* Write a read's dates onto data/sources.json, after its letters or numbers have merged.
   Usage: node src/stamp-sources.mjs <stamps.json> [<stamps.json> ...]

   Each file is an array of
     { "source": "<id>", "url": "<registered url>", "label": "<the entry's label, if it has one>",
       "snapshot": "YYYY-MM-DD", "published": "YYYY-MM-DD", "seasonVerified": "s2" }
   and src/tier-pages.mjs and src/archon-capture.mjs (--stamps=FILE) write it for exactly the
   pages that passed. `published` and `seasonVerified` are optional. Several files are written
   together or not at all.

   A date here is a claim that the page was read, so nothing is written unless every stamp
   holds: one registry entry with that url and label (Archon's Mythic DPS page is registered
   twice), no date in the future or before the stored one, no page date after its read, and
   no season label that goes back (CLAUDE.md, "Season labels"). */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { PHASES, seasonRank } from "./normalize.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v ?? "") && new Date(v + "T00:00:00Z").toISOString().startsWith(v);

/* Returns { sources, lines, seasonMoved }; throws, naming every fault, when one stamp is bad. */
export function stampSources(registry, stamps, today = new Date().toISOString().slice(0, 10)) {
  if (!Array.isArray(stamps) || !stamps.length) throw new Error("no stamps: each file must be a list with at least one entry");
  const sources = structuredClone(registry), errors = [], lines = [];
  let seasonMoved = false;
  for (const s of stamps) {
    const at = `${s.source} ${s.url}${s.label ? ` "${s.label}"` : ""}`;
    const found = (sources.find(x => x.id === s.source)?.pages ?? []).filter(p => p.url === s.url && (p.label ?? null) === (s.label ?? null));
    if (found.length !== 1) { errors.push(`${at}: ${found.length} registry entries match, expected 1`); continue; }
    const [page] = found, faults = [];
    if (!isDate(s.snapshot)) faults.push("snapshot is not a date");
    else if (s.snapshot > today) faults.push(`snapshot ${s.snapshot} is in the future`);
    else if (page.snapshot && s.snapshot < page.snapshot) faults.push(`snapshot would go back from ${page.snapshot} to ${s.snapshot}`);
    if (s.published != null) {
      if (!isDate(s.published)) faults.push("published is not a date");
      else if (s.published > s.snapshot) faults.push(`published ${s.published} is after the read on ${s.snapshot}`);
      else if (page.published && s.published < page.published) faults.push(`published would go back from ${page.published} to ${s.published}: check the page, then correct it by hand if it is right`);
    }
    if (s.seasonVerified != null && s.seasonVerified !== page.seasonVerified) {
      if (!PHASES.seasonOrder.includes(s.seasonVerified)) faults.push(`unknown season ${s.seasonVerified}`);
      else if (page.seasonVerified && seasonRank(s.seasonVerified) < seasonRank(page.seasonVerified)) faults.push(`season label would go back from ${page.seasonVerified} to ${s.seasonVerified}; only a person corrects that`);
    }
    if (faults.length) { errors.push(`${at}: ${faults.join("; ")}`); continue; }
    const was = { ...page };
    for (const key of ["snapshot", "published", "seasonVerified"]) if (s[key] != null) page[key] = s[key];
    if (page.seasonVerified !== was.seasonVerified) seasonMoved = true;
    const changed = ["snapshot", "published", "seasonVerified"].filter(k => page[k] !== was[k]).map(k => `${k} ${was[k] ?? "none"} -> ${page[k]}`);
    lines.push(`${at}: ${changed.join(", ") || "already dated"}`);
  }
  if (errors.length) throw new Error("nothing written:\n" + errors.map(e => "  - " + e).join("\n"));
  return { sources, lines, seasonMoved };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const files = process.argv.slice(2), read = async file => JSON.parse(await readFile(file, "utf8"));
    if (!files.length || files.some(f => f.startsWith("--"))) throw new Error("Usage: node src/stamp-sources.mjs <stamps.json> [<stamps.json> ...]");
    const file = path.join(ROOT, "data", "sources.json"), stamps = [];
    for (const f of files) {
      const list = await read(path.resolve(f));
      if (!Array.isArray(list) || !list.length) throw new Error(`${f} is not a list with at least one entry`);
      stamps.push(...list);
    }
    const { sources, lines, seasonMoved } = stampSources(await read(file), stamps);
    await writeFile(file, JSON.stringify(sources, null, 2) + "\n");
    console.log(`✓ stamped ${lines.length} registry entries → data/sources.json\n` + lines.map(l => "  " + l).join("\n"));
    if (seasonMoved) console.log("  A season label moved. Outside the nightly, run `node src/freeze-season.mjs` now, before the gates, the build and the tests. In the nightly leave it: publish runs it, and refuses a night whose agent did.");
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
