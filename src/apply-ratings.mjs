/* Merge a fetched-ratings file into data/specs.json.
   Usage: node src/apply-ratings.mjs <ratings.json>

   The ratings file is an array of:
     { "class": "Rogue", "spec": "Outlaw", "bracket": "raid"|"mplus",
       "source": "<source id>", "tier": "S"|"A"|..., "cut"?: "<the data the letter rests on>" }
   Matching is exact on class + spec; anything unmatched is reported and
   nothing is written unless every row matched a known spec.

   THE TWO-READ RULE (owner decision 2026-12-21). A source named in scales.json
   consensus.twoReadSources redraws its bands every day, so its new letter is stored only
   when the reads of two different days agree. Until then the letter in force stays in
   `ratings` and the new one waits in `pendingRatings.<bracket>.<source>` as { tier, seen, cut },
   which the drawer and the spec page show. The two reads must also be of different data (see
   twoReadLetter). From December 5 to 21 Archon alone caused all 40
   consensus letter changes, and 18 of them went straight back. A page that has moved to
   another season is exempt: holding last season's letters under the new label would be false. */

import { readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { validateData, loadData } from "./validate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* One letter under the two-read rule: what to store, and what still waits. The date is the UTC
   day of the read. It cannot stand alone: on 2026-12-28 two reads nine hours apart fell on two
   UTC days while Archon had not re-cut its data. So a row also names its data (`cut`, from
   archon-capture.mjs), and only data the waiting letter was not first seen in confirms it. A read
   that cannot show that, for want of a cut on either side, leaves the letter waiting. */
export function twoReadLetter(current, pending, tier, date, cut = null) {
  if (current == null || tier == null || tier === current) return { tier, pending: null };
  if (pending?.tier !== tier) return { tier: current, pending: { tier, seen: date, ...(cut && { cut }) } };
  if (!pending.cut) return { tier: current, pending: { ...pending, ...(cut && { cut }) } };
  return cut && cut !== pending.cut && date > pending.seen ? { tier, pending: null } : { tier: current, pending };
}

const labelOf = (sources, id, bracket, role) => (sources ?? []).find(s => s.id === id)?.pages
  ?.find(p => p.bracket === bracket && p.role === role && p.ancillary !== true)?.seasonVerified ?? null;

/* The registry as the newest saved day recorded it. The season label may be stamped before
   the letters land, so the registry on disk cannot say whether the label just moved. */
async function lastSavedSources(root) {
  const dir = path.join(root, "data", "history");
  const files = (await readdir(dir).catch(() => [])).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  if (!files.length) return null;
  return JSON.parse(await readFile(path.join(dir, files.at(-1)), "utf8")).sourceReceipts?.sources ?? null;
}

export async function applyRatings(ratingsPath, root = ROOT, date = new Date().toISOString().slice(0, 10)) {
  const rows = JSON.parse(await readFile(ratingsPath, "utf8"));
  const data = await loadData(root);
  const twoRead = new Set(data.scales?.consensus?.twoReadSources ?? []);
  const saved = rows.some(r => twoRead.has(r.source)) ? await lastSavedSources(root) : null;
  const held = [];

  const byKey = new Map(data.specs.map(spec => [`${spec.class}|${spec.spec}`, spec]));
  const unmatched = [];
  let applied = 0;

  for (const row of rows) {
    const spec = byKey.get(`${row.class}|${row.spec}`);
    if (!spec) {
      unmatched.push(`${row.class} / ${row.spec} (${row.source} ${row.bracket})`);
      continue;
    }
    spec.ratings ??= {};
    spec.ratings[row.bracket] ??= {};
    const was = spec.ratings[row.bracket][row.source] ?? null;
    const pending = spec.pendingRatings?.[row.bracket]?.[row.source] ?? null;
    const label = labelOf(data.sources, row.source, row.bracket, spec.role);
    const next = twoRead.has(row.source) && label !== null && label === labelOf(saved, row.source, row.bracket, spec.role)
      ? twoReadLetter(was, pending, row.tier, date, row.cut) : { tier: row.tier, pending: null };
    spec.ratings[row.bracket][row.source] = next.tier;
    if (next.pending) {
      ((spec.pendingRatings ??= {})[row.bracket] ??= {})[row.source] = next.pending;
      held.push(`${row.bracket} ${spec.spec} ${spec.class}: ${was} stays, ${row.source} now shows ${row.tier}`
        + (pending?.tier === row.tier ? ` (waiting since ${pending.seen}${row.cut && row.cut === pending.cut ? "; its data has not changed" : ""})` : ""));
    } else if (pending) {
      delete spec.pendingRatings[row.bracket][row.source];
      if (!Object.keys(spec.pendingRatings[row.bracket]).length) delete spec.pendingRatings[row.bracket];
      if (!Object.keys(spec.pendingRatings).length) delete spec.pendingRatings;
    }
    applied++;
  }

  if (unmatched.length) {
    throw new Error(
      `${unmatched.length} row(s) did not match any spec — nothing written:\n` +
      unmatched.map(u => "  - " + u).join("\n")
    );
  }

  const errors = validateData(data, { fullRoster: true });
  if (errors.length) {
    throw new Error("Merged data failed validation — nothing written:\n" + errors.map(e => "  - " + e).join("\n"));
  }

  await writeFile(path.join(root, "data", "specs.json"), JSON.stringify(data.specs, null, 2) + "\n");
  return { applied, specs: data.specs.length, held };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const ratingsPath = process.argv[2];
  if (!ratingsPath) {
    console.error("Usage: node src/apply-ratings.mjs <ratings.json>");
    process.exit(1);
  }
  try {
    const result = await applyRatings(path.resolve(ratingsPath));
    console.log(`✓ applied ${result.applied} rating(s) across ${result.specs} specs → data/specs.json`);
    if (result.held.length) {
      console.log(`  ${result.held.length} new letter(s) wait for a later day's read of new data (scales.json consensus.twoReadSources):`);
      for (const line of result.held) console.log("  - " + line);
    }
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
