import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { evidenceTargets } from "../src/fetch-published.mjs";
import { RECEIPT_FILES, packReceipts, installReceipts } from "../src/collector-receipts.mjs";
import { buildPayload, PHASES, snapshotStateOf } from "../src/render.mjs";
import { loadData } from "../src/validate.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const nightly = readFileSync(join(repo, ".github/workflows/nightly.yml"), "utf8").replaceAll("\r\n", "\n");
const step = name => {
  const start = nightly.indexOf("      - name: " + name);
  assert.notEqual(start, -1, name);
  return nightly.slice(start).split(/\n      - /)[0];
};
const script = name => step(name).split("        run: |\n")[1].split("\n\n      #")[0].replace(/^          /gm, "");
const hasBash = spawnSync("bash", ["-c", "printf ok"], { encoding: "utf8" }).stdout === "ok";

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), "wow-publication-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("the refresh runner exercises socat inside Bubblewrap before either agent can start", () => {
  const preflight = step("Install and verify Bubblewrap");
  assert.match(preflight, /install -y --no-install-recommends bubblewrap socat/);
  assert.match(preflight, /bwrap --ro-bind \/ \/ --unshare-pid -- \/usr\/bin\/true/);
  assert.match(preflight, /profile tracker-bwrap \/usr\/bin\/bwrap flags=\(unconfined\) \{\s+userns,\s+\}/);
  assert.match(preflight, /! command -v bwrap >\/dev\/null \|\| ! command -v socat >\/dev\/null/);
  assert.match(preflight, /set -euo pipefail/);
  assert.match(preflight.trimEnd(), /bwrap --ro-bind \/ \/ --unshare-pid -- \/usr\/bin\/socat -u STDIN STDOUT \| grep -Fx ready$/);
  assert.doesNotMatch(preflight, /continue-on-error|\|\| true|sysctl/);
  if (hasBash) {
    const parsed = spawnSync("bash", ["-n"], { input: script("Install and verify Bubblewrap"), encoding: "utf8" });
    assert.equal(parsed.status, 0, parsed.stderr);
  }
  const refresh = nightly.split("\n  refresh:\n")[1].split("\n  publish:\n")[0];
  assert.ok(refresh.includes(preflight));
  for (const name of ["Primary full refresh", "Recovery pass"]) {
    assert.ok(refresh.indexOf(preflight) < refresh.indexOf(step(name)));
  }
});

test("both agents scrub their subprocess environment and publish only step outcomes and an outline as diagnostics", () => {
  for (const name of ["Primary full refresh", "Recovery pass"]) {
    const action = step(name);
    assert.match(action, /CLAUDE_CODE_SUBPROCESS_ENV_SCRUB: "1"/);
    assert.match(action, /--permission-mode default\s+--allowedTools "Read,Glob,Grep,Write,Edit,Bash,WebFetch,WebSearch"/);
    assert.match(action, /--disallowedTools "Agent,Task"/);
    assert.doesNotMatch(action, /bypassPermissions|dangerously-skip-permissions/);
    assert.match(action, /show_full_output: "false"/);
    assert.match(action, /display_report: "false"/);
  }
  const refresh = nightly.split("\n  refresh:\n")[1].split("\n  publish:\n")[0];
  assert.doesNotMatch(refresh, /agent-transcripts|claude-execution-output|agent-primary\.json|execution_file|tail -c/);
  // Two uploads: the refresh output, and the outline that src/agent-outline.mjs makes from the
  // agents' session files. The script runs from HEAD, and only its own output file leaves.
  assert.equal(refresh.match(/uses: actions\/upload-artifact@/g)?.length, 2);
  assert.match(refresh, /name: nightly-refresh/);
  assert.deepEqual(script("Outline the agent passes").trim().split("\n").map(line => line.trim()), [
    'git show HEAD:src/agent-outline.mjs > "$RUNNER_TEMP/agent-outline.mjs"',
    'node "$RUNNER_TEMP/agent-outline.mjs" "$HOME/.claude/projects" "$RUNNER_TEMP/nightly-outline.txt"',
  ]);
  const upload = step("Upload the agent outline");
  assert.match(upload, /name: nightly-outline\s+retention-days: 7\s+if-no-files-found: ignore\s+path: \$\{\{ runner\.temp \}\}\/nightly-outline\.txt\n\n/);
  assert.equal(refresh.match(/\.claude\/projects/g)?.length, 1);
  const report = step("Summarize refresh outcomes");
  assert.match(report, /if: always\(\)/);
  assert.deepEqual([...report.matchAll(/\$\{\{ (.*?) \}\}/g)].map(m => m[1]),
    ["primary_agent", "primary_check", "recovery_agent", "final_check"].map(id => "steps." + id + ".outcome"));
});

