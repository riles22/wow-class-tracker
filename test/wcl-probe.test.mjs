import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runProbe, KITHIX, ptrPartitionVerdict } from "../src/wcl-probe.mjs";
import { LIVE_LEADERBOARDS } from "../src/wcl-live.mjs";
import { DUMMY_ENCOUNTERS } from "../src/fetch-wcl.mjs";
import { MIN_RANK_N } from "../src/render.mjs";
import { PHASES } from "../src/normalize.mjs";
import { plantLeaderboards } from "./fixtures/leaderboard-rows.mjs";

/* The probe is dispatch-only and credentialed; these tests drive it with a mocked query.
   zonesToday() lists the recipe's reviewed zones and partitions; for zones 53 and 55 those
   are what the 2026-10-26 probe recorded. The recipe is the real one, whichever season it
   holds (2026-12-21). Kith'ix is a Season 2 boss, so once the recipe drops him he is added
   back for this file, and one test below takes him out. The stored rows are synthetic, with
   one spec holding none on the first boss. */
const [RAID, MPLUS] = LIVE_LEADERBOARDS.brackets;
if (!RAID.encounters.some(e => e.id === KITHIX.id)) RAID.encounters.push({ ...KITHIX });
const BOSS = RAID.encounters[0].id, PINS = RAID.reviewedPartitions.map(p => p.id), NEXT = Math.max(...PINS) + 1;
const roster = plantLeaderboards(JSON.parse(await readFile(new URL("../data/specs.json", import.meta.url), "utf8")));
roster.at(-1).metrics = roster.at(-1).metrics.filter(m => m.sample?.encounterId !== BOSS);
const ok = data => ({ status: 200, json: { data } });
const storedRaid = roster.flatMap(s => (s.metrics ?? []).filter(m => m.bracket === "raid" && m.sample?.kind === "leaderboard-entries")
  .map(m => ({ key: `${s.class}|${s.spec}`, encounterId: m.sample.encounterId })));
const storedSpecs = new Set(storedRaid.map(r => r.key)), storedCuts = new Set(storedRaid.map(r => `${r.key}|${r.encounterId}`));
const stored = encounterId => storedRaid.filter(r => r.encounterId === encounterId).length;
function zonesToday() {
  const [raid, mplus] = [RAID, MPLUS];
  const reviewed = cfg => cfg.reviewedPartitions.map(p => ({ ...p, compactName: p.name, default: p.id === cfg.partition }));
  return [
    { id: raid.zoneId, name: raid.zoneName, frozen: false, partitions: reviewed(raid),
      difficulties: [{ id: 5, name: "Mythic", sizes: [20] }, { id: 4, name: "Heroic", sizes: [] },
        { id: 3, name: "Normal", sizes: [] }, { id: 1, name: "LFR", sizes: [] }],
      encounters: [...raid.encounters, ...raid.excludedEncounters] },
    { id: mplus.zoneId, name: mplus.zoneName, frozen: false,
      partitions: reviewed(mplus),
      difficulties: [{ id: 10, name: "Dungeon", sizes: [5] }], encounters: mplus.encounters },
  ];
}
const page = (count, extra = {}) => ({ page: 1, count, hasMorePages: false, rankings: Array.from({ length: count }, () =>
  ({ class: "X", spec: "Y", amount: 1, name: "PRIVATE-PLAYER-NAME", report: { code: "PRIVATE-REPORT-ID" }, ...extra })) });
