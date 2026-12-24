import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { captureHash, checkPage, checkSource, fetchPages, headingSeason, pageName, parseCapture, parseIcyVeins, parseMethod, readPages, reportLines, SNIPPET } from "../src/tier-pages.mjs";

/* A made-up roster, registry and phases: nothing here follows data/, which moves daily. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PHASES = { liveSeason: "s2", liveLabel: "12.1", seasonOrder: ["s1", "s2", "s3"], ptr: { marker: "12.2 PTR" } };
const specs = [["Warrior", "Protection"], ["Demon Hunter", "Vengeance"], ["Monk", "Brewmaster"]].map(([c, s]) => ({ class: c, spec: s, role: "Tank", ratings: { raid: { icyveins: "A" } } }))
  .concat({ class: "Priest", spec: "Holy", role: "Healer", ratings: {} });
const scale = { label: "Icy Veins", tiers: ["S", "A", "B"] };
const TANKS = "https://www.icy-veins.com/wow/tank-rankings-tier-list", HEALERS = "https://www.icy-veins.com/wow/healer-rankings-tier-list";
const page = (url, role) => ({ url, role, bracket: "raid", snapshot: "2026-12-01", seasonVerified: "s2" });
const data = { specs, scales: { scales: { iv: scale } }, sources: [{ id: "icyveins", scale: "iv", pages: [page(TANKS, "Tank"), page(HEALERS, "Healer"), { ...page(TANKS + "#x", "Tank"), ancillary: true }] }] };
const row = (letter, ...names) => `<tr><td class="t">${letter}</td><td>${names.map(n => `<div class="tier-list-entry x"><img alt="${n}"><img alt="Shield Slam"></div>`).join("")}</td></tr>`;
const icy = (rows, title = "Tank Rankings for Midnight (Patch 12.1.7 / Midnight)") => `<title>${title}</title><h1>Tanks</h1><table class="tier-list">${rows}</table><style>.tier-list-entry{}</style>`;
const tanks = icy(row("S", "Protection Warrior") + row("B", "Vengeance Demon Hunter", "Brewmaster Monk"));
const check = (html, options = {}) => checkPage({ ...parseIcyVeins(html), published: "2026-12-01" }, page(TANKS, "Tank"), { source: "icyveins", scale, specs, phases: PHASES, ...options });

test("an Icy Veins page gives each spec its row's letter, and a TBD row an explicit null", () => {
  const r = check(icy(row("S", "Protection Warrior") + row("TBD", "Vengeance Demon Hunter") + row("B", "Brewmaster Monk")));
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.rows.map(x => [x.class, x.spec, x.bracket, x.source, x.tier]), [["Warrior", "Protection", "raid", "icyveins", "S"], ["Demon Hunter", "Vengeance", "raid", "icyveins", null], ["Monk", "Brewmaster", "raid", "icyveins", "B"]]);
  assert.equal(r.rated, 2);
});

test("a page that is not the whole role, off the scale or of another role gives no rows", () => {
  const refused = (html, reason, options) => { const r = check(html, options); assert.match(r.problems.join("; "), reason); assert.deepEqual(r.rows, []); };
  refused(icy(row("S", "Protection Warrior", "Brewmaster Monk")), /2 of 3 specs, missing vengeance-demon-hunter/);
  refused(icy(row("X", "Protection Warrior") + row("A", "Vengeance Demon Hunter", "Brewmaster Monk")), /"X", which is not on the/);
  refused(icy(row("A", "Protection Warrior", "Vengeance Demon Hunter", "Brewmaster Monk", "Holy Priest")), /Holy Priest is a Healer, on the Tank page/);
  refused(icy(row("A", "Protection Warrior", "Vengeance Demon Hunter", "Brewmaster Monk", "Tinker Gnome")), /"Tinker Gnome" is not a roster spec/);
  refused(tanks + tanks, /expected one tier-list table, found 2/);
  refused("<title>Just a moment...</title>", /no ranking with a roster spec/);
});

test("a spec the page leaves out needs a word from the run, and one listed twice is held", () => {
  const short = check(icy(row("S", "Protection Warrior", "Brewmaster Monk")), { leavesOut: ["vengeance-demon-hunter"] });
  assert.deepEqual([short.problems, short.rows.length], [[], 2]);
  assert.match(short.notes.join(), /leaves out vengeance-demon-hunter: the stored letter stands/);
  const twice = check(icy(row("S", "Protection Warrior", "Brewmaster Monk") + row("B", "Vengeance Demon Hunter", "Brewmaster Monk")));
  assert.deepEqual(twice.rows.map(r => r.spec), ["Protection", "Vengeance"]);
  assert.match(twice.notes.join(), /Brewmaster Monk is listed 2 times \(S, B\): held/);
});

test("the heading decides the season: another season, another patch or a PTR is refused until the run says it read the ranking", () => {
  const season = heading => headingSeason(heading, PHASES).season;
  assert.deepEqual(["Midnight Season 2", "Midnight (Patch 12.1.7)", "Midnight Season 3", "Midnight 12.2.0", "Midnight 12.2 PTR Season 2", "Midnight 12.0.7", "Midnight", "Season 2"].map(season),
    ["s2", "s2", "s3", "s3", null, null, null, null]);
  const moved = tanks.replace("Patch 12.1.7 / Midnight", "Season 3");
  assert.match(check(moved).problems.join(), /says Season 3, and the page is filed under s2.*--era-checked=tank-rankings-tier-list.*--season=s3/);
  assert.equal(check(moved, { season: "s3" }).seasonVerified, "s3");
  const silent = tanks.replace("(Patch 12.1.7 / Midnight)", "");
  assert.match(check(silent).problems.join(), /names no season or patch/);
  const read = check(silent, { eraChecked: [pageName(TANKS)] });
  assert.deepEqual([read.problems, read.seasonVerified], [[], "s2"]);
});

test("a source writes and dates only the pages that passed, and lists the letters that moved", () => {
  const readOn = "2026-12-24", pages = new Map([[TANKS, { ...parseIcyVeins(tanks), readOn, published: "2026-12-20" }], [HEALERS, { ...parseIcyVeins("<title>403</title>"), readOn, published: null }]]);
  const r = checkSource("icyveins", pages, data, { phases: PHASES });
  assert.deepEqual([r.passed, r.refused, r.ratings.length], [1, 1, 3]);
  assert.deepEqual(r.stamps, [{ source: "icyveins", url: TANKS, snapshot: "2026-12-24", published: "2026-12-20" }]);
  assert.deepEqual(r.moves.map(m => `${m.spec} ${m.was}>${m.tier}`), ["Protection A>S", "Vengeance A>B", "Brewmaster A>B"]);
  assert.match(reportLines("icyveins", r).join("\n"), /1 of 2 pages passed, 3 rows, 3 letters differ/);
  assert.match(checkSource("icyveins", new Map(), data, { phases: PHASES }).results[0].problems.join(), /not read/);
});

test("Method's page: the dungeon list beside the spec list is never read as the ranking", () => {
  const tier = (letter, ...names) => `<div class="tier__tier a"><div class="tier__title b"> ${letter} </div><div>${names.map(n => `<img data-original-title="${n}">`).join("")}</div></div>`;
  const html = `<title>WoW Mythic+ Tier List</title><p>Midnight Season 2</p>` + tier("S", "The Rookery", "Ara-Kara") + tier("A", "Operation: Floodgate")
    + tier("S", "Protection Warrior") + tier("A") + tier("B", "Vengeance Demon Hunter", "Brewmaster Monk");
  const parsed = parseMethod(html);
  assert.equal(parsed.lists.length, 2);
  assert.match(parsed.heading, /Midnight Season 2$/);
  const r = checkPage({ ...parsed, published: null }, page(TANKS, "Tank"), { source: "method", scale, specs, phases: PHASES });
  assert.deepEqual([r.problems, r.rows.map(x => x.tier)], [[], ["S", "B", "B"]]);
});

/* The snippet runs in the page, so it is run here on a stand-in for one. */
const inPage = (html, title = "Tank Rankings for Midnight Season 2") => {
  const document = { readyState: "complete", title, documentElement: { outerHTML: html }, querySelector: () => ({ textContent: " Tank\n Rankings " }) };
  return new Function("document", "location", "window", `return (async () => (${SNIPPET}))()`)(document, { origin: "https://www.wowhead.com", pathname: "/guide/tanks" }, {});
};
const markup = '{"dateModified":"2026-12-02T10:00:00-06:00"} [tier-list=rows][tier][tier-label bg=q1]S[\\/tier-label][tier-content][spec-badge=holy-priest][\\/tier-content][\\/tier][\\/tier-list]'
  + ' [tier-list=rows][tier][tier-label bg=q4] A+ [\\/tier-label][spec-badge=protection-warrior][\\/tier][tier][tier-label bg=q3]B[\\/tier-label][spec-badge=vengeance-demon-hunter][spec-badge=brewmaster-monk][\\/tier][\\/tier-list]';

