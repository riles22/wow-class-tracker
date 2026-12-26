/* The open cycle's PTR raid and M+ testing, read from Warcraft Logs' statistics pages in a real
   browser (owner decision 2026-12-17) and checked here before it reaches apply-metrics.
   Usage: node src/wcl-ptr-capture.mjs --pages
            prints the page addresses and the shape to copy from each
          node src/wcl-ptr-capture.mjs <capture.json> <metrics-out.json>
            checks a capture and writes { metrics, retire } for apply-metrics
   Exit 0: written (a series held for too few parses is named). Exit 1: nothing written.

   Why the pages: the API answers "Invalid raid zone specified." for every PTR zone
   (docs/wcl-supported-collection.md, "PTR coverage"), while the site shows the statistics.

   The capture is { capturedAt, transport, pages: [...] }, one entry per page:
     url         exactly as --pages prints it
     title       the page title
     percentile  the selected percentile filter, "50th Percentile"
     window      the selected range filter: "Over a Range of 1 Week" on the raid pages,
                 "Over a Range of 2 Weeks" on the M+ page
     aggregate   the selected aggregate filter: "Aggregate Using Normalized Scores" on the raid
                 pages, "Aggregate Using Per Second Amounts" on the M+ page
     keys        M+ page only: the keystone filter, "All Keystone Levels"
     chart       the spec names the chart lists, in order ("Unholy Death Knight")
     rows        the table, in order: "Death Knight|Unholy|82.28|90.13|53"
                 (class, spec, score, max, parses)
   A page with no table is chart [] and rows []: that difficulty has no data yet.

   THE PERCENTILE MATTERS. The page's default view ("All Percentiles") prints roughly the
   75th percentile in its Score column, not the median (seen 2026-12-17), so the addresses
   ask for dataset=50 and the checker requires the page to say so.

   SO DOES THE WINDOW, and the two kinds of page differ (2026-12-25).
   - Raid asks for one week (sample=7). The default, two weeks, mixes builds: on 2026-12-17
     every Heroic log predated the 12-10 tuning of 18 specs. One week drops a difficulty nobody
     has tested lately, and its page then reads "No data available in table".
   - M+ asks for two (sample=14), because MPLUS_MIN_MEDIAN was read off two-week counts: the
     12.1 addresses carried a 14 (/1/14/0/ in ptr-watch's reference/dormant-wcl-ptr.md). Until
     2026-12-25 this page asked for one week, and so waited for about twice the testing that had
     been measured.

   The text is copied by hand, so the checker compares what the page states twice: the
   chart and the table name the same specs in the same order, and scores only go down.

   COMBINING THE DIFFICULTIES (owner request 2026-12-17: Normal, Heroic and Mythic).
   Scores from two difficulties are not comparable (the DPS medians span 50-82 on Normal and
   34-73 on Heroic), so each spec is first placed within its own role on each difficulty, as
   a midrank percentile, and the three places are averaged:
   - The field a spec is placed against holds only cuts of MIN_RANK_N parses or more. A
     thinner cut is placed against that field but is not part of it, as dummyDomeScores does.
   - A difficulty with fewer than MIN_FIELD such cuts for a role is left out for that role.
   - Each place counts by its parses, up to WEIGHT_CAP. Without the cap Normal, which has
     several times the logs, would decide the result alone; without the weight, three Mythic
     logs would count as much as two hundred Normal ones.
   n is the parses behind the places used. The build ranks the series within role and gives
   no rank below MIN_RANK_N.

   RAID TESTING IS SHOWN, NOT FORECAST. The published model does not read it; an unpublished trial
   does, and the 12.2 report card grades it (render.mjs, the v15 amendment of 2026-12-17).

   A ROLLING WINDOW LOSES SPECS. A spec nobody logged in it is absent from the page. Its stored
   row would sit in a refreshed ranking with an older read's number, so it is retired. When
   fewer than half of a role's specs reach MIN_RANK_N, the read is too thin to replace what is
   stored: that series is held and its older numbers stand under their own date.

   M+ TESTING FEEDS THE FORECAST, SO IT WAITS FOR ENOUGH RUNS. The published model reads the M+
   median for DPS specs. Replayed on 2026-12-17 from the 12.1 history snapshots, its order of the
   27 DPS specs against the +28 settled M+ consensus (Spearman) was:
     July 8 to 25      56 to 70 runs for the median spec    .29 to .31
     July 28 to Aug 11  85 to 118                           .52 to .72
   Each count is runs in two weeks. The live consensus managed .21 to .27 over the same dates. So
   the series is held until the median spec has MPLUS_MIN_MEDIAN runs in two weeks. On 2026-12-17
   it had 20 in one week, and landing it would have moved 20 of 27 M+ letters; on 2026-12-26 UTC
   it had 58 in two. One cycle, a threshold read off its own result, and later builds were also
   closer to launch: treat 85 as a floor with a reason, not as a law. The median pools every
   dungeon and key level, as 12.1's did, so a spec whose testers ran lower keys reads lower.

   DPS ONLY (READ_ROLES). The pages measure damage and healing done, which is not how good a
   tank or healer is: in a trial that put Blood Death Knight last of the six tanks. Adding
   "Tank" or "Healer" to READ_ROLES is an owner decision; the code below already covers them. */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadData } from "./validate.mjs";
