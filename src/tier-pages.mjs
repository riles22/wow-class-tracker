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
     its letters would land under the wrong season;
   - `snapshot` is the day the page was read, so a saved page or a capture over a day old is
     refused. `published` is the page's own date (src/fetch-published.mjs), never the run's. */

import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadData } from "./validate.mjs";
import { PHASES } from "./normalize.mjs";
import { HEADERS, resolvePage } from "./fetch-published.mjs";
import { fnv1a, NOT_TODAY, readDay } from "./archon-capture.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const FETCHED = ["icyveins", "method"];
export const SOURCES = [...FETCHED, "wowhead"];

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

/* Which season a heading describes: "Season N" when printed, else its patch. A PTR
   heading describes no live season, whatever number it carries. */
export function headingSeason(heading, phases = PHASES) {
  if (!/midnight/i.test(heading)) return { season: null, says: "does not say Midnight" };
  if (/\bPTR\b/i.test(heading)) return { season: null, says: "says PTR" };
  const n = /Season\s+(\d+)/i.exec(heading)?.[1];
  if (n) return { season: `s${n}`, says: `says Season ${n}` };
  const patch = /\b(\d{2}\.\d+)(?:\.\d+)?\b/.exec(heading);
  if (!patch) return { season: null, says: "names no season or patch" };
  const next = phases.seasonOrder[phases.seasonOrder.indexOf(phases.liveSeason) + 1] ?? null;
  const cycle = /^\d+\.\d+/.exec(phases.ptr?.marker ?? "")?.[0];
  const season = patch[1] === phases.liveLabel ? phases.liveSeason : patch[1] === cycle ? next : null;
  return { season, says: `names patch ${patch[0]}` };
}

/* Check one parsed page against its registry entry. Returns { rows, notes, problems, ... };
   a page with a problem gives no rows. */
export function checkPage(parsed, entry, { source, scale, specs, season = null, eraChecked = [], leavesOut = [], phases = PHASES }) {
  const problems = [], notes = [], rows = [];
  const byName = new Map(specs.flatMap(s => [[`${s.spec} ${s.class}`, s], [slugOf(s), s]]));
  const known = list => list.filter(r => byName.has(r.name)).length;
  const list = parsed.lists.reduce((a, b) => (known(b) > known(a) ? b : a), []);
  const wanted = specs.filter(s => entry.role === "All" || s.role === entry.role);
  if (!known(list)) problems.push("no ranking with a roster spec was found: the page's shape changed, or this is a challenge page");
  else {
    if (source === "icyveins" && parsed.lists.length !== 1) problems.push(`expected one tier-list table, found ${parsed.lists.length}`);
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
  }
  const { season: shown, says } = headingSeason(parsed.heading, phases);
  const filed = entry.seasonVerified ?? null, name = pageName(entry.url);
  let seasonVerified = filed;
  if (eraChecked.includes(name)) notes.push(`the heading ${says}; the run read the ranking and says it is ${season ?? filed}`);
  if (eraChecked.includes(name) ? season : shown && shown === season) seasonVerified = season;
  else if (!eraChecked.includes(name) && shown !== filed) {
    problems.push(`the heading ${says}, and the page is filed under ${filed}. Read the ranking itself: --era-checked=${name} if it is still ${filed}, --season=${shown ?? "sN"} if the outlet has moved`);
  }
  if (!parsed.published) notes.push("no page date found: published keeps its stored date");
  return {
    entry, name, heading: parsed.heading, readOn: parsed.readOn, published: parsed.published ?? null, seasonVerified, notes, problems, wanted: wanted.length,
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
    return checkPage(parsed, entry, { source: id, scale, specs: data.specs, ...options });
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
  if (r.stamps.some(s => s.seasonVerified)) out.push("a page moved to another season: run `node src/freeze-season.mjs` after stamping, before the tests");
  return out;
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
  try {
    if (flags.includes("--snippet")) console.log(SNIPPET);
    else if (unknown.length || !(command === "fetch" ? FETCHED.includes(id) && from : command === "check" && SOURCES.includes(id) && stampsOut)) {
      throw new Error((unknown.length ? `unknown option ${unknown.join(" ")}\n` : "") + "Usage: node src/tier-pages.mjs fetch <icyveins|method> <dir> | --snippet | check <source> <dir or capture.json> <ratings.json> <stamps.json>");
    } else if (command === "fetch") {
      if (!await fetchPages(id, path.resolve(from), await loadData(ROOT))) throw new Error(`${id} did not serve a ranking: the read of this site ends here. Its stored letters and dates stand`);
    } else {
      const data = await loadData(ROOT), season = flag("season") ?? null;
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
