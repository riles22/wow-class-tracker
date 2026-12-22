/* Read-only supported WoW API diagnostic. No HTML scraping, player output, or data
   writes. rdps is FFXIV-only; its failure is not a WoW availability signal.
   Besides zone identity and one smoke cut per bracket, it prints what a reviewed WCL
   partition switch needs (docs/wcl-supported-collection.md): each Midnight zone's
   partitions, with the collector's own supersession verdict for the reviewed zones;
   Kith'ix (3513) ranked-entry counts per partition, difficulty and size; per raid
   partition, Kith'ix's per-spec counts at the reviewed Mythic cut; and, on each raid
   partition that verdict reports, per-spec parity counts for the other reviewed bosses.
   Its 2026-10-26 run met the owner's trigger for the 12.1.5 raid switch. The Kith'ix lines
   end with Season 2: they need the boss in the reviewed raid (2026-12-21).
   While a PTR cycle is open it also counts, per spec, what that cycle's PTR zones hold
   (probePtrCoverage below), and says whether Dummy Dome has a partition for the cycle. */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { DUMMY_ENCOUNTERS, oauthToken, gql } from "./fetch-wcl.mjs";
import { LIVE_LEADERBOARDS, partitionSupersession, rankingQuery } from "./wcl-live.mjs";
import { openCycle, PHASES } from "./normalize.mjs";
import { MIN_RANK_N } from "./render.mjs";

export const KITHIX = { id: 3513, name: "Kith'ix" };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
// Counts what the collector would: wcl-live.mjs readCut skips zero-amount entries (2026-10-27).
const entriesOf = cut => Array.isArray(cut?.rankings) ? cut.rankings.filter(r => r?.amount !== 0).length : null;
// WCL reports a bad partition/size inside the JSON scalar with HTTP 200 ("Invalid partition specified").
const blobError = cut => typeof cut?.error === "string" ? { error: cut.error.replace(/[\r\n]+/g, " ").slice(0, 120) } : {};

