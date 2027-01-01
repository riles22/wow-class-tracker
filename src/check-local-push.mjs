/* npm run gates:local — the publish gates, for a push made from this machine
   (audit 2026-12-21, E7).

   The nightly's data goes through check-refresh.mjs before it is published. A local data
   run pushes straight to master and the deploy checks nothing, so the same edit that would
   stop a night went live from here. This runs the same gate functions, with the published
   limits, and exits 1 on any finding.

     npm run gates:local -- [--read=KEY,KEY …] [--approve=ID,ID …]

   · The comparison is with the newest origin/master commit this checkout holds, not HEAD, so
     it gives the same answer before and after the data commit. Nothing is fetched.
   · A partial run leaves data/run-manifest.json alone, so that file says what the NIGHTLY
     read. --read names the requirement keys (data/required-sources.json) this run read
     itself, and everything another requirement owns must equal the published copy. It is
     the claim a manifest row makes, no more: it approves nothing.
   · A full refresh rewrote the manifest. Then its own rows are checked as the nightly's are,
     and --read is refused.
   · --approve names findings by the id printed beside them. The id is a hash of the finding's
     text, so an approval fits the numbers a person was shown and nothing else. Only the
     findings the nightly lets a person waive can be approved (value moves, one list's churn,
     consensus movement), and a season label that advanced while few letters changed, which
     the nightly refuses outright. An agent never approves: a person reads the finding and
     names it.
   · The nightly's Gate 0 list holds here too (audit 2026-12-25): the contract, the scales, the
     owner's overrides, saved forecasts, season records, prediction ledgers and old history
     files stay as published, and data/sources.json changes only in its dates and season
     labels. What passes is what the project's own scripts write: the day's snapshot, and a new
     forecast freeze, season freeze or season archive that the script writes the same way
     again. A new source passes when it equals the entry prepared in src/tier-pages.mjs. A new,
     removed or rescoped creator is printed, not refused: a Discord scan may add one.
   · A new or changed PTR line is compared with Blizzard's post, as in the nightly, from the
     copy `node src/fetch-official-notes.mjs` saves in official-notes/ (never committed).

   Exit 0: nothing found, or every finding approved by name. 1: findings. 2: usage. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { loadData, repeatedKeyErrors, validateData } from "./validate.mjs";
import { buildPayload, snapshotStateOf } from "./render.mjs";
import { checkAnomaly, checkDegradedHold, checkKeptRecords, checkManifest, checkPublished, checkRowDrop, checkSeasonAdvance, checkSeasonRatchet, checkSourceChurn, checkValueMove } from "./check-refresh.mjs";
import { ARCHIVE, freezeSeason } from "./freeze-season.mjs";
import { freezeSeasonArchive } from "./freeze-season-archive.mjs";
import { PHASES } from "./normalize.mjs";
import { openPtrNoteSources } from "./official-notes.mjs";
import { checkPtrLines } from "./ptr-note-numbers.mjs";
import * as tierPages from "./tier-pages.mjs";

/* Read only by a local run, so the nightly's contract has no row for it (local-run skill,
   browser lane step 9). It owns the Warcraft Logs PTR rows and, with the other Warcraft
   Logs requirements, that source's registry pages. */
const LOCAL_ONLY = [{ key: "wcl-ptr-testing", date: { type: "metrics", source: "warcraftlogs", namePattern: "PTR" } }];

const APPROVABLE = new Set(["value-move", "churn", "movement", "season-advance"]);
const idOf = (gate, text) => `${gate}-${createHash("sha256").update(text).digest("hex").slice(0, 8)}`;

/* What the nightly's Gate 0 (.github/workflows/nightly.yml) lets no run change, and the only
   fields it lets a run change in the two registries. test/gate-commands.test.mjs reads the
   same lists out of the workflow and fails when they differ. */
export const LOCKED = ["data/community-overrides.json", "data/required-sources.json", "data/scales.json", ARCHIVE,
  "data/forecasts/", "data/season-archive/", "data/predictions/", "data/ptr-writeups/"];
export const OPEN_FIELDS = { "data/sources.json": ["snapshot", "published", "seasonVerified"], "data/community.json": ["latest", "verifiedDate"] };
const without = (value, keys) => JSON.parse(JSON.stringify(value, (key, v) => (keys.includes(key) ? undefined : v)));
const REVIEWED = "Restore the published copy; a real change goes through a reviewed pull request";

