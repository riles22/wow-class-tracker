/* Supported WoW leaderboard observations. These are the first <=100 ranked
   ENTRIES for each spec and encounter, not population medians or unique players.
   This module never writes data and never retains player/report identifiers. */
import { PHASES } from "./normalize.mjs";

/* THE LIVE SEASON'S WARCRAFT LOGS RECIPE, whole (2026-12-21, audit B3). Everything a season
   switch changes is in this one object: the season, its label and start, both zones with
   their partitions and encounters, and the row minimums. The metric names ("S2 Mythic: ..."),
   validation's name check, the collector's own status and the two wcl-leaderboard rows of
   data/required-sources.json all read it, so none of them is edited at a switch. */
export const LIVE_LEADERBOARDS = {
  version: 1, season: "s2", label: "12.1", liveSince: "2026-08-18",
  /* LOWER MINIMUMS FOR A NEW SEASON'S FIRST WEEKS (2026-12-21, audit B3). A new season's
     boards start empty: Season 2's first rows landed 18 days in. With only the normal
     minRows below, every night until then would fail its row floor and publish nothing.
       null                              the normal minRows apply (Season 2 today)
       { until, reason, minRows }        through `until` (a UTC date, that day included) the
                                         minimums are minRows.raid and minRows.mplus instead;
                                         0 lets a night with no board at all publish
     The day after `until` the normal minimums are back with no edit. It is set only in the
     reviewed switch commit; firstWeeksProblem below refuses a malformed or overlong one, and
     validation then fails, so a typo can neither lower a minimum for good nor go unseen. */
  firstWeeks: null,
  minSamples: 10, maxSamples: 100, batchSize: 5, pauseMs: 600,
  maxRunMs: 12 * 60_000, maxConsecutiveFailures: 3, budgetEveryBatches: 16,
  budgetReserve: 50, estimatedPointsPerCut: 1,
  brackets: [
    { key: "wcl-leaderboard-raid", bracket: "raid", zoneId: 53, zoneName: "The Venomous Abyss",
      partition: 2, partitionName: "12.1.5", difficulty: 5, size: 20, minRows: 200,
      // Every partition this zone listed when the recipe was last reviewed (the
      // 2026-10-26 probe). See partitionSupersession below.
      reviewedPartitions: [{ id: 1, name: "12.1" }, { id: 2, name: "12.1.5" }],
      // Switched from partition 1 "12.1" on 2026-10-26, when that probe met the owner's
      // trigger (docs/wcl-supported-collection.md): WCL listed 12.1.5, every stored (spec,
      // boss) cut had at least minSamples entries there, and Mythic Kith'ix was ranked.
      // Kith'ix (The Unbinding of Kith'ix), the patch 12.1.5 boss, joined the recipe in the
      // same commit; a Kith'ix cut with fewer than minSamples entries stays absent.
      encounters: [
        { id: 3470, name: "Nek'zali the Soulcoiler" }, { id: 3445, name: "Entombed Sentinels" },
        { id: 3455, name: "Vashnik the Malignant" }, { id: 3497, name: "The Lost Explorers" },
        { id: 3420, name: "Sszorak" }, { id: 3421, name: "The Twin Fangs" },
        { id: 3429, name: "The Coiled Altar" }, { id: 3492, name: "Ula'tek" },
        { id: 3513, name: "Kith'ix" },
      ],
      // WCL lists this world boss in the raid zone and even returns Mythic-filtered
      // rankings for it. Successful API output alone cannot establish raid membership.
      excludedEncounters: [{ id: 3379, name: "Nymrissa Wavecaller" }],
    },
    { key: "wcl-leaderboard-mplus", bracket: "mplus", zoneId: 55, zoneName: "Mythic+ Season 2",
      partition: 1, partitionName: "Season 2", difficulty: 10, size: 5, minRows: 280,
      reviewedPartitions: [{ id: 1, name: "Season 2" }],
      keystoneLevel: 10, rankingBracket: 9,
      bracketMetadata: { min: 2, max: 30, bucket: 1, type: "Keystone Level" },
      encounters: [
        { id: 12993, name: "Altar of Fangs" }, { id: 12825, name: "Den of Nalorakk" },
        { id: 61762, name: "Kings' Rest" }, { id: 12813, name: "Murder Row" },
        { id: 112521, name: "Ruby Life Pools" }, { id: 61877, name: "Temple of Sethraliss" },
        { id: 12859, name: "The Blinding Vale" }, { id: 12923, name: "Voidscar Arena" },
      ], excludedEncounters: [],
    },
  ],
};

