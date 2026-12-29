/* A video's own English captions for a local run, one video at a time, flattened to timestamped text.
   Usage: node src/fetch-captions.mjs <dir> <videoId> [<videoId> ...]
            writes <dir>/<videoId>.txt, a "[seconds] text" line for every 30 seconds, so a
            take can link to the moment. A json3 already in <dir> as <videoId>.en.json3 (an
            earlier try, or the browser lane's) is only flattened, never fetched again
          node src/fetch-captions.mjs --info <videoId> [<videoId> ...]
            prints length, live status and upload date. This endpoint answers even while
            captions are refused, so measure a video before spending a caption fetch on it

   Each video takes two requests: its track list, which answers even while captions are refused,
   then the one track pickTrack chose. On a video that YouTube has dubbed, the automatic track
   named "en" can be a dub's captions translated back into English (2026-12-28), so a translation
   is reported and never written as <videoId>.txt.

   Put the video you want most first: it is the day's probe. The first HTTP 4xx or bot check
   ends the run for good, because retries deepen the block (watch-creators, "Transport").
   Only an answer about the video itself (private, a premiere, no original captions) moves on.
   Local only: a GitHub runner meets the bot check on every request, so the nightly reads
   src/fetch-transcripts.mjs's captions instead. Never install or upgrade yt-dlp in a run.

   Exit 0: every video was answered. Exit 2: refused part way; what landed before it is
   kept, and the unread ones are named so that the run can queue those worth reading.
   Exit 1: bad usage, or no yt-dlp. */