/* data/sources.json against the published registry. `prepared` holds the registry entries of
   sources that reviewed code is ready to take in. */
export function registryProblems(sources, published, prepared = tierPages.preparedSources ?? []) {
  const plain = s => without(s, OPEN_FIELDS["data/sources.json"]), problems = [];
  for (const old of published) {
    const now = sources.find(s => s.id === old.id);
    if (!now) { problems.push(`source "${old.id}" was removed from data/sources.json. ${REVIEWED}`); continue; }
    const [a, b] = [old, now].map(plain), fields = Object.keys({ ...a, ...b }).filter(k => !isDeepStrictEqual(a[k], b[k]));
    if (fields.length) problems.push(`source "${old.id}" changed in data/sources.json beyond its dates and season labels (${fields.join(", ")}). ${REVIEWED}`);
  }
  const added = sources.filter(s => !published.some(old => old.id === s.id));
  for (const s of added) if (!prepared.some(p => isDeepStrictEqual(plain(p), plain(s)))) {
    problems.push(`source "${s.id}" is new in data/sources.json and equals no entry prepared in src/tier-pages.mjs. Register it exactly as prepared, or through a reviewed pull request`);
  }
  const order = sources.filter(s => !added.includes(s)).map(s => s.id);
  if (!problems.length && !isDeepStrictEqual(order, published.map(s => s.id))) problems.push(`data/sources.json lists its sources in another order, or one of them twice. ${REVIEWED}`);
  return problems;
}

/* Who is registered, compared with the published copy, as lines for a person to read. */
export function creatorChanges(community, published) {
  const skip = [...OPEN_FIELDS["data/community.json"], "creators", "generalCreators", "classes"], lines = [];
  const people = c => new Map([...(c.classes ?? []).flatMap(k => (k.creators ?? []).map(p => [`${p.name} (${k.class})`, p])),
    ...(c.generalCreators ?? []).map(p => [`${p.name} (general)`, p])]);
  const changed = (a, b) => Object.keys({ ...a, ...b }).filter(k => !skip.includes(k) && !isDeepStrictEqual(a[k], b[k]));
  const scope = p => p.specs?.join(", ") ?? "the whole class", was = people(published), is = people(community);
  for (const [who, p] of is) {
    const old = was.get(who), fields = old ? changed(old, p) : [];
    if (!old) lines.push(`added: ${who}, ${scope(p)}, ${p.url ?? "no link"}`);
    if (fields.includes("specs")) lines.push(`rescoped: ${who}, ${scope(old)} → ${scope(p)}`);
    const other = fields.filter(k => k !== "specs");
    if (other.length) lines.push(`edited: ${who} (${other.join(", ")})`);
  }
  for (const who of was.keys()) if (!is.has(who)) lines.push(`removed: ${who}`);
  // The rest of the file: each class's own fields (its Discord link), then the top level.
  for (const [name, a, b] of [...(community.classes ?? []).map(k => [k.class, (published.classes ?? []).find(o => o.class === k.class) ?? {}, k]), ["the file", published, community]]) {
    const fields = changed(a, b);
    if (fields.length) lines.push(`edited: ${name} itself (${fields.join(", ")})`);
  }
  return lines;
}

/* The files under data/ that differ from the published commit and may not, or may only as one
   of the project's own scripts writes them. A record is checked by running its script again. */
