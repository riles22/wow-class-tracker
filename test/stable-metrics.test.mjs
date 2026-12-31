import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseMurlok, parseMythicstats, STABLE_SERIES, metricKey } from "../src/stable-metric-parsers.mjs";
import { collectStableMetrics, fetchMetricPage, runStableMetrics, STABLE_URLS, digest, storedSeries, MYTHICSTATS_RETIRE_MAX_SHARE } from "../src/fetch-stable-metrics.mjs";
import { checkStableMetrics } from "../src/check-stable-metrics.mjs";

// Only taxonomy comes from the project. Receipt tests must not start failing when
// tomorrow's real metrics are newer than these deliberately frozen fixtures.
const roster = JSON.parse(await readFile(new URL("../data/specs.json", import.meta.url), "utf8"))
  .map(({ class: className, spec, role, playstyle }) => ({ class: className, spec, role, playstyle, metrics: [] }));
const checkedAt = "2027-01-02T23:00:00.000Z", now = new Date("2027-01-02T23:10:00.000Z");
const fixtures = Object.fromEntries(await Promise.all(["murlok-dps", "murlok-healer", "murlok-tank", "mythicstats-1079"].map(async id => [id, await readFile(new URL(`./fixtures/stable-metrics/${id}.html`, import.meta.url), "utf8")])));
// The season start is fixed with the season, so the Season 3 flip cannot move these fixtures.
const options = { roster, liveSeason: "s2", liveSince: "2026-08-18", checkedAt };
const mythicOptions = { ...options, finalUrl: "https://mythicstats.com/period/1079" };
const baselineRows = [
  ...["DPS", "Healer", "Tank"].flatMap(role => parseMurlok(fixtures[`murlok-${role.toLowerCase()}`], { ...options, role }).rows),
  ...parseMythicstats(fixtures["mythicstats-1079"], mythicOptions).rows,
  // Synthetic stored zero for the source's real missing-Fire entry. Since the 2026-09-25 owner
  // decision an omitted stored share at or below the bound is retired, so every default
  // collection below also exercises the retirement lane end to end.
  { class: "Mage", spec: "Fire", source: "mythicstats", bracket: "mplus", ...STABLE_SERIES.mythicstats, value: 0, asOf: "2027-01-01" },
];
for (const row of baselineRows) {
  const { class: _class, spec: _spec, ...metric } = row;
  roster.find(s => metricKey(s) === metricKey(row)).metrics.push(metric);
}
const fixtureFor = url => url.includes("murlok") ? fixtures[`murlok-${url.split("/")[5]}`] : fixtures["mythicstats-1079"];
const fakeFetch = async url => url.endsWith("/latest") ? new Response(null, { status: 302, headers: { location: "/period/1079" } }) : new Response(fixtureFor(url));
const collect = (extras = {}) => collectStableMetrics({ ...options, fetchImpl: fakeFetch, pause: async () => {}, ...extras });
function mergeRows(baseline, updates) {
  const result = structuredClone(baseline);
  for (const row of updates.metrics) {
    const spec = result.find(s => metricKey(s) === metricKey(row));
    const { class: _class, spec: _spec, ...metric } = row;
    const i = spec.metrics.findIndex(m => m.source === row.source && m.bracket === row.bracket && m.name === row.name);
    if (i < 0) spec.metrics.push(metric); else spec.metrics[i] = metric;
  }
  for (const row of updates.retire ?? []) { // mirrors apply-metrics.mjs's Mythicstats retire lane
    const spec = result.find(s => metricKey(s) === metricKey(row));
    const i = spec.metrics.findIndex(m => m.source === row.source && m.bracket === row.bracket && m.name === row.name);
    if (i >= 0) spec.metrics.splice(i, 1);
  }
  return result;
}
const verify = (result, extras = {}) => checkStableMetrics({ baseline: roster, current: mergeRows(roster, result.updates), ...result, now, liveSeason: "s2", liveSince: "2026-08-18", ...extras });
function rebind(result) {
  result.evidence.updatesSha256 = digest(result.updates);
  for (const id of Object.keys(STABLE_SERIES)) if (result.evidence.sources[id].status === "success") result.evidence.sources[id].metricsSha256 = digest(result.updates.metrics.filter(r => r.source === id));
  return result;
}

