/* Every tracked creator's channel feed, compared with the videos already on record.
   Usage: node src/sweep-videos.mjs <out.json> [--since=YYYY-MM-DD] [--days=3]
            writes every unseen video since the cycle opened to <out.json>, and lists the
            last --days days in full, plus older ones that name the next patch or season,
            and the specs that count for each creator with more than two classes

   A video is on record when one of the four lanes holds it: a take or metaNote links to it,
   or data/pending-transcripts.json has it in skipped, seen or videos (the queue). The bound
   is the open cycle's start; between cycles, the oldest date in data/ptr-builds.json.

   The printed list is a reading aid, never a filter: titles predict badly, so a video left
   out of it is still unseen and still in <out.json> (watch-creators, step 1). Judge a video
   on its title and description together, and write only from its captions.

   Exit 0: every feed was read. Exit 2: some feeds failed; they are named, and their videos
   are missing from the list. Exit 1: none could be read, or bad usage; nothing written. */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { PHASES, openCycle } from "./normalize.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DAY = 86_400_000;

/* id -> the lane that holds it. A link's id is read from the url alone, never from prose. */
export function knownVideos(pending, takes) {
  const known = new Map();
  for (const lane of ["seen", "skipped", "videos"]) for (const v of pending[lane] ?? []) known.set(typeof v === "string" ? v : v.id, lane === "videos" ? "queued" : lane);
  for (const t of [...(takes.takes ?? []), ...(takes.metaNotes ?? [])]) {
    const id = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|shorts\/))([\w-]{11})/.exec(t.url ?? "")?.[1];
    if (id) known.set(id, "distilled");
  }
  return known;
}

/* One row per channel: a person can sit under several classes. */
export function channelsOf(community) {
  const channels = new Map();
  const add = (person, scope) => {
    if (person.transcribable === false || !person.channelId) return;
    const row = channels.get(person.channelId) ?? { channelId: person.channelId, creator: person.name, scopes: [] };
    row.scopes.push(scope);
    channels.set(person.channelId, row);
  };
  for (const c of community.classes) for (const p of c.creators ?? []) add(p, p.specs?.length ? `${p.specs.join("/")} ${c.class}` : c.class);
  for (const p of community.generalCreators ?? []) add(p, "general");
  return [...channels.values()];
}

const unescape = s => String(s ?? "").replace(/&(lt|gt|quot|apos|#39|amp);/g, (_, e) => ({ lt: "<", gt: ">", quot: '"', apos: "'", "#39": "'", amp: "&" })[e]);
export function parseFeed(xml) {
  return String(xml).split("<entry>").slice(1).map(entry => {
    const field = name => unescape(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(entry)?.[1]).trim();
    return { id: field("yt:videoId"), title: field("title"), published: field("published"), description: field("media:description").replace(/\s+/g, " ").slice(0, 400) };
  }).filter(v => v.id && /^\d{4}-\d{2}-\d{2}T/.test(v.published));
}

/* Does a title or description name what comes next? Built from PHASES, so it follows the
   cycle. No \b after a stem: "tuning" and "tuned" must both match. */
export function nextSignal(phases = PHASES) {
  const patch = /^\d+\.\d+/.exec(phases.ptr?.marker ?? "")?.[0];
  const next = phases.seasonOrder[phases.seasonOrder.indexOf(phases.liveSeason) + 1]?.slice(1);
  return new RegExp(["\\bPTR", patch && patch.replace(".", "\\."), next && `\\bS(?:eason)?\\s?${next}\\b`, "\\btier ?list", "\\btun(?:ing|ed)", "\\bnext (?:season|patch)"].filter(Boolean).join("|"), "i");
}

async function readFeed(channelId, { fetchImpl, wait }) {
  let problem = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise(done => setTimeout(done, wait));
    try {
      const response = await fetchImpl("https://www.youtube.com/feeds/videos.xml?channel_id=" + channelId, { signal: AbortSignal.timeout(20_000) });
      if (response.ok) return { videos: parseFeed(await response.text()) };
      problem = `HTTP ${response.status}`;
    } catch (error) { problem = error.message; }
  }
  return { problem };
}

export async function sweepVideos({ community, pending, takes, since }, { fetchImpl = fetch, wait = 1500 } = {}) {
  const known = knownVideos(pending, takes), channels = channelsOf(community), queue = [...channels], unseen = [], failed = [];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let channel; (channel = queue.shift());) {
      const { videos, problem } = await readFeed(channel.channelId, { fetchImpl, wait });
      if (problem) failed.push(`${channel.creator} (${problem})`);
      else for (const v of videos) if (v.published.slice(0, 10) >= since && !known.has(v.id)) unseen.push({ ...v, creator: channel.creator, scopes: channel.scopes });
    }
  }));
  unseen.sort((a, b) => b.published.localeCompare(a.published));
  return { since, channels: channels.length, failed, unseen, queue: pending.videos ?? [] };
}