export async function lockedProblems({ root, git, base, now }) {
  const list = (...args) => git(...args, "--", "data").split("\n").filter(Boolean), problems = [];
  const read = async (dir, file) => JSON.parse(await readFile(path.join(dir, file), "utf8"));
  const untracked = list("ls-files", "--others", "--exclude-standard");
  const uncommitted = [...untracked, ...list("diff", "--name-only", "HEAD")];
  const changes = [...list("diff", "--name-status", "--no-renames", base).map(line => line.split("\t")), ...untracked.map(file => ["A", file])];

  /* Does the script still write this record? `again` returns [saved, written now] pairs. */
  const record = async (file, script, again) => {
    try {
      if ((await again()).every(([saved, made]) => isDeepStrictEqual(saved, made))) return;
      problems.push(`${file} is not what \`${script}\` writes from the published record and this checkout's data. Restore it, run the script again, and push before the data changes`);
    } catch (error) { problems.push(`${file} could not be checked against \`${script}\`: ${/Error: (.*)/.exec(error.stderr)?.[1] ?? error.message}`); }
  };
  for (const [status, file] of changes) {
    const how = { A: "added", D: "deleted" }[status] ?? "changed";
    if (file.startsWith("data/history/")) {
      const day = /^data\/history\/(\d{4}-\d{2}-\d{2})\.json$/.exec(file)?.[1];
      // The day's own snapshot is written over all day. It is dated in UTC, and a run may cross midnight.
      const at = Date.parse(uncommitted.includes(file) ? now : git("log", "-1", "--format=%cI", `${base}..HEAD`, "--", file).trim() || now);
      // The report card grades the snapshot a freeze was declared in, so that one stays as it was saved.
      if (status === "M" && JSON.parse(git("show", `${base}:${file}`)).frozen) problems.push(`${file} holds the forecast that was saved to be graded, and it was changed. Restore the published copy`);
      else if (status === "D" || ![0, 3600000].some(ms => new Date(at - ms).toISOString().slice(0, 10) === day)) {
        problems.push(`${file} was ${how}. Only the day's own snapshot may be written. Restore the published copy; \`node src/snapshot.mjs\` writes today's`);
      }
      continue;
    }
    if (!LOCKED.some(p => (p.endsWith("/") ? file.startsWith(p) : file === p))) {
      if (status === "A") problems.push(`${file} is a new file under data/. A new data file goes through a reviewed pull request`);
      continue;
    }
    const frozen = status === "A" && /^data\/forecasts\/frozen-(\d{4}-\d{2}-\d{2})\.json$/.exec(file)?.[1];
    const season = status === "A" && /^data\/season-archive\/(\w+)\.json$/.exec(file)?.[1];
    if (file === ARCHIVE && status !== "D") {
      await record(file, "node src/freeze-season.mjs", async () => {
        const saved = await read(root, file), from = status === "A" ? {} : JSON.parse(git("show", `${base}:${file}`));
        const { added, archive } = await freezeSeason(root, { from });
        // The day the freeze ran is the one thing a second run cannot repeat.
        const live = PHASES.liveSeason;
        for (const { source, bracket } of added) archive[live][source][bracket].frozenAt = saved[live]?.[source]?.[bracket]?.frozenAt;
        return [[saved, archive]];
      });
    } else if (season) {
      const dir = await mkdtemp(path.join(tmpdir(), "gates-local-"));
      await record(file, `node src/freeze-season-archive.mjs --season ${season}`, async () => {
        const { archive } = await freezeSeasonArchive(root, { season, out: path.join(dir, "archive.json") });
        return [[await read(root, file), archive].map(a => without(a, ["frozenAt", "gitSha"]))];
      });
      await rm(dir, { recursive: true, force: true });
    } else if (frozen) {
      const dir = await mkdtemp(path.join(tmpdir(), "gates-local-")), history = `data/history/${frozen}.json`;
      await record(file, "node src/snapshot.mjs --frozen", async () => {
        await cp(path.join(root, "data"), path.join(dir, "data"), { recursive: true });
        for (const f of [file, history]) await rm(path.join(dir, f), { force: true });
        // In its own process, so git's complaint about the copy stays out of this report.
        const code = `import(${JSON.stringify(pathToFileURL(path.join(root, "src/snapshot.mjs")).href)}).then(m => m.snapshot(${JSON.stringify(dir)}, "${frozen}", { frozen: true, refreeze: true }))`;
        execFileSync(process.execPath, ["-e", code], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
        return Promise.all([file, history].map(async f => (await Promise.all([read(root, f), read(dir, f)])).map(a => without(a, ["gitSha", "dataSha256"]))));
      });
      await rm(dir, { recursive: true, force: true });
    } else problems.push(`${file} was ${how}, which no data run may do. ${REVIEWED}`);
  }
  return problems;
}

/* Findings for one working tree against the published one. `read` is null on a full refresh. */
export function localFindings({ config, manifest, data, stored, published, read, now, evidence = null, pageEvidence = null, ptrEvidence = null, locked = [] }) {
  const findings = [], add = (gate, errors) => { for (const text of errors) findings.push({ id: idOf(gate, text), gate, text }); };
  const contract = read ? { ...config, minSuccessfulSources: null, requirements: [...config.requirements, ...LOCAL_ONLY] } : config;
  // What a partial run can say honestly about each requirement: read here, or not read.
  const rows = !read ? manifest : { run: now.slice(0, 10), startedAt: now, summary: "partial local run",
    sources: contract.requirements.map(({ key }) => ({ source: key, previousAsOf: null, newAsOf: null,
      result: read.includes(key) ? "partial" : "skipped", detail: "local run" })) };
  add("data", validateData(data, { fullRoster: true }));
  add("locked", locked);
  add("registry", registryProblems(stored.sources, published.sources));
  // With a partial run's rows this reports only the row floors; on a full refresh, everything.
  add("manifest", checkManifest(contract, rows, data, now, evidence).errors);
  add("rows", checkRowDrop(contract, data, published.data).errors);
  add("page-date", checkPublished(contract, data, published.sources, pageEvidence, now).errors);
  add("season-label", checkSeasonRatchet(data, published.sources).errors);
  add("season-advance", checkSeasonAdvance(data, published.data, published.sources).errors);
  add("kept", checkKeptRecords(data, published.data).errors);
  const lines = checkPtrLines({ ptrBuilds: data.ptrBuilds, baseBuilds: published.data.ptrBuilds, notes: ptrEvidence?.ptrNotes, specs: data.specs, sources: openPtrNoteSources() });
  add("ptr-line", lines.errors.map(text => `${text.replace("; leave the build for the next run", "")}. ${ptrEvidence?.checkedAt ? `Blizzard's posts were last read here at ${ptrEvidence.checkedAt}` : "No Blizzard post is saved here"}; \`node src/fetch-official-notes.mjs\` saves them as they are now`));
  // The hold's message speaks of manifest rows, which a partial run does not have.
  add("unread-source", checkDegradedHold(contract, rows, stored, published.data, published.sources).errors.map(text => !read ? text
    : text.replaceAll('" skipped in the manifest', '" not read by this run').replace("record the row as success or partial with what it read", "name it in --read")));
  add("value-move", checkValueMove(contract, data, published.data).errors);
  const churn = checkSourceChurn(contract, data, published.data, published.sources);
  add("churn", churn.errors);
  add("movement", checkAnomaly(snapshotStateOf(buildPayload(data).specs), published.snapshot.specs, data.scales.consensus.bands, contract.anomaly).errors);
  return { findings, churn: churn.pairs, notes: lines.warnings };
}

export function parseArgs(args) {
  const lists = { "--read": null, "--approve": [] };
  for (const arg of args) {
    const [, name, value] = /^(--read|--approve)=(.+)$/.exec(arg) ?? [];
    if (!name) throw new Error(`cannot read "${arg}"`);
    lists[name] = [...(lists[name] ?? []), ...value.split(/[\s,]+/).filter(Boolean)];
  }
  return { read: lists["--read"], approve: lists["--approve"] };
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  const local = async file => JSON.parse(await readFile(path.join(root, file), "utf8"));
  const fail = (code, message) => { console.error(message); process.exitCode = code; };

  let options;
  try { options = parseArgs(process.argv.slice(2)); }
  catch (error) { return fail(2, `gates:local: ${error.message}\nUsage: npm run gates:local -- [--read=KEY,KEY] [--approve=ID,ID]`); }

  // Without the published copy there is nothing to compare with, so this never passes quietly.
  let base, published, config, publishedManifest;
  try {
    base = git("merge-base", "HEAD", "refs/remotes/origin/master").trim();
    const committed = file => JSON.parse(git("show", `${base}:${file}`));
    const newest = git("ls-tree", "--name-only", `${base}:data/history`).split("\n").filter(f => f.endsWith(".json")).sort().at(-1);
    published = { data: { specs: committed("data/specs.json"), creatorTakes: committed("data/creator-takes.json"), creatorPredictions: committed("data/creator-predictions.json"), knownBugs: committed("data/known-bugs.json"), ptrBuilds: committed("data/ptr-builds.json") },
      sources: committed("data/sources.json"), community: committed("data/community.json"), snapshot: committed(`data/history/${newest}`) };
    // The published limits, so an edit to the contract in this checkout cannot loosen them.
    config = committed("data/required-sources.json");
    publishedManifest = committed("data/run-manifest.json");
  } catch (error) { return fail(1, `✗ gates:local cannot read the published copy (origin/master): ${String(error.stderr || error.message).trim()}`); }

  const manifest = await local("data/run-manifest.json").catch(() => null);
  const full = manifest?.startedAt !== publishedManifest.startedAt;
  const keys = [...config.requirements, ...LOCAL_ONLY].map(r => r.key);
  const unknown = (options.read ?? []).filter(key => !keys.includes(key));
  if (unknown.length) return fail(2, `gates:local: --read names ${unknown.join(", ")}, not a requirement key. Keys: ${keys.join(", ")}`);
  if (full && options.read) return fail(2, "gates:local: this run rewrote data/run-manifest.json, so its rows say what was read; leave --read out");
  const read = full ? null : options.read ?? [];

  const data = await loadData(root);
  // buildPayload adds computed fields to these objects; the hold compares them as stored.
  const stored = structuredClone({ specs: data.specs, sources: data.sources });
  const receipt = file => (full ? local(file).catch(() => null) : null);
  const [evidence, pageEvidence, ptrEvidence] = await Promise.all([receipt("wcl-fetch/evidence.json"), receipt("published-evidence/evidence.json"),
    local("official-notes/evidence.json").catch(() => null)]);
  const now = new Date().toISOString(), locked = await lockedProblems({ root, git, base, now });
  const { findings, churn, notes } = localFindings({ config, manifest, data, stored, published, read, now, evidence, pageEvidence, ptrEvidence, locked });
  for (const text of await repeatedKeyErrors(root)) findings.unshift({ id: idOf("data", text), gate: "data", text });
  if (!full && JSON.stringify(manifest) !== JSON.stringify(publishedManifest)) {
    const text = "data/run-manifest.json was edited without a new startedAt. A partial run leaves it alone; a full refresh rewrites all of it";
    findings.push({ id: idOf("manifest", text), gate: "manifest", text });
  }

  console.log(`gates:local against ${base.slice(0, 7)}, the published master this checkout holds`);
  console.log(full ? "  full refresh: this run's own manifest rows are checked"
    : `  partial run: read here: ${read.join(", ") || "nothing"}; everything else must equal the published copy`);
  console.log(`  checked: data validation, ${full ? "manifest rows, " : ""}row floors, row drops, pages' own dates, season labels, unread sources, value moves, each list's churn, consensus movement, `
    + "the nightly's locked files, the source registry, new PTR lines against Blizzard's posts, removed opinions and bugs, playstyles, tier-set text");
  console.log(`  letters changed: ${churn.map(p => `${p.pair} ${p.changed} (${p.twoStep} two-step)`).join(", ") || "none"}`);
  console.log(`  NOT checked: ${full ? "" : "success claims and the minimum of successful sources (a partial run has no manifest of its own), "}the nightly's sealed collector receipts `
    + "(Warcraft Logs, Murlok, Mythicstats, page dates, live hotfix notes), edits outside data/, and whether a letter, an opinion or a new creator is right");
  for (const line of creatorChanges(data.community, published.community)) console.log(`  creator ${line}`);
  for (const note of notes) console.log(`  note: ${note}`);
  if (git("status", "--porcelain", "--", "data").trim()) console.log("  note: data/ has uncommitted changes. They were checked, but only what is committed is pushed");

  const approved = findings.filter(f => APPROVABLE.has(f.gate) && options.approve.includes(f.id));
  const open = findings.filter(f => !approved.includes(f));
  for (const f of approved) console.log(`  approved by name: [${f.id}] ${f.text}`);
  for (const id of options.approve) if (!findings.some(f => f.id === id)) console.log(`  note: --approve names ${id}, which is not a finding of this run`);
  if (!open.length) return console.log(`✓ gates:local passed${approved.length ? ` with ${approved.length} finding(s) approved by name; put them in the commit message` : ""}`);
  console.error(`✗ gates:local: ${open.length} finding(s). Do not push:`);
  for (const f of open) console.error(`  - [${f.id}]${APPROVABLE.has(f.gate) ? "" : " (cannot be approved)"} ${f.text}`);
  if (open.some(f => APPROVABLE.has(f.gate))) console.error("A person may approve a finding after reading it, by adding --approve=<id>. An agent never does.");
  if (open.some(f => !APPROVABLE.has(f.gate))) console.error("A finding that cannot be approved is fixed or restored, or corrected in a reviewed pull request.");
  process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
