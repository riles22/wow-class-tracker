import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, mkdtemp, cp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, SITE_URL, staticGridRows, sitemapXml } from "../src/build.mjs";
import { esc } from "../src/html-safety.mjs";
import { PHASES, displayedLivePatch } from "../src/normalize.mjs";
import { renderRolePage } from "../src/render-role-pages.mjs";
import { classifyHighlight, isTuningLine } from "../src/render.mjs";
import { VISIT_COUNTER, visitPixelHTML } from "../src/analytics.mjs";
import { siteNoticeLinesHTML } from "../src/site-notice.mjs";
import { readPageData } from "../src/payload-pack.mjs";
import { FOREVER_SPEC_SLUGS, FOREVER_URL, foreverSpecHref } from "../src/sister-site.mjs";
import { closestPeer, currentNumbers, forecastLabel, renderSpecPage, specHashSlug, specPageLinksHTML, specPageMeta, specPageName, specPagePlan, specPageSlug,
  SPEC_HASH_SLUG_SOURCE, SPEC_PAGE_DIR, SPEC_PAGE_SLUG } from "../src/render-spec-page.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const unesc = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const dayOf = value => (String(value ?? "").match(/^\d{4}-\d{2}-\d{2}/) ?? [null])[0];
const BRACKETS = ["raid", "mplus"];

function assertGameSwitch(html, file, text) {
  const header = html.split("</header>")[0];
  assert.match(header, /<nav class="gameswitch" aria-label="Game version"><span aria-current="page">Retail<\/span>/);
  assert.ok(header.includes(`href="${FOREVER_URL}${file}"`) && header.includes(`>${text}</a></nav>`));
  assert.equal(html.split(`href="${FOREVER_URL}`).length - 1, 1);
}

const pairsIn = html => [...html.matchAll(/<a class="pair-link" href="([^"]+)"/g)].map(m => m[1]);

test("comparison links follow the closest ranked peer per bracket and group a shared pick", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const grade = score => score == null ? null : { tier: "B", score, perSource: [] };
  const mage = (spec, raid, mplus) => ({ class: "Mage", spec, role: "DPS", consensus: { raid: grade(raid), mplus: grade(mplus) } });
  const own = mage("Frost", 60, 0), fire = mage("Fire", 61, 10), arcane = mage("Arcane", 59, 1);
  const otherRole = { ...mage("Holy", 60, 0), class: "Priest", role: "Healer" };
  const unrated = mage("Missing", null, null);
  const published = { specs: [own, fire, arcane, otherRole, unrated], sources: [] };
  const render = s => renderSpecPage(s, published, { template, siteUrl: SITE_URL });
  const link = slug => `../#cmp=mage-frost,mage-${slug}`;
  assert.deepEqual(pairsIn(render(own)), [link("fire"), link("arcane")], "higher side of an equal gap, and zero counts");
  assert.deepEqual(pairsIn(render(otherRole)), [], "no eligible peers");
  assert.deepEqual(pairsIn(render(unrated)), [], "no score of its own");
  arcane.consensus.raid = grade(61);
  assert.equal(closestPeer(own, specPagePlan(published).reverse(), "raid").slug, "arcane-mage", "break ties by slug");
  assert.deepEqual(pairsIn(render(own)), [link("arcane")]);
  assert.match(render(own), /Raid and Mythic\+ .*Compare with Arcane Mage/);
  fire.consensus.raid = grade(60);
  assert.deepEqual(pairsIn(render(own)), [link("fire"), link("arcane")], "exact score tie beats a near match");
  const rows = renderRolePage("DPS", published, { template, siteUrl: SITE_URL });
  assert.match(rows, /id="raid-mage-frost" aria-label="Compare with Fire Mage · Raid · Frost Mage"/);
  assert.match(rows, /title="Compare Frost Mage with Arcane Mage · Mythic\+">Compare with Arcane Mage<\/a>/);
  assert.doesNotMatch(rows, /#cmp=[^"]*(?:priest-holy|mage-missing)/);
});

