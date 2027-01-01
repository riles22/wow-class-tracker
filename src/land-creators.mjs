/* Land one run's creator reads from a single batch file: takes, metaNotes, set reviews, the
   video lanes and the creators' `latest` lines. Everything is checked first, against the
   saved data and src/validate.mjs, and nothing is written unless all of it holds.
   Usage: node src/land-creators.mjs <batch.json> [--dry-run]

   {
     "takes":      [{ "class", "spec", "creator", "date", "sentiment", "bracket", "patchContext", "url", "claim" }],
     "metaNotes":  [{ ...the same, with "note" in place of "claim" }],
     "lists":      [{ "creator", "date", "bracket", "patchContext", "role", "tiers": [["Restoration Shaman"], ["Holy Paladin", …], …] }],
     "setReviews": [{ "class", "spec", "asOf", "author", "source", "summary" }],
     "videos": { "queue":   [{ "id", "creator", "title", "published" }],
                 "skipped": [{ "id", "creator", "title", "reason" }],
                 "seen":    ["id"] },
     "latest": { "<creator name>": "<what is known, with the video id and dates>" }
   }

   A read may also carry "bookkeeping": what it replaces and why it is recorded as it is. That
   text is saved and never published, so "patchContext" keeps to the patch, the video's title and
   date, and what a reader has to know about the claim.

   The judgement stays with the run; the bookkeeping is done here (watch-creators, step 4):
   - a new read replaces that creator's older ones on the same spec, for the same patch and
     the same bracket, whether they are on file or in this batch. It never touches one of the
     same date (one video's separate claims), another bracket or another patch;
   - a preview of a patch inside the season ("12.1.7 PTR preview") stands beside the live
     reads until a live read made on that patch ("Season 2 live (12.1.7)") replaces it;
   - a video older than what is on file lands already superseded;
   - an older read that only partly shares the bracket ("both" against "mplus") is a
     judgement, so the batch must say: "supersedes": ["<date>"] or "keeps": ["<date>"];
   - a creator who ranks at least half of a role (DPS, Healer or Tank) gives the words in "lists",
     best tier first, every spec the list places. "patchContext" is how its reads open ("12.2 PTR",
     "Season 2 live"), because one video can speak of both patches. The reads that creator made that
     day, in that bracket and on that patch, then get their `listPlace` and their sentiment from it,
     so leave "sentiment" out;
   - "keeps" also spares an older read of the very same bracket. A metaNote needs that when it
     is another kind of read (a weekly score recap beside a pre-launch prediction), because the
     kind is in the words, where this script cannot see it. Both keys go by date, so they
     reach every read that creator made of the spec that day;
   - a video has one record, its richest: cited by a read, then skipped, then seen, then
     queued. The weaker ones go. The reason of a skip record that goes is printed, because
     the log must restate it if it still matters.

   Exit 0: written (or, with --dry-run, would be). Exit 1: refused; nothing written. */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { LIST_WORDS, listThird, loadData, validateData } from "./validate.mjs";
import { comparePatchVersions, takeInBracket } from "./render.mjs";
import { PHASES } from "./normalize.mjs";
import { previewedPatch as previewed } from "./opinions.mjs";
import { listsNotShown } from "./rankings.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const videoId = url => /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|shorts\/))([\w-]{11})/.exec(url ?? "")?.[1] ?? null;
const bracketsOf = t => ["raid", "mplus"].filter(b => takeInBracket(t, b)).join("+");
const share = (a, b) => ["raid", "mplus"].some(x => takeInBracket(a, x) && takeInBracket(b, x));
const madeOn = t => /\blive \((\d+(?:\.\d+)+)\)/.exec(t.patchContext ?? "")?.[1] ?? null;
const TEXT = { takes: "claim", metaNotes: "note" };
const FILES = { creatorTakes: "creator-takes.json", specs: "specs.json", pendingTranscripts: "pending-transcripts.json", community: "community.json" };

/* Are two reads about the same thing, so that the newer one can stand in for the older? The
   open cycle, each previewed patch and the live game are different subjects. A preview joins
   the live game once a read made on that patch, or a later one, exists. */
export function canReplace(newer, older, marker) {
  const inCycle = t => marker !== null && String(t.patchContext ?? "").includes(marker);
  if (inCycle(newer) || inCycle(older)) return inCycle(newer) && inCycle(older);
  if (previewed(newer) !== null || previewed(older) === null) return previewed(newer) === previewed(older);
  return madeOn(newer) !== null && comparePatchVersions(madeOn(newer), previewed(older)) >= 0;
}

