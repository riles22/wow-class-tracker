/* Synthetic Warcraft Logs leaderboard rows in the shape src/wcl-live.mjs stores, for
   whichever season's recipe it holds. The tests that need a stored leaderboard pool used to
   take the rows from data/specs.json, which holds none on the first nights of a season
   (2026-12-21). `npm run validate` and the real-data test still check the real rows. */
import { LIVE_LEADERBOARDS, expectedMetricName } from "../../src/wcl-live.mjs";
import { createWclCoverage } from "../../src/wcl-coverage.mjs";

export function leaderboardRow(spec, cfg, encounter, value = 1000, instant = "2026-09-04T10:00:00.000Z") {
  const metric = spec.role === "Healer" ? "hps" : "dps";
  return { source: "warcraftlogs", bracket: cfg.bracket, name: expectedMetricName(cfg, encounter, metric), value, unit: metric.toUpperCase(),
    n: 100, asOf: instant.slice(0, 10), era: "live",
    sample: { kind: "leaderboard-entries", cap: 100, metric, zoneId: cfg.zoneId, encounterId: encounter.id, partition: cfg.partition,
      difficulty: cfg.difficulty, size: cfg.size, ...(cfg.keystoneLevel ? { keystoneLevel: cfg.keystoneLevel } : {}),
      observedAt: instant, oldestRun: instant, newestRun: instant, hasMorePages: true } };
}

/* Replaces every stored leaderboard row in `specs` with one row per spec and reviewed
   encounter, in place. Each spec has its own value, so the ranks differ. */
export function plantLeaderboards(specs, instant) {
  specs.forEach((spec, i) => {
    spec.metrics = (spec.metrics ?? []).filter(m => m.sample?.kind !== "leaderboard-entries");
    for (const cfg of LIVE_LEADERBOARDS.brackets) for (const encounter of cfg.encounters) spec.metrics.push(leaderboardRow(spec, cfg, encounter, 1000 + i, instant));
  });
  return specs;
}

/* The receipt src/wcl-coverage.mjs publishes for a run that collected every planted row. */
export function plantedCoverage(specs, instant) {
  return createWclCoverage({ schemaVersion: 2, liveSeason: LIVE_LEADERBOARDS.season, attemptedAt: instant, verdict: "success",
    brackets: Object.fromEntries(LIVE_LEADERBOARDS.brackets.map(cfg => [cfg.key, {
      cuts: cfg.encounters.flatMap(e => specs.map(s => ({ class: s.class, spec: s.spec, encounterId: e.id,
        status: "success", samples: 100, observedAt: instant }))) }])) }, specs);
}