import { PHASES } from "./normalize.mjs";
import { MIN_RANK_N, ptrMetricNamesFor } from "./render.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* One cycle's zone. A new cycle is a reviewed edit here, never a guess from a zone name. */
export const RECIPE = { marker: "12.2 PTR", zone: 60, zoneName: "The Worldcore (PTR)", mplusZone: 64, mplusZoneName: "Mythic+ Season 3 (PTR)" };
/* The ptrMetricNamesFor keys this cycle collects, "family.role". The rest (Dummy Dome, tank and
   healer M+, Robydoby) have no 12.2 recipe, so the page finds no such series. */
export const COLLECTED_SERIES = ["raidTestingScore.DPS", "mplusTesting.DPS"];
/* The stored names apply-metrics may retire a row of (a rolling window loses specs, above). */
export const COLLECTED_NAMES = new Set(COLLECTED_SERIES.map(key => {
  const [family, role] = key.split(".");
  return ptrMetricNamesFor(RECIPE.marker)[family][role];
}));
export const MIN_FIELD = 4;
export const WEIGHT_CAP = 50;
export const MPLUS_MIN_MEDIAN = 85;
const MAX_AGE_HOURS = 24;

const DIFFICULTIES = [{ id: 3, name: "Normal" }, { id: 4, name: "Heroic" }, { id: 5, name: "Mythic" }];
export const READ_ROLES = ["DPS"];
const ROLES = [
  { role: "DPS", query: "", title: "DPS Damage" },
  { role: "Tank", query: "&class=Tanks", title: "Tank Damage" },
  { role: "Healer", query: "&class=Healers&metric=hps", title: "Healer Healing" },
].filter(r => READ_ROLES.includes(r.role));

const PERCENTILE = "50th Percentile", AGGREGATE = "Aggregate Using Normalized Scores";
const ONE_WEEK = "Over a Range of 1 Week", TWO_WEEKS = "Over a Range of 2 Weeks";
const PER_SECOND = "Aggregate Using Per Second Amounts", ALL_KEYS = "All Keystone Levels";
export const PAGES = [...ROLES.flatMap(r => DIFFICULTIES.map(d => ({
  role: r.role, aggregate: AGGREGATE, window: ONE_WEEK, difficulty: d.name,
  url: `https://www.warcraftlogs.com/zone/statistics/${RECIPE.zone}?difficulty=${d.id}&dataset=50&sample=7${r.query}`,
  title: `${r.title} Statistics - ${d.name} ${RECIPE.zoneName} | Warcraft Logs`,
}))), {
  role: "DPS", aggregate: PER_SECOND, window: TWO_WEEKS, keys: ALL_KEYS, difficulty: "M+",
  url: `https://www.warcraftlogs.com/zone/statistics/${RECIPE.mplusZone}?metric=dps&class=DPS&dataset=50&sample=14&aggregate=amount`,
  title: `DPS Damage Statistics - ${RECIPE.mplusZoneName} | Warcraft Logs`,
}];

