#!/usr/bin/env node
/* Rehearse the season switch in a throwaway clone (2026-12-21, docs/s3-flip-runbook.md).

     node src/rehearse-season-flip.mjs                the switch, its guards and three nights
     node src/rehearse-season-flip.mjs --tests        the same, with the whole test suite run
                                                      before the switch commit and after it
     node src/rehearse-season-flip.mjs --label-only   stop after the launch label
       --lists=icyveins,wowhead   the lists that reach the new season first (at least two)
       --dir=PATH                 a new directory outside this repository (default: temp)
       --keep                     leave the clone in place to look at

   It clones the last COMMIT, so uncommitted edits are not rehearsed. Nothing here is a game
   fact: the zones, bosses and dungeons are invented and named "Rehearsal ...", the season
   starts the day after the newest stored number, and the tier sets are the unreviewed draft.
   This checkout is never written to, and the clone has no remote, so nothing can be pushed.

   It lives in src/ and not in test/ because `node --test` runs every file under test/, and
   this takes minutes. test/rehearse-season-flip.test.mjs checks in milliseconds that its
   edits still match the files they change, so a reworded PHASES block is noticed now and not
   on the day of the switch.

   Exit code 1 means something failed that the switch commit would have to fix. */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PHASES } from "./normalize.mjs";
import { CONSENSUS_VERSION, SNAPSHOT_PHASE } from "./render.mjs";
import { FLOOR_RESTORE_DUE, FULL_FLOOR } from "./check-refresh.mjs";
import { FIRST_WEEKS_MAX_DAYS, LIVE_LEADERBOARDS, leaderboardNameRegex } from "./wcl-live.mjs";
import { predictionSeason } from "./snapshot.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DAY = 86_400_000;
export const addDays = (iso, n) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);
const q = JSON.stringify;

/* The launch label: the patch is out, the old season is still being played. */
export const labelEdits = (phases = PHASES) => [
  { file: "src/normalize.mjs", from: `label: ${q(phases.ptr.label)}, since: ${q(phases.ptr.since)}`,
    to: `label: ${q(phases.ptr.label.replace(/ PTR$/, ""))}, since: ${q(phases.ptr.since)}` },
];

/* The season switch itself, as text edits against the committed source. */
export function switchEdits({ phases = PHASES, liveSince, snapshotPhase = SNAPSHOT_PHASE, consensusVersion = CONSENSUS_VERSION }) {
  const next = predictionSeason(phases);
  return [
    { file: "src/normalize.mjs", from: `liveSeason: ${q(phases.liveSeason)},`, to: `liveSeason: ${q(next)},` },
    { file: "src/normalize.mjs", from: `liveLabel: ${q(phases.liveLabel)},`, to: `liveLabel: ${q(phases.seasonLabels[next])},` },
    { file: "src/normalize.mjs", from: `ptr: { marker: ${q(phases.ptr.marker)}, label: ${q(phases.ptr.label)}, since: ${q(phases.ptr.since)} },`, to: "ptr: null," },
    { file: "src/normalize.mjs", from: `liveSince: ${q(phases.liveSince)},`, to: `liveSince: ${q(liveSince)},` },
    ...(phases.livePatch ? [{ file: "src/normalize.mjs", from: `livePatch: { label: ${q(phases.livePatch.label)}, since: ${q(phases.livePatch.since)} },`, to: "livePatch: null," }] : []),
    { file: "src/render.mjs", from: `export const SNAPSHOT_PHASE = ${q(snapshotPhase)};`, to: `export const SNAPSHOT_PHASE = ${q(snapshotPhase.replace(/-ptr$/, "-live"))};` },
    { file: "src/render.mjs", from: `export const CONSENSUS_VERSION = ${consensusVersion};`, to: `export const CONSENSUS_VERSION = ${consensusVersion + 1};` },
  ];
}

/* One fewer successful source per night until `restoreBy`. The two values move together:
   lowering the number alone turns the heartbeat red at once (audit B7). */
export const floorEdits = restoreBy => [
  { file: "data/required-sources.json", from: `"minSuccessfulSources": ${FULL_FLOOR},`, to: `"minSuccessfulSources": ${FULL_FLOOR - 1},` },
  { file: "src/check-refresh.mjs", from: `FLOOR_RESTORE_DUE = ${q(FLOOR_RESTORE_DUE)}`, to: `FLOOR_RESTORE_DUE = ${q(restoreBy)}` },
];

