/* Read-only sensitivity and metric diagnostics. The default uses the checked-out
   data. --live compares public payloads without updating dates, letters or holdings. */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ageDays, matchPages, probeDate } from "./check-refresh.mjs";
import { PHASES, LABEL_FLIP_DUE, consensusFromVotes } from "./normalize.mjs";
import { decorateSpecs } from "./render.mjs";
import { loadData } from "./validate.mjs";

/* Each outlet's own age limits in days, from the contract's row for its letter pages:
   `published` is the list's own date, `checked` the day we last read it. The next-season list
   has a block of its own instead of a row (2026-12-25). */
export function tierListLimits(config) {
  const next = config.nextSeasonList;
  return new Map([...config.requirements.filter(r => r.date?.type === "pages" && !r.date.labelIncludes)
    .map(r => [r.date.sourceId, r]), ...(next ? [[next.sourceId, next]] : [])]
    .map(([id, r]) => [id, { published: r.published?.maxAgeDays ?? null, checked: r.maxAgeDays ?? null }]));
}

// The interactive comparison removes all overdue pages together. Work only from
// actual votes, so era gates, missing letters and separate frozen votes survive.
// Use the build's data frontier, never a visitor's clock or the CI run time.
export function listScenario(config, { specs, sources, scales, meta }) {
  const asOf = meta.latestSnapshot;
  if (!asOf) return null;
  const candidates = [];
  for (const req of config.requirements) {
    if (req.date?.type !== "pages") continue;
    const source = sources.find(s => s.id === req.date.sourceId);
    if (source?.kind !== "tier-list") continue;
    for (const page of matchPages(req.date, sources)) {
      if (page.ancillary) continue;
      const { bracket, role, published, snapshot } = page;
      const reasons = [];
      for (const [kind, date, limit] of [["published", published, req.published?.maxAgeDays],
        ["checked", snapshot, req.maxAgeDays]]) {
        if (limit != null && date && ageDays(asOf, date) > limit) reasons.push({ kind, date, limit });
      }
      if (reasons.length) candidates.push({ source: source.id, name: source.name,
        bracket, role: role ?? "All", reasons });
    }
  }
  const used = new Set(), rows = {};
  for (const s of specs) {
    for (const b of ["raid", "mplus"]) {
      const votes = s.consensus[b]?.perSource;
      if (!votes?.length) continue;
      const kept = votes.filter(v => {
        if (v.lane === "frozen") return true;
        const page = candidates.find(p => p.source === v.source && p.bracket === b &&
          (p.role === "All" || p.role === s.role));
        if (page) used.add(page);
        return !page;
      });
      if (kept.length === votes.length) continue;
      const row = rows[s.class + "|" + s.spec] ??= {};
      const result = consensusFromVotes(kept, scales);
      // Reuse the published vote objects in the browser instead of shipping them twice.
      row[b] = result && { ...result, perSource: kept.map(v => v.source) };
    }
  }
  return used.size ? { asOf, pages: [...used], rows } : null;
}

// Remove one publication's vote in isolation. A frozen vote came from a
// different publication and stays in the comparison, even for the same outlet.
export function publicationImpact(config, { specs, sources, scales, seasonFinal }, asOf) {
  const before = decorateSpecs(specs, sources, scales, seasonFinal);
  const pages = [];
  for (const req of config.requirements) {
    const maxAgeDays = req.published?.maxAgeDays;
    if (req.date?.type !== "pages" || maxAgeDays == null) continue;
    const source = sources.find(s => s.id === req.date.sourceId);
    if (source?.kind !== "tier-list") continue;
    for (const page of matchPages(req.date, sources)) {
      const { bracket, role = "All", published, snapshot, url } = page;
      if (page.ancillary || !published || ageDays(asOf, published) <= maxAgeDays) continue;
      const without = decorateSpecs(specs, sources.filter(s => s.id !== source.id), scales, seasonFinal);
      const changes = [];
      let affected = 0;
      before.forEach((s, i) => {
        if (role !== "All" && role !== s.role) return;
        const current = s.consensus[bracket];
        if (!current?.perSource.some(v => v.source === source.id && v.lane !== "frozen")) return;
        affected++;
        const to = without[i].consensus[bracket]?.tier ?? null;
        if (current.tier !== to) changes.push({ class: s.class, spec: s.spec, from: current.tier, to });
      });
      if (affected) pages.push({ source: source.id, name: source.name, bracket, role, published, snapshot, url,
        ageDays: ageDays(asOf, published), maxAgeDays, affected, changes });
    }
  }
  return pages;
}