/* Midrank percentile, 0-1. `member` says whether v is itself one of the field's values. */
function place(field, v, member) {
  const others = field.length - (member ? 1 : 0);
  const below = field.filter(x => x < v).length;
  const tied = field.filter(x => x === v).length - (member ? 1 : 0);
  return (below + 0.5 * Math.max(0, tied)) / others;
}

/* cuts: [{ role, difficulty, rows: [{ class, spec, score, n }] }] for one role.
   Returns { values: [{ class, spec, value, n, from }], used, skipped }. */
export function combineDifficulties(cuts) {
  const used = [], skipped = [], bySpec = new Map();
  for (const cut of cuts) {
    const field = cut.rows.filter(r => r.n >= MIN_RANK_N).map(r => r.score);
    if (field.length < MIN_FIELD) { skipped.push({ difficulty: cut.difficulty, field: field.length }); continue; }
    used.push(cut.difficulty);
    for (const r of cut.rows) {
      const key = `${r.class}|${r.spec}`;
      if (!bySpec.has(key)) bySpec.set(key, { class: r.class, spec: r.spec, parts: [] });
      bySpec.get(key).parts.push({ difficulty: cut.difficulty, n: r.n, place: place(field, r.score, r.n >= MIN_RANK_N) });
    }
  }
  const values = [...bySpec.values()].map(({ class: cls, spec, parts }) => {
    const weight = parts.reduce((s, p) => s + Math.min(p.n, WEIGHT_CAP), 0);
    const mean = parts.reduce((s, p) => s + p.place * Math.min(p.n, WEIGHT_CAP), 0) / weight;
    return { class: cls, spec, value: Math.round(mean * 1000) / 10, n: parts.reduce((s, p) => s + p.n, 0),
      from: parts.map(p => `${p.difficulty} ${Math.round(p.place * 100)} (n ${p.n})`).join(", ") };
  });
  return { values, used, skipped };
}

function readPage(page, want, roster) {
  const errors = [], at = `${want.role} ${want.difficulty}`;
  if (page.title !== want.title) errors.push(`${at}: title is "${page.title}", expected "${want.title}"`);
  if (page.percentile !== PERCENTILE) errors.push(`${at}: percentile filter is "${page.percentile}", expected "${PERCENTILE}"`);
  if (page.window !== want.window) errors.push(`${at}: range filter is "${page.window}", expected "${want.window}"`);
  if (page.aggregate !== want.aggregate) errors.push(`${at}: aggregate filter is "${page.aggregate}", expected "${want.aggregate}"`);
  if (want.keys && page.keys !== want.keys) errors.push(`${at}: keystone filter is "${page.keys}", expected "${want.keys}"`);
  if (!Array.isArray(page.chart) || !Array.isArray(page.rows)) return { errors: [...errors, `${at}: chart and rows must be lists`], rows: [] };
  const rows = [], seen = new Set();
  page.rows.forEach((line, i) => {
    const m = /^([A-Z][A-Za-z ]+)\|([A-Z][A-Za-z ]+)\|([\d,]+(?:\.\d+)?)\|([\d,]+(?:\.\d+)?)\|([\d,]+)$/.exec(line);
    if (!m) { errors.push(`${at}: row ${i + 1} is not class|spec|score|max|parses: "${line}"`); return; }
    const num = text => Number(text.replace(/,/g, ""));
    const row = { class: m[1], spec: m[2], score: num(m[3]), max: num(m[4]), n: num(m[5]) };
    const key = `${row.class}|${row.spec}`;
    if (roster.get(key) !== want.role) errors.push(`${at}: ${row.spec} ${row.class} is not a ${want.role} spec on the roster`);
    if (seen.has(key)) errors.push(`${at}: ${row.spec} ${row.class} is listed twice`);
    seen.add(key);
    if (row.max < row.score) errors.push(`${at}: ${row.spec} ${row.class} has a max (${row.max}) below its score (${row.score})`);
    if (row.n < 1) errors.push(`${at}: ${row.spec} ${row.class} has no parses`);
    if (rows.length && rows.at(-1).score < row.score) errors.push(`${at}: ${row.spec} ${row.class} scores higher than the row above it`);
    rows.push(row);
  });
  const names = rows.map(r => `${r.spec} ${r.class}`);
  if (page.chart.length !== names.length || page.chart.some((c, i) => c !== names[i])) {
    const i = names.findIndex((x, j) => x !== page.chart[j]);
    errors.push(`${at}: the chart and the table disagree (${page.chart.length} and ${names.length} specs; first difference: "${page.chart[i < 0 ? names.length : i]}" and "${names[i]}")`);
  }
  return { errors, rows };
}

