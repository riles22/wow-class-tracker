import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { collectLeaderboards, LIVE_LEADERBOARDS, expectedMetricName, partitionSupersession, leaderboardPhaseOk,
  leaderboardCeiling, leaderboardPartitions, leaderboardNamePattern, leaderboardNameRegex, leaderboardMinRows,
  firstWeeksProblem, FIRST_WEEKS_MAX_DAYS } from "../src/wcl-live.mjs";
import { PHASES } from "../src/normalize.mjs";
import { minRowsOf } from "../src/check-refresh.mjs";

const roster = JSON.parse(await readFile(new URL("../data/specs.json", import.meta.url), "utf8"))
  .map(({ class: className, spec, role }) => ({ class: className, spec, role }));
/* The collector runs over the real recipe, whichever season it holds (2026-12-21): encounters,
   partitions and counts are read from it below, so the season switch edits only the pinned
   test near the end. The fixtures' runs are from September 2026, so its start is set to
   August for this file, and the normal minimums apply. */
const COMMITTED = { ...LIVE_LEADERBOARDS };
LIVE_LEADERBOARDS.liveSince = "2026-08-18"; LIVE_LEADERBOARDS.firstWeeks = null;
const [RAID, MPLUS] = LIVE_LEADERBOARDS.brackets;
const cutsOf = cfg => cfg.encounters.length * roster.length, CUTS = cutsOf(RAID) + cutsOf(MPLUS);
const compact = text => text.replace(/ /g, "");
const isSpec = (cut, s) => cut.className === compact(s.class) && cut.specName === compact(s.spec);
const now = new Date("2026-09-05T20:00:00Z");
const phases = { liveSeason: LIVE_LEADERBOARDS.season, liveLabel: LIVE_LEADERBOARDS.label, liveSince: LIVE_LEADERBOARDS.liveSince };
const ok = data => ({ status: 200, json: { data } });
const options = { roster, now, phases, pause: async () => {} };
function zoneOf(cfg) {
  return { id: cfg.zoneId, name: cfg.zoneName, frozen: false,
    partitions: cfg.reviewedPartitions.map(p => ({ ...p })), difficulties: [{ id: cfg.difficulty, sizes: [cfg.size] }],
    encounters: [...cfg.encounters, ...cfg.excludedEncounters].map(e => ({ ...e })),
    ...(cfg.bracketMetadata ? { brackets: { ...cfg.bracketMetadata } } : {}) };
}
function pageOf(spec, cfg, count = 100) {
  return { count, page: 1, hasMorePages: count === 100, rankings: Array.from({ length: count }, (_, i) => ({
    class: spec.className, spec: spec.specName, amount: 1000 - i, startTime: Date.parse("2026-09-01T12:00:00Z") + i,
    ...(cfg.keystoneLevel ? { hardModeLevel: 10, bracketData: 10 } : { hardModeLevel: 0, bracketData: 320 }),
    // Repeated player identities are deliberate: the recipe measures entries.
    name: "PRIVATE-PLAYER-NAME", server: { name: "PRIVATE-SERVER" }, report: { code: "PRIVATE-REPORT-ID" },
  })) };
}
function fakeQuery({ mutateZone, mutateCut, mutateResponse, rate, record = [] } = {}) {
  return async expression => {
    record.push(expression);
    if (expression.includes("rateLimitData")) return ok({ rateLimitData: rate?.(record) ?? { limitPerHour: 3600, pointsSpentThisHour: 0, pointsResetIn: 1200 } });
    const zoneId = Number(expression.match(/zone\(id: (\d+)\)/)?.[1]);
    if (zoneId) {
      const cfg = LIVE_LEADERBOARDS.brackets.find(b => b.zoneId === zoneId), zone = zoneOf(cfg);
      mutateZone?.(zone, cfg);
      return ok({ worldData: { zone } });
    }
    const encounterId = Number(expression.match(/encounter\(id: (\d+)\)/)?.[1]);
    const cfg = LIVE_LEADERBOARDS.brackets.find(b => b.encounters.some(e => e.id === encounterId));
    const encounter = { id: encounterId, zone: { id: cfg.zoneId } };
    const specs = [...expression.matchAll(/s(\d+): characterRankings\(metric: (\w+), className: ("[^"]+"), specName: ("[^"]+")/g)]
      .map(m => ({ alias: `s${m[1]}`, metric: m[2], className: JSON.parse(m[3]), specName: JSON.parse(m[4]) }));
    assert.ok(specs.length >= 1 && specs.length <= 5);
    for (const spec of specs) {
      const page = pageOf(spec, cfg);
      mutateCut?.(page, spec, cfg, encounterId);
      encounter[spec.alias] = page;
    }
    const response = ok({ worldData: { encounter } }); mutateResponse?.(response, specs, cfg, encounterId);
    return response;
  };
}

test("collects exact per-encounter medians for all 40 specs in one ranked request per five specs", async () => {
  const record = [], original = JSON.stringify(roster);
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ record }) });
  assert.equal(result.updates.metrics.length, CUTS);
  assert.equal(result.querySummary.rankedBatches, CUTS / 5); assert.equal(result.querySummary.budgetChecks, Math.ceil(CUTS / 5 / 16));
  assert.equal(result.querySummary.abortReason, null); assert.equal(JSON.stringify(roster), original);
  for (const e of LIVE_LEADERBOARDS.brackets.flatMap(cfg => cfg.excludedEncounters)) assert.ok(record.every(q => !q.includes(`encounter(id: ${e.id})`)), e.name);
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    const cuts = cutsOf(cfg);
    assert.equal(result.brackets[cfg.key].status, "success"); assert.equal(result.brackets[cfg.key].cuts.length, cuts);
    assert.equal(result.brackets[cfg.key].rows, cuts); assert.equal(result.brackets[cfg.key].verifiedCuts, cuts);
    for (const row of result.updates.metrics.filter(r => r.bracket === cfg.bracket)) {
      assert.equal(row.era, "live"); assert.equal(row.value, 951); assert.equal(row.n, 100);
      assert.equal(row.asOf, "2026-09-01"); assert.equal(row.sample.kind, "leaderboard-entries");
      assert.equal(row.sample.cap, 100); assert.equal(row.sample.observedAt, now.toISOString());
      assert.equal(row.sample.newestRun, "2026-09-01T12:00:00.099Z");
      const spec = roster.find(s => s.class === row.class && s.spec === row.spec), metric = spec.role === "Healer" ? "hps" : "dps";
      const encounter = cfg.encounters.find(e => e.id === row.sample.encounterId);
      assert.equal(row.unit, metric.toUpperCase()); assert.equal(row.name, expectedMetricName(cfg, encounter, metric));
    }
  }
  const keys = record.filter(q => q.includes("encounter(id:") && q.includes(`difficulty: ${MPLUS.difficulty},`));
  assert.ok(keys.length === cutsOf(MPLUS) / 5 && keys.every(q => q.includes(`bracket: ${MPLUS.rankingBracket}`)));
  const output = JSON.stringify(result);
  assert.ok(!output.includes("PRIVATE-")); assert.ok(!output.includes('"rankings"'));
});

