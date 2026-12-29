import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { LIST_ARGS, captionArgs, fetchCaptions, flattenCaptions, pickTrack, readOutcome } from "../src/fetch-captions.mjs";

const json3 = { events: [{ tStartMs: 0, segs: [{ utf8: "hello" }, { utf8: " there" }] }, { tStartMs: 900, aAppend: 1, segs: [{ utf8: "\n" }] },
  { tStartMs: 29_000, segs: [{ utf8: "same block" }] }, { tStartMs: 95_500, segs: [{ utf8: "later" }] }, { tStartMs: 96_000 }] };
const [ONE, TWO, THREE] = ["aaaaaaaaaaa", "bbbbbbbbbbb", "ccccccccccc"];

/* Made-up track lists in yt-dlp's shape: under each name, one entry per format for every caption
   track that can give that language. A dub's track gives "en" through `tlang`. */
const track = (lang, extra = "") => ["json3", "vtt"].map(ext => ({ ext, url: `https://www.youtube.com/api/timedtext?v=x&kind=asr&lang=${lang}&fmt=${ext}${extra}` }));
const ENGLISH = { "en-orig": track("en"), en: track("en") };
const DUBBED = { "en-orig": track("en"), "ar-orig": track("ar"), ar: track("ar"), en: [...track("en"), ...track("ar", "&tlang=en")] };
const ONLY_DUBS = { "bn-orig": track("bn"), en: [...track("ar", "&tlang=en"), ...track("bn", "&tlang=en")] };

/* yt-dlp, made up: a track list for one request, a caption file or a refusal for the other. */
const fakeYtDlp = (dir, asked, { lists = {}, refuse = [], say = "" } = {}) => async args => {
  const id = args.at(-1).slice(-11);
  if (args.includes("--dump-single-json")) {
    const list = lists[id] ?? { automatic_captions: ENGLISH };
    return typeof list === "string" ? list : "WARNING: you may see errors\n" + JSON.stringify({ id, subtitles: {}, ...list }) + "\n";
  }
  const name = args[args.indexOf("--sub-langs") + 1];
  asked.push(`${id} ${name}`);
  if (refuse.includes(id)) return "ERROR: HTTP Error 429: Too Many Requests";
  await writeFile(path.join(dir, `${id}.${name}.json3`), JSON.stringify(json3));
  return say;
};
const inFolder = async work => {
  const dir = await mkdtemp(path.join(tmpdir(), "captions-"));
  try { await work(dir); } finally { await rm(dir, { recursive: true, force: true }); }
};

test("the track is the creator's own English, then the original automatic one, never a translation", () => {
  const auto = "--write-auto-subs", own = "--write-subs";
  assert.deepEqual(pickTrack({ subtitles: {}, automatic_captions: ENGLISH }), { flag: auto, name: "en-orig" });
  assert.deepEqual(pickTrack({ subtitles: {}, automatic_captions: DUBBED }), { flag: auto, name: "en-orig" }, "a dub stands last under en");
  assert.deepEqual(pickTrack({ subtitles: { en: track("en") }, automatic_captions: DUBBED }), { flag: own, name: "en" });
  assert.deepEqual(pickTrack({ subtitles: { "en-x7_Qa": track("en"), "en-GB": track("en-GB"), de: track("de") }, automatic_captions: ENGLISH }), { flag: own, name: "en-GB" });
  assert.deepEqual(pickTrack({ subtitles: { live_chat: [{ ext: "json" }], de: track("de") }, automatic_captions: ENGLISH }), { flag: auto, name: "en-orig" });
  assert.deepEqual(pickTrack({ subtitles: { en: track("de", "&tlang=en") }, automatic_captions: ENGLISH }), { flag: auto, name: "en-orig" });
  assert.deepEqual(pickTrack({ automatic_captions: { en: track("en") } }), { flag: auto, name: "en" }, "en without tlang is the original");
  assert.deepEqual(pickTrack({ automatic_captions: { en: [...track("en"), ...track("ar", "&tlang=en")] } }), { translatedFrom: "ar" }, "yt-dlp takes the last json3, so that one decides");
  assert.deepEqual(pickTrack({ automatic_captions: { en: [...track("ar", "&tlang=en"), ...track("en")] } }), { flag: auto, name: "en" }, "a translation elsewhere in the list does not spoil it");
  assert.deepEqual(pickTrack({ automatic_captions: ONLY_DUBS }), { translatedFrom: "bn" });
  for (const none of [{}, undefined, { subtitles: null, automatic_captions: null }, { automatic_captions: { de: track("de"), english: track("en") } },
    { automatic_captions: { "en-orig": [{ ext: "vtt", url: "https://www.youtube.com/api/timedtext?lang=en" }] } }]) assert.equal(pickTrack(none), null);
});

test("a dubbed video is read from its original track, under the file name everything else expects", () => inFolder(async dir => {
  const asked = [], log = [];
  const run = fakeYtDlp(dir, asked, { lists: { [ONE]: { automatic_captions: DUBBED }, [TWO]: { subtitles: { "en-US": track("en-US") }, automatic_captions: DUBBED } } });
  const { results, stopped } = await fetchCaptions(dir, [ONE, TWO], { run, pause: 0, log: line => log.push(line) });
  assert.equal(stopped, false);
  assert.deepEqual(asked, [`${ONE} en-orig`, `${TWO} en-US`]);
  assert.deepEqual(results.map(r => [r.status, r.track]), [["landed", "en-orig"], ["landed", "en-US"]]);
  assert.deepEqual((await readdir(dir)).sort(), [`${ONE}.en.json3`, `${ONE}.txt`, `${TWO}.en.json3`, `${TWO}.txt`]);
  assert.match(log[0], /track en-orig/);
}));