// The manifest is a record of the nightly. A later desktop pass can recover
// individual pages without rewriting it. Only the last checked date clears work.
export function tierRecovery(config, sources, manifest, asOf) {
  const queue = [];
  for (const req of config.requirements) {
    if (req.date?.type !== "pages") continue;
    const outlet = sources.find(s => s.id === req.date.sourceId);
    if (outlet?.kind !== "tier-list" || (outlet.era && outlet.era !== "live")) continue;
    const receipt = manifest.sources.find(m => m.source === req.key);
    for (const p of matchPages(req.date, sources)) {
      if (p.ancillary) continue;
      const checked = date(p.snapshot) && p.snapshot <= asOf ? p.snapshot : null;
      const overdue = !checked || (req.maxAgeDays != null && ageDays(asOf, checked) > req.maxAgeDays);
      const missed = receipt?.result !== "success" && date(manifest.run) && (!checked || checked < manifest.run);
      if (!overdue && !missed) continue;
      const route = ["wowhead", "archon"].includes(outlet.id) ? "Brave" :
        ["method", "icyveins"].includes(outlet.id) ? "local" : "review";
      queue.push({ source: req.key, bracket: p.bracket, role: p.role, route, checked,
        published: p.published ?? null, reason: missed ? receipt?.result ?? "missing" : "overdue", url: p.url });
    }
  }
  return queue;
}

const label = s => s.spec + " " + s.class;
const date = d => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

async function json(url) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

// A motionless manifest alone cannot establish a freeze. Check all three
// all-key blocks independently against the roster, including population counts.
export async function checkWowmeta(specs, read = json) {
  const [manifest, blocks] = await Promise.allSettled([
    read("https://data.wowmeta.com/manifest.json"),
    read("https://data.wowmeta.com/rankings/midnight/mplus/all/0.json")
  ]);
  const asOf = manifest.value?.snapshotDate;
  const unavailable = [];
  if (!date(asOf)) unavailable.push("manifest");
  if (!Array.isArray(blocks.value)) unavailable.push("rankings");
  if (unavailable.length) return { status: "collection-failed", unavailable };
  const roles = { dps: "DPS", hps: "Healer", tank: "Tank" };
  const pool = new Map(specs.map(s => [label(s), s]));
  const changed = [], seen = new Set();
  const invalid = { status: "invalid-rankings", asOf };
  for (const [category, role] of Object.entries(roles)) {
    const matches = blocks.value.filter(b => b?.categoryType === category &&
      b.sortField === "lowerBound" && b.keyRange === undefined);
    if (matches.length !== 1 || !Array.isArray(matches[0].rankings)) return invalid;
    for (const row of matches[0].rankings) {
      const key = row?.classSpec?.spec + " " + row?.classSpec?.className;
      const spec = pool.get(key);
      if (!spec || spec.role !== role || seen.has(key) || !Number.isFinite(row.lowerBound) ||
          !Number.isSafeInteger(row.numberOfCharacters) || row.numberOfCharacters < 1) return invalid;
      seen.add(key);
      const saved = spec.metrics?.find(m => m.source === "wowmeta" && m.bracket === "mplus" &&
        m.name.includes("lower-bound 95% CI"));
      if (!saved || saved.value !== Number(row.lowerBound.toFixed(1)) ||
          saved.n !== row.numberOfCharacters || saved.asOf !== asOf) changed.push(key);
    }
  }
  if (seen.size !== specs.length || !seen.size) return invalid;
  return { status: changed.length ? "changes-detected" : "upstream-unchanged", asOf, checked: seen.size, changed };
}