test("pins live zone identity and +10 bracket mapping; only curly apostrophes normalize", async () => {
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateZone: zone => {
    zone.encounters.forEach(e => e.name = e.name.replace(/'/g, "’"));
  } }) });
  assert.equal(result.updates.metrics.length, CUTS);
  const wrong = await collectLeaderboards({ ...options, query: fakeQuery({ mutateZone: (zone, cfg) => {
    if (cfg.bracket === "mplus") zone.brackets.min = 1;
    else zone.name = "Different Raid";
  } }) });
  assert.equal(wrong.updates.metrics.length, 0); assert.equal(wrong.querySummary.rankedBatches, 0);
  assert.equal(wrong.brackets["wcl-leaderboard-raid"].status, "invalid");
  assert.match(wrong.brackets["wcl-leaderboard-mplus"].failures[0].detail, /metadata differs/);
});

test("a phase flip or missing roster member cannot collect old-season rankings", async () => {
  let calls = 0;
  const result = await collectLeaderboards({ ...options, phases: { ...phases, liveSeason: "another season" }, query: async () => { calls++; } });
  assert.equal(calls, 0); assert.equal(result.updates.metrics.length, 0);
  assert.equal(result.brackets["wcl-leaderboard-raid"].status, "invalid");
  await assert.rejects(() => collectLeaderboards({ ...options, roster: roster.slice(1), query: fakeQuery() }), /40-spec/);
});