export async function runProbe({ query, roster, log = console.log, pause = () => sleep(LIVE_LEADERBOARDS.pauseMs), phases = PHASES }) {
  let failures = 0;
  const ask = async expression => { await pause(); return query(expression); };
  const transportOk = r => r?.status === 200 && !r.json?.errors;

  const result = await ask(`{ worldData { expansions { id name zones {
  id name frozen partitions { id name compactName default } difficulties { id name sizes }
  encounters { id name } brackets { min max bucket type }
} } } }`);
  if (!transportOk(result)) throw new Error("GraphQL zone discovery failed");
  const zones = (result.json?.data?.worldData?.expansions ?? []).filter(e => /Midnight/.test(e.name))
    .flatMap(e => e.zones ?? []);
  log(JSON.stringify({ zones }, null, 2));
  // One line per zone. `default` is printed as corroboration only: it has lagged the
  // newest partition before (zone 46), so the guard never keys on it.
  for (const zone of zones) {
    const cfg = LIVE_LEADERBOARDS.brackets.find(c => c.zoneId === zone.id);
    log(JSON.stringify({ zone: zone.id, name: zone.name, frozen: zone.frozen, partitions: zone.partitions ?? null,
      ...(cfg ? { recipe: cfg.key, pinnedPartition: cfg.partition, supersededBy: partitionSupersession(zone, cfg) } : {}) }));
  }

  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    const encounter = cfg.encounters[0].id;
    for (const metric of ["dps", "hps"]) {
      const r = await ask(`{worldData{encounter(id:${encounter}){id zone{id}
      characterRankings(metric:${metric},page:1,partition:${cfg.partition},difficulty:${cfg.difficulty},size:${cfg.size}${cfg.keystoneLevel ? `,bracket:${cfg.rankingBracket}` : ""})}}}`);
      const e = r.json?.data?.worldData?.encounter, cut = e?.characterRankings;
      const ok = transportOk(r) && e?.id === encounter && e.zone?.id === cfg.zoneId && Array.isArray(cut?.rankings);
      log(JSON.stringify({ zone: cfg.zoneId, encounter, metric, ok,
        httpStatus: r.status, rows: cut?.rankings?.length ?? 0, hasMorePages: cut?.hasMorePages ?? null }));
      if (!ok) failures++;
    }
  }

  failures += (await probePtrCoverage({ zones, ask, roster, phases, log })).failures;

  // Kith'ix: where WCL files it (zone, partition, difficulty, size) decides whether the
  // one-config raid recipe can hold it; a null size is the query with size omitted,
  // which is how a flex difficulty would show up.
  const raid = LIVE_LEADERBOARDS.brackets.find(c => c.bracket === "raid");
  const home = zones.find(z => z.id === raid.zoneId);
  if (!home) {
    log(JSON.stringify({ encounter: KITHIX.id, error: `zone ${raid.zoneId} is not listed` }));
    return { failures: failures + 1 };
  }
  const minimum = LIVE_LEADERBOARDS.minSamples;
  const storedRows = roster.flatMap(s => (s.metrics ?? []).filter(m => m.bracket === "raid" && m.sample?.kind === "leaderboard-entries")
    .map(m => ({ key: `${s.class}|${s.spec}`, encounterId: m.sample.encounterId })));
  const storedSpecs = new Set(storedRows.map(r => r.key)), storedCuts = new Set(storedRows.map(r => `${r.key}|${r.encounterId}`));
  const flagged = new Set((partitionSupersession(home, raid) ?? []).map(p => p.id));
  // Next season's raid does not hold him, and asking his board about its partitions says nothing.
  const watched = [...raid.encounters, ...raid.excludedEncounters].some(e => e.id === KITHIX.id);
  for (const partition of Array.isArray(home.partitions) ? home.partitions : []) {
    for (const difficulty of watched && Array.isArray(home.difficulties) ? home.difficulties : []) {
      for (const size of [...(Array.isArray(difficulty.sizes) ? difficulty.sizes : []), null]) {
        const r = await ask(`{worldData{encounter(id:${KITHIX.id}){id zone{id}
      characterRankings(metric:dps,page:1,partition:${partition.id},difficulty:${difficulty.id}${size != null ? `,size:${size}` : ""})}}}`);
        const e = r.json?.data?.worldData?.encounter, cut = e?.characterRankings;
        // A refused combination is an answer here, not a probe failure; only transport counts.
        if (r?.status !== 200) failures++;
        log(JSON.stringify({ encounter: KITHIX.id, zone: e?.zone?.id ?? null, partition: partition.id, partitionName: partition.name,
          difficulty: difficulty.id, difficultyName: difficulty.name, size, httpStatus: r?.status ?? null,
          graphqlErrors: Array.isArray(r?.json?.errors) ? r.json.errors.length : 0,
          entries: entriesOf(cut), hasMorePages: cut?.hasMorePages ?? null, ...blobError(cut) }));
      }
    }
    // Kith'ix per spec at the reviewed Mythic cut. The owner decided on 2026-09-26 that any
    // Mythic ranking was enough for the 12.1.5 switch ("Kith'ix just has to exist"; a cut
    // under minSamples stays absent), so `shortOfTrigger` and `atMinimum` apply a
    // superseded reading (minSamples for every spec holding a stored raid row) and are
    // informational. Counts come from the collector's own query; the probe prints them
    // and leaves the call to the reviewer (docs/wcl-supported-collection.md).
    const cfg = { ...raid, partition: partition.id };
    const kithix = watched ? await perSpec(cfg, KITHIX) : [];
    if (watched) log(JSON.stringify({ encounter: KITHIX.id, trigger: "mythic-entries", partition: partition.id, partitionName: partition.name,
      difficulty: raid.difficulty, size: raid.size, minimum, specs: kithix.length,
      withEntries: kithix.filter(c => c.entries > 0).length, atMinimum: kithix.filter(c => c.entries >= minimum).length,
      shortOfTrigger: kithix.filter(c => storedSpecs.has(c.key) && !(c.entries >= minimum)).length,
      short: kithix.filter(c => !(c.entries >= minimum)).map(({ key, ...c }) => ({ ...c, storedRaidRow: storedSpecs.has(key) })) }));
    // Parity only for a partition the guard reports: the pin is today's state, and a
    // reviewed partition the recipe has moved off (12.1 since 2026-10-26) is retired.
    if (!flagged.has(partition.id)) continue;
    const parity = [];
    // Kith'ix is measured above and has been in `encounters` since the 12.1.5 switch; it
    // must not be queried a second time here.
    for (const encounter of raid.encounters.filter(e => e.id !== KITHIX.id)) {
      const cuts = await perSpec(cfg, encounter), stored = cuts.filter(c => storedCuts.has(`${c.key}|${encounter.id}`));
      const missing = stored.filter(c => !(c.entries >= minimum));
      parity.push({ encounter: encounter.id, name: encounter.name, storedToday: stored.length,
        atMinimum: cuts.filter(c => c.entries >= minimum).length, missing: missing.length,
        ...(missing.length ? { missingSpecs: missing.map(c => c.spec) } : {}) });
    }
    log(JSON.stringify({ trigger: "parity", partition: partition.id, partitionName: partition.name,
      difficulty: raid.difficulty, size: raid.size, minimum, missing: parity.reduce((n, p) => n + p.missing, 0), encounters: parity }));
  }
  return { failures };

  async function perSpec(cfg, encounter) {
    const counts = [];
    for (let offset = 0; offset < roster.length; offset += LIVE_LEADERBOARDS.batchSize) {
      const specs = roster.slice(offset, offset + LIVE_LEADERBOARDS.batchSize);
      const r = await ask(rankingQuery(cfg, encounter, specs));
      if (r?.status !== 200) failures++;
      const e = r?.json?.data?.worldData?.encounter;
      specs.forEach((spec, i) => counts.push({ key: `${spec.class}|${spec.spec}`, spec: `${spec.class} ${spec.spec}`,
        entries: entriesOf(e?.[`s${i}`]), ...blobError(e?.[`s${i}`]) }));
    }
    return counts;
  }
}

