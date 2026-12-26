/* Public collection status derived only from the credential-scoped WCL receipt.
   No provider errors, player identities, report IDs or numeric rankings are copied.

     node src/wcl-coverage.mjs --start    the season switch: a receipt with nothing collected yet

   The switch changes every boss, so the old season's receipt no longer fits the recipe. Never
   delete the file instead: the publish step admits only data files the repository already holds
   (src/install-refresh-output.mjs), so the collector's new one would stop every night after. */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { LIVE_LEADERBOARDS } from "./wcl-live.mjs";

const iso = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)
  && new Date(value).toISOString() === value;
const key = cut => `${cut.class}|${cut.spec}|${cut.bracket}|${cut.encounterId}`;
const reasons = {
  success: "Usable leaderboard sample",
  insufficient: "Fewer than 10 ranked entries",
  failed: "Collection failed or was not completed; no new measurement verified",
};
export const coverageEncounters = () => Object.fromEntries(LIVE_LEADERBOARDS.brackets
  .map(cfg => [cfg.bracket, cfg.encounters.map(({ id, name }) => ({ id, name }))]));

export function createWclCoverage(evidence, specs) {
  if (evidence?.schemaVersion !== 2 || evidence.liveSeason !== LIVE_LEADERBOARDS.season || !iso(evidence.attemptedAt))
    throw new Error("Cannot publish coverage without a current-season WCL receipt");
  const cuts = [];
  for (const cfg of LIVE_LEADERBOARDS.brackets) {
    const receipt = evidence.brackets?.[cfg.key];
    if (!receipt && !["no-credentials", "oauth-failed", "network-failed"].includes(evidence.verdict))
      throw new Error(`${cfg.key}: missing coverage receipt`);
    const byKey = new Map((receipt?.cuts ?? []).map(c => [`${c.class}|${c.spec}|${c.encounterId}`, c]));
    if (receipt && (byKey.size !== cfg.encounters.length * specs.length || byKey.size !== receipt.cuts.length))
      throw new Error(`${cfg.key}: incomplete or duplicate coverage receipt`);
    for (const encounter of cfg.encounters) for (const spec of specs) {
      const c = byKey.get(`${spec.class}|${spec.spec}|${encounter.id}`);
      if (receipt && !["success", "sparse", "invalid", "unreachable"].includes(c?.status))
        throw new Error(`${cfg.key}: unrecognized coverage cut`);
      // A merge failure cannot report collected samples as published successfully.
      const status = evidence.verdict === "merge-failed" ? "failed"
        : c?.status === "success" ? "success" : c?.status === "sparse" ? "insufficient" : "failed";
      cuts.push({ class: spec.class, spec: spec.spec, bracket: cfg.bracket, encounterId: encounter.id,
        status, ...(status !== "failed" ? { entries: c.samples } : {}),
        checkedAt: status === "failed" ? null : c.observedAt, reason: reasons[status] });
    }
  }
  const coverage = { schemaVersion: 1, season: LIVE_LEADERBOARDS.season, checkedAt: evidence.attemptedAt,
    encounters: coverageEncounters(), cuts };
  const errors = validateWclCoverage(coverage, { specs });
  if (errors.length) throw new Error(errors.join("; "));
  return coverage;
}

export function validateWclCoverage(coverage, { specs, now = Date.now() } = {}) {
  if (coverage == null) return []; // Historical fixtures/checkouts have no receipt.
  try {
    if (coverage.schemaVersion !== 1 || coverage.season !== LIVE_LEADERBOARDS.season
      || !isDeepStrictEqual(Object.keys(coverage).sort(), ["schemaVersion", "season", "checkedAt", "encounters", "cuts"].sort())
      || !iso(coverage.checkedAt) || Date.parse(coverage.checkedAt) > +now
      || !isDeepStrictEqual(coverage.encounters, coverageEncounters())) throw new Error("Invalid WCL coverage version, season, time or encounter inventory");
    const expected = new Set(specs.flatMap(s => LIVE_LEADERBOARDS.brackets.flatMap(cfg => cfg.encounters
      .map(e => key({ ...s, bracket: cfg.bracket, encounterId: e.id })))));
    if (!Array.isArray(coverage.cuts) || coverage.cuts.length !== expected.size) throw new Error("WCL coverage must account for every spec and encounter");
    const seen = new Set();
    for (const c of coverage.cuts) {
      if (!expected.has(key(c)) || seen.has(key(c)) || !Object.hasOwn(reasons, c.status)
        || c.reason !== reasons[c.status]
        || !isDeepStrictEqual(Object.keys(c).sort(), ["class", "spec", "bracket", "encounterId", "status", "checkedAt", "reason", ...(c.status !== "failed" ? ["entries"] : [])].sort()))
        throw new Error("WCL coverage has an invalid, duplicate or unrecognized cut");
      seen.add(key(c));
      if (c.status === "failed") {
        if (c.checkedAt !== null) throw new Error("Failed or unattempted WCL cuts cannot claim a verification time");
      } else if (!Number.isInteger(c.entries) || c.entries < (c.status === "success" ? 10 : 0)
        || c.entries > (c.status === "success" ? 100 : 9) || !iso(c.checkedAt)
        || c.checkedAt < coverage.checkedAt || Date.parse(c.checkedAt) > +now)
        throw new Error("WCL coverage sample count or verification time is invalid");
    }
    return [];
  } catch (error) { return [error.message]; }
}

// Every cut "not completed", for the recipe wcl-live.mjs holds now. The first collection replaces it.
export const startingCoverage = (specs, now = new Date().toISOString()) => createWclCoverage(
  { schemaVersion: 2, liveSeason: LIVE_LEADERBOARDS.season, attemptedAt: now, verdict: "no-credentials", brackets: {} }, specs);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3 || process.argv[2] !== "--start") {
    console.error("Usage: node src/wcl-coverage.mjs --start");
    process.exitCode = 2;
  } else {
    const data = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");
    const coverage = startingCoverage(JSON.parse(await readFile(path.join(data, "specs.json"), "utf8")));
    await writeFile(path.join(data, "wcl-coverage.json"), JSON.stringify(coverage, null, 2) + "\n");
    console.log(`✓ data/wcl-coverage.json: season ${coverage.season}, ${coverage.cuts.length} samples, none collected yet`);
  }
}