/* A next-season Warcraft Logs recipe with nothing real in it: other zones, other encounters,
   another encounter count, one partition, and the first-weeks minimums at zero. */
export function rehearsalRecipe({ season, label, liveSince }, recipe = LIVE_LEADERBOARDS) {
  const next = structuredClone(recipe);
  Object.assign(next, { season, label, liveSince, firstWeeks: { until: addDays(liveSince, FIRST_WEEKS_MAX_DAYS),
    reason: "Rehearsal: the new season's boards start empty", minRows: { raid: 0, mplus: 0 } } });
  next.brackets.forEach((cfg, i) => {
    const kind = cfg.bracket === "raid" ? "Boss" : "Dungeon";
    Object.assign(cfg, { zoneId: 9001 + i, zoneName: `Rehearsal ${kind} Zone`, partition: 1, partitionName: "Rehearsal",
      reviewedPartitions: [{ id: 1, name: "Rehearsal" }], excludedEncounters: [],
      encounters: Array.from({ length: 8 }, (_, n) => ({ id: 900_000 + i * 100 + n, name: `Rehearsal ${kind} ${n + 1}` })) });
  });
  return next;
}
const RECIPE_BLOCK = /export const LIVE_LEADERBOARDS = \{[\s\S]*?\n\};/;
export const replaceRecipe = (source, recipe) => {
  if (!RECIPE_BLOCK.test(source)) throw new Error("src/wcl-live.mjs: LIVE_LEADERBOARDS block not found");
  return source.replace(RECIPE_BLOCK, () => `export const LIVE_LEADERBOARDS = ${JSON.stringify(recipe, null, 2)};`);
};