/* PTR coverage (docs/122-ptr-cycle-runbook.md Phase 3, the WCL lane's first step: probe
   only). It counts what a PTR recipe would have to work with, per spec, before one is
   written; the recipe and its contract rows are owner-reviewed edits made after reading
   these numbers. Read-only, like the rest of the probe, and it prints counts and dates,
   never a player or report.
   SELECTION is by partition label and the zone's own listing, never by zone name or id:
   live and PTR zones shared names in the 12.1 cycle. A zone that is not frozen is a
   candidate for each partition whose label names the open cycle's patch ("12.2 PTR") or
   names no patch ("PTR"). A label naming another patch ("12.1 PTR") is a closed cycle's.
   A bare "PTR" label cannot say which cycle it belongs to (on 2026-12-04 zone 51, a 12.1
   lair zone, still listed one beside the 12.2 lair's), so every cut also counts how many
   of its entries predate PHASES.ptr.since: a closed cycle's zone shows them all predating.
   Each candidate is printed with its verdicts, encounter count and shape, so a person can
   check the choice. Dummy Dome is found by the reviewed 12.1 encounter ids
   (DUMMY_ENCOUNTERS), and the probe says whether it lists a partition for the cycle.
   CUTS mirror the 12.1 recipes retired on 2026-08-18 (fetch-wcl.mjs): every difficulty
   the zone lists, at its one listed size (Mythic 20) or with size omitted where it lists
   none, as the zone-54 recipe read Heroic; M+ with no keystone bracket, as the zone-56
   recipe pooled every key, plus each cut's key levels. Each (encounter, difficulty) board
   is read once unfiltered, dps and hps: an empty one holds no spec's entries, so its spec
   batches are skipped. Spec counts use the collector's query shape (page 1, so at most
   100 entries; dps for DPS and tanks, hps for healers; zero-amount entries skipped) and
   are compared with MIN_RANK_N (render.mjs), below which a metric gets no rank and so
   cannot enter the forecast. Before the spec counts it reads the hourly budget, and
   withholds them (a failure) when the budget cannot cover them. */