test("spec bug details preserve patch, scope, fix source and review date without mixing PTR cycles", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const spec = { class: "Warrior", spec: "Protection", role: "Tank", metrics: [] };
  const phases = { ...PHASES, liveSince: "2026-08-01", ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
  const common = { class: "Warrior", realm: "ptr", patch: "12.2", reported: "2026-12-04", status: "open",
    spec: "Protection", sourceLabel: "Server #bugs", title: "In testing" };
  const published = { specs: [spec], sources: [], bugsCheckedThrough: "2026-12-06", knownBugs: [
    { ...common, status: "fixed", fixed: "2026-12-05", fixedSource: "https://example.com/fix", title: "Resolved issue" },
    { ...common, title: "Old PTR issue", patch: "12.1" },
    { ...common, title: "Arms issue", spec: "Arms" },
    { ...common, title: "Old live issue", realm: "live", reported: "2026-07-01" },
    { ...common, realm: "live", patch: "12.1", title: "All warriors", spec: null },
    { ...common, reported: "2026-12-07", detail: "<script>bad()</script>", source: "javascript:alert(1)" }
  ] };
  const render = phases => renderSpecPage(spec, published, { template, phases, siteUrl: SITE_URL });
  const page = render(phases);
  assert.match(page, /href="#h-bugs"/);
  assert.match(page, /Patch notes checked through .*2026-12-06.*Newer reports/);
  assert.match(page, /Live game.*All warriors.*All Warrior specs.*12.2 PTR · Test realm only.*In testing.*Resolved issue/);
  assert.match(page, /href="https:\/\/example.com\/fix".*2026-12-05/);
  assert.match(page, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
  assert.doesNotMatch(page, /Old PTR issue|Old live issue|Arms issue|javascript:/);
  assert.ok(!page.toLowerCase().includes("<script"), "a hostile title stays text");
  assert.doesNotMatch(render({ ...phases, ptr: null }), /In testing|Resolved issue|Test realm only/);
  const xml = sitemapXml(["specs/a.html", "specs/b.html"], "2026-12-01", [{ name: "specs/a.html", html: page }]);
  assert.match(xml, /a.html<\/loc><lastmod>2026-12-07/);
  assert.match(xml, /b.html<\/loc><lastmod>2026-12-01/);
});

test("role comparisons preserve leaderboard scope, sample, missing data, status, dates and tank limits", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const sample = { kind: "leaderboard-entries", difficulty: 5, metric: "dps", zoneId: 5, encounterId: 10, cap: 100 };
  const m = { source: "warcraftlogs", bracket: "raid", era: "live", unit: "DPS", value: 12345,
    n: 15, thin: true, asOf: "2026-12-03", sample, rank: 1, of: 1 };
  const spec = { class: "Warrior", spec: "Protection", role: "Tank", consensus: { raid: { tier: "B", score: 50 } },
    metrics: [{ ...m, era: "ptr", value: 99999 }, { ...m, asOf: "2026-06-01", value: 98765 }, m] };
  const wclCoverage = { season: "s2", encounters: { raid: [{ id: 10, name: "One <boss>" }, { id: 11, name: "Missing" }] },
    cuts: [{ class: "Warrior", spec: "Protection", bracket: "raid", encounterId: 10, status: "failed", checkedAt: "2026-12-06" },
      { class: "Warrior", spec: "Protection", bracket: "raid", encounterId: 11, status: "insufficient", checkedAt: "2026-12-06" }] };
  const render = () => renderRolePage("Tank", { specs: [spec], wclCoverage },
    { template, phases: { ...PHASES, liveSeason: "s2", liveSince: "2026-08-01" }, siteUrl: SITE_URL });
  const page = render();
  assert.match(page, /Tank DPS measures damage dealt/);
  assert.match(page, /One &lt;boss&gt;/);
  assert.match(page, /Collection failed · Older sample.*15 entries · Thin sample.*2026-12-03.*2026-12-06.*#1.*12,345.*<td>B<\/td>/);
  assert.match(page, /Insufficient logs.*<td>—<\/td><td>—<\/td><td>B<\/td>/);
  assert.doesNotMatch(page, /99,999|98,765|<boss>/);
  // The first day of a season: no board has been collected yet, so none has failed (2026-12-26).
  const kept = [spec.metrics, wclCoverage.cuts];
  [spec.metrics, wclCoverage.cuts] = [[], wclCoverage.cuts.map(c => ({ ...c, status: "failed", checkedAt: null }))];
  assert.match(render(), /Awaiting collection.*Awaiting collection/s);
  assert.doesNotMatch(render(), /Collection failed/);
  [spec.metrics, wclCoverage.cuts] = kept;
  wclCoverage.season = "s1";
  assert.doesNotMatch(render(), /href="#bosses"|id="bosses"/);
});

/* 2026-12-08: one static page per spec. The whole site was one URL (deep links are
   hash-based), so a search for one spec had no page of its own. These tests hold the three
   things the pages promise: every spec has exactly one, a letter on a page is the payload's
   letter (so it is the grid's), and the sitemap lists exactly the pages written. */
test("every spec has exactly one page, its letters are the payload's, and the sitemap lists the pages written", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "tracker-specpages-"));
  try {
    await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
    await cp(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
    const result = await build(root);
    const dist = path.dirname(result.outPath);
    const index = await readFile(result.outPath, "utf8");
    const published = readPageData(index);
    assert.equal(published.specs.length, 40);

    // Exactly one page per spec, and no file that is not a spec's page.
    const plan = specPagePlan(published);
    const files = (await readdir(path.join(dist, SPEC_PAGE_DIR))).sort();
    assert.deepEqual(files, plan.map(p => `${p.slug}.html`).sort(), "dist/specs holds each spec's page and nothing else");
    assert.equal(new Set(files).size, 40, "40 different pages");
    assert.equal(result.specPages, 40, "the build reports what it wrote");
    for (const p of plan) {
      assert.match(p.slug, SPEC_PAGE_SLUG, `${p.slug}: a plain file name`);
      assert.equal(p.slug, specPageSlug(p.spec));
      assert.equal(p.name, specPageName(p.spec));
    }
    // Spec first, the way a spec is searched for; the drawer link keeps the tracker's order.
    const frost = plan.find(p => p.spec.class === "Mage" && p.spec.spec === "Frost");
    assert.deepEqual([frost.name, frost.hash], ["specs/frost-mage.html", "mage-frost"]);
    const bm = plan.find(p => p.spec.class === "Hunter" && p.spec.spec === "Beast Mastery");
    assert.deepEqual([bm.name, bm.hash], ["specs/beast-mastery-hunter.html", "hunter-beast-mastery"]);

    const roles = ["roles/dps.html", "roles/tank.html", "roles/healer.html"];
    assert.equal(result.rolePages, roles.length);
    for (const file of roles) {
      const page = await readFile(path.join(dist, file), "utf8");
      const role = { "roles/dps.html": "DPS", "roles/tank.html": "Tank", "roles/healer.html": "Healer" }[file];
      assert.equal(index.split(`href="${file}"`).length, 2, "linked once on the tracker");
      assert.match(page, /default-src 'none'/);
      assert.doesNotMatch(page, /<script|__[A-Z_]+__|\r/);
      assert.equal(page.match(/<h1>/g)?.length, 1);
      assertGameSwitch(page, file, "Forever");
      assert.ok(page.includes(`../#era=live&amp;role=${role}`));
      assert.equal(page.includes(`"../#src=projection&amp;era=ptr&amp;role=${role}"`), 
        Boolean(forecastLabel(plan.map(p => p.spec).filter(s => s.role === role), PHASES)), `${file}: the forecast link follows the cycle`);
      const grade = published.meta.forecastReport;
      assert.equal(page.includes('href="../forecast-report.html"'), Boolean(grade?.comparable && grade.forecastPatch));
      if (grade?.forecastPatch && grade.comparable) assert.ok(page.includes(`How accurate was our ${grade.forecastPatch} forecast?`));
      const title = unesc(page.match(/<title>(.*?)<\/title>/)[1]);
      assert.ok(title.includes(role) && title.length <= 60);
      assert.ok(page.includes(visitPixelHTML("/" + file, title)));
      const peers = plan.filter(p => p.spec.role === role);
      for (const b of BRACKETS) {
        const markup = page.split(`<table class="rankings" aria-labelledby="${b}">`)[1].split("</table>")[0];
        const ranked = [...peers].sort((a, z) => (z.spec.consensus?.[b]?.score ?? -1) - (a.spec.consensus?.[b]?.score ?? -1));
        assert.deepEqual([...markup.matchAll(/href="\.\.\/(specs\/[^"]+)"/g)].map(m => m[1]), ranked.map(p => p.name));
        assert.deepEqual(pairsIn(markup), ranked.flatMap(({ spec, hash }) => {
          const peer = closestPeer(spec, peers, b);
            return peer ? [`../#cmp=${hash},${peer.hash}&amp;sort=${b}&amp;from=role`] : [];
        }));
        for (const { slug, spec } of peers) {
          assert.ok(markup.includes(`data-letter="${slug}-${b}">${spec.consensus?.[b]?.tier ?? "—"}</span>`));
        }
      }
    }
    const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
    const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]);
    const top = (await readdir(dist)).filter(f => f.endsWith(".html") && f !== "404.html"); // the error page has no address
    assert.deepEqual([...locs].sort(),
      [...top.map(name => SITE_URL + (name === "index.html" ? "" : name)), ...plan.map(p => SITE_URL + p.name), ...roles.map(r => SITE_URL + r)].sort(),
      "one <loc> per page written, no page missing and no address without a page");

    const gridRows = new Map(staticGridRows(published).map(r => [r.page, r]));
    const lists = published.sources.filter(s => s.kind === "tier-list");
    const sourceName = id => published.sources.find(s => s.id === id)?.name ?? id;
    const siblings = new Set(plan.map(p => `${p.slug}.html`));
    const seasonName = `Season ${PHASES.seasonOrder.indexOf(PHASES.liveSeason) + 1}`;
    let numbersShown = 0, numbersLeft = 0, simTables = 0, tierSets = 0, listLetters = 0, foreverDeep = 0;

    for (const { spec, slug, name, hash } of plan) {
      const html = await readFile(path.join(dist, SPEC_PAGE_DIR, `${slug}.html`), "utf8");
      const modified = sitemap.match(new RegExp("<loc>" + SITE_URL + name + "</loc><lastmod>([0-9-]+)</lastmod>"))?.[1];
      assert.ok(modified >= published.meta.latestSnapshot, name + ": dated at least as recently as the snapshot");
      assert.ok(modified === published.meta.latestSnapshot || html.includes(`<time datetime="${modified}">`), "later dates must appear on the page");
      const who = `${spec.spec} ${spec.class}`;
      const alternative = published.listScenario?.rows[spec.class + "|" + spec.spec];
      assert.equal(html.includes("data-list-impact"), !!alternative);
      if (alternative) {
        const impact = html.match(/<p class="lede">.*?<\/p>\s*<p class="note" data-list-impact>(.*?)<\/p>\s*<p class="cta">/)?.[1];
        assert.ok(impact, `${name}: the comparison sits between the grades and tracker button`);
        assert.ok(impact.includes("#spec=" + specHashSlug(spec) + "&amp;fresh=1"));
        assert.ok(impact.includes('href="#h-ratings"') && html.includes('id="h-ratings"'));
        for (const value of Object.values(alternative)) {
          assert.ok(impact.includes(value ? value.tier + " (" + value.score + "/100)" : "unrated"));
        }
      }
      assert.ok(html.includes(`href="../roles/${spec.role.toLowerCase()}.html"`));

      // A plain document: no script, a policy that refuses one, nothing left unreplaced.
      assert.ok(!/<script/i.test(html), `${name}: no script tag`);
      assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; [^"]*">/, `${name}: its own script-refusing policy`);
      assert.ok(!/__[A-Z_]+__/.test(html), `${name}: no unreplaced placeholder`);
      assert.ok(!html.includes("\r"), `${name}: written LF`);
      // Its one image is its own visit pixel (src/analytics.mjs): this page's path and its
      // name, nothing else. Removed by exact text, so any other image still fails below.
      const pixel = visitPixelHTML(`/${SPEC_PAGE_DIR}/${slug}.html`, specPageMeta(spec, published, { siteUrl: SITE_URL }).name);
      assert.equal(html.split(pixel).length, 2, `${name}: exactly one visit pixel, for its own path`);
      assert.equal(html.split(siteNoticeLinesHTML()).length, 2, `${name}: the footer's fan-site notice, once`);
      assert.ok(html.includes(`img-src 'self' data: ${VISIT_COUNTER.endpoint};`), `${name}: the policy admits the pixel's endpoint and no other image host`);
      assert.ok(!/\ssrc=|\son[a-z]+=|href="\s*javascript:/i.test(html.replace(pixel, "")), `${name}: no other image, no handler or script address`);

      // Its own title, description and address, naming spec, class and the live season.
      const meta = specPageMeta(spec, published, { siteUrl: SITE_URL });
      assert.ok(meta.previewDescription.includes(`Patch ${displayedLivePatch(PHASES)} · Snapshot ${published.meta.latestSnapshot}`));
      for (const tag of ["og:description", "twitter:description"]) {
        assert.ok(html.includes(`"${tag}" content="${esc(meta.previewDescription)}"`), name + ": dated " + tag);
      }
      const title = unesc(html.match(/<title>([^<]*)<\/title>/)[1]);
      const description = unesc(html.match(/<meta name="description" content="([^"]*)">/)[1]);
      assert.equal(title, meta.title);
      assert.equal(description, meta.description);
      for (const text of [title, description]) {
        assert.ok(text.includes(spec.spec) && text.includes(spec.class), `${name}: "${text}" names the spec and its class`);
        assert.ok(text.includes(seasonName), `${name}: "${text}" names the live season`);
      }
      assert.ok(title.length <= 60 && description.length <= 160, `${name}: concise title and description`);
      for (const [bracket, label] of [["raid", "raid"], ["mplus", "Mythic+"]]) {
        assert.ok(description.includes(`${spec.consensus?.[bracket]?.tier ?? "unrated"} in ${label}`), `${name}: ${label} matches the published grade`);
      }
      const trail = html.match(/<nav class="crumbs"[^]*?<\/nav>/)?.[0] ?? "";
      assert.match(trail, /itemscope itemtype="https:\/\/schema\.org\/BreadcrumbList"/);
      assert.equal(trail.split('itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"').length, 3);
      assert.deepEqual([...trail.matchAll(/<span itemprop="name">([^<]+)<\/span>/g)].map(m => unesc(m[1])), ["All specs", who]);
      assert.deepEqual([...trail.matchAll(/<link itemprop="item" href="([^"]+)"><meta itemprop="position" content="(\d+)">/g)].map(m => m.slice(1)),
        [[SITE_URL, "1"], [SITE_URL + name, "2"]], `${name}: the breadcrumb uses canonical addresses`);
      assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${name}">`), `${name}: canonical is its own address`);
      assert.ok(html.includes(`<meta property="og:image" content="${SITE_URL}og-card.png">`), `${name}: the preview card`);
      assert.equal(html.split("<h1>").length, 2, `${name}: one h1`);
      assert.ok(html.match(/<h1>([^<]*)/)[1].includes(esc(who)), `${name}: the h1 names the spec`);

      // THE LETTERS. Every letter on the page is read by its data-letter key and compared
      // with the payload: the consensus letters, the lede's copy of them, and each list's own.
      const chips = [...html.matchAll(/<span class="(?:tier [a-z0-9-]+|none)" data-letter="([^"]+)">([^<]*)<\/span>/g)].map(m => [m[1], unesc(m[2])]);
      assert.equal(html.split("data-letter=").length - 1, chips.length, `${name}: every data-letter is a chip the test read`);
      const expected = new Map();
      for (const b of BRACKETS) {
        const c = spec.consensus?.[b];
        expected.set(`cons-${b}`, c?.tier ?? "—");
        if (c?.tier) expected.set(`lede-${b}`, c.tier);
      }
      for (const s of lists) {
        const per = b => (spec.consensus?.[b]?.perSource ?? []).find(p => p.source === s.id);
        if (!BRACKETS.some(per)) continue;                       // a list that counts in neither bracket has no row
        for (const b of BRACKETS) { expected.set(`${s.id}-${b}`, per(b)?.tier ?? "—"); if (per(b)) listLetters++; }
      }
      assert.deepEqual(chips.sort(), [...expected].sort(), `${name}: the page's letters are the payload's, each once, and no other`);
      // ...and so the grid's: the static table is made from the same payload.
      const row = gridRows.get(name);
      assert.ok(row, `${name}: the static grid links here`);
      assert.deepEqual([expected.get("cons-raid"), expected.get("cons-mplus")], [row.raid, row.mplus], `${name}: the grid row's letters`);
      for (const b of BRACKETS) {
        const c = spec.consensus?.[b];
        if (c?.tier) assert.ok(html.includes(`data-letter="cons-${b}">${esc(c.tier)}</span><span class="score">${esc(c.score)}</span>`), `${name}: the ${b} consensus score beside its letter`);
      }

      // THE NUMBERS stay numbers, each with its source's name and its date.
      const numbers = currentNumbers(spec, PHASES, published.wclCoverage?.encounters);
      const section = html.slice(html.indexOf('<section aria-labelledby="h-numbers">'));
      const numbersHTML = section.slice(0, section.indexOf("</section>"));
      assert.ok(numbersHTML.length > 0, `${name}: a numbers section`);
      assert.ok(!/data-letter|class="tier/.test(numbersHTML), `${name}: no number is drawn as a letter`);
      const rows = [...numbersHTML.matchAll(/<tr data-number="(raid|mplus)"><th scope="row"><span class="mname">([^<]*)<\/span><span class="msrc"><b>([^<]*)<\/b> · (?:latest included log )?<time datetime="(\d{4}-\d{2}-\d{2})">\4<\/time>[\s\S]*?<\/th><td class="num">([^<]*?)(?: <span class="unit">([^<]*)<\/span>)?<\/td><td class="rank">([\s\S]*?)<\/td><\/tr>/g)];
      assert.equal(numbersHTML.split("<tr data-number=").length - 1, rows.length, `${name}: every number row carries a source name and a date`);
      const shown = [...numbers.raid, ...numbers.mplus];
      assert.deepEqual(rows.map(r => [r[1], unesc(r[2]), unesc(r[3]), r[4], r[5], r[6] == null ? null : unesc(r[6])]),
        shown.map(m => [m.bracket, m.name, sourceName(m.source), dayOf(m.asOf), m.value.toLocaleString("en-US"), m.unit ?? null]),
        `${name}: the rows are the season's numbers, value for value`);
      rows.forEach((r, i) => {
        const m = shown[i];
        assert.ok(r[7].includes(m.rank ? `#${m.rank}<span class="of"> of ${m.of}</span>` : "—"), `${name}: ${m.name} keeps its rank within role`);
        // Checked against the payload directly, not through currentNumbers: a page about the
        // live season shows no PTR number and nothing dated before the season opened.
        assert.ok((m.era ?? "live") === "live" && !(PHASES.ptr && m.name.includes(PHASES.ptr.marker)), `${name}: ${m.name} is not a PTR number`);
        assert.ok(dayOf(m.asOf) >= PHASES.liveSince, `${name}: ${m.name} is dated inside the live season`);
      });
      const inBrackets = (spec.metrics ?? []).filter(m => BRACKETS.includes(m.bracket)).length;
      const left = numbers.omitted.ptr + numbers.omitted.older;
      assert.equal(shown.length + left, inBrackets, `${name}: every number is either shown or counted as left on the tracker`);
      assert.equal(html.match(/data-omitted="(\d+)"/)?.[1] ?? "0", String(left), `${name}: the page says how many it leaves out`);
      numbersShown += shown.length; numbersLeft += left;

      const simRows = html.split("<tr data-sim=").length - 1;
      const fp = spec.fightProfile;
      assert.equal(simRows, fp?.targets && dayOf(fp.asOf) >= PHASES.liveSince ? Object.keys(fp.targets).length : 0, `${name}: sims only when dated inside the season`);
      if (simRows) { simTables++; assert.ok(numbersHTML.includes(`chart dated <time datetime="${dayOf(fp.asOf)}">`) && numbersHTML.includes(`<b>${esc(sourceName(fp.source))}</b>`), `${name}: the sim names its source and date`); }

      if (spec.tierSet?.set2 || spec.tierSet?.set4) {
        tierSets++;
        for (const text of [spec.tierSet.set2, spec.tierSet.set4].filter(Boolean)) assert.ok(html.includes(`<dd>${esc(text)}</dd>`), `${name}: the tier set as recorded`);
        assert.ok(html.includes(`As recorded <time datetime="${dayOf(spec.tierSet.asOf)}">`), `${name}: the tier set's date`);
      } else assert.ok(!html.includes('id="h-set"'), `${name}: no tier-set section without a set`);

      // The link back opens this spec's drawer, by the tracker's own slug.
      assert.equal(hash, specHashSlug(spec));
      assert.equal(html.split(`href="../#spec=${hash}"`).length - 1, 2, `${name}: the button and the footer link open its drawer`);
      const target = slug === "feral-druid" ? "feral-druid-dps" : FOREVER_SPEC_SLUGS.includes(slug) ? slug : null;
      assertGameSwitch(html, target ? `specs/${target}.html` : `roles/${spec.role.toLowerCase()}.html`,
        target ? "Forever" : `Forever ${spec.role}`);
      if (target) foreverDeep++;
      const pairs = new Set(BRACKETS.map(b => closestPeer(spec, plan, b)).filter(Boolean)
        .map(p => `../#cmp=${hash},${p.hash}`));
      assert.deepEqual(pairsIn(html), [...pairs], `${name}: nearest same-role peers once each`);
      // The template's one single-quoted href is its inline SVG icon; every other is checked.
      assert.deepEqual([...html.matchAll(/\bhref='([^']{0,23})/g)].map(m => m[1]), ["data:image/svg+xml,<svg"], `${name}: one inline icon`);
      for (const m of html.matchAll(/\bhref="([^"]*)"/g)) {
        const href = unesc(m[1]);
        assert.ok(href === "../" || href === `../#spec=${hash}` || href === "#main" || /^https:\/\/[a-z0-9.-]+(?:\/|$)/.test(href) ||
          (PHASES.ptr && href === `../#src=projection&era=ptr&spec=${hash}`) || (alternative && href === `../#spec=${hash}&fresh=1`) || pairs.has(href) ||
          href === `../roles/${spec.role.toLowerCase()}.html` || (/^#h-(ratings|history|opinions|live|bugs)$/.test(href) && html.includes(`id="${href.slice(1)}"`)) ||
          href === "/favicon-192.png" || href === "/apple-touch-icon.png" || /^\.\.\/fonts\/[a-z-]+\.woff2$/.test(href) || (siblings.has(href) && href !== `${slug}.html`),
          `${name}: unexpected link ${href}`);
      }
    }
    // The hand-kept list of shared Forever pages names only pages this site has too, so every
    // entry is in use and none is a leftover. The roster is not something a nightly moves.
    assert.equal(foreverDeep, FOREVER_SPEC_SLUGS.length + 1, "all shared slugs and Feral DPS");
    assert.equal(new Set(FOREVER_SPEC_SLUGS).size, FOREVER_SPEC_SLUGS.length);
    assert.equal(foreverSpecHref("outlaw-rogue"), null, "Outlaw has no direct match");
    /* No floor is asserted on how MANY letters or numbers were compared, on purpose. Those
       counts belong to data the nightly moves: a season flip empties the numbers until the
       first refresh, and a transition can leave a bracket with no list counted. A pin on
       them would fail publish Gate 1 the night the data moved (the lesson test/claude-md
       records). The fixture test below is what proves the comparisons are not vacuous. */
    t.diagnostic(`compared ${listLetters} list letters, ${numbersShown} numbers (${numbersLeft} left on the tracker), ${simTables} sim tables, ${tierSets} tier sets`);

    // The link back relies on the tracker's own slug formula; if that line changes, this
    // reds until specHashSlug follows it.
    assert.ok((await readFile(path.join(ROOT, "src", "template.html"), "utf8")).includes(SPEC_HASH_SLUG_SOURCE),
      "template.html's slugOf is the formula specHashSlug restates");
    assert.equal(sitemapXml(["index.html", "s1.html", "specs/frost-mage.html"], "2026-12-08"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `  <url><loc>${SITE_URL}</loc><lastmod>2026-12-08</lastmod></url>\n  <url><loc>${SITE_URL}s1.html</loc></url>\n` +
      `  <url><loc>${SITE_URL}specs/frost-mage.html</loc><lastmod>2026-12-08</lastmod></url>\n</urlset>\n`);

    // A spec that leaves the roster leaves no page behind: the folder is rebuilt, not added to.
    const { writeFile } = await import("node:fs/promises");
    await writeFile(path.join(dist, SPEC_PAGE_DIR, "retired-spec.html"), "stale");
    await writeFile(path.join(dist, "roles", "retired-role.html"), "stale");
    await build(root);
    assert.deepEqual((await readdir(path.join(dist, "roles"))).sort(), ["dps.html", "healer.html", "tank.html"]);
    assert.deepEqual((await readdir(path.join(dist, SPEC_PAGE_DIR))).sort(), files, "a rebuild removes a page no spec owns");
  } finally { await rm(root, { recursive: true, force: true }); }
});

