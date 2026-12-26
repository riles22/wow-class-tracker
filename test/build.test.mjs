import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { build, eraTokensFor, forecastSummaryHTML, interactivePayload, isLateText, stripTemplateNotes, robotsTxt, SITE_URL, staticGridHTML, staticGridRows,
  STATIC_GRID_TOKEN, SPEC_PAGE_LINKS_TOKEN } from "../src/build.mjs";
import { buildPayload, buildRealmOf, comparePatchVersions, hasForecast, phasePatch, projectionFor, FORMER_PROJECTION_VERSION, PROJECTION_MODELS, PROJECTION_VERSION, SNAPSHOT_PHASE } from "../src/render.mjs";
import { consensusFromVotes, LABEL_FLIP_DUE, LABEL_FLIP_EXPECTED, NEXT_PATCH } from "../src/normalize.mjs";
import { inlineScripts } from "../src/html-safety.mjs";
import { specPageLinksHTML, specPageName, specPagePlan, SPEC_PAGE_DIR } from "../src/render-spec-page.mjs";
import { loadData } from "../src/validate.mjs";
import { leaderboardPartitions } from "../src/wcl-live.mjs";
import { VISIT_COUNTER } from "../src/analytics.mjs";
import { HOME_GZIP_LIMIT_KIB, gzipKiB } from "../src/page-weight.mjs";
import { INDEXNOW_KEY, INDEXNOW_KEY_FILE } from "../src/indexnow.mjs";
import { FONT_ASSETS, FONT_FILES } from "../src/fonts.mjs";
import { readPageData } from "../src/payload-pack.mjs";
import { entryHeadline } from "../src/opinions.mjs";
import { ISSUES_URL, SITE_NOTICE_TOKEN, TRADEMARK_NOTICE, contactNoticeHTML, siteNoticeLinesHTML } from "../src/site-notice.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("only standalone maintainer notes in authored style and script blocks are trimmed", () => {
  const source = [
    "/* visible text */", "<style>", "  /* two", "     lines */", "/*! license */",
    "a {color:red} /* inline */", "</style>", "<script>", "  // explanation",
    'const url = "https://example.org/";', "/* keep */ go();", "return", "/* note */", "42", "</script>"
  ];
  const expected = source.map((line, i) => [2, 3, 8, 12].includes(i) ? "" : line);
  assert.equal(stripTemplateNotes(source.join("\n")), expected.join("\n"));
});

// Leave room for scheduled data growth. Measure the real build on every platform
// without depending on network or device timing. Googlebot reads only the first 2 MB of a
// page, uncompressed, so the home page's raw limit (1,843,200 bytes) must stay below that:
// at the old 2240 KiB a page Google cut short still passed (2026-12-21).
function checkSize(name, html) {
  const [rawLimit, gzipLimit] = name === "index.html" ? [1800, HOME_GZIP_LIMIT_KIB] : [160, 24];
  const raw = Math.ceil(Buffer.byteLength(html) / 1024);
  const gzip = gzipKiB(html);
  assert.ok(raw <= rawLimit, `${name} is ${raw} KiB, above ${rawLimit} KiB`);
  assert.ok(gzip <= gzipLimit, `${name} is ${gzip} KiB compressed, above ${gzipLimit} KiB`);
}

test("interactive compression preserves the display inputs and the original report data", () => {
  const time = "2026-12-11T23:59:59.123Z";
  const day = "2026-12-11";
  const inputs = { testing: 0, dummy: null, ptrList: 63, general: 82, panel: null, evidenceWeight: 1.05 };
  // A v18 cell gives its inputs in points, and the page prints its chances to the nearest 5.
  const measured = { roleAverage: 60, points: { general: 12, keys: -3 }, voices: { general: 1 }, aged: 0, latestTuning: null,
    chance: 0.698, typical: 0.551, match: 0.45, evidenceWeight: 0.2, ptrListCount: 0, ptrListPublishers: [] };
  assert.deepEqual(interactivePayload({ specs: [{ projection: { raid: { score: 69, parts: measured }, mplus: { score: 60, parts: { ...measured, points: {}, chance: null, evidenceWeight: 0 } } } }] }).specs[0].projection, {
    raid: { score: 69, parts: { points: { general: 12, keys: -3 }, chancePct: 70, typicalPct: 55, evidenceWeight: 0.2 } },
    mplus: { score: 60, parts: { points: {}, chancePct: null, typicalPct: 55, evidenceWeight: 0 } } });
  const source = {
    specs: [{ projection: { raid: { score: 64, parts: { ...inputs, publisherShares: [] } }, mplus: null },
      metrics: [{ sample: { observedAt: time, oldestRun: null, newestRun: time, cap: 100, metric: "dps", difficulty: 5, size: 20 } }, { value: 1 }] }],
    wclCoverage: { checkedAt: time, cuts: [
      { status: "success", checkedAt: time, reason: "Usable leaderboard sample" },
      { status: "failed", checkedAt: null, reason: "Not collected" }
    ] }
  };
  const original = structuredClone(source);
  const page = interactivePayload(source);
  assert.deepEqual(page.specs[0].projection, { raid: { score: 64, parts: inputs }, mplus: null });
  assert.deepEqual(page.specs[0].metrics, [{ sample: { observedAt: day, oldestRun: null, newestRun: day, cap: 100 } }, { value: 1 }]);
  assert.deepEqual(page.wclCoverage, { checkedAt: time, cuts: [
    { status: "success", checkedAt: day }, original.wclCoverage.cuts[1]
  ] });
  assert.deepEqual(source, original);
});