const ROLES = ["DPS", "Healer", "Tank"];
const metricFor = spec => spec.role === "Healer" ? "hps" : "dps"; // as wcl-live.mjs
const RATE_QUERY = "{ rateLimitData { limitPerHour pointsSpentThisHour pointsResetIn } }";
const KEYSTONE = zone => zone?.brackets?.type === "Keystone Level";
const day = ms => Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : null;

/* "cycle": the label names the open cycle's patch. "other-patch": it names another patch.
   "unlabeled": a PTR label naming no patch. null: not a PTR label. */
export function ptrPartitionVerdict(name, cycle) {
  if (typeof name !== "string" || !/\bPTR\b/i.test(name)) return null;
  const patch = name.match(/\d+(?:\.\d+)+/)?.[0];
  return !patch ? "unlabeled" : patch === cycle.patch ? "cycle" : "other-patch";
}

export function selectPtrZones(zones, cycle) {
  const rows = [];
  for (const zone of zones) {
    const partitions = (Array.isArray(zone?.partitions) ? zone.partitions : [])
      .map(p => ({ id: p?.id ?? null, name: p?.name ?? null, verdict: ptrPartitionVerdict(p?.name, cycle) })).filter(p => p.verdict);
    if (!partitions.length) continue;
    const encounters = Array.isArray(zone.encounters) ? zone.encounters.length : 0;
    const selected = zone.frozen === false ? partitions.filter(p => p.verdict !== "other-patch").map(p => p.id) : [];
    rows.push({ zone: zone.id, name: zone.name, frozen: zone.frozen ?? null, encounters,
      shape: KEYSTONE(zone) ? "keystone" : encounters === 1 ? "single-encounter" : "multi-encounter",
      difficulties: (Array.isArray(zone.difficulties) ? zone.difficulties : []).map(d => ({ id: d?.id, name: d?.name, sizes: d?.sizes ?? null })),
      partitions, selected,
      ...(selected.length ? {} : { excluded: zone.frozen === true ? "frozen" : zone.frozen !== false ? "frozen state not reported" : "no partition for this cycle" }) });
  }
  return rows;
}

/* QUERY SHAPES, tried on each selected partition's first encounter before its cuts are read.
   On 2026-12-05 (run 47615308876) every board on every PTR zone answered "Invalid raid zone
   specified." to the full shape (partition, difficulty, size) while the live zones answered
   in the same run. The 12.1 recipes never sent a PTR zone a partition: the zone-54 raid
   recipe sent difficulty only and the zone-56 M+ and Dummy Dome recipes neither. So every
   shape is tried and printed, and the partition's cuts use the first shape whose boards
   hold entries, else the first that answered at all; a partition no shape answers gets no
   cuts. A shape without difficulty reads one cut per encounter at the zone's default. */
