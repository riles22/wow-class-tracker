/* The written list for the coming season, from the command that registers it to the forecast that
   reads it (owner decision 2026-12-25). The page checks are in tier-pages.test.mjs. The list is
   planted here: its letters are made up and handed out by roster order, and every assertion
   compares the same data with and without it, so no refresh can move one. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkFreshness, PIPELINE_KEYS } from "../src/check-refresh.mjs";
import { cycleAdmits, openCycle, PHASES } from "../src/normalize.mjs";
import { buildPayload, publisherOf } from "../src/render.mjs";
import { tierListLimits } from "../src/source-reliability.mjs";
import { checkSource, pageName, preparedSources, registerSource, withPrepared } from "../src/tier-pages.mjs";
import { loadData, validateData } from "../src/validate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [LIST] = preparedSources, ID = LIST.id;
const OPEN = { ...PHASES, liveSeason: "s2", liveLabel: "12.1", ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
const STATES = { "cycle on the PTR": OPEN, "launch week": { ...OPEN, ptr: { ...OPEN.ptr, label: "12.2" } }, "between cycles": { ...OPEN, ptr: null } };
const HEADING = "Mythic+ Rankings: PTR Tier List for Midnight (Patch 12.2 / Season 3)";
const LETTERS = ["S+", "S", "A+", "A", "B+", "B", "C", null];

/* Today's data without the list, in case it has really been registered by now, and with every live
   list on the live season. A nightly records by itself that an outlet moved on early, and that
   outlet would be a second next-season list here. */
async function unregistered(root = ROOT) {
  const data = await loadData(root);
  data.sources = data.sources.filter(s => s.id !== ID);
  for (const s of data.sources.filter(s => s.kind === "tier-list")) for (const p of s.pages) if (p.seasonVerified) p.seasonVerified = PHASES.liveSeason;
  for (const s of data.specs) delete s.ratings?.mplus?.[ID];
  return data;
}
const planted = data => new Map(LIST.pages.map(p => [p.url, { heading: HEADING, published: "2026-12-26", readOn: "2026-12-27",
  lists: [data.specs.filter(s => s.role === p.role).map((s, i) => ({ name: `${s.spec} ${s.class}`, letter: LETTERS[i % LETTERS.length] ?? "TBD" }))] }]));
const payloadOf = (data, phases) => buildPayload({ ...structuredClone(data), frozenForecast: null, phases });

test("a registered list feeds the Mythic+ forecast alone: live letters, raid and the outlook do not move", async () => {
  const before = await unregistered(), result = checkSource(ID, planted(before), withPrepared(before), { phases: OPEN });
  assert.equal(result.passed, 3);
  const after = { ...before, ...registerSource(ID, result, before, "2026-12-27") };
  assert.deepEqual(validateData(after, { fullRoster: true }), validateData(before, { fullRoster: true }), "the registered data is as valid as it was");
  const letterOf = s => after.specs.find(x => x.class === s.class && x.spec === s.spec).ratings.mplus[ID];
  for (const [state, phases] of Object.entries(STATES)) {
    const was = payloadOf(before, phases), now = payloadOf(after, phases);
    let read = 0;
    for (const [i, s] of now.specs.entries()) {
      const name = `${s.spec} ${s.class}, ${state}`, cell = s.projection?.mplus;
      assert.deepEqual(s.consensus, was.specs[i].consensus, name);
      assert.deepEqual([s.projection?.raid, s.outlook], [was.specs[i].projection?.raid, was.specs[i].outlook], name);
      // A spec the author has not placed (TBD) is missing evidence, never a low score.
      assert.equal(cell?.parts.points.ptrList != null, letterOf(s) != null, name);
      if (letterOf(s) == null) continue;
      read++;
      assert.deepEqual([cell.parts.ptrListCount, cell.parts.ptrListPublishers], [1, [publisherOf(ID)]], name);
      assert.ok(cell.parts.match >= 0.55, `${name}: one written list has matched .55, so nothing it reads can be worth less`);
      assert.ok(cell.basis.includes(`${LIST.name} ${letterOf(s)}`), `${name}: ${cell.basis}`);
    }
    assert.ok(read > 30, state);
  }
});