import { readFile, writeFile, mkdir, access, rename, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { VALID_ID, readsTranslated } from "./fetch-transcripts.mjs";

const CLIENT = ["--no-update", "--ignore-no-formats-error", "--extractor-args", "youtube:player_client=android", "--skip-download"];
export const LIST_ARGS = [...CLIENT, "--dump-single-json"];
export const captionArgs = ({ flag, name }) => [...CLIENT, flag, "--sub-langs", name, "--sub-format", "json3",
  "--sleep-requests", "1.5", "--sleep-subtitles", "2", "-o", "%(id)s.%(ext)s"];
export const INFO_ARGS = [...CLIENT, "--print", "%(id)s | %(duration_string)s | %(live_status)s | %(upload_date)s | %(channel)s | %(title)s"];
const watchUrl = id => "https://www.youtube.com/watch?v=" + id;

/* Which track to read: the creator's own English subtitles, then "en-orig" (what YouTube heard in
   the English audio), then "en" if nothing translated it. Every dub adds its own entry to the "en"
   list, with `tlang=en` in the address, and yt-dlp downloads the last json3 in a list, so that is
   the entry judged here. Returns { flag, name }, { translatedFrom }, or null without any English. */
const OWN_FIRST = ["en", "en-US", "en-GB"];
export function pickTrack({ subtitles, automatic_captions: automatic } = {}) {
  const address = (tracks, name) => (Array.isArray(tracks?.[name]) ? tracks[name] : []).filter(f => f?.ext === "json3").at(-1)?.url;
  const original = url => url && !/[?&]tlang=/.test(url);
  const rank = name => (OWN_FIRST.indexOf(name) + 1) || OWN_FIRST.length + 1;
  const own = Object.keys(subtitles ?? {}).filter(name => /^en(?:-[\w-]+)?$/.test(name)).sort((a, b) => rank(a) - rank(b));
  for (const [flag, tracks, names] of [["--write-subs", subtitles, own], ["--write-auto-subs", automatic, ["en-orig", "en"]]]) {
    const name = names.find(n => original(address(tracks, n)));
    if (name) return { flag, name };
  }
  const translated = address(automatic, "en");
  return translated ? { translatedFrom: /[?&]lang=([\w-]+)/.exec(translated)?.[1] ?? "another language" } : null;
}

/* json3 events to text. An event holds words in `segs`; the "append" events between them
   hold only a line break. */
export function flattenCaptions(captions, every = 30) {
  const blocks = [];
  for (const event of captions.events ?? []) {
    const text = (event.segs ?? []).map(s => s.utf8 ?? "").join("").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const start = Math.floor((event.tStartMs ?? 0) / 1000), slot = Math.floor(start / every);
    if (blocks.at(-1)?.slot !== slot) blocks.push({ slot, start, words: [] });
    blocks.at(-1).words.push(text);
  }
  return blocks.map(b => `[${b.start}] ${b.words.join(" ")}\n`).join("");
}

/* What one yt-dlp run said. Only these lines count: its impersonation warning contains the
   word "errors", and a looser test once stopped a run whose caption had landed. */
const ABOUT_THE_VIDEO = /private video|video (?:is )?unavailable|has been removed|members[- ]only|join this channel|premieres in|live event will begin|age[- ]restricted|confirm your age/i;
export function readOutcome(output, landed) {
  const lines = String(output).split(/\r?\n/);
  const refused = lines.find(l => /HTTP Error 4\d\d/.test(l) || /not a bot/i.test(l));
  const error = lines.find(l => /^ERROR/.test(l));
  const stop = refused ?? (error && !ABOUT_THE_VIDEO.test(error) ? error : null);
  if (stop) return { status: landed ? "landed" : "refused", stop: stop.trim().slice(0, 200) };
  if (landed) return { status: "landed" };
  return { status: "none", why: (error ?? lines.find(l => /no subtitles|no automatic captions/i.test(l)) ?? "no English caption file was written").trim().slice(0, 200) };
}

/* A track list runs to half a megabyte for the video and as much again for each dub. */
const ytDlp = (args, cwd) => new Promise((resolve, reject) => {
  execFile("yt-dlp", args, { cwd, timeout: 180_000, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
    if (error?.code === "ENOENT") return reject(new Error("yt-dlp is not on this machine's PATH. Do not install it in a run: leave the videos for the browser lane"));
    resolve(`${stdout}\n${stderr}${error?.killed ? "\nERROR: no answer in 3 minutes" : ""}`);
  });
});

/* One video's captions into <dir>/<id>.en.json3, the name the flattening and the browser lane share. */
async function fetchTrack(dir, id, file, run) {
  const lines = (await run([...LIST_ARGS, watchUrl(id)], dir)).split(/\r?\n/);
  const list = lines.find(l => l.startsWith("{"));
  // The list holds the video's own title and description, so only the other lines can report a refusal.
  const said = readOutcome(lines.filter(l => l !== list).join("\n"), false);
  if (said.stop) return said;
  if (!list) return /^ERROR/.test(said.why) ? said : { status: "refused", stop: "yt-dlp gave no track list" };
  const track = pickTrack(JSON.parse(list));
  if (!track) return { status: "none", why: "YouTube lists no English track" };
  if (track.translatedFrom) return { status: "translated", why: `YouTube offers only a machine translation from "${track.translatedFrom}"` };
  const output = await run([...captionArgs(track), watchUrl(id)], dir);
  if (track.name !== "en") await rename(path.join(dir, `${id}.${track.name}.json3`), file).catch(error => { if (error.code !== "ENOENT") throw error; });
  return { ...readOutcome(output, await access(file).then(() => true, () => false)), track: track.name };
}

export async function fetchCaptions(dir, ids, { run = ytDlp, pause = 4000, log = console.log } = {}) {
  await mkdir(dir, { recursive: true });
  const results = [];
  for (const [i, id] of ids.entries()) {
    const file = path.join(dir, `${id}.en.json3`), saved = await access(file).then(() => true, () => false);
    if (!saved && results.some(r => r.fetched)) await new Promise(done => setTimeout(done, pause));
    let outcome = saved ? { status: "landed" } : await fetchTrack(dir, id, file, run);
    const captions = outcome.status === "landed" ? JSON.parse(await readFile(file, "utf8")) : null;
    // A file already here has no address to judge by, so its lines are judged instead.
    if (saved && readsTranslated((captions.events ?? []).map(e => (e.segs ?? []).map(s => s.utf8 ?? "").join("")))) {
      outcome = { status: "translated", why: `the lines of ${path.basename(file)} break like a machine translation` };
    }
    const result = { id, fetched: !saved, ...outcome }, textFile = path.join(dir, `${id}.txt`);
    if (outcome.status === "translated") await rm(textFile, { force: true }); // an earlier version may have written it
    if (outcome.status === "landed") {
      const text = flattenCaptions(captions);
      result.minutes = Math.ceil(Number(/\[(\d+)\][^\n]*\n$/.exec(text)?.[1] ?? 0) / 60);
      result.chars = text.length;
      await writeFile(textFile, text);
    }
    results.push(result);
    log(result.status === "landed" ? `✓ ${id}: ${result.chars} characters, about ${result.minutes} minutes (${saved ? "file already here" : "track " + result.track}) → ${textFile}`
      : result.status === "none" ? `- ${id}: no captions. ${result.why}`
      : result.status === "translated" ? `- ${id}: not the original English. ${result.why}. No text saved: write no read from it, and queue it if it is worth reading`
      : `✗ ${id}: refused`);
    if (outcome.stop) {
      const unread = ids.slice(outcome.status === "landed" ? i + 1 : i);
      log(`stopped for good, no retry: ${outcome.stop}`);
      if (unread.length) log(`still unread: ${unread.join(" ")}\nqueue the ones worth reading (videos.queue in the land-creators batch): the next run and the nightly read the queue, and nothing reads a name in the log`);
      return { results, stopped: true };
    }
  }
  return { results, stopped: false };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2), info = args[0] === "--info";
  const ids = args.slice(1);
  try {
    if (process.env.GITHUB_ACTIONS) throw new Error("not on a GitHub runner: YouTube refuses it. Use transcript-fetch/ (src/fetch-transcripts.mjs)");
    const bad = ids.filter(id => !VALID_ID.test(id));
    if (!ids.length || bad.length || (!info && VALID_ID.test(args[0]))) {
      throw new Error((bad.length ? `not a video id: ${bad.join(" ")}\n` : "") + "Usage: node src/fetch-captions.mjs <dir> <videoId>... | --info <videoId>...");
    }
    if (info) {
      for (const id of ids) {
        const output = await ytDlp([...INFO_ARGS, watchUrl(id)]);
        console.log(output.split(/\r?\n/).find(l => l.startsWith(id + " | ")) ?? `${id} | ${output.split(/\r?\n/).find(l => /^ERROR/.test(l))?.slice(0, 200) ?? "no answer"}`);
      }
    } else if ((await fetchCaptions(path.resolve(args[0]), ids)).stopped) process.exitCode = 2;
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