export const PTR_QUERY_SHAPES = [
  { key: "partition+difficulty+size", partition: true, difficulty: true, size: true },
  { key: "difficulty+size", partition: false, difficulty: true, size: true },
  { key: "difficulty", partition: false, difficulty: true, size: false },
  { key: "none", partition: false, difficulty: false, size: false },
];
function planCuts(zone, partition, shape) {
  const cuts = [], difficulties = Array.isArray(zone.difficulties) ? zone.difficulties : [];
  for (const encounter of Array.isArray(zone.encounters) ? zone.encounters : []) {
    for (const difficulty of shape.difficulty ? difficulties : [null]) {
      const sizes = Array.isArray(difficulty?.sizes) ? difficulty.sizes : [];
      cuts.push({ zone: zone.id, partition: partition.id, partitionName: partition.name, encounter: encounter.id, name: encounter.name, shape,
        difficulty: difficulty?.id ?? null, difficultyName: difficulty?.name ?? "zone default",
        size: shape.size && sizes.length === 1 ? sizes[0] : null, keystone: KEYSTONE(zone) });
    }
  }
  return cuts;
}
const cutArgs = c => ["page: 1", c.shape.partition ? `partition: ${c.partition}` : null, c.difficulty != null ? `difficulty: ${c.difficulty}` : null,
  c.size != null ? `size: ${c.size}` : null].filter(Boolean).join(", ");
/* The control: one closed 12.1 Dummy Dome encounter, sent exactly as the August recipe sent
   it (metric and page only). If it answers, the API still serves PTR rankings to this
   client, and a refusal on the open cycle's zones is about those zones. */
const CONTROL = DUMMY_ENCOUNTERS[0];
const controlQuery = `{ worldData { encounter(id: ${CONTROL.id}) { id zone { id } c: characterRankings(metric: dps, page: 1) } } }`;
const boardQuery = c => `{ worldData { encounter(id: ${c.encounter}) { id zone { id } d: characterRankings(metric: dps, ${cutArgs(c)}) h: characterRankings(metric: hps, ${cutArgs(c)}) } } }`;
const specQuery = (c, specs) => `{ worldData { encounter(id: ${c.encounter}) { id zone { id } ${specs.map((spec, i) =>
  `s${i}: characterRankings(metric: ${metricFor(spec)}, className: ${JSON.stringify(spec.class.replace(/ /g, ""))}, specName: ${JSON.stringify(spec.spec.replace(/ /g, ""))}, ${cutArgs(c)})`).join(" ")} } } }`;

// One spec's page, aggregated: the count, how many predate the cycle, dates and key levels.
function tally(cut, since) {
  const rows = Array.isArray(cut?.rankings) ? cut.rankings.filter(r => r?.amount !== 0) : null;
  if (!rows) return { entries: null };
  const starts = rows.map(r => r?.startTime).filter(Number.isFinite), keyLevels = {};
  for (const r of rows) { const level = r?.bracketData ?? r?.hardModeLevel; if (Number.isInteger(level)) keyLevels[level] = (keyLevels[level] ?? 0) + 1; }
  return { entries: rows.length, capped: cut.hasMorePages === true, starts,
    predating: since == null ? null : starts.filter(t => t < since).length, keyLevels };
}
const byRole = (specs, test) => Object.fromEntries(ROLES.map(role => [role, specs.filter(s => s.spec.role === role && test(s)).length]));
const addLevels = (into, from) => { for (const [level, n] of Object.entries(from ?? {})) into[level] = (into[level] ?? 0) + n; return into; };