// "S2 Mythic" / "S2 M+10": the season and cut every stored row name carries.
const seriesTag = (cfg, recipe = LIVE_LEADERBOARDS) =>
  `${recipe.season.toUpperCase()} ${cfg.bracket === "raid" ? "Mythic" : `M+${cfg.keystoneLevel}`}`;
const escapeRe = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const bracketRecipe = (bracket, recipe) => {
  const cfg = recipe.brackets.find(c => c.bracket === bracket);
  if (!cfg) throw new Error(`no reviewed Warcraft Logs leaderboard for "${bracket}"`);
  return cfg;
};
export const expectedMetricName = (cfg, encounter, metric) =>
  `Leaderboard median ${metric.toUpperCase()} (${seriesTag(cfg)}: ${encounter.name}, top 100)`;
// One bracket's stored rows, as the contract's probes select them (check-refresh.mjs).
export const leaderboardNamePattern = (bracket, recipe = LIVE_LEADERBOARDS) =>
  `^Leaderboard median .*\\(${escapeRe(seriesTag(bracketRecipe(bracket, recipe), recipe))}:`;
// Any well-formed stored row name of the live season, either bracket (validate.mjs).
export const leaderboardNameRegex = (recipe = LIVE_LEADERBOARDS) =>
  new RegExp(`^Leaderboard median (DPS|HPS) \\((${recipe.brackets.map(cfg => escapeRe(seriesTag(cfg, recipe))).join("|")}): .+, top 100\\)$`);

/* Why `firstWeeks` cannot be honoured, or null. The longest allowance is 42 days from the
   season's start: long enough for boards that began on day 18 and needed weeks to fill,
   short enough that a wrong year cannot switch the minimums off for good. */
export const FIRST_WEEKS_MAX_DAYS = 42;
const realDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)
  && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
export function firstWeeksProblem(recipe = LIVE_LEADERBOARDS) {
  const early = recipe.firstWeeks;
  if (early == null) return null;
  const extra = Object.keys(early).filter(k => !["until", "reason", "minRows"].includes(k));
  if (extra.length) return `firstWeeks has unknown field(s) ${extra.join(", ")}`;
  if (!realDay(early.until)) return `firstWeeks.until must be a real YYYY-MM-DD date, got ${JSON.stringify(early.until ?? null)}`;
  const days = (Date.parse(early.until) - Date.parse(recipe.liveSince)) / 86_400_000;
  if (!(days >= 0 && days <= FIRST_WEEKS_MAX_DAYS)) return `firstWeeks.until ${early.until} must fall 0 to ${FIRST_WEEKS_MAX_DAYS} days after the season start ${recipe.liveSince}`;
  if (typeof early.reason !== "string" || !early.reason.trim()) return "firstWeeks.reason must say why the minimums are low";
  const brackets = recipe.brackets.map(cfg => cfg.bracket).sort();
  if (JSON.stringify(Object.keys(early.minRows ?? {}).sort()) !== JSON.stringify(brackets)) return `firstWeeks.minRows must name exactly ${brackets.join(" and ")}`;
  for (const cfg of recipe.brackets) {
    const n = early.minRows[cfg.bracket];
    if (!Number.isInteger(n) || n < 0 || n > cfg.minRows) return `firstWeeks.minRows.${cfg.bracket} must be a whole number from 0 to the normal ${cfg.minRows}, got ${JSON.stringify(n)}`;
  }
  return null;
}
/* The row minimum in force for a bracket on a date (an ISO date or instant). With no date,
   or with a firstWeeks entry that is absent, malformed or past, it is the normal minRows. */