// The release boundary applies to the entire stored pool. A missing chart
// outside that pool cannot delay adoption, but is still reported.
export async function checkBloodmallet(specs, asOf, read = json) {
  const release = [PHASES.livePatch?.since, LABEL_FLIP_DUE].filter(d => d && d <= asOf).sort().at(-1);
  const missing = [], failures = [], changed = [], dates = new Set(), tiers = new Set();
  let stored = 0, checked = 0, beforeRelease = 0;
  for (const s of specs.filter(s => s.role === "DPS")) {
    const saved = s.fightProfile?.source === "bloodmallet" ? s.fightProfile : null;
    if (saved) stored++;
    const path = [s.class, s.spec].map(n => encodeURIComponent(n.toLowerCase().replaceAll(" ", "_"))).join("/");
    const url = "https://bloodmallet.com/chart/get/talent_target_scaling/castingpatchwerk/" + path;
    let chart;
    try {
      chart = await read(url);
      if (chart?.status === "error") chart = await read(url);
    } catch { failures.push(label(s)); continue; }
    if (chart?.status === "error") { missing.push(label(s)); continue; }
    const stamp = (chart?.timestamp ?? chart?.metadata?.timestamp)?.slice?.(0, 10);
    const tier = chart?.simc_settings?.tier;
    const targets = chart?.data?.[tier];
    const counts = [1, 2, 3, 5, 8, 15];
    if (!date(stamp) || stamp > asOf || typeof tier !== "string" || !tier ||
        String(chart?.simc_settings?.ptr) !== "0" || !counts.every(n => Number.isFinite(targets?.[n]) && targets[n] > 0)) {
      failures.push(label(s));
      continue;
    }
    dates.add(stamp);
    tiers.add(tier);
    if (saved) {
      checked++;
      if (release && stamp < release) beforeRelease++;
    }
    if (!saved || saved.asOf !== stamp || saved.tier !== tier ||
        counts.some(n => saved.targets?.[n] !== targets[n])) changed.push(label(s));
  }
  const status = failures.length ? "collection-failed" : !stored || checked !== stored ? "incomplete-pool"
    : tiers.size !== 1 ? "mixed-tiers" : beforeRelease ? "patch-hold"
    : changed.length ? "changes-detected" : "upstream-unchanged";
  return { status, release, stored, checked, beforeRelease, dates: [...dates].sort(), tiers: [...tiers], missing, failures, changed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const args = process.argv.slice(2);
  const asOf = args.find(a => a.startsWith("--as-of="))?.slice(8) ?? new Date().toISOString().slice(0, 10);
  if (!date(asOf)) throw new Error("Use --as-of=YYYY-MM-DD");
  const read = async name => JSON.parse(await readFile(resolve(root, "data", name + ".json"), "utf8"));
  const [data, config, manifest] = await Promise.all([loadData(root), read("required-sources"), read("run-manifest")]);
  const recovery = tierRecovery(config, data.sources, manifest, asOf);
  const pages = publicationImpact(config, data, asOf);
  const metrics = {};
  for (const source of ["wowmeta", "bloodmallet"]) {
    const req = config.requirements.find(r => r.key === source);
    const stored = probeDate(req, data);
    const result = manifest.sources.find(m => m.source === source)?.result ?? "unknown";
    metrics[source] = { stored, ageDays: stored ? ageDays(asOf, stored) : null, maxAgeDays: req.maxAgeDays, result };
  }
  if (args.includes("--live")) {
    metrics.wowmeta.live = await checkWowmeta(data.specs);
    metrics.bloodmallet.live = await checkBloodmallet(data.specs, asOf);
    if (Object.values(metrics).some(m => ["collection-failed", "invalid-rankings", "incomplete-pool", "mixed-tiers"].includes(m.live.status)))
      process.exitCode = 1;
  }
  if (args.includes("--json")) {
    console.log(JSON.stringify({ asOf, pages, manifestAt: manifest.startedAt, metrics, recovery }, null, 2));
  } else {
    console.log("Desktop retry queue — " + recovery.length + " tier pages pending.");
    for (const p of recovery) {
      console.log(`  ${p.source} ${p.bracket} ${p.role} (${p.reason}) via ${p.route}. Checked ${p.checked ?? "never"}, published ${p.published ?? "unknown"}.`);
    }
    console.log("Publication sensitivity as of " + asOf + ". One page excluded at a time. Published grades remain unchanged.");
    if (!pages.length) console.log("No overdue publications contribute live votes.");
    for (const p of pages) {
      console.log(`${p.name} ${p.bracket === "raid" ? "raid" : "M+"} (${p.role}) published ${p.published}, checked ${p.snapshot}. ${p.changes.length}/${p.affected} letters would change.`);
      for (const c of p.changes) console.log("  " + label(c) + " " + c.from + " -> " + (c.to ?? "unrated"));
    }
    console.log("Saved metrics and last manifest (" + manifest.startedAt + ")." +
      (args.includes("--live") ? "" : " Use --live for an independent check."));
    for (const [source, m] of Object.entries(metrics)) {
      console.log(`${source} stored ${m.stored ?? "none"} (${m.ageDays ?? "?"}d, max ${m.maxAgeDays}d), manifest ${m.result}`);
      const live = m.live;
      if (!live) continue;
      if (source === "wowmeta") {
        console.log(`  ${live.status}. ${live.checked ?? 0} ratings and sample counts verified. Source date ${live.asOf ?? "unavailable"}.`);
      } else {
        console.log(`  ${live.status}. ${live.checked}/${live.stored} stored charts verified. Dates ${live.dates.join(", ") || "unavailable"}. Tiers ${live.tiers.join(", ") || "unavailable"}.`);
        if (live.release) console.log(`  ${live.beforeRelease} checked charts predate the ${live.release} release.`);
      }
      for (const [key, name] of [["missing", "No chart after retry"], ["unavailable", "Unavailable"],
        ["failures", "Failed checks"], ["changed", "Differences"]]) {
        if (live[key]?.length) console.log("  " + name + " for " + live[key].join(", "));
      }
    }
  }
}