/* A small payload for the renderer alone, with HOSTILE text in every field a page prints:
   the renderer must never be the one place that trusts its input. */
const MARK = "ZZSPECPROBE";
const phases = { liveSeason: "s2", liveLabel: "12.1", liveSince: "2026-08-18", seasonOrder: ["s1", "s2", "s3"],
  ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
const fixture = () => {
  const hostile = {
    class: `Ro"gue`, spec: `Out<law>${MARK}`, role: "DPS",
    consensus: {
      raid: { tier: "A+", score: 71, diverges: true, perSource: [
        { source: "alpha", label: "Alpha", tier: "S", score: 100 },
        { source: "beta", label: "Beta", tier: "B", score: 42, lane: "frozen", frozenAsOf: "2026-11-02" }] },
      mplus: null,
    },
    metrics: [
      { source: "gamma", bracket: "raid", name: `Popularity <b>${MARK}</b>`, value: 12345.5, unit: "%", n: 1500, asOf: "2026-12-07", rank: 3, of: 27 },
      { source: "gamma", bracket: "raid", name: "12.2 PTR raid testing score (normalized)", value: 50, asOf: "2026-12-06", rank: 1, of: 27 },
      { source: "gamma", bracket: "mplus", name: "Explicit PTR row", era: "ptr", value: 9, asOf: "2026-12-06" },
      { source: "warcraftlogs", bracket: "raid", name: "Median rDPS (Mythic, all bosses)", value: 118000, unit: "rDPS", n: 25000, asOf: "2026-12-01" },
      { source: "gamma", bracket: "mplus", name: "Last season's number", value: 7, asOf: "2026-08-17" },
      { source: "gamma", bracket: "mplus", name: "Undated number", value: 8 },
      { source: "gamma", bracket: "pvp", name: "Another bracket", value: 1, asOf: "2026-12-07" },
      { source: "warcraftlogs", bracket: "raid", name: "Leaderboard median DPS (S2 Mythic: Second boss, top 100)", value: 300000, unit: "DPS", n: 100, asOf: "2026-12-08T04:00:00Z",
        rank: 2, of: 27, thin: true, sample: { kind: "leaderboard-entries", zoneId: 53, encounterId: 22 } },
      { source: "warcraftlogs", bracket: "raid", name: "Leaderboard median DPS (S2 Mythic: First boss, top 100)", value: 310000, unit: "DPS", n: 100, asOf: "2026-12-08",
        rank: 1, of: 27, sample: { kind: "leaderboard-entries", zoneId: 53, encounterId: 11 } },
      { source: "gamma", bracket: "mplus", name: "Opening day", value: 6, asOf: "2026-08-18" },
    ],
    fightProfile: { source: "sims", asOf: "2026-12-05", tier: "MID2", targets: { "8": 320000, "1": 104255 } },
    tierSet: { set2: `<img src=x onerror="window.__pwned=1">${MARK}`, set4: "__BODY__ stays text", asOf: "2026-08-18", source: "javascript:alert(1)" },
    survivability: { tier: "B", asOf: "2026-12-07", source: "alpha" },
  };
  const plain = { class: "Mage", spec: "Frost", role: "DPS", consensus: { raid: null, mplus: null }, metrics: [] };
  const healer = { class: "Priest", spec: "Holy", role: "Healer", consensus: { raid: { tier: "B", score: 50, perSource: [{ source: "alpha", tier: "B", score: 50 }] }, mplus: null }, metrics: [] };
  return {
    hostile, plain, healer,
    published: {
      meta: { latestSnapshot: "2026-12-08" },
      specs: [plain, hostile, healer],
      scales: { consensus: { bands: [{ tier: "S", min: 88 }, { tier: "C", min: 0 }], spreadThreshold: 40 } },
      wclCoverage: { encounters: { raid: [{ id: 11 }, { id: 22 }] } },
      sources: [
        { id: "alpha", name: `Alpha <i>${MARK}</i>`, kind: "tier-list", summary: `Says "so" & <so>`, pages: [
          { bracket: "raid", role: "Healer", url: "https://example.com/healers", snapshot: "2026-12-08" },
          { bracket: "raid", role: "All", url: "https://example.com/list?a=1&b=2", snapshot: "2026-12-08", published: "2026-11-30" },
          { bracket: "raid", role: "DPS", url: "https://example.com/boss", snapshot: "2026-12-08", ancillary: true }] },
        { id: "beta", name: "Beta", kind: "tier-list", pages: [{ bracket: "raid", role: "DPS", url: "javascript:alert(2)", snapshot: "2026-12-08" }] },
        { id: "unused", name: "Unused list", kind: "tier-list", pages: [] },
        { id: "gamma", name: "Gamma & Co", kind: "metrics" },
        { id: "warcraftlogs", name: "Warcraft Logs", kind: "metrics" },
        { id: "sims", name: "Sim Source", kind: "metrics" },
      ],
    },
  };
};

test("the opening comparison names omitted lists, unchanged grades and missing votes without changing the published grades", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { plain, published } = fixture();
  const grade = { tier: "S", score: 90, perSource: [{ source: "alpha" }, { source: "beta" }] };
  plain.consensus = { raid: grade, mplus: grade };
  const render = () => renderSpecPage(plain, published, { template, phases, siteUrl: SITE_URL });
  assert.ok(!render().includes("data-list-impact"));
  const scenario = { raid: { tier: "A+", score: 84, perSource: ["beta"] }, mplus: { tier: "S", score: 95, perSource: ["beta"] } };
  published.listScenario = { rows: { "Mage|Frost": scenario } };
  const alpha = esc(published.sources[0].name);
  const html = render();
  assert.ok(html.includes(`Without ${alpha}, raid would be <b>A+ (84/100)</b> and Mythic+ would stay <b>S (95/100)</b>.`));
  for (const b of BRACKETS) assert.ok(html.includes(`data-letter="lede-${b}">S</span>`));
  scenario.mplus = null;
  assert.ok(render().includes(`Without ${alpha} and Beta, Mythic+ would be <b>unrated</b>.`));
  delete scenario.raid;
  assert.ok(!render().includes("raid would"));
});

