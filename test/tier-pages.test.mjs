import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { captureHash, checkPage, checkSource, fetchPages, headingSeason, lookLines, pageName, parseCapture, parseIcyVeins, parseMethod, preparedSources, readPages, registerSource, reportLines,
  SNIPPET, testListSeason, withPrepared } from "../src/tier-pages.mjs";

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

/* Icy Veins' test-server lists (icyveins-ptr). OLD is the heading they carried on 2026-12-25, long
   after 12.1 went live: "PTR" is still in it, so that word proves nothing about the season. */
const OLD = "Mythic+ Tank Rankings: PTR Tier List for Midnight (Patch 12.1 / Season 2)", NEW = OLD.replace("12.1 / Season 2", "12.2 / Season 3");
const [LIST] = preparedSources, listData = { specs: [...specs, { class: "Mage", spec: "Fire", role: "DPS" }], scales: { scales: { [LIST.scale]: scale } }, sources: data.sources };
const listPages = (headings, tankRows = row("S", "Protection Warrior") + row("B", "Vengeance Demon Hunter") + row("TBD", "Brewmaster Monk")) => new Map(LIST.pages.map((p, i) =>
  [p.url, { ...parseIcyVeins(icy([row("A", "Fire Mage"), row("S", "Holy Priest"), tankRows][i], [headings].flat()[i] ?? [headings].flat()[0])), readOn: "2026-12-27", published: "2026-12-26" }]));
const checkList = (pages, options = {}) => checkSource(LIST.id, pages, withPrepared(listData), { phases: PHASES, ...options });