test("a video with only a translation costs no caption request, saves nothing and says so", () => inFolder(async dir => {
  const asked = [], log = [];
  const run = fakeYtDlp(dir, asked, { lists: { [ONE]: { automatic_captions: ONLY_DUBS }, [TWO]: { automatic_captions: {} } } });
  const { results, stopped } = await fetchCaptions(dir, [ONE, TWO, THREE], { run, pause: 0, log: line => log.push(line) });
  assert.equal(stopped, false);
  assert.deepEqual(results.map(r => r.status), ["translated", "none", "landed"]);
  assert.deepEqual(asked, [`${THREE} en-orig`]);
  assert.match(log[0], /not the original English\. YouTube offers only a machine translation from "bn"\. No text saved/);
  assert.match(log[1], /no captions\. YouTube lists no English track/);
  assert.deepEqual((await readdir(dir)).sort(), [`${THREE}.en.json3`, `${THREE}.txt`]);
}));

test("a saved file whose lines break like a translation is not flattened", () => inFolder(async dir => {
  const line = (utf8, i) => ({ tStartMs: i * 3000, segs: [{ utf8 }] }), log = [];
  const translated = { events: Array.from({ length: 100 }, (_, i) => line(i % 20 ? "a clear statement about" : ", which is strong", i)) };
  await writeFile(path.join(dir, `${ONE}.en.json3`), JSON.stringify(translated));
  await writeFile(path.join(dir, `${ONE}.txt`), "[0] what the script made of it before it knew\n");
  const { results, stopped } = await fetchCaptions(dir, [ONE], { run: () => assert.fail("a saved file is never fetched again"), pause: 0, log: l => log.push(l) });
  assert.equal(stopped, false);
  assert.equal(results[0].status, "translated");
  assert.match(log[0], /break like a machine translation/);
  assert.deepEqual(await readdir(dir), [`${ONE}.en.json3`], "text from an earlier run goes too");
}));

test("a refused track list ends the run too, and the video's own words cannot", () => inFolder(async dir => {
  const run = lists => fakeYtDlp(dir, [], { lists });
  const go = lists => fetchCaptions(dir, [ONE, TWO], { run: run(lists), pause: 0, log: () => {} });
  for (const said of ["ERROR: Sign in to confirm you're not a bot", "WARNING: HTTP Error 429: Too Many Requests", ""]) {
    const { results, stopped } = await go({ [ONE]: said });
    assert.equal(stopped, true, said || "no list and no reason");
    assert.deepEqual(results.map(r => r.status), ["refused"]);
  }
  const { results, stopped } = await go({ [ONE]: "ERROR: [youtube] x: Private video", [TWO]: { description: "I am not a bot. HTTP Error 429.", automatic_captions: ENGLISH } });
  assert.equal(stopped, false);
  assert.deepEqual(results.map(r => r.status), ["none", "landed"]);
}));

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

test("the first refusal ends the run, says to queue what stays unread, and a saved file is never fetched again", () => inFolder(async dir => {
  const asked = [], log = [];
  await writeFile(path.join(dir, `${ONE}.en.json3`), JSON.stringify(json3));
  const { results, stopped } = await fetchCaptions(dir, [ONE, TWO, THREE, "ddddddddddd"], { run: fakeYtDlp(dir, asked, { refuse: [THREE] }), pause: 0, log: line => log.push(line) });
  assert.equal(stopped, true);
  assert.deepEqual(asked, [`${TWO} en-orig`, `${THREE} en-orig`]);
  assert.deepEqual(results.map(r => r.status), ["landed", "landed", "refused"]);
  assert.equal(await readFile(path.join(dir, `${TWO}.txt`), "utf8"), flattenCaptions(json3));
  assert.match(log.at(-1), /^still unread: ccccccccccc ddddddddddd\nqueue the ones worth reading/, "the refused video is unread too");
  const last = [];
  await rm(path.join(dir, `${TWO}.en.json3`));
  assert.equal((await fetchCaptions(dir, [ONE, TWO], { run: fakeYtDlp(dir, [], { say: "ERROR: HTTP Error 429" }), pause: 0, log: line => last.push(line) })).stopped, true);
  assert.match(last.at(-1), /^stopped for good/, "every video landed, so there is nothing to queue");
}));

test("each request names one kind of track in one language, and never updates yt-dlp", () => {
  const caption = captionArgs({ flag: "--write-auto-subs", name: "en-orig" });
  for (const args of [LIST_ARGS, caption]) for (const flag of ["--no-update", "--skip-download", "--ignore-no-formats-error"]) assert.ok(args.includes(flag), flag);
  assert.equal(caption[caption.indexOf("--sub-langs") + 1], "en-orig");
  assert.ok(!caption.includes("--write-subs"));
  assert.ok(!LIST_ARGS.some(flag => /^--write/.test(flag)), "the track list is no caption traffic");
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