test("the author's own reads stand aside where their list has a letter, and nowhere else", async () => {
  const data = await unregistered(), author = LIST.pages[0].author;
  const rows = checkSource(ID, planted(data), withPrepared(data), { phases: OPEN });
  const listed = { ...data, ...registerSource(ID, rows, data, "2026-12-27") };
  const damage = listed.specs.filter(s => s.role === "DPS");
  const placed = damage.find(s => s.ratings.mplus[ID] != null), unplaced = damage.find(s => s.ratings.mplus[ID] === null);
  // One read each from the author and from someone else, and no other opinion on file.
  const notes = [placed, unplaced].flatMap(s => ["raid", "mplus"].flatMap(bracket => [author, "Somebody Else"].map(creator =>
    ({ creator, class: s.class, spec: s.spec, bracket, sentiment: "positive", date: "2026-12-20", patchContext: "12.2 PTR" }))));
  assert.ok(notes.every(n => cycleAdmits(openCycle(OPEN), n.date)));
  const forecast = payloadOf({ ...listed, creatorTakes: { ...listed.creatorTakes, takes: [], metaNotes: notes } }, OPEN);
  const heard = (s, bracket) => forecast.specs.find(x => x.class === s.class && x.spec === s.spec).projection[bracket].parts.voices.general;
  assert.deepEqual([heard(placed, "mplus"), heard(placed, "raid")], [1, 2], "the list speaks for its author in Mythic+ only");
  assert.deepEqual([heard(unplaced, "mplus"), heard(unplaced, "raid")], [2, 2], "a spec it has not placed still has the author's spoken read");
});

test("a test-server list without a registered author is refused", async () => {
  const data = await unregistered(), entry = structuredClone(LIST);
  const errors = page => validateData({ ...data, sources: [...data.sources, { ...entry, pages: [page] }] }).filter(e => /author/.test(e));
  const [page] = entry.pages, { author, ...nameless } = page;
  assert.deepEqual(errors(page), []);
  assert.match(errors(nameless).join(), /"icyveins-ptr" mplus DPS page has no author.*count as two people/);
  assert.match(errors({ ...page, author: "Nobody Registered" }).join(), /is not a creator in community\.json/);
});

