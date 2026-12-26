/* Icy Veins, Wowhead and Method tier pages turned into letter rows, the same way every run.
   (Archon's pages have their own checker, src/archon-capture.mjs.)
   Usage: node src/tier-pages.mjs fetch <icyveins|method> <dir>
            saves every registered page to <dir>, one at a time, and stops at the first refusal
          node src/tier-pages.mjs --snippet
            prints the expression to run in each Wowhead page (Claude in Chrome's javascript_tool)
          node src/tier-pages.mjs check <icyveins|method> <dir> <ratings.json> <stamps.json>
          node src/tier-pages.mjs check wowhead <capture.json> <ratings.json> <stamps.json>
            checks every registered page and writes the rows of the pages that pass, for
            apply-ratings, and their dates, for stamp-sources. The Wowhead capture is
            { capturedAt, transport, pages: [<the snippet's output>, ...] }
          node src/tier-pages.mjs look <dir>
            opens Icy Veins' test-server lists (icyveins-ptr), says which season each one ranks
            and what to run next. It writes nothing but the saved pages
          node src/tier-pages.mjs register icyveins-ptr <dir>
            adds that list to the registry, with the letters of the pages that pass. Works once
   Options, each a claim the run makes after reading the page itself:
          --season=s3              the outlet has moved to that season
          --era-checked=<page,..>  this page's ranking is the registered season although its
                                   heading does not say so
          --leaves-out=<spec,..>   the page really omits this spec (vengeance-demon-hunter)

   Exit 0: every page passed. Exit 2: a page was refused; both files hold only the pages
   marked ✓. Exit 1: no page passed, or bad usage; nothing written.

   Why each check exists. Every one of these came back as HTTP 200 with a plausible list:
   - a page is complete only when its specs are the roster's for that role. Ratings upsert,
     so a page that parses short leaves old letters standing and no row gate can see it;
   - a spec is looked up whole ("Vengeance Demon Hunter"), never split at a space;
   - a letter outside the source's scale refuses the page, and an Icy Veins TBD row is an
     explicit null;
   - a spec listed twice is held: its stored letter stands until the page lists it once;
   - a page whose heading names another season, another patch or a PTR is refused, because
     its letters would land under the wrong season. A test-server list (`era: "ptr"`) is read
     the other way round: its heading must name the coming season, and no option gets past that;
   - `snapshot` is the day the page was read, so a saved page or a capture over a day old is
     refused. `published` is the page's own date (src/fetch-published.mjs), never the run's. */

import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadData, validateData } from "./validate.mjs";
import { isLiveEra, PHASES } from "./normalize.mjs";
import { HEADERS, resolvePage } from "./fetch-published.mjs";
import { fnv1a, NOT_TODAY, readDay } from "./archon-capture.mjs";
import { stampSources } from "./stamp-sources.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const FETCHED = ["icyveins", "method", "icyveins-ptr"];
export const SOURCES = [...FETCHED, "wowhead"];

/* Reviewed registry entries that wait for their list to exist (owner decision 2026-12-25: a
   written Season 3 list joins the forecast the day it appears, with its author named). `register`
   adds one word for word, and the check before a push accepts a new source only when it equals an
   entry here, dates and season labels aside. A page's `author` keeps the forecast from counting
   Petko's list and Petko's own videos as two people. Icy Veins has no test-server raid list. */
const petkoPage = (role, name) => ({ bracket: "mplus", role, url: `https://www.icy-veins.com/wow/${name}`, author: "Petko" });
export const preparedSources = [{
  id: "icyveins-ptr",
  name: "Icy Veins (Season 3)",
  kind: "tier-list",
  era: "ptr",
  scale: "icyveins-ptr",
  author: "Petko",
  methodology: "Icy Veins' Mythic+ lists for the coming season, written from the test server. Era-gated: never in the live consensus, one input to the forecast. A spec its author has not placed (TBD) is stored as null. Only the local run reads it (node src/tier-pages.mjs look).",
  pages: [petkoPage("DPS", "mythic-ptr-dps-tier-list"), petkoPage("Healer", "mythic-ptr-healer-tier-list"), petkoPage("Tank", "mythic-ptr-tank-tier-list")],
  summary: "Petko's Mythic+ lists for Season 3, written from the test server before the season opens. One person's opinion: it feeds our forecast and never the live consensus."
}];
/* The data with the prepared entries the registry does not hold yet, so that their pages can be
   read and checked before they are registered. */