test("Murlok recorded fixtures parse all 27/7/6 specs including Devourer", () => {
  const rows = [];
  for (const role of ["DPS", "Healer", "Tank"]) {
    const parsed = parseMurlok(fixtures[`murlok-${role.toLowerCase()}`], { ...options, role });
    assert.equal(parsed.sourceAsOf, "2026-12-30"); rows.push(...parsed.rows);
  }
  assert.equal(rows.length, 40); assert.equal(new Set(rows.map(metricKey)).size, 40);
  assert.ok(rows.some(r => r.class === "Demon Hunter" && r.spec === "Devourer"));
  assert.ok(rows.every(r => r.name.endsWith("(ceiling)") && r.unit === "rating" && !("n" in r)));
});

test("Murlok href-first/class-first and quote/whitespace changes cannot drop the top spec", () => {
  for (const role of ["DPS", "Healer", "Tank"]) {
    const html = fixtures[`murlok-${role.toLowerCase()}`];
    const reordered = html.replace(/<a class="([^"]*)" href="([^"]*)">/g, "<a href='$2'\n class='$1'>");
    assert.notEqual(reordered, html);
    assert.deepEqual(parseMurlok(reordered, { ...options, role }), parseMurlok(html, { ...options, role }));
  }
});

test("Murlok requires machine time, full role coverage, exact identity and current season", () => {
  const html = fixtures["murlok-dps"], parse = h => parseMurlok(h, { ...options, role: "DPS" });
  assert.throws(() => parse(html.replace(/ datetime="[^"]+"/, "")), /timestamp/);
  assert.throws(() => parse(html.replace(/2026-12-30/g, "2027-01-03")), /timestamp/);
  assert.throws(() => parse(html.replace(/<a class="[^"]*ranking-spec-item[^>]*>[\s\S]*?<\/a>/, "")), /Partial/);
  assert.throws(() => parse(html.replace('href="/warrior/arms/m+"', 'href="/mage/fire/m+"')), /mismatch/);
  assert.throws(() => parse(html.replace(/Season 2/g, "Season 1")), /season/);
  assert.throws(() => parse(html.replace(/>\s*4311\s*</, ">pending<")), /Malformed/);
  assert.throws(() => parse("<title>Just a moment...</title>"), /verification/);
});

test("Murlok v4 is read from its ranking alone, and only while it says what the number is", () => {
  const html = fixtures["murlok-dps"], parse = h => parseMurlok(h, { ...options, role: "DPS" });
  const top = parse(html);
  assert.deepEqual(top.rows.slice(0, 2).map(r => [metricKey(r), r.value]), [["Warrior|Arms", 4311], ["Rogue|Subtlety", 4306]]);
  // The news column has a time of its own: it neither counts as a second date nor stands in for the first.
  const news = html.match(/<nav>[\s\S]*<\/nav>/)[0];
  assert.match(news, /<time\b[^>]*datetime=/);
  assert.deepEqual(parse(html.replace(news, news + news)), top);
  // Nor does anything outside the ranking count when it looks exactly like a part of it.
  const updated = html.match(/<dt\b[^>]*> Updated <\/dt> <dd>[\s\S]*?<\/dd>/)[0], row = html.match(/<a class="[^"]*ranking-spec-item[\s\S]*?<\/a>/)[0];
  for (const decoy of [updated.replace(/12-30T/, "12-29T"), row, row.replace("4311", "4999")]) assert.deepEqual(parse(html.replace("<nav>", `<nav>${decoy}`)), top);
  assert.throws(() => parse(html.replace(/<time datetime="[^"]+">/, "<span>")), /timestamp/);
  assert.throws(() => parse(html.replace(/> Updated </, "> Season start <")), /timestamp/);
  // A second number beside the rating could be mistaken for it, so the whole page is refused.
  assert.throws(() => parse(html.replace(/>\s*4311\s*<\/div>/, "> 4311 </div><div> 50 </div>")), /Malformed/);
  assert.throws(() => parse(html.replace("average rating of up to 50", "highest rating among")), /average of up to 50/);
  assert.throws(() => parse(html.replace(/<\/?main\b[^>]*>/g, "")), /ranking section/);
});

test("the source registry names the Murlok pages the collector reads", async () => {
  const registry = JSON.parse(await readFile(new URL("../data/sources.json", import.meta.url), "utf8"));
  const pages = registry.find(s => s.id === "murlok").pages.map(({ role, url }) => ({ role, url }));
  assert.deepEqual(pages, STABLE_URLS.murlok);
});

test("Mythicstats reads bounded shares, not repeated charts or taller bar percentages", () => {
  const parsed = parseMythicstats(fixtures["mythicstats-1079"], mythicOptions);
  assert.equal(parsed.rows.length, 39); assert.equal(parsed.sum, 99.9);
  assert.deepEqual(parsed.roleCounts, { DPS: 26, Tank: 6, Healer: 7 });
  assert.deepEqual(parsed.omittedSpecs, ["Mage|Fire"]);
  assert.equal(parsed.rows.find(r => r.class === "Mage" && r.spec === "Arcane").value, 12.6);
  assert.equal(parsed.sourceAsOf, null); assert.equal(parsed.dateBasis, "observed-undated-source");
  const decoy = '<section><h2>Classes and specs</h2><li><img alt="arcane mage"><span class="mt-1">87</span></li></section>';
  assert.deepEqual(parseMythicstats(fixtures["mythicstats-1079"] + decoy, mythicOptions), parsed);
});

test("Mythicstats normalizes hyphenated spec/class labels and optional numeric whitespace", () => {
  const html = fixtures["mythicstats-1079"];
  const changed = html.replace(/alt="([^"]*)"/g, (_, label) => `alt='${label.replace(/ /g, "-")}'`).replace(/<span class="mt-1">\s*(\d+(?:\.\d+)?)\s*<\/span>/g, '<span class="mt-1">$1</span>');
  assert.deepEqual(parseMythicstats(changed, mythicOptions), parseMythicstats(html, mythicOptions));
});

test("Mythicstats preserves published timestamps when available and rejects future ones", async () => {
  const html = fixtures["mythicstats-1079"];
  const parsed = parseMythicstats(html, { ...mythicOptions, publishedAt: "2027-01-02T12:00:00Z" });
  assert.equal(parsed.sourceAsOf, "2027-01-02"); assert.equal(parsed.dateBasis, "source-last-modified");
  const timestamped = html + '<time datetime="2027-01-02T12:00:00Z">Updated yesterday</time>';
  assert.equal(parseMythicstats(timestamped, mythicOptions).dateBasis, "source-time-datetime");
  assert.throws(() => parseMythicstats(html, { ...mythicOptions, publishedAt: "2027-01-02T23:30:00Z" }), /future/);
  const result = await collect({ fetchImpl: async url => url.endsWith("/period/1079") ? new Response(timestamped) : fakeFetch(url) });
  assert.deepEqual(verify(result), []);
});

test("Mythicstats rejects changed HTML, missing positive shares, wrong period/season and presence values", () => {
  const html = fixtures["mythicstats-1079"], parse = h => parseMythicstats(h, mythicOptions);
  assert.throws(() => parse(html.replace('class="mt-1"', 'class="changed"')), /Malformed/);
  assert.throws(() => parse(html.replace(/<li\b[^>]*>[\s\S]*?<\/li>/, "")), /printed share/);
  assert.throws(() => parse(html.replace(/MID2/g, "MID1")), /season/);
  assert.throws(() => parse(html.replace(/Period 1079/g, "Period 1078")), /period/);
  assert.throws(() => parse(html.replace(/Spec representation in top keys/g, "Meta presence")), /section/);
  assert.throws(() => parse(html.replace(/>\s*12\.6\s*</, ">87.0<")), /printed share/);
  assert.throws(() => parse(html.replace(/Top 2000 keys/g, "Top 100 keys")), /population/);
});

test("collector keeps source time and unchanged undated observations; genuine absence remains absent", async () => {
  const result = await collect();
  assert.equal(result.updates.metrics.length, 79);
  assert.equal(result.evidence.sources.murlok.status, "success");
  assert.equal(result.evidence.sources.murlok.sourceAsOf, "2026-12-30");
  assert.equal(result.evidence.sources.mythicstats.status, "success");
  assert.ok(!result.updates.metrics.some(r => r.source === "mythicstats" && metricKey(r) === "Mage|Fire"));
  assert.deepEqual(verify(result), []);
  const old = structuredClone(roster);
  for (const spec of old) for (const row of spec.metrics) if (row.source === "mythicstats") row.asOf = "2026-12-27";
  const aged = await collect({ roster: old });
  for (const row of aged.updates.metrics.filter(r => r.source === "mythicstats")) {
    const previous = old.find(s => metricKey(s) === metricKey(row)).metrics.find(m => m.source === "mythicstats");
    assert.equal(row.asOf, previous.value === row.value ? "2026-12-27" : "2027-01-02");
  }
  assert.deepEqual(verify(aged, { baseline: old, current: mergeRows(old, aged.updates) }), []);
});

test("an unchanged Mythicstats share takes the new season's date, so one ranking never mixes seasons (audit 2026-12-21, B1)", async () => {
  // The first Season 3 read: the same page relabelled MID3, over shares stored in Season 2.
  const page = fixtures["mythicstats-1079"].replace(/MID2/g, "MID3");
  const s3 = { liveSeason: "s3", liveSince: "2027-01-01" };
  const old = structuredClone(roster);
  for (const spec of old) for (const row of spec.metrics) if (row.source === "mythicstats") row.asOf = "2026-12-30";
  const fetchImpl = async url => (url.includes("mythicstats") && !url.endsWith("/latest") ? new Response(page) : fakeFetch(url));
  const result = await collect({ ...s3, roster: old, fetchImpl });
  const rows = result.updates.metrics.filter(r => r.source === "mythicstats");
  assert.equal(result.evidence.sources.mythicstats.status, "success");
  assert.ok(rows.some(row => old.find(s => metricKey(s) === metricKey(row)).metrics.find(m => m.source === "mythicstats").value === row.value), "the case needs an unchanged share");
  assert.deepEqual([...new Set(rows.map(row => row.asOf))], ["2027-01-02"]);
  const check = (r, extras = {}) => verify(r, { ...s3, baseline: old, current: mergeRows(old, r.updates), ...extras });
  assert.deepEqual(check(result), []);
  // The checker works it out for itself: rows that kept the old season's date are refused.
  const kept = await collect({ ...s3, liveSince: "2026-08-18", roster: old, fetchImpl });
  assert.match(check(kept).join(), /redated or source date was lost/);
  // A share first read on the season's opening day is inside it, and keeps its date.
  const opening = await collect({ ...s3, liveSince: "2026-12-30", roster: old, fetchImpl });
  assert.ok(opening.updates.metrics.some(r => r.source === "mythicstats" && r.asOf === "2026-12-30"));
  assert.deepEqual(check(opening, { liveSince: "2026-12-30" }), []);
});

const FIRE = { class: "Mage", spec: "Fire", source: "mythicstats", bracket: "mplus", name: STABLE_SERIES.mythicstats.name };
function withMageShares(shares) {
  const baseline = structuredClone(roster);
  for (const [spec, value] of Object.entries(shares)) baseline.find(s => metricKey(s) === `Mage|${spec}`).metrics.find(m => m.source === "mythicstats").value = value;
  return baseline;
}
function withoutFireShare() {
  const baseline = structuredClone(roster), fire = baseline.find(s => metricKey(s) === "Mage|Fire");
  fire.metrics = fire.metrics.filter(m => m.source !== "mythicstats");
  return baseline;
}
// The fixture prints Frost Mage as 0.0, so dropping its entry leaves every printed total intact.
const frostlessFetch = async url => url.endsWith("/period/1079")
  ? new Response(fixtures["mythicstats-1079"].replace(/<li\b[^>]*>(?:(?!<\/li>)[\s\S])*alt="frost mage"(?:(?!<\/li>)[\s\S])*<\/li>/, ""))
  : fakeFetch(url);

test("an omitted Mythicstats spec with a stored share at or below the bound is retired to blank, never zeroed or carried forward (owner decision 2026-09-25)", async () => {
  assert.equal(MYTHICSTATS_RETIRE_MAX_SHARE, 0.5, "the owner's bound, in percentage points of the representation series");
  for (const value of [0, 0.1, 0.5]) {
    const baseline = withMageShares({ Fire: value });
    const result = await collect({ roster: baseline }), receipt = result.evidence.sources.mythicstats;
    assert.equal(receipt.status, "success", `stored ${value}`);
    assert.deepEqual(receipt.omittedSpecs, ["Mage|Fire"]); assert.deepEqual(receipt.retiredSpecs, ["Mage|Fire"]);
    assert.deepEqual(result.updates.retire, [FIRE]);
    assert.equal(result.updates.metrics.length, 79, "the rest of the period still lands");
    assert.ok(!result.updates.metrics.some(r => r.source === "mythicstats" && metricKey(r) === "Mage|Fire"), "never a made-up zero");
    const current = mergeRows(baseline, result.updates);
    assert.ok(!current.find(s => metricKey(s) === "Mage|Fire").metrics.some(m => m.source === "mythicstats"), "absent, so the page shows it blank");
    assert.deepEqual(verify(result, { baseline, current }), []);
  }
  const both = await collect({ fetchImpl: frostlessFetch });
  assert.equal(both.evidence.sources.mythicstats.status, "success");
  assert.deepEqual(both.evidence.sources.mythicstats.retiredSpecs.toSorted(), ["Mage|Fire", "Mage|Frost"]);
  assert.deepEqual(verify(both), []);
  // A retired spec comes back by itself, dated by this observation, once a period prints it again.
  const afterRetire = mergeRows(roster, both.updates), back = await collect({ roster: afterRetire });
  const frost = back.updates.metrics.find(r => r.source === "mythicstats" && metricKey(r) === "Mage|Frost");
  assert.deepEqual([frost.value, frost.asOf], [0, checkedAt.slice(0, 10)]);
  assert.deepEqual(back.evidence.sources.mythicstats.retiredSpecs, [], "Fire is already absent: nothing left to retire");
  assert.deepEqual(verify(back, { baseline: afterRetire, current: mergeRows(afterRetire, back.updates) }), []);
  // Nothing stored for the omitted spec: nothing to retire, and updates keep their ordinary shape.
  const bare = withoutFireShare(), none = await collect({ roster: bare });
  assert.equal(none.evidence.sources.mythicstats.status, "success");
  assert.deepEqual(none.evidence.sources.mythicstats.retiredSpecs, []); assert.deepEqual(Object.keys(none.updates), ["metrics"]);
  assert.deepEqual(verify(none, { baseline: bare, current: mergeRows(bare, none.updates) }), []);
});

test("an omitted Mythicstats spec with a stored share above the bound still holds the whole provider for review", async () => {
  const above = withMageShares({ Fire: 0.6 });
  const held = await collect({ roster: above }), receipt = held.evidence.sources.mythicstats;
  assert.equal(receipt.status, "partial");
  assert.match(receipt.details, /^Omitted Mage\|Fire \(0\.6%\) has a stored share above the 0\.5% retirement bound; source held for review$/);
  assert.equal(held.updates.metrics.length, 40); assert.deepEqual(Object.keys(held.updates), ["metrics"]);
  assert.deepEqual(receipt.retiredSpecs ?? [], []);
  assert.deepEqual(verify(held, { baseline: above, current: mergeRows(above, held.updates) }), []);
  // One share above the bound holds the period even while another omitted spec could retire.
  const mixed = await collect({ roster: above, fetchImpl: frostlessFetch });
  assert.equal(mixed.evidence.sources.mythicstats.status, "partial"); assert.deepEqual(Object.keys(mixed.updates), ["metrics"]);
  assert.match(mixed.evidence.sources.mythicstats.details, /Omitted Mage\|Fire \(0\.6%\) has/);
  assert.deepEqual(verify(mixed, { baseline: above, current: mergeRows(above, mixed.updates) }), []);
});

test("the publish-side checker re-derives the retirement set and bound from Git instead of trusting the receipt", async () => {
  const result = await collect(); // default roster: the omitted Fire stores 0, so it retires
  const check = forged => verify(rebind(forged), { current: mergeRows(roster, forged.updates) }).join();
  assert.match(verify(result, { current: mergeRows(roster, { metrics: result.updates.metrics }) }).join(), /canonical data differs/, "collected but not applied");
  const dropped = structuredClone(result); delete dropped.updates.retire; dropped.evidence.sources.mythicstats.retiredSpecs = [];
  assert.match(check(dropped), /retirements must be exactly/);
  const receiptOnly = structuredClone(result); receiptOnly.evidence.sources.mythicstats.retiredSpecs = [];
  assert.match(check(receiptOnly), /retirements must be exactly/);
  const printed = structuredClone(result); printed.updates.retire.push({ ...FIRE, spec: "Arcane" });
  assert.match(check(printed), /duplicated or non-Mythicstats/, "a spec the chart still prints");
  const murlok = structuredClone(result); murlok.updates.retire[0].source = "murlok";
  assert.match(check(murlok), /non-Mythicstats/);
  const valued = structuredClone(result); valued.updates.retire[0].value = 0;
  assert.match(check(valued), /stable-metric retirement/);
  const empty = structuredClone(result); empty.updates.retire = [];
  assert.match(check(empty), /trusted receipt/);
  // The same receipt against a Git baseline that stores 0.6 fails whether it retires or carries.
  const above = withMageShares({ Fire: 0.6 }), forged = structuredClone(result);
  forged.evidence.sources.mythicstats.baselineSha256 = digest(storedSeries(above, "mythicstats")); rebind(forged);
  assert.match(verify(forged, { baseline: above, current: mergeRows(above, forged.updates) }).join(), /above the 0\.5% retirement bound/);
  assert.match(verify(forged, { baseline: above, current: mergeRows(above, { metrics: forged.updates.metrics }) }).join(), /above the 0\.5% retirement bound/);
  // A provider that did not succeed may retire nothing.
  const pending = await collect({ fetchImpl: async url => url.endsWith("/period/1079") ? new Response("not found", { status: 404 }) : fakeFetch(url) });
  assert.equal(pending.evidence.sources.mythicstats.status, "pending"); assert.deepEqual(Object.keys(pending.updates), ["metrics"]);
  pending.updates.retire = structuredClone(result.updates.retire);
  assert.match(check(pending), /failed\/partial source must leave/);
  // A receipt written before retirement existed has no retiredSpecs field: fine with nothing to retire, refused otherwise.
  const bare = withoutFireShare(), legacy = await collect({ roster: bare });
  delete legacy.evidence.sources.mythicstats.retiredSpecs;
  assert.deepEqual(verify(legacy, { baseline: bare, current: mergeRows(bare, legacy.updates) }), []);
  const legacyRetiring = structuredClone(result); delete legacyRetiring.evidence.sources.mythicstats.retiredSpecs;
  assert.match(check(legacyRetiring), /retirements must be exactly/);
});

test("individual provider failure and a half-landed weekly period leave prior rows intact", async () => {
  const result = await collect({ fetchImpl: async url => url.includes("murlok") ? new Response("blocked", { status: 403 }) : fakeFetch(url) });
  assert.equal(result.evidence.sources.murlok.status, "unreachable");
  assert.equal(result.evidence.sources.mythicstats.status, "success");
  assert.deepEqual(verify(result), []);
  const bad = mergeRows(roster, result.updates);
  bad[0].metrics.find(m => m.source === "murlok").asOf = "2027-01-02";
  assert.match(verify(result, { current: bad }).join(), /unchanged/);
  const pending = await collect({ fetchImpl: async url => url.endsWith("/period/1079") ? new Response("not found", { status: 404 }) : fakeFetch(url) });
  assert.equal(pending.evidence.sources.mythicstats.status, "pending");
  assert.equal(pending.updates.metrics.length, 40); assert.deepEqual(verify(pending), []);
});

test("fetch transport bounds retries, response bytes, body deadlines and redirect origin", async () => {
  let calls = 0;
  const retry = await fetchMetricPage(STABLE_URLS.murlok[0].url, { fetchImpl: async () => { calls++; return new Response("later", { status: 503 }); }, pause: async () => {} });
  assert.equal(calls, 2); assert.equal(retry.httpStatus, 503);
  const large = await fetchMetricPage(STABLE_URLS.murlok[0].url, { fetchImpl: async () => new Response("0123456789"), maxBytes: 5 });
  assert.match(large.error, /size limit/); assert.equal(large.attempts, 1);
  const redirect = await fetchMetricPage(STABLE_URLS.murlok[0].url, { fetchImpl: async () => new Response(null, { status: 302, headers: { location: "https://example.invalid/" } }) });
  assert.match(redirect.error, /redirect/); assert.equal(redirect.attempts, 1);
  const stalled = await fetchMetricPage(STABLE_URLS.murlok[0].url, { fetchImpl: async () => new Response(new ReadableStream({ start() {} })), timeoutMs: 10, pause: async () => {} });
  assert.match(stalled.error, /deadline/); assert.equal(stalled.attempts, 2);
});

test("trusted checker rejects stale/future evidence, tuple/digest tampering and unlanded collected rows", async () => {
  const result = await collect();
  assert.match(verify(result, { now: new Date("2027-01-04") }).join(), /stale/);
  assert.match(verify(result, { now: new Date("2027-01-01") }).join(), /future/);
  const altered = structuredClone(result); altered.updates.metrics[0].value++;
  assert.match(verify(altered).join(), /trusted receipt/);
  const wrong = structuredClone(result); wrong.updates.metrics[0].unit = "%"; rebind(wrong);
  assert.match(verify(wrong).join(), /tuple/);
  const unlanded = mergeRows(roster, result.updates); unlanded[0].metrics.find(m => m.source === "murlok").value++;
  assert.match(verify(result, { current: unlanded }).join(), /canonical data differs/);
});

test("optional manifest cannot claim success for failed collection even while stored rows are fresh", async () => {
  const result = await collect({ fetchImpl: async url => url.includes("mythicstats") ? new Response("blocked", { status: 403 }) : fakeFetch(url) });
  assert.equal(result.evidence.sources.mythicstats.status, "unreachable");
  assert.ok(roster.some(s => s.metrics.some(m => m.source === "mythicstats" && m.asOf === "2027-01-02")));
  assert.deepEqual(verify(result), []); // Partial local runs intentionally omit the old manifest.
  const manifest = { sources: [{ source: "murlok", result: "partial" }, { source: "mythicstats", result: "success" }] };
  assert.match(verify(result, { manifest }).join(), /mythicstats: manifest claims success.*unreachable/);
  manifest.sources[1].result = "unreachable";
  assert.deepEqual(verify(result, { manifest }), []); // Successful Murlok parse still permits stale/partial.
  assert.match(verify(result, { manifest: { sources: manifest.sources.slice(0, 1) } }).join(), /exactly one/);
  assert.match(verify(result, { manifest: { sources: [...manifest.sources, manifest.sources[0]] } }).join(), /exactly one/);
  assert.match(verify(result, { manifest: null }).join(), /must contain source rows/);
});

test("trusted checker will not accept redated source-owned values, redated unchanged values, or role forgery", async () => {
  const result = await collect();
  const redated = structuredClone(result);
  redated.updates.metrics.filter(r => r.source === "murlok").forEach(r => r.asOf = "2027-01-02");
  redated.evidence.sources.murlok.metricAsOf = { oldest: "2027-01-02", newest: "2027-01-02" }; rebind(redated);
  assert.match(verify(redated).join(), /source-owned date/);
  const wrongRoles = structuredClone(result); wrongRoles.evidence.sources.mythicstats.roleTotals.Tank = 87;
  assert.match(verify(wrongRoles).join(), /role subtotals/);
  const wrongBaseline = structuredClone(result); wrongBaseline.evidence.sources.murlok.baselineSha256 = "0".repeat(64);
  assert.match(verify(wrongBaseline).join(), /baseline/);
});

test("collector writes isolated files only, with a receipt bound to the updates", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "stable-metrics-test-"));
  await mkdir(path.join(root, "data")); const original = JSON.stringify(roster); await writeFile(path.join(root, "data/specs.json"), original);
  await runStableMetrics({ root, checkedAt, liveSeason: "s2", fetchImpl: fakeFetch, pause: async () => {} });
  assert.equal(await readFile(path.join(root, "data/specs.json"), "utf8"), original);
  const evidence = JSON.parse(await readFile(path.join(root, "metrics-fetch/evidence.json"), "utf8"));
  const updates = JSON.parse(await readFile(path.join(root, "metrics-fetch/updates.json"), "utf8"));
  assert.equal(evidence.updatesSha256, digest(updates)); assert.deepEqual(verify({ evidence, updates }), []);
});
