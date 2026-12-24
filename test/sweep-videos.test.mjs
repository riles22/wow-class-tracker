import { test } from "node:test";
import assert from "node:assert/strict";
import { channelsOf, knownVideos, nextSignal, parseFeed, reportLines, sweepVideos } from "../src/sweep-videos.mjs";

const PHASES = { liveSeason: "s2", seasonOrder: ["s1", "s2", "s3"], ptr: { marker: "12.2 PTR" } };
const community = {
  classes: [{ class: "Druid", creators: [{ name: "Bear", channelId: "UC1", specs: ["Guardian"] }, { name: "Reader", channelId: "UC9", transcribable: false }, { name: "No channel" }] },
    { class: "Monk", creators: [{ name: "Bear", channelId: "UC1" }] }],
  generalCreators: [{ name: "Everyone", channelId: "UC2" }],
};
const pending = { seen: ["seen0000001"], skipped: [{ id: "skip0000001" }], videos: [{ id: "queue000001", creator: "Bear", title: "Waiting", published: "2026-12-20" }] };
const takes = { takes: [{ url: "https://youtu.be/take0000001?t=30" }, { sourceLabel: "Discord" }], metaNotes: [{ url: "https://www.youtube.com/watch?v=note0000001&t=5" }] };
const entry = (id, title, published, description = "") => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><published>${published}T10:00:00+00:00</published><media:group><media:title>${title}</media:title><media:description>${description}</media:description></media:group></entry>`;
const feeds = {
  UC1: entry("new00000001", "Bears &amp; more", "2026-12-24", "Is &quot;Maul&quot; good?") + entry("take0000001", "Done", "2026-12-23") + entry("old00000001", "Season 3 bears", "2026-12-10") + entry("old00000002", "Vlog", "2026-12-09") + entry("before00001", "PTR", "2026-12-01"),
  UC2: entry("queue000001", "Waiting", "2026-12-20") + entry("old00000003", "Live tonight", "2026-12-11", "12.2 tuning is out"),
};
const sweep = (over = {}, options = {}) => sweepVideos({ community, pending, takes, since: "2026-12-03", ...over },
  { wait: 0, fetchImpl: async url => { const xml = feeds[url.split("=").at(-1)]; return { ok: Boolean(xml), status: xml ? 200 : 404, text: async () => xml }; }, ...options });

test("a video is on record in any of the four lanes, and a channel is read once however many classes it covers", () => {
  assert.deepEqual([...knownVideos(pending, takes)], [["seen0000001", "seen"], ["skip0000001", "skipped"], ["queue000001", "queued"], ["take0000001", "distilled"], ["note0000001", "distilled"]]);
  assert.deepEqual(channelsOf(community), [{ channelId: "UC1", creator: "Bear", scopes: ["Guardian Druid", "Monk"] }, { channelId: "UC2", creator: "Everyone", scopes: ["general"] }]);
});

test("feeds are read entry by entry, with their text unescaped", () => {
  assert.deepEqual(parseFeed(feeds.UC1)[0], { id: "new00000001", title: "Bears & more", published: "2026-12-24T10:00:00+00:00", description: 'Is "Maul" good?' });
  assert.deepEqual(parseFeed("<feed></feed>"), []);
});

test("the sweep returns every unseen video inside the cycle, newest first, whatever its title says", async () => {
  const r = await sweep();
  assert.deepEqual(r.unseen.map(v => v.id), ["new00000001", "old00000003", "old00000001", "old00000002"]);
  assert.deepEqual([r.channels, r.failed], [2, []]);
});

test("a feed that fails three times is named, and the others still count", async () => {
  let asked = 0;
  const r = await sweep({}, { fetchImpl: async url => { if (!url.endsWith("UC2")) return { ok: true, text: async () => feeds.UC1 }; asked++; return { ok: false, status: 500 }; } });
  assert.deepEqual([asked, r.failed], [3, ["Everyone (HTTP 500)"]]);
  assert.equal(r.unseen.length, 3);
});

test("the report lists the queue and every recent video, then older ones naming what is next, and counts the rest", async () => {
  const lines = reportLines(await sweep(), { days: 3, now: Date.parse("2026-12-25T00:00:00Z"), signal: nextSignal(PHASES) });
  assert.match(lines[0], /2 of 2 feeds read; 4 unseen videos since 2026-12-03/);
  assert.match(lines.join("\n"), /read these first: 1\n.*queue000001[\s\S]*LAST 3 DAYS: 1\n.*new00000001[\s\S]*OLDER.*: 2\n.*old00000003.*\n.*old00000001/);
  assert.match(lines.at(-1), /^1 older video\(s\) without those words stay unseen/);
});

test("a creator with more than two classes is listed once with the specs that count", () => {
  const video = (id, creator, scopes) => ({ id, creator, scopes, title: "Priest changes", published: "2026-12-24T10:00:00Z", description: "" });
  const wide = ["Fire Mage", "Rogue", "Restoration Shaman"], bear = video("bear0000001", "Bear", ["Guardian Druid", "Monk"]);
  const report = unseen => reportLines({ since: "2026-12-03", channels: 2, failed: [], queue: [], unseen }, { now: Date.parse("2026-12-25T00:00:00Z"), signal: nextSignal(PHASES) }).join("\n");
  const text = report([video("wide0000001", "Wide", wide), video("wide0000002", "Wide", wide), bear]);
  assert.match(text, /wide0000001 Wide \[3 classes\]/);
  assert.equal(text.split("\n").filter(l => l === "  Wide: Fire Mage; Rogue; Restoration Shaman").length, 1);
  assert.doesNotMatch(text, /^ {2}Bear: /m);
  assert.doesNotMatch(report([bear]), /ONLY THESE SPECS COUNT/);
});

test("what counts as next follows the phases, not a typed patch", () => {
  const signal = nextSignal(PHASES);
  for (const title of ["12.2 changes", "S3 tier list", "Season 3 bears", "PTR testing", "tuning is out", "every spec, tuned"]) assert.match(title, signal);
  for (const title of ["12.1.7 raid", "Season 2 keys", "Vlog"]) assert.doesNotMatch(title, signal);
  assert.doesNotMatch("12.2 changes", nextSignal({ ...PHASES, ptr: null }));
});
