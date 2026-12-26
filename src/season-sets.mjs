#!/usr/bin/env node
/* The next season's 40 tier sets, prepared before the season switch (2026-12-21, audit B2).

   While a PTR cycle is open, spec.tierSet stays the LIVE season's set and the next season's
   text lives only in the patch feed. The switch closes the cycle, and from that commit on
   validation holds tierSet to those feed lines (validate.mjs tierSetUpkeepBuilds), so all 40
   sets have to be ready in the same commit or nothing builds.

     node src/season-sets.mjs --check [FILE]   which specs are not ready, and why (read only)
     node src/season-sets.mjs --draft FILE     write or refresh the draft from the feed
     node src/season-sets.mjs --apply FILE     move a finished file into data/specs.json

   The draft copies the feed and adds no words of its own. A set is the "Season N class set
   (new design)" text, with each later change to a bonus added behind it as "(DATE build:
   ...)", the form data/specs.json already uses. Every record lists the feed entries it was
   made from. A person then folds the changes into plain wording and dates the record in
   `reviewed`: a script cannot decide what "reverted" or "redesigned" leaves standing.
   An agent may do the folding first (2026-12-25). It writes the date of the newest note its
   wording holds in `written`, and what the notes leave unclear in `open`. A redraft keeps such
   wording and adds only newer notes, but it is not a review: --check counts the record as
   waiting for a person, and a reviewed record may hold no open question.
   A tuning change to an amount the notes never state ("Void Wave damage increased by 20%") stays
   out of the wording, where it would read as part of the bonus. `from` keeps it.

   The file stays out of data/ on purpose. Nothing on the page reads it, and the nightly's
   agent may write data/. --apply works only once PHASES.liveSeason names the file's season,
   so an early run cannot put an unreleased set on the page as the live one. */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { PHASES, openCycle } from "./normalize.mjs";
import { buildRealmOf, specBuildChanges } from "./render.mjs";
import { predictionSeason } from "./snapshot.mjs";
import { SET_KEYWORD, newestSetLineDate, tierSetUpkeepBuilds } from "./validate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const nameOf = s => `${s.spec} ${s.class}`;

/* The cycle whose sets these are: the open one, or, once the switch has closed it, the one
   the file recorded. */
export function setTarget(file = null, phases = PHASES) {
  const cycle = openCycle(phases);
  if (cycle?.patch && cycle.since) return { season: predictionSeason(phases), patch: cycle.patch, since: cycle.since };
  if (file?.season && file.patch && file.since) return { season: file.season, patch: file.patch, since: file.since };
  throw new Error("season-sets: no PTR cycle is open and no set file names one, so there is no next season to prepare");
}

/* Everything the feed says about one spec's next-season set, oldest first: the newest full
   design, each later change to one bonus, and any other line that mentions a set and names
   no bonus (`piece` null), which only a person can place. Text is verbatim. */
export function setLines(spec, builds, target, phases = PHASES) {
  const number = String(phases.seasonOrder.indexOf(target.season) + 1);
  const design = new RegExp(`\\bSeason ${number} class set \\(new design\\):\\s*2-Set Bonus:\\s*([\\s\\S]+?)\\s*4-Set Bonus:\\s*([\\s\\S]+)$`, "i");
  const change = new RegExp(`\\b(?:Midnight )?Season ${number} ([24])-Set Bonus:\\s*`, "gi");
  const mine = (builds ?? []).filter(b => b?.date >= target.since && (buildRealmOf(b) === "ptr" ? b.patch === target.patch : true));
  let found = null, after = [];
  for (const entry of specBuildChanges(spec, { builds: mine }).reverse()) {
    const cite = { date: entry.date, kind: entry.kind, post: entry.forumPostNumber, url: entry.forumUrl ?? entry.wowheadUrl };
    for (const line of entry.lines) {
      const text = line.text.replace(/^\s*[—–-]\s*/, "").trim();
      const whole = design.exec(text);
      if (whole) {
        found = { ...cite, set2: whole[1].trim(), set4: whole[2].trim() };
        after = [];
        const before = text.slice(0, whole.index).trim();
        if (SET_KEYWORD.test(before)) after.push({ ...cite, piece: null, text: before });
        continue;
      }
      const marks = [...text.matchAll(change)];
      /* What a line says before it names a bonus counts too: "Set Bonuses: Rot damage doubled; 4-Set
         Bonus: ..." (Survival, 2026-12-22). A live entry of another patch tunes the set being played
         now, not the next one. */
      const before = text.slice(0, marks[0]?.index).replace(/[;\s]+$/, "");
      if (SET_KEYWORD.test(before) && entry.patch === target.patch) after.push({ ...cite, piece: null, text: before });
      marks.forEach((m, i) => after.push({ ...cite, piece: Number(m[1]),
        text: text.slice(m.index + m[0].length, marks[i + 1]?.index).replace(/[;\s]+$/, "").trim() }));
    }
  }
  return { design: found, after };
}