test("build produces the tracker and fetchable launcher icons", async () => {
  /* Build into a temp root, never the shared dist/ (2026-10-06). node --test runs the test
     files concurrently, and the UI invariants and the CSP test in escaping.test.mjs read
     dist/index.html, so rebuilding it here made which page they read depend on timing.
     This is the smoke test of the real build, so the root gets every input `npm run build`
     reads: data/ and src/. */
  const { mkdtemp, cp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const root = await mkdtemp(path.join(tmpdir(), "tracker-build-"));
  try {
    await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
    await cp(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
    const result = await build(root);
    const html = await readFile(result.outPath, "utf8");

    assert.equal(result.specCount, 40);
    assert.ok(!html.includes("__DATA_JSON__"), "placeholder must be replaced");
    // Spot-check that data made it in:
    for (const name of ["Outlaw", "Devourer", "Mistweaver", "Beast Mastery"]) {
      assert.ok(html.includes(name), `missing spec ${name}`);
    }
    // Script-injection safety: neither part of the payload may contain a raw "</".
    for (const start of ["const DATA = ", "landText(["]) {
      const line = html.split("\n").find(l => l.startsWith(start));
      assert.ok(line, `${start} line missing`);
      assert.ok(!line.includes("</"), "payload must escape < characters");
    }
    const published = readPageData(html);
    assert.ok(Array.isArray(published.creatorCredits), "publication must carry credits from the complete archive");
    const full = buildPayload(await loadData(root));
    assert.deepEqual(published.ptrBuilds.builds, full.ptrBuilds.builds.map(({ highlights, ...entry }) => ({ ...entry, label: entryHeadline(entry.label) })),
      "the home page avoids shipping a second copy of the patch notes, and says of each entry only what it is");
    assert.ok(published.ptrBuilds.builds.every(b => b.label), "every entry keeps a headline");
    assert.deepEqual(published.specs.map(s => s.buildChanges), full.specs.map(s => s.buildChanges),
      "every scoped patch line stays in the corresponding drawer");
    assert.ok(published.creatorTakes.takes.every(t => !t.superseded) && published.creatorTakes.metaNotes.every(n => !n.superseded),
      "HTML serialization must use the compact publication payload");
    // The drawer's partition names come from the reviewed recipe, not from the template.
    assert.deepEqual(published.meta.wclPartitions, leaderboardPartitions());
    for (const { spec, name } of specPagePlan(published)) {
      assert.equal(spec.sharePath, name);
      const page = await readFile(path.join(root, "dist", name), "utf8");
      const grades = ["raid", "mplus"].map(b => spec.consensus?.[b]?.tier ?? "unrated");
      assert.ok(page.includes(`property="og:title" content="${spec.spec} ${spec.class} · Raid ${grades[0]} · Mythic+ ${grades[1]}"`));
    }

    const icons = [
      { name: "favicon-192.png", rel: "icon", width: 192, height: 192 },
      { name: "apple-touch-icon.png", rel: "apple-touch-icon", width: 180, height: 180 },
    ];
    for (const icon of icons) {
      // The site is served from the root of its own domain (wowspectracker.com, since 2026-12-07).
      const href = `/${icon.name}`;
      const link = `<link rel="${icon.rel}" type="image/png" sizes="${icon.width}x${icon.height}" href="${href}">`;
      assert.ok(html.includes(link), `missing exact ${icon.name} link`);
      const liveUrl = new URL(href, "https://wowspectracker.com/index.html");
      assert.equal(liveUrl.pathname, href, `${icon.name} must sit at the site root`);
      // The footer's contact link names the repository on github.com, which shares the old
      // project path's text; it is removed by its exact address, so any other use still fails.
      assert.ok(!html.replaceAll(ISSUES_URL, "").includes("/wow-class-tracker/"), "no link may still use the old Pages project path");

      const source = await readFile(path.join(ROOT, "src", "assets", icon.name));
      const built = await readFile(path.join(root, "dist", icon.name));
      assert.deepEqual(built, source, `${icon.name} must be copied byte-for-byte`);
      assert.deepEqual([...built.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `${icon.name} must be a PNG`);
      assert.equal(built.readUInt32BE(16), icon.width, `${icon.name} width mismatch`);
      assert.equal(built.readUInt32BE(20), icon.height, `${icon.name} height mismatch`);
    }

    /* /favicon.ico: what a crawler or a link-preview tool asks the site's root for without
       reading the page. The build ships it; no page links it. */
    const ico = await readFile(path.join(root, "dist", "favicon.ico"));
    assert.deepEqual(ico, await readFile(path.join(ROOT, "src", "assets", "favicon.ico")), "favicon.ico must be copied byte-for-byte");
    assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2)], [0, 1], "favicon.ico must be an ICO file");
    const icoImages = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
      const at = 6 + 16 * i;
      assert.ok(ico.readUInt32LE(at + 12) + ico.readUInt32LE(at + 8) <= ico.length, "every image the directory names is inside the file");
      return `${ico[at]}x${ico[at + 1]}@${ico.readUInt16LE(at + 6)}`;
    });
    assert.deepEqual(icoImages, ["16x16@32", "32x32@32", "48x48@32"], "favicon.ico holds the mark at 16, 32 and 48px, with alpha");
    assert.ok(!/favicon\.ico/.test(html), "no page links favicon.ico: the SVG and PNG links stay the page's icons");

    const csp = /<meta[^>]+Content-Security-Policy[^>]+content="([^"]*)"/i.exec(html)?.[1] ?? "";
    assert.match(csp, /(?:^|;)\s*default-src 'none'\s*(?:;|$)/, "CSP must retain default-src 'none'");
    /* The visit counter (src/analytics.mjs) is the policy's only outside script, its only
       outside image and its only connection: one pinned script file and one endpoint. */
    const directive = name => csp.split(";").map(part => part.trim()).find(part => part.startsWith(name + " "))?.split(/\s+/).slice(1) ?? [];
    assert.deepEqual(directive("img-src"), ["'self'", "data:", VISIT_COUNTER.endpoint], "CSP must allow only same-origin and inline icons, and the counter's pixel");
    assert.deepEqual(directive("connect-src"), [VISIT_COUNTER.endpoint], "the only connection is the counter's endpoint");
    assert.deepEqual(directive("script-src").filter(source => !/^'sha256-[A-Za-z0-9+/=]+'$/.test(source)), [VISIT_COUNTER.script], "the only script that is not an authored inline block is the counter's pinned file");
    assert.match(VISIT_COUNTER.script, /^https:\/\/gc\.zgo\.at\/count\.v\d+\.js$/, "the counter script is a versioned file, so its bytes cannot change under the hash");
    assert.match(VISIT_COUNTER.integrity, /^sha384-[A-Za-z0-9+/]{64}$/, "and it carries an integrity hash");
    for (const value of Object.values(VISIT_COUNTER)) {
      assert.equal(html.split(JSON.stringify(value)).length, 2, `${value} is written into the head script exactly once`);
    }
    assert.doesNotMatch(html, /__GC_[A-Z]+__/, "no counter placeholder is left in the page");

    /* The footer's fan-site notice (src/site-notice.mjs): whose the game's names are, that
       the site is not Blizzard's, and where a correction or removal request goes. */
    assert.equal(html.split(siteNoticeLinesHTML({ newTab: true })).length, 2, "the tracker's footer carries the notice exactly once");
    assert.ok(!html.includes(SITE_NOTICE_TOKEN), "no notice placeholder is left in the page");
    assert.match(TRADEMARK_NOTICE, /trademarks? of Blizzard Entertainment, Inc\./);
    assert.match(TRADEMARK_NOTICE, /not affiliated with or endorsed by Blizzard Entertainment\.$/);
    assert.equal(ISSUES_URL, "https://github.com/riles22/wow-class-tracker/issues", "the contact route is this repository's public issues page");
    assert.ok(contactNoticeHTML().includes(`href="${ISSUES_URL}"`) && !contactNoticeHTML().includes("target="), "a script-free page's link opens in place");

    /* Era tokens (2026-08-11): the masthead/footer era prose is substituted at build time
       from PHASES, so the launch-day label flip and the season flip need no template edits.
       Expectations are COMPUTED from PHASES rather than written as literals, so this test
       follows every flip instead of going stale — what it pins is the WIRING: each token
       replaced (build throws on a missing one), none left unsubstituted, and the era the
       page announces always matching the era vocabulary that governs the data. */
    const { PHASES } = await import("../src/normalize.mjs");
    assert.ok(html.includes(`“${PHASES.patchName}”`), "the masthead stamp names the live patch");
    const seasonName = s => `Season ${PHASES.seasonOrder.indexOf(s) + 1}`;
    const eraDisplay = PHASES.ptr ? PHASES.ptr.label : (PHASES.livePatch?.label ?? PHASES.liveLabel);
    // the chip carries a full and a short form since the 2026-08-22 bar compression
    assert.ok(html.includes(`<span class="pc-full">${eraDisplay} — ${PHASES.patchName.toUpperCase()}</span>`),
      "masthead chip must carry the PHASES-derived era");
    /* While a cycle is open, from its first day on the PTR until the season switch, the chip opens its
       forecast and its phone form says so, and one summary of it is in the page (2026-12-23, 2026-12-25). */
    const cycleOpen = !PHASES.ptrSunset && !!PHASES.ptr;
    assert.ok(html.includes(`<span class="pc-short">${cycleOpen ? eraDisplay.replace(/ PTR$/, "") + " forecast" : eraDisplay}</span>`),
      "…and its phone form must carry the patch too, so attribution survives a mobile screenshot");
    assert.equal(html.split('<a class="patchchip" href="#forecast-summary"').length - 1, cycleOpen ? 1 : 0, "the chip is a link only while there is a forecast to open, and works without scripts");
    assert.equal(html.split('id="forecast-summary"').length - 1, cycleOpen ? 1 : 0);
    // The release date the page gives is the one the heartbeat waits for (owner order 2026-12-25).
    if (cycleOpen && PHASES.ptr.label === `${LABEL_FLIP_EXPECTED} PTR` && LABEL_FLIP_DUE)
      assert.ok(html.includes(` ${LABEL_FLIP_EXPECTED} ${NEXT_PATCH.mayMove ? "around" : "on"} <time datetime="${LABEL_FLIP_DUE}">`));
    // Texts the page's script fills are already in the served page (audit 2026-12-25).
    assert.doesNotMatch(html, /<span class="(?:fcpatch|spreadnote)"><\/span>/);
    assert.ok(html.includes(`${PHASES.liveLabel} / ${seasonName(PHASES.liveSeason)}`), "baseline line must carry liveLabel + season");
    /* The feed heading: an open PTR cycle's build feed carries its patch label; between
       cycles it is named for the SEASON (2026-09-25), because the list is the season's feed
       and 12.1.5's entries join 12.1's in it after launch. This expectation changed with that
       decision. */
    const feedHeading = PHASES.ptr ? `${eraDisplay} build feed` : `${seasonName(PHASES.liveSeason)} patch feed`;
    assert.ok(html.includes(`>${feedHeading}<`), `patch-feed heading must read "${feedHeading}"`);
    assert.ok(!/__ERA_[A-Z_]+__/.test(html), "no era token may survive substitution");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a mid-season livePatch moves the comparison date label and live display tokens only", async () => {
  /* PHASES.livePatch was dormant (null) until the 12.1.5 launch commit set it; this test
     was built before that commit so the launch edit was a known quantity. `since` below is
     a test fixture date, not a release date: the build never reads it.
     Both sides are fixtures with ptr AND livePatch forced, never the real PHASES as-is.
     Built from the real object, "dormant" and "launched" become the same thing once the
     launch commit sets livePatch (nothing would move, 2026-09-25 review), and a later PTR
     cycle's ptr would outrank the fixture. Forced, this proves the same thing before the
     launch commit, after it and during a PTR cycle, so its assertions needed no edit at
     launch (the launch commit's deliberate edits are listed beside livePatch in docs/project-record.md).
     Its copy of the feed did: see the filter before the dormant build below. */
  const { PHASES, displayedLivePatch } = await import("../src/normalize.mjs");
  // A patch inside whichever season is live: 12.1.5 in Season 2 (derived 2026-12-21).
  const livePatch = { label: `${PHASES.liveLabel}.5`, since: "2026-12-01" };
  const between = { ...PHASES, ptr: null, livePatch: null };
  const dormant = eraTokensFor(between);
  const launched = eraTokensFor({ ...between, livePatch });

  assert.equal(launched.__ERA_CHIP__, `${livePatch.label} — ${PHASES.patchName.toUpperCase()}`);
  assert.equal(launched.__ERA_SHORT__, livePatch.label);
  assert.equal(launched.__ERA_TRACKED_STAMP__, `<b>Live:</b> ${livePatch.label} “${PHASES.patchName}”`);
  // The baseline names the consensus SEASON, which a mid-season patch does not restart.
  assert.equal(launched.__ERA_BASELINE__, `${PHASES.liveLabel} / Season ${PHASES.seasonOrder.indexOf(PHASES.liveSeason) + 1}`);
  assert.ok(!launched.__ERA_BASELINE__.includes(livePatch.label), "the baseline must stay on liveLabel");
  const moved = Object.keys(launched).filter(k => launched[k] !== dormant[k]).sort();
  assert.deepEqual(moved, ["__ERA_CHIP__", "__ERA_SHORT__", "__ERA_TRACKED_STAMP__"],
    "only the three patch-naming tokens may read livePatch");
  // An open PTR cycle still outranks it, exactly as before livePatch existed.
  const ptr = { marker: "12.2 PTR", label: "12.2 PTR" };
  const preview = eraTokensFor({ ...between, ptr, ptrSunset: false });
  assert.match(preview.__ERA_TITLE__, /Live S\d+ \+ 12\.2 PTR Forecast/);
  assert.match(preview.__ERA_DESCRIPTION__, /live WoW Midnight Season \d+.*12\.2 PTR forecast/);
  assert.deepEqual([preview.__ERA_CHIP__.split(" — ")[0], preview.__ERA_SHORT__], ["12.2 PTR", "12.2 forecast"], "the phone chip says what it opens");
  // Launch week (owner decision 2026-12-25): the words people search for stay until the season switch.
  const launch = eraTokensFor({ ...between, ptr: { ...ptr, label: "12.2" } });
  assert.match(launch.__ERA_TITLE__, /Live S\d+ \+ 12\.2 Forecast/);
  assert.match(launch.__ERA_DESCRIPTION__, /live WoW Midnight Season \d+.*12\.2 forecast/);
  assert.match(launch.__ERA_CHIP_OPEN__, /<a class="patchchip" href="#forecast-summary"/);
  assert.deepEqual([launch.__ERA_CHIP__.split(" — ")[0], launch.__ERA_SHORT__], ["12.2", "12.2 forecast"]);
  assert.doesNotMatch(Object.values(launch).join(), /PTR/);
  for (const closed of [dormant, eraTokensFor({ ...between, ptr, ptrSunset: true })]) {
    assert.doesNotMatch(closed.__ERA_TITLE__ + closed.__ERA_DESCRIPTION__, /PTR|forecast/i);
  }
  assert.deepEqual(eraTokensFor({ ...between, ptr, livePatch }), eraTokensFor({ ...between, ptr }));

  /* The whole page. Build into a temp root, never the shared dist/, twice: with the REAL
     PHASES.livePatch forced to null, then set to the fixture (the launch edit's exact
     effect: the payload builder sees it too). PHASES.ptr stays as it really is, so the
     expected swaps come from the real ptr state: the three tokens between cycles, none at
     all while a PTR cycle is open. The live comparison patch is independent of the PTR chip. With
     those swapped back, the page must be byte-identical to the dormant build: same
     payload, so the same column qualifiers, drawer headings and frozen-forecast qualifier
     ("<patch> forecast — saved <date>", computed client-side from the payload), and the same
     CSP hashes. */
  const pageDormant = eraTokensFor({ ...PHASES, livePatch: null });
  const pageLaunched = eraTokensFor({ ...PHASES, livePatch });
  const pageMoved = Object.keys(pageLaunched).filter(k => pageLaunched[k] !== pageDormant[k]).sort();
  assert.deepEqual(pageMoved, PHASES.ptr ? [] : moved);
  const markup = {
    __ERA_CHIP__: v => `<span class="pc-full">${v}</span>`,
    __ERA_SHORT__: v => `<span class="pc-short">${v}</span>`,
    __ERA_TRACKED_STAMP__: v => `<span>${v}</span>`,
  };
  const { mkdtemp, cp, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const root = await mkdtemp(path.join(tmpdir(), "tracker-livepatch-"));
  const saved = PHASES.livePatch;
  try {
    await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
    await cp(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
    /* Since the 12.1.5 launch the real feed holds entries naming 12.1.5 (its patch notes),
       and validation refuses those with livePatch null, because the displayed live patch
       then falls back to liveLabel. Found when the launch commit logged the notes: the
       dormant build threw before comparing anything. Both builds read this copy, so make it
       valid in both states and the comparison still isolates livePatch. Patch notes and PTR
       entries must carry `patch`, so they leave the copy; on a live entry the field is
       optional, so only the field goes, which keeps any official-notes reference to the
       entry intact. An open cycle's PTR entries are bounded by the cycle's patch, not the
       live one, so they stay. The smoke test above builds the whole feed. */
    const feedPath = path.join(root, "data", "ptr-builds.json");
    const feed = JSON.parse(await readFile(feedPath, "utf8"));
    const dormantCeiling = displayedLivePatch({ ...PHASES, livePatch: null });
    feed.builds = feed.builds.flatMap(b => {
      if (b.patch == null || comparePatchVersions(b.patch, dormantCeiling) <= 0) return [b];
      const ptrLane = b.kind !== "patch-notes" && buildRealmOf(b) === "ptr";
      if (ptrLane && PHASES.ptr) return [b];
      if (ptrLane || b.kind === "patch-notes") return [];
      const { patch, ...rest } = b;
      return [rest];
    });
    await writeFile(feedPath, JSON.stringify(feed, null, 2) + "\n");
    PHASES.livePatch = null;
    const before = await readFile((await build(root)).outPath, "utf8");
    PHASES.livePatch = livePatch;
    const after = await readFile((await build(root)).outPath, "utf8");
    PHASES.livePatch = saved;

    const swaps = pageMoved.map(k => [markup[k](pageLaunched[k]), markup[k](pageDormant[k])]);
    const comparisonPatch = patch => `data-comparison-patch="${displayedLivePatch({ ...PHASES, livePatch: patch })}"`;
    assert.ok(after.includes(comparisonPatch(livePatch)));
    let restored = after.replace(comparisonPatch(livePatch), comparisonPatch(null));
    for (const [from, to] of swaps) {
      assert.equal(after.split(from).length - 1, 1, `the launched page must carry ${from} exactly once`);
      restored = restored.replace(from, to);
    }
    if (restored !== before) {
      let i = 0;
      while (i < before.length && restored[i] === before[i]) i++;
      assert.fail(`with livePatch set, only the live display tokens and comparison patch may change; first difference at ` +
        `${i}: ${JSON.stringify(before.slice(Math.max(0, i - 80), i + 80))} vs ${JSON.stringify(restored.slice(Math.max(0, i - 80), i + 80))}`);
    }
    const payloadOf = readPageData;
    const published = payloadOf(after);
    assert.ok(!("livePatch" in published.meta.phases), "livePatch is display-only and never ships to the page");
    assert.equal(published.meta.phases.liveLabel, PHASES.liveLabel);
    // The browser tests check the rendered qualifier. Its patch must come from the
    // declaration, never the display-only mid-season patch.
    assert.deepEqual(published.meta.frozenForecast, payloadOf(before).meta.frozenForecast);
    if (published.meta.frozenForecast) {
      assert.equal(phasePatch(published.meta.frozenForecast.declaredPhase), phasePatch(SNAPSHOT_PHASE));
    }
  } finally {
    PHASES.livePatch = saved;
    await rm(root, { recursive: true, force: true });
  }
});