test("the refresh summary script rejects unexpected text", { skip: !hasBash && "bash unavailable" }, t => {
  const cwd = scratch(t);
  const result = spawnSync("bash", ["-e", "-s"], { cwd, encoding: "utf8", input: script("Summarize refresh outcomes"),
    env: { ...process.env, GITHUB_STEP_SUMMARY: "summary", PRIMARY: "failure", PRIMARY_CHECK: "skipped",
      RECOVERY: "success", FINAL_CHECK: "failure\nprivate test text" } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, "");
  assert.equal(readFileSync(join(cwd, "summary"), "utf8"),
    "### Refresh outcomes\n\n- Primary agent — failure\n- Primary check — skipped\n- Recovery agent — success\n- Final check — unavailable\n");
});

test("the publish gate uses the strict CLI and rejects direct override edits before applying them", () => {
  assert.match(script('"Gate 3:'), /^node src\/check-refresh\.mjs --manifest --publication$/m);
  const gate = script('"Gate 0:');
  const check = gate.indexOf("git diff --quiet HEAD -- data/community-overrides.json");
  assert.ok(check >= 0 && check < gate.indexOf("node src/apply-community-overrides.mjs"));
});

test("an inert edit to the owner overrides fails the actual Gate 0 check", { skip: !hasBash && "bash unavailable" }, t => {
  const root = scratch(t);
  const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
  mkdirSync(join(root, "data"));
  const file = join(root, "data/community-overrides.json");
  writeFileSync(file, '{"creators":[]}');
  git("init", "-q");
  git("add", "data");
  commit(git);
  const run = () => spawnSync("bash", ["-e", "-s"], { cwd: root, encoding: "utf8",
    input: script('"Gate 0:').split("node src/apply-community-overrides.mjs")[0] });
  assert.equal(run().status, 0);
  writeFileSync(file, '{"creators":[],"ignored":true}');
  const refused = run();
  assert.equal(refused.status, 1);
  assert.match(refused.stdout, /community-overrides\.json/);
});

const commit = git => git("-c", "user.email=test@example.invalid", "-c", "user.name=Fixture", "commit", "-qm", "fixture", "--no-gpg-sign");

test("publication CLI needs all receipts and HEAD baselines, local mode can run without them", async t => {
  // Exercise the actual command in an independent checkout. The fixture keeps the real
  // roster, with an identical movement baseline and explicitly degraded upstream reads.
  const root = scratch(t);
  const git = (...args) => execFileSync("git", args, { cwd: root, stdio: "pipe" });
  const put = (file, value) => writeFileSync(join(root, file), JSON.stringify(value));
  const get = file => JSON.parse(readFileSync(join(root, file), "utf8"));
  const cli = (strict = true) => {
    const env = { ...process.env };
    delete env.PUBLISHED_EVIDENCE;
    delete env.WCL_EVIDENCE;
    return spawnSync(process.execPath, ["src/check-refresh.mjs", "--manifest", ...(strict ? ["--publication"] : [])],
      { cwd: root, env, encoding: "utf8" });
  };
  const blocked = (...messages) => {
    const r = cli();
    assert.equal(r.status, 1, r.stderr + r.stdout);
    for (const message of messages) assert.ok(r.stderr.includes(message), r.stderr);
    assert.doesNotMatch(r.stdout, /check-refresh manifest passed/);
  };
  cpSync(join(repo, "src"), join(root, "src"), { recursive: true });
  cpSync(join(repo, "data"), join(root, "data"), { recursive: true,
    filter: file => file !== join(repo, "data/history") });
  const config = get("data/required-sources.json");
  config.minSuccessfulSources = 0;
  put("data/required-sources.json", config);
  const attemptedAt = new Date().toISOString(), day = attemptedAt.slice(0, 10);
  put("data/run-manifest.json", { run: day, startedAt: attemptedAt, summary: "test",
    sources: config.requirements.map(({ key }) => ({ source: key, result: "partial", detail: "fixture",
      previousAsOf: null, newAsOf: null })) });
  git("init", "-q");
  const local = cli(false);
  assert.equal(local.status, 0, local.stderr);
  assert.match(local.stdout, /no history snapshot/);
  assert.match(local.stdout, /no HEAD baseline/);
  blocked("HEAD:data/specs.json", "HEAD:data/sources.json",
    "HEAD:data/history", "wcl-fetch/evidence.json", "published-evidence/evidence.json");

  const data = await loadData(root);
  const specs = snapshotStateOf(buildPayload(data).specs);
  const latest = "data/history/" + day + ".json";
  mkdirSync(join(root, "data/history"));
  put(latest, { date: day, specs });
  git("add", "data/specs.json", "data/sources.json", "data/history");
  commit(git);
  blocked("HEAD:data/creator-takes.json", "HEAD:data/ptr-builds.json");
  git("add", "data/creator-takes.json", "data/ptr-builds.json");
  commit(git);
  const wclPath = "wcl-fetch/evidence.json", pagePath = "published-evidence/evidence.json";
  const wcl = { schemaVersion: 2, liveSeason: PHASES.liveSeason, attemptedAt, verdict: "network-failed", landed: {} };
  const pages = evidenceTargets(config, data.sources).targets.map(t => ({ ...t, resolved: null, note: "unreachable" }));
  assert.ok(pages.length > 0);
  // Follow the publish job's actual handoff. It must restore both receipts without
  // installing captions or overwriting the updated canonical data.
  const collector = scratch(t), bundle = scratch(t);
  const context = { repository: "owner/tracker", runId: "1", runAttempt: "1", commitSha: "a".repeat(40) };
  for (const name of RECEIPT_FILES) {
    if (name === "transcript-fetch/handoff.json") continue;
    const file = join(collector, name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(name === wclPath ? wcl : name === pagePath ? { attemptedAt, pages } : {}));
  }
  const { manifestSha256 } = packReceipts({ root: collector, bundle, context, key: "ab".repeat(32) });
  installReceipts({ root, bundle, context, manifestSha256 });
  assert.equal(existsSync(join(root, "transcript-fetch")), false);
  const ok = cli();
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /published evidence: .* unresolved/);
  assert.doesNotMatch(ok.stdout, /cross-check skipped/);
  writeFileSync(join(root, wclPath), "{");
  put(pagePath, { attemptedAt, pages: pages.slice(1) });
  blocked(wclPath, pagePath);
  put(wclPath, wcl);
  put(pagePath, { attemptedAt, pages });
  rmSync(join(root, latest));
  blocked("HEAD:data/history");
  put(latest, { date: day, specs });
  for (const file of ["specs", "sources"]) {
    const name = "data/" + file + ".json";
    const before = get(name);
    put(name, {});
    git("add", name);
    put(name, before);
  }
  commit(git);
  blocked("HEAD:data/specs.json", "HEAD:data/sources.json");
});