test("a letter waiting for its second read is named beside the letter in force", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { plain, published } = fixture();
  plain.consensus = { raid: { tier: "S", score: 90, perSource: [{ source: "alpha", tier: "S", score: 90 }] }, mplus: null };
  plain.pendingRatings = { raid: { alpha: { tier: "Z", seen: "2030-01-02" } } };
  assert.match(renderSpecPage(plain, published, { template, phases, siteUrl: SITE_URL }), /showed Z on <time[^>]*>[^<]*<\/time>, counts if the next day agrees/);
});

/* 2026-12-25: a small bug fix is often a spec's newest entry, and it hid the last buff or nerf. */
test("live updates show the newest real change beside the newest hotfix", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { plain, published } = fixture();
  const entry = (date, kind, ...texts) => ({ date, kind, realm: "live", lines: texts.map(text => ({ text })) });
  const shown = (...feed) => {
    plain.buildChanges = feed;
    const html = renderSpecPage(plain, published, { template, phases, siteUrl: SITE_URL });
    const section = html.match(/<section aria-labelledby="h-live">([^]*?)<\/section>/)?.[1];
    if (section) assert.ok(section.includes("Newest changes only. The full list is in the tracker."));
    return section && [...section.matchAll(/<li>[^]*?<br>([^]*?)<\/li>/g)].map(m => m[1]);
  };
  const fix = entry("2026-12-07", "hotfix", "— Fixed an issue where Orb damage was not increased by Haste.");
  const olderFix = entry("2026-12-01", "hotfix", "— Resolved an issue with Orb.");
  const patchFix = entry("2026-12-06", "patch-notes", "— Bug fixes, no stated tuning value: Orb now hits; casting it no longer increases Bolt.");
  const buff = entry("2026-11-02", "build", "Mage (class-wide) — Bolt can now be tracked.", "— Orb damage increased by 15%.");
  const oldBuff = entry("2026-10-02", "build", "— Orb damage increased by 5%.");
  const both = ["Fixed an issue where Orb damage was not increased by Haste.",
    "Mage (class-wide) — Bolt can now be tracked.<br>Orb damage increased by 15%."];
  assert.deepEqual(shown(fix, patchFix, olderFix, buff, oldBuff), both, "newest first, one of each, no leading dash");
  assert.deepEqual(shown(oldBuff, buff, fix), both, "whatever order the feed has");
  assert.deepEqual(shown({ ...fix, lines: [{ text: "— Orb damage reduced by 5%." }] }, buff), ["Orb damage reduced by 5%."], "a hotfix that tunes is not repeated");
  assert.deepEqual(shown(patchFix, olderFix), ["Bug fixes, no stated tuning value: Orb now hits; casting it no longer increases Bolt.", "Resolved an issue with Orb."],
    "with no tuning this season, the newest entry stays");
  assert.deepEqual(shown(fix, { ...buff, realm: "ptr" }, { ...oldBuff, date: "2026-08-17" }), [both[0]], "never a PTR change or last season's");
  assert.equal(shown(), undefined);
  // A change the outlook reader gives no direction is still a change.
  const units = "— Shade duration reduced to 30 seconds (was 1 minute).";
  assert.equal(classifyHighlight(units), null);
  assert.ok(isTuningLine(units));
  for (const change of ["Mage (class-wide) — Barrier absorb +25%.", "— Orb redesigned (dev note: too slow): it heals up to 3 allies.",
    "— Orb removed and replaced by the new talent Comet.", "— Fixed an issue with Orb; Bolt damage increased by 5%."]) assert.ok(isTuningLine(change), change);
  for (const note of ["— Visuals only: Orb has a new trail.", "— The 4-set Bonus – Orb damage buff can now be tracked in the Cooldown Manager.",
    "— Addressed an issue where Orb was increased twice.", "— Orb added to the visibility options; no tuning change."]) assert.ok(!isTuningLine(note), note);
});