export function leaderboardMinRows(bracket, now = null, recipe = LIVE_LEADERBOARDS) {
  const cfg = bracketRecipe(bracket, recipe), early = recipe.firstWeeks;
  if (now == null || early == null || firstWeeksProblem(recipe) || String(now).slice(0, 10) > early.until) return cfg.minRows;
  return early.minRows[bracket];
}
// The collector refuses to run unless the live phase is exactly the reviewed one, so a
// PHASES edit that forgets this config (e.g. a patch label written into liveLabel)
// silently turns every cut invalid. test/wcl-live.test.mjs pins the two in lockstep.
export const leaderboardPhaseOk = phases => phases?.liveSeason === LIVE_LEADERBOARDS.season
  && phases?.liveLabel === LIVE_LEADERBOARDS.label && phases?.liveSince === LIVE_LEADERBOARDS.liveSince;
// Most rows one collection can produce: one per (encounter, spec). Gates derive it here
// rather than restating a literal, so adding a reviewed encounter moves them together.
export const leaderboardCeiling = rosterSize => LIVE_LEADERBOARDS.brackets
  .reduce((n, cfg) => n + cfg.encounters.length * rosterSize, 0);
// Reviewed partition names for display: a drawer shows "12.1", not a bare WCL id.
export const leaderboardPartitions = () => LIVE_LEADERBOARDS.brackets
  .flatMap(cfg => cfg.reviewedPartitions.map(({ id, name }) => ({ zoneId: cfg.zoneId, id, name })));
const canonical = value => typeof value === "string" ? value.replace(/[\s-]+/g, "").toLowerCase() : "";
const sameName = (a, b) => typeof a === "string" && a.replace(/[‘’]/g, "'") === b.replace(/[‘’]/g, "'");
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const metricFor = spec => spec.role === "Healer" ? "hps" : "dps";
const identity = (spec, encounter) => ({ class: spec.class, spec: spec.spec, encounterId: encounter.id });
const cleanError = value => String(value ?? "Unknown query failure").replace(/[\r\n]+/g, " ").slice(0, 200);

function checkRoster(roster) {
  const counts = { DPS: 27, Healer: 7, Tank: 6 };
  if (!Array.isArray(roster) || roster.length !== 40 || new Set(roster.map(s => `${s.class}|${s.spec}`)).size !== 40
    || Object.entries(counts).some(([role, count]) => roster.filter(s => s.role === role).length !== count)
    || !roster.some(s => s.class === "Demon Hunter" && s.spec === "Devourer")
    || roster.some(s => !/^[A-Za-z ]+$/.test(s.class) || !/^[A-Za-z ]+$/.test(s.spec))) throw new Error("Live WCL collection requires the complete 40-spec Midnight roster");
}