test("the register command writes the entry and the letters together, once", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "next-list-")), pages = path.join(root, "pages");
  const cli = (...args) => spawnSync(process.execPath, [path.join(root, "src", "tier-pages.mjs"), ...args], { encoding: "utf8" });
  const stored = file => readFile(path.join(root, "data", file), "utf8");
  const save = async heading => { for (const [url, { lists: [list] }] of planted(await unregistered(root))) {
    const rows = list.map(r => `<tr><td>${r.letter}</td><td><div class="tier-list-entry"><img alt="${r.name}"></div></td></tr>`).join("");
    await writeFile(path.join(pages, pageName(url) + ".html"), `<title>${heading}</title><script type="application/ld+json">{"dateModified":"2026-12-20"}</script><table class="tier-list">${rows}</table>`);
  } };
  try {
    for (const dir of ["src", "data"]) await cp(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
    await mkdir(pages);
    const clean = await unregistered(root);
    await writeFile(path.join(root, "data", "sources.json"), JSON.stringify(clean.sources, null, 2) + "\n");
    await writeFile(path.join(root, "data", "specs.json"), JSON.stringify(clean.specs, null, 2) + "\n");
    const untouched = await Promise.all(["sources.json", "specs.json"].map(stored));

    await save(HEADING.replace("12.2 / Season 3", "12.1 / Season 2"));
    const early = cli("register", ID, pages);
    assert.deepEqual([early.status, await Promise.all(["sources.json", "specs.json"].map(stored))], [1, untouched], "last season's list changes nothing");
    assert.match(early.stderr, /no page passed: nothing written/);

    await save(HEADING);
    const first = cli("register", ID, pages);
    if (!PHASES.ptr) { // the real phases decide here: with no cycle open there is no coming season
      assert.equal(first.status, 1);
      return assert.match(first.stdout, /No test cycle is open/);
    }
    assert.equal(first.status, 0, first.stderr);
    const sources = JSON.parse(await stored("sources.json")), specs = JSON.parse(await stored("specs.json"));
    const { snapshot } = sources.at(-1).pages[0];
    assert.deepEqual(sources.at(-1), { ...LIST, pages: LIST.pages.map(p => ({ ...p, snapshot, published: "2026-12-20", seasonVerified: "s3" })) });
    assert.ok(snapshot <= new Date().toISOString().slice(0, 10));
    assert.ok(specs.every(s => ID in s.ratings.mplus && !(ID in (s.ratings.raid ?? {}))), "every spec of a loaded page, with an explicit null where none is placed");

    const saved = await Promise.all(["sources.json", "specs.json"].map(stored));
    const second = cli("register", ID, pages);
    assert.deepEqual([second.status, await Promise.all(["sources.json", "specs.json"].map(stored))], [1, saved]);
    assert.match(second.stderr, /already registered/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

/* The heartbeat. The owner's own dated gates stay off, so moving those dates cannot change this. */
const heartbeat = (pages, day, phases = OPEN, limit = { sourceId: ID, maxAgeDays: 4 }) => {
  const config = { requirements: [], maxRunAgeHours: 26, minSuccessfulSources: 7, nextSeasonList: limit }, now = `${day}T23:50:00Z`;
  const r = checkFreshness(config, { startedAt: now }, { specs: [], sources: pages ? [{ id: ID, pages }] : [] }, now, { phases, phaseFlip: { due: null }, labelFlip: { due: null } });
  return { ...r, line: r.report.find(l => l.startsWith(ID)) };
};
const read = (...days) => LIST.pages.map((p, i) => ({ ...p, ...(days[i] ? { snapshot: days[i] } : {}) }));

test("the heartbeat warns when the registered list is not read again, and is silent until it exists", () => {
  assert.deepEqual([heartbeat(null, "2027-01-30").line, heartbeat(null, "2027-01-30").fingerprint], [undefined, ""], "not registered yet");
  const fresh = heartbeat(read("2026-12-27", "2026-12-27", "2026-12-27"), "2026-12-31");
  assert.deepEqual([fresh.fingerprint, fresh.line], ["", "icyveins-ptr: read 2026-12-27 (4d, max 4d)"]);
  const late = heartbeat(read("2026-12-31", "2026-12-27", "2026-12-31"), "2027-01-01");
  assert.equal(late.fingerprint, ID, "one page left behind counts");
  assert.match(late.violations.join(), /has not read the next-season list for 5 days \(max 4d; last read 2026-12-27\).*tier-pages\.mjs look/);
  const partly = heartbeat(read("2026-12-27"), "2026-12-28");
  assert.deepEqual([partly.fingerprint, partly.line], ["", "icyveins-ptr: read 2026-12-27 (1d, max 4d); not loaded yet: Healer, Tank"], "pages that still rank the old season are named, not alarmed");
  assert.equal(heartbeat(read(), "2026-12-28").fingerprint, ID, "a registered list with no read at all is a fault");
  for (const state of ["launch week", "between cycles"]) assert.equal(heartbeat(read("2026-12-27"), "2027-03-01", STATES[state]).fingerprint, "", state);
  assert.equal(heartbeat(read("2026-12-27"), "2027-01-30", OPEN, null).fingerprint, "", "a contract without the limit checks nothing");
  assert.ok(!PIPELINE_KEYS.includes(ID), "news once and on Mondays, not every day");
});

test("the contract's limit watches the prepared list, and the nightly owes it no row", async () => {
  const contract = JSON.parse(await readFile(path.join(ROOT, "data", "required-sources.json"), "utf8"));
  assert.equal(contract.nextSeasonList.sourceId, ID);
  const limits = tierListLimits(contract);
  assert.deepEqual(limits.get(ID), limits.get("icyveins"), "the same run reads both, every day, and the page calls both old at the same age");
  assert.ok(!contract.requirements.some(r => r.key === ID));
});