test("a test-server list counts only when its heading names the coming season, whatever else it says", () => {
  for (const [heading, season] of [[OLD, "s2"], [NEW, "s3"], ["Midnight 12.2 PTR Tier List", "s3"], ["PTR Tier List for Midnight Season 3", "s3"], ["Midnight 12.2.0", "s3"],
    ["PTR Tier List for Midnight (Patch 12.2 / Season 2)", null], ["Midnight Season 3 | Midnight Season 2", null], ["Midnight 12.0.7 PTR", null], ["Midnight PTR", null], ["12.2 PTR", null], ["Just a moment...", null]]) {
    assert.equal(testListSeason(heading, PHASES).season, season, heading);
    assert.equal(checkList(listPages(heading)).passed, season === "s3" ? 3 : 0, heading);
  }
  const old = checkList(listPages(OLD));
  assert.deepEqual([old.ratings, old.stamps], [[], []]);
  assert.match(old.results[0].problems.join(), /names patch 12\.1 and Season 2\. This list counts once its heading names Season 3 or patch 12\.2, and no other/);
  const forced = checkList(listPages(OLD), { season: "s3", eraChecked: LIST.pages.map(p => pageName(p.url)) });
  assert.equal(forced.passed, 0, "no option gets an old list past its heading");
  assert.doesNotMatch(reportLines(LIST.id, checkList(listPages(NEW))).join(), /freeze-season/, "a list's first season label is not a move");
  assert.equal(checkList(listPages(NEW), { phases: { ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2" } } }).passed, 3, "still the coming season between the launch and the switch");
  assert.match(checkList(listPages(NEW), { phases: { ...PHASES, ptr: null } }).results[0].problems.join(), /No test cycle is open/);
});

test("a new heading over a page dated before the cycle opened gives no letters", () => {
  const phases = { ...PHASES, ptr: { ...PHASES.ptr, since: "2026-12-03" } };
  const dated = day => checkList(new Map([...listPages(NEW)].map(([url, page]) => [url, { ...page, published: day }])), { phases });
  assert.deepEqual(["2026-12-03", null, "2026-12-02"].map(day => dated(day).passed), [3, 3, 0]);
  assert.match(dated("2026-12-02").results[0].problems.join(), /its page date, 2026-12-02, is from before this test cycle opened \(2026-12-03\)/);
  assert.match(lookLines(LIST.id, dated("2026-12-02"), "C:/x", { phases }).at(-1), /no page of it can be loaded yet/);
});

test("a test-server list that ranks half the role, or is a challenge page, gives no letters", () => {
  const half = checkList(listPages(NEW, row("S", "Protection Warrior")));
  assert.deepEqual([half.passed, half.ratings.map(r => r.spec)], [2, ["Fire", "Holy"]]);
  assert.match(half.results[2].problems.join(), /1 of 3 specs, missing vengeance-demon-hunter, brewmaster-monk/);
  const two = listPages(NEW);
  two.get(LIST.pages[2].url).lists.push([{ name: "Holy Priest", letter: "S" }]);
  assert.match(checkList(two).results[2].problems.join(), /expected one tier-list table, found 2/);
  const wall = checkList(new Map(LIST.pages.map(p => [p.url, { ...parseIcyVeins("<title>Just a moment...</title>"), readOn: "2026-12-27", published: null }])));
  assert.equal(wall.passed, 0);
  assert.match(wall.results[0].problems.join(), /no ranking with a roster spec.*does not say Midnight/);
});

test("the daily look says in plain words what the lists rank and what to run next", () => {
  const look = (pages, options = {}) => lookLines(LIST.id, checkList(pages), "C:/x", { phases: PHASES, ...options });
  const old = look(listPages(OLD));
  assert.match(old[0], /^DPS: "Mythic\+ Tank Rankings: PTR Tier List for Midnight \(Patch 12\.1 \/ Season 2\)", page date 2026-12-26: still Season 2$/);
  assert.equal(old.at(-1), "still Season 2: nothing to load. Look again on the next run");
  assert.doesNotMatch(old.join(), /register|check/);
  const first = look(listPages([OLD, OLD, NEW])).join("\n");
  assert.match(first, /Healer: .*still Season 2\nTank: .*Season 3, 3 of 3 specs, 2 with a letter\na Season 3 list is here \(Tank\)\. Next:\n {2}node src\/tier-pages\.mjs register icyveins-ptr "C:\/x"/);
  const again = look(listPages(NEW), { registered: true }).join("\n");
  assert.match(again, /a Season 3 list is here \(DPS, Healer, Tank\)\. Next:\n {2}node src\/tier-pages\.mjs check icyveins-ptr .*\n {2}node src\/apply-ratings.*\n {2}node src\/stamp-sources/);
  assert.doesNotMatch(again, /register/);
  const half = look(listPages([OLD, OLD, NEW], row("S", "Protection Warrior"))).join("\n");
  assert.match(half, /Season 3, but it cannot be loaded: 1 of 3 specs[\s\S]*a Season 3 list is here, but no page of it can be loaded yet/);
  assert.match(look(listPages("Midnight PTR")).at(-1), /^no page names Season 3\. Report the headings/);
});

test("a prepared list is registered once, word for word, with the letters of the pages that passed", () => {
  const result = checkList(listPages([OLD, NEW, NEW])), { sources, specs: rated } = registerSource(LIST.id, result, listData, "2026-12-27");
  const added = sources.at(-1), bare = structuredClone(added);
  for (const p of bare.pages) for (const key of ["snapshot", "published", "seasonVerified"]) delete p[key];
  assert.deepEqual(bare, LIST, "the entry is the reviewed one");
  assert.deepEqual(added.pages.map(p => [p.snapshot, p.published, p.seasonVerified]), [[undefined, undefined, undefined], ["2026-12-27", "2026-12-26", "s3"], ["2026-12-27", "2026-12-26", "s3"]]);
  assert.deepEqual(rated.map(s => s.ratings?.mplus), [{ [LIST.id]: "S" }, { [LIST.id]: "B" }, { [LIST.id]: null }, { [LIST.id]: "S" }, undefined], "a page still on the old season gives nothing");
  assert.deepEqual(sources.slice(0, -1), listData.sources);
  assert.equal(listData.specs[0].ratings.mplus, undefined, "nothing is changed in place");
  assert.throws(() => registerSource(LIST.id, result, { specs: rated, sources }), /already registered/);
  assert.throws(() => registerSource(LIST.id, checkList(listPages(OLD)), listData), /no page passed/);
  const later = { ...result, stamps: result.stamps.map(s => ({ ...s, seasonVerified: "s4" })) };
  assert.throws(() => registerSource(LIST.id, later, listData, "2026-12-27"), /called "Icy Veins \(Season 3\)" and the pages rank Season 4/, "next cycle's list never lands under this one's name");
  const twice = checkList(listPages(NEW, row("S", "Protection Warrior", "Brewmaster Monk") + row("B", "Vengeance Demon Hunter", "Brewmaster Monk")));
  assert.equal(registerSource(LIST.id, twice, listData, "2026-12-27").specs[2].ratings.mplus[LIST.id], null, "a spec listed twice has no stored letter to keep yet");
  // `check` loads a page that turned later, so its rows must say the same without `register`.
  const held = specs => checkSource(LIST.id, listPages(NEW, row("S", "Protection Warrior", "Brewmaster Monk") + row("B", "Vengeance Demon Hunter", "Brewmaster Monk")), { ...listData, specs, sources }, { phases: PHASES })
    .ratings.filter(r => r.spec === "Brewmaster").map(r => r.tier);
  assert.deepEqual([held(listData.specs), held(rated)], [[null], []], "an explicit null, unless something is stored to stand");
});

test("the prepared entry names its season, its author and only the test-server pages", () => {
  assert.equal(preparedSources.length, 1);
  assert.match(LIST.name, /Season 3/);
  assert.deepEqual([LIST.kind, LIST.era, LIST.scale], ["tier-list", "ptr", "icyveins-ptr"]);
  assert.deepEqual(LIST.pages.map(p => [p.bracket, p.role, p.author, p.url]), [["DPS", "dps"], ["Healer", "healer"], ["Tank", "tank"]]
    .map(([role, name]) => ["mplus", role, "Petko", `https://www.icy-veins.com/wow/mythic-ptr-${name}-tier-list`]));
  assert.deepEqual(withPrepared({ sources: [LIST] }).sources, [LIST], "a registered list is not added twice");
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
  for (const args of [[], ["fetch", "wowhead", "x"], ["check", "archon", "a", "b", "c"], ["check", "method", "a", "b", "c", "--force"], ["look"], ["look", "icyveins-ptr", "x"],
    ["register", "icyveins", "x"], ["register", "icyveins-ptr"]]) {
    const r = cli(...args);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Usage/);
  }
});