function zoneQuery(cfg) {
  return `{ worldData { zone(id: ${cfg.zoneId}) { id name frozen partitions { id name } difficulties { id sizes } encounters { id name }${cfg.keystoneLevel ? " brackets { min max bucket type }" : ""} } } }`;
}
function zoneValid(zone, cfg) {
  if (zone?.id !== cfg.zoneId || !sameName(zone.name, cfg.zoneName) || zone.frozen !== false
    || !Array.isArray(zone.partitions) || !zone.partitions.some(p => p?.id === cfg.partition && sameName(p.name, cfg.partitionName))
    || !Array.isArray(zone.difficulties) || !zone.difficulties.some(d => d?.id === cfg.difficulty && Array.isArray(d.sizes) && d.sizes.includes(cfg.size))
    || !Array.isArray(zone.encounters) || new Set(zone.encounters.map(e => e?.id)).size !== zone.encounters.length) return false;
  const allowed = [...cfg.encounters, ...cfg.excludedEncounters];
  if (cfg.encounters.some(e => !zone.encounters.some(z => z?.id === e.id && sameName(z.name, e.name)))
    || zone.encounters.some(z => !allowed.some(e => e.id === z?.id && sameName(z.name, e.name)))) return false;
  if (cfg.keystoneLevel) {
    if (Object.entries(cfg.bracketMetadata).some(([field, value]) => zone.brackets?.[field] !== value)) return false;
    if (1 + (cfg.keystoneLevel - zone.brackets.min) / zone.brackets.bucket !== cfg.rankingBracket) return false;
  }
  return true;
}
/* Partition supersession guard (dormant; added 2026-09-25 ahead of 12.1.5). WCL has added
   a partition per patch to its raid zones (zone 46 lists 12.0, 12.0.5, 12.0.7 and 12.1);
   M+ zones have not reliably followed it, but carry the same guard. New logs are
   then expected to rank on the new partition, yet every cut on the pinned one keeps
   succeeding and a freshness gate keyed on collection time stays green. The zone
   listing is the signal.
   The `default` flag is not: zone 46 still marks 12.0.7 as default beside 12.1, and zone
   50 likewise (2026-09-25 zone probe). Any partition with an id above the pinned one, or
   outside the reviewed set, holds the bracket at partial with a detail naming it, while
   rows are still collected from the pinned partition. Switching is a reviewed recipe
   change (docs/wcl-supported-collection.md), never automatic. */
export function partitionSupersession(zone, cfg) {
  const found = (Array.isArray(zone?.partitions) ? zone.partitions : []).filter(p => !(p?.id <= cfg.partition)
    || !cfg.reviewedPartitions.some(r => r.id === p.id && sameName(p.name, r.name)));
  return found.length ? found.map(p => ({ id: Number.isSafeInteger(p?.id) ? p.id : null,
    name: typeof p?.name === "string" ? p.name.slice(0, 60) : null })) : null;
}
function supersessionDetail(found, cfg) {
  const listed = found.map(p => `${p.id} ${JSON.stringify(p.name)}`).join(", ");
  return `WCL lists partition${found.length > 1 ? "s" : ""} ${listed} outside the reviewed recipe `
    + `(pinned partition ${cfg.partition} ${JSON.stringify(cfg.partitionName)}); rows are still collected from partition `
    + `${cfg.partition}, held there until the reviewed switch, which waits for ${cfg.switchWaitsFor ?? "owner review of the new partition"}`;
}
export function rankingQuery(cfg, encounter, specs) {
  const aliases = specs.map((spec, index) => `s${index}: characterRankings(metric: ${metricFor(spec)}, className: ${JSON.stringify(spec.class.replace(/ /g, ""))}, specName: ${JSON.stringify(spec.spec.replace(/ /g, ""))}, page: 1, partition: ${cfg.partition}, difficulty: ${cfg.difficulty}, size: ${cfg.size}${cfg.keystoneLevel ? `, bracket: ${cfg.rankingBracket}` : ""})`);
  return `{ worldData { encounter(id: ${encounter.id}) { id zone { id } ${aliases.join(" ")} } } }`;
}
function graphErrors(response) {
  const errors = response?.json?.errors;
  if (errors === undefined) return [];
  return Array.isArray(errors) ? errors : [{ message: "Malformed GraphQL errors" }];
}

/* Zero-amount entries (owner decision 2026-10-27). WCL lists entries that recorded no damage
   or healing at the bottom of a board still under one full page. They are not throughput
   observations, yet one of them used to void the whole cut ("Ranking amount must be
   positive": 19 raid cuts on the first 12.1.5 nightly), which also kept the bracket partial.
   They are skipped and counted: the median and n cover only the positive entries, and the
   receipt and the row's sample record zeroAmountEntries. A negative amount, or a zero ranked
   above a positive entry, still voids the cut. */
