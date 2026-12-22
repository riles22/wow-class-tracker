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
     consensus movement). An agent never approves: a person reads the finding and names it.

   Exit 0: nothing found, or every finding approved by name. 1: findings. 2: usage. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadData, repeatedKeyErrors, validateData } from "./validate.mjs";
import { buildPayload, snapshotStateOf } from "./render.mjs";
import { checkAnomaly, checkDegradedHold, checkManifest, checkPublished, checkRowDrop, checkSeasonRatchet, checkSourceChurn, checkValueMove } from "./check-refresh.mjs";

/* Read only by a local run, so the nightly's contract has no row for it (local-run skill,
   browser lane step 9). It owns the Warcraft Logs PTR rows and, with the other Warcraft
   Logs requirements, that source's registry pages. */
const LOCAL_ONLY = [{ key: "wcl-ptr-testing", date: { type: "metrics", source: "warcraftlogs", namePattern: "PTR" } }];

const APPROVABLE = new Set(["value-move", "churn", "movement"]);
const idOf = (gate, text) => `${gate}-${createHash("sha256").update(text).digest("hex").slice(0, 8)}`;

/* Findings for one working tree against the published one. `read` is null on a full refresh. */
export function localFindings({ config, manifest, data, stored, published, read, now, evidence = null, pageEvidence = null }) {
  const findings = [], add = (gate, errors) => { for (const text of errors) findings.push({ id: idOf(gate, text), gate, text }); };
  const contract = read ? { ...config, minSuccessfulSources: null, requirements: [...config.requirements, ...LOCAL_ONLY] } : config;
  // What a partial run can say honestly about each requirement: read here, or not read.
  const rows = !read ? manifest : { run: now.slice(0, 10), startedAt: now, summary: "partial local run",
    sources: contract.requirements.map(({ key }) => ({ source: key, previousAsOf: null, newAsOf: null,
      result: read.includes(key) ? "partial" : "skipped", detail: "local run" })) };
  add("data", validateData(data, { fullRoster: true }));
  // With a partial run's rows this reports only the row floors; on a full refresh, everything.
  add("manifest", checkManifest(contract, rows, data, now, evidence).errors);
  add("rows", checkRowDrop(contract, data, published.data).errors);
  add("page-date", checkPublished(contract, data, published.sources, pageEvidence, now).errors);
  add("season-label", checkSeasonRatchet(data, published.sources).errors);
  // The hold's message speaks of manifest rows, which a partial run does not have.
  add("unread-source", checkDegradedHold(contract, rows, stored, published.data, published.sources).errors.map(text => !read ? text
    : text.replaceAll('" skipped in the manifest', '" not read by this run').replace("record the row as success or partial with what it read", "name it in --read")));
  add("value-move", checkValueMove(contract, data, published.data).errors);
  const churn = checkSourceChurn(contract, data, published.data, published.sources);
  add("churn", churn.errors);
  add("movement", checkAnomaly(snapshotStateOf(buildPayload(data).specs), published.snapshot.specs, data.scales.consensus.bands, contract.anomaly).errors);
  return { findings, churn: churn.pairs };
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
    published = { data: { specs: committed("data/specs.json") }, sources: committed("data/sources.json"), snapshot: committed(`data/history/${newest}`) };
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
  const [evidence, pageEvidence] = await Promise.all([receipt("wcl-fetch/evidence.json"), receipt("published-evidence/evidence.json")]);
  const { findings, churn } = localFindings({ config, manifest, data, stored, published, read, now: new Date().toISOString(), evidence, pageEvidence });
  for (const text of await repeatedKeyErrors(root)) findings.unshift({ id: idOf("data", text), gate: "data", text });
  if (!full && JSON.stringify(manifest) !== JSON.stringify(publishedManifest)) {
    const text = "data/run-manifest.json was edited without a new startedAt. A partial run leaves it alone; a full refresh rewrites all of it";
    findings.push({ id: idOf("manifest", text), gate: "manifest", text });
  }

  console.log(`gates:local against ${base.slice(0, 7)}, the published master this checkout holds`);
  console.log(full ? "  full refresh: this run's own manifest rows are checked"
    : `  partial run: read here: ${read.join(", ") || "nothing"}; everything else must equal the published copy`);
  console.log(`  checked: data validation, ${full ? "manifest rows, " : ""}row floors, row drops, pages' own dates, season labels, unread sources, value moves, each list's churn, consensus movement`);
  console.log(`  letters changed: ${churn.map(p => `${p.pair} ${p.changed} (${p.twoStep} two-step)`).join(", ") || "none"}`);
  console.log(`  NOT checked: ${full ? "" : "success claims and the minimum of successful sources (a partial run has no manifest of its own), "}the nightly's sealed collector receipts `
    + "(Warcraft Logs, Murlok, Mythicstats, page dates, forum posts) and its list of files a run may not touch");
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
