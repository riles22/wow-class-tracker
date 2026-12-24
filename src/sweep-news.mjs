/* Everything the PTR watch reads to find a new build, hotfix, tuning post or set review:
   Wowhead's RSS feed, its news index and blue tracker, and the forum's own staff posts.
   Usage: node src/sweep-news.mjs <dir> [--since=YYYY-MM-DD]
            saves the four pages to <dir> and lists what is dated on or after --since
            (default: the newest PTR entry in data/ptr-builds.json, or the newest of all
            between cycles)
          node src/sweep-news.mjs --read <dir> <newsId>
            prints one article from the saved feed, which carries every article in full

   Each source is read on its own: one that fails is named, and the others still print. The
   development-notes thread itself is not here: src/fetch-official-notes.mjs saves it, and
   src/compare-official-notes.mjs shows its posts.

   Exit 0: all four read. Exit 2: at least one failed, so "nothing new" is not proven.
   Exit 1: none could be read, or bad usage.

   What this cannot decide, and the run must:
   - WoW: Forever shares the forums, the staff authors, the titles and the feed. Read the
     post itself before logging anything;
   - the blue tracker stamps a post with the patch that was live when it was posted. The
     body says which patch and which realm it means. */

import { readFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { curl } from "./tier-pages.mjs";
import { openCycle } from "./normalize.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PAGES = [
  { key: "rss", file: "rss.xml", url: "https://www.wowhead.com/news/rss/all", label: "Wowhead RSS" },
  { key: "index", file: "news.html", url: "https://www.wowhead.com/news", label: "Wowhead news index" },
  { key: "blue", file: "blue.html", url: "https://www.wowhead.com/blue-tracker", label: "Wowhead blue tracker" },
  { key: "staff", file: "staff.json", url: "https://us.forums.blizzard.com/en/wow/groups/blizzard-tracker/posts.json", label: "Forum staff posts" },
];

/* Where the list starts. While a cycle is open only its own realm counts: a live hotfix
   logged since the last PTR entry must not hide a PTR post from between the two. */
export const sweepStart = (builds, open = openCycle() !== null) =>
  builds.filter(b => !open || b.realm === "ptr").map(b => b.date).sort().at(-1);

const decode = s => String(s ?? "").replace(/&(#\d+|#x[\da-f]+|amp|lt|gt|quot|apos|nbsp|raquo);/gi, (all, code) =>
  code[0] === "#" ? String.fromCodePoint(/^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1)))
    : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", raquo: "»" }[code.toLowerCase()] ?? all);
const field = (item, name) => {
  const raw = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(item)?.[1] ?? "";
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return cdata ? cdata[1] : decode(raw);
};

/* Per <item>, never by neighbouring tags: a pattern that expects <link> before <title>
   matches nothing and looks exactly like an empty feed. */
export function parseRss(xml) {
  return String(xml).split(/<item[\s>]/).slice(1).map(item => {
    const link = field(item, "link").trim(), when = new Date(field(item, "pubDate"));
    return { id: /news=(\d+)|-(\d+)\/?$/.exec(link)?.slice(1).find(Boolean) ?? null, title: field(item, "title").trim(), link,
      date: Number.isNaN(+when) ? null : when.toISOString().slice(0, 10), body: field(item, "content:encoded") };
  });
}

/* A page's data block: the JSON after id="…". More JSON follows on the same line, so the
   value ends where its brackets balance, outside strings. */
export function pageData(html, id) {
  const at = html.indexOf(`id="${id}"`);
  if (at < 0) return null;
  let start = html.indexOf(">", at) + 1;
  while (start < html.length && !"[{".includes(html[start])) start++;
  for (let i = start, depth = 0, inString = false; i < html.length; i++) {
    const c = html[i];
    if (inString) { if (c === "\\") i++; else if (c === '"') inString = false; continue; }
    if (c === '"') inString = true;
    else if (c === "[" || c === "{") depth++;
    else if ((c === "]" || c === "}") && --depth === 0) return JSON.parse(html.slice(start, i + 1));
  }
  return null;
}

/* The four pages as one list of rows each. A page with no rows is a failed read: these
   pages are never empty, so an empty one is a layout change or a refusal. */