test("the Wowhead snippet unescapes the markup, takes the fullest block, and its hash is the checker's", async () => {
  const out = await inPage(markup);
  assert.deepEqual(out.tiers, ["A+: protection-warrior", "B: vengeance-demon-hunter brewmaster-monk"]);
  assert.deepEqual([out.url, out.published, out.blocks, out.heading], ["https://www.wowhead.com/guide/tanks", "2026-12-02", 2, "Tank Rankings for Midnight Season 2 | Tank Rankings"]);
  assert.equal(captureHash(out), out.hash);
  assert.deepEqual(parseCapture(out).lists[0][0], { name: "protection-warrior", letter: "A+" });
  await assert.rejects(inPage("<h1>Verify you are human</h1>"), /no \[tier-list=rows\] block .* stop the lane/);
  assert.doesNotMatch(SNIPPET, /\$\{/, "one expression, nothing left to fill in");
});

test("a page is dated by the day it was saved, and one over a day old is refused", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "tier-pages-")), now = new Date("2026-12-24T00:10:00Z");
  try {
    for (const [url, saved] of [[TANKS, "2026-12-23T23:50:00Z"], [HEALERS, "2026-12-22T12:00:00Z"]]) {
      const file = path.join(dir, pageName(url) + ".html");
      await writeFile(file, tanks);
      await utimes(file, new Date(saved), new Date(saved));
    }
    const pages = await readPages("icyveins", dir, data, now);
    assert.deepEqual(checkSource("icyveins", pages, data, { phases: PHASES }).stamps.map(s => [s.url, s.snapshot]), [[TANKS, "2026-12-23"]]);
    assert.match(pages.get(HEALERS).problem, /over a day ago/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a capture that was mistyped or read twice is refused, and one from an unregistered page is an error", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "tier-pages-")), file = path.join(dir, "capture.json");
  try {
    const good = { url: TANKS, heading: "Midnight Season 2", published: null, tiers: ["S: protection-warrior"] };
    const read = async (pages, capturedAt = new Date().toISOString()) => { await writeFile(file, JSON.stringify({ capturedAt, pages })); return readPages("icyveins", file, data); };
    const hashed = { ...good, hash: captureHash(good) };
    assert.equal((await read([hashed])).get(TANKS).problem, undefined);
    await assert.rejects(read([hashed], "2026-12-01T12:00:00Z"), /over a day old/);
    assert.match((await read([{ ...hashed, tiers: ["A: protection-warrior"] }])).get(TANKS).problem, /does not match its hash/);
    assert.match((await read([hashed, hashed])).get(TANKS).problem, /captured twice/);
    await assert.rejects(read([{ ...hashed, url: "https://www.icy-veins.com/wow/other" }]), /not a registered/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("a fetch stops at the first refusal and never repeats it; only silence gets a second try", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "tier-pages-")), asked = [];
  const site = answers => async (url, file) => { asked.push(pageName(url)); const [status, body = ""] = answers.shift(); await writeFile(file, body); return { status }; };
  const run = answers => { asked.length = 0; return fetchPages("icyveins", dir, data, { get: site(answers), pause: 0, log: () => {} }); };
  try {
    assert.equal(await run([[403]]), false);
    assert.deepEqual(asked, ["tank-rankings-tier-list"]);
    assert.equal(await run([[200, "<h1>Checking your browser</h1>"]]), false);
    assert.equal(await run([[0], [200, tanks], [200, tanks]]), true);
    assert.deepEqual(asked, ["tank-rankings-tier-list", "tank-rankings-tier-list", "healer-rankings-tier-list"]);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("the CLI prints the snippet and refuses bad usage", () => {
  const cli = (...args) => spawnSync(process.execPath, [path.join(ROOT, "src", "tier-pages.mjs"), ...args], { encoding: "utf8" });
  assert.equal(cli("--snippet").stdout.trim(), SNIPPET);
  for (const args of [[], ["fetch", "wowhead", "x"], ["check", "archon", "a", "b", "c"], ["check", "method", "a", "b", "c", "--force"]]) {
    const r = cli(...args);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Usage/);
  }
});