test("a list written before the season says so, by its own date, in front of the comparison", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { plain, published } = fixture();
  const [alpha, beta] = published.sources;
  alpha.name = "Alpha";
  alpha.pages = [{ bracket: "raid", role: "All", published: "2026-08-17" }, { bracket: "mplus", role: "All", published: "2026-08-18" },
    { bracket: "raid", role: "DPS", published: "2026-07-01", ancillary: true }];
  const grade = { tier: "S", score: 90, perSource: [{ source: "alpha" }, { source: "beta" }] };
  plain.consensus = { raid: grade, mplus: grade };
  const after = { tier: "A", score: 70, perSource: ["beta"] };
  published.listScenario = { rows: { "Mage|Frost": { raid: after, mplus: after } } };
  const line = () => renderSpecPage(plain, published, { template, phases, siteUrl: SITE_URL }).match(/data-list-impact>(.*?)<br>/)[1];
  assert.ok(line().startsWith('Alpha\'s raid list is from <time datetime="2026-08-17">August 17</time>, before Season 2 opened. Without Alpha, raid would be'), line());
  assert.ok(!line().includes("Mythic+ list"), "a list from opening day or later gets no such reason");
  alpha.pages[0].published = "2026-08-18";
  assert.ok(line().startsWith("Without Alpha, "));
  delete alpha.pages[0].published;
  assert.ok(line().startsWith("Without Alpha, "), "no date, no claim");
  beta.pages = [{ bracket: "raid", role: "All", published: "2026-08-01" }];
  assert.ok(!line().includes("Beta"), "a list that stays in the comparison needs no reason");
});

