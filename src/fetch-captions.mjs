/* YouTube auto-captions for a local run, one video at a time, flattened to timestamped text.
   Usage: node src/fetch-captions.mjs <dir> <videoId> [<videoId> ...]
            writes <dir>/<videoId>.txt, a "[seconds] text" line for every 30 seconds, so a
            take can link to the moment. A json3 already in <dir> as <videoId>.en.json3 (an
            earlier try, or the browser lane's) is only flattened, never fetched again
          node src/fetch-captions.mjs --info <videoId> [<videoId> ...]
            prints length, live status and upload date. This endpoint answers even while
            captions are refused, so measure a video before spending a caption fetch on it

   Put the video you want most first: it is the day's probe. The first HTTP 4xx or bot check
   ends the run for good, because retries deepen the block (watch-creators, "Transport").
   Only an error about the video itself (private, a premiere, no captions) moves on.
   Local only: a GitHub runner meets the bot check on every request, so the nightly reads
   src/fetch-transcripts.mjs's captions instead. Never install or upgrade yt-dlp in a run.

   Exit 0: every video was answered. Exit 2: refused part way; what landed before it is
   kept, and the unread ones are named so that the run can queue those worth reading.
   Exit 1: bad usage, or no yt-dlp. */

import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { VALID_ID } from "./fetch-transcripts.mjs";

const CLIENT = ["--no-update", "--ignore-no-formats-error", "--extractor-args", "youtube:player_client=android", "--skip-download"];
export const CAPTION_ARGS = [...CLIENT, "--write-auto-subs", "--sub-langs", "en", "--sub-format", "json3",
  "--sleep-requests", "1.5", "--sleep-subtitles", "2", "-o", "%(id)s.%(ext)s"];
export const INFO_ARGS = [...CLIENT, "--print", "%(id)s | %(duration_string)s | %(live_status)s | %(upload_date)s | %(channel)s | %(title)s"];
const watchUrl = id => "https://www.youtube.com/watch?v=" + id;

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

const ytDlp = (args, cwd) => new Promise((resolve, reject) => {
  execFile("yt-dlp", args, { cwd, timeout: 180_000, maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
    if (error?.code === "ENOENT") return reject(new Error("yt-dlp is not on this machine's PATH. Do not install it in a run: leave the videos for the browser lane"));
    resolve(`${stdout}\n${stderr}${error?.killed ? "\nERROR: no answer in 3 minutes" : ""}`);
  });
});

export async function fetchCaptions(dir, ids, { run = ytDlp, pause = 4000, log = console.log } = {}) {
  await mkdir(dir, { recursive: true });
  const results = [];
  for (const [i, id] of ids.entries()) {
    const file = path.join(dir, `${id}.en.json3`), exists = () => access(file).then(() => true, () => false);
    const saved = await exists();
    if (!saved && results.some(r => r.fetched)) await new Promise(done => setTimeout(done, pause));
    const outcome = saved ? { status: "landed" } : readOutcome(await run([...CAPTION_ARGS, watchUrl(id)], dir), await exists());
    const result = { id, fetched: !saved, ...outcome };
    if (outcome.status === "landed") {
      const text = flattenCaptions(JSON.parse(await readFile(file, "utf8")));
      result.minutes = Math.ceil(Number(/\[(\d+)\][^\n]*\n$/.exec(text)?.[1] ?? 0) / 60);
      result.chars = text.length;
      await writeFile(path.join(dir, `${id}.txt`), text);
    }
    results.push(result);
    log(result.status === "landed" ? `✓ ${id}: ${result.chars} characters, about ${result.minutes} minutes${saved ? " (file already here)" : ""} → ${path.join(dir, id + ".txt")}`
      : result.status === "none" ? `- ${id}: no captions. ${result.why}` : `✗ ${id}: refused`);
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
