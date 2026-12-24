import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { articleText, newsLines, PAGES, pageData, parseRss, readSource, sweepNews, sweepStart } from "../src/sweep-news.mjs";

const rss = `<rss><channel><title>Wowhead</title><link>https://www.wowhead.com</link>
<item><title><![CDATA[Eclipse PTR Notes & More]]></title><pubDate>Tue, 22 Dec 2026 20:10:00 +0000</pubDate><link>https://www.wowhead.com/news/eclipse-ptr-notes-384300</link><content:encoded><![CDATA[<h2>Druid</h2><p>First<p>Second &amp; last<ul><li>Maul up 5%</li></ul>]]></content:encoded></item>
<item><link>https://www.wowhead.com/news=384100</link><title>Old &quot;news&quot;</title><pubDate>Tue, 01 Dec 2026 10:00:00 +0000</pubDate></item></channel></rss>`;
const index = `<script type="application/json" id="data.news.newsData">{"newsPosts":[{"id":384400,"title":"A } brace ]","postedFull":"2026/12/23 at 1:00 PM","typeName":"PTR","tags":[{"name":"Midnight"}]},{"id":384300,"title":"Eclipse PTR Notes","postedFull":"2026/12/22 at 2:10 PM"}],"x":"\\"}"}</script> {"more":[1]}`;
const blue = `<script id="data.blueTracker.default">{"entries":[{"title":"Hotfixes","posted":"2026-12-22T01:00:00","author":"Kaivax","region":"US","url":"/x"},{"title":"Hotfixes","posted":"2026-12-22T01:05:00","author":"Kaivax","region":"EU"}]}</script>`;
const staff = JSON.stringify({ posts: [{ topic_title: "Eclipse PTR Development Notes", created_at: "2026-12-22T20:05:29Z", username: "Linxy", topic_id: 1, post_number: 11 }] });
const text = { rss, index, blue, staff };

test("feed items are read one by one, whatever order their tags come in", () => {
  assert.deepEqual(parseRss(rss).map(r => [r.id, r.date, r.title]), [["384300", "2026-12-22", "Eclipse PTR Notes & More"], ["384100", "2026-12-01", 'Old "news"']]);
  assert.deepEqual(parseRss("<rss></rss>"), []);
});

test("a page's data ends where its brackets balance, not at the first one inside a title", () => {
  assert.equal(pageData(index, "data.news.newsData").newsPosts.length, 2);
  assert.equal(pageData(index, "data.other"), null);
  assert.deepEqual(readSource("index", index)[0], { id: "384400", title: "A } brace ]", date: "2026-12-23", kind: "PTR, Midnight" });
  assert.deepEqual(readSource("blue", blue).map(r => r.where), ["US /x"], "one line per title: the regions repeat a post");
  assert.equal(readSource("staff", staff)[0].where, "topic 1 #11");
});

test("a live hotfix logged after the last PTR entry does not hide a PTR post from between them", () => {
  const builds = [{ date: "2026-12-27", realm: "live" }, { date: "2026-12-22", realm: "ptr" }, { date: "2026-12-15", realm: "ptr" }];
  assert.equal(sweepStart(builds, true), "2026-12-22");
  assert.equal(sweepStart(builds, false), "2026-12-27", "between cycles the newest entry of all is the start");
});

test("the list holds everything since the date, and marks what only the index has", () => {
  const rows = Object.fromEntries(Object.entries(text).map(([k, v]) => [k, readSource(k, v)]));
  const out = newsLines(rows, "2026-12-20").join("\n");
  assert.match(out, /NEWS since 2026-12-20: 2\. The feed holds 2, back to 2026-12-01/);
  assert.match(out, /384400 .*index only/);
  assert.doesNotMatch(out, /384100/);
  assert.match(out, /STAFF POSTS since 2026-12-20: 1 of 1\n.*Linxy \| Eclipse/);
});

test("a source that fails, or comes back without its list, is named and the others still print", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "sweep-news-"));
  const keyOf = url => PAGES.find(p => p.url === url).key;
  try {
    const get = async (url, file) => {
      const key = keyOf(url);
      await writeFile(file, key === "index" ? "<title>Just a moment</title>" : text[key]);
      return { status: key === "staff" ? 429 : 200 };
    };
    const { rows, failed } = await sweepNews(dir, { get });
    assert.deepEqual(Object.keys(rows).sort(), ["blue", "rss"]);
    assert.match(failed.sort().join("\n"), /Forum staff posts: HTTP 429\nWowhead news index: the page came back without its list/);
    assert.match(newsLines(rows, "2026-12-20").join("\n"), /384300/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("an article prints with its own line breaks and no markup", () => {
  assert.equal(articleText(parseRss(rss)[0].body), "Druid\nFirst\nSecond & last\n- Maul up 5%");
});
