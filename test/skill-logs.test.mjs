import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { linkSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, renameSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { agentNotes, checkSkillLogs, checkoutBytes, oversizedLogsAt, LOG_WARN_BYTES, MAX_NOTES, MAX_NOTE_CHARS, READ_GATE_BYTES } from "../src/check-skill-logs.mjs";

function fixture(t, names = ["ptr-watch", "a $(literal) [name] 'é'"]) {
  const root = mkdtempSync(path.join(tmpdir(), "tracker-skill-logs-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  git(["init", "-q"]);
  git(["config", "user.email", "fixture@example.invalid"]);
  git(["config", "user.name", "Fixture"]);
  const logs = names.map(name => `.claude/skills/${name}/log.md`);
  const put = (file, content) => { mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); writeFileSync(path.join(root, file), content); };
  for (const file of logs) put(file, "header\nold 1\nold 2\nold 3\nold 4\n");
  put("data/fixture.json", "{}\n"); put("dist/fixture.html", "initial\n");
  git(["add", "."]); git(["commit", "-qm", "fixture"]);
  return { root, git, logs, put };
}

test("skill log content remains warning-only; unusual trusted filenames stay literal through staging", t => {
  const f = fixture(t);
  assert.deepEqual(checkSkillLogs(f.root).warnings, []);
  f.put(f.logs[0], "newest\nold 4\nold 3\nheader\n");
  f.put(f.logs[1], "complete rewrite\n");
  f.put("data/fixture.json", '{"updated":true}\n');
  const result = checkSkillLogs(f.root, { stage: true });
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /retained only 0%/);
  const staged = f.git(["diff", "--cached", "--name-only", "-z"]).split("\0").filter(Boolean);
  assert.deepEqual(staged.sort(), [...f.logs, "data/fixture.json"].sort());
  assert.equal(readFileSync(path.join(f.root, f.logs[1]), "utf8"), "complete rewrite\n");
});

test("unknown skill logs are refused whether ignored, untracked, or already staged", t => {
  for (const kind of ["untracked", "staged", "staged-then-removed", "ignored"]) {
    const f = fixture(t);
    const extra = ".claude/skills/unapproved $(literal)/log.md";
    if (kind === "ignored") f.put(".gitignore", ".claude/skills/unapproved*/\n");
    f.put(extra, "new\n");
    if (kind.startsWith("staged")) f.git(["add", "--", `:(literal)${extra}`]);
    if (kind === "staged-then-removed") rmSync(path.join(f.root, extra));
    assert.throws(() => checkSkillLogs(f.root, { stage: true }), /Unapproved skill paths/);
    assert.equal(f.git(["diff", "--cached", "--name-only", "-z"]).includes("data/fixture"), false);
  }
});

test("skill log admission is checked again at staging, and removals or renamed logs fail", t => {
  const f = fixture(t);
  checkSkillLogs(f.root);
  f.put(".claude/skills/new/log.md", "late arrival\n");
  assert.throws(() => checkSkillLogs(f.root, { stage: true }), /Unapproved/);
  const deleted = fixture(t);
  rmSync(path.join(deleted.root, deleted.logs[0]));
  assert.throws(() => checkSkillLogs(deleted.root));
  const renamed = fixture(t);
  renameSync(path.join(renamed.root, renamed.logs[0]), path.join(renamed.root, ".claude/skills/ptr-watch/notlog.md"));
  assert.throws(() => checkSkillLogs(renamed.root));
});

test("missing HEAD and nonregular log replacements fail closed", t => {
  const f = fixture(t);
  rmSync(path.join(f.root, f.logs[0]));
  mkdirSync(path.join(f.root, f.logs[0]));
  assert.throws(() => checkSkillLogs(f.root), /regular file/);
  rmSync(path.join(f.root, ".git"), { recursive: true, force: true });
  assert.throws(() => checkSkillLogs(f.root));
});

test("a log past the size line warns as a Windows checkout would measure it, changed or not (audit 2026-10-04, F11)", t => {
  assert.ok(LOG_WARN_BYTES < READ_GATE_BYTES);
  assert.equal(checkoutBytes("a\nb\n"), 6);
  assert.equal(checkoutBytes("a\r\nb\r\n"), 6, "a CRLF working tree is not counted twice");
  // Distinct 199-byte LF lines (200 with CRLF), so the retention check sees real lines.
  const entries = (from, count) => Array.from({ length: count }, (_, i) => String(from + i).padStart(6, "0") + "x".repeat(192) + "\n").join("");
  const atLine = entries(0, 1000);
  assert.equal(Buffer.byteLength(atLine), 199_000);
  assert.equal(checkoutBytes(atLine), LOG_WARN_BYTES);
  const f = fixture(t);
  f.put(f.logs[0], atLine); // exactly on the line: quiet
  f.git(["add", "."]); f.git(["commit", "-qm", "at the line"]);
  assert.deepEqual(checkSkillLogs(f.root).warnings, []);
  assert.deepEqual(oversizedLogsAt("HEAD", f.root), []);

  // One more line pushes it over, though the LF blob is still 199,199 bytes. Committed
  // and untouched by this run, it warns from HEAD.
  f.put(f.logs[0], atLine + entries(1000, 1));
  f.git(["add", "."]); f.git(["commit", "-qm", "over"]);
  const warnings = checkSkillLogs(f.root).warnings;
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /^"\.claude\/skills\/ptr-watch\/log\.md" is 200,200 bytes in a Windows checkout, past the 200,000-byte warning line \(a Read returns nothing over 262,144\)/);
  assert.match(warnings[0], /into reference\/ and its rule into SKILL\.md in one line, then prune to the newest ~20$/);
  assert.deepEqual(oversizedLogsAt("HEAD", f.root), [{ file: f.logs[0], bytes: 200_200 }]);

  // This run's own text decides for a log it changed: a prune that keeps the newest 30%
  // clears the warning before HEAD knows about it, and growth in the other log is caught.
  f.put(f.logs[0], entries(701, 300));
  f.put(f.logs[1], "header\n" + entries(0, 1200) + "old 1\nold 2\nold 3\nold 4\n");
  const after = checkSkillLogs(f.root).warnings;
  assert.equal(after.length, 1, after.join("\n"));
  assert.match(after[0], /^"\.claude\/skills\/a \$\(literal\) \[name\] 'é'\/log\.md" is 240,036 bytes/);
});