const budgetOk = () => ({ limitPerHour: 3600, pointsSpentThisHour: 0, pointsResetIn: 3000 });
function fakeQuery({ zones = zonesToday(), kithix = () => page(0), aliases = () => page(0), boards = () => [page(0), page(0)],
  rate = budgetOk, control = () => page(3), record = [] } = {}) {
  return async expression => {
    record.push(expression);
    if (expression.includes("expansions")) return ok({ worldData: { expansions: [{ id: 7, name: "Midnight", zones }] } });
    if (expression.includes("rateLimitData")) { const r = rate(); return r?.status ? r : ok({ rateLimitData: r }); }
    const spaced = expression.match(/encounter\(id: (\d+)\)/), compact = expression.match(/encounter\(id:(\d+)\)/);
    const id = Number((spaced ?? compact)[1]);
    const zoneId = zones.find(z => z.encounters.some(e => e.id === id)).id;
    const encounter = { id, zone: { id: zoneId } };
    if (spaced) {
      const arg = name => { const v = expression.match(new RegExp(`${name}: (\\d+)`)); return v ? Number(v[1]) : null; };
      const cut = { zoneId, encounterId: id, partition: arg("partition"), difficulty: arg("difficulty"), size: arg("size") };
      if (expression.includes(" d: characterRankings(")) {
        const answer = boards(cut);
        if (answer?.status) return answer;
        [encounter.d, encounter.h] = answer;
      }
      if (expression.includes(" c: characterRankings(")) {
        encounter.c = control(cut);
        if (encounter.c?.status) return encounter.c;
      }
      for (const m of expression.matchAll(/(s\d+): characterRankings\(metric: (\w+), className: ("[^"]+"), specName: ("[^"]+")/g)) {
        encounter[m[1]] = aliases({ ...cut, metric: m[2], className: JSON.parse(m[3]), specName: JSON.parse(m[4]) });
        if (encounter[m[1]]?.status) return encounter[m[1]];
      }
    } else {
      const arg = name => { const v = expression.match(new RegExp(`${name}:(\\d+)`)); return v ? Number(v[1]) : null; };
      encounter.characterRankings = id === KITHIX.id ? kithix(arg("partition"), arg("difficulty"), arg("size")) : page(3);
      if (encounter.characterRankings?.status) return encounter.characterRankings;
    }
    return ok({ worldData: { encounter } });
  };
}
async function probe(options = {}) {
  const lines = [], record = [];
  const result = await runProbe({ query: fakeQuery({ ...options, record }), roster, log: line => lines.push(line), pause: async () => {},
    ...(options.phases ? { phases: options.phases } : {}) });
  const json = lines.slice(1).map(line => JSON.parse(line));
  return { ...result, lines, record, json };
}

test("today's zone shape: no supersession, the smoke checks send the same queries as before, and Kith'ix is mapped", async () => {
  const { failures, lines, record, json } = await probe();
  assert.equal(failures, 0);
  for (const cfg of [RAID, MPLUS]) assert.deepEqual(json.find(l => l.zone === cfg.zoneId && l.recipe).supersededBy, null);
  // The pre-2026-09-25 smoke query shape, each bracket on its own pinned partition.
  const smoke = record.filter(q => [RAID, MPLUS].some(c => q.includes(`encounter(id:${c.encounters[0].id})`)));
  assert.deepEqual(smoke, ["dps", "hps"].map(m => `{worldData{encounter(id:${BOSS}){id zone{id}\n      characterRankings(metric:${m},page:1,partition:${RAID.partition},difficulty:5,size:20)}}}`)
    .concat(["dps", "hps"].map(m => `{worldData{encounter(id:${MPLUS.encounters[0].id}){id zone{id}\n      characterRankings(metric:${m},page:1,partition:${MPLUS.partition},difficulty:10,size:5,bracket:9)}}}`)));
  const matrix = json.filter(l => l.encounter === KITHIX.id && l.trigger === undefined);
  assert.deepEqual(matrix.map(l => [l.partition, l.difficulty, l.size]), PINS.flatMap(p => [[p, 5, 20], [p, 5, null], [p, 4, null], [p, 3, null], [p, 1, null]]));
  assert.ok(matrix.every(l => l.entries === 0 && l.zone === RAID.zoneId && l.graphqlErrors === 0));
  const triggers = json.filter(l => l.trigger === "mythic-entries");
  assert.deepEqual(triggers.map(t => [t.partition, t.difficulty, t.size, t.specs, t.withEntries, t.atMinimum]), PINS.map(p => [p, 5, 20, 40, 0, 0]));
  assert.ok(triggers.every(t => t.shortOfTrigger === storedSpecs.size));
  const kithix = record.filter(q => q.includes("encounter(id: 3513)"));
  assert.ok(kithix.every(q => q.includes("difficulty: 5, size: 20")));
  assert.deepEqual(PINS.map(p => kithix.filter(q => q.includes(`partition: ${p},`)).length), PINS.map(() => 8));
  // Parity is only measured on a partition the guard reports: not the pin, not a retired one.
  assert.equal(json.some(l => l.trigger === "parity"), false);
  assert.equal(record.filter(q => /encounter\(id: (?!3513)/.test(q)).length, 0);
  assert.ok(!lines.join("\n").includes("PRIVATE-"));
});

test("a new raid partition is reported by the collector's own guard, with Kith'ix and parity counts for the trigger", async () => {
  const zones = zonesToday();
  zones[0].partitions.push({ id: NEXT, name: "fixture partition", compactName: "fixture", default: false });
  const [first] = roster.filter(s => storedCuts.has(`${s.class}|${s.spec}|${BOSS}`));
  const compact = s => s.replace(/ /g, "");
  const { failures, json, record } = await probe({ zones,
    kithix: (partition, difficulty, size) => page(partition === NEXT && difficulty === 5 && size === 20 ? 40 : 0),
    // The new partition has 12 entries everywhere except one stored (spec, boss) cut, where 7 of
    // its 12 recorded nothing: 5 count, as the collector would count them.
    aliases: ({ partition, encounterId, className, specName }) => {
      const cut = page(partition !== NEXT ? 0 : 12);
      if (partition === NEXT && encounterId === BOSS && className === compact(first.class) && specName === compact(first.spec))
        cut.rankings.slice(5).forEach(r => { r.amount = 0; });
      return cut;
    } });
  assert.equal(failures, 0);
  assert.deepEqual(json.find(l => l.zone === RAID.zoneId && l.recipe).supersededBy, [{ id: NEXT, name: "fixture partition" }]);
  const matrix = json.filter(l => l.encounter === KITHIX.id && l.trigger === undefined);
  assert.equal(matrix.length, 5 * (PINS.length + 1));
  assert.equal(matrix.find(l => l.partition === NEXT && l.difficulty === 5 && l.size === 20).entries, 40);
  const counts = json.filter(l => l.trigger === "mythic-entries"), fresh = counts.pop();
  assert.deepEqual(counts.map(l => l.partition), PINS);
  assert.ok(counts.every(l => l.shortOfTrigger === storedSpecs.size));
  assert.deepEqual([fresh.partition, fresh.atMinimum, fresh.shortOfTrigger, fresh.short.length, fresh.minimum], [NEXT, 40, 0, 0, LIVE_LEADERBOARDS.minSamples]);
  // One parity line, for the reported partition only.
  const [parity, ...more] = json.filter(l => l.trigger === "parity");
  assert.equal(more.length, 0);
  const others = RAID.encounters.length - 1;
  assert.equal(parity.partition, NEXT); assert.equal(parity.encounters.length, others); assert.equal(parity.missing, 1);
  const boss = parity.encounters.find(e => e.encounter === BOSS);
  assert.equal(stored(BOSS), roster.length - 1, "one spec has no stored row on this boss");
  assert.deepEqual([boss.storedToday, boss.atMinimum, boss.missing, boss.missingSpecs], [stored(BOSS), 39, 1, [`${first.class} ${first.spec}`]]);
  assert.ok(record.filter(q => q.includes("characterRankings(metric: ") && q.includes(`partition: ${NEXT},`)).length === 8 + others * 8);
});

test("with Kith'ix in the recipe since the switch, parity does not query it a second time", async () => {
  const raid = RAID;
  assert.ok(raid.encounters.some(e => e.id === KITHIX.id));
  const zones = zonesToday();
  zones[0].partitions.push({ id: NEXT, name: "fixture partition", compactName: "fixture", default: false });
  const { failures, json, record } = await probe({ zones });
  assert.equal(failures, 0);
  const parity = json.find(l => l.trigger === "parity");
  assert.equal(parity.encounters.some(e => e.encounter === KITHIX.id), false);
  assert.equal(parity.encounters.length, raid.encounters.length - 1);
  const kithixBatches = record.filter(q => q.includes("encounter(id: 3513)") && q.includes(`partition: ${NEXT},`));
  assert.equal(kithixBatches.length, Math.ceil(roster.length / LIVE_LEADERBOARDS.batchSize));
});

test("once the reviewed raid no longer holds Kith'ix, the probe stops asking about him and keeps the parity counts", async () => {
  const at = RAID.encounters.findIndex(e => e.id === KITHIX.id), [removed] = RAID.encounters.splice(at, 1);
  try {
    const zones = zonesToday();
    zones[0].partitions.push({ id: NEXT, name: "fixture partition", compactName: "fixture", default: false });
    const { failures, json, record } = await probe({ zones });
    assert.equal(failures, 0);
    assert.ok(!json.some(l => l.encounter === KITHIX.id) && !record.some(q => /encounter\(id: ?3513\)/.test(q)));
    const [parity, ...more] = json.filter(l => l.trigger === "parity");
    assert.deepEqual([parity.partition, parity.encounters.length, more.length], [NEXT, RAID.encounters.length, 0]);
  } finally { RAID.encounters.splice(at, 0, removed); }
});

test("a refused combination is reported, not counted; a transport failure is counted", async () => {
  const refused = await probe({ kithix: (_p, difficulty) => difficulty === 1 ? { error: "Invalid partition\nspecified" } : page(0) });
  assert.equal(refused.failures, 0);
  assert.equal(refused.json.find(l => l.encounter === KITHIX.id && l.difficulty === 1).error, "Invalid partition specified");
  const down = await probe({ kithix: (partition, difficulty) => partition === RAID.partition && difficulty === 4 ? { status: 503 } : page(0) });
  assert.equal(down.failures, 1);
});

/* PTR coverage. zonesPtr() adds the zones the 2026-12-04 probe (run 47357982058) listed
   for the 12.2 cycle, with their partitions, difficulties and encounters as recorded
   there, plus the frozen and closed-cycle zones selection must leave alone. Zone 51 is the
   trap: a 12.1 lair zone, still not frozen, with a bare "PTR" partition and one
   encounter, the same shape as the 12.2 lair (zone 62). Only the dates tell them apart.
   The cycle is passed in rather than read from PHASES, so these tests outlive the flip. */
const CYCLE = { ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
const IN_CYCLE = Date.parse("2026-12-04T15:00:00Z"), BEFORE = Date.parse("2026-07-20T15:00:00Z");
const raidDifficulties = mythicSize => [{ id: 5, name: "Mythic", sizes: [mythicSize] }, { id: 4, name: "Heroic", sizes: [] },
  { id: 3, name: "Normal", sizes: [] }, { id: 1, name: "LFR", sizes: [] }];
const dungeon = [{ id: 10, name: "Dungeon", sizes: [5] }], keystone = { min: 2, max: 30, bucket: 1, type: "Keystone Level" };
const named = list => list.map(([id, name]) => ({ id, name }));
const WORLDCORE = named([[53540, "Azhemoth"], [53541, "Keth'rezar, Oblivion's Grasp"], [53542, "Forgewatcher Eccutus"], [53543, "Vixilath"],
  [53544, "The Oracle"], [53545, "Gemellus Prime"], [53546, "Echo of Archaedas"], [53547, "Xal'atath"]]);
const SEASON3 = named([[161195, "Iron Docks"], [162811, "Magisters' Terrace"], [162874, "Maisara Caverns"], [112284, "Sanguine Depths"],
  [60725, "The Stonecore"], [161841, "The Underrot"], [63062, "Thraegar's Stand"], [162451, "Uldaman: Legacy of Tyr"]]);
const listed = (id, name) => ({ id, name, compactName: name, default: true });
function zonesPtr() {
  return [...zonesToday(),
    { id: 64, name: "Mythic+ Season 3 (PTR)", frozen: false, partitions: [listed(1, "PTR")], difficulties: dungeon, encounters: SEASON3, brackets: keystone },
    { id: 63, name: "Mythic+ Season 3", frozen: true, partitions: [listed(1, "Season 3")], difficulties: dungeon,
      encounters: SEASON3.map(e => ({ ...e, id: e.id + 1_000_000 })), brackets: keystone },
    { id: 62, name: "The Gearhold (PTR)", frozen: false, partitions: [listed(1, "PTR")], difficulties: raidDifficulties(25),
      encounters: named([[53549, "Noctinaxx"]]), brackets: null },
    { id: 60, name: "The Worldcore (PTR)", frozen: false, partitions: [listed(1, "12.2 PTR")], difficulties: raidDifficulties(20), encounters: WORLDCORE, brackets: null },
    { id: 59, name: "The Worldcore", frozen: true, partitions: [listed(1, "12.2")], difficulties: raidDifficulties(20),
      encounters: WORLDCORE.map(e => ({ ...e, id: e.id - 50_000 })), brackets: { min: 314, max: 389, bucket: 3, type: "Item Level" } },
    { id: 56, name: "Mythic+ Season 2 (PTR)", frozen: true, partitions: [listed(1, "PTR")], difficulties: dungeon,
      encounters: named([[62993, "Altar of Fangs"]]), brackets: keystone },
    { id: 54, name: "The Venomous Abyss (PTR)", frozen: true, partitions: [listed(1, "12.1 PTR"), listed(2, "12.1.5 PTR")],
      difficulties: raidDifficulties(20), encounters: named([[53470, "Nek'zali the Soulcoiler"]]), brackets: null },
    { id: 52, name: "Dummy Dome", frozen: false, partitions: [listed(1, "12.1 PTR"), listed(2, "12.1.5 PTR")],
      difficulties: [{ id: 3, name: "Normal", sizes: [] }], brackets: null,
      encounters: [...DUMMY_ENCOUNTERS.map(e => ({ id: e.id, name: `${e.targets} target` })), { id: 3594, name: "Hazardous Healer" }] },
    { id: 51, name: "Sporefall (PTR)", frozen: false, partitions: [listed(1, "PTR")], difficulties: raidDifficulties(25),
      encounters: named([[53159, "Rotmire"]]), brackets: null },
  ];
}
const specOf = ({ className, specName }) => roster.find(s => s.class.replace(/ /g, "") === className && s.spec.replace(/ /g, "") === specName);
const dps = roster.filter(s => s.role === "DPS");
const ptrIds = zones => new Set(zones.filter(z => [64, 62, 60, 51].includes(z.id)).flatMap(z => z.encounters.map(e => e.id)));
const queriesFor = (record, ids) => record.filter(q => { const m = q.match(/encounter\(id: (\d+)\)/); return m && ids.has(Number(m[1])); });
const roles = (DPS, Healer, Tank) => ({ DPS, Healer, Tank });

test("PTR coverage on the 12-04 zone shape: selection by partition label, the 12.1 cuts, and counts as the collector counts", async () => {
  const zones = zonesPtr(), [zeroed] = dps;
  // Boards with entries: Azhemoth on Mythic and Heroic, every Season 3 dungeon, and the 12.1 lair.
  const boards = ({ zoneId, encounterId, difficulty }) => (zoneId === 60 && encounterId === 53540 && [5, 4].includes(difficulty))
    || zoneId === 64 || (zoneId === 51 && difficulty === 5) ? [page(40), page(7)] : [page(0), page(0)];
  const aliases = cut => {
    const spec = specOf(cut);
    if (cut.zoneId === 60) return cut.difficulty === 4 ? page(3, { startTime: IN_CYCLE })
      : page({ DPS: 12, Healer: 4, Tank: 10 }[spec.role], { startTime: IN_CYCLE });
    if (cut.zoneId === 51) return page(20, { startTime: BEFORE });
    const board = page({ DPS: 30, Healer: 12, Tank: 9 }[spec.role], { startTime: IN_CYCLE, bracketData: 10, hardModeLevel: 10 });
    board.rankings.slice(20).forEach(r => { r.bracketData = r.hardModeLevel = 12; });
    // One DPS spec's Iron Docks page lists 12 entries, 3 of them with no damage: 9 count.
    if (spec === zeroed && cut.encounterId === 161195) { board.rankings = board.rankings.slice(0, 12); board.count = 12; board.rankings.slice(9).forEach(r => { r.amount = 0; }); }
    return board;
  };
  const { failures, json, record, lines } = await probe({ zones, boards, aliases, phases: CYCLE });
  assert.equal(failures, 0);

  // What was chosen, and why, one line per zone with a PTR-labelled partition.
  const chosen = json.filter(l => l.ptrCoverage === "zone").map(l => [l.zone, l.shape, l.encounters, l.selected, l.excluded ?? null,
    l.partitions.map(p => p.verdict).join()]);
  assert.deepEqual(chosen, [[64, "keystone", 8, [1], null, "unlabeled"], [62, "single-encounter", 1, [1], null, "unlabeled"],
    [60, "multi-encounter", 8, [1], null, "cycle"], [56, "keystone", 1, [], "frozen", "unlabeled"],
    [54, "single-encounter", 1, [], "frozen", "other-patch,other-patch"], [52, "multi-encounter", 5, [], "no partition for this cycle", "other-patch,other-patch"],
    [51, "single-encounter", 1, [1], null, "unlabeled"]]);
  const dome = json.find(l => l.ptrCoverage === "dummy-dome");
  assert.equal(dome.hasCyclePartition, false);
  assert.deepEqual(dome.zones.map(z => [z.zone, z.partitions.map(p => p.name)]), [[52, ["12.1 PTR", "12.1.5 PTR"]]]);
  // Nothing outside the chosen zones is queried: not the frozen live 12.2 zones, not 12.1's,
  // except the one control read on the closed 12.1 Dummy Dome (below).
  const ids = ptrIds(zones), touched = new Set(record.filter(q => !q.includes(" c: characterRankings("))
    .flatMap(q => [...q.matchAll(/encounter\(id: ?(\d+)\)/g)].map(m => Number(m[1]))));
  for (const zone of zones.filter(z => [63, 59, 56, 54, 52].includes(z.id))) assert.ok(zone.encounters.every(e => !touched.has(e.id)), `zone ${zone.id}`);

  // The control reads the closed 12.1 Dummy Dome as the August recipe did.
  const control = json.find(l => l.ptrCoverage === "control");
  assert.deepEqual([control.encounter, control.zone, control.httpStatus, control.entries], [DUMMY_ENCOUNTERS[0].id, 52, 200, 3]);
  assert.ok(record.includes(`{ worldData { encounter(id: ${DUMMY_ENCOUNTERS[0].id}) { id zone { id } c: characterRankings(metric: dps, page: 1) } } }`));
  // Every shape is tried on each partition's first encounter; WCL answers the full one here, and it holds entries.
  const shapes = json.filter(l => l.ptrCoverage === "shape");
  assert.deepEqual(shapes.map(l => [l.zone, l.encounter, l.chosen]), [[64, 161195, "partition+difficulty+size"], [62, 53549, "partition+difficulty+size"],
    [60, 53540, "partition+difficulty+size"], [51, 53159, "partition+difficulty+size"]]);
  const tried = shapes.find(l => l.zone === 60).tried;
  assert.deepEqual(tried.map(t => [t.shape, t.boards.map(b => [b.difficulty, b.size, b.state])]), [
    ["partition+difficulty+size", [[5, 20, "entries"], [4, null, "entries"], [3, null, "empty"], [1, null, "empty"]]],
    ["difficulty+size", [[5, 20, "entries"], [4, null, "entries"], [3, null, "empty"], [1, null, "empty"]]],
    ["difficulty", [[5, null, "entries"], [4, null, "entries"], [3, null, "empty"], [1, null, "empty"]]],
    ["none", [[null, null, "empty"]]]]);

  // The cuts: every listed difficulty, the one listed size or none, every key, on the selected partition.
  const allBoards = queriesFor(record, ids).filter(q => q.includes(" d: characterRankings("));
  const boardQueries = allBoards.filter(q => q.includes("partition: 1,"));
  assert.equal(boardQueries.length, 8 * 4 + 1 * 4 + 8 * 1 + 1 * 4);
  // The other shapes, read once each on the first encounter; the chosen shape's first-encounter boards are not read twice.
  assert.equal(allBoards.length - boardQueries.length, 3 + 9 + 9 + 9);
  assert.ok(allBoards.every(q => !q.includes("bracket:")));
  const azhemoth = boardQueries.filter(q => q.includes("encounter(id: 53540)"));
  assert.deepEqual(azhemoth.map(q => [q.match(/difficulty: (\d+)/)[1], q.match(/size: (\d+)/)?.[1] ?? null]), [["5", "20"], ["4", null], ["3", null], ["1", null]]);
  assert.ok(boardQueries.filter(q => q.includes("encounter(id: 161195)")).every(q => q.includes("difficulty: 10, size: 5)")));
  const specQueries = queriesFor(record, ids).filter(q => q.includes(" s0: characterRankings("));
  assert.equal(specQueries.length, (2 + 8 + 1) * Math.ceil(roster.length / LIVE_LEADERBOARDS.batchSize));
  const metrics = specQueries.flatMap(q => [...q.matchAll(/metric: (\w+), className: ("[^"]+"), specName: ("[^"]+")/g)]
    .map(m => [specOf({ className: JSON.parse(m[2]), specName: JSON.parse(m[3]) }).role, m[1]]));
  assert.deepEqual([...new Set(metrics.map(m => m.join()))].sort(), ["DPS,dps", "Healer,hps", "Tank,dps"]);

  const cut = (zone, encounter, difficulty) => json.find(l => l.ptrCoverage === "cut" && l.zone === zone && l.encounter === encounter && l.difficulty === difficulty);
  const mythic = cut(60, 53540, 5);
  assert.deepEqual([mythic.partitionName, mythic.shape, mythic.size, mythic.board.state, mythic.minimum], ["12.2 PTR", "partition+difficulty+size", 20, "entries", MIN_RANK_N]);
  assert.deepEqual(mythic.atMinimum, roles(27, 0, 6));
  assert.deepEqual(mythic.withEntries, roles(27, 7, 6));
  assert.deepEqual([mythic.predatingCycle, mythic.oldestRun, mythic.newestRun, mythic.capped], [0, "2026-12-04", "2026-12-04", 0]);
  assert.equal(Object.keys(mythic.entries).length, 40);
  assert.equal(mythic.entries["Priest Holy"], 4);
  const empty = cut(60, 53541, 5);
  assert.deepEqual([empty.board.state, empty.entries, empty.atMinimum], ["empty", undefined, roles(0, 0, 0)]);
  const docks = cut(64, 161195, 10);
  assert.deepEqual([docks.keystoneBracket, docks.size, docks.atMinimum], ["every key", 5, roles(26, 7, 0)]);
  assert.equal(docks.entries[`${zeroed.class} ${zeroed.spec}`], 9);
  assert.deepEqual(docks.keyLevels, { 10: 26 * 20 + 9 + 7 * 12 + 6 * 9, 12: 26 * 10 });
  // The 12.1 lair is chosen by its label, and its dates say whose it is.
  const lair = cut(51, 53159, 5);
  assert.deepEqual([lair.atMinimum, lair.predatingCycle, lair.newestRun], [roles(27, 7, 6), 40 * 20, "2026-07-20"]);

  const summary = (zone, difficulty) => json.find(l => l.ptrCoverage === "summary" && l.zone === zone && l.difficulty === difficulty);
  const raid = summary(60, 5);
  assert.deepEqual([raid.encounters, raid.unknownCuts, raid.everyEncounter, raid.anyEncounter, raid.pooled],
    [8, 0, roles(0, 0, 0), roles(27, 0, 6), roles(27, 0, 6)]);
  assert.deepEqual(raid.perEncounter.map(e => e.board), ["entries", ...Array(7).fill("empty")]);
  assert.deepEqual(summary(60, 4).pooled, roles(0, 0, 0));
  const mplus = summary(64, 10);
  assert.deepEqual([mplus.encounters, mplus.everyEncounter, mplus.anyEncounter, mplus.pooled], [8, roles(26, 7, 0), roles(27, 7, 0), roles(27, 7, 6)]);
  assert.deepEqual(json.filter(l => l.ptrCoverage === "rate").map(l => l.at), ["start", "before spec counts", "end"]);
  assert.ok(!lines.join("\n").includes("PRIVATE-"));
});

test("PTR coverage withholds the spec counts when the hourly budget cannot cover them", async () => {
  const zones = zonesPtr();
  const { failures, json, record } = await probe({ zones, phases: CYCLE, boards: ({ zoneId }) => zoneId === 64 ? [page(40), page(7)] : [page(0), page(0)],
    rate: () => ({ limitPerHour: 3600, pointsSpentThisHour: 3400, pointsResetIn: 900 }) });
  assert.equal(failures, 1);
  const budget = json.find(l => l.ptrCoverage === "budget");
  assert.deepEqual([budget.ok, budget.need, budget.room], [false, 8 * 40 * LIVE_LEADERBOARDS.estimatedPointsPerCut + LIVE_LEADERBOARDS.budgetReserve, 200]);
  assert.equal(queriesFor(record, ptrIds(zones)).filter(q => q.includes(" s0: ")).length, 0);
  const docks = json.find(l => l.ptrCoverage === "cut" && l.encounter === 161195);
  assert.deepEqual([docks.board.state, docks.atMinimum], ["withheld", null]);
  assert.equal(json.find(l => l.ptrCoverage === "summary" && l.zone === 64).unknownCuts, 8);
});

test("PTR coverage: a refused board is reported, not counted; a transport failure is counted", async () => {
  const zones = zonesPtr();
  const boards = ({ zoneId, difficulty }) => zoneId === 62 && difficulty === 1 ? [{ error: "Invalid difficulty\nspecified" }, page(0)]
    : zoneId === 51 && difficulty === 4 ? { status: 503 } : [page(0), page(0)];
  const { failures, json } = await probe({ zones, boards, phases: CYCLE });
  // The 503 meets the three shapes that send a difficulty, on the lair's one encounter: three transport failures.
  assert.equal(failures, 3);
  const lfr = json.find(l => l.ptrCoverage === "cut" && l.zone === 62 && l.difficulty === 1);
  assert.deepEqual([lfr.board.state, lfr.board.error, lfr.atMinimum], ["refused", "Invalid difficulty specified", null]);
  assert.equal(json.find(l => l.ptrCoverage === "cut" && l.zone === 51 && l.difficulty === 4).board.state, "unreachable");
});

test("Dummy Dome is found by its reviewed encounters, and a partition for the cycle is selected like any other", async () => {
  const zones = zonesPtr(), dome = zones.find(z => z.id === 52);
  dome.partitions.push(listed(3, "12.2 PTR"));
  const { failures, json, record } = await probe({ zones, phases: CYCLE });
  assert.equal(failures, 0);
  const line = json.find(l => l.ptrCoverage === "dummy-dome");
  assert.equal(line.hasCyclePartition, true);
  assert.deepEqual(line.zones[0].cyclePartitions, [{ id: 3, name: "12.2 PTR" }]);
  assert.deepEqual(json.find(l => l.ptrCoverage === "zone" && l.zone === 52).selected, [3]);
  const domeBoards = queriesFor(record, new Set(dome.encounters.map(e => e.id))).filter(q => q.includes(" d: characterRankings("));
  assert.equal(domeBoards.length, 5 + 3);
  assert.equal(domeBoards.filter(q => q.includes("partition: 3, difficulty: 3)")).length, 5);
});

/* The 2026-12-05 run (47615308876): every PTR board refused the full shape with "Invalid
   raid zone specified." while the live zones answered. The fixtures refuse what the run
   refused and answer what the 12.1 recipes sent. */
const REFUSAL = "Invalid raid zone specified.";
const ptrZone = zoneId => [64, 62, 60, 51].includes(zoneId);

test("PTR coverage: a zone that refuses a partition is read with the first shape that answers, and no chosen query sends one", async () => {
  const zones = zonesPtr();
  const boards = ({ zoneId, encounterId, partition, difficulty }) => ptrZone(zoneId) && partition != null ? [{ error: REFUSAL }, { error: REFUSAL }]
    : zoneId === 60 && encounterId === 53540 && difficulty === 4 ? [page(30), page(5)] : [page(0), page(0)];
  const aliases = cut => page(cut.partition == null && cut.zoneId === 60 ? 11 : 0, { startTime: IN_CYCLE });
  const { failures, json, record } = await probe({ zones, boards, aliases, phases: CYCLE });
  assert.equal(failures, 0);
  const shapes = json.filter(l => l.ptrCoverage === "shape");
  assert.deepEqual(shapes.map(l => [l.zone, l.chosen]), [[64, "difficulty+size"], [62, "difficulty+size"], [60, "difficulty+size"], [51, "difficulty+size"]]);
  const raid = shapes.find(l => l.zone === 60).tried[0];
  assert.deepEqual(raid.boards.map(b => [b.state, b.error]), Array(4).fill(["refused", REFUSAL]));
  // The chosen cuts send no partition: not on a board, not in a spec batch.
  const ids = ptrIds(zones), reads = queriesFor(record, ids);
  // Only the full shape's tries carry one: zone 64's one dungeon difficulty, then four each.
  assert.equal(reads.filter(q => q.includes("partition:")).length, 1 + 4 + 4 + 4);
  const heroic = json.find(l => l.ptrCoverage === "cut" && l.zone === 60 && l.encounter === 53540 && l.difficulty === 4);
  assert.deepEqual([heroic.shape, heroic.size, heroic.board.state, heroic.atMinimum], ["difficulty+size", null, "entries", roles(27, 7, 6)]);
  const specBatches = reads.filter(q => q.includes(" s0: characterRankings("));
  assert.equal(specBatches.length, Math.ceil(roster.length / LIVE_LEADERBOARDS.batchSize));
  assert.ok(specBatches.every(q => q.includes("page: 1, difficulty: 4)")));
  assert.equal(json.find(l => l.ptrCoverage === "summary" && l.zone === 60 && l.difficulty === 4).shape, "difficulty+size");
});

test("PTR coverage: a zone that refuses a difficulty too is read at its default, and a zone no shape answers is named, not counted", async () => {
  const zones = zonesPtr();
  const boards = ({ zoneId, partition, difficulty }) => zoneId === 62 || (ptrZone(zoneId) && (partition != null || difficulty != null))
    ? [{ error: REFUSAL }, page(0)] : zoneId === 60 ? [page(12), page(2)] : [page(0), page(0)];
  const { failures, json, record } = await probe({ zones, boards, phases: CYCLE });
  assert.equal(failures, 0);
  const shapes = json.filter(l => l.ptrCoverage === "shape");
  assert.deepEqual(shapes.map(l => [l.zone, l.chosen]), [[64, "none"], [62, null], [60, "none"], [51, "none"]]);
  const lair = shapes.find(l => l.zone === 62);
  assert.deepEqual(lair.tried.map(t => t.boards.length), [4, 4, 4, 1]);
  assert.ok(lair.tried.every(t => t.boards.every(b => b.state === "refused")));
  // One cut per encounter at the zone's default difficulty; the lair gets none.
  const cuts = json.filter(l => l.ptrCoverage === "cut");
  assert.equal(cuts.filter(l => l.zone === 62).length, 0);
  const raid = cuts.filter(l => l.zone === 60);
  assert.deepEqual(raid.map(l => [l.shape, l.difficulty, l.difficultyName, l.size, l.board.state]), Array(8).fill(["none", null, "zone default", null, "entries"]));
  assert.deepEqual(json.filter(l => l.ptrCoverage === "summary" && l.zone === 60).map(l => [l.shape, l.encounters]), [["none", 8]]);
  // The lair was read 13 times and never again; the raid's other 7 encounters once each.
  const lairReads = queriesFor(record, new Set([53549]));
  assert.equal(lairReads.length, 13);
  assert.equal(queriesFor(record, new Set(WORLDCORE.map(e => e.id))).filter(q => q.includes(" d: ")).length, 13 + 7);
  assert.deepEqual(json.find(l => l.ptrCoverage === "done").noShapeAnswered, [{ zone: 62, partition: 1 }]);
});

test("PTR coverage: the control's refusal is reported, not counted; a transport failure is counted", async () => {
  const zones = zonesPtr();
  const refused = await probe({ zones, phases: CYCLE, control: () => ({ error: REFUSAL }) });
  assert.equal(refused.failures, 0);
  const line = refused.json.find(l => l.ptrCoverage === "control");
  assert.deepEqual([line.httpStatus, line.entries, line.error], [200, null, REFUSAL]);
  const down = await probe({ zones, phases: CYCLE, control: () => ({ status: 502 }) });
  assert.equal(down.failures, 1);
  assert.equal(down.json.find(l => l.ptrCoverage === "control").httpStatus, 502);
});

test("between cycles the PTR section only says so", async () => {
  const zones = zonesPtr();
  const { failures, json, record } = await probe({ zones, phases: { ...PHASES, ptr: null } });
  assert.equal(failures, 0);
  assert.deepEqual(json.filter(l => l.ptrCoverage).map(l => l.ptrCoverage), ["skipped"]);
  assert.equal(record.filter(q => q.includes("rateLimitData")).length, 0);
  assert.equal(queriesFor(record, ptrIds(zones)).length, 0);
});

test("partition verdicts read the label, not the zone", () => {
  const cycle = { patch: "12.2" };
  assert.deepEqual(["12.2 PTR", "PTR", "12.1 PTR", "12.1.5 PTR", "12.2.5 PTR", "12.2", "Season 3", null].map(n => ptrPartitionVerdict(n, cycle)),
    ["cycle", "unlabeled", "other-patch", "other-patch", "other-patch", null, null, null]);
});