test("the build feed's live-patch ceiling is the patch the Live: stamp names", async () => {
  /* validate.mjs bounds live feed entries by normalize.mjs displayedLivePatch; the page
     says which patch is live in build.mjs's "Live:" stamp. They are separate code, so this
     holds them in step in every state the stamp reads "Live:" — between cycles, with a
     mid-season livePatch, and a cycle whose label dropped " PTR" at launch (24532b5 ran
     label "12.1" beside liveLabel "12.0.7" for seven days). While the label carries " PTR"
     the stamp reads "PTR:" and the live patch stays livePatch, else liveLabel. */
  const { PHASES, displayedLivePatch } = await import("../src/normalize.mjs");
  const livePatch = { label: "12.1.5", since: "2026-12-01" };
  const states = [
    { ...PHASES, ptr: null, livePatch: null },
    { ...PHASES, ptr: null, livePatch },
    { ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2" }, livePatch: null },
    { ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2" }, livePatch },
  ];
  for (const s of states) {
    const stamp = /^<b>Live:<\/b> (\S+) /.exec(eraTokensFor(s).__ERA_TRACKED_STAMP__);
    assert.ok(stamp, `the stamp reads "Live:" in ${JSON.stringify({ ptr: s.ptr, livePatch: s.livePatch })}`);
    assert.equal(displayedLivePatch(s), stamp[1]);
  }
  for (const p of [null, livePatch]) {
    const open = { ...PHASES, ptr: { marker: "12.2 PTR", label: "12.2 PTR" }, livePatch: p };
    assert.match(eraTokensFor(open).__ERA_TRACKED_STAMP__, /^<b>PTR:<\/b> 12\.2 /);
    assert.equal(displayedLivePatch(open), p?.label ?? PHASES.liveLabel);
  }
});

test("the frozen forecast artifact loads, and a phase-MATCHED artifact is INERT", async () => {
  /* The inertness guarantee, stated so it holds at EVERY phase — the first version of this
     test asserted the ON-DISK artifact is inert, which is only true before the flip: the
     moment SNAPSHOT_PHASE moves, that assertion becomes 08-18's first red test (the review
     measured 31 flip-state failures, and this was the only one B6 itself added). What the
     lane actually guarantees is conditional: an artifact whose phase IS the running phase
     changes nothing. Synthesize that state instead of borrowing it from the calendar. */
  const data = await loadData(ROOT);
  assert.ok(data.frozenForecast, "the latest frozen artifact should load (data/forecasts/)");
  assert.equal(data.frozenForecast.kind, "frozen-forecast");

  const { PHASES } = await import("../src/normalize.mjs");
  const patch = phasePatch(SNAPSHOT_PHASE), cycle = { marker: `${patch} PTR`, since: "2026-12-03" };
  const onPtr = { ...PHASES, ptr: PHASES.ptr && { ...cycle, label: cycle.marker } };   // the label before launch day
  const matched = { ...data.frozenForecast, phase: SNAPSHOT_PHASE };   // "pre-flip", whatever today is
  const withArtifact = buildPayload({ ...data, frozenForecast: matched, phases: onPtr });
  const without = buildPayload({ ...data, frozenForecast: null, phases: onPtr });
  assert.equal(withArtifact.meta.frozenForecast, null, "a phase-matched artifact must send no frozen-mode signal to the page");
  assert.equal(JSON.stringify(withArtifact.specs), JSON.stringify(without.specs),
    "a phase-matched artifact must not alter a single spec");

  /* Launch week (owner decision 2026-12-25): from the launch label on, every published letter is the
     saved one. Without a saved file of this patch the computed forecast stays as it was. */
  const launched = { ...PHASES, ptr: { ...cycle, label: patch } };
  const saved = buildPayload({ ...data, frozenForecast: matched, phases: launched });
  assert.equal(saved.meta.frozenForecast.date, matched.date);
  for (const s of saved.specs) for (const b of ["raid", "mplus"]) {
    const cell = matched.cells[`${s.class}|${s.spec}`]?.[b] ?? null;
    assert.deepEqual([s.projection?.[b]?.tier, s.projection?.[b]?.score], [cell?.tier, cell?.score], `${s.spec} ${s.class} ${b}`);
  }
  const letters = specs => JSON.stringify(specs.map(s => s.projection));
  const unsaved = frozenForecast => buildPayload({ ...data, frozenForecast, phases: launched });
  assert.equal(unsaved({ ...matched, phase: "0.0-ptr" }).meta.frozenForecast, null, "another patch's file is not this forecast");
  assert.equal(letters(unsaved({ ...matched, phase: "0.0-ptr" }).specs), letters(unsaved(null).specs));
  if (PHASES.ptr) assert.equal(letters(unsaved(null).specs), letters(without.specs), "the label alone moves no letter");

  /* And the activation side, same synthesis: a phase-MISMATCHED artifact (with no PTR
     cycle open) substitutes every covered cell. Guarded on PHASES.ptr because activation
     requires no open cycle — pre-flip (ptr non-null) this leg would be vacuously inert. */
  if (!PHASES.ptr) {
    const moved = { ...data.frozenForecast, phase: `${SNAPSHOT_PHASE}-ended` };
    const active = buildPayload({ ...data, frozenForecast: moved });
    assert.ok(active.meta.frozenForecast, "a phase-mismatched artifact must activate the frozen lane");
    const covered = active.specs.find(s => moved.cells[`${s.class}|${s.spec}`]?.raid);
    assert.match(covered.projection.raid.basis, /^Saved on \d{4}-\d{2}-\d{2}, before release — /);
  }
});

test("every PTR metric-name key resolves against real data (2026-08-08)", async () => {
  /* These strings are LOOKUP KEYS, not labels: a mismatch against data/specs.json renders an
     empty series with no error, no empty state, nothing. The template used to hand-type its own
     second copy of all eight, so the contract lived in two files nothing compared — renaming a
     metric, or flipping PHASES.ptr at launch, would update one and quietly break the other.
     They are derived in one place now (PTR_METRIC_NAMES) and shipped as meta.ptrMetricNames;
     this test is what makes the drift loud instead of silent. */
  const data = await loadData(ROOT);
  const payload = buildPayload(data);
  const names = payload.meta.ptrMetricNames;
  /* Between cycles (PHASES.ptr null — post-flip, pre-12.2-thread) there is no marker to
     derive keys from, and the honest payload value is null: the page has no PTR series
     to look up, and shipping stale keys would be the exact drift this test exists to
     catch. The resolution walk below reactivates by itself when the next cycle opens. */
  const { PHASES } = await import("../src/normalize.mjs");
  if (!PHASES.ptr) {
    assert.equal(names, null, "no PTR phase → meta.ptrMetricNames must be null, not stale keys");
    return;
  }
  assert.ok(names, "meta.ptrMetricNames must ship while a PTR phase exists");

  const known = new Set();
  for (const spec of data.specs) for (const m of spec.metrics ?? []) known.add(m.name);
  const marker = payload.meta.phases?.ptr?.marker;

  // Every non-null key must name a series that actually exists in the data.
  const unresolved = [];
  for (const [series, byRole] of Object.entries(names)) {
    for (const [role, name] of Object.entries(byRole)) {
      if (name == null) continue;
      if (!known.has(name)) unresolved.push(`${series}.${role} → ${JSON.stringify(name)}`);
    }
  }
  /* A cycle that has just opened has no series of its own yet (2026-12-01): no stored
     metric carries its marker, so every key is unresolved and that is the honest state,
     not drift. The page renders each as "no such measurement". The walk re-arms the day
     the first series carrying the marker lands.
     The contract still lists every family 12.1 had, and 12.2 collects fewer, so the 12.2
     recipe declares its own (COLLECTED_SERIES, 2026-12-17). A stored
     series carrying the marker must be a declared one, so a misspelled or undeclared series
     still fails here. Another cycle's
     recipe has to declare its families too; until it does, every key is held to the data. */
  const cycleNames = [...known].filter(name => marker != null && name.includes(marker));
  if (cycleNames.length) {
    const { RECIPE, COLLECTED_SERIES } = await import("../src/wcl-ptr-capture.mjs");
    const every = Object.entries(names).flatMap(([family, byRole]) => Object.keys(byRole).map(role => `${family}.${role}`));
    const declared = RECIPE.marker === marker ? COLLECTED_SERIES : every;
    const nameOf = key => names[key.split(".")[0]][key.split(".")[1]];
    // A declared series can be held for too few runs, so it may be absent; but if this recipe is
    // not the open cycle's, every key is expected, as before.
    if (RECIPE.marker !== marker) assert.deepEqual(unresolved, [], "PTR series keys that match no metric in data/specs.json");
    const allowed = new Set(declared.map(nameOf));
    assert.deepEqual(cycleNames.filter(name => !allowed.has(name)), [],
      "stored PTR series that no declared family names");
  }

  // And they must carry the current phase's marker — the launch flip has to move them.
  if (marker) {
    for (const byRole of Object.values(names)) {
      for (const name of Object.values(byRole)) {
        if (name != null) assert.ok(name.includes(marker), `${name} does not carry the phase marker ${marker}`);
      }
    }
  }
});

function assertPriorOnlyBands(consensus, forecast, bands, cell) {
  // The payload score is a whole number. Only the individual votes retain the exact mean.
  const votes = consensus.perSource;
  assert.ok(votes.length, `${cell}: no votes behind the live consensus`);
  const mean = votes.reduce((sum, vote) => sum + vote.score, 0) / votes.length;
  const bandOf = score => bands.find(b => score >= b.min)?.tier ?? null;
  assert.equal(consensus.tier, bandOf(mean), `${cell}: live tier uses the exact mean`);
  assert.ok(Math.abs(consensus.score - mean) < 1, `${cell}: live score is the mean as a whole number`);
  assert.equal(bandOf(consensus.score), consensus.tier, `${cell}: the live score sits in its own letter's band`);
  assert.equal(forecast.score, consensus.score, `${cell}: prior-only score matches the live score`);
  assert.equal(forecast.tier, consensus.tier, `${cell}: with no evidence the forecast keeps the live letter`);
}

test("a half-point below the cutoff reads B 57, and a prior-only forecast keeps the B", () => {
  const bands = [{ tier: "A", min: 58 }, { tier: "B", min: 0 }];
  const scales = { consensus: { bands, spreadThreshold: 20 } };
  const votes = [82, 48, 52, 48].map((score, i) => ({ source: `source-${i}`, score }));
  const mplus = consensusFromVotes(votes, scales);
  const spec = { class: "Monk", spec: "Brewmaster", role: "Tank", consensus: { mplus } };
  // v15, the last model whose evidence-free forecast repeats the live grade.
  const forecast = projectionFor(spec, "mplus", scales, [], [], [], null, undefined, PROJECTION_MODELS[15]);
  assert.equal(forecast.confidence, "prior-only");
  assertPriorOnlyBands(mplus, forecast, bands, "Brewmaster Monk mplus");
  assert.deepEqual([mplus.tier, forecast.score, forecast.tier], ["B", 57, "B"]);
});

test("a cycle that opens with no evidence of its own reads live standing and nothing else, and says so (audit F8)", async () => {
  /* THE ACCEPTANCE TEST for opening a PTR cycle (2026-12-01, audit 2026-10-04 F8;
     docs/122-ptr-cycle-runbook.md Phase 1). Opening a cycle is one edit to PHASES.ptr, and
     it used to re-arm the forecast on whatever the LAST cycle left on file. Simulated for
     12.2 on 2026-12-01 against that day's data: 29 of 80 forecast cells left the live
     consensus letter with no 12.2 evidence anywhere, moved by 12.1 writeups, 12.1 Dummy
     Dome rows, a tally over 12.1 PTR builds and live Season 2 tuning, and meta reads of the
     live season.
     So: open a cycle that nothing on file can belong to, a marker no take or series
     carries and a start date after every stored date, and build the real data through it.
     The published forecast (v18) may then read one thing, how the spec does today: the top-key
     ratings in M+ and the live lists for raid tanks. Such a cell says that is all it has, and a
     cell without even that prints no letter. Beside it the unpublished v17 has to print no letter
     at all, and v15 has to be the live consensus and say so. This runs against whatever data is
     committed, so it holds on every night between cycles, and it is the check to run before an
     open commit. */
  const { PHASES } = await import("../src/normalize.mjs");
  const data = await loadData(ROOT);
  const phases = { ...PHASES, ptr: { marker: "99.9 PTR", label: "99.9 PTR", since: "2999-01-01" } };
  const payload = buildPayload({ ...data, phases });
  assert.deepEqual(payload.meta.phases.ptr, phases.ptr, "the synthetic cycle reached the payload");
  assert.equal(payload.meta.frozenForecast, null, "an open cycle renders the live computation, not the frozen artifact");

  let cells = 0, priorOnly = 0, open = 0, standing = 0;
  for (const spec of payload.specs) {
    const who = `${spec.spec} ${spec.class}`;
    assert.equal(spec.outlook, undefined, `${who}: an outlook arrow with no evidence of this cycle`);
    assert.equal(spec.ptrDummy?.score, undefined, `${who}: a Dummy Dome composite from a closed cycle`);
    assert.equal(spec.ptrDummy?.rank, undefined, `${who}: a Dummy Dome rank from a closed cycle`);
    assert.deepEqual((spec.buildChanges ?? []).filter(c => c.realm === "ptr"), [],
      `${who}: the PTR list holds another cycle's builds`);
    for (const bracket of ["raid", "mplus"]) {
      const consensus = spec.consensus?.[bracket];
      const now = spec.projection?.[bracket] ?? null;
      const p = spec.formerProjection?.[bracket] ?? null, rival = spec.rivalProjection?.[bracket] ?? null;
      const cell = `${who} ${bracket}`;
      if (now) {
        const { ptrList, ...points } = now.parts.points;
        const allowed = bracket === "mplus" ? ["keys"] : spec.role === "Tank" ? ["standing"] : [];
        assert.deepEqual(Object.keys(points).filter(k => !allowed.includes(k)), [], `${cell}: an input no cycle is behind`);
        assert.deepEqual([now.parts.voices, now.parts.aged], [{}, 0], `${cell}: an opinion`);
        if (ptrList == null) {
          if (allowed.length) open++;
          const read = Object.keys(points).length > 0;
          assert.equal(now.confidence, read ? "prior-only" : "none", `${cell}: it must say what it rests on`);
          assert.equal(hasForecast(now), read, `${cell}: a letter printed with nothing behind it`);
          if (read) standing++;
          else assert.equal(now.score, now.parts.roleAverage, `${cell}: the average of its role`);
        }
      }
      if (consensus?.score == null) {
        // no live letter to carry forward; only a next-patch list could make a forecast
        if (p) assert.ok(p.parts.ptrList != null, `${cell}: a forecast from nothing`);
        continue;
      }
      cells++;
      assert.ok(now && p, `${cell}: no forecast although a live consensus exists`);
      for (const { parts } of [p, rival]) {
        assert.equal(parts.testing, null, `${cell}: a testing percentile`);
        assert.equal(parts.dummy, null, `${cell}: a Dummy Dome term`);
      }
      assert.deepEqual([p.parts.generalCreators, p.parts.panelCreators], [0, 0], `${cell}: an opinion`);
      assert.equal(rival.parts.shift, 0, `${cell}: an outlook shift`);
      assert.equal(rival.parts.expertShrunk, null, `${cell}: an expert panel`);
      assert.equal(rival.parts.expertAdjRequested, 0, `${cell}: an expert adjustment`);
      assert.equal(rival.parts.nudgeRequested, 0, `${cell}: a meta nudge`);
      /* A next-patch tier list (an era:"ptr" source, or an outlet already publishing next
         season's letters) is evidence of the coming patch whenever it was fetched, and is
         the one input left. None exists as this is written; a cell one reaches is checked
         for the inputs above and not for its letter. */
      if (p.parts.ptrList != null) continue;
      priorOnly++;
      assert.equal(p.confidence, "prior-only", `${cell}: nothing moved it, and it must say so`);
      assert.equal(hasForecast(p, FORMER_PROJECTION_VERSION), false, `${cell}: v17 had nothing to go on`);
      assert.equal(rival.confidence, "prior-only", cell);
      assertPriorOnlyBands(consensus, rival, data.scales.consensus.bands, cell);
    }
  }
  assert.ok(cells > 0, "no consensus cell at all: this test proved nothing");
  // In the weeks before the flip every spec can have a next-season list, and then no cell rests on
  // standing alone. The nightly runs this suite in those weeks too (rehearsal, 2026-12-23).
  assert.ok(standing > 0 || open === 0, "no cell reads live standing: this test proved nothing about it");
  if (!payload.specs.some(s => ["raid", "mplus"].some(b => s.formerProjection?.[b]?.parts.ptrList != null))) {
    assert.equal(priorOnly, cells, "with no next-patch list every cell is prior-only");
  }

  /* And a cycle that records no start date reads nothing either: with no `since`, no dated
     item can be shown to belong to it. (An undated open is refused by the PHASES pin in
     test/normalize.test.mjs; this is the model failing closed underneath it.) */
  const undated = buildPayload({ ...data, phases: { ...PHASES, ptr: { marker: "99.9 PTR", label: "99.9 PTR" } } });
  for (const spec of undated.specs) {
    assert.equal(spec.outlook, undefined, `${spec.spec} ${spec.class}: an outlook with no cycle start on record`);
    for (const bracket of ["raid", "mplus"]) {
      const now = spec.projection?.[bracket], p = spec.formerProjection?.[bracket];
      if (now && now.parts.points.ptrList == null) assert.ok(["prior-only", "none"].includes(now.confidence), `${spec.spec} ${spec.class} ${bracket}: ${now.confidence}`);
      if (p && p.parts.ptrList == null) assert.equal(p.confidence, "prior-only");
    }
  }
});

test("a frozen artifact of another patch never becomes the forecast column (stale-artifact guard)", async () => {
  /* docs/s2-flip-runbook.md, "12.2-cycle note". After the Season 3 flip the column is the
     12.2 cycle's own artifact. If that freeze is missed, the newest artifact on disk is
     still 12.1's, and it must not come back as the Season 3 forecast. */
  const { PHASES } = await import("../src/normalize.mjs");
  const data = await loadData(ROOT);
  const closed = { ...PHASES, ptr: null };
  const ownPatch = { ...data.frozenForecast, phase: `${phasePatch(SNAPSHOT_PHASE)}-ptr` };
  const otherPatch = { ...data.frozenForecast, phase: "0.0-ptr" };
  if (ownPatch.phase !== SNAPSHOT_PHASE) {
    assert.ok(buildPayload({ ...data, frozenForecast: ownPatch, phases: closed }).meta.frozenForecast,
      "the running patch's own pre-launch artifact is the column between cycles");
  }
  const stale = buildPayload({ ...data, frozenForecast: otherPatch, phases: closed });
  assert.equal(stale.meta.frozenForecast, null, "another patch's artifact must not activate the frozen lane");
  assert.equal(JSON.stringify(stale.specs),
    JSON.stringify(buildPayload({ ...data, frozenForecast: null, phases: closed }).specs),
    "and must not alter a single spec");
});

test("payload decorates every spec with consensus for both brackets", async () => {
  const data = await loadData(ROOT);
  const payload = buildPayload(data);
  assert.equal(payload.specs.length, data.specs.length);
  for (const spec of payload.specs) {
    assert.ok("raid" in spec.consensus && "mplus" in spec.consensus, `${spec.spec}: consensus missing`);
    // Rated brackets produce a consensus object; fully unrated ones produce null.
    const rated = Object.values(spec.ratings?.raid ?? {}).some(t => t != null);
    assert.equal(spec.consensus.raid !== null, rated, `${spec.class} ${spec.spec} raid consensus mismatch`);
  }
  assert.equal(payload.meta.specCount, 40);
  assert.equal(payload.meta.trackedCount, data.specs.filter(s => s.ptr).length);
  assert.ok(payload.meta.latestSnapshot >= "2026-06-15");
  assert.ok(Number.isInteger(payload.meta.projectionVersion) && payload.meta.projectionVersion >= 1);
});

test("meta.latestBuildRealm is the newest feed entry's resolved realm (recorded, else the kind default)", async () => {
  const data = await loadData(ROOT);
  const meta = newest => buildPayload({ ...data, ptrBuilds: { ...data.ptrBuilds, builds: [newest, ...data.ptrBuilds.builds] } }).meta;
  const at = { date: "2099-01-01", label: "x", specsAffected: [], highlights: [] };
  // recorded realm wins over the kind default, both directions
  const pair = m => [m.latestBuildKind, m.latestBuildRealm];
  assert.deepEqual(pair(meta({ ...at, kind: "build", realm: "live" })), ["build", "live"]);
  assert.deepEqual(pair(meta({ ...at, kind: "hotfix", realm: "ptr" })), ["hotfix", "ptr"]);
  // no realm: the kind default (build → ptr, hotfix → live)
  assert.equal(meta({ ...at, kind: "build" }).latestBuildRealm, "ptr");
  assert.equal(meta({ ...at, kind: "hotfix" }).latestBuildRealm, "live");
  assert.equal(buildPayload({ ...data, ptrBuilds: { ...data.ptrBuilds, builds: [] } }).meta.latestBuildRealm, null);
});

/* Audit 2026-12-07: no published page had a description or Open Graph tags, so a pasted
   link showed a bare title. Every page the build writes must carry its own. */
test("every published page carries a link preview naming itself", async () => {
  const { mkdtemp, cp, rm, readdir } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const root = await mkdtemp(path.join(tmpdir(), "tracker-preview-"));
  try {
    await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
    await cp(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
    const result = await build(root);
    const dist = path.dirname(result.outPath);
    // Every page the build writes: the top-level ones and, since 2026-12-08, one per spec
    // in dist/specs/. A spec page is named with its folder, the way its address reads.
    const top = (await readdir(dist)).filter(f => f.endsWith(".html") && f !== "404.html"); // the error page has no address
    assert.ok(top.includes("index.html") && top.includes("forecast-report.html") && top.length >= 3, `pages built: ${top}`);
    const specPages = (await readdir(path.join(dist, SPEC_PAGE_DIR))).map(f => `${SPEC_PAGE_DIR}/${f}`);
    assert.equal(specPages.length, 40, "one page per spec");
    const rolePages = (await readdir(path.join(dist, "roles"))).map(f => `roles/${f}`);
    assert.deepEqual(rolePages.sort(), ["roles/dps.html", "roles/healer.html", "roles/tank.html"]);
    const pages = [...top, ...specPages, ...rolePages];
    const site = "https://wowspectracker.com/";
    const titles = new Set(), descriptions = new Set();
    const newestDate = new Map();
    for (const name of pages) {
      const html = await readFile(path.join(dist, ...name.split("/")), "utf8");
      if (name === "index.html" || name.startsWith("specs/") || name.startsWith("roles/")) checkSize(name, html);
      // The typefaces are this site's own files (src/fonts.mjs), named from where the page sits.
      assert.match(html, /<meta http-equiv="Content-Security-Policy" content="[^"]*; style-src 'unsafe-inline'; font-src 'self'; /, `${name}: styles inline and fonts from this site only`);
      assert.doesNotMatch(html, /fonts\.(?:googleapis|gstatic)\.com|<link[^>]* rel="?stylesheet/, `${name}: no outside font and no stylesheet to wait for`);
      const fonts = [...html.matchAll(/(?:url\(|href=")([^")]+\.woff2)/g)].map(m => path.posix.join(path.posix.dirname(name), m[1]));
      assert.deepEqual([...new Set(fonts)].sort(), FONT_FILES.map(file => `fonts/${file}`).sort(), `${name}: names exactly the shipped font files`);
      const dates = [...html.matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">/g)].map(m => m[1]);
      if (dates.length) newestDate.set(name, dates.sort().at(-1));
      const tag = (attr, key) => html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)">`))?.[1];
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
      titles.add(title);
      descriptions.add(tag("name", "description"));
      assert.ok((tag("name", "description") ?? "").length >= 60, `${name}: a description`);
      if (name.startsWith("specs/")) {
        assert.match(tag("property", "og:title"), / · Raid \S+ · Mythic\+ \S+$/);
        for (const field of ["title", "description", "image"]) {
          assert.equal(tag("name", "twitter:" + field), tag("property", "og:" + field));
        }
        assert.match(tag("property", "og:description"), /consensus.*tier list/);
      } else {
        assert.equal(tag("property", "og:description"), tag("name", "description"), `${name}: one description, twice`);
        assert.equal(tag("property", "og:title"), title, `${name}: the preview title is the page title`);
      }
      assert.equal(tag("property", "og:url"), site + (name === "index.html" ? "" : name), `${name}: its own address`);
      // 2026-12-08: the image is the 1200x630 card, shown large. The 192px icon drew a
      // thumbnail-sized preview on the sites where the link gets pasted.
      assert.equal(tag("property", "og:image"), site + "og-card.png", `${name}: an absolute image`);
      assert.equal(tag("name", "twitter:card"), "summary_large_image", `${name}: the large card`);
      const canonical = html.match(/<link rel="canonical" href="([^"]*)">/g) ?? [];
      assert.deepEqual(canonical, [`<link rel="canonical" href="${tag("property", "og:url")}">`], `${name}: one canonical link, its own address`);
      assert.ok(!/__[A-Z_]+__/.test(html.slice(0, html.indexOf("</head>"))), `${name}: no unreplaced token in the head`);
    }
    assert.equal(titles.size, pages.length, "each published page has a distinct title");
    assert.equal(descriptions.size, pages.length, "each published page has a distinct description");
    for (const file of FONT_ASSETS) {
      const shipped = await readFile(path.join(dist, "fonts", file));
      assert.deepEqual(shipped, await readFile(path.join(ROOT, "src", "assets", "fonts", file)), `${file} must be copied byte-for-byte`);
      if (file.endsWith(".woff2")) assert.equal(shipped.toString("latin1", 0, 4), "wOF2", `${file} is a font`);
      else assert.match(shipped.toString("utf8"), /SIL Open Font License, Version 1\.1/, `${file} is the license`);
    }
    // The card the pages name is published, at the size they declare.
    const card = await readFile(path.join(dist, "og-card.png"));
    assert.deepEqual(card, await readFile(path.join(ROOT, "src", "assets", "og-card.png")), "og-card.png must be copied byte-for-byte");
    assert.deepEqual([card.readUInt32BE(16), card.readUInt32BE(20)], [1200, 630], "og-card.png is 1200x630");
    const index = await readFile(path.join(dist, "index.html"), "utf8");
    assert.match(index, /<meta property="og:image:width" content="1200">\s*<meta property="og:image:height" content="630">/);
    // The title leads with what people search for; the brand follows.
    assert.match(index.match(/<title>([^<]*)<\/title>/)[1], /^WoW Tier List\b.* — Spec Tracker$/);

    // The page Pages answers a missing address with, at any depth (audit 2026-12-21, A11): links
    // from the site root only, each to a page this build wrote, and no script or sitemap entry.
    const missing = await readFile(path.join(dist, "404.html"), "utf8");
    const homeLinks = [...missing.matchAll(/<a href="([^"]*)"/g)].map(m => m[1]);
    assert.deepEqual(homeLinks, ["/", "/roles/dps.html", "/roles/tank.html", "/roles/healer.html"]);
    for (const href of homeLinks.slice(1)) assert.ok(pages.includes(href.slice(1)), `${href} is a page`);
    assert.ok(missing.includes('<meta name="robots" content="noindex">') && !/<script/i.test(missing));
    // robots.txt and sitemap.xml (2026-12-08): both 404'd, so a crawler had no list of
    // pages. The sitemap names every page the build wrote and nothing else.
    const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
    assert.equal(robots, robotsTxt());
    // The IndexNow key file (2026-12-09): the key and nothing else, at the site root, and no page links it.
    assert.equal(await readFile(path.join(dist, INDEXNOW_KEY_FILE), "utf8"), INDEXNOW_KEY);
    assert.ok(!index.includes(INDEXNOW_KEY), "the key file is for the search engines; no page names it");
    assert.match(robots, /^User-agent: \*\nAllow: \/\n\nSitemap: https:\/\/wowspectracker\.com\/sitemap\.xml\n$/);
    const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
    const locs = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]);
    assert.deepEqual(locs.sort(), pages.map(name => site + (name === "index.html" ? "" : name)).sort());
    assert.equal(SITE_URL, site);
    const lastmods = [...sitemap.matchAll(/<url><loc>([^<]*)<\/loc><lastmod>([^<]*)<\/lastmod>/g)].map(m => [m[1], m[2]]);
    const { latestSnapshot: latest, forecastReport } = readPageData(index).meta;
    const inScript = at => index.lastIndexOf("<script", at) > index.lastIndexOf("</script", at);
    const links = [...index.matchAll(/<a href="forecast-report\.html">([^<]+)<\/a>/g)].filter(m => !inScript(m.index));
    assert.equal(links.length, 1, "the report has a real incoming link without running JavaScript");
    if (forecastReport) assert.ok(links[0][1].includes(forecastReport.forecastPatch), "the link names the saved forecast's patch");
    assert.ok(!index.includes("__FORECAST_REPORT_LINK__"));
    assert.match(latest, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(lastmods.sort(), [[site, latest], ...[...specPages, ...rolePages].map(name =>
      [site + name, newestDate.get(name) > latest ? newestDate.get(name) : latest])].sort(),
      "ranking pages carry the newest snapshot or later visible evidence date, archives and forecasts state none");
    assert.equal(new Set(locs).size, locs.length, "no page listed twice");
  } finally { await rm(root, { recursive: true, force: true }); }
});