/* 2026-12-25 (owner choice: a link, no forecast letter on these pages). */
test("spec and role pages link to the forecast while a cycle is open, and never between cycles", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { plain, healer, published } = fixture();
  const tank = { ...plain, class: "Warrior", spec: "Protection", role: "Tank" };
  published.specs = [plain, healer, tank];
  for (const s of published.specs) s.projection = { mplus: { tier: "D", score: 1, confidence: "low" } };
  const pages = phases => ({
    spec: renderSpecPage(plain, published, { template, phases, siteUrl: SITE_URL }),
    ...Object.fromEntries(["DPS", "Healer", "Tank"].map(role => [role, renderRolePage(role, published, { template, phases, siteUrl: SITE_URL })])),
  });
  for (const label of ["12.2 PTR", "12.2"]) {   // on the PTR, then after the launch label
    const open = pages({ ...phases, ptr: { ...phases.ptr, label } });
    assert.ok(open.spec.includes(`<a href="../#src=projection&amp;era=ptr&amp;spec=mage-frost">See the ${label} forecast</a> and check for patch notes, expert takes and bug reports.`));
    for (const [role, words] of [["DPS", "DPS"], ["Healer", "healers"], ["Tank", "tanks"]]) {
      assert.match(open[role], new RegExp(`<p class="kicker">[^<]*</p>\\s*<p class="cta"><a class="open" href="\\.\\./#src=projection&amp;era=ptr&amp;role=${role}">12\\.2 forecast for ${words}</a>`), role + ": right under the heading");
    }
    for (const html of Object.values(open)) assert.doesNotMatch(html, /class="tier t-d"/, "a link, never the forecast's letter");
  }
  for (const html of Object.values(pages({ ...phases, ptr: null }))) assert.doesNotMatch(html, /src=projection|12\.2/);
  for (const s of published.specs) delete s.projection;
  for (const html of Object.values(pages(phases))) assert.doesNotMatch(html, /src=projection/, "no forecast on file, no link to one");
});

test("static history keeps reversals, coverage and method boundaries separate from dated live opinions and game updates", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { plain, published } = fixture();
  const date = "2026-12-07", key = "Mage|Frost";
  const grade = { bracket: "raid", start: "2026-12-01", end: date, from: 70, to: 75, delta: 5 };
  const changes = [
    { ...grade, grades: [{ source: "alpha", from: "B", to: "A" }] },
    { ...grade, start: date, end: "2026-12-08", from: 75, to: 70, delta: -5, coverage: [{ source: "beta", joined: false }] },
  ];
  published.history = { trends: { 30: [
    { start: "2026-12-09", end: "2026-12-09", reason: "New method.", rows: {}, changes: {} },
    { start: grade.start, end: "2026-12-08", rows: { [key]: { raid: { from: 70, to: 70, delta: 0 } } }, changes: { [key]: changes } },
  ] } };
  const live = { class: "Mage", spec: "Frost", date, creator: "Reader", claim: "Opinion <only>", url: "https://example.com/opinion", bracket: "mplus" };
  published.creatorTakes = { takes: [
    { ...live, superseded: true, claim: "Hidden opinion" },
    { ...live, date: "2026-08-17", claim: "Hidden season" },
    { ...live, date: "2026-12-08", claim: "Hidden PTR", patchContext: "12.2 PTR — expert" },
    { ...live, date: "2026-12-08", spec: "Fire", claim: "Hidden spec" },
    { ...live, patchContext: "Season 2 live — review and PTR news" },
  ], metaNotes: [{ ...live, claim: null, note: "Second view", via: "discord", sourceLabel: "Staff <approved>", url: "https://example.com/private" }] };
  plain.buildChanges = [
    { date, kind: "hotfix", realm: "live", wowheadUrl: "https://example.com/hotfix", lines: [{ text: "Fixed <text>" }] },
    { date: "2026-12-08", kind: "hotfix", realm: "ptr", lines: [{ text: "Hidden hotfix" }] },
  ];
  const html = renderSpecPage(plain, published, { template, phases, siteUrl: "https://example.test/" });
  for (const expected of ["New method.", "70 → 70 (0 pts)", "B → A", "Beta left the consensus", "Earlier changes (1)",
    "Opinion &lt;only&gt;", "https://example.com/opinion", "Staff &lt;approved&gt;", "Second view", "https://example.com/hotfix", "Fixed &lt;text&gt;"])
    assert.ok(html.includes(expected), expected);
  assert.doesNotMatch(html, /Hidden |example\.com\/private|<text>|<only>/);
});