test("empty final boss and sparse cuts are explicit omissions, never invented medians", async () => {
  const last = RAID.encounters.at(-1).id, dungeon = MPLUS.encounters[0].id;
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateCut: (page, spec, cfg, encounterId) => {
    if (encounterId === last || (encounterId === dungeon && spec.specName === "Blood")) {
      page.rankings = encounterId === last ? [] : page.rankings.slice(0, 9); page.count = page.rankings.length; page.hasMorePages = false;
    }
  } }) });
  assert.equal(result.brackets["wcl-leaderboard-raid"].status, "success");
  assert.equal(result.brackets["wcl-leaderboard-raid"].rows, cutsOf(RAID) - 40); assert.equal(result.brackets["wcl-leaderboard-raid"].omissions.length, 40);
  assert.ok(!result.updates.metrics.some(r => r.sample.encounterId === last));
  const cut = result.brackets["wcl-leaderboard-mplus"].cuts.find(c => c.encounterId === dungeon && c.spec === "Blood");
  assert.equal(cut.status, "sparse"); assert.equal(cut.samples, 9);
  assert.ok(!result.updates.metrics.some(r => r.sample.encounterId === dungeon && r.spec === "Blood"));
});

test("too little verified coverage stays partial even with no request failures", async () => {
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateCut: (page, _spec, cfg, encounterId) => {
    if (encounterId !== cfg.encounters[0].id) { page.rankings = []; page.count = 0; page.hasMorePages = false; }
  } }) });
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    assert.equal(result.brackets[cfg.key].status, "partial"); assert.equal(result.brackets[cfg.key].rows, 40);
    assert.equal(result.brackets[cfg.key].verifiedCuts, cutsOf(cfg)); assert.equal(result.brackets[cfg.key].failures.length, 0);
  }
});

test("invalid returned key, class, value, timestamp or ordering never lands that cut", async () => {
  const bad = [
    page => { page.rankings[0].class = "WrongClass"; },
    page => { page.rankings[0].amount = -1; },
    page => { page.rankings[0].startTime = Date.parse("2026-08-17"); },
    page => { page.rankings[0].startTime = Date.parse("2026-09-06"); },
    page => { page.rankings[1].amount = 5000; },
    page => { page.count = 101; },
    page => { page.page = 2; },
    page => { page.rankings[0].hardModeLevel = 11; },
  ];
  // One fault per spec, all on the first dungeon.
  const dungeon = MPLUS.encounters[0].id, result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateCut: (page, spec, _cfg, encounterId) => {
    if (encounterId === dungeon) bad[roster.findIndex(s => isSpec(spec, s))]?.(page);
  } }) });
  const receipt = result.brackets["wcl-leaderboard-mplus"];
  assert.equal(receipt.status, "partial"); assert.equal(receipt.failures.length, 8);
  const failed = at => receipt.failures.find(c => c.class === roster[at].class && c.spec === roster[at].spec);
  assert.equal(receipt.rows, cutsOf(MPLUS) - 8); assert.ok(bad.every((_, at) => failed(at).encounterId === dungeon
    && !result.updates.metrics.some(r => r.sample.encounterId === dungeon && r.class === roster[at].class && r.spec === roster[at].spec)));
  assert.match(failed(1).detail, /amount is negative/);
  assert.match(failed(2).detail, /predates the live season.*2026-08-17/);
  assert.match(failed(3).detail, /in the future.*2026-09-06.*observed 2026-09-05/);
});

/* Owner decision 2026-10-27: an entry that recorded no damage or healing is skipped and
   counted, not a reason to void the cut (19 raid cuts on the first 12.1.5 nightly). */