export const withPrepared = data => ({ ...data, sources: [...data.sources, ...preparedSources.filter(p => !data.sources.some(s => s.id === p.id))] });

export const slugOf = s => `${s.spec} ${s.class}`.toLowerCase().replace(/\s+/g, "-");
export const pageName = url => new URL(url).pathname.split("/").filter(Boolean).at(-1);
const flat = html => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&#0?39;|&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const headingOf = html => [/<title[^>]*>([\s\S]*?)<\/title>/i, /<h1[^>]*>([\s\S]*?)<\/h1>/i].map(re => flat(re.exec(html)?.[1])).filter(Boolean).join(" | ");

/* Each parser returns { heading, lists: [[{ name, letter }], ...] }, one list per ranking
   block on the page. Choosing the block is parsePage's job, by roster match. */

/* One <table class="tier-list">: the letter is the first <td> of a row, and a spec is the
   first alt after each tier-list-entry (later alts are spell icons). Every <style> block goes
   first, because one can sit after the table. */
export function parseIcyVeins(html) {
  const body = String(html).replace(/<style[\s\S]*?<\/style>/gi, " ");
  const lists = (body.match(/<table class="tier-list"[\s\S]*?<\/table>/g) ?? []).map(table =>
    (table.match(/<tr[\s\S]*?<\/tr>/g) ?? []).flatMap(row => {
      const letter = flat(/<td[^>]*>([\s\S]*?)<\/td>/.exec(row)?.[1]);
      return row.split('class="tier-list-entry').slice(1).map(part => ({ name: flat(/alt="([^"]+)"/.exec(part)?.[1]), letter }));
    }));
  return { heading: headingOf(html), lists };
}

/* Method: div.tier__tier rows, the letter in tier__title, each spec only in a
   data-original-title. The M+ page carries a second list, of dungeons. */
export function parseMethod(html) {
  const body = String(html).replace(/<style[\s\S]*?<\/style>/gi, " ");
  const lists = [];
  for (const part of body.split(/<div[^>]*class="[^"]*\btier__tier\b[^"]*"[^>]*>/).slice(1)) {
    const letter = flat(/class="[^"]*\btier__title\b[^"]*"[^>]*>([\s\S]*?)<\//.exec(part)?.[1]);
    if (!lists.length || lists.at(-1).some(r => r.letter === letter)) lists.push([]);
    const names = [...part.matchAll(/data-original-title="([^"]+)"/g)].map(m => flat(m[1]));
    lists.at(-1).push(...(names.length ? names.map(name => ({ name, letter })) : [{ name: null, letter }]));
  }
  // The heading names no game version; the page's own text does ("Midnight Season 2").
  const era = /Midnight\s+Season\s+\d+/i.exec(flat(body))?.[0];
  return { heading: [headingOf(html), era].filter(Boolean).join(" | "), lists: lists.map(l => l.filter(r => r.name)) };
}

/* One expression for a Wowhead page. It waits for a page it has not read yet, because in a
   batch it can start on the page before. It unescapes the markup, then takes the
   [tier-list=rows] block with the most specs: the raid-healer page once carried a decoy. */
export const SNIPPET = `await (async () => {
  for (let i = 0; i < 60 && (window.__tierPageRead || document.readyState !== "complete"); i++) await new Promise(r => setTimeout(r, 300));
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
  const html = document.documentElement.outerHTML.replace(/\\\\\\//g, "/"), url = location.origin + location.pathname;
  const badges = s => [...s.matchAll(/\\[spec-badge=([a-z-]+)\\]/g)].map(m => m[1]);
  const blocks = html.split("[tier-list=rows]").slice(1).map(p => p.split("[/tier-list]")[0]);
  if (!blocks.length) throw new Error("no [tier-list=rows] block on " + location.pathname + " (a challenge page?): stop the lane, do not retry or wait it out");
  const best = blocks.reduce((a, b) => (badges(b).length > badges(a).length ? b : a));
  const tiers = best.split("[tier]").slice(1).map(t => ((/\\[tier-label[^\\]]*\\]\\s*([^\\[]*?)\\s*\\[\\/tier-label\\]/.exec(t) || [])[1] || "?") + ": " + badges(t).join(" "));
  const heading = [document.title, (document.querySelector("h1") || {}).textContent].filter(Boolean).map(t => t.replace(/\\s+/g, " ").trim()).join(" | ").slice(0, 200);
  const published = (html.match(/"dateModified"\\s*:\\s*"(\\d{4}-\\d{2}-\\d{2})/g) || []).map(m => m.slice(-10)).sort().pop() || null;
  window.__tierPageRead = true;
  return { url, heading, published, blocks: blocks.length, tiers, hash: fnv([url, heading, published || "", ...tiers].join("\\n")) };
})()`;

/* The capture is copied out of the browser by hand, so a page that does not hash was
   mistyped and is refused. */
export const captureHash = p => fnv1a([p.url, p.heading, p.published || "", ...(p.tiers ?? [])].join("\n"));
export function parseCapture(page) {
  const rows = (page.tiers ?? []).flatMap(line => {
    const [, letter, names] = /^([^:]*):\s*(.*)$/.exec(line) ?? [null, "?", ""];
    return names.split(/\s+/).filter(Boolean).map(name => ({ name, letter }));
  });
  return { heading: String(page.heading ?? ""), lists: [rows], published: page.published ?? null };
}

const PATCH = /\b(\d{2}\.\d+)(?:\.\d+)?\b/;
const seasonName = id => `Season ${id.slice(1)}`;
const nextSeason = phases => phases.seasonOrder[phases.seasonOrder.indexOf(phases.liveSeason) + 1] ?? null;
const cyclePatch = phases => /^\d+\.\d+/.exec(phases.ptr?.marker ?? "")?.[0] ?? null;
const patchSeason = (patch, phases) => patch === phases.liveLabel ? phases.liveSeason : patch === cyclePatch(phases) ? nextSeason(phases) : null;

/* Which season a heading describes: "Season N" when printed, else its patch. A PTR
   heading describes no live season, whatever number it carries. */
export function headingSeason(heading, phases = PHASES) {
  if (!/midnight/i.test(heading)) return { season: null, says: "does not say Midnight" };
  if (/\bPTR\b/i.test(heading)) return { season: null, says: "says PTR" };
  const n = /Season\s+(\d+)/i.exec(heading)?.[1];
  if (n) return { season: `s${n}`, says: `says Season ${n}` };
  const patch = PATCH.exec(heading);
  if (!patch) return { season: null, says: "names no season or patch" };
  return { season: patchSeason(patch[1], phases), says: `names patch ${patch[0]}` };
}

/* The same question for a test-server list. "PTR" is expected there and proves nothing: a closed
   cycle's list keeps the word for months. So every season and patch the heading prints must
   agree, and a half-updated one ("Patch 12.2 / Season 2") describes no season. */
export function testListSeason(heading, phases = PHASES) {
  if (!/midnight/i.test(heading)) return { season: null, says: "does not say Midnight" };
  const named = new Map([
    ...[...heading.matchAll(new RegExp(PATCH, "g"))].map(m => [`patch ${m[0]}`, patchSeason(m[1], phases)]),
    ...[...heading.matchAll(/Season\s+(\d+)/gi)].map(m => [`Season ${m[1]}`, `s${m[1]}`])]);
  if (!named.size) return { season: null, says: "names no season or patch" };
  const seasons = [...new Set(named.values())];
  return { season: seasons.length === 1 ? seasons[0] : null, says: `names ${[...named.keys()].join(" and ")}` };
}

/* Check one parsed page against its registry entry. Returns { rows, notes, problems, ... };
   a page with a problem gives no rows. */
export function checkPage(parsed, entry, { source, scale, specs, testList = false, season = null, eraChecked = [], leavesOut = [], phases = PHASES }) {
  const problems = [], notes = [], rows = [];
  const byName = new Map(specs.flatMap(s => [[`${s.spec} ${s.class}`, s], [slugOf(s), s]]));
  const known = list => list.filter(r => byName.has(r.name)).length;
  const list = parsed.lists.reduce((a, b) => (known(b) > known(a) ? b : a), []);
  const wanted = specs.filter(s => entry.role === "All" || s.role === entry.role);
  if (!known(list)) problems.push("no ranking with a roster spec was found: the page's shape changed, or this is a challenge page");
  else {
    if (source.startsWith("icyveins") && parsed.lists.length !== 1) problems.push(`expected one tier-list table, found ${parsed.lists.length}`);
    const letters = new Map(), scaleSet = new Set(scale.tiers);
    for (const { name, letter } of list) {
      const spec = byName.get(name);
      if (!spec) { problems.push(`"${name}" is not a roster spec`); continue; }
      if (!wanted.includes(spec)) { problems.push(`${name} is a ${spec.role}, on the ${entry.role} page`); continue; }
      if (!scaleSet.has(letter) && letter !== "TBD") { problems.push(`${name} has "${letter}", which is not on the ${scale.label} scale`); continue; }
      letters.set(spec, [...(letters.get(spec) ?? []), letter === "TBD" ? null : letter]);
    }
    for (const [spec, seen] of letters) {
      if (seen.length > 1) notes.push(`${spec.spec} ${spec.class} is listed ${seen.length} times (${seen.join(", ")}): held, the stored letter stands`);
      else rows.push({ class: spec.class, spec: spec.spec, bracket: entry.bracket, source, tier: seen[0] });
    }
    const missing = wanted.filter(s => !letters.has(s)).map(slugOf);
    const unexplained = missing.filter(s => !leavesOut.includes(s));
    if (unexplained.length) problems.push(`${letters.size} of ${wanted.length} specs, missing ${unexplained.join(", ")}. If the page really omits it, add --leaves-out=${unexplained.join(",")}`);
    if (missing.length > unexplained.length) notes.push(`leaves out ${missing.filter(s => leavesOut.includes(s)).join(", ")}: the stored letter stands`);
    // A test-server list may have no stored letter to keep yet: such a spec is an explicit null.
    if (testList) for (const s of wanted) if (s.ratings?.[entry.bracket]?.[source] === undefined && !rows.some(r => r.class === s.class && r.spec === s.spec)) {
      rows.push({ class: s.class, spec: s.spec, bracket: entry.bracket, source, tier: null });
    }
  }
  const { season: shown, says } = (testList ? testListSeason : headingSeason)(parsed.heading, phases);
  const filed = entry.seasonVerified ?? null, name = pageName(entry.url);
  let seasonVerified = filed;
  if (testList) {
    const coming = phases.ptr ? nextSeason(phases) : null;
    if (coming && shown === coming) seasonVerified = coming;
    else problems.push(`the heading ${says}. ` + (coming ? `This list counts once its heading names ${seasonName(coming)} or patch ${cyclePatch(phases)}, and no other` : "No test cycle is open, so there is no coming season for it to rank"));
    // A new heading over last cycle's letters: the page's own date gives it away.
    if (coming && parsed.published && parsed.published < phases.ptr.since) problems.push(`its page date, ${parsed.published}, is from before this test cycle opened (${phases.ptr.since}), so its letters are the last cycle's`);
  } else {
    if (eraChecked.includes(name)) notes.push(`the heading ${says}; the run read the ranking and says it is ${season ?? filed}`);
    if (eraChecked.includes(name) ? season : shown && shown === season) seasonVerified = season;
    else if (!eraChecked.includes(name) && shown !== filed) {
      problems.push(`the heading ${says}, and the page is filed under ${filed}. Read the ranking itself: --era-checked=${name} if it is still ${filed}, --season=${shown ?? "sN"} if the outlet has moved`);
    }
  }
  if (!parsed.published) notes.push("no page date found: published keeps its stored date");
  return {
    entry, name, heading: parsed.heading, shown, readOn: parsed.readOn, published: parsed.published ?? null, seasonVerified, notes, problems, wanted: wanted.length,
    listed: known(list), rated: rows.filter(r => r.tier !== null).length, rows: problems.length ? [] : rows
  };
}

/* Check a whole source. `pages` maps a registered url to its parsed page. */
export function checkSource(id, pages, data, options = {}) {
  const src = data.sources.find(s => s.id === id), scale = data.scales.scales[src.scale];
  const results = src.pages.filter(p => p.ancillary !== true).map(entry => {
    const parsed = pages.get(entry.url);
    if (!parsed) return { entry, name: pageName(entry.url), notes: [], problems: ["not read"], rows: [], missing: true };
    if (parsed.problem) return { entry, name: pageName(entry.url), notes: [], problems: [parsed.problem], rows: [] };
    return checkPage(parsed, entry, { source: id, scale, specs: data.specs, testList: !isLiveEra(src), ...options });
  });
  const passed = results.filter(r => !r.problems.length), stored = new Map(data.specs.map(s => [`${s.class}|${s.spec}`, s]));
  const ratings = passed.flatMap(r => r.rows);
  const moves = ratings.map(r => ({ ...r, was: stored.get(`${r.class}|${r.spec}`).ratings?.[r.bracket]?.[id] ?? null })).filter(r => r.was !== r.tier);
  const stamps = passed.map(r => ({
    source: id, url: r.entry.url, ...(r.entry.label ? { label: r.entry.label } : {}), snapshot: r.readOn,
    ...(r.published ? { published: r.published } : {}), ...(r.seasonVerified && r.seasonVerified !== r.entry.seasonVerified ? { seasonVerified: r.seasonVerified } : {})
  }));
  return { results, ratings, moves, stamps, passed: passed.length, refused: results.length - passed.length };
}

export function reportLines(id, r) {
  const out = [];
  for (const p of r.results) {
    out.push(p.problems.length ? `✗ ${p.entry.bracket} ${p.entry.role} ${p.name}: refused`
      : `✓ ${p.entry.bracket} ${p.entry.role} ${p.name}: ${p.listed} of ${p.wanted} specs, ${p.rated} with a letter, page date ${p.published ?? "not shown"}, "${p.heading.split(" | ")[0]}"`);
    for (const line of p.problems) out.push(`    ${line}`);
    for (const line of p.notes) out.push(`    note: ${line}`);
  }
  out.push(`${id}: ${r.passed} of ${r.results.length} pages passed, ${r.ratings.length} rows, ${r.moves.length} letters differ from the stored ones`);
  for (const m of r.moves) out.push(`    ${m.bracket} ${m.spec} ${m.class}: ${m.was ?? "none"} -> ${m.tier ?? "none"}`);
  if (r.results.some(p => p.entry.seasonVerified && p.seasonVerified && p.seasonVerified !== p.entry.seasonVerified && !p.problems.length)) out.push("a page moved to another season: outside the nightly, run `node src/freeze-season.mjs` after stamping, before the gates and the tests");
  return out;
}

/* What the test-server lists rank today, and the one thing to do about it. */
export function lookLines(id, r, dir, { registered = false, phases = PHASES } = {}) {
  const out = [], coming = seasonName(nextSeason(phases)), isNew = p => p.shown === nextSeason(phases);
  for (const p of r.results) {
    out.push(`${p.entry.role}: "${(p.heading ?? "").split(" | ")[0]}", page date ${p.published ?? "not shown"}: `
      + (!p.problems.length ? `${coming}, ${p.listed} of ${p.wanted} specs, ${p.rated} with a letter`
        : p.shown === phases.liveSeason ? `still ${seasonName(p.shown)}`
        : `${isNew(p) ? `${coming}, but it cannot be loaded` : "not clear"}: ${p.problems.join("; ")}`));
  }
  const ready = r.results.filter(p => !p.problems.length).map(p => p.entry.role);
  if (ready.length) {
    out.push(`a ${coming} list is here (${ready.join(", ")}). Next:`, ...(registered
      ? [`  node src/tier-pages.mjs check ${id} "${dir}" <ratings.json> <stamps.json>`, "  node src/apply-ratings.mjs <ratings.json>", "  node src/stamp-sources.mjs <stamps.json>"]
      : [`  node src/tier-pages.mjs register ${id} "${dir}"`, "  and put it at the top of the report"]));
  } else if (r.results.some(isNew)) out.push(`a ${coming} list is here, but no page of it can be loaded yet. Report what it says above, and look again on the next run`);
  else if (r.results.every(p => p.shown === phases.liveSeason)) out.push(`still ${seasonName(phases.liveSeason)}: nothing to load. Look again on the next run`);
  else out.push(`no page names ${coming}. Report the headings above, and look again on the next run`);
  return out;
}

/* The registry and the specs with a prepared source added: its entry word for word, and the
   letters and dates of the pages that passed. A page that still ranks the old season waits
   without a date, and `check` loads it later like any other. */
export function registerSource(id, result, data, today = new Date().toISOString().slice(0, 10)) {
  if (data.sources.some(s => s.id === id)) throw new Error(`${id} is already registered: load its pages with \`check\`, apply-ratings and stamp-sources`);
  if (!result.passed) throw new Error("no page passed: nothing written");
  const entry = preparedSources.find(s => s.id === id), season = result.stamps.find(s => s.seasonVerified)?.seasonVerified;
  // The entry's own words name a season, so a later cycle needs them reviewed again.
  if (season && !entry.name.includes(seasonName(season))) throw new Error(`the prepared entry is called "${entry.name}" and the pages rank ${seasonName(season)}: correct preparedSources in a reviewed pull request. Nothing written`);
  const specs = structuredClone(data.specs), byName = new Map(specs.map(s => [`${s.class}|${s.spec}`, s]));
  for (const r of result.ratings) ((byName.get(`${r.class}|${r.spec}`).ratings ??= {})[r.bracket] ??= {})[id] = r.tier;
  const { sources } = stampSources([...data.sources, entry], result.stamps, today);
  return { sources, specs };
}

/* Read a folder of saved pages, or the browser capture, into parsed pages by url. */
export async function readPages(id, from, data, now = new Date()) {
  const entries = data.sources.find(s => s.id === id).pages.filter(p => p.ancillary !== true), pages = new Map();
  if ((await stat(from)).isDirectory()) {
    for (const { url } of entries) {
      const file = path.join(from, pageName(url) + ".html"), saved = await stat(file).catch(() => null);
      if (!saved) continue;
      const html = await readFile(file, "utf8"), readOn = readDay(saved.mtime, now);
      pages.set(url, readOn ? { ...(id === "method" ? parseMethod : parseIcyVeins)(html), readOn, published: resolvePage(html, now.toISOString().slice(0, 10)).resolved }
        : { problem: "saved over a day ago: fetch it again" });
    }
    return pages;
  }
  const capture = JSON.parse(await readFile(from, "utf8")), readOn = readDay(capture.capturedAt, now);
  if (!readOn) throw new Error(NOT_TODAY(capture.capturedAt));
  for (const page of capture.pages ?? []) {
    if (!entries.some(e => e.url === page.url)) throw new Error(`${page.url} is not a registered ${id} page`);
    pages.set(page.url, pages.has(page.url) ? { problem: "captured twice: a read ran on the page before. Read the missing page again" }
      : captureHash(page) !== page.hash ? { problem: "the copy does not match its hash: compare it with the browser's output" } : { ...parseCapture(page), readOn });
  }
  return pages;
}

/* Plain curl with a browser's headers: Node's own fetch draws a 403 from Icy Veins. */
export const curl = (url, file) => new Promise(resolve => {
  const headers = Object.entries(HEADERS).filter(([k]) => /^(accept|sec-fetch|upgrade)/i.test(k)).flatMap(([k, v]) => ["-H", `${k}: ${v}`]);
  execFile("curl", ["-sS", "-L", "-m", "40", "--compressed", "-A", HEADERS["User-Agent"], ...headers, "-o", file, "-w", "%{http_code}", url],
    (error, out) => resolve({ status: Number(out) || 0, error: error?.message.split("\n").at(-1) }));
});
export async function fetchPages(id, dir, data, { get = curl, pause = 1500, log = console.log } = {}) {
  await mkdir(dir, { recursive: true });
  const marker = id === "method" ? "tier__entries" : "tier-list-entry";
  for (const { url } of data.sources.find(s => s.id === id).pages.filter(p => p.ancillary !== true)) {
    const file = path.join(dir, pageName(url) + ".html");
    let r = await get(url, file);
    if (!r.status) r = await get(url, file); // no answer at all: one more try. A refusal gets none.
    const found = r.status === 200 ? (await readFile(file, "utf8")).split(marker).length - 1 : 0;
    log(`${found ? "✓" : "✗"} ${pageName(url)}: HTTP ${r.status || "no answer"}, ${found} ${marker}`);
    if (!found) return false;
    await new Promise(done => setTimeout(done, pause));
  }
  return true;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2).filter(a => !a.startsWith("--")), flags = process.argv.slice(2).filter(a => a.startsWith("--"));
  const flag = name => flags.find(f => f.startsWith(`--${name}=`))?.split("=")[1];
  const listFlag = name => (flag(name) ?? "").split(",").filter(Boolean);
  const [command, id, from, ratingsOut, stampsOut] = args;
  const unknown = flags.filter(f => f !== "--snippet" && !/^--(season|era-checked|leaves-out)=./.test(f));
  const usable = { fetch: FETCHED.includes(id) && from, check: SOURCES.includes(id) && stampsOut,
    look: id && !from, register: preparedSources.some(s => s.id === id) && from }[command];
  const refused = site => `${site} did not serve a ranking: the read of this site ends here. Its stored letters and dates stand`;
  try {
    if (flags.includes("--snippet")) console.log(SNIPPET);
    else if (unknown.length || !usable) {
      throw new Error((unknown.length ? `unknown option ${unknown.join(" ")}\n` : "") + "Usage: node src/tier-pages.mjs fetch <icyveins|method> <dir> | --snippet | check <source> <dir or capture.json> <ratings.json> <stamps.json> | look <dir> | register icyveins-ptr <dir>");
    } else if (command === "fetch") {
      if (!await fetchPages(id, path.resolve(from), withPrepared(await loadData(ROOT)))) throw new Error(refused(id));
    } else if (command === "look") {
      const stored = await loadData(ROOT), data = withPrepared(stored), dir = path.resolve(id);
      if (!PHASES.ptr) console.log("no test cycle is open, so there is no list for a coming season to look for");
      else for (const { id: list } of preparedSources) {
        if (!await fetchPages(list, dir, data)) throw new Error(refused(list));
        console.log(lookLines(list, checkSource(list, await readPages(list, dir, data), data), dir, { registered: stored.sources.some(s => s.id === list) }).join("\n"));
      }
    } else if (command === "register") {
      const stored = await loadData(ROOT), data = withPrepared(stored);
      const result = checkSource(id, await readPages(id, path.resolve(from), data), data, { leavesOut: listFlag("leaves-out") });
      console.log(reportLines(id, result).join("\n"));
      const next = registerSource(id, result, stored), errors = validateData({ ...stored, ...next }, { fullRoster: true });
      if (errors.length) throw new Error("the data would not validate, nothing written:\n" + errors.map(e => "  - " + e).join("\n"));
      // The entry first: without letters it is still valid, and `check` can load them.
      for (const file of ["sources", "specs"]) await writeFile(path.join(ROOT, "data", `${file}.json`), JSON.stringify(next[file], null, 2) + "\n");
      console.log(`✓ ${id} is registered, with ${result.ratings.filter(r => r.tier !== null).length} letters from ${result.passed} of ${result.results.length} pages → data/sources.json, data/specs.json. Put it at the top of the report`);
    } else {
      const data = withPrepared(await loadData(ROOT)), season = flag("season") ?? null;
      if (season && !PHASES.seasonOrder.includes(season)) throw new Error(`--season must be one of ${PHASES.seasonOrder.join(", ")}`);
      const result = checkSource(id, await readPages(id, path.resolve(from), data), data, { season, eraChecked: listFlag("era-checked"), leavesOut: listFlag("leaves-out") });
      console.log(reportLines(id, result).join("\n"));
      if (!result.passed) throw new Error("no page passed: nothing written");
      await writeFile(path.resolve(ratingsOut), JSON.stringify(result.ratings, null, 1) + "\n");
      await writeFile(path.resolve(stampsOut), JSON.stringify(result.stamps, null, 1) + "\n");
      if (result.refused) process.exitCode = 2;
    }
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