test("a spec page escapes everything it prints, dashes an unrated bracket and keeps numbers as numbers", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { hostile, plain, healer, published } = fixture();
  const html = renderSpecPage(hostile, published, { template, phases, siteUrl: "https://example.test/" });

  // Hostile text arrives as text. The only tags that may follow a "<" are the page's own.
  assert.ok(html.includes(MARK), "the fixture reached the page");
  // The page's own visit pixel is the one image; its title is the hostile name, percent-encoded.
  const own = specPageMeta(hostile, published, { phases, siteUrl: "https://example.test/" });
  const pixel = visitPixelHTML(new URL(own.url).pathname, own.name);
  assert.equal(html.split(pixel).length, 2, "exactly one visit pixel");
  assert.ok(!/[<>"'&]/.test(pixel.match(/\?([^"]*)"/)[1].replace(/&amp;/g, "")), "nothing in a name can leave the pixel's address");
  assert.ok(!/<img|<i>|<b>ZZ|onerror="|<so>/.test(html.replace(pixel, "")), "no markup from data");
  assert.ok(html.includes("Out&lt;law&gt;" + MARK) && html.includes("Ro&quot;gue"), "names are escaped");
  assert.ok(html.includes(`<dd>&lt;img src=x onerror=&quot;window.__pwned=1&quot;&gt;${MARK}</dd>`), "the tier set is text");
  assert.ok(!/href="javascript:/i.test(html), "a non-https address is never a link");
  assert.ok(html.includes("As recorded <time datetime=\"2026-08-18\">2026-08-18</time>.</p>"), "the tier set keeps its date when its source is not linkable");
  assert.ok(!/<script/i.test(html) && html.includes("default-src 'none'"));
  // A value that spells a placeholder is left as text: the template is filled in one pass.
  assert.ok(html.includes("<dd>__BODY__ stays text</dd>"));
  assert.equal(html.split("__BODY__").length, 2);

  // Address, title and the link back, from the slugs.
  const meta = specPageMeta(hostile, published, { phases, siteUrl: "https://example.test/" });
  assert.equal(meta.url, "https://example.test/specs/out-law-zzspecprobe-ro-gue.html");
  assert.equal(meta.trackerHref, "../#spec=ro-gue-out-law-zzspecprobe");
  assert.equal(meta.title, `Out<law>${MARK} Ro"gue Tier List | WoW Midnight Season 2`);
  assert.equal(meta.description, `Out<law>${MARK} Ro"gue consensus for WoW Midnight Season 2 — A+ in raid and unrated in Mythic+ among DPS specs. Compare the tier lists and their dates.`);
  assert.ok(html.includes(`<link rel="canonical" href="https://example.test/specs/out-law-zzspecprobe-ro-gue.html">`));
  assert.ok(html.includes(`<a class="open" href="../#spec=ro-gue-out-law-zzspecprobe">`));

  // Letters: the consensus, the lede's copy, each list that counts, a dash where one does not.
  const chip = key => html.match(new RegExp(`<span class="([^"]*)" data-letter="${key}">([^<]*)</span>`))?.slice(1) ?? null;
  assert.deepEqual(chip("cons-raid"), ["tier t-aplus", "A+"]);
  assert.deepEqual(chip("lede-raid"), ["tier t-aplus", "A+"]);
  assert.deepEqual(chip("cons-mplus"), ["none", "—"]);
  assert.equal(chip("lede-mplus"), null);
  assert.ok(html.includes("not rated in Mythic+"), "the lede says so in words");
  assert.deepEqual(chip("alpha-raid"), ["tier t-s", "S"]);
  assert.deepEqual(chip("alpha-mplus"), ["none", "—"]);
  assert.deepEqual(chip("beta-raid"), ["tier t-b", "B"]);
  assert.equal(chip("unused-raid"), null, "a list that counts in neither bracket has no row");
  assert.ok(html.includes(`data-letter="cons-raid">A+</span><span class="score">71</span><span class="div">±</span><span class="when">mean of 2 lists</span>`));
  assert.ok(html.includes(`<span class="when">no list counted</span>`));
  // A list's date and link come from its page for this spec's role, never an ancillary cut.
  assert.ok(html.includes(`published <time datetime="2026-11-30">2026-11-30</time><br>checked <time datetime="2026-12-08">2026-12-08</time>`));
  assert.ok(html.includes(`<a href="https://example.com/list?a=1&amp;b=2" rel="noopener">the list</a>`));
  assert.ok(!html.includes("example.com/boss") && !html.includes("example.com/healers"));
  assert.ok(html.includes(`final Season 2 letter, frozen <time datetime="2026-11-02">2026-11-02</time>`), "a frozen-lane letter says so");
  assert.ok(html.includes("<b>S</b> from 88 · <b>C</b> from 0") && html.includes("lists 40 or more points apart"), "bands and the ± threshold are read from the payload");
  assert.ok(html.includes("raid survivability tier: <b>B</b>") && html.includes("it is not part of the consensus"));

  // Numbers: what the live season owns, each with source and date; the rest is counted.
  const numbers = currentNumbers(hostile, phases, published.wclCoverage.encounters);
  assert.deepEqual(numbers.raid.map(m => m.name), [`Popularity <b>${MARK}</b>`,
    "Leaderboard median DPS (S2 Mythic: First boss, top 100)", "Leaderboard median DPS (S2 Mythic: Second boss, top 100)"],
    "general rows first, then leaderboard rows in the collector's encounter order");
  assert.deepEqual(numbers.mplus.map(m => m.name), ["Opening day"], "the season's opening day counts");
  assert.deepEqual(numbers.omitted, { ptr: 2, older: 3 }, "two PTR rows; the retained aggregate, last season's and the undated one");
  assert.ok(html.includes(`<span class="mname">Popularity &lt;b&gt;${MARK}&lt;/b&gt;</span><span class="msrc"><b>Gamma &amp; Co</b> · <time datetime="2026-12-07">2026-12-07</time> · n=1,500</span></th>` +
    `<td class="num">12,345.5 <span class="unit">%</span></td><td class="rank">#3<span class="of"> of 27</span></td>`));
  assert.ok(html.includes(`<b>Warcraft Logs</b> · latest included log <time datetime="2026-12-08">2026-12-08</time> · n=100 leaderboard entries · thin sample · ` +
    `<a href="https://www.warcraftlogs.com/zone/rankings/53#boss=22" rel="noopener">source leaderboard</a>`));
  assert.ok(!html.includes("12.2 PTR raid testing score") && !html.includes("Median rDPS (Mythic, all bosses)") && !html.includes("Last season"), "left on the tracker");
  assert.ok(html.includes(`<p class="note" data-omitted="5">Not shown here: 2 PTR test numbers and 3 numbers measured before Season 2 opened on 2026-08-18.`));
  assert.ok(html.includes(`<td class="rank"><span class="none">—</span></td>`), "a number with no rank says so");
  const numbersHTML = html.slice(html.indexOf('aria-labelledby="h-numbers"'), html.indexOf('aria-labelledby="h-set"'));
  assert.ok(!/data-letter|class="tier/.test(numbersHTML), "no number becomes a letter");
  // Sims in target order, named and dated.
  assert.ok(numbersHTML.indexOf('data-sim="1"') > 0 && numbersHTML.indexOf('data-sim="1"') < numbersHTML.indexOf('data-sim="8"'));
  assert.ok(numbersHTML.includes(`<b>Sim Source</b> · chart dated <time datetime="2026-12-05">2026-12-05</time> · sim tier MID2.`));

  // Other specs: same class and same role, never itself.
  assert.ok(html.includes(`<li><a href="frost-mage.html">Frost Mage</a></li>`), "another DPS spec");
  assert.ok(!html.includes(`href="holy-priest.html"`) && !html.includes(`href="out-law-zzspecprobe-ro-gue.html"`));

  // A spec with nothing on file still gets an honest page.
  const bare = renderSpecPage(plain, published, { template, phases, siteUrl: "https://example.test/" });
  assert.ok(bare.includes("Frost Mage is not rated in raid and not rated in Mythic+, among DPS specs."));
  assert.ok(bare.includes("No Season 2 number is on file for this spec yet.") && !bare.includes('id="h-set"') && !bare.includes("data-omitted"));
  assert.equal(specPageMeta(plain, published, { phases, siteUrl: "https://x.test/" }).description,
    "Frost Mage consensus for WoW Midnight Season 2 — unrated in raid and unrated in Mythic+ among DPS specs.");
  // Only promise a forecast when it exists and the cycle is open.
  assert.ok(!bare.includes("PTR forecast"));
  healer.projection = { raid: { tier: "A" } };
  const during = renderSpecPage(healer, published, { template, phases, siteUrl: "https://example.test/" });
  assert.ok(during.includes("See the 12.2 PTR forecast</a> and check for patch notes, expert takes and bug reports."));
  healer.projection = { raid: { tier: "A", confidence: "prior-only", parts: { evidenceWeight: 0 } } };
  assert.ok(!renderSpecPage(healer, published, { template, phases, siteUrl: "https://example.test/" }).includes("PTR forecast"),
    "no letter on the main page, so none is promised here");
  const between = renderSpecPage(healer, published, { template, phases: { ...phases, ptr: null }, siteUrl: "https://example.test/" });
  assert.ok(between.includes("Check for patch notes, expert takes and bug reports.") && between.includes("among healers"));
  assert.ok(!between.includes("PTR forecast"));
  // With no cycle open nothing is a PTR number by name alone.
  assert.equal(currentNumbers(hostile, { ...phases, ptr: null }).omitted.ptr, 1);
});

test("spec pages refuse what would break them: a shared address, an unusable name, a script, a missing or unknown placeholder", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const { hostile, plain, published } = fixture();
  const opts = { template, phases, siteUrl: "https://example.test/" };

  assert.deepEqual(specPagePlan(published).map(p => p.name),
    ["specs/frost-mage.html", "specs/holy-priest.html", "specs/out-law-zzspecprobe-ro-gue.html"], "class, then spec");
  assert.throws(() => specPagePlan({ specs: [plain, { ...plain, spec: "Frost!" }] }), /would share frost-mage\.html/);
  assert.throws(() => specPagePlan({ specs: [{ class: "!!!", spec: "???", role: "DPS" }] }), /no usable page name/);
  assert.equal(specPageLinksHTML({ specs: [] }), "", "no specs, no list");
  assert.ok(specPageLinksHTML(published).includes(`<li><a href="specs/out-law-zzspecprobe-ro-gue.html">Out&lt;law&gt;${MARK} Ro&quot;gue</a></li>`));

  assert.throws(() => renderSpecPage(hostile, published, { ...opts, siteUrl: undefined }), /siteUrl is required/);
  assert.throws(() => renderSpecPage(hostile, published, { ...opts, template: template.replace("__BODY__", "") }), /missing the __BODY__ placeholder/);
  assert.throws(() => renderSpecPage(hostile, published, { ...opts, template: template.replace("</body>", "__NOPE__</body>") }), /unknown placeholder __NOPE__/);
  assert.throws(() => renderSpecPage(hostile, published, { ...opts, template: template.replace("</body>", "<script>1</script></body>") }), /script-free by contract/);
  // The template itself holds no data and no script.
  assert.ok(!/<script/i.test(template));
  assert.ok(!/\b(?:Mage|Paladin|Icy Veins|Wowhead|Archon|Season \d|12\.\d)\b/.test(template.slice(template.indexOf("<body"))), "no spec, source or patch is written into the template's body");
});

test("spec and role summaries use same-role ties and only the latest comparable scores", async () => {
  const template = await readFile(path.join(ROOT, "src", "spec-page-template.html"), "utf8");
  const opts = { template, siteUrl: SITE_URL };
  const grade = score => ({ tier: "B", score, perSource: [] });
  const mage = (spec, raid) => ({ class: "Mage", spec, role: "DPS", consensus: { raid: grade(raid) } });
  const own = mage("Fire", 60);
  own.consensus.mplus = grade(55);
  const row = { raid: { from: 50, to: 60, delta: 10 }, mplus: { from: 55, to: 55, delta: 0 } };
  const period = { start: "2026-08-20", end: "2026-08-24", rows: { "Mage|Fire": row,
    "Mage|Frost": { raid: { from: 70, to: 60, delta: -10 } } } };
  const published = { specs: [own, mage("Frost", 60), mage("Arcane", 61), { ...mage("Other", 66), role: "Healer" }],
    history: { trends: { 7: [period] } }, sources: [] };
  const render = () => renderSpecPage(own, published, opts);
  assert.match(render(), /in raid \(tied for #2 of 3\)/);
  assert.match(render(), /Raid rose from 50 to 60 and Mythic\+ scored 55 on both dates/);
  const roles = renderRolePage("DPS", published, opts);
  assert.match(roles, /Largest net change · Fire Mage .*\+10 pts.*Frost Mage .*-10 pts/);
  assert.match(roles, /Mythic\+ rankings<\/h2>.*2026-08-20.*2026-08-24.*No net change/);
  assert.doesNotMatch(roles, /changes come/, "no saved votes, no cause");
  // The line also names the lists that moved this role's scores, from the two saved days (2026-12-25).
  const scales = { scales: { ten: { values: { A: 80, B: 60, C: 40 } } },
    consensus: { spreadThreshold: 40, bands: [{ min: 0, tier: "B" }] } };
  const day = (date, letters) => ({ date, sourceReceipts: { schemaVersion: 1, liveSeason: "s", scales,
    sources: ["One", "Two <b>"].map((name, i) => ({ id: "l" + i, name, kind: "tier-list", scale: "ten" })) },
    specs: Object.fromEntries(Object.entries(letters).map(([spec, [a, b, score]]) => ["Mage|" + spec, { consensus: { raid: "B" },
      scores: { raid: score }, consensusSources: { raid: ["l0", "l1"] }, sourceRatings: { raid: { l0: a, l1: b } } }])) });
  const cause = (from, to) => /<h2 id="raid">.*?<\/section>/s.exec(renderRolePage("DPS", published, { ...opts,
    snapshots: [day(period.end, to), day("2026-08-22", from), day(period.start, from)] }))[0];
  const start = { Fire: ["B", "C", 50], Frost: ["A", "B", 70], Arcane: ["B", "B", 60] };
  assert.match(cause(start, { ...start, Fire: ["A", "C", 60], Frost: ["B", "B", 60] }),
    /-10 pts<\/span> · The 2 changes come from One&#39;s list; no other list changed a letter\.<\/p>/);
  assert.match(cause(start, { ...start, Fire: ["A", "C", 60], Frost: ["A", "C", 60] }),
    /1 of the 2 changes comes from One&#39;s list and 1 from Two &lt;b&gt;&#39;s list\.<\/p>/);
  published.history.trends[7].unshift({ start: period.end, end: period.end, rows: {} });
  assert.doesNotMatch(render(), /class="recent"/);
  assert.doesNotMatch(renderRolePage("DPS", published, opts), /Largest net change/);
});