const withChange = (base, c) => `${base} (${c.date} ${c.kind.replace("-", " ")}: ${c.text.replace(/\.$/, "")}.)`;

export function draftSets({ specs, builds, previous = null, phases = PHASES }) {
  const target = setTarget(previous, phases);
  const kept = new Map((previous?.season === target.season ? previous.sets : []).map(r => [`${r.class}|${r.spec}`, r]));
  const sets = specs.map(spec => {
    const { design, after } = setLines(spec, builds, target, phases), old = kept.get(`${spec.class}|${spec.spec}`);
    // Reviewed or written wording is kept, and only what came after it is added.
    const held = old?.reviewed ?? old?.written ?? null;
    const base = held ? { set2: old.set2, set4: old.set4, from: old.from ?? [] }
      : design && { set2: design.set2, set4: design.set4,
        from: [{ what: "new design", date: design.date, post: design.post, url: design.url }] };
    const later = held ? after.filter(c => c.date > held) : after;
    if (held && !later.length) return old;
    if (!base) return { class: spec.class, spec: spec.spec, set2: null, set4: null, asOf: null, source: null, reviewed: null, from: [] };
    const text = piece => later.filter(c => c.piece === piece).reduce(withChange, base[`set${piece}`]);
    const from = [...base.from, ...later.map(c => ({ what: c.piece ? `${c.piece}-set change` : "mentions a set, not placed",
      date: c.date, post: c.post, url: c.url, text: c.text }))];
    const newest = from.reduce((a, b) => (b.date >= a.date ? b : a));
    // With `written` moved to the newest note, the next redraft neither drops the wording nor adds a note twice.
    return { class: spec.class, spec: spec.spec, set2: text(2), set4: text(4), asOf: newest.date, source: newest.url, reviewed: null,
      ...(held ? { written: newest.date, ...(old.open?.length ? { open: old.open } : {}) } : {}), from };
  });
  return { ...target,
    note: "Drafted from data/ptr-builds.json by src/season-sets.mjs. A record with a `written` date holds plain wording as of the notes of that day. Without one, fold the dated changes into set2 and set4 and deal with any entry marked 'not placed'. A person then reads each set, settles what `open` asks and puts the review date in `reviewed`. The next --draft keeps written and reviewed wording and rewrites the rest.",
    sets };
}

/* What still stands between the file and the switch. With no file it answers from the feed
   alone: which specs have a full design to draft from. */