function readCut(raw, { spec, cfg, encounter, observedAt, minSamples, maxSamples }) {
  if (!raw || raw.page !== 1 || !Array.isArray(raw.rankings) || !Number.isInteger(raw.count)
    || raw.count !== raw.rankings.length || typeof raw.hasMorePages !== "boolean"
    || raw.rankings.length > maxSamples || (raw.hasMorePages && raw.rankings.length !== maxSamples)) throw new Error("Unexpected page/count/pagination shape");
  const start = Date.parse(LIVE_LEADERBOARDS.liveSince), end = Date.parse(observedAt), values = [], starts = [];
  let zeroAmountEntries = 0, previous = Infinity;
  for (const row of raw.rankings) {
    if (canonical(row?.class) !== canonical(spec.class) || canonical(row?.spec) !== canonical(spec.spec)) throw new Error("Ranking class/spec does not match requested spec");
    if (!Number.isFinite(row.amount)) throw new Error("Ranking amount is not a finite number");
    if (row.amount < 0) throw new Error("Ranking amount is negative");
    if (row.amount > previous) throw new Error("Ranking values are not ordered from highest to lowest");
    previous = row.amount;
    if (row.amount === 0) { zeroAmountEntries++; continue; }
    if (!Number.isSafeInteger(row.startTime) || !Number.isFinite(new Date(row.startTime).getTime())) throw new Error("Ranking run timestamp is not a valid epoch-millisecond integer");
    if (row.startTime < start) throw new Error(`Ranking run predates the live season (${new Date(row.startTime).toISOString()} < ${LIVE_LEADERBOARDS.liveSince})`);
    if (row.startTime > end) throw new Error(`Ranking run timestamp is in the future (${new Date(row.startTime).toISOString()} > observed ${observedAt})`);
    if (cfg.keystoneLevel && (row.hardModeLevel !== cfg.keystoneLevel || row.bracketData !== cfg.keystoneLevel)) throw new Error("Returned keystone level differs from the reviewed +10 cut");
    values.push(row.amount); starts.push(row.startTime);
  }
  const samples = values.length, oldestRun = samples ? new Date(Math.min(...starts)).toISOString() : null;
  const newestRun = samples ? new Date(Math.max(...starts)).toISOString() : null;
  const skipped = zeroAmountEntries ? { zeroAmountEntries } : {};
  const receipt = { ...identity(spec, encounter), status: samples < minSamples ? "sparse" : "success", samples,
    metric: metricFor(spec), hasMorePages: raw.hasMorePages, observedAt, oldestRun, newestRun, ...skipped };
  if (samples < minSamples) return { receipt: { ...receipt, detail: (samples ? `Only ${samples} entries; minimum is ${minSamples}` : "No ranked entries")
    + (zeroAmountEntries ? `; ${zeroAmountEntries} zero-amount ${zeroAmountEntries === 1 ? "entry" : "entries"} skipped` : "") }, row: null };
  const middle = Math.floor(samples / 2), median = samples % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
  const row = { class: spec.class, spec: spec.spec, source: "warcraftlogs", bracket: cfg.bracket, era: "live",
    name: expectedMetricName(cfg, encounter, metricFor(spec)), value: Math.round(median), unit: metricFor(spec).toUpperCase(), n: samples,
    asOf: newestRun.slice(0, 10), sample: { kind: "leaderboard-entries", cap: maxSamples, metric: metricFor(spec),
      zoneId: cfg.zoneId, encounterId: encounter.id, partition: cfg.partition, difficulty: cfg.difficulty, size: cfg.size,
      ...(cfg.keystoneLevel ? { keystoneLevel: cfg.keystoneLevel } : {}), observedAt, oldestRun, newestRun, hasMorePages: raw.hasMorePages, ...skipped } };
  return { receipt: { ...receipt, value: row.value, asOf: row.asOf }, row };
}