test("zero-amount entries are skipped and counted, never ranked, and cannot void a cut", async () => {
  const zero = row => ({ ...row, amount: 0 }), boss = RAID.encounters[0].id;
  const [tail, short, empty, full, disorder, clean] = roster.filter(s => s.role === "DPS");
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateCut: (page, spec, _cfg, encounterId) => {
    if (encounterId !== boss) return;
    // A board under one page whose last 3 of 30 entries recorded nothing.
    if (isSpec(spec, tail)) page.rankings = page.rankings.slice(0, 30).map((row, i) => i >= 27 ? zero(row) : row);
    // Too few positive entries left: sparse, as any short board is.
    else if (isSpec(spec, short)) page.rankings = page.rankings.slice(0, 12).map((row, i) => i >= 8 ? zero(row) : row);
    // Nothing but zero-amount entries.
    else if (isSpec(spec, empty)) page.rankings = page.rankings.slice(0, 4).map(zero);
    // A full page whose tail is zero: the positive entries are all on page 1.
    else if (isSpec(spec, full)) page.rankings = page.rankings.map((row, i) => i >= 95 ? zero(row) : row);
    // A zero ranked above a positive entry is disorder, not a skippable tail.
    else if (isSpec(spec, disorder)) page.rankings[5].amount = 0;
    else return;
    page.count = page.rankings.length; page.hasMorePages = page.rankings.length === 100;
  } }) });
  const raid = result.brackets["wcl-leaderboard-raid"];
  const of = s => r => r.class === s.class && r.spec === s.spec;
  const cut = s => raid.cuts.filter(c => c.encounterId === boss).find(of(s));
  const row = s => result.updates.metrics.filter(r => r.sample.encounterId === boss).find(of(s));
  assert.deepEqual([cut(tail).status, cut(tail).samples, cut(tail).zeroAmountEntries], ["success", 27, 3]);
  assert.deepEqual([row(tail).n, row(tail).value, row(tail).sample.zeroAmountEntries, row(tail).sample.hasMorePages], [27, 987, 3, false]);
  assert.deepEqual([cut(full).samples, row(full).n, row(full).value, row(full).sample.zeroAmountEntries, row(full).sample.hasMorePages], [95, 95, 953, 5, true]);
  assert.deepEqual([cut(short).status, cut(short).samples, cut(short).zeroAmountEntries], ["sparse", 8, 4]);
  assert.equal(cut(short).detail, "Only 8 entries; minimum is 10; 4 zero-amount entries skipped");
  assert.deepEqual([cut(empty).status, cut(empty).samples, cut(empty).detail], ["sparse", 0, "No ranked entries; 4 zero-amount entries skipped"]);
  assert.equal(row(short), undefined); assert.equal(row(empty), undefined);
  assert.equal(cut(disorder).status, "invalid"); assert.match(cut(disorder).detail, /not ordered from highest to lowest/);
  // Untouched cuts carry no zeroAmountEntries key, so today's receipts and rows are unchanged.
  assert.equal(Object.hasOwn(cut(clean), "zeroAmountEntries"), false);
  assert.equal(Object.hasOwn(row(clean).sample, "zeroAmountEntries"), false);
  assert.equal(raid.status, "partial"); assert.equal(raid.failures.length, 1); assert.equal(raid.rows, cutsOf(RAID) - 3);
});

test("ranking diagnostics distinguish a malformed amount from a malformed epoch timestamp", async () => {
  const [first, second] = MPLUS.encounters.map(e => e.id);
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateCut: (page, spec, _cfg, encounterId) => {
    if (spec.className !== "DeathKnight" || spec.specName !== "Blood") return;
    if (encounterId === first) page.rankings[0].amount = "1000";
    if (encounterId === second) page.rankings[0].startTime = "2026-09-01";
  } }) });
  const failures = result.brackets["wcl-leaderboard-mplus"].failures;
  assert.equal(failures.length, 2);
  assert.match(failures.find(c => c.encounterId === first).detail, /amount is not a finite number/);
  assert.match(failures.find(c => c.encounterId === second).detail, /timestamp is not a valid epoch-millisecond integer/);
});