export function reportLines(r, { days = 3, now = Date.now(), signal = nextSignal() } = {}) {
  const recent = v => now - Date.parse(v.published) < days * DAY;
  const line = v => `  ${v.published.slice(0, 16).replace("T", " ")} ${v.id} ${v.creator} [${v.scopes.length > 2 ? `${v.scopes.length} classes` : v.scopes.join("; ")}] | ${v.title}`;
  const about = v => v.description.replace(/https?:\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
  const fresh = r.unseen.filter(recent), named = r.unseen.filter(v => !recent(v) && signal.test(`${v.title} ${v.description}`));
  const rest = r.unseen.length - fresh.length - named.length;
  const broad = new Map([...fresh, ...named].filter(v => v.scopes.length > 2).map(v => [v.creator, v.scopes.join("; ")]));
  return [
    `${r.channels - r.failed.length} of ${r.channels} feeds read; ${r.unseen.length} unseen videos since ${r.since}`,
    `QUEUED, read these first: ${r.queue.length}`, ...r.queue.map(v => `  ${v.published} ${v.id} ${v.creator} | ${v.title}`),
    `LAST ${days} DAYS: ${fresh.length}`, ...fresh.flatMap(v => [line(v), ...(about(v) && !v.title.startsWith(about(v).slice(0, 40)) ? [`      ${about(v)}`] : [])]),
    `OLDER, naming the next patch or season, a tier list or tuning: ${named.length}`, ...named.map(line),
    ...(broad.size ? ["ONLY THESE SPECS COUNT from the creators above with more than two classes; do not spend a request on another:"] : []), ...[...broad].map(([who, what]) => `  ${who}: ${what}`),
    `${rest} older video(s) without those words stay unseen; they are in the file`,
  ];
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2), files = args.filter(a => !a.startsWith("--"));
  const flag = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  try {
    const given = flag("since"), days = Number(flag("days") ?? 3);
    if (files.length !== 1 || args.length > 3 || !(days > 0) || (given && !/^\d{4}-\d{2}-\d{2}$/.test(given))) throw new Error("Usage: node src/sweep-videos.mjs <out.json> [--since=YYYY-MM-DD] [--days=3]");
    const read = async name => JSON.parse(await readFile(path.join(ROOT, "data", name), "utf8"));
    const cycle = openCycle();
    if (cycle && !cycle.since) throw new Error("the open cycle has no `since` date in PHASES: report it, do not guess a bound");
    const since = given ?? cycle?.since ?? (await read("ptr-builds.json")).builds.map(b => b.date).sort()[0];
    const result = await sweepVideos({ community: await read("community.json"), pending: await read("pending-transcripts.json"), takes: await read("creator-takes.json"), since });
    if (result.failed.length === result.channels) throw new Error(`no feed could be read: ${result.failed[0]}`);
    await writeFile(path.resolve(files[0]), JSON.stringify(result, null, 1) + "\n");
    console.log(reportLines(result, { days }).join("\n"));
    if (result.failed.length) {
      console.error(`✗ not read: ${result.failed.join(", ")}`);
      process.exitCode = 2;
    }
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