export function checkSets(file, { specs, builds, phases = PHASES, today = new Date().toISOString().slice(0, 10) }) {
  const target = setTarget(file, phases), missing = [], unreviewed = [], waiting = [], unclear = [], behind = [], invalid = [];
  if (!file) {
    for (const s of specs) if (!setLines(s, builds, target, phases).design) missing.push(nameOf(s));
    return { target, ready: 0, total: specs.length, missing, unreviewed: specs.map(nameOf).filter(n => !missing.includes(n)), waiting, unclear, behind, invalid };
  }
  if (file.season !== target.season) invalid.push(`the file is for season "${file.season}", the next season is "${target.season}"`);
  const records = new Map();
  for (const r of file.sets ?? []) {
    const key = `${r.class}|${r.spec}`;
    if (records.has(key)) invalid.push(`${nameOf(r)} appears twice`);
    if (!specs.some(s => s.class === r.class && s.spec === r.spec)) invalid.push(`${nameOf(r)} is not a roster spec`);
    records.set(key, r);
  }
  // The same rule validation applies once the cycle is closed, so "ready" here passes there.
  const closed = tierSetUpkeepBuilds(builds, { ...phases, ptr: null });
  let ready = 0;
  for (const s of specs) {
    const r = records.get(`${s.class}|${s.spec}`), name = nameOf(s);
    if (![r?.set2, r?.set4].every(t => typeof t === "string" && t.trim())) { missing.push(name); continue; }
    if (!r.source || !ISO.test(r.asOf ?? "")) { invalid.push(`${name} has no source or asOf date`); continue; }
    if (r.open?.length) unclear.push(name);
    // A change still standing behind the text in brackets has not been folded in.
    if (!r.reviewed) { (r.written && !/\(\d{4}-\d{2}-\d{2} [a-z ]+: /.test(`${r.set2} ${r.set4}`) ? waiting : unreviewed).push(name); continue; }
    if (r.open?.length) { invalid.push(`${name} is reviewed but still has an open question: settle it and empty "open"`); continue; }
    if (!ISO.test(r.reviewed) || r.reviewed < r.asOf || r.reviewed > today) { invalid.push(`${name} reviewed "${r.reviewed}" must be a date from ${r.asOf} to ${today}`); continue; }
    const newest = [newestSetLineDate(s, closed), ...setLines(s, builds, target, phases).after.map(c => c.date)].reduce((a, b) => (b > a ? b : a), "");
    if (newest > r.reviewed) { behind.push(`${name} (reviewed ${r.reviewed}, set line of ${newest})`); continue; }
    ready++;
  }
  return { target, ready, total: specs.length, missing, unreviewed, waiting, unclear, behind, invalid };
}

/* spec.tierSet from a finished file. asOf is the review date: the day the text was last read
   against its source, which is what the drawer's "as of" says. */
export function applySets(file, context) {
  const { phases = PHASES, specs } = context;
  if (phases.liveSeason !== file?.season) {
    throw new Error(`season-sets --apply: the file holds the "${file?.season}" sets and PHASES.liveSeason is "${phases.liveSeason}". Run it in the season switch commit, after the PHASES edit`);
  }
  const report = checkSets(file, context);
  if (report.ready !== report.total || report.invalid.length) throw new Error(`season-sets --apply: only ${report.ready} of ${report.total} sets are ready. Run --check to see the rest`);
  const records = new Map(file.sets.map(r => [`${r.class}|${r.spec}`, r]));
  return specs.map(s => {
    const { set2, set4, source, reviewed } = records.get(`${s.class}|${s.spec}`);
    return { ...s, tierSet: { set2, set4, source, asOf: reviewed } };
  });
}

export function describeCheck(r) {
  const list = (label, names) => names.length ? [`  ${label} (${names.length}): ${names.join(", ")}`] : [];
  return [`${r.ready === r.total && !r.invalid.length ? "✓" : "✗"} ${r.target.season} tier sets: ${r.ready} of ${r.total} ready`,
    ...list("no set text", r.missing), ...list("not reviewed", r.unreviewed),
    ...list("written, waiting for a person to read", r.waiting), ...list("with an open question", r.unclear),
    ...list("changed since the review", r.behind), ...list("wrong", r.invalid)].join("\n");
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const [mode, target] = process.argv.slice(2);
    if (!["--check", "--draft", "--apply"].includes(mode) || (mode !== "--check" && !target)) {
      throw new Error("usage: node src/season-sets.mjs --check [FILE] | --draft FILE | --apply FILE");
    }
    const file = target && path.resolve(target), read = async f => JSON.parse(await readFile(f, "utf8"));
    const specsPath = path.join(ROOT, "data", "specs.json");
    const context = { specs: await read(specsPath), builds: (await read(path.join(ROOT, "data", "ptr-builds.json"))).builds };
    const saved = file ? await read(file).catch(error => { if (error.code === "ENOENT" && mode === "--draft") return null; throw error; }) : null;
    if (mode === "--draft") {
      if (file.toLowerCase().startsWith(path.join(ROOT, "data").toLowerCase() + path.sep)) throw new Error("season-sets --draft: write the draft outside data/, which holds published facts and the nightly's own files");
      if (saved && !Array.isArray(saved.sets)) throw new Error(`season-sets --draft: ${target} exists and is not a set file`);
      const draft = draftSets({ ...context, previous: saved });
      await writeFile(file, JSON.stringify(draft, null, 2) + "\n");
      console.log(`✓ draft → ${file}\n${describeCheck(checkSets(draft, context))}`);
    } else if (mode === "--apply") {
      await writeFile(specsPath, JSON.stringify(applySets(saved, context), null, 2) + "\n");
      console.log(`✓ ${context.specs.length} tier sets → data/specs.json. Now run npm run validate`);
    } else {
      const report = checkSets(saved, context);
      console.log(describeCheck(report));
      if (report.ready !== report.total || report.invalid.length) process.exitCode = 1;
    }
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