test("aliased query failure preserves other valid cuts in the same request", async () => {
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateResponse: (response, _specs, cfg, encounterId) => {
    if (cfg.bracket === "raid" && encounterId === cfg.encounters[0].id) {
      response.json.errors = [{ message: "Unavailable", path: ["worldData", "encounter", "s0"] }];
      response.json.data.worldData.encounter.s0 = null;
    }
  } }) });
  assert.equal(result.brackets["wcl-leaderboard-raid"].rows, cutsOf(RAID) - 8);
  assert.equal(result.brackets["wcl-leaderboard-raid"].failures.length, 8);
  assert.equal(result.brackets["wcl-leaderboard-mplus"].status, "success");
});

test("three consecutive transport failures stop the bounded collection and retain completed cuts", async () => {
  const working = fakeQuery(); let rankingCalls = 0;
  const result = await collectLeaderboards({ ...options, query: async expression => {
    if (expression.includes("characterRankings") && ++rankingCalls > 1) return { status: 503, json: null };
    return working(expression);
  } });
  assert.equal(rankingCalls, 4); assert.equal(result.updates.metrics.length, 5);
  assert.match(result.querySummary.abortReason, /three consecutive/);
  assert.equal(result.brackets["wcl-leaderboard-raid"].status, "partial");
  assert.equal(result.brackets["wcl-leaderboard-mplus"].status, "unreachable");
});

test("initial and periodic budget checks prevent quota exhaustion", async () => {
  const initial = await collectLeaderboards({ ...options, query: fakeQuery({ rate: () => ({ limitPerHour: 3600, pointsSpentThisHour: 3500, pointsResetIn: 60 }) }) });
  assert.equal(initial.querySummary.rankedBatches, 0); assert.match(initial.querySummary.abortReason, /Insufficient/);
  let checks = 0;
  const periodic = await collectLeaderboards({ ...options, query: fakeQuery({ rate: () => ({ limitPerHour: 3600, pointsSpentThisHour: ++checks === 1 ? 0 : 3500, pointsResetIn: 60 }) }) });
  assert.equal(periodic.querySummary.rankedBatches, 16); assert.equal(periodic.updates.metrics.length, 80);
  assert.match(periodic.querySummary.abortReason, /Insufficient/);
});

test("overall deadline bounds both pauses and an unresponsive query", async () => {
  let ticks = 0;
  const paused = await collectLeaderboards({ ...options, query: fakeQuery(), maxRunMs: 10, clock: () => ticks, pause: async () => { ticks += 20; } });
  assert.equal(paused.querySummary.queries, 0); assert.match(paused.querySummary.abortReason, /deadline/);
  const hung = await collectLeaderboards({ ...options, query: () => new Promise(() => {}), maxRunMs: 10 });
  assert.match(hung.querySummary.abortReason, /deadline/); assert.equal(hung.querySummary.queries, 1);
});

/* One recipe object carries the season (2026-12-21, audit B3): its names, its row selection
   and its minimums, with the contract holding none of them. */
test("the season text in every leaderboard name and pattern comes from the recipe", () => {
  const recipe = season => ({ ...LIVE_LEADERBOARDS, season });
  const s2 = "Leaderboard median DPS (S2 Mythic: Some Boss, top 100)", key = "Leaderboard median HPS (S2 M+10: Some Dungeon, top 100)";
  assert.equal(leaderboardNamePattern("raid", recipe("s2")), "^Leaderboard median .*\\(S2 Mythic:");
  assert.equal(leaderboardNamePattern("mplus", recipe("s2")), "^Leaderboard median .*\\(S2 M\\+10:");
  assert.equal(leaderboardNameRegex(recipe("s2")).source, "^Leaderboard median (DPS|HPS) \\((S2 Mythic|S2 M\\+10): .+, top 100\\)$");
  for (const name of [s2, key]) {
    assert.ok(leaderboardNameRegex(recipe("s2")).test(name));
    assert.ok(!leaderboardNameRegex(recipe("s3")).test(name), "a row of the season before must not pass as the live one");
  }
  assert.ok(new RegExp(leaderboardNamePattern("raid", recipe("s3"))).test(s2.replace("S2", "S3")));
  assert.throws(() => leaderboardNamePattern("arena"), /no reviewed Warcraft Logs leaderboard/);
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    const name = expectedMetricName(cfg, cfg.encounters[0], "dps");
    assert.ok(name.includes(`(${LIVE_LEADERBOARDS.season.toUpperCase()} `) && leaderboardNameRegex().test(name), name);
  }
});

