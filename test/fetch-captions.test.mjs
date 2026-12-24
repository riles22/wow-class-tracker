import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { CAPTION_ARGS, fetchCaptions, flattenCaptions, readOutcome } from "../src/fetch-captions.mjs";

const json3 = { events: [{ tStartMs: 0, segs: [{ utf8: "hello" }, { utf8: " there" }] }, { tStartMs: 900, aAppend: 1, segs: [{ utf8: "\n" }] },
  { tStartMs: 29_000, segs: [{ utf8: "same block" }] }, { tStartMs: 95_500, segs: [{ utf8: "later" }] }, { tStartMs: 96_000 }] };
const [ONE, TWO, THREE] = ["aaaaaaaaaaa", "bbbbbbbbbbb", "ccccccccccc"];

test("captions flatten to one line per thirty seconds, each opening with the second to link to", () => {
  assert.equal(flattenCaptions(json3), "[0] hello there same block\n[95] later\n");
  assert.equal(flattenCaptions({}), "");
});

test("only a refusal stops the run: yt-dlp's own warnings and a video's own state do not", () => {
  assert.deepEqual(readOutcome("WARNING: the extractor is attempting impersonation; you may see errors\n", true), { status: "landed" });
  assert.equal(readOutcome("ERROR: [youtube] x: Private video", false).stop, undefined);
  assert.match(readOutcome("ERROR: [youtube] x: Premieres in 3 hours", false).why, /Premieres/);
  assert.match(readOutcome("There are no subtitles for the requested languages", false).why, /no subtitles/);
  assert.equal(readOutcome("WARNING: Unable to download: HTTP Error 429: Too Many Requests", false).status, "refused");
  assert.match(readOutcome("ERROR: Sign in to confirm you're not a bot", false).stop, /not a bot/);
  assert.match(readOutcome("ERROR: something new", false).stop, /something new/);
  assert.deepEqual(Object.keys(readOutcome("HTTP Error 429", true)), ["status", "stop"], "a caption that landed is kept, and the run still ends");
});

test("the first refusal ends the run, says to queue what stays unread, and a saved file is never fetched again", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "captions-")), asked = [], log = [];
  const run = async args => {
    const id = args.at(-1).slice(-11);
    asked.push(id);
    if (id !== TWO) return "ERROR: HTTP Error 429: Too Many Requests";
    await writeFile(path.join(dir, `${id}.en.json3`), JSON.stringify(json3));
    return "";
  };
  try {
    await writeFile(path.join(dir, `${ONE}.en.json3`), JSON.stringify(json3));
    const { results, stopped } = await fetchCaptions(dir, [ONE, TWO, THREE, "ddddddddddd"], { run, pause: 0, log: line => log.push(line) });
    assert.equal(stopped, true);
    assert.deepEqual(asked, [TWO, THREE]);
    assert.deepEqual(results.map(r => r.status), ["landed", "landed", "refused"]);
    assert.equal(await readFile(path.join(dir, `${TWO}.txt`), "utf8"), flattenCaptions(json3));
    assert.match(log.at(-1), /^still unread: ccccccccccc ddddddddddd\nqueue the ones worth reading/, "the refused video is unread too");
    const last = [], refusedAfterLanding = async args => (await run(args)) + "\nERROR: HTTP Error 429";
    await rm(path.join(dir, `${TWO}.en.json3`));
    assert.equal((await fetchCaptions(dir, [ONE, TWO], { run: refusedAfterLanding, pause: 0, log: line => last.push(line) })).stopped, true);
    assert.match(last.at(-1), /^stopped for good/, "every video landed, so there is nothing to queue");
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("the request asks for English auto-captions only, and never updates yt-dlp", () => {
  for (const flag of ["--no-update", "--skip-download", "--write-auto-subs", "--ignore-no-formats-error"]) assert.ok(CAPTION_ARGS.includes(flag), flag);
  assert.equal(CAPTION_ARGS[CAPTION_ARGS.indexOf("--sub-langs") + 1], "en");
});

test("the CLI refuses a GitHub runner, a missing folder and anything that is not a video id", () => {
  const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "fetch-captions.mjs");
  const run = (args, env = {}) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "", ...env } });
  assert.match(run(["dir", ONE], { GITHUB_ACTIONS: "true" }).stderr, /not on a GitHub runner/);
  for (const args of [[], ["dir"], [ONE, TWO], ["dir", "https://youtu.be/x"], ["--info"]]) {
    const r = run(args);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Usage/);
  }
});