/* Returns { data, changed, lines, errors }. `data` is a changed copy; the input is not touched. */
export function landCreators(current, batch, { today = new Date().toISOString().slice(0, 10), phases = PHASES, validate = validateData } = {}) {
  const data = { ...current, ...structuredClone(Object.fromEntries(Object.keys(FILES).map(k => [k, current[k]]))) };
  const errors = [], lines = [], changed = new Set(), { creatorTakes, specs, pendingTranscripts: lanes, community } = data;
  const marker = phases.ptr?.marker ?? null;
  const unknown = Object.keys(batch).filter(k => !["takes", "metaNotes", "lists", "setReviews", "videos", "latest"].includes(k));
  if (unknown.length) errors.push(`unknown batch key ${unknown.join(", ")}`);

  /* Specs on one tier share the tier's mean place. */
  const lists = (batch.lists ?? []).map(list => {
    const who = `list of ${list.creator} (${list.date})`, names = (list.tiers ?? []).flat(), places = new Map();
    const peers = specs.filter(s => s.role === list.role).map(s => `${s.spec} ${s.class}`), strangers = names.filter(name => !peers.includes(name));
    let above = 0;
    for (const tier of list.tiers ?? []) {
      for (const name of tier) places.set(name, { place: above + (tier.length + 1) / 2, of: names.length });
      above += tier.length;
    }
    if (!list.patchContext) errors.push(`${who}: say how its reads' patchContext opens ("12.2 PTR", "Season 2 live")`);
    if (strangers.length) errors.push(`${who}: not a ${list.role} spec: ${strangers.join(", ")}`);
    if (places.size !== names.length) errors.push(`${who}: a spec stands in it twice`);
    if (names.length * 2 < peers.length) errors.push(`${who}: ranks ${names.length} of ${peers.length} ${list.role} specs. Under half, a place says nothing: leave the list out and go by what the creator says about strength`);
    return { ...list, who, places, used: false };
  });

  for (const lane of ["takes", "metaNotes"]) {
    const onFile = creatorTakes[lane], added = [];
    const incoming = (batch[lane] ?? []).map(({ supersedes = [], keeps = [], ...given }) => ({ supersedes, keeps, entry: { ...given, superseded: false } }));
    for (const { entry } of incoming) {
      const name = `${entry.spec} ${entry.class}`, list = lists.find(l => l.creator === entry.creator && l.date === entry.date && l.bracket === entry.bracket
        && l.patchContext && String(entry.patchContext ?? "").startsWith(l.patchContext) && l.places.has(name));
      if (!list) continue;
      const { place, of } = entry.listPlace = list.places.get(name), word = LIST_WORDS[lane][listThird(entry.listPlace)];
      if ((entry.sentiment ??= word) !== word) errors.push(`${list.who}: ${name} is ${place} of ${of}, which reads "${word}", not "${entry.sentiment}"`);
      list.used = true;
      lines.push(`  from the list: ${name} is ${place} of ${of}, so ${word}`);
    }
    // Oldest first: inside one batch too, the newer read is the one that replaces.
    for (const { supersedes, keeps, entry } of [...incoming].sort((a, b) => String(a.entry.date).localeCompare(String(b.entry.date)))) {
      const who = `${entry.creator} on ${entry.spec} ${entry.class} (${entry.date})`;
      const person = lane === "takes" ? community.classes.find(c => c.class === entry.class)?.creators?.find(p => p.name === entry.creator)
        : community.generalCreators?.find(p => p.name === entry.creator);
      if (!person) errors.push(`${who}: not a registered ${lane === "takes" ? `${entry.class} creator` : "general creator"}`);
      else if (person.specs && !person.specs.includes(entry.spec)) errors.push(`${who}: registered for ${person.specs.join(", ")} only`);
      if (!["raid", "mplus", "both"].includes(entry.bracket)) errors.push(`${who}: say which bracket it is about`);
      if (!entry[TEXT[lane]]) errors.push(`${who}: "${TEXT[lane]}" is empty`);
      if (!(entry.date <= today)) errors.push(`${who}: the date is missing or in the future`);
      const theirs = t => t.creator === entry.creator && t.class === entry.class && t.spec === entry.spec;
      if (videoId(entry.url) && onFile.some(t => theirs(t) && canReplace(entry, t, marker) && videoId(t.url) === videoId(entry.url) && bracketsOf(t) === bracketsOf(entry))) errors.push(`${who}: this video's read is already on file`);
      const rivals = [...onFile, ...added].filter(t => theirs(t) && !t.superseded && share(t, entry)
        && (t.date < entry.date ? canReplace(entry, t, marker) : t.date > entry.date && canReplace(t, entry, marker)));
      for (const d of [...supersedes, ...keeps]) if (!rivals.some(t => t.date === d)) errors.push(`${who}: no live read of ${d} to ${supersedes.includes(d) ? "supersede" : "keep"}`);
      for (const old of rivals) {
        if (keeps.includes(old.date)) continue;
        if (bracketsOf(old) !== bracketsOf(entry) && !supersedes.includes(old.date)) {
          errors.push(`${who}: the read of ${old.date} covers ${bracketsOf(old)}, this one ${bracketsOf(entry)}. Add "supersedes": ["${old.date}"] or "keeps": ["${old.date}"]`);
        } else if (old.date < entry.date) {
          old.superseded = true;
          lines.push(`  superseded: ${old.creator} on ${old.spec} ${old.class}, ${bracketsOf(old)}, ${old.date}`);
        } else {
          entry.superseded = true;
          lines.push(`  already superseded: ${who}, because a read of ${old.date} is on file`);
        }
      }
      added.push(entry);
    }
    onFile.push(...incoming.map(i => i.entry));
    if (added.length) { changed.add("creatorTakes"); lines.unshift(`${lane}: ${added.length} added`); }
  }

  for (const list of lists) if (!list.used) errors.push(`${list.who}: no read in this batch has the same creator, date, bracket and patchContext opening`);

  for (const r of batch.setReviews ?? []) {
    const spec = specs.find(s => s.class === r.class && s.spec === r.spec), who = `set review of ${r.spec} ${r.class}`, was = spec?.ptrSetReview;
    if (!spec) errors.push(`${who}: no such spec`);
    else if (!phases.ptr) errors.push(`${who}: no cycle is open`);
    else if (!(r.asOf >= phases.ptr.since && r.asOf <= today)) errors.push(`${who}: ${r.asOf} is not a date inside the open cycle`);
    else if (was?.marker === marker && was.asOf > r.asOf) errors.push(`${who}: a newer one is on file (${was.author}, ${was.asOf})`);
    else {
      spec.ptrSetReview = { marker, asOf: r.asOf, author: r.author, source: r.source, summary: r.summary };
      changed.add("specs");
      lines.push(`${who}: ${r.author} ${r.asOf}${was?.marker === marker ? `, replacing ${was.author} ${was.asOf}` : ", the first this cycle"}`);
    }
  }

  const cited = new Set([...(batch.takes ?? []), ...(batch.metaNotes ?? [])].map(t => videoId(t.url)).filter(Boolean));
  const { queue = [], skipped = [], seen = [] } = batch.videos ?? {}, read = new Set([...cited, ...skipped.map(v => v.id)]), handled = new Set([...read, ...seen]);
  const onRecord = new Set([...lanes.seen, ...lanes.skipped.map(v => v.id), ...lanes.videos.map(v => v.id)]);
  for (const v of queue) if (onRecord.has(v.id) || handled.has(v.id)) errors.push(`${v.id}: already on record, so not queued`);
  const had = JSON.stringify(lanes);
  for (const v of lanes.skipped.filter(v => cited.has(v.id))) lines.push(`  no longer skipped: ${v.id}, whose reason was "${v.reason}"`);
  lanes.videos = [...lanes.videos.filter(v => !handled.has(v.id)), ...queue.map(v => ({ ...v, queuedAt: today }))];
  lanes.skipped = [...lanes.skipped.filter(v => !cited.has(v.id)), ...skipped.map(v => ({ ...v, verifiedAt: today }))];
  lanes.seen = [...lanes.seen.filter(id => !read.has(id)), ...seen];
  if (JSON.stringify(lanes) !== had) {
    changed.add("pendingTranscripts");
    lines.push(`videos: ${skipped.length} skipped, ${seen.length} seen, queue now ${lanes.videos.map(v => v.id).join(" ") || "empty"}`);
  }

  for (const [name, text] of Object.entries(batch.latest ?? {})) {
    const entries = [...community.classes.flatMap(c => c.creators ?? []), ...(community.generalCreators ?? [])].filter(p => p.name === name);
    if (!entries.length) errors.push(`latest: no creator is called ${name}`);
    for (const p of entries) p.latest = text;
    changed.add("community");
  }
  if (!changed.size && !errors.length) errors.push("the batch holds nothing to land");
  if (!errors.length) {
    const before = new Set(validate(current));
    errors.push(...validate(data).filter(e => !before.has(e)));
    for (const l of listsNotShown(data, phases)) lines.push(`  ! the page does not show the ${l.role} list of ${l.creator} (${l.date}, ${l.bracket}): save all of it as a panel in data/creator-predictions.json`);
  }
  return { data, changed: [...changed], lines, errors };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const args = process.argv.slice(2), files = args.filter(a => a !== "--dry-run"), dry = files.length < args.length;
    if (files.length !== 1 || files[0].startsWith("-")) throw new Error("Usage: node src/land-creators.mjs <batch.json> [--dry-run]");
    const { data, changed, lines, errors } = landCreators(await loadData(ROOT), JSON.parse(await readFile(path.resolve(files[0]), "utf8")));
    if (errors.length) throw new Error("nothing written:\n" + errors.map(e => "  - " + e).join("\n"));
    if (!dry) for (const key of changed) await writeFile(path.join(ROOT, "data", FILES[key]), JSON.stringify(data[key], null, 2) + "\n");
    console.log(lines.join("\n") + `\n✓ ${dry ? "would write" : "wrote"} ${changed.map(k => "data/" + FILES[k]).join(", ")}`);
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