test("the contract names a bracket and restates neither the season pattern nor the minimum", async () => {
  const { requirements } = JSON.parse(await readFile(new URL("../data/required-sources.json", import.meta.url), "utf8"));
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    const req = requirements.find(r => r.key === cfg.key);
    assert.deepEqual([req.date, req.rows], [{ type: "leaderboardChecks", source: "warcraftlogs", leaderboard: cfg.bracket },
      { type: "metrics", source: "warcraftlogs", leaderboard: cfg.bracket }]);
    assert.equal(minRowsOf(req), cfg.minRows);
  }
});

test("first weeks of a season: the low minimums hold through their date and end by themselves", () => {
  const early = { until: "2027-03-20", reason: "boards still filling", minRows: { raid: 0, mplus: 40 } };
  const recipe = { ...LIVE_LEADERBOARDS, liveSince: "2027-02-23", firstWeeks: early };
  const [raid, mplus] = recipe.brackets;
  assert.equal(firstWeeksProblem(recipe), null);
  assert.equal(leaderboardMinRows("raid", "2027-02-23", recipe), 0);
  assert.equal(leaderboardMinRows("raid", "2027-03-20T23:59:59Z", recipe), 0, "the last day is included");
  assert.equal(leaderboardMinRows("mplus", "2027-03-20", recipe), 40);
  assert.equal(leaderboardMinRows("raid", "2027-03-21", recipe), raid.minRows, "the next day needs no edit");
  assert.equal(leaderboardMinRows("mplus", "2027-03-21T00:00:01Z", recipe), mplus.minRows);
  assert.equal(leaderboardMinRows("raid", null, recipe), raid.minRows, "no date, no allowance");
  assert.equal(leaderboardMinRows("raid", "2027-03-01", { ...recipe, firstWeeks: null }), raid.minRows);

  // A malformed or overlong entry lowers nothing, and validation reports it.
  for (const [change, why] of [
    [{ until: "2027-02-30" }, /real YYYY-MM-DD/], [{ until: "2028-03-20" }, new RegExp(`0 to ${FIRST_WEEKS_MAX_DAYS} days`)],
    [{ until: "2027-02-01" }, /days after the season start/], [{ reason: " " }, /reason/],
    [{ minRows: { raid: 0 } }, /exactly mplus and raid/], [{ minRows: { raid: -1, mplus: 0 } }, /minRows\.raid/],
    [{ minRows: { raid: raid.minRows + 1, mplus: 0 } }, /minRows\.raid/], [{ note: "x" }, /unknown field/],
  ]) {
    const broken = { ...recipe, firstWeeks: { ...early, ...change } };
    assert.match(firstWeeksProblem(broken), why);
    assert.equal(leaderboardMinRows("raid", "2027-02-25", broken), raid.minRows, JSON.stringify(change));
  }
  assert.equal(firstWeeksProblem(COMMITTED), null, "the committed recipe's own entry, if any, is well-formed");
});