export function applyEdits(edits, read, write) {
  for (const { file, from, to } of edits) {
    const text = read(file), hits = text.split(from).length - 1;
    if (hits !== 1) throw new Error(`${file}: expected ${q(from)} once, found it ${hits} times. Correct src/rehearse-season-flip.mjs before trusting a rehearsal`);
    write(file, text.replace(from, () => to));
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const opt = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const known = /^--(tests|label-only|keep|lists=.+|dir=.+)$/;
  const bad = args.filter(a => !known.test(a));
  if (bad.length) { console.error(`✗ unknown argument ${bad.join(" ")}`); process.exit(2); }
  if (!PHASES.ptr) { console.error("✗ no PTR cycle is open, so there is no season switch to rehearse"); process.exit(2); }
  const lists = (opt("lists") ?? "icyveins,wowhead").split(",");
  const inside = dir => !path.relative(ROOT, dir).startsWith("..") && !path.isAbsolute(path.relative(ROOT, dir));
  const asked = opt("dir") && path.resolve(opt("dir"));
  if (asked && (existsSync(asked) || inside(asked))) { console.error("✗ --dir must be a path that does not exist yet, outside this repository"); process.exit(2); }
  const dir = asked ?? path.join(mkdtempSync(path.join(tmpdir(), "season-flip-")), "repo");

  const problems = [];
  const at = file => path.join(dir, file);
  const read = file => readFileSync(at(file), "utf8").replace(/\r\n/g, "\n");
  const write = (file, text) => writeFileSync(at(file), text);
  const json = (file, change) => { const d = JSON.parse(read(file)); change(d); write(file, JSON.stringify(d, null, 2) + "\n"); };
  const git = (...a) => execFileSync("git", ["-c", "core.longpaths=true", "-c", "user.name=rehearsal", "-c", "user.email=rehearsal@example.invalid", ...a], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024 });
  const commit = message => { git("add", "-A"); git("commit", "-q", "--allow-empty", "-m", message); };
  const run = (...a) => { const r = spawnSync(process.execPath, a, { cwd: dir, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }); return { ok: r.status === 0, out: `${r.stdout}${r.stderr}` }; };
  const brief = out => out.split(/\r?\n/).filter(l => /^\s*[✗-]|Error/.test(l)).slice(0, 6).map(l => "      " + l.trim().slice(0, 260)).join("\n") || out.slice(-600);
  const step = (name, r) => { console.log(`  ${r.ok ? "✓" : "✗"} ${name}`); if (!r.ok) { problems.push(name); console.log(brief(r.out)); } return r; };
  // A guard passes when the command fails AND says why.
  const refused = (name, r, why) => {
    const ok = !r.ok && why.test(r.out);
    console.log(`  ${ok ? "✓ refused, as it must be:" : "✗ NOT refused:"} ${name}`);
    if (ok) console.log("      " + r.out.split(/\r?\n/).find(l => why.test(l)).trim().slice(0, 260)); else problems.push(`not refused: ${name}`);
  };
  const failures = out => new Set(out.split(/\r?\n/).filter(l => l.startsWith("  - ")).map(l => l.slice(4)));

  /* One night's data after the switch: `raid` and `mplus` leaderboard rows and a manifest that
     tells the truth about them. Everything else is as the last real night left it, unless
     `successes` caps how many sources succeeded. */
  const night = async (day, rows, successes = Infinity) => {
    const { LIVE_LEADERBOARDS: recipe, expectedMetricName } = await import(`${pathToFileURL(at("src/wcl-live.mjs")).href}?day=${day}&n=${Object.values(rows ?? {}).join("-")}`);
    if (rows) json("data/specs.json", specs => {
      for (const cfg of recipe.brackets) {
        let left = rows[cfg.bracket];
        for (const encounter of cfg.encounters) for (const spec of specs) {
          if (left-- <= 0) break;
          const metric = spec.role === "Healer" ? "hps" : "dps";
          (spec.metrics ??= []).push({ source: "warcraftlogs", bracket: cfg.bracket, name: expectedMetricName(cfg, encounter, metric),
            value: 100_000 + left, unit: metric.toUpperCase(), n: 50, asOf: addDays(day, -1), era: "live",
            sample: { kind: "leaderboard-entries", cap: 100, metric, zoneId: cfg.zoneId, encounterId: encounter.id, partition: cfg.partition,
              difficulty: cfg.difficulty, size: cfg.size, ...(cfg.keystoneLevel ? { keystoneLevel: cfg.keystoneLevel } : {}),
              observedAt: `${day}T11:00:00.000Z`, oldestRun: `${addDays(day, -1)}T01:00:00.000Z`, newestRun: `${addDays(day, -1)}T20:00:00.000Z`, hasMorePages: false } });
        }
      }
    });
    json("data/run-manifest.json", m => {
      m.run = day; m.startedAt = `${day}T10:50:00Z`;
      if (rows) for (const row of m.sources) if (/^wcl-leaderboard/.test(row.source)) {
        const n = rows[row.source.endsWith("raid") ? "raid" : "mplus"];
        Object.assign(row, { result: n ? "partial" : "unreachable", detail: "Rehearsal: the new season's boards are still filling" });
      }
      for (const row of m.sources.filter(r => r.result === "success").slice(successes)) Object.assign(row, { result: "partial", detail: "Rehearsal: a poor night" });
    });
    const gates = run("src/check-refresh.mjs", "--manifest", `--now=${day}T12:00:00Z`);
    return { valid: run("src/validate.mjs"), gates, failures: failures(gates.out) };
  };
  const restore = () => git("checkout", "-q", "--", "data");

  // Twice in a full run: nightlies also test the days between the forecast freeze and the switch.
  const suite = (when, name) => {
    if (!args.includes("--tests")) return;
    console.log(`\n   The test suite, ${when}`);
    let modules = null;
    try { modules = path.dirname(path.dirname(createRequire(import.meta.url).resolve("playwright/package.json"))); } catch { console.log("  ⚠ Playwright is not installed here, so the browser tests will be skipped"); }
    const link = at("node_modules"), log = path.join(path.dirname(dir), `${name}.log`);
    if (modules) symlinkSync(modules, link, "junction");
    try {
      const r = run("--test", "--test-reporter=./src/quiet-reporter.mjs");
      const names = r.out.split(/\r?\n/).filter(l => l.startsWith("✖ "));
      for (const n of names.sort()) console.log("  " + n);
      console.log("  " + (r.out.split(/\r?\n/).find(l => l.startsWith("# tests")) ?? "no test totals"));
      if (!r.ok) problems.push(`${names.length} test(s) ${when}`);
      writeFileSync(log, r.out);
      console.log(`  full log: ${log}`);
    } finally {
      // The link goes first and by itself: deleting through it would empty the real folder.
      if (modules) unlinkSync(link);
    }
  };

  try {
    if (execFileSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" }).trim()) console.log("⚠ this checkout has uncommitted edits; the rehearsal uses the last commit only");
    execFileSync("git", ["-c", "core.longpaths=true", "clone", "-q", ROOT, dir], { stdio: ["ignore", "ignore", "pipe"] });
    git("remote", "remove", "origin");
    const next = predictionSeason(PHASES), label = PHASES.seasonLabels[next], today = new Date().toISOString().slice(0, 10);
    const newest = JSON.parse(read("data/specs.json")).flatMap(s => (s.metrics ?? []).map(m => m.asOf ?? "")).reduce((a, b) => (b > a ? b : a), today);
    const liveSince = addDays(newest, 1), nightDay = addDays(liveSince, 1);
    console.log(`clone: ${dir}\nseason ${PHASES.liveSeason} → ${next}, invented start ${liveSince}`);

    console.log(`\n1. Launch label ${q(label)}, with ${PHASES.liveSeason} still live`);
    applyEdits(labelEdits(), read, write);
    step("validate", run("src/validate.mjs"));
    step("build", run("src/build.mjs"));
    const phases = { ...PHASES, ptr: { ...PHASES.ptr, label } };
    commit("rehearsal: launch label");
    if (args.includes("--label-only")) suite("with only the launch label changed", "tests-label");
    else {
      console.log(`\n2. Before the switch`);
      const control = await night(nightDay, null);
      restore();
      step(`draft of the ${next} tier sets`, run("src/season-sets.mjs", "--draft", "../sets.json"));
      // Between the launch and the switch the real freeze is on file. It is set aside for the refusals
      // and then used. Before that the rehearsal makes its own, with the launch label taken back.
      const saved = readdirSync(at("data/forecasts")).filter(f => /^frozen-.+\.json$/.test(f) && JSON.parse(read(`data/forecasts/${f}`)).phase === SNAPSHOT_PHASE);
      const freeze = () => {
        if (saved.length) return console.log(`  · forecast freeze: ${saved.at(-1)} is on file`);
        const swap = labelEdits();
        applyEdits(swap.map(e => ({ ...e, from: e.to, to: e.from })), read, write);
        step("forecast freeze", run("src/snapshot.mjs", "--frozen"));
        applyEdits(swap, read, write);
      };
      step(`${PHASES.liveSeason} archive`, run("src/freeze-season-archive.mjs", "--season", PHASES.liveSeason));

      console.log(`\n3. The switch, with each thing it needs left out in turn`);
      const edits = switchEdits({ phases, liveSince });
      applyEdits(edits, read, write);
      const oldRows = leaderboardNameRegex();
      write("src/wcl-live.mjs", replaceRecipe(read("src/wcl-live.mjs"), rehearsalRecipe({ season: next, label, liveSince })));
      for (const f of saved) rmSync(at(`data/forecasts/${f}`));
      const bare = run("src/validate.mjs");
      refused("a switch with the old tier sets", bare, /tierSet\.asOf .* predates/);
      refused("a switch with no frozen forecast", bare, /no forecast of the .* cycle was frozen/);
      refused(`a switch with no list on ${next}`, bare, /no spec has a (raid|Mythic\+) letter/);
      refused("a switch with the old season's leaderboard rows", bare, /Leaderboard median/);
      git("checkout", "-q", "--", "src", "data/forecasts");

      freeze();
      const relabel = ids => json("data/sources.json", d => { for (const id of ids) {
        const source = (d.sources ?? d).find(s => s.id === id && s.kind === "tier-list");
        if (!source) throw new Error(`--lists: ${id} is not a tier list in data/sources.json`);
        for (const p of source.pages) if (p.seasonVerified) p.seasonVerified = next;
      } });
      relabel(lists);
      step(`${lists.join(" and ")} on ${next}, their ${PHASES.liveSeason} letters frozen`, run("src/freeze-season.mjs"));
      step("build", run("src/build.mjs"));
      commit("rehearsal: freezes, and the first lists on the new season");
      suite("before the switch commit", "tests-before");

      console.log(`\n4. The whole switch commit`);
      const firstWeeksEnd = rehearsalRecipe({ season: next, label, liveSince }).firstWeeks.until;
      applyEdits([...edits, ...floorEdits(firstWeeksEnd)], read, write);
      write("src/wcl-live.mjs", replaceRecipe(read("src/wcl-live.mjs"), rehearsalRecipe({ season: next, label, liveSince })));
      json("data/specs.json", specs => { for (const s of specs) s.metrics = (s.metrics ?? []).filter(m => !oldRows.test(m.name)); });
      step("an empty collection receipt for the new boards", run("src/wcl-coverage.mjs", "--start"));
      // The rehearsal signs the draft off by itself. On the day a person has read all 40.
      const sets = path.join(path.dirname(dir), "sets.json"), draft = JSON.parse(readFileSync(sets, "utf8"));
      for (const r of draft.sets) r.reviewed = today;
      writeFileSync(sets, JSON.stringify(draft));
      step("40 tier sets into data/specs.json", run("src/season-sets.mjs", "--apply", "../sets.json"));
      step("validate", run("src/validate.mjs"));
      // Dated the first day of the season: a snapshot on the freeze's own date is skipped, and
      // without one every later night is compared with the old season's letters.
      step("snapshot", run("src/snapshot.mjs", liveSince));
      step("build", run("src/build.mjs"));
      commit("rehearsal: season switch");

      console.log(`\n5. Nights after it: only what the switch adds to the gates of a plain night`);
      const full = Object.fromEntries(LIVE_LEADERBOARDS.brackets.map(c => [c.bracket, c.minRows]));
      for (const rows of [{ raid: 0, mplus: 0 }, { raid: 40, mplus: 90 }, full]) {
        const n = await night(nightDay, rows), added = [...n.failures].filter(f => !control.failures.has(f));
        step(`${rows.raid} raid and ${rows.mplus} Mythic+ rows`, { ok: n.valid.ok && !added.length, out: [n.valid.ok ? "" : n.valid.out, ...added.map(f => "  - " + f)].join("\n") });
        restore();
      }
      if (control.failures.size) console.log(`  (left out, the same with no switch: ${control.failures.size}, for example "${[...control.failures][0].slice(0, 120)}")`);
      const few = f => /source(s)? succeeded, below/.test(f);
      const poor = [...(await night(nightDay, { raid: 0, mplus: 0 }, FULL_FLOOR - 1)).failures].filter(few);
      step(`only ${FULL_FLOOR - 1} successful sources`, { ok: !poor.length, out: poor.map(f => "  - " + f).join("\n") });
      restore();
      refused(`only ${FULL_FLOOR - 2} successful sources`, (await night(nightDay, { raid: 0, mplus: 0 }, FULL_FLOOR - 2)).gates, /succeeded, below/);
      restore();
      const after = addDays(firstWeeksEnd, 1);
      refused(`${after}, the day after the first weeks end, with no rows`, (await night(after, { raid: 0, mplus: 0 })).gates, /"wcl-leaderboard-(raid|mplus)" has 0 rows, below the \d+ floor/);
      restore();
      console.log("  each further list on the night it reaches the new season with today's letters, for information:");
      for (const source of [JSON.parse(read("data/sources.json"))].flatMap(d => d.sources ?? d).filter(s => s.kind === "tier-list" && !lists.includes(s.id))) {
        relabel([source.id]);
        const moved = [...(await night(nightDay, { raid: 0, mplus: 0 })).failures].filter(l => /^tier movement|^source churn/.test(l));
        console.log(`      ${source.id}: ${moved.length ? `needs a person's ack: ${moved.join("; ").slice(0, 160)}` : "within the movement limits"}`);
        restore();
      }
      console.log(`  heartbeat on ${nightDay}, for information:`);
      const ageKeys = day => [...failures(run("src/check-refresh.mjs", "--age", `--now=${day}T19:23:00Z`).out)];
      for (const f of ageKeys(nightDay)) console.log("      " + f.slice(0, 200));
      const lowered = day => ageKeys(day).filter(f => f.includes("minSuccessfulSources"));
      step(`the lower source minimum raises no alert before ${after}, and one on it`, { ok: !lowered(nightDay).length && lowered(after).length === 1, out: `  - ${q([lowered(nightDay), lowered(after)])}` });
      suite("after the switch commit", "tests-after");
    }
  } finally {
    const linked = existsSync(dir) && existsSync(at("node_modules")) && lstatSync(at("node_modules")).isSymbolicLink();
    if (args.includes("--keep") || linked) console.log(`\nclone kept: ${dir}`);
    else rmSync(dir, { recursive: true, force: true });
  }
  console.log(problems.length ? `\n✗ ${problems.length} to fix: ${problems.join("; ")}` : "\n✓ the switch rehearsal passed");
  process.exitCode = problems.length ? 1 : 0;
}