export function readSource(key, text) {
  if (key === "rss") return parseRss(text);
  if (key === "index") {
    return (pageData(text, "data.news.newsData")?.newsPosts ?? []).map(p => ({ id: String(p.id), title: p.title, date: /^\d{4}\/\d\d\/\d\d/.exec(p.postedFull ?? "")?.[0].replaceAll("/", "-") ?? null,
      kind: [p.typeName, ...(p.tags ?? []).map(t => t.name)].filter(Boolean).join(", ") }));
  }
  if (key === "blue") {
    const seen = new Set();
    return (pageData(text, "data.blueTracker.default")?.entries ?? []).filter(e => !seen.has(e.title) && seen.add(e.title))
      .map(e => ({ title: e.title, date: String(e.posted).slice(0, 10), who: e.author, where: `${e.region ?? "?"} ${e.url ?? ""}`.trim() }));
  }
  const posts = JSON.parse(text);
  return (posts.posts ?? posts).map(p => ({ title: p.topic_title ?? p.topic?.title, date: String(p.created_at).slice(0, 10), who: p.username, where: `topic ${p.topic_id} #${p.post_number}` }));
}

export function newsLines(rows, since) {
  const recent = list => (list ?? []).filter(r => !r.date || r.date >= since);
  const out = [], kinds = new Map((rows.index ?? []).map(r => [r.id, r.kind]));
  const known = new Set((rows.rss ?? []).map(r => r.id));
  const news = [...recent(rows.index).filter(r => !known.has(r.id)).map(r => ({ ...r, only: rows.rss ? " (index only: newer than the feed, or out of it)" : "" })), ...recent(rows.rss)];
  if (rows.rss || rows.index) out.push(`WOWHEAD NEWS since ${since}: ${news.length}. The feed holds ${rows.rss?.length ?? 0}, back to ${rows.rss?.map(r => r.date).filter(Boolean).sort()[0] ?? "?"}`,
    ...news.map(r => `  ${r.date ?? "undated"} ${r.id} | ${r.title}${kinds.get(r.id) ? ` [${kinds.get(r.id)}]` : ""}${r.only ?? ""}`));
  for (const [key, label] of [["blue", "BLUE TRACKER"], ["staff", "FORUM STAFF POSTS"]]) {
    if (rows[key]) out.push(`${label} since ${since}: ${recent(rows[key]).length} of ${rows[key].length}`, ...recent(rows[key]).map(r => `  ${r.date} ${r.who} | ${r.title} | ${r.where}`));
  }
  return out;
}

export async function sweepNews(dir, { get = curl } = {}) {
  await mkdir(dir, { recursive: true });
  const rows = {}, failed = [];
  await Promise.all(PAGES.map(async ({ key, file, url, label }) => {
    try {
      const target = path.join(dir, file), { status, error } = await get(url, target);
      if (status !== 200) throw new Error(status ? `HTTP ${status}` : error ?? "no answer");
      const list = readSource(key, await readFile(target, "utf8"));
      if (!list.length) throw new Error("the page came back without its list (a layout change or a refusal)");
      rows[key] = list;
    } catch (error) { failed.push(`${label}: ${error.message}`); }
  }));
  return { rows, failed };
}

/* An article as plain text. The recap articles open with a row naming all 40 specs, so a
   spec name alone in this text is not a mention. */
export const articleText = body => decode(String(body).replace(/<li\b[^>]*>/gi, "\n- ").replace(/<\/?(?:p|br|ul|ol|h\d|tr|div)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, " "))
  .split("\n").map(l => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2), given = args.find(a => a.startsWith("--since="))?.slice(8);
  try {
    if (args[0] === "--read" && args.length === 3) {
      const item = parseRss(await readFile(path.join(path.resolve(args[1]), "rss.xml"), "utf8")).find(r => r.id === args[2]);
      if (!item) throw new Error(`${args[2]} is not in the saved feed: open its page instead`);
      console.log(`${item.title}\n${item.date} ${item.link}\n\n${articleText(item.body)}`);
    } else {
      const [dir] = args.filter(a => !a.startsWith("--"));
      if (!dir || args.length > 2 || (given && !/^\d{4}-\d{2}-\d{2}$/.test(given))) throw new Error("Usage: node src/sweep-news.mjs <dir> [--since=YYYY-MM-DD] | --read <dir> <newsId>");
      const since = given ?? sweepStart(JSON.parse(await readFile(path.join(ROOT, "data", "ptr-builds.json"), "utf8")).builds);
      const { rows, failed } = await sweepNews(path.resolve(dir));
      console.log(newsLines(rows, since).join("\n"));
      for (const f of failed) console.error(`✗ not read: ${f}`);
      process.exitCode = failed.length === PAGES.length ? 1 : failed.length ? 2 : 0;
    }
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
