import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { refreshClocks, digestMarker, digestWindow, digestThreads, digestTitle } from "../src/refresh-history.mjs";
import { digestMarkdown } from "../src/digest.mjs";

const head = "a".repeat(40), missed = "b".repeat(40), delivered = "c".repeat(40);
const local = "d".repeat(40), rollout = "e".repeat(40);
const time = "2026-12-12T07:00:00-08:00";
const line = (sha, subject) => [sha, time, subject].join("\t");
const full = sha => line(sha, "Nightly refresh 2026-12-12: no updates");
const desktop = line(local, "Local run 2026-12-12: nine rating moves @example");
const receipt = sha => ({ user: { login: "github-actions[bot]", type: "Bot" },
  created_at: time, updated_at: time, body: digestMarker(sha) + "\n\nChanges" });

function history(...args) {
  if (args[0] === "rev-parse") return head;
  if (args[0] === "show") {
    assert.equal(args[1], head + ":data/run-manifest.json");
    return JSON.stringify({ startedAt: "2026-12-12T03:00:00Z" });
  }
  assert.ok(args.includes("--first-parent"));
  const file = args.at(-1), range = args.at(-3);
  if (file === "src/refresh-history.mjs") return rollout;
  if (file === "data/run-manifest.json") {
    // A full local run rewrote the manifest too. Only the nightly advances this clock.
    if (range === "HEAD") return [desktop, full(head)].join("\n");
    if (range === rollout) return full(delivered);
    return [full(missed), full(delivered)].join("\n");
  }
  if (file === "data/sources.json") return [full(head), desktop].join("\n");
  assert.equal(file, "data/");
  return range === delivered + "..HEAD" ? [full(head), full(missed), desktop].join("\n") : "";
}

test("desktop and nightly commit dates remain separate when both touch the same files", () => {
  assert.deepEqual(refreshClocks(history), { desktopAt: time, nightlyManifest: { startedAt: "2026-12-12T03:00:00Z" } });
  assert.deepEqual(refreshClocks(() => ""), { desktopAt: null, nightlyManifest: null });
});

test("the last delivered digest must match an unedited bot receipt and branch history", () => {
  const falseReceipt = receipt(missed);
  const daily = digestWindow([receipt(delivered), receipt(local), receipt(head),
    { ...falseReceipt, user: { login: "someone", type: "Bot" } },
    { ...falseReceipt, updated_at: "2026-12-14T00:00:00Z" },
    { ...falseReceipt, body: "Status\n" + falseReceipt.body }], history);
  assert.equal(daily.base, delivered);
  assert.equal(daily.bootstrap, false);
  assert.deepEqual(daily.locals.map(c => c.sha), [local]);
  assert.equal(digestWindow([receipt(missed), receipt(delivered)], history).base, missed);
  assert.throws(() => digestWindow([], () => { throw new Error("history unavailable"); }), /history unavailable/);
});

test("thread rotation keeps prior receipts and ignores unrelated issues and pull requests", () => {
  const closed = { number: 15, title: digestTitle, state: "closed", user: { login: "owner" } };
  const active = { ...closed, number: 102, state: "open", user: { login: "github-actions[bot]", type: "Bot" } };
  const pages = [[active, { ...active, number: 103, title: digestTitle + " (copy)" },
    { ...active, number: 104, user: { login: "someone" } }, { ...active, number: 105, pull_request: {} }],
    [closed, { ...closed, number: 90, state: "open" }]];
  const threads = digestThreads(pages, "owner");
  assert.deepEqual(threads.map(t => t.number), [102, 90, 15]);
  assert.equal(threads.find(t => t.state === "open").number, 102);
  const comments = threads.flatMap(t => t.number === 15 ? [receipt(missed)] : []);
  assert.equal(digestWindow(comments, history).base, missed, "retain the last delivery when a new issue is empty");
  assert.deepEqual(digestThreads([[closed]], "owner"), [{ number: 15, state: "closed" }]);
  assert.throws(() => digestThreads([[{ ...closed, number: "15\n16" }]], "owner"), /Invalid/);
  assert.throws(() => digestThreads([], "owner"), /incomplete/);
});

test("failed first delivery retains the rollout baseline, and a quiet nightly reports desktop changes", () => {
  const daily = digestWindow([], history);
  assert.equal(daily.base, delivered);
  assert.equal(daily.bootstrap, true);
  const sample = tier => ({ specs: [{ class: "Priest", spec: "Discipline", consensus: { mplus: { tier } } }] });
  const body = digestMarkdown({ daily, oldPayload: sample("C"), newPayload: sample("B"), manifest: { summary: "no updates" } });
  assert.ok(body.startsWith(digestMarker(head) + "\n"));
  // The marker stays the first line; what a person must do is the first line anybody sees, and hashes come last (2026-12-25).
  assert.match(body, /^<!--[^\n]+-->\n\n\*\*Needs you: nothing\.\*\*\n\n> no updates\n/);
  assert.match(body, /no updates[\s\S]+consensus M\+ C → B[\s\S]+Desktop updates\*\* \(commits [0-9a-f]{7} → [0-9a-f]{7}\)[\s\S]+nine rating moves/);
  assert.match(body, /consensus M\+ C → B/);
  assert.doesNotMatch(body, /Quiet run|@example/);
});

test("the digest checkpoints a successful comment only, and both jobs have publication history", () => {
  const workflow = name => readFileSync(new URL("../.github/workflows/" + name + ".yml", import.meta.url), "utf8");
  const nightly = workflow("nightly");
  const post = nightly.slice(nightly.indexOf("- name: Post run digest"), nightly.indexOf("- name: Report a failed publish"));
  assert.match(post, /!cancelled\(\) && steps\.commit\.outputs\.pushed == 'true'/);
  assert.ok(post.includes('gh issue create --title "' + digestTitle + '"'));
  assert.match(post, /gh api --paginate --slurp .*issues\?state=all[\s\S]+node src\/refresh-history\.mjs/);
  assert.match(post, /while read -r issue state[\s\S]+gh api --paginate .*issues\/\$issue\/comments[\s\S]+>> .*digest-receipts.ndjson[\s\S]+done < .*digest-threads.txt/);
  assert.ok(post.indexOf("node src/digest.mjs --daily") < post.indexOf("gh issue create"));
  assert.match(post, /set -euo pipefail[\s\S]+gh api --paginate[\s\S]+node src\/digest\.mjs --daily[\s\S]+gh issue comment/);
  assert.match(nightly.slice(nightly.indexOf("\n  publish:")), /fetch-depth: 0/);
  assert.match(workflow("freshness"), /fetch-depth: 0/);
});