export async function probePtrCoverage({ zones, ask, roster, phases = PHASES, log = console.log }) {
  const cycle = openCycle(phases);
  if (!cycle) {
    log(JSON.stringify({ ptrCoverage: "skipped", detail: "no PTR cycle is open (PHASES.ptr is null)" }));
    return { failures: 0 };
  }
  let failures = 0;
  const minimum = MIN_RANK_N, since = cycle.since ? Date.parse(`${cycle.since}T00:00:00Z`) : null;
  const of = Object.fromEntries(ROLES.map(role => [role, roster.filter(s => s.role === role).length]));
  log(JSON.stringify({ ptrCoverage: "cycle", marker: cycle.marker, patch: cycle.patch, since: cycle.since, minimum, roster: of,
    rule: "a zone that is not frozen, at each partition whose label names this patch's PTR or no patch",
    metrics: { DPS: "dps", Tank: "dps", Healer: "hps" } }));
  const selection = selectPtrZones(zones, cycle);
  for (const row of selection) log(JSON.stringify({ ptrCoverage: "zone", ...row }));
  const dummyIds = DUMMY_ENCOUNTERS.map(e => e.id);
  const domes = zones.filter(z => dummyIds.every(id => (Array.isArray(z?.encounters) ? z.encounters : []).some(e => e?.id === id)))
    .map(z => ({ zone: z.id, frozen: z.frozen ?? null, partitions: (z.partitions ?? []).map(p => ({ id: p?.id, name: p?.name })),
      cyclePartitions: (z.partitions ?? []).filter(p => ptrPartitionVerdict(p?.name, cycle) === "cycle").map(p => ({ id: p.id, name: p.name })) }));
  log(JSON.stringify({ ptrCoverage: "dummy-dome", reviewedEncounters: dummyIds, cycle: cycle.marker,
    hasCyclePartition: domes.some(d => d.cyclePartitions.length > 0), zones: domes }));

  const pairs = selection.flatMap(row => {
    const zone = zones.find(z => z.id === row.zone);
    return row.selected.map(id => ({ zone, partition: zone.partitions.find(p => p.id === id) }));
  });
  if (!pairs.length) {
    log(JSON.stringify({ ptrCoverage: "done", cuts: 0, detail: "no zone lists a partition for this cycle" }));
    return { failures };
  }
  const rate = async at => {
    const r = await ask(RATE_QUERY), data = r?.json?.data?.rateLimitData ?? null;
    if (r?.status !== 200) failures++;
    log(JSON.stringify({ ptrCoverage: "rate", at, httpStatus: r?.status ?? null, ...(data ?? {}) }));
    return data;
  };
  await rate("start");
  {
    const r = await ask(controlQuery), e = r?.json?.data?.worldData?.encounter;
    if (r?.status !== 200) failures++;
    log(JSON.stringify({ ptrCoverage: "control", encounter: CONTROL.id, zone: e?.zone?.id ?? null,
      query: "metric and page only, as the 12.1 Dummy Dome recipe sent it", httpStatus: r?.status ?? null,
      entries: entriesOf(e?.c), hasMorePages: e?.c?.hasMorePages ?? null, ...blobError(e?.c),
      ...(r?.json?.errors?.length ? { graphqlErrors: r.json.errors.map(x => String(x?.message ?? "").slice(0, 120)) } : {}) }));
  }
  // A 200 carrying an error (in the JSON scalar, or a GraphQL error with no encounter) is a refusal: an answer, not a failure.
  const readBoard = async cut => {
    const r = await ask(boardQuery(cut)), e = r?.json?.data?.worldData?.encounter;
    const error = blobError(e?.d).error ?? blobError(e?.h).error
      ?? (!e && r?.json?.errors?.length ? String(r.json.errors[0]?.message ?? "").replace(/[\r\n]+/g, " ").slice(0, 120) : undefined);
    const board = { dps: entriesOf(e?.d), hps: entriesOf(e?.h), hasMorePages: e?.d?.hasMorePages === true || e?.h?.hasMorePages === true,
      state: r?.status !== 200 ? "unreachable" : error ? "refused" : e?.id !== cut.encounter || e?.zone?.id !== cut.zone ? "mismatch"
        : entriesOf(e?.d) == null || entriesOf(e?.h) == null ? "unreadable" : entriesOf(e.d) + entriesOf(e.h) === 0 ? "empty" : "entries",
      ...(error ? { error } : {}) };
    if (["unreachable", "mismatch", "unreadable"].includes(board.state)) failures++;
    return board;
  };
  const cuts = [], unshaped = [];
  for (const { zone, partition } of pairs) {
    const first = Array.isArray(zone.encounters) ? zone.encounters[0] : undefined, tried = [];
    for (const shape of PTR_QUERY_SHAPES) {
      const probes = planCuts(zone, partition, shape).filter(c => c.encounter === first?.id);
      for (const c of probes) c.board = await readBoard(c);
      tried.push({ shape, probes });
    }
    const pick = tried.find(t => t.probes.some(c => c.board.state === "entries"))
      ?? tried.find(t => t.probes.some(c => c.board.state === "empty")) ?? null;
    log(JSON.stringify({ ptrCoverage: "shape", zone: zone.id, partition: partition.id, partitionName: partition.name,
      encounter: first?.id ?? null, name: first?.name ?? null,
      tried: tried.map(t => ({ shape: t.shape.key, boards: t.probes.map(c => ({ difficulty: c.difficulty, size: c.size, state: c.board.state,
        dps: c.board.dps, hps: c.board.hps, ...(c.board.error ? { error: c.board.error } : {}) })) })),
      chosen: pick?.shape.key ?? null,
      ...(pick ? {} : { detail: "no query shape answered on this partition's first encounter, so none of its cuts were read" }) }));
    if (!pick) { unshaped.push({ zone: zone.id, partition: partition.id }); continue; }
    for (const cut of planCuts(zone, partition, pick.shape)) {
      cut.board = pick.probes.find(p => p.encounter === cut.encounter && p.difficulty === cut.difficulty)?.board;
      cuts.push(cut);
    }
  }
  for (const cut of cuts.filter(c => !c.board)) cut.board = await readBoard(cut);
  const busy = cuts.filter(c => c.board.state === "entries");
  const batches = Math.ceil(roster.length / LIVE_LEADERBOARDS.batchSize);
  if (busy.length) {
    const budget = await rate("before spec counts");
    const need = busy.length * roster.length * LIVE_LEADERBOARDS.estimatedPointsPerCut + LIVE_LEADERBOARDS.budgetReserve;
    const room = Number.isFinite(budget?.limitPerHour) && Number.isFinite(budget?.pointsSpentThisHour) ? budget.limitPerHour - budget.pointsSpentThisHour : null;
    if (!(room >= need)) {
      failures++;
      log(JSON.stringify({ ptrCoverage: "budget", ok: false, need, room, boards: busy.length,
        detail: "spec counts withheld: the hourly budget cannot cover them; dispatch again once pointsResetIn has passed" }));
      for (const cut of busy) cut.board.state = "withheld";
    }
  }
  for (const cut of cuts.filter(c => c.board.state === "entries")) {
    cut.specs = [];
    for (let offset = 0; offset < roster.length; offset += LIVE_LEADERBOARDS.batchSize) {
      const specs = roster.slice(offset, offset + LIVE_LEADERBOARDS.batchSize);
      const r = await ask(specQuery(cut, specs)), e = r?.json?.data?.worldData?.encounter;
      const ok = r?.status === 200 && e?.id === cut.encounter && e?.zone?.id === cut.zone;
      if (!ok) failures++;
      specs.forEach((spec, i) => cut.specs.push({ spec, ...(ok ? tally(e[`s${i}`], since) : { entries: null }), ...(ok ? blobError(e[`s${i}`]) : {}) }));
    }
  }

  // One line per cut; a board with nothing on it counts every spec as 0.
  const known = cut => cut.specs ? cut.specs : cut.board.state === "empty" ? roster.map(spec => ({ spec, entries: 0 })) : null;
  for (const cut of cuts) {
    const specs = known(cut), counted = specs?.filter(s => s.entries != null) ?? [];
    const starts = counted.flatMap(s => s.starts ?? []);
    const errors = (cut.specs ?? []).filter(s => s.error || s.entries == null)
      .map(s => ({ spec: `${s.spec.class} ${s.spec.spec}`, ...(s.error ? { error: s.error } : {}) }));
    log(JSON.stringify({ ptrCoverage: "cut", zone: cut.zone, partition: cut.partition, partitionName: cut.partitionName,
      encounter: cut.encounter, name: cut.name, shape: cut.shape.key, difficulty: cut.difficulty, difficultyName: cut.difficultyName, size: cut.size,
      ...(cut.keystone ? { keystoneBracket: "every key" } : {}), board: cut.board, minimum,
      atMinimum: specs ? byRole(counted, s => s.entries >= minimum) : null,
      withEntries: specs ? byRole(counted, s => s.entries > 0) : null,
      ...(cut.specs ? {
        capped: counted.filter(s => s.capped).length,
        predatingCycle: since == null ? null : counted.reduce((n, s) => n + s.predating, 0),
        oldestRun: day(Math.min(...starts)), newestRun: day(Math.max(...starts)),
        ...(cut.keystone ? { keyLevels: counted.reduce((all, s) => addLevels(all, s.keyLevels), {}) } : {}),
        entries: Object.fromEntries(cut.specs.map(s => [`${s.spec.class} ${s.spec.spec}`, s.entries])),
        ...(errors.length ? { errors } : {}) } : {}) }));
  }

  /* One summary per (zone, partition, difficulty): how many specs of each role reach the
     floor on every encounter, on at least one, and pooled (page-1 entries summed across
     encounters, the shape of the 12.1 pooled recipes; a capped page undercounts). A cut
     whose board could not be read leaves its counts out, and `unknownCuts` says so. */
  const groups = new Map();
  for (const cut of cuts) {
    const key = `${cut.zone}|${cut.partition}|${cut.difficulty}|${cut.size}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(cut);
  }
  for (const group of groups.values()) {
    const [first] = group, readable = group.filter(known);
    const per = roster.map(spec => {
      const counts = readable.map(cut => known(cut).find(s => s.spec === spec)?.entries ?? null);
      return { spec, counts, pooled: counts.reduce((n, v) => n + (v ?? 0), 0) };
    });
    log(JSON.stringify({ ptrCoverage: "summary", zone: first.zone, partition: first.partition, partitionName: first.partitionName,
      shape: first.shape.key, difficulty: first.difficulty, difficultyName: first.difficultyName, size: first.size, encounters: group.length, minimum, roster: of,
      unknownCuts: group.length - readable.length,
      everyEncounter: readable.length ? byRole(per, s => s.counts.every(v => v >= minimum)) : null,
      anyEncounter: byRole(per, s => s.counts.some(v => v >= minimum)),
      pooled: byRole(per, s => s.pooled >= minimum),
      ...(first.keystone ? { keyLevels: group.flatMap(c => c.specs ?? []).reduce((all, s) => addLevels(all, s.keyLevels), {}) } : {}),
      perEncounter: group.map(cut => ({ encounter: cut.encounter, name: cut.name, board: cut.board.state,
        atMinimum: known(cut) ? byRole(known(cut).filter(s => s.entries != null), s => s.entries >= minimum) : null })) }));
  }
  log(JSON.stringify({ ptrCoverage: "done", cuts: cuts.length, boardsWithEntries: cuts.filter(c => c.specs).length,
    specQueries: cuts.filter(c => c.specs).length * batches, ...(unshaped.length ? { noShapeAnswered: unshaped } : {}) }));
  await rate("end");
  return { failures };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = process.env.WCL_CLIENT_ID, secret = process.env.WCL_CLIENT_SECRET;
  if (!id || !secret) throw new Error("WCL_CLIENT_ID / WCL_CLIENT_SECRET are not set");
  const auth = await oauthToken(id, secret);
  if (!auth.ok) throw new Error(`OAuth failed (HTTP ${auth.status})`);
  const roster = JSON.parse(await readFile(new URL("../data/specs.json", import.meta.url), "utf8"));
  const { failures } = await runProbe({ query: expression => gql(auth.token, expression), roster });
  process.exitCode = failures ? 1 : 0;
}