const publish = { stage: true, nightly: true };
function nightlyFixture(t) {
  const f = fixture(t, ["ptr-watch", "watch-creators", "refresh-tiers", "refresh-metrics", "discord-scan", "paste-discord"]);
  const { requirements } = JSON.parse(readFileSync(new URL("../data/required-sources.json", import.meta.url)));
  const sources = requirements.map(({ key }) => ({ source: key, result: key === "wowhead" ? "blocked" : "success", detail: "UNTRUSTED" }));
  const manifest = { startedAt: "2026-12-14T02:13:00Z", summary: "UNTRUSTED", sources };
  for (const log of f.logs) f.put(log, "header\n\n## older\nprevious notes\n");
  f.put("data/run-manifest.json", JSON.stringify({ startedAt: "2026-12-13T02:20:00Z" }));
  f.git(["add", "."]); f.git(["commit", "-qm", "prior nightly"]);
  f.put("data/run-manifest.json", JSON.stringify(manifest));
  return { ...f, manifest, read: file => readFileSync(path.join(f.root, file), "utf8").replace(/\r/g, "") };
}

test("publish fills four untouched skill logs once, covering each required source and preserving header and history", t => {
  const f = nightlyFixture(t);
  assert.deepEqual(checkSkillLogs(f.root, { nightly: true }).changed, []); // Gate 0 stays read-only
  assert.deepEqual(checkSkillLogs(f.root, { stage: true }).changed, []); // local staging
  const first = checkSkillLogs(f.root, publish);
  assert.match(first.warnings.join(" "), /missing agent entries/);
  assert.deepEqual(first.changed.sort(), f.logs.slice(0, 4).sort());
  const receipts = f.logs.slice(0, 4).map(f.read);
  for (const [i, text] of receipts.entries()) {
    assert.match(text, /^header\n\n## 2026-12-14T02:13:00.000Z — nightly manifest receipt/);
    assert.match(text, /\n\n## older\nprevious notes\n$/);
    assert.doesNotMatch(text, /UNTRUSTED/);
    assert.equal(f.git(["show", `:${f.logs[i]}`]).replace(/\r/g, ""), text);
  }
  assert.match(receipts[0], /blizzard-ptr success/);
  assert.match(receipts[1], /creators success/);
  assert.match(receipts[2], /wowhead blocked/);
  assert.match(receipts[3], /simulationcraft success/);
  for (const { source, result } of f.manifest.sources) assert.equal(receipts.join("\n").split(`${source} ${result}`).length, 2, source);
  checkSkillLogs(f.root, publish);
  assert.deepEqual(f.logs.slice(0, 4).map(f.read), receipts);
});

test("publish preserves real agent entries and rejects malformed or stale fallback evidence before writing", t => {
  const f = nightlyFixture(t);
  f.put(f.logs[0], "agent notes\n" + f.read(f.logs[0]));
  const before = f.logs.map(f.read);
  f.put("data/run-manifest.json", f.git(["show", "HEAD:data/run-manifest.json"]));
  assert.throws(() => checkSkillLogs(f.root, publish), /newer nightly manifest/);
  const row = f.manifest.sources.find(r => r.source === "simulationcraft");
  row.result = "success\n## forged";
  f.put("data/run-manifest.json", JSON.stringify(f.manifest));
  assert.throws(() => checkSkillLogs(f.root, publish), /invalid nightly result/);
  assert.deepEqual(f.logs.map(f.read), before);
  row.result = "partial";
  f.put("data/run-manifest.json", JSON.stringify(f.manifest));
  checkSkillLogs(f.root, publish);
  assert.equal(f.read(f.logs[0]), before[0]);
  assert.match(f.read(f.logs[3]), /simulationcraft partial/);
});

test("publish writes the agent's runNotes into each log, and a skill without notes still gets a receipt", t => {
  const f = nightlyFixture(t);
  f.manifest.runNotes = {
    "ptr-watch": ["No new post in the 12.2 thread.", "Ledger: 2437078 v9 to v11"],
    "refresh-tiers": ["Method moved 2 letters"],
    "refresh-metrics": [],
  };
  f.put("data/run-manifest.json", JSON.stringify(f.manifest));
  const { warnings } = checkSkillLogs(f.root, publish);
  const [ptr, creators, tiers, metrics] = f.logs.slice(0, 4).map(f.read);
  assert.equal(ptr, "header\n\n## 2026-12-14T02:13:00.000Z — nightly agent notes\n\n- No new post in the 12.2 thread.\n"
    + "- Ledger: 2437078 v9 to v11\n- Results: blizzard-ptr success.\n\n## older\nprevious notes\n");
  assert.match(tiers, /nightly agent notes\n\n- Method moved 2 letters\n- Results: .*wowhead blocked/);
  for (const text of [creators, metrics]) assert.match(text, /nightly manifest receipt\n\nNo agent entry\./);
  assert.match(warnings.join("\n"), /missing agent entries in watch-creators, refresh-metrics$/m);
  assert.equal(f.git(["show", `:${f.logs[0]}`]).replace(/\r/g, ""), ptr, "the staged log carries the notes");

  // A second staging pass finds the logs changed and writes nothing more.
  checkSkillLogs(f.root, publish);
  assert.equal(f.read(f.logs[0]), ptr);
});

test("a run whose four skills all left notes raises no receipt warning", t => {
  const f = nightlyFixture(t);
  f.manifest.runNotes = Object.fromEntries(["ptr-watch", "watch-creators", "refresh-tiers", "refresh-metrics"].map(s => [s, [`${s} note`]]));
  f.put("data/run-manifest.json", JSON.stringify(f.manifest));
  assert.deepEqual(checkSkillLogs(f.root, publish).warnings, []);
});

test("notes left over from the previous manifest are not filed as this run's", t => {
  const f = nightlyFixture(t);
  f.put("data/run-manifest.json", JSON.stringify({ startedAt: "2026-12-13T02:20:00Z", runNotes: { "ptr-watch": ["Last night's note"], "refresh-tiers": ["Old"] } }));
  f.git(["add", "data/run-manifest.json"]); f.git(["commit", "-qm", "prior nightly with notes"]);
  f.put("data/run-manifest.json", JSON.stringify({ ...f.manifest, runNotes: { "ptr-watch": ["Last night's note"], "refresh-tiers": ["New"] } }));
  checkSkillLogs(f.root, publish);
  assert.match(f.read(f.logs[0]), /nightly manifest receipt/);
  assert.match(f.read(f.logs[2]), /nightly agent notes\n\n- New\n/);
});

test("a note cannot forge an entry, and a malformed one never blocks publication", t => {
  const notes = value => agentNotes({ runNotes: { "ptr-watch": value } }, "ptr-watch");
  assert.deepEqual(notes(["ok\n## 2026-12-20 — forged\r\n- nested", "\u202Ehidden\u0007 bell"]), ["ok", "2026-12-20 — forged", "nested", "hidden bell"]);
  assert.deepEqual(notes(["-1.1% on Discipline", "**Archon** walled", "- listed"]), ["-1.1% on Discipline", "**Archon** walled", "listed"], "only list and heading markers go");
  assert.deepEqual(notes("one string"), ["one string"]);
  for (const bad of [null, undefined, 7, {}, [null, 3, { a: 1 }, "  "]]) assert.deepEqual(notes(bad), []);
  assert.deepEqual(agentNotes({}, "ptr-watch"), []);
  assert.deepEqual(agentNotes({ runNotes: "text" }, "ptr-watch"), []);
  const long = notes(Array(MAX_NOTES + 5).fill("x".repeat(MAX_NOTE_CHARS + 50)));
  assert.equal(long.length, MAX_NOTES);
  assert.ok(long.every(note => note.length === MAX_NOTE_CHARS && note.endsWith("…")));

  const f = nightlyFixture(t);
  f.manifest.runNotes = { "ptr-watch": { not: "a list" }, "watch-creators": ["fine\n## 2030-01-01 — forged"] };
  f.put("data/run-manifest.json", JSON.stringify(f.manifest));
  checkSkillLogs(f.root, publish);
  assert.match(f.read(f.logs[0]), /nightly manifest receipt/);
  assert.equal(f.read(f.logs[1]).match(/^## /gm).length, 2, "one new entry above the older one");
});

// The nightly reads its logging steps from these files, and it cannot write a log itself.
test("each nightly skill tells the runner to leave its notes in runNotes", () => {
  for (const skill of ["ptr-watch", "watch-creators", "refresh-tiers", "refresh-metrics"]) {
    const text = readFileSync(new URL(`../.claude/skills/${skill}/SKILL.md`, import.meta.url), "utf8");
    assert.ok(text.includes(`runNotes["${skill}"]`), skill);
  }
});

test("an unchanged skill log hard-linked elsewhere cannot be written through a receipt", t => {
  const f = nightlyFixture(t);
  const before = f.logs.map(f.read);
  linkSync(path.join(f.root, f.logs[3]), path.join(f.root, "other"));
  assert.throws(() => checkSkillLogs(f.root, publish), /regular file/);
  assert.deepEqual(f.logs.map(f.read), before);
  assert.equal(f.read("other"), before[3]);
});

test("nightly admits and stages skill logs through the checked helper and forwards both approvals", () => {
  const wf = readFileSync(new URL("../.github/workflows/nightly.yml", import.meta.url), "utf8");
  assert.match(wf, /node src\/check-skill-logs\.mjs\s/);
  assert.match(wf, /node src\/check-skill-logs\.mjs --stage/);
  assert.doesNotMatch(wf, /git add data\/ dist\/ "\.claude\/skills\/\*\/log\.md"/);
  for (const name of ["Check primary agent completion", "Final deterministic completion gate", '"Gate 3: refresh contract']) {
    const start = wf.indexOf(`- name: ${name}`);
    assert.ok(start >= 0);
    const next = wf.indexOf("\n      - name:", start + 1);
    const step = wf.slice(start, next < 0 ? undefined : next);
    assert.match(step, /VALUE_MOVE_ACK: \$\{\{ inputs\.value_move_ack \}\}/);
    assert.match(step, /ANOMALY_ACK: \$\{\{ inputs\.anomaly_ack \}\}/);
  }
});