export async function collectLeaderboards({ roster, query, pause = sleep, now = () => new Date(), phases = PHASES,
  maxRunMs = LIVE_LEADERBOARDS.maxRunMs, clock = () => performance.now() } = {}) {
  checkRoster(roster);
  if (typeof query !== "function") throw new Error("Live WCL collector requires a credential-scoped query function");
  const getNow = typeof now === "function" ? now : () => now;
  const observed = () => { const date = new Date(getNow()); if (!Number.isFinite(+date)) throw new Error("Invalid collection timestamp"); return date.toISOString(); };
  const began = clock(), attemptedAt = observed(), updates = { metrics: [] }, brackets = {};
  let abortReason = null, consecutiveFailures = 0, rankedBatches = 0, budgetChecks = 0, queries = 0;
  const scheduledCuts = leaderboardCeiling(roster.length);
  let processedCuts = 0;
  const request = async expression => {
    const remaining = maxRunMs - (clock() - began);
    if (remaining <= 0) { abortReason = "Collection exceeded its 12-minute deadline"; return null; }
    await pause(LIVE_LEADERBOARDS.pauseMs);
    const afterPause = maxRunMs - (clock() - began);
    if (afterPause <= 0) { abortReason = "Collection exceeded its 12-minute deadline"; return null; }
    let timer;
    try {
      queries++;
      const response = await Promise.race([query(expression), new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Collection deadline exceeded")), afterPause);
      })]);
      if (response?.status !== 200 || !response.json || (graphErrors(response).length && !response.json.data)) {
        consecutiveFailures++;
        if (consecutiveFailures >= LIVE_LEADERBOARDS.maxConsecutiveFailures) abortReason = "Stopped after three consecutive transport/API failures";
      } else consecutiveFailures = 0;
      return response;
    } catch (error) {
      consecutiveFailures++;
      if (/deadline/i.test(error.message)) abortReason = "Collection exceeded its 12-minute deadline";
      else if (consecutiveFailures >= LIVE_LEADERBOARDS.maxConsecutiveFailures) abortReason = "Stopped after three consecutive transport/API failures";
      return { status: 0, json: null, error: cleanError(error.message) };
    } finally { clearTimeout(timer); }
  };
  const checkBudget = async () => {
    budgetChecks++;
    const response = await request("{ rateLimitData { limitPerHour pointsSpentThisHour pointsResetIn } }");
    const rate = response?.json?.data?.rateLimitData;
    if (response?.status !== 200 || graphErrors(response).length || !Number.isFinite(rate?.limitPerHour)
      || !Number.isFinite(rate?.pointsSpentThisHour) || rate.limitPerHour <= 0 || rate.pointsSpentThisHour < 0) {
      abortReason ??= "Rate budget could not be verified; remaining cuts withheld"; return;
    }
    // Conservative bound: one point per remaining cut plus a reserve for other
    // credentialed work. Check again during collection rather than trusting startup.
    const needed = (scheduledCuts - processedCuts) * LIVE_LEADERBOARDS.estimatedPointsPerCut + LIVE_LEADERBOARDS.budgetReserve;
    if (rate.limitPerHour - rate.pointsSpentThisHour < needed) abortReason = "Insufficient hourly query budget for the remaining bounded collection";
  };
  const phaseOk = leaderboardPhaseOk(phases);
  if (phaseOk) await checkBudget();
  const minimum = Object.fromEntries(LIVE_LEADERBOARDS.brackets.map(cfg => [cfg.bracket, leaderboardMinRows(cfg.bracket, attemptedAt)]));
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    const receipt = brackets[cfg.key] = { status: "partial", rows: 0, zoneId: cfg.zoneId, bracket: cfg.bracket,
      partition: cfg.partition, difficulty: cfg.difficulty, size: cfg.size, minRows: minimum[cfg.bracket],
      ...(cfg.keystoneLevel ? { keystoneLevel: cfg.keystoneLevel, rankingBracket: cfg.rankingBracket } : {}),
      attemptedAt, cuts: [], omissions: [], failures: [] };
    let zoneError = phaseOk ? null : `Live phase differs from the reviewed ${LIVE_LEADERBOARDS.season.toUpperCase()} leaderboard configuration`;
    let superseded = null;
    if (!zoneError && !abortReason) {
      const discovery = await request(zoneQuery(cfg));
      if (discovery?.status !== 200 || graphErrors(discovery).length) zoneError = "Zone discovery failed";
      else if (!zoneValid(discovery.json?.data?.worldData?.zone, cfg)) zoneError = "Zone identity/season/encounter/difficulty/keystone metadata differs from reviewed configuration";
      else {
        receipt.discoveryVerified = true;
        // Absent unless WCL lists an unreviewed partition, so today's receipt is unchanged.
        superseded = partitionSupersession(discovery.json.data.worldData.zone, cfg);
        if (superseded) receipt.supersededBy = superseded;
      }
    }
    for (const encounter of cfg.encounters) {
      for (let offset = 0; offset < roster.length; offset += LIVE_LEADERBOARDS.batchSize) {
        const specs = roster.slice(offset, offset + LIVE_LEADERBOARDS.batchSize);
        if (!zoneError && !abortReason && rankedBatches > 0 && rankedBatches % LIVE_LEADERBOARDS.budgetEveryBatches === 0) await checkBudget();
        let response = null;
        if (!zoneError && !abortReason) { response = await request(rankingQuery(cfg, encounter, specs)); rankedBatches++; }
        const actual = response?.json?.data?.worldData?.encounter, errors = graphErrors(response);
        for (const [index, spec] of specs.entries()) {
          processedCuts++;
          let cut;
          if (zoneError || abortReason || !response || response.status !== 200 || !response.json) {
            cut = { ...identity(spec, encounter), status: zoneError ? "invalid" : "unreachable", samples: 0,
              detail: zoneError ?? abortReason ?? `Query transport failed (HTTP ${response?.status ?? 0})` };
          } else {
            try {
              const relevantErrors = errors.filter(error => !Array.isArray(error?.path) || !error.path.some(p => /^s\d+$/.test(String(p))) || error.path.includes(`s${index}`));
              if (relevantErrors.length) throw new Error("GraphQL ranking error");
              if (actual?.id !== encounter.id || actual?.zone?.id !== cfg.zoneId) throw new Error("Returned encounter/zone identity mismatch");
              const parsed = readCut(actual[`s${index}`], { spec, cfg, encounter, observedAt: observed(),
                minSamples: LIVE_LEADERBOARDS.minSamples, maxSamples: LIVE_LEADERBOARDS.maxSamples });
              cut = parsed.receipt;
              if (parsed.row) { updates.metrics.push(parsed.row); receipt.rows++; }
            } catch (error) { cut = { ...identity(spec, encounter), status: "invalid", samples: 0, detail: cleanError(error.message) }; }
          }
          receipt.cuts.push(cut);
          if (cut.status === "sparse") receipt.omissions.push({ class: cut.class, spec: cut.spec, encounterId: cut.encounterId, samples: cut.samples });
          if (["invalid", "unreachable"].includes(cut.status)) receipt.failures.push({ class: cut.class, spec: cut.spec, encounterId: cut.encounterId, status: cut.status, detail: cut.detail });
        }
      }
    }
    receipt.verifiedCuts = receipt.cuts.filter(c => ["success", "sparse"].includes(c.status)).length;
    // A board read in full and found empty is never a success, however low the minimum is.
    receipt.status = receipt.rows >= Math.max(1, minimum[cfg.bracket]) && !receipt.failures.length && !superseded ? "success"
      : receipt.rows || receipt.verifiedCuts ? "partial" : receipt.failures.some(f => f.status === "unreachable") ? "unreachable" : "invalid";
    receipt.detail = `${receipt.rows} median rows; ${receipt.omissions.length} empty/sparse cuts; ${receipt.failures.length} failed/unattempted cuts; minimum ${minimum[cfg.bracket]} rows${abortReason ? `; ${abortReason}` : ""}${superseded ? `; ${supersessionDetail(superseded, cfg)}` : ""}`;
  }
  return { brackets, updates, querySummary: { queries, rankedBatches, budgetChecks, elapsedMs: Math.round(clock() - began), abortReason } };
}