export function checkPtrCapture(capture, { specs }, { phases = PHASES, now = new Date() } = {}) {
  const errors = [], lines = [];
  if (phases.ptr?.marker !== RECIPE.marker) {
    return { errors: [`the open cycle is ${phases.ptr?.marker ?? "none"}; this recipe reads ${RECIPE.marker} only`], lines, metrics: [], retire: [], held: [] };
  }
  const at = Date.parse(capture?.capturedAt ?? "");
  if (!Number.isFinite(at) || at > +now + 300_000 || +now - at > MAX_AGE_HOURS * 3600_000) {
    errors.push(`capturedAt "${capture?.capturedAt}" is missing, in the future or over ${MAX_AGE_HOURS}h old`);
  }
  const roster = new Map(specs.map(s => [`${s.class}|${s.spec}`, s.role]));
  const pages = Array.isArray(capture?.pages) ? capture.pages : [];
  for (const p of pages) if (!PAGES.some(w => w.url === p?.url)) errors.push(`not a page of this recipe: ${p?.url}`);
  const cuts = [];
  for (const want of PAGES) {
    const found = pages.filter(p => p?.url === want.url);
    if (found.length !== 1) { errors.push(`${want.role} ${want.difficulty}: ${found.length ? "captured twice" : "missing"} (every page or none)`); continue; }
    const { errors: bad, rows } = readPage(found[0], want, roster);
    errors.push(...bad);
    cuts.push({ role: want.role, difficulty: want.difficulty, rows });
  }
  if (errors.length) return { errors, lines, metrics: [], retire: [], held: [] };

  const names = ptrMetricNamesFor(RECIPE.marker).raidTestingScore, asOf = capture.capturedAt.slice(0, 10), metrics = [], retire = [], held = [];
  /* One role's series: too thin a window holds it, a spec with no logs is retired. */
  const land = (label, role, bracket, name, unit, values, period, minMedian = 0) => {
    const mine = specs.filter(s => s.role === role), ranked = values.filter(v => v.n >= MIN_RANK_N).length;
    // Over the whole roster: a spec with no runs counts as none, not as missing from the median.
    const runs = mine.map(s => values.find(v => v.class === s.class && v.spec === s.spec)?.n ?? 0).sort((a, b) => a - b);
    if (runs[runs.length >> 1] < minMedian) {
      held.push(`${label}: the median spec has ${runs[runs.length >> 1]} runs ${period} and needs ${minMedian}; the stored numbers stand`);
      return;
    }
    if (ranked * 2 < mine.length) {
      held.push(`${label}: only ${ranked} of ${mine.length} specs have ${MIN_RANK_N} or more parses ${period}; the stored numbers stand`);
      return;
    }
    const got = new Set(values.map(v => `${v.class}|${v.spec}`));
    for (const s of mine) {
      if (!got.has(`${s.class}|${s.spec}`) && (s.metrics ?? []).some(m => m.source === "warcraftlogs" && m.name === name)) {
        retire.push({ class: s.class, spec: s.spec, source: "warcraftlogs", bracket, name });
        lines.push(`  retired  ${s.spec} ${s.class}: no logs ${period}`);
      }
    }
    for (const v of values.toSorted((a, b) => b.value - a.value)) {
      lines.push(`  ${String(v.value).padStart(6)}  ${v.spec} ${v.class}, n ${v.n}${v.n < MIN_RANK_N ? " (no rank)" : ""}${v.from ? `: ${v.from}` : ""}`);
      metrics.push({ class: v.class, spec: v.spec, source: "warcraftlogs", bracket, name, value: v.value, unit, n: v.n, asOf, era: "ptr" });
    }
  };
  for (const { role } of ROLES) {
    const { values, used, skipped } = combineDifficulties(cuts.filter(c => c.role === role && c.difficulty !== "M+"));
    lines.push(`raid ${role}: ${values.length} specs from ${used.join(", ") || "no difficulty"}`
      + skipped.map(s => `; ${s.difficulty} left out (${s.field} cuts of ${MIN_RANK_N}+ parses, needs ${MIN_FIELD})`).join(""));
    land(`raid ${role}`, role, "raid", names[role], "score", values, "in one week");
  }
  const keys = cuts.find(c => c.difficulty === "M+").rows;
  lines.push(`M+ DPS: ${keys.length} specs`);
  land("M+ DPS", "DPS", "mplus", ptrMetricNamesFor(RECIPE.marker).mplusTesting.DPS, "DPS",
    keys.map(r => ({ class: r.class, spec: r.spec, value: Math.round(r.score), n: r.n })), "in two weeks", MPLUS_MIN_MEDIAN);
  return { errors, lines, metrics, retire, held };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--pages") {
    for (const p of PAGES) console.log(`${p.role} ${p.difficulty}\n  ${p.url}\n  ${p.title}`);
    console.log(`\nFrom each: url, title, percentile ("${PERCENTILE}"), window ("${ONE_WEEK}"; M+ "${TWO_WEEKS}"), aggregate ("${AGGREGATE}"; M+ "${PER_SECOND}"), keys (M+ only, "${ALL_KEYS}"), chart (spec names in order), rows ("Class|Spec|score|max|parses")`);
  } else if (args.length === 2 && !args.some(a => a.startsWith("-"))) {
    try {
      const result = checkPtrCapture(JSON.parse(await readFile(path.resolve(args[0]), "utf8")), await loadData(ROOT));
      for (const line of result.lines) console.log(line);
      for (const h of result.held) console.log("– held, " + h);
      if (result.errors.length || !result.metrics.length) {
        for (const e of result.errors) console.error("✗ " + e);
        console.error("✗ nothing written");
        process.exitCode = 1;
      } else {
        await writeFile(path.resolve(args[1]), JSON.stringify({ metrics: result.metrics, ...(result.retire.length ? { retire: result.retire } : {}) }, null, 2) + "\n");
        console.log(`✓ ${result.metrics.length} rows → ${args[1]}; next: node src/apply-metrics.mjs ${args[1]}`);
      }
    } catch (error) {
      console.error("✗ " + error.message);
      process.exitCode = 1;
    }
  } else {
    console.error("Usage: node src/wcl-ptr-capture.mjs --pages\n       node src/wcl-ptr-capture.mjs <capture.json> <metrics-out.json>");
    process.exitCode = 1;
  }
}