test("first weeks of a season: an empty board is partial, never a success, and a thin one can be complete", async () => {
  const saved = LIVE_LEADERBOARDS.firstWeeks;
  LIVE_LEADERBOARDS.firstWeeks = { until: now.toISOString().slice(0, 10), reason: "test", minRows: { raid: 0, mplus: 0 } };
  try {
    const only = keep => fakeQuery({ mutateCut: (page, spec, cfg, id) => {
      if (keep && cfg.bracket === "raid" && id === cfg.encounters[0].id) return;
      Object.assign(page, { count: 0, hasMorePages: false, rankings: [] });
    } });
    const empty = (await collectLeaderboards({ ...options, query: only(false) })).brackets["wcl-leaderboard-raid"];
    assert.deepEqual([empty.rows, empty.status, empty.minRows, empty.failures.length], [0, "partial", 0, 0]);
    const thin = (await collectLeaderboards({ ...options, query: only(true) })).brackets["wcl-leaderboard-raid"];
    assert.deepEqual([thin.rows, thin.status], [roster.length, "success"]);
    LIVE_LEADERBOARDS.firstWeeks = null;
    const normal = (await collectLeaderboards({ ...options, query: only(true) })).brackets["wcl-leaderboard-raid"];
    assert.deepEqual([normal.rows, normal.status], [roster.length, "partial"], "the same board without the allowance");
  } finally { LIVE_LEADERBOARDS.firstWeeks = saved; }
});

/* Partition supersession guard (2026-09-25). zoneOf() lists exactly the recipe's reviewed
   partitions (for zones 53 and 55, what the 2026-10-26 probe recorded), so the first test
   here is today. */
test("today's reviewed partition shape leaves the receipt unchanged: no supersededBy key, success detail", async () => {
  const result = await collectLeaderboards({ ...options, query: fakeQuery() });
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    const receipt = result.brackets[cfg.key];
    assert.equal(partitionSupersession(zoneOf(cfg), cfg), null);
    assert.equal(receipt.status, "success"); assert.equal(Object.hasOwn(receipt, "supersededBy"), false);
    assert.equal(receipt.detail, `${cutsOf(cfg)} median rows; 0 empty/sparse cuts; 0 failed/unattempted cuts; minimum ${cfg.minRows} rows`);
  }
});

test("a partition WCL adds after review holds the bracket partial while rows stay on the pinned partition", async () => {
  const clean = await collectLeaderboards({ ...options, query: fakeQuery() });
  const record = [], pin = RAID.partition, added = Math.max(...RAID.reviewedPartitions.map(p => p.id)) + 1;
  // Fixture name only: the real partition name is whatever WCL lists when it lists it.
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ record, mutateZone: (zone, cfg) => {
    if (cfg.bracket === "raid") zone.partitions.push({ id: added, name: "Fixture 9.9" });
  } }) });
  const raid = result.brackets["wcl-leaderboard-raid"];
  assert.equal(raid.status, "partial"); assert.equal(raid.rows, cutsOf(RAID)); assert.equal(raid.failures.length, 0);
  assert.equal(raid.discoveryVerified, true);
  assert.deepEqual(raid.supersededBy, [{ id: added, name: "Fixture 9.9" }]);
  assert.ok(raid.detail.includes(`partition ${added} "Fixture 9.9" outside the reviewed recipe (pinned partition ${pin} "${RAID.partitionName}")`), raid.detail);
  assert.match(raid.detail, /held there until the reviewed switch, which waits for owner review of the new partition$/);
  assert.deepEqual(result.updates, clean.updates);
  // Each bracket ranks on its own pin (in Season 2 the raid moved to 2 on 2026-10-26, M+ stayed on 1).
  const ranked = record.filter(q => q.includes("characterRankings"));
  const [raidRanked, mplusRanked] = [RAID, MPLUS].map(c => ranked.filter(q => q.includes(`difficulty: ${c.difficulty}, size: ${c.size}`)));
  assert.ok(raidRanked.length > 0 && mplusRanked.length > 0 && raidRanked.length + mplusRanked.length === ranked.length);
  assert.ok(raidRanked.every(q => q.includes(`partition: ${pin},`) && !q.includes(`partition: ${added}`)));
  assert.ok(mplusRanked.every(q => q.includes(`partition: ${MPLUS.partition},`)));
  assert.equal(result.brackets["wcl-leaderboard-mplus"].status, "success");
  assert.equal(Object.hasOwn(result.brackets["wcl-leaderboard-mplus"], "supersededBy"), false);
});