/* 2026-12-08: the 40 specs and their letters existed only in the script-drawn payload, so
   the HTML a crawler received named no spec. The build now writes a plain table into the
   grid's mount point. It must name every spec, and each letter must be the consensus
   letter of the payload the same file hands the page's script. */
test("the page markup names every spec and its consensus letters, ahead of the script that draws the grid", async () => {
  const { mkdtemp, cp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const root = await mkdtemp(path.join(tmpdir(), "tracker-static-"));
  try {
    await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
    await cp(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
    const html = await readFile((await build(root)).outPath, "utf8");
    assert.ok(!html.includes(STATIC_GRID_TOKEN), "placeholder must be replaced");
    const published = readPageData(html);

    // One table, inside the grid's mount point, as markup: in the body, ahead of the script
    // that holds the payload and draws the grid (the head's motion script draws nothing).
    const body = html.slice(html.indexOf("<body"), html.lastIndexOf("<script", html.indexOf("const DATA =")));
    assert.ok(body.length > 0 && !body.includes("<script"), "no script in the body ahead of the payload script");
    const mount = body.match(/<div class="matrix" id="matrix" tabindex="-1">([\s\S]*?)<\/div>/);
    assert.ok(mount, "the grid mount is in the markup ahead of the payload script");
    assert.equal(html.split('<table class="sgrid">').length, 2, "exactly one static grid");
    assert.ok(mount[1].startsWith('<table class="sgrid">') && mount[1].endsWith("</table>"), "the mount holds the table and nothing else");

    const unesc = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    // Since 2026-12-08 the spec name is a link to that spec's own page; the cell's text is
    // still the name alone. A row is [spec, class, role, raid, mplus, href, aria-label].
    const rows = [...mount[1].matchAll(/<tr><th scope="row"><a href="([^"]*)" aria-label="([^"]*)">([^<]*)<\/a><\/th><td>([^<]*)<\/td><td>([^<]*)<\/td><td class="sg-t">([^<]*)<\/td><td class="sg-t">([^<]*)<\/td><\/tr>/g)]
      .map(m => [m[3], m[4], m[5], m[6], m[7], m[1], m[2]].map(unesc));
    assert.equal(rows.length, 40, "40 static rows");
    assert.equal(mount[1].split("<tr>").length - 1, 41, "a header row and the 40 specs, no row the parser missed");
    const letter = (spec, bracket) => spec.consensus?.[bracket]?.tier ?? "—";
    const byKey = new Map(published.specs.map(s => [`${s.class}|${s.spec}`, s]));
    assert.equal(byKey.size, 40);
    const seen = new Set();
    for (const [spec, cls, role, raid, mplus, href, label] of rows) {
      const s = byKey.get(`${cls}|${spec}`);
      assert.ok(s, `${spec} ${cls} is a spec of the payload`);
      seen.add(`${cls}|${spec}`);
      assert.equal(href, specPageName(s), `${spec} ${cls}: the name links to its own page`);
      assert.equal(label, `${spec} ${cls}`, `${spec} ${cls}: the link is named in full, since Frost, Holy, Protection and Restoration each name two specs`);
      assert.equal(role, s.role, `${spec} ${cls}: role`);
      assert.equal(raid, letter(s, "raid"), `${spec} ${cls}: the static raid letter is the payload's consensus letter`);
      assert.equal(mplus, letter(s, "mplus"), `${spec} ${cls}: the static M+ letter is the payload's consensus letter`);
    }
    assert.equal(seen.size, 40, "every spec once");
    assert.ok(rows.some(r => /^(S|A\+|A|B|C)$/.test(r[3])) && rows.some(r => /^(S|A\+|A|B|C)$/.test(r[4])), "real letters, not 80 dashes");
    assert.deepEqual(rows.map(r => ({ spec: r[0], class: r[1], role: r[2], raid: r[3], mplus: r[4], page: r[5] })), staticGridRows(published),
      "the table is staticGridRows of the published payload, in its order");

    // The caption says which snapshot the letters describe.
    const caption = mount[1].match(/<caption>([\s\S]*?)<\/caption>/)[1];
    assert.match(published.meta.latestSnapshot, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(caption.includes(`Latest snapshot <time datetime="${published.meta.latestSnapshot}">${published.meta.latestSnapshot}</time>`), caption);
    assert.ok(caption.includes("raid and Mythic+"), caption);

    // Nothing in it can be mistaken for a drawn row: the UI invariants read these classes.
    for (const cls of ["row", "tier", "spec-txt", "cls", "head"])
      assert.ok(!new RegExp(`class="[^"]*\\b${cls}\\b`).test(mount[1].replace(/class="sg-t"|class="sgrid"/g, "")), `the static grid uses no .${cls}`);
    assert.ok(!/<script|\bstyle=|\bon[a-z]+=/i.test(mount[1]), "no scripts, inline styles or handlers");
    // Owner decision 2026-12-08: the table's only links are the 40 spec-page links, one a row.
    // (It held no link until then.) Each is a page this same build wrote.
    const hrefs = [...mount[1].matchAll(/<a\b[^>]*>/g)].map(m => m[0]);
    assert.equal(hrefs.length, 40, "one link a row and no other");
    for (const a of hrefs) assert.match(a, /^<a href="specs\/[a-z0-9]+(?:-[a-z0-9]+)*\.html" aria-label="[^"]+">$/, a);
    for (const row of rows) await readFile(path.join(root, "dist", ...row[5].split("/")), "utf8");
    assert.equal(new Set(rows.map(r => r[5])).size, 40, "40 different pages");

    // The footer's folded list carries the same 40 once the script has replaced the table.
    assert.ok(!html.includes(SPEC_PAGE_LINKS_TOKEN), "placeholder must be replaced");
    assert.equal(html.split('<details class="specpages">').length, 2, "exactly one spec-page list");
    const fold = html.match(/<details class="specpages">[\s\S]*?<\/details>/)[0];
    assert.equal(fold, specPageLinksHTML(published), "the list is specPageLinksHTML of the published payload");
    assert.ok(html.indexOf(fold) < html.lastIndexOf("<script", html.indexOf("const DATA =")), "it is markup, ahead of the payload script");
    assert.deepEqual([...fold.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)].map(m => [m[1], unesc(m[2])]),
      specPagePlan(published).map(p => [p.name, `${p.spec.spec} ${p.spec.class}`]), "every spec, class then spec, by its full name");
    assert.ok(!/<details class="specpages"[^>]*\bopen\b/.test(fold), "folded by default");
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("every feed line that mentions a tier set stays out of the late text, because Compare all counts it (audit 2026-12-25, B4)", () => {
  const line = "specs.buildChanges.lines.text";
  for (const text of ["— Season 9 class set (new design): 2-Set Bonus: A. 4-Set Bonus: B.", "— Midnight Season 9 4-Set Bonus: A.",
    "— Midnight Season 9 Set Bonuses: A.", "— Midnight Season 9 2-Set and 4-Set Bonuses: A.", "— added a highlight when the 4-set bonus triggers."])
    assert.equal(isLateText(line, text), false, text);
  assert.equal(isLateText(line, "— Slam damage increased by 5%."), true);
  assert.equal(isLateText("creatorTakes.takes.claim", "The 4-set bonus is strong."), true, "a take is never counted");
});

test("a placeholder's name inside the data is only text (audit 2026-12-21, C4)", async () => {
  const { mkdtemp, cp, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { Script } = await import("node:vm");
  const template = await readFile(path.join(ROOT, "src", "template.html"), "utf8");
  const words = [...new Set(template.match(/__[A-Z_]+__/g))];
  assert.ok(words.includes("__ARCHIVE_LINKS__") && words.includes("__ERA_CHIP__") && words.includes("__DATA_JSON__"), words.join(" "));
  const root = await mkdtemp(path.join(tmpdir(), "tracker-placeholder-"));
  try {
    await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
    await cp(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
    const feedPath = path.join(root, "data", "ptr-builds.json");
    const feed = JSON.parse(await readFile(feedPath, "utf8"));
    const line = feed.builds[0].label = `${words.join(" ")} $& $1`; // one sentence: the page prints no more
    await writeFile(feedPath, JSON.stringify(feed, null, 2) + "\n");
    const html = await readFile((await build(root)).outPath, "utf8");
    const [data, late] = ["const DATA = ", "landText(["].map(start => html.split("\n").find(l => l.startsWith(start)));
    assert.equal(readPageData(html).ptrBuilds.builds[0].label, line, "the line reaches the page as it was written");
    assert.deepEqual([data.includes("$& $1"), late.includes("$& $1")], [false, true], "the patch feed's text travels in the last script");
    assert.ok(html.lastIndexOf("<script>") < html.indexOf(late), "nothing follows it");
    for (const script of inlineScripts(html)) assert.doesNotThrow(() => new Script(script));
    assert.doesNotMatch(html.replace(data, () => "").replace(late, () => ""), /__[A-Z_]+__/, "every real placeholder is filled");
  } finally { await rm(root, { recursive: true, force: true }); }
});

const SUMMARY_PHASES = { seasonOrder: ["s1", "s2", "s3"], seasonLabels: { s1: "12.0.7", s2: "12.1", s3: "12.2" }, liveSeason: "s2", liveLabel: "12.1",
  ptr: { marker: "12.2-PTR", label: "12.2 PTR" } };
test("the forecast summary prints a letter only where there is evidence, beside the live one, and only while a cycle is open", () => {
  const guess = (tier, score, confidence, evidenceWeight = 1) => ({ tier, score, confidence, parts: { evidenceWeight } });
  const none = guess("C", 50, "prior-only", 0);
  const spec = (cls, name, role, projection, live) => ({ class: cls, spec: name, role, projection: { raid: projection[0], mplus: projection[1] },
    consensus: { raid: live[0] && { tier: live[0] }, mplus: live[1] && { tier: live[1] } } });
  const published = { meta: {}, specs: [
    spec("Priest", "Holy", "Healer", [none, none], ["A", "A"]),
    spec("Mage", "Frost", "DPS", [guess("A", 80, "low"), guess("B", 60, "medium")], ["B", "C"]),
    spec("Rogue", "Out<law>", "DPS", [none, guess("S", 95, "medium")], [null, "B"]),
  ] };
  const phases = SUMMARY_PHASES;
  const html = forecastSummaryHTML(published, phases);
  assert.ok(html.includes("So far it covers 2 of 3 specs. Confidence is low for 1 of its 3 grades. Specs with too little 12.2 evidence for a grade (1) show their live grade."), html.slice(0, 700));
  assert.deepEqual([...html.matchAll(/<tr><th scope="row">(.*?)<\/th><td>(.*?)<\/td><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)].map(m => m.slice(1)), [
    ["Out&lt;law&gt; Rogue", "DPS", "No read <span>(live —)</span>", "<b>S</b> <span>(live B)</span>"],
    ["Frost Mage", "DPS", "<b>A</b> <span>(live B)</span>", "<b>B</b> <span>(live C)</span>"],
  ], "best forecast first, escaped, and a spec with nothing to go on is counted instead of listed");
  assert.ok(html.includes('href="#src=projection&amp;era=ptr"') && html.includes("not a published tier list"));

  for (const closed of [{ ...phases, ptr: null }, { ...phases, ptrSunset: true }])
    assert.equal(forecastSummaryHTML(published, closed), "", "no cycle, no section");
  const early = forecastSummaryHTML({ ...published, specs: published.specs.slice(0, 1) }, phases);
  assert.ok(early.includes("No spec has enough 12.2 evidence for a grade yet") && !early.includes("<table"), "a cycle's first days");
  const frozen = forecastSummaryHTML({ ...published, meta: { frozenForecast: { date: "2030-02-01", projectionVersion: PROJECTION_VERSION } } }, phases);
  assert.ok(frozen.includes('Our forecast for 12.2, saved on <time datetime="2030-02-01">February 1, 2030</time>, before release. It covers 2 of 3 specs.'));
  assert.ok(!html.includes("%"), "grades without a chance print none, and no line explains one");

  // v18: a chance beside each letter, and a count of the grades that rest on live results alone.
  const priced = (tier, score, confidence, chance) => ({ tier, score, confidence, parts: { points: {}, chance, evidenceWeight: 0.1 } });
  const chances = forecastSummaryHTML({ meta: {}, specs: [
    spec("Mage", "Frost", "DPS", [priced("A", 70, "low", 0.698), priced("B", 45, "prior-only", 0.31)], ["B", "C"]),
    spec("Rogue", "Outlaw", "DPS", [priced("A+", 80, "low", 0.98), none], ["B", "B"]),
  ] }, phases);
  assert.ok(chances.includes("Confidence is low for 2 of its 3 grades, and 1 more rests on live results alone. It is this site's projection"), chances.slice(0, 700));
  assert.match(chances, /<p>Each percentage is our chance that the spec ends up S or A once the new season's lists settle\. Most specs do, so even a B can show 50% or more\.<\/p>\n<table/);
  assert.deepEqual([...chances.matchAll(/<td>(<b>.*?|No read.*?)<\/td>/g)].map(m => m[1]), ["<b>A+</b> 95% <span>(live B)</span>", "No read <span>(live B)</span>",
    "<b>A</b> 70% <span>(live B)</span>", '<b>B</b> 30% <span>(live C)</span> <span class="alone">live data only</span>'],
    "and the one counted grade says so in its own cell");

  // A sentence about confidence reads right in a cycle's first days and at its end too.
  const sure = (...cells) => /1 of 1 specs\. (.*?) It is this site's projection/.exec(
    forecastSummaryHTML({ meta: {}, specs: [spec("Mage", "Frost", "DPS", cells, ["B", "C"])] }, phases))?.[1];
  const standing = priced("B", 45, "prior-only", 0.31), medium = priced("A", 70, "medium", 0.7);
  assert.equal(sure(standing, standing), "All 2 of its grades rest on live results alone.");
  assert.equal(sure(standing, medium), "1 of its 2 grades rests on live results alone, and none of the others has low confidence.");
  assert.equal(sure(medium, medium), "None of its 2 grades has low confidence.");
});

/* Audit 2026-12-25. Most searches that reach the page name 12.2, and the section said neither who leads
   nor how fresh it is, when the patch comes or what is in the season. Every name and number below is
   this test's own. */
test("the forecast summary names each role's best, dates its data and says what is known of the season", () => {
  const grade = (tier, score, confidence = "low") => ({ tier, score, confidence, parts: { points: {}, chance: 0.5, evidenceWeight: 0.1 } });
  const none = { ...grade("B", 50, "prior-only"), parts: { points: {}, evidenceWeight: 0 } };
  const spec = (cls, name, role, raid, mplus = raid, live = 30) => ({ class: cls, spec: name, role, projection: { raid, mplus },
    consensus: { raid: { tier: "C", score: live }, mplus: { tier: "C", score: live } } });
  const level = n => Array.from({ length: n }, (_, i) => spec("Class", "ABCDEFG"[i], "DPS", grade("A", 60)));
  const build = (date, realm = "ptr", patch = "12.2") => ({ date, realm, patch, kind: "build" });
  const published = { meta: { latestSnapshot: "2030-01-09" }, ptrBuilds: { builds: [build("2030-01-08", "live", "12.1.7"), build("2030-01-05"), build("2030-01-02"), build("2030-01-07", "ptr", "12.3")] },
    specs: [spec("Mage", "Frost", "DPS", grade("S", 90), grade("A", 70)), spec("Druid", "Feral", "DPS", grade("A", 60)), spec("Mage", "Fire", "DPS", grade("A", 60)),
      spec("Hunter", "Pack<x>", "DPS", grade("A", 60), grade("B", 40)), spec("Rogue", "Outlaw", "DPS", none, grade("A", 60), 35),
      spec("Priest", "Holy", "Healer", grade("A", 65, "prior-only"), none)] };
  const facts = { patch: "12.2", release: "2030-02-16", mayMove: true, said: "2029-12-14", source: "https://example.com/post?a=1&b=2", seasonStart: null,
    dungeons: ["One", "Two’s Keep", "Three"], raid: { name: "The Raid", bosses: 5 }, contentSource: "https://example.com/notes" };
  const phases = SUMMARY_PHASES, launch = { ...phases, ptr: { ...phases.ptr, label: "12.2" } };
  const html = (given = published, at = phases, known = facts) => forecastSummaryHTML(given, at, known);
  const plain = text => text.split(/<[^>]*>/).join("");
  const lines = text => [...text.matchAll(/<li>(.*?)<\/li>/g)].map(m => plain(m[1]));

  assert.ok(html().includes('<h2 id="forecast-summary-h">12.2 tier list: our Season 3 forecast</h2>'));
  assert.deepEqual(lines(html()), [
    "Top DPS in raid: Frost Mage S, Feral Druid A, Pack&lt;x&gt; Hunter A and Fire Mage A.",
    "Top DPS in Mythic+: Frost Mage A, Outlaw Rogue A, Feral Druid A and Fire Mage A.",
    "Top healers in raid: Holy Priest A (live data only).",
  ], "best first, then by live score and class, as in the forecast view; four names for a tie at third place; no line for a bracket or a role without a forecast");
  assert.ok(html().includes('<a href="specs/feral-druid.html">Feral Druid</a>'), "each name leads to its page");
  assert.deepEqual([5, 6].map(n => lines(html({ ...published, specs: level(n) }))[0]), ["Top DPS in raid: A Class A, B Class A, C Class A, D Class A and E Class A.",
    "Top DPS in raid: A Class A, B Class A and C Class A, with 3 more tied with the third."], "five names at most");
  assert.deepEqual(lines(html({ ...published, specs: published.specs.map(s => ({ ...s, projection: null })) })), [], "no forecast, no names");

  const text = plain(html());
  assert.ok(text.includes("not a published tier list. Data as of January 9, 2030. Newest 12.2 test build read: January 5, 2030."), text.slice(0, 500));
  assert.ok(text.includes("Blizzard expects 12.2 around February 16, 2030 (said on December 14; it may move). Season 3 has no date yet."));
  assert.ok(html().includes('href="https://example.com/post?a=1&amp;b=2"'));
  assert.ok(text.includes("Season 3 dungeons: One, Two’s Keep and Three. Raid: The Raid, with 5 bosses. From Blizzard's development notes."));
  const dated = plain(html(published, phases, { ...facts, mayMove: false, seasonStart: "2030-02-23" }));
  assert.ok(dated.includes("Blizzard releases 12.2 on February 16, 2030. Season 3 start date: February 23, 2030.") && !/may move|no date/.test(dated));
  assert.ok(plain(html(published, phases, { ...facts, release: null })).includes("\nSeason 3 has no date yet."), "a withdrawn date is not printed");
  assert.doesNotMatch(plain(html(published, phases, { ...facts, patch: "12.3" })), /Blizzard|dungeons/, "another patch's facts are never this one's");

  // Launch week: the saved forecast with its date, no release date, the rest as before.
  const saved = html({ ...published, meta: { ...published.meta, frozenForecast: { date: "2030-01-04", projectionVersion: PROJECTION_VERSION } } }, launch);
  assert.ok(plain(saved).includes("Our forecast for 12.2, saved on January 4, 2030, before release. It covers 6 of 6 specs."), plain(saved).slice(0, 300));
  assert.ok(plain(saved).includes("Newest 12.2 test build read: January 2, 2030.") && !saved.includes("Data as of"), "nothing newer than the saved forecast");
  assert.deepEqual(lines(saved), lines(html()));
  assert.ok(plain(saved).includes("\nSeason 3 has no date yet.\nSeason 3 dungeons: One") && !/expects|releases/.test(saved));
  assert.ok(saved.includes('<table class="fctable">') && !saved.includes("PTR"));
  assert.ok(plain(html(published, launch)).includes("Our early estimate of the 12.2 tiers. So far it covers 6 of 6 specs."), "with nothing saved the computed forecast stays");
  assert.equal(html(published, { ...phases, ptr: null }), "", "no cycle, no section");
});

test("the static grid follows the page's default order, dashes an unrated bracket and escapes its text", () => {
  const spec = (cls, name, role, raid, mplus) => ({ class: cls, spec: name, role,
    consensus: { raid: raid && { tier: raid[0], score: raid[1] }, mplus: mplus && { tier: mplus[0], score: mplus[1] } } });
  const published = { meta: { latestSnapshot: "2026-12-08" }, specs: [
    spec("Mage", "Frost", "DPS", ["B", 50], ["B", 50]),
    spec("Druid", "Feral", "DPS", ["A", 60], null),           // one bracket: ranks by that bracket
    spec("Priest", "Holy", "Healer", null, null),              // unrated: last in role, both dashes
    spec("Warrior", "Protection", "Tank", ["S", 95], null),    // top score, but tanks follow healers
    spec("Rogue", "Out<law>", "DPS", ["S", 90], ["A+", 80]),
    spec("Druid", "Balance", "DPS", ["B", 50], ["B", 50]),     // ties Mage Frost: class decides
  ] };
  assert.deepEqual(staticGridRows(published).map(r => `${r.class} ${r.spec} ${r.raid} ${r.mplus}`),
    ["Rogue Out<law> S A+", "Druid Feral A —", "Druid Balance B B", "Mage Frost B B", "Priest Holy — —", "Warrior Protection S —"]);
  const phases = { seasonOrder: ["s1", "s2"], liveSeason: "s2", liveLabel: "12.1" };
  const html = staticGridHTML(published, phases);
  assert.ok(html.includes('<th scope="row"><a href="specs/out-law-rogue.html" aria-label="Out&lt;law&gt; Rogue">Out&lt;law&gt;</a></th>') &&
    !html.includes("Out<law>"), "spec text is escaped, in the cell and in the link's name, and the address is a plain slug");
  assert.deepEqual(staticGridRows(published).map(r => r.page),
    ["specs/out-law-rogue.html", "specs/feral-druid.html", "specs/balance-druid.html", "specs/frost-mage.html", "specs/holy-priest.html", "specs/protection-warrior.html"]);
  assert.ok(html.includes("Season 2 (12.1)"), "the caption names the live season from the phases it was given");
  assert.ok(html.includes('<time datetime="2026-12-08">2026-12-08</time>'));
  // A registry with no usable snapshot date states no date rather than a broken one.
  const undated = staticGridHTML({ ...published, meta: { latestSnapshot: null } }, phases);
  assert.ok(!undated.includes("Latest snapshot") && !undated.includes("<time"), "no date, no date sentence");
});