test("the M+ zone carries the same guard, and its detail falls back when no trigger is recorded", async () => {
  const added = Math.max(...MPLUS.reviewedPartitions.map(p => p.id)) + 1;
  const result = await collectLeaderboards({ ...options, query: fakeQuery({ mutateZone: (zone, cfg) => {
    if (cfg.bracket === "mplus") zone.partitions.push({ id: added, name: "Post-Season" });
  } }) });
  const mplus = result.brackets["wcl-leaderboard-mplus"];
  assert.equal(mplus.status, "partial"); assert.equal(mplus.rows, cutsOf(MPLUS));
  assert.deepEqual(mplus.supersededBy, [{ id: added, name: "Post-Season" }]);
  assert.match(mplus.detail, /waits for owner review of the new partition$/);
  assert.equal(result.brackets["wcl-leaderboard-raid"].status, "success");
});

test("the guard flags unreviewed or renamed partitions below the pin, not only higher ids", () => {
  const cfg = { partition: 2, reviewedPartitions: [{ id: 1, name: "A" }, { id: 2, name: "B" }] };
  assert.equal(partitionSupersession({ partitions: [{ id: 1, name: "A" }, { id: 2, name: "B" }] }, cfg), null);
  assert.deepEqual(partitionSupersession({ partitions: [{ id: 1, name: "A renamed" }, { id: 2, name: "B" }] }, cfg), [{ id: 1, name: "A renamed" }]);
  assert.deepEqual(partitionSupersession({ partitions: [{ id: 0, name: "Z" }, { id: 2, name: "B" }] }, cfg), [{ id: 0, name: "Z" }]);
  assert.deepEqual(partitionSupersession({ partitions: [{ id: "3", name: 7 }] }, cfg), [{ id: null, name: null }]);
  // A curly apostrophe is the one spelling difference zone validation already tolerates.
  assert.equal(partitionSupersession({ partitions: [{ id: 1, name: "A’s" }] }, { partition: 1, reviewedPartitions: [{ id: 1, name: "A's" }] }), null);
});

test("reviewed partitions, the Kith'ix switch and derived ceiling are pinned (a recipe change must edit these)", () => {
  const [raid, mplus] = LIVE_LEADERBOARDS.brackets;
  assert.deepEqual(raid.reviewedPartitions, [{ id: 1, name: "12.1" }, { id: 2, name: "12.1.5" }]);
  assert.deepEqual(mplus.reviewedPartitions, [{ id: 1, name: "Season 2" }]);
  assert.equal(Object.hasOwn(raid, "switchWaitsFor"), false);
  assert.ok(raid.encounters.some(e => e.id === 3513) && !raid.excludedEncounters.some(e => e.id === 3513));
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    assert.ok(cfg.reviewedPartitions.some(p => p.id === cfg.partition && p.name === cfg.partitionName));
  }
  assert.deepEqual(leaderboardPartitions(), [{ zoneId: 53, id: 1, name: "12.1" }, { zoneId: 53, id: 2, name: "12.1.5" }, { zoneId: 55, id: 1, name: "Season 2" }]);
  assert.equal(leaderboardCeiling(roster.length), 680);
});

test("lockstep: the real PHASES matches the reviewed leaderboard phase, and any drift disarms collection", async () => {
  LIVE_LEADERBOARDS.liveSince = COMMITTED.liveSince; // the committed start, not this file's fixture date
  assert.equal(leaderboardPhaseOk(PHASES), true,
    "PHASES and LIVE_LEADERBOARDS disagree on season/label/liveSince; edit them together (a reviewed recipe change)");
  for (const drift of [{ liveLabel: "another patch" }, { liveSeason: "another season" }, { liveSince: "2000-01-01" }]) {
    assert.equal(leaderboardPhaseOk({ ...PHASES, ...drift }), false);
  }
  let calls = 0;
  const result = await collectLeaderboards({ ...options, phases: { ...PHASES, liveLabel: "another patch" }, query: async () => { calls++; } });
  assert.equal(calls, 0); assert.equal(result.brackets["wcl-leaderboard-raid"].status, "invalid");
});
