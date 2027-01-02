/* Cross-cutting invariants of the CLIENT code in src/template.html.
   ~1,400 of that file's lines are JavaScript implementing ratingFor, era
   gating, movement display, the Ladder, the Finder, Compare and hash routing — every
   surface both jobs-to-be-done touch — and before this file nothing executed a single
   line of it (audit 2026-07-24, N6). The bug that prompted it was three lines of branch
   ordering in `ratingFor` that published Season-1 Archon tiers under a lit "Ours: 12.1"
   button on a public site; no test in the suite could have caught it.

   These are INVARIANTS, not snapshots: each asserts that what the page renders agrees
   with what the payload says, so they survive data refreshes and stay meaningful.

   Dependency posture: `npm test` is deliberately dependency-free (zero npm deps, no
   lockfile to poison — see docs/security-audit-2026-07.md), and the nightly publish gate
   runs it on a tight clock. So Playwright is NOT a dependency of this repo: when it is
   absent, or dist/ has not been built, every test here skips cleanly. CI installs it in
   its own job (.github/workflows/ci.yml) so the invariants are actually exercised on
   every push.

   Run locally with:
     npm run build && npx playwright install chromium firefox webkit
     PLAYWRIGHT_BROWSER=firefox node --test test/ui-invariants.test.mjs
   The `playwright` package ships no postinstall browser download, so omitting the third
   command leaves node_modules complete but no browser on disk — and these tests then FAIL
   (11 red) rather than skip, because a browser that will not launch is deliberately not a
   skip condition: treating it as one would let a broken CI browser produce a green run
   with 11 invariants silently dropped. If a browser is already present under a build
   number this playwright does not expect (sandboxes and CI images pin their own), point
   at it instead: PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { forecastLabel, specHashSlug, specPageName } from "../src/render-spec-page.mjs";
import { fileFor } from "../src/serve.mjs";
import { displayedLivePatch } from "../src/normalize.mjs";
import { readPageData } from "../src/payload-pack.mjs";
import { VISIT_COUNTER, VISIT_COUNTER_HOSTS, withoutVisitCounting } from "../src/analytics.mjs";
import { LIVE_LEADERBOARDS } from "../src/wcl-live.mjs";
import { preparedSources, registerSource } from "../src/tier-pages.mjs";
import { loadData } from "../src/validate.mjs";
import { plantLeaderboards, plantedCoverage } from "./fixtures/leaderboard-rows.mjs";
import { startingCoverage } from "../src/wcl-coverage.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist", "index.html");

/* Chromium may be preinstalled at a pinned path (CI images, the Claude Code sandbox)
   under a build number that does not match the playwright package's expectation, which
   makes the default launch fail. Prefer an explicit executable when one is configured. */
const ENGINE = process.env.PLAYWRIGHT_BROWSER || "chromium";
if (!["chromium", "firefox", "webkit"].includes(ENGINE)) throw new Error(`Invalid PLAYWRIGHT_BROWSER: ${ENGINE}; choose chromium, firefox, or webkit.`);
const EXECUTABLE = ENGINE === "chromium" ? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || null : null;

async function loadPlaywright() {
  try {
    const playwright = await import("playwright");
    return playwright[ENGINE];
  } catch {
    return null;
  }
}

const browserType = await loadPlaywright();
const reason = !browserType
  ? "playwright not installed — UI invariants skipped (see the header of this file)"
  : !existsSync(DIST)
    ? "dist/index.html not built — run `npm run build` first"
    : null;

/* The page is ready to read once the grid is drawn AND the page-start hold has lifted
   (2026-12-08). Until then everything under the top bar is `visibility:hidden`, and the
   innerText of hidden text is "", so a test that waited for rows alone read empty strings
   whenever the fonts were slower than the grid. Every wait for a started page uses this.
   The longest text arrives after that (2026-12-23); test/landing-ui.test.mjs covers the gap. */
const pageStarted = () => document.querySelectorAll(".row").length > 0 && document.documentElement.classList.contains("booted") && !textWaiting;

/* One browser for the whole file; each test gets a fresh page. */
let browser = null;
const ensureBrowser = async () => {
  // No page a test opens may reach the visit counter: each spec page carries a pixel that
  // would be recorded as a visit (src/analytics.mjs; the "visit counter" invariant proves it).
  if (!browser) browser = withoutVisitCounting(await browserType.launch(EXECUTABLE ? { executablePath: EXECUTABLE } : {}));
  return browser;
};
const newPage = async (hash = "", file = DIST) => {
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e.message)));
  // The hash must ride the FIRST navigation: going to the bare file and then to
  // file+hash is a same-document change that only fires hashchange, so it never
  // exercises the boot-time applyHash path a shared link actually takes.
  await page.goto("file://" + file + hash);
  await page.waitForFunction(pageStarted, null, { timeout: 15000 });
  return { page, errors };
};

/* The payload the page itself is driving from — the source of truth every assertion
   compares against. Read out of the built artifact the same way the page gets it. */
const payload = (file = DIST) => readPageData(readFileSync(file, "utf8"));

/* dist/ over http, for what a page opened from disk cannot show. `answerFont` stands in for
   the host of the typefaces; without it they are served like everything else. */
async function serveDist(answerFont) {
  const asked = [];
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    asked.push(pathname);
    if (answerFont && pathname.startsWith("/fonts/")) return answerFont(res);
    const file = await fileFor(pathname);
    if (!file) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": file.type }).end(readFileSync(path.join(ROOT, "dist", ...file.name.split("/"))));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { origin: `http://127.0.0.1:${server.address().port}/`, asked, close: () => { server.close(); server.closeAllConnections(); } };
}

/* The patch the forecast column names, derived from the payload the way the template's
   FC_PATCH is (2026-12-04, the 12.2 open): the frozen record's own patch while it is the
   column, else the open cycle's patch, else the season after the live one. Never a literal,
   so a cycle open or a flip cannot leave these assertions pinned to the old label. */
const fcPatchOf = meta => {
  const ph = meta.phases;
  if (meta.frozenForecast?.declaredPhase) return String(meta.frozenForecast.declaredPhase).split("-")[0];
  if (ph.ptr) return String(ph.ptr.label ?? ph.ptr.marker ?? "").replace(/\s+PTR$/i, "");
  return ph.seasonLabels?.[ph.seasonOrder?.[ph.seasonOrder.indexOf(ph.liveSeason) + 1]] ?? ph.liveLabel;
};
/* The season switch has closed the cycle the saved forecast is from. In launch week the saved letters
   are on the page too, but its views still work as they did on the PTR (FC_SWITCHED, 2026-12-25). */
const switched = meta => !!meta.frozenForecast && !meta.phases.ptr;
/* A forecast cell with nothing to go on prints no letter. In v17 that was every cell without
   evidence from the coming patch; since v18 (2026-12-23) only a cell that lacks live results too.
   How many cells that is moves nightly, so tests ask these two instead of counting on one. */
const hasRead = p => !!p && p.parts?.evidenceWeight !== 0;
const forecastLetter = p => hasRead(p) ? p.tier : "—";
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/* What the coming patch's own evidence adds to a forecast's score, and whether it moved the letter
   away from the live one: the letters differ, the points run the way the letter went, and without
   them the score would carry another letter. The forecast rows and "Biggest movers" both follow it. */
const fromPatch = p => Object.entries(p.parts?.points ?? {}).reduce((sum, [k, n]) => k === "standing" || k === "keys" ? sum : sum + n, 0);
const movedByPatch = (data, p, c) => {
  if (!hasRead(p) || p.score == null || c?.score == null || !p.tier || !c.tier || p.tier === c.tier) return 0;
  const letter = data.scales.consensus.bands.find(b => p.score - fromPatch(p) >= b.min)?.tier;
  return Math.sign(fromPatch(p)) === Math.sign(p.score - c.score) && letter !== p.tier ? fromPatch(p) : 0;
};
/* Everything a forecast row says at one grade, its confidence apart: the letter or "No read", then
   the live grade, which leaves with the season switch. A saved forecast says no "up from". */
const gradeText = (data, s, b) => {
  const p = s.projection?.[b], live = !switched(data.meta) && s.consensus?.[b]?.tier, moved = data.meta.frozenForecast ? 0 : movedByPatch(data, p, s.consensus?.[b]);
  return [switched(data.meta) ? null : live || "–", hasRead(p) ? `${p.tier} ${p.score}` : "No read", moved > 0 ? "▲ up" : moved < 0 ? "▼ down" : ""];
};
// WebKit applies the media queries of a new size with its next frame, after the size itself.
const resizeTo = async (page, width, height = 900) => {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
};
/* The words for a level of confidence: in a role heading, in the Confidence column and beside a grade. */
const LEVELS = {
  "prior-only": ["live results only", "Live results only", "live results only"], low: ["low", "Low", "low confidence"],
  medium: ["medium", "Medium", "medium confidence"], high: ["high", "High", "high confidence"]
};

/* NB: node:test treats the PRESENCE of a `skip` key as a skip, whatever its value —
   `{ skip: null }` silently skips the whole file. Only pass the option when skipping. */
const skipOpts = reason ? { skip: reason } : {};
const ui = (name, fn, hash = "") => test(name, skipOpts, async t => {
  const { page, errors } = await newPage(hash);
  try {
    await fn(page, t);
    assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
  } finally {
    await page.close();
  }
});

/* The Warcraft Logs tests need a page that holds current leaderboard rows. A new season starts
   with none (the switch removes the old season's, 2026-12-21), and its first weeks may bring
   only a few. Then these tests run on a copy of the site built from planted rows instead of
   skipping; on every other day they read the published page. */
let wclFile = null;
const copies = [];
/* The site built in a copy from changed data: `change` gets the specs, and returns them with a collection receipt. */
async function siteWith(change) {
  const { mkdtemp, cp, readFile, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const root = await mkdtemp(path.join(tmpdir(), "tracker-wcl-"));
  copies.push(root);
  for (const dir of ["data", "src"]) await cp(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
  const at = f => path.join(root, "data", f), { specs, coverage } = change(JSON.parse(await readFile(at("specs.json"), "utf8")));
  await writeFile(at("specs.json"), JSON.stringify(specs));
  await writeFile(at("wcl-coverage.json"), JSON.stringify(coverage));
  const { build } = await import("../src/build.mjs");
  return (await build(root)).outPath;
}
const wclPage = () => wclFile ??= (async () => {
  const data = payload();
  const rows = bracket => data.specs.reduce((n, s) => n + (s.metrics ?? []).filter(m =>
    m.bracket === bracket && m.sample?.kind === "leaderboard-entries").length, 0);
  if (data.wclCoverage && LIVE_LEADERBOARDS.brackets.every(cfg => rows(cfg.bracket) >= cfg.minRows)) return DIST;
  return siteWith(stored => {
    const now = new Date().toISOString(), specs = plantLeaderboards(stored, now);
    return { specs, coverage: plantedCoverage(specs, now) };
  });
})();
const wclUi = (name, fn) => test(name, skipOpts, async t => {
  const file = await wclPage(), { page, errors } = await newPage("", file);
  try {
    await fn(page, payload(file), t);
    assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
  } finally {
    await page.close();
  }
});

test.after(async () => {
  if (browser) await browser.close();
  for (const root of copies) await (await import("node:fs/promises")).rm(root, { recursive: true, force: true });
});

/* Press one side of the patch switch: "consensus" is the live table, "projection" our forecast. A site's
   own letters are a column of the live table since 2026-12-29, not a view. */
const pickSource = (page, id) => page.evaluate(id => document.querySelector(`#srcseg button[data-source="${id}"]`).click(), id);
/* The cards' three states. "both" is the live view, whose cards keep both patches, and "ptr" the forecast's.
   "live", without a word from the test realm, is reached only by a link from before the one switch, so it is
   set here the way applyHash sets it. */
const clickEra = (page, era) => page.evaluate(era => {
  if (era !== "live") return document.querySelector(`#srcseg button[data-source="${era === "ptr" ? "projection" : "consensus"}"]`).click();
  state.source = "consensus"; state.era = "live"; syncControls(); render();
}, era);

/* Read the two tier letters of one spec's row, by spec name + class (names repeat:
   there are two Frosts). */
const tiersOf = (page, cls, spec) => page.evaluate(([cls, spec]) => {
  const row = [...document.querySelectorAll(".row.clickable")].find(r =>
    r.querySelector(".spec-txt")?.textContent.trim() === spec &&
    r.querySelector(".cls")?.textContent.trim() === cls);
  if (!row) return null;
  return [...row.querySelectorAll(".tier")].map(t => t.textContent.trim());
}, [cls, spec]);

// WebKit can return empty innerText while the drawer is still clipped.
const waitForShortCard = page => page.waitForFunction(
  () => document.querySelector(".row.open .drawer")?.style.maxHeight === "none", null, { timeout: 5000 });
// The older, longer card is under Full details since 2026-12-29. Most tests here are about what it holds.
const openFullDetails = page => page.evaluate(() => document.querySelectorAll(".row.open .fullcard").forEach(d => { d.open = true; }));
const waitForOpenDrawer = async page => { await waitForShortCard(page); await openFullDetails(page); };

ui("outdated lists can be excluded, shared, audited and restored without changing published data", async page => {
  const data = payload();
  const control = page.locator("#exclude-outdated");
  if (!data.listScenario) return assert.equal(await control.isVisible(), false);
  const matrix = () => page.locator(".row.clickable").evaluateAll(rows =>
    rows.map(r=>[Number(r.dataset.idx), ...[...r.querySelectorAll(".tiercell .tier")].map(t=>t.textContent)]));
  const before = await matrix();
  assert.equal(await control.isChecked(), false);
  const sources = page.locator("#source-details > summary");
  await sources.press("Enter");
  const affected = page.locator(".grade-diffs");
  if (await affected.count()) {
    const first = affected.locator("li").first();
    assert.equal(await first.isVisible(), false);
    await affected.locator("summary").press("Space");
    assert.match(await first.innerText(), /→/);
  }
  await sources.press("Enter");
  await control.focus();
  await page.keyboard.press("Space");
  assert.match(await page.evaluate(() => location.hash), /fresh=1/);
  const after = await matrix();
  for (const [i, raid, plus] of after) {
    const s = data.specs[i];
    const changed = data.listScenario.rows[s.class + "|" + s.spec];
    const consensus = { ...s.consensus, ...changed };
    assert.deepEqual([raid, plus], [consensus.raid?.tier ?? "—", consensus.mplus?.tier ?? "—"]);
  }
  assert.equal(await page.locator("#changes").isVisible(), false);
  const idx = data.specs.findIndex(s => data.listScenario.rows[s.class + "|" + s.spec]);
  const row = page.locator('.row.clickable[data-idx="' + idx + '"]');
  await row.locator(".spec-txt").click();
  await waitForOpenDrawer(page);
  assert.match(await row.locator(".list-diff").textContent(), /Published → filtered/);
  assert.match(await row.locator(".srcratings").textContent(), /excluded/);
  const spec = data.specs[idx];
  for (const b of ["raid", "mplus"]) {
    const note = spec.gradeContext[b];
    const el = row.locator(`[data-bracket="${b}"] [data-grade-check]`);
    assert.ok((await el.innerText()).endsWith(note.filtered ?? note.check));
  }
  assert.equal(await row.locator("[data-grade-change]").count(), 0, "a filter is not a historical move");
  await page.reload();
  assert.equal(await control.isChecked(), true);
  await page.locator("label:has(#exclude-outdated)").click();
  assert.deepEqual(await matrix(), before);
  assert.doesNotMatch(await page.evaluate(() => location.hash), /fresh=1/);
});

ui("consensus explanations stay inside the open drawer and follow the selected view", async page => {
  await page.setViewportSize({ width: 390, height: 844 });
  const first = page.locator(".row.clickable").first();
  assert.equal(await page.locator(".grade-context").count(), 0);
  const second = await page.locator(".row.clickable").nth(1).boundingBox();
  assert.ok(second.y + second.height <= 844, "two complete rankings fit on a phone");
  // A quiet day still exercises a dated movement and untrusted publisher text.
  await page.evaluate(() => {
    const first = SPECS[Number(document.querySelector(".row.clickable").dataset.idx)];
    first.gradeContext.raid.change = "A → S · <new list> joined at S.";
    META.movementSince = "2030-02-02";
  });
  await first.locator(".spec-txt").click();
  await waitForOpenDrawer(page);
  const context = first.locator(".grade-context");
  assert.equal(await context.count(), 2);
  assert.ok(await context.first().isVisible());
  assert.match(await context.locator("[data-grade-change]").first().innerText(), /Since Feb 2 .*<new list> joined at S/);
  assert.equal(await context.locator("new").count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  if (!payload().meta.phases.ptr && !payload().meta.frozenForecast) return;
  await pickSource(page, "projection");
  assert.equal(await page.locator(".grade-context").count(), 0, "a forecast is not the average");
});

ui("ratings summary and baseline labels follow the selected view on desktop and phone", async page => {
  const data = payload();
  const check = async label => {
    for (const id of ["toolstatus", "notestamp"]) {
      const text = await page.locator("#" + id).textContent();
      assert.ok(text.includes(label) && text.includes(data.meta.latestSnapshot), text);
      assert.doesNotMatch(text, /consensus/i);
    }
    assert.equal(await page.locator("#consensus-key").isVisible(), false);
    assert.equal(await page.locator("#active-key").isVisible(), true);
  };
  if (data.meta.phases.ptr || data.meta.frozenForecast) {
    const label = fcPatchOf(data.meta) + " Forecast";
    assert.equal(await page.locator("#srcseg .projbtn").textContent(), label.toLowerCase(), "the switch names the patch");
    assert.equal(await page.locator('#srcseg [data-source="consensus"]').textContent(), "Live " + data.meta.phases.liveLabel);
    await pickSource(page, "projection");
    await check(label);
    await resizeTo(page, 375, 812);
    await check(label);
    const cells = data.specs.flatMap(s => ["raid", "mplus"].map(b => s.projection?.[b])).filter(Boolean);
    const grades = cells.filter(hasRead), unread = cells.length - grades.length;
    const low = grades.filter(p => p.confidence === "low").length;
    if (grades.length) assert.ok((await page.locator("#active-key").innerText()).includes(`${low} of ${grades.length}`));
    const live = grades.filter(p => p.confidence === "prior-only" && p.parts?.points).length;
    if (live) assert.ok((await page.locator("#active-key").innerText()).includes(`${live} ${live === 1 ? "rests" : "rest"} on live results alone`));
    const labelled = await page.locator(".row").evaluateAll(rows => rows.map(row => [Number(row.dataset.idx),
      ...[...row.querySelectorAll(".tiercell")].map(c => !!c.querySelector(".fc-none"))]));
    for (const [idx, ...labels] of labelled)
      assert.deepEqual(labels, ["raid", "mplus"].map(b => !hasRead(data.specs[idx].projection?.[b])), "only a grade without a read says so");
    if (unread && !switched(data.meta)) {
      assert.ok((await page.locator("#active-key").innerText()).includes(`to go on${data.meta.frozenForecast ? "" : " yet"} (${unread})`));
      const row = page.locator(".row:has(.fc-none)").first();
      assert.match(await row.locator(".spec-txt").getAttribute("aria-label"), /no read yet, live consensus/);
      assert.equal(await row.locator(".tiercell:has(.fc-none) .tier").first().isVisible(), false, "the label stands in for the letter");
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  }
  await pickSource(page, "consensus");
  assert.equal(await page.locator(".fc-none, .nowl").count(), 0);
  assert.equal(await page.locator("#consensus-key").isVisible(), true);
  assert.match(await page.locator("#notestamp").textContent(), /consensus/);
});

/* Since v18 (2026-12-23) a cell the coming patch says nothing about reads the live game, so on most
   nights no cell is unread and the branch above has nothing to check. This plants one, beside a B
   whose chance of S or A is above even: most specs end up there, and the card has to say so. */
ui("a forecast cell with nothing to go on says No read beside the live grade, and prints no letter", async (page, t) => {
  const { phases, frozenForecast } = payload().meta;
  if (!phases.ptr || frozenForecast) return t.skip("the forecast column is not a live computation");
  const fx = await page.evaluate(() => {
    const s = SPECS.find(x => x.consensus?.raid && x.projection?.raid && forecastOf(x, "mplus"));
    s.projection = {
      raid: { tier: "A", score: 63, confidence: "none", basis: "role average 63", parts: { points: {}, chancePct: null, typicalPct: 60, evidenceWeight: 0 } },
      mplus: { ...s.projection.mplus, tier: "B", score: 54, parts: { points: { general: -5 }, chancePct: 55, typicalPct: 60, evidenceWeight: 0.1 } } };
    s.projMovement = null;
    return { cls: s.class, spec: s.spec, idx: SPECS.indexOf(s), live: s.consensus.raid.tier, mplus: s.projection.mplus.tier,
      unread: SPECS.flatMap(x => ["raid", "mplus"].filter(b => x.projection?.[b] && !forecastOf(x, b))).length };
  });
  await pickSource(page, "projection");
  const row = page.locator(`.row[data-idx="${fx.idx}"]`), cell = row.locator(".tiercell:has(.fc-none)").first();
  assert.deepEqual(await tiersOf(page, fx.cls, fx.spec), ["—", fx.mplus], "the role's average is never printed as this spec's letter");
  assert.equal(await cell.locator(".tier").first().isVisible(), false, "the label stands in for the letter");
  for (const width of [1440, 375]) {
    await resizeTo(page, width);
    assert.equal((await cell.innerText()).replace(/\s+/g, " ").trim(), "No read", `${width}px`);
    assert.equal(await row.locator('[data-b="raid"] .nowl').evaluate(el => el.lastChild.textContent), fx.live, "beside today's letter");
  }
  await page.locator('#groupseg button[data-g="class"]').evaluate(el => el.click());
  assert.deepEqual(await row.locator(".bracket").evaluateAll(bs => bs.map(b => b.querySelectorAll(".conf").length)), [0, 1], "without a read there is no confidence to give");
  await page.locator('#groupseg button[data-g="role"]').evaluate(el => el.click());
  await resizeTo(page, 1440, 1000);
  assert.match(await row.locator(".spec-txt").getAttribute("aria-label"), /no read yet, live consensus/);
  assert.ok((await page.locator("#active-key").innerText()).includes(`to go on yet (${fx.unread})`));
  await row.locator(".spec-txt").click();
  await waitForOpenDrawer(page);
  const card = await row.locator(".projbreak").textContent();
  assert.match(card, new RegExp(`No ${reEsc(fcPatchOf(payload().meta))} read yet: there is not enough from creators, test results or outside tier lists to go on\\.`));
  assert.match(card, /55% chance of S or A \(60% with no evidence\)/);
  assert.match(card, /Most specs finish in S or A, so even a B can show 50% or more/);
  assert.doesNotMatch(await row.locator(".projbreak .setrow").first().innerText(), /%/, "no odds without a read");
});

ui("forecast chances stay in the spec card and Compare all, with live comparisons in the card", async (page, t) => {
  const data = payload();
  const pct = (s, b) => hasRead(s.projection?.[b]) ? s.projection[b].parts?.chancePct ?? null : null;
  const priced = data.specs.filter(s => pct(s, "raid") != null && pct(s, "mplus") != null);
  // The frozen record keeps its chances too: the season switch must not take the line away.
  if (!(data.meta.phases.ptr || data.meta.frozenForecast) || !priced.length) return t.skip("no forecast with a chance in it");
  for (const text of await page.locator(".row").allInnerTexts()) assert.doesNotMatch(text, /chance of S or A/, "the live view gives no chance");
  await pickSource(page, "projection");
  for (const width of [1440, 375]) {
    await resizeTo(page, width);
    const rows = page.locator(".row");
    assert.equal(await rows.count(), data.specs.length);
    for (const text of await rows.allInnerTexts()) assert.doesNotMatch(text, /%|±/, "no odds or live disagreement in a forecast row");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  // A spec whose letters differ, so a card that printed the forecast's own letter as "Live" fails here.
  const differs = (s, b) => s.consensus?.[b]?.tier && s.consensus[b].tier !== s.projection[b].tier;
  const spec = priced.find(s => differs(s, "raid") && differs(s, "mplus"))
    ?? priced.find(s => differs(s, "raid") || differs(s, "mplus")) ?? priced[0];
  const row = page.locator(`.row[data-idx="${data.specs.indexOf(spec)}"]`);
  await row.locator(".spec-txt").click();
  await waitForOpenDrawer(page);
  assert.match(await row.locator(".projbreak .fc-context").innerText(), /^Our own estimate, not a source\./);
  const lines = row.locator(".projbreak .setrow");
  for (const [i, b] of ["raid", "mplus"].entries()) {
    const line = lines.nth(i);
    assert.equal(await line.isVisible(), true);
    const text = await line.innerText();
    const p = spec.projection[b];
    assert.ok(text.includes(`${pct(spec, b)}% chance of S or A (${p.parts.typicalPct}% with no evidence)`), text);
    if (p.basis) {
      const why = line.locator(".fc-basis");
      assert.equal(await why.evaluate(el => el.open), false);
      await why.locator("summary").click();
      assert.ok((await why.innerText()).includes(p.basis), "the grade's inputs are available on tap");
    }
    const live = spec.consensus?.[b]?.tier;
    assert.deepEqual(await line.locator(".fc-live:visible").allInnerTexts(), live && !switched(data.meta) ? ["Live " + live] : []);
  }

  await resizeTo(page, 1440);
  await page.click("#allbtn");
  await page.click('#all-bkt [data-bkt="raid"]');
  const cells = await page.$$eval("table.alltab tr[data-spec]", rows => {
    const heads = [...document.querySelectorAll("table.alltab thead tr:first-child th")].map(th => th.dataset.k);
    return rows.map(r => ({ cls: r.dataset.cls, spec: r.dataset.spec,
      text: ["projection", "c:chance", "c:conf"].map(k => r.children[heads.indexOf(k)].textContent.replace(/\s+/g, " ").trim()) }));
  });
  assert.equal(cells.length, data.specs.length);
  for (const c of cells) {
    const s = data.specs.find(x => x.class === c.cls && x.spec === c.spec), p = s.projection.raid;
    assert.deepEqual(c.text, !hasRead(p) ? ["No read", "—", "—"] : [`${p.tier} ${p.score}`, pct(s, "raid") == null ? "—" : `${pct(s, "raid")}%`, LEVELS[p.confidence][1].toLowerCase()], `${c.cls} ${c.spec}`);
  }
  assert.match(await page.locator("#all-ov").textContent(), /“S or A chance” is how likely a spec is to end up S or A\. Most specs do, so even a B can show 50% or more\./);
});

// A fragment-only navigation reloads asynchronously. Open a new document for
// each shared link so assertions always read the receiving page in all engines.
let sharedVisit = 0;
async function openSharedView(page, hash){
  await page.goto("file://" + DIST + "?visit=" + (++sharedVisit) + hash);
  await page.waitForFunction(pageStarted);
}

/* Owner report 2026-12-29: "I am still confused ... when looking at the table and then the compare all
   section." Compare all opened on raid alone with the roles mixed, so its top specs were not the table's. */
const tableRows = page => page.locator("#matrix > .row").evaluateAll(rows => rows.map(r => { const s = SPECS[+r.dataset.idx]; return `${s.spec} ${s.class}`; }));
const matrixRows = page => page.locator(".alltab tr[data-spec]").evaluateAll(rows => rows.map(r => `${r.dataset.spec} ${r.dataset.cls}`));
ui("Compare all opens on the table's own patch, ranking, order and letters", async page => {
  const { meta, sources } = payload(), forecast = !!(meta.phases.ptr || meta.frozenForecast);
  const site = sources.find(s => s.kind === "tier-list" && s.era !== "ptr" && ["raid", "mplus"].every(b => s.pages.some(p => p.bracket === b))).id;
  const letters = (page, side) => page.evaluate(side => {
    if (side === "table") return [...document.querySelectorAll("#matrix > .row")].map(r => [...r.querySelectorAll(".tier")].map(t => t.textContent));
    const heads = [...document.querySelectorAll(".alltab thead tr:first-child th")].map(th => th.dataset.k ?? "");
    const at = heads.flatMap((k, i) => /(^|\.)(consensus|projection)$/.test(k) && !(inForecast() && k.endsWith("consensus")) ? [i] : []);
    return [...document.querySelectorAll(".alltab tr[data-spec]")].map(r => at.map(i => r.children[i].querySelector(".tier")?.textContent ?? "—"));
  }, side);
  for (const source of forecast ? ["consensus", "projection"] : ["consensus"])
    for (const [show, sort, group] of [["both", "overall", "role"], ["both", "mplus", "role"], ["raid", "raid", "role"], ["mplus", "mplus", "rank"], ["both", `raid.${site}`, "role"], ["both", "places", "role"]]) {
      if (sort.includes(".") && source === "projection" || sort === "places" && source === "consensus") continue;
      await page.evaluate(want => { setView(want.source === "projection"); setShow(want.show); state.sort = want.sort; state.group = want.group; syncControls(); render(); }, { source, show, sort, group });
      const who = [source, show, sort, group].join(", ");
      await page.locator("#allbtn").click();
      assert.equal(await page.locator('#all-bkt [aria-pressed="true"]').getAttribute("data-bkt"), show, who);
      assert.deepEqual(await matrixRows(page), await tableRows(page), who + ": the same specs in the same order");
      const shown = await letters(page, "matrix"), table = await letters(page, "table");
      assert.deepEqual(shown, table.map(t => show === "both" ? t : [t[show === "raid" ? 0 : t.length - 1]]), who + ": and the same letters");
      assert.equal(await page.locator(".alltab .all-grp").count(), group === "role" ? 3 : 0, who + ": the roles stand apart where the table keeps them apart");
      await page.locator("#all-close").click();
    }
});

ui("Compare all inherits the selected role and sort, and resets independently", async page => {
  const data = payload(), role = "Tank";
  const src = data.sources.find(x => data.specs.some(s => s.consensus?.raid?.perSource?.some(v => v.source === x.id)));
  const head = key => page.locator(`.alltab thead th[data-k="${key}"]`);
  const matrix = page.locator(".alltab tr[data-spec]");
  for (const width of [1440,375]) {
    await page.setViewportSize({width,height:812});
    await openSharedView(page, "#src=" + src.id + "&role=" + role); // a link from before each site had its column
    assert.equal(await page.evaluate(() => state.sort), "raid." + src.id);
    await page.locator("#allbtn").press("Enter");
    await page.waitForFunction(()=>document.activeElement?.id==="all-close");
    assert.equal(await matrix.count(),data.specs.filter(s=>s.role===role).length);
    assert.equal(await head("raid." + src.id).getAttribute("aria-sort"),"descending");
    const box = await page.locator(".alltab thead th").nth(1).boundingBox();
    assert.ok(box.x + box.width <= width, "the first number is beside the name, on a phone too");
    const reset = page.locator("#all-reset");
    await reset.press("Enter");
    assert.equal(await head("overall").getAttribute("aria-sort"),"descending");
    assert.equal(await matrix.count(),data.specs.length);
    assert.equal(await page.evaluate(()=>document.activeElement.id),"all-reset");
    await page.reload();
    await page.waitForFunction(pageStarted);
    assert.equal(await head("overall").getAttribute("aria-sort"),"descending");
    assert.equal(await matrix.count(),data.specs.length);
    await page.keyboard.press("Escape");
    assert.deepEqual(await page.evaluate(()=>[state.source,state.sort,state.role]),["consensus","raid." + src.id,role]);
  }
  if (data.meta.phases.ptr || data.meta.frozenForecast) {
    await openSharedView(page, "#src=projection&role=Healer");
    await page.locator("#allbtn").click();
    assert.equal(await head("raid.projection").count(), 1);
    assert.equal(await matrix.count(),data.specs.filter(s=>s.role==="Healer").length);
  }
});

ui("Compare all keeps the ranking, sort and matching filters through drilldown and reload", async page => {
  const { specs, sources } = payload();
  const source = sources.find(x => specs.some(s => s.consensus?.mplus?.perSource?.some(v => v.source === x.id))).id;
  const pick = specs.find(s=>s.role==="Tank");
  const selected = page.locator('#all-bkt [aria-pressed="true"]');
  const row = page.locator(".row.open");
  for (const width of [1440,375]) {
    await page.setViewportSize({width,height:812});
    await openSharedView(page, "#" + new URLSearchParams({role:pick.role,show:"mplus",sort:"mplus."+source,q:pick.class}));
    await page.locator("#allbtn").press("Enter");
    assert.equal(await selected.getAttribute("data-bkt"),"mplus");
    assert.equal(await page.locator(`.alltab thead th[data-k="${source}"]`).getAttribute("aria-sort"),"descending");
    await page.locator('#all-bkt [data-bkt="raid"]').click();
    await page.reload();
    await page.waitForFunction(pageStarted);
    assert.equal(await selected.getAttribute("data-bkt"),"raid","an explicit overlay setting wins on reload");
    await page.locator('#all-bkt [data-bkt="mplus"]').click();
    await page.locator(`.alltab tr[data-cls="${pick.class}"][data-spec="${pick.spec}"] .all-spec`).press("Enter");
    assert.equal(await row.locator(".spec-txt").textContent(),pick.spec);
    assert.equal(await row.locator(".share-actions a").getAttribute("href"),specPageName(pick));
    await page.reload();
    await page.waitForFunction(pageStarted);
    await row.locator(".spec-txt").press("Enter");
    assert.deepEqual(await page.evaluate(()=>[state.role,state.show,state.sort,state.q]), [pick.role,"mplus","mplus."+source,pick.class]);
    assert.equal(await page.locator(".row.clickable").count(),specs.filter(s=>s.role===pick.role && s.class===pick.class).length);
  }
});

/* The table shows every site's own letter for all 40 specs with no click (owner decision 2026-12-29).
   A column that showed another site's letter, or raid's in the M+ half, is the fault this holds. */
ui("every site has its own column of its own letters, for raid and for Mythic+", async page => {
  const data = payload(), live = data.sources.filter(s => s.kind === "tier-list" && (s.era ?? "live") === "live");
  const counted = live.filter(src => data.specs.some(s => ["raid", "mplus"].some(b => s.consensus?.[b]?.perSource?.some(v => v.source === src.id))));
  assert.ok(counted.length >= 2, "expected several tier-list sources");
  for (const [show, brackets] of [["both", ["raid", "mplus"]], ["raid", ["raid"]], ["mplus", ["mplus"]]]) {
    await page.locator(`#showseg [data-show="${show}"]`).click();
    for (const width of [1440, 900, 375]) {
      await resizeTo(page, width);
      const seen = await page.evaluate(() => ({
        rows: [...document.querySelectorAll("#matrix > .row")].map(r => [+r.dataset.idx, Object.fromEntries([...r.querySelectorAll(".bracket")].filter(b => getComputedStyle(b.querySelector(".tier")).display !== "none" && b.querySelector(".tier").getClientRects().length)
          .map(b => [b.dataset.b, [...b.querySelectorAll(".sl")].filter(el => el.getClientRects().length).map(el => [el.querySelector(".vh").textContent.trim(), el.lastChild.textContent])]))]) }));
      assert.equal(seen.rows.length, data.specs.length);
      for (const [idx, shown] of seen.rows) {
        const s = data.specs[idx];
        const unplaced = (b, id) => Object.hasOwn(s.ratings?.[b] ?? {}, id) && s.ratings[b][id] == null;
        assert.deepEqual(shown, Object.fromEntries(brackets.map(b => [b, counted.map(src => [`${src.name} ${b === "raid" ? "raid" : "Mythic+"}`,
          s.consensus?.[b]?.perSource?.find(v => v.source === src.id)?.tier ?? (unplaced(b, src.id) ? "TBD" : "–")])])), `${show}, ${width}px: ${s.spec} ${s.class}`);
      }
    }
  }
});

/* Where our fonts don't load, the reader's own stand in, and they can be a good deal wider: the two
   switches then needed 336px of a 320px phone (2026-12-29, seen only on GitHub's Linux). */
ui("a phone page fits its screen in a wide system font too", async page => {
  const views = payload().meta.phases.ptr ? ["", "#src=projection&era=ptr"] : [""];
  for (const hash of views) {
    await openSharedView(page, hash || "#show=both");
    await page.addStyleTag({ content: ':root{--body:Verdana,"DejaVu Sans",sans-serif !important; --mono:"Courier New","DejaVu Sans Mono",monospace !important}' });
    for (const width of [320, 360, 375]) {
      await resizeTo(page, width, 812);
      assert.ok(await page.evaluate(() => document.fonts.ready.then(() => document.documentElement.scrollWidth)) <= width, `${hash || "live"} at ${width}px`);
      const cut = await page.locator("#viewbar button, #roleseg button").evaluateAll((els, w) => els.filter(el => { const r = el.getBoundingClientRect(); return r.right > w || r.left < 0 || el.scrollWidth > el.clientWidth + 1; }).map(el => el.textContent.trim()), width);
      assert.deepEqual(cut, [], `${hash || "live"} at ${width}px: every switch is whole`);
    }
  }
});

/* Faults the review of 2026-12-29 found, which every other test had passed. */
ui("with one ranking on screen no empty column is left, and the words are about that ranking", async page => {
  const data = payload(), forecast = !!(data.meta.phases.ptr || data.meta.frozenForecast);
  const spare = () => page.evaluate(() => [...document.querySelectorAll("#matrix > .row, #matrix > .head")].filter(el => {
    const cells = el => [...el.children].flatMap(c => { const { display } = getComputedStyle(c); return display === "none" || c.matches(".drawer, .rowbar, .hgroup") ? [] : display === "contents" ? cells(c) : [c]; });
    return getComputedStyle(el).gridTemplateColumns.replace(/\[[^\]]*\]/g, " ").trim().split(/\s+/).length !== cells(el).length;
  }).length);
  for (const nobody of [false, true]) {
    if (nobody) await page.evaluate(() => { RANKINGS.length = 0; });
    for (const source of forecast ? ["consensus", "projection"] : ["consensus"]) for (const show of ["both", "raid", "mplus"]) {
      await pickSource(page, source);
      await page.locator(`#showseg [data-show="${show}"]`).click();
      for (const width of [1440, 900]) {
        await resizeTo(page, width);
        assert.equal(await spare(), 0, `${source}, ${show}, ${width}px${nobody ? ", nobody has ranked it" : ""}`);
      }
      if (source === "consensus" || show === "both") continue;
      const other = show === "raid" ? "M+" : "Raid";
      for (const words of await page.locator("#matrix .groupconf").allTextContents()) assert.ok(!words.includes(other), `${show}: ${words}`);
      const reads = data.specs.filter(s => hasRead(s.projection?.[show])).length;
      assert.match(await page.locator("#active-key").textContent(), new RegExp(`of ${reads} grade`), show + ": the count is of the grades on screen");
    }
  }
});

ui("a site already on the next season keeps its final letters, dated as such, in the table, the card and Compare all", async page => {
  const planted = await page.evaluate(() => {
    const src = liveLists().at(-1), s = SPECS.find(s => ["raid", "mplus"].every(b => countedLetter(s, b, src.id)));
    for (const x of SPECS) for (const b of ["raid", "mplus"]) {
      for (const v of x.consensus?.[b]?.perSource ?? []) if (v.source === src.id) Object.assign(v, { lane: "frozen", frozenAsOf: "2026-12-10" });
      if (x.ratings?.[b]?.[src.id]) x.ratings[b][src.id] = "D"; // what its new list says
    }
    for (const p of src.pages) { p.published = "2026-12-28"; p.url = "https://example.invalid/next-season"; }
    FROZEN_SOURCES.add(src.id);
    render();
    return { id: src.id, name: src.name, cls: s.class, spec: s.spec, role: s.role, letters: ["raid", "mplus"].map(b => countedLetter(s, b, src.id).tier), dates: listDateWords(src, "raid", s.role) };
  });
  assert.equal(planted.dates, "final Dec 10");
  const heading = await page.locator("#matrix .grouphdr").evaluateAll((els, role) => els.find(el => el.textContent.includes(`Live ${role} tier list`)).textContent, planted.role);
  assert.match(heading, /final Dec\s10/);
  assert.doesNotMatch(heading, /Dec 28/, "the new list's date is not these letters' date");
  const card = await page.evaluate(({ cls, spec, name }) => {
    const row = [...new DOMParser().parseFromString(shortCardHTML(SPECS.find(s => s.class === cls && s.spec === spec)), "text/html").querySelectorAll(".srcratings tr")].find(tr => tr.querySelector("th").textContent === name);
    return { letters: [...row.querySelectorAll(".sl")].map(el => el.lastChild.textContent), links: row.querySelectorAll("a").length };
  }, planted);
  assert.deepEqual(card, { letters: planted.letters, links: 0 });
  await page.locator("#allbtn").click();
  const cells = await allCells(page, planted.cls, planted.spec);
  assert.deepEqual(["raid", "mplus"].map(b => cells[`${b}.${planted.id}`]), planted.letters, "Compare all shows the letters the average counted");
});

ui("orders and links hold when the ranking, the grouping or the page around them changes", async (page, t) => {
  const { meta, specs } = payload(), cycle = !!meta.phases.ptr && !meta.phases.ptrSunset;
  // By class, the grid's sections are classes. Compare all's are roles, so its order is the average's.
  await page.locator('#groupseg button[data-g="class"]').evaluate(el => el.click());
  await page.locator("#allbtn").click();
  const overall = s => { const n = ["raid", "mplus"].map(b => s.consensus?.[b]?.score).filter(Number.isFinite); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : -1; };
  const dps = (await page.locator(".alltab tr[data-spec]").evaluateAll(rows => rows.map(r => [r.dataset.cls, r.dataset.spec]))).map(([c, s]) => specs.find(x => x.class === c && x.spec === s)).filter(s => s.role === "DPS").map(overall);
  assert.deepEqual(dps, [...dps].sort((a, b) => b - a), "best average first inside a role");
  await page.keyboard.press("Escape");
  // A Compare all link from before both rankings shared the table always named a boss, and meant raid.
  await openSharedView(page, "#view=all&ae=1");
  assert.equal(await page.locator('#all-bkt [aria-pressed="true"]').getAttribute("data-bkt"), "raid");
  if (!cycle) return;
  // The Ladder draws live numbers, so its bar opens the card that holds them.
  await openSharedView(page, "#src=projection&era=ptr");
  await page.locator("#ladderbtn").click();
  await page.waitForFunction(() => document.activeElement?.id === "ladder-close"); // it takes the focus as it opens
  const bar = page.locator("#ladder-ov .ladderrow:not(.ladder-ptr)").first();
  if (await bar.count()) {
    await bar.press("Enter");
    assert.deepEqual(await page.evaluate(() => [state.source, state.era]), ["consensus", "both"]);
  }
  if (meta.frozenForecast) return;
  await clearNextLists(page);
  // The creators' order gives way where they ranked nothing, and a link to it opens on it.
  const plant = (...brackets) => page.evaluate(brackets => { RANKINGS.length = 0;
    const s = SPECS.find(s => s.role === "Tank");
    for (const bracket of brackets) RANKINGS.push({ creator: "One", bracket, role: "Tank", date: "2030-01-06", of: 6, places: [{ class: s.class, spec: s.spec, url: "https://youtu.be/fixture", first: 1, tied: false, place: 1 }] });
    setView(true); state.show = "both"; state.sort = "places"; syncControls(); render(); }, brackets);
  await plant("mplus");
  await page.locator('#showseg [data-show="raid"]').click();
  assert.equal(await page.evaluate(() => state.sort), "raid");
  // Specs without a place follow the score on screen, not the average of raid and M+.
  await plant("raid");
  await page.locator('#showseg [data-show="raid"]').click();
  const scores = await page.evaluate(() => sortList(SPECS, "places", "rank", "raid").filter(s => !placesOf(s).length).map(s => ratingFor(s, "raid").score));
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
  // A creator who ranked a role for raid and for M+ is said to have done both, and stands in both.
  await plant("raid", "mplus");
  const said = (await page.locator("#others-note").textContent()).replace(/\s+/g, " ");
  assert.match(said, /One 1 tank in raid, 1 tank in M\+, Jan 6/);
  assert.match(said, /We have no \S+ ranking of raid DPS, raid healers, M\+ DPS or M\+ healers yet\./, "the roles nobody ranked, and not the one somebody did");
  assert.doesNotMatch(said, /All in/);
  for (const show of ["raid", "mplus"]) {
    await page.locator(`#showseg [data-show="${show}"]`).click();
    assert.equal(await page.evaluate(() => state.sort), "places", show);
    assert.equal(await page.locator("#matrix .others b").count(), 1, show);
  }
  // Leaving older rankings out does not depend on a site's list being outdated.
  await page.evaluate(() => { SPECS.find(s => s.role === "Tank").outlook = { ...SPECS.find(s => s.role === "Tank").outlook, latestTuning: "2030-01-07" }; render(); });
  await page.locator("label:has(#exclude-outdated)").click();
  assert.equal(await page.locator("#exclude-outdated").isChecked(), true);
  assert.equal(await page.locator("#matrix .others b").count(), 0);
});

ui("consensus and projection views render their own computed tiers", async page => {
  const data = payload();
  const both = data.specs.filter(s => s.consensus?.raid?.tier && s.projection?.raid?.tier);
  const spec = both.find(s => hasRead(s.projection.raid)) ?? both[0], bare = both.find(s => !hasRead(s.projection.raid));
  assert.ok(spec, "expected a spec with both a consensus and a projection");

  await page.evaluate(() => document.querySelector('#srcseg button[data-source="consensus"]').click());
  await page.waitForTimeout(120);
  assert.deepEqual(await tiersOf(page, spec.class, spec.spec),
    [spec.consensus.raid.tier, spec.consensus.mplus.tier]);

  await page.evaluate(() => document.querySelector('#srcseg button[data-source="projection"]').click());
  await page.waitForTimeout(120);
  assert.deepEqual(await tiersOf(page, spec.class, spec.spec),
    [forecastLetter(spec.projection.raid), forecastLetter(spec.projection.mplus)],
    "the projection view must show the projection, not the consensus beside it");
  if (bare) assert.equal((await tiersOf(page, bare.class, bare.spec))[0], "—", "a cell with nothing from the coming patch prints no letter");

  // Unread specs follow the read ones, in the order of the live grades their cells show.
  if (!switched(data.meta)) {
    const order = await page.evaluate(() => {
      const mean = (s, of) => { const xs = ["raid", "mplus"].map(b => of(s, b)?.score).filter(Number.isFinite); return xs.length ? xs.reduce((a, c) => a + c) / xs.length : null; };
      return ["DPS", "Healer", "Tank"].map(role => [...document.querySelectorAll(".row.clickable")].map(r => SPECS[r.dataset.idx]).filter(s => s.role === role)
        .map(s => ({ read: mean(s, forecastOf), live: mean(s, (x, b) => (x.published ?? x.consensus)?.[b]) })));
    });
    for (const role of order) {
      const read = role.filter(r => r.read != null), rest = role.filter(r => r.read == null);
      assert.deepEqual(role.map(r => r.read != null), [...read.map(() => true), ...rest.map(() => false)], "a spec with a read comes before one without");
      assert.deepEqual(rest.map(r => r.live), rest.map(r => r.live).sort((a, b) => b - a), "the rest by live grade, best first");
    }
  }
});


ui("era=PTR renders no live-only metric row", async page => {
  if (!payload().meta.phases.ptr) return; // no cycle, no view that keeps to one
  await clickEra(page, "ptr");
  await page.waitForTimeout(150);
  // open a spec with numbers in both eras and read its metric section headers
  await page.evaluate(() => document.querySelectorAll(".row.clickable")[0].click());
  await page.waitForTimeout(400);
  /* With a cycle open the PTR view keeps to that cycle (owner decision 2026-12-05), so a spec
     with no PTR rows of the cycle's own renders no metric section at all there. The sections
     must appear exactly when the spec holds rows the view keeps, and never a live one. */
  const seen = await page.evaluate(() => {
    const row = document.querySelector(".row.open");
    const s = SPECS[Number(row.dataset.idx)];
    return { headings: [...row.querySelectorAll(".metrics .d-h")].map(h => h.textContent.trim()),
      kept: (s.metrics || []).filter(m => metricEra(m) === "ptr" && !preCycleMetric(m)).length };
  });
  assert.equal(seen.headings.length > 0, seen.kept > 0,
    `metric sections render exactly when the spec has PTR rows the view keeps (${seen.kept}), got ${JSON.stringify(seen.headings)}`);
  assert.ok(!seen.headings.some(h => /12\.0\.7|^Current numbers|^Historical WCL/.test(h)),
    `the PTR view must not render live metric sections, got ${JSON.stringify(seen.headings)}`);
});

ui("cycle open: the closed cycle's PTR numbers say they predate it (drawer and Ladder)", async (page, t) => {
  /* 2026-12-05, the 12.2 open. The 12.1 cycle's "12.1 PTR …" series and its 2026-08 Dummy Dome
     cuts stay on file with era "ptr", and unlabelled the PTR view showed them as the open
     cycle's numbers. The forecast never reads them (forecastScope); every surface that shows
     one must say it predates the cycle, and none may file it under the cycle's own patch. */
  const data = payload(), cyc = data.meta.phases.ptr;
  if (!cyc) { t.skip("no PTR cycle is open: no closed cycle's PTR numbers to label"); return; }
  const preMetric = m => m.era === "ptr" && !m.name.includes(cyc.marker);
  const index = data.specs.findIndex(s => s.role === "DPS" && (s.metrics ?? []).some(m => m.bracket === "raid" && preMetric(m)));
  if (index < 0) { t.skip("no closed cycle's DPS raid PTR series on file"); return; }
  const s = data.specs[index], cyclePatch = cyc.label.replace(/\s+PTR$/i, ""), note = `measured before the ${cyc.marker} opened`;
  /* Read in Both: the PTR view keeps to the open cycle (owner decision 2026-12-05), so a
     closed cycle's numbers leave it, which is checked first. */
  const ptrHeads = async era => {
    await clickEra(page, era);
    await page.waitForTimeout(150);
    await page.evaluate(index => { const row = document.querySelector(`.row[data-idx="${index}"]`); if (!row.classList.contains("open")) row.querySelector(".spec-txt").click(); }, index);
    await page.waitForFunction(index => document.querySelector(`.row[data-idx="${index}"]`)?.classList.contains("open"), index, { timeout: 5000 });
    return page.evaluate(index => [...document.querySelectorAll(`.row[data-idx="${index}"] .drawer .d-h`)]
      .map(h => h.textContent.replace(/\s+/g, " ").trim()).filter(h => h.startsWith("PTR numbers")), index);
  };
  const inPtrView = await ptrHeads("ptr");
  assert.ok(!inPtrView.some(h => h.includes(note)), `the PTR view keeps to the open cycle, got ${JSON.stringify(inPtrView)}`);
  const heads = await ptrHeads("both");
  const tested = heads.filter(h => /testing\)/.test(h));
  assert.ok(tested.length > 0, `expected PTR numbers sections in ${s.class} ${s.spec}'s drawer, got ${JSON.stringify(heads)}`);
  for (const h of tested) {
    const patch = /\((\d+(?:\.\d+)+) testing\)/.exec(h)?.[1];
    if (patch === cyclePatch) assert.ok((s.metrics ?? []).some(m => m.name.includes(cyc.marker)),
      `"${h}" files a series under the open cycle with no ${cyc.marker} row on file`);
    else assert.ok(h.includes(note), `a closed cycle's section must say it predates the cycle: "${h}"`);
  }
  if (s.ptrDummy?.targets && !(cyc.since && String(s.ptrDummy.asOf ?? "") >= cyc.since)) {
    const dome = heads.find(h => h.startsWith("PTR numbers · Dummy Dome"));
    assert.ok(dome?.includes(note), `a pre-cycle Dummy Dome cut must say so: "${dome}"`);
  }

  await page.evaluate(() => document.getElementById("ladderbtn").click());
  await page.waitForSelector(".lgrp");
  const fams = await page.evaluate(() => [...document.querySelectorAll(".lgrp > .d-h")].map(h => h.textContent.trim()));
  assert.ok(!fams.some(f => f.startsWith("PTR · directional") && !f.includes(`(${cyclePatch})`)),
    `the open cycle's PTR family may hold only its own series, got ${JSON.stringify(fams)}`);
  const prior = fams.find(f => f.startsWith("Earlier PTR"));
  assert.ok(prior?.includes(`before the ${cyc.marker} opened`), `expected an "Earlier PTR" family for the closed cycle, got ${JSON.stringify(fams)}`);
  await page.locator(".lgrp").filter({ has: page.locator(".d-h", { hasText: "Earlier PTR" }) }).locator(".fopt").first().click();
  const cap = await page.locator(".ladder-cap").first().textContent();
  assert.ok(cap.includes(note) && cap.includes(`not part of the ${cyclePatch} forecast`), `the closed cycle's series caption must say it predates the cycle: "${cap}"`);
});

ui("the What-changed strip agrees with the arrows the grid actually draws", async page => {
  // The strip narrates the movement baseline; the consensus grid draws ▲▼ per row. If these two
  // disagree the page is contradicting itself on one screen — which is exactly what it
  // did while the strip was consensus-only and the grid was showing another view.
  // Forecast rows compare with the live grade instead and draw none (owner decision 2026-12-28),
  // so there the strip is held to the payload.
  await page.evaluate(() => document.querySelector('#srcseg button[data-source="consensus"]').click());
  await page.waitForTimeout(150);
  const read = () => page.evaluate(() => {
    const host = document.getElementById("changes");
    const strip = host?.textContent ?? "";
    const up = /▲\s*(\d+)/.exec(strip), down = /▼\s*(\d+)/.exec(strip);
    const drawn = [...document.querySelectorAll("#matrix .mv")];
    return {
      shown: !!host && !host.hidden && strip.trim().length > 0,
      stripUp: up ? +up[1] : 0, stripDown: down ? +down[1] : 0,
      drawnUp: drawn.filter(e => e.dataset.d === "up").length,
      drawnDown: drawn.filter(e => e.dataset.d === "down").length,
      label: (document.querySelector("#changes summary")?.textContent ?? ""),
    };
  });

  /* Agreement has TWO honest shapes, and asserting only the first is how this test broke:
     it required the strip to be present in the projection lane, which was only true while
     the payload carried 11 phantom forecast arrows from the v1→v2 recompute. With those
     correctly gone, the strip hides — and hiding is right, because zero movement means
     nothing moved. So: when the strip is up, its counts and lane label must match the grid;
     when it is hidden, the grid must draw nothing. Both directions are checked, so an
     empty strip can never be a free pass for a grid that IS drawing arrows. */
  const agrees = (v, lane, labelRe) => {
    /* A THIRD honest shape (2026-08-15): the strip is shown but is narrating a version
       BOUNDARY rather than a lane — "Season N baseline established". No comparison was
       possible, so it names no lane and draws no arrows, and the right check is the same one
       the hidden branch makes. The flip guarantees this state via its mandatory
       CONSENSUS_VERSION bump; before the message existed the strip hid and this test red on
       the sanity line instead. */
    if (v.shown && /baseline established/i.test(v.label)) {
      assert.equal(v.stripUp + v.stripDown, 0, `${lane}: a baseline-established strip must claim no arrows`);
      assert.equal(v.drawnUp + v.drawnDown, 0,
        `${lane}: the strip says the baseline is incomparable but the grid draws ${v.drawnUp + v.drawnDown} arrows`);
      return;
    }
    if (v.shown) {
      assert.equal(v.drawnUp, v.stripUp, `${lane}: strip ▲${v.stripUp}, grid ${v.drawnUp}`);
      assert.equal(v.drawnDown, v.stripDown, `${lane}: strip ▼${v.stripDown}, grid ${v.drawnDown}`);
      assert.match(v.label, labelRe, `${lane}: the strip must name the lane it is narrating`);
    } else {
      assert.equal(v.drawnUp + v.drawnDown, 0,
        `${lane}: the strip is hidden but the grid draws ${v.drawnUp + v.drawnDown} arrows — the page contradicts itself`);
    }
  };

  agrees(await read(), "consensus", /Consensus/);
  if (!payload().meta.phases.ptr && !payload().meta.frozenForecast) {
    assert.ok(await page.locator("#srcseg .projbtn").isDisabled(), "no forecast between cycles without a saved record");
    return;
  }

  /* …and in the projection view the strip must count the forecast's own moves, not the consensus
     letters it once went on printing there (audit 2026-07-24, C3). Its rows draw no arrow: a red ▼
     beside "live B" would read as a fall from it. */
  await page.evaluate(() => document.querySelector('#srcseg button[data-source="projection"]').click());
  await page.waitForTimeout(200);
  const oursRe = new RegExp(`${reEsc(fcPatchOf(payload().meta))} Forecast`);
  const ours = await read(), oursMoved = payload().specs.flatMap(s => ["raid", "mplus"].map(b => s.projMovement?.[b]).filter(Boolean));
  assert.equal(await page.locator("#matrix .mv").count(), 0, "a forecast row draws no movement arrow");
  assert.equal(ours.stripUp, oursMoved.filter(m => m.delta > 0).length, "projection: the strip's ▲ count");
  assert.equal(ours.stripDown, oursMoved.filter(m => m.delta < 0).length, "projection: the strip's ▼ count");
  if (ours.shown) assert.match(ours.label, oursRe, "projection: the strip must name the lane it is narrating");

  // The lane really does switch when there IS something to narrate — otherwise the whole
  // test could pass on a payload with no movement anywhere, which is the state that broke it.
  const labelled = await page.evaluate(() => {
    const out = {};
    for (const src of ["consensus", "projection"]) {
      document.querySelector(`#srcseg button[data-source="${src}"]`).click();
      const host = document.getElementById("changes");
      out[src] = (!host.hidden && host.textContent.trim()) ? (document.querySelector("#changes summary")?.textContent ?? "") : null;
    }
    return out;
  });
  const told = Object.entries(labelled).filter(([, v]) => v);
  const shownLanes = told.filter(([, label]) => !/baseline established/i.test(label));
  /* The BASELINE-ESTABLISHED state is a third possibility, not a failure (2026-08-15). When
     the movement baseline sits across a version boundary — which the flip's mandatory
     CONSENSUS_VERSION bump guarantees — no lane can be compared, and the strip deliberately
     renders an explanation instead of arrows. It names no lane because it is not narrating
     one, so the lane-name assertion below must not apply to it. Before the strip had that
     message it hid entirely and this test red at the flip state on the sanity line. */
  const boundaryOnly = told.length > 0 && !shownLanes.length;
  /* A FOURTH honest shape (2026-08-19): the payload really has no movement in EITHER lane,
     so both strips are correctly hidden and there is nothing for either to narrate.
     Demanding movement here asserted the DATASET rather than the code — the same mistake
     already corrected in the drill-through test below — and went red on the first night
     that legitimately moved nothing (nightly a2ef039, "0 consensus moves"). Note the two
     lanes carry SEPARATE fields: consensus movement lands on `spec.movement`, the forecast's
     on `spec.projMovement` (they are computed by different passes, movementFor and
     projectionMovementFor), so a check reading only one of them would go blind to the other.
     The guard now runs in BOTH directions, which is strictly stronger than the assertion it
     replaces: with movement present a lane must narrate it, and with none present no lane
     may claim any. `agrees()` above has already tied each strip to the arrows the grid
     actually draws, so a hidden strip still cannot mask a grid that IS drawing. */
  const payloadMoved = payload().specs.some(sp =>
    Object.values(sp.movement ?? {}).some(Boolean) ||
    Object.values(sp.projMovement ?? {}).some(Boolean));
  if (!boundaryOnly) {
    if (payloadMoved) {
      assert.ok(shownLanes.length > 0, "sanity: at least one lane must have movement to narrate");
    } else {
      /* A FIFTH honest shape (2026-08-25): the strip also opens for its NON-movement
         lanes — "N specs with fresh info", and Dummy Dome shifts inside a cycle — and
         then states an explicit ▲0 ▼0 arrow count. That is not a movement claim, so a
         visible strip is allowed here; what it may not do is claim a nonzero arrow.
         First hit by the Archon S2 metric merge: ranks moved (drawer rankDeltas) but no
         tier letter did, fresh-info specs existed, and the old total-absence assertion
         red on a strip honestly reading "▲0 ▼0 tier moves · N specs with fresh info".
         A SIXTH (2026-12-23): on the day the forecast's model changes, its strip says so and
         counts nothing. The test after this one plants that day. */
      for (const [src, label] of shownLanes) {
        if (src === "projection" && /new method/.test(label)) { assert.doesNotMatch(label, /[▲▼]/); continue; }
        assert.match(label, /▲0(?!\d)/,
          `payload has no ${src} movement — a visible strip must count ▲0, got: ${label}`);
        assert.match(label, /▼0(?!\d)/,
          `payload has no ${src} movement — a visible strip must count ▼0, got: ${label}`);
      }
    }
    for (const [src, label] of shownLanes) {
      assert.match(label, src === "consensus" ? /Consensus/ : oursRe,
        `the ${src} strip must name its own lane, not the other one`);
    }
  }
});

ui("on the day the forecast's method changes, its strip says so and never claims that nothing moved", async (page, t) => {
  const { phases, frozenForecast } = payload().meta;
  if (!phases.ptr || frozenForecast) return t.skip("the forecast column is not a live computation");
  const read = (source, scope) => page.evaluate(([source, scope]) => {
    META.movementScope = scope;
    for (const s of SPECS) s.movement = s.projMovement = null;
    document.querySelector(`#srcseg button[data-source="${source}"]`).click();
    const host = document.getElementById("changes");
    return host.hidden ? "" : host.textContent.replace(/\s+/g, " ").trim();
  }, [source, scope]);
  const changed = { consensus: true, ranks: true, projection: false };
  const strip = await read("projection", changed);
  assert.ok(strip.startsWith(`What changed ${fcPatchOf(payload().meta)} Forecast — new method, no earlier letters to compare with`), strip);
  assert.match(strip, /We now work this forecast out in a new way, so its letters can't be compared with the ones before\./);
  assert.doesNotMatch(strip, /[▲▼]|tier moves/);
  assert.doesNotMatch(await read("consensus", changed), /new method|new way/, "the live lists are read as before");
  assert.doesNotMatch(await read("projection", { ...changed, projection: true }), /new method|new way/, "one update later the arrows are back");
  assert.doesNotMatch(await read("projection", null), /new method|new way/, "nor without a baseline");
});

/* The first update of a new season has no earlier letters on its scale. The strip said so only when it
   had nothing else to tell, and with one new opinion it read "▲0 ▼0 tier moves" instead (2026-12-26). */
ui("the first update of a season says that its baseline is new, also beside fresh info", async page => {
  const read = (source, consensus, fresh) => page.evaluate(([source, consensus, fresh]) => {
    META.movementScope = { consensus, ranks: true, projection: true };
    for (const s of SPECS) { s.movement = s.projMovement = null; if (s.ptrDummy) s.ptrDummy.rankDelta = 0; }
    newInfoFor = s => fresh && s === SPECS[0] ? { label: "fixture" } : null;
    document.querySelector(`#srcseg button[data-source="${source}"]`)?.click();
    renderChanges();
    const host = document.getElementById("changes");
    return host.hidden ? "" : host.textContent.replace(/\s+/g, " ").trim();
  }, [source, consensus, fresh]);
  for (const fresh of [false, true]) {
    const strip = await read("consensus", false, fresh);
    assert.match(strip, /^What changed Season \d+ baseline established/);
    assert.match(strip, /nothing to compare yet rather than nothing having moved/);
    assert.doesNotMatch(strip, /[▲▼]|No Consensus tier moves/);
    assert.equal(/1 specs with fresh info/.test(strip), fresh);
  }
  assert.match(await read("consensus", true, true), /▲0 ▼0 tier moves/, "an ordinary quiet update counts its arrows");
  assert.doesNotMatch(await read("projection", false, true), /baseline established/, "the forecast's own letters are compared as before");
});

ui("a deep link restores view state and the named drawer", async page => {
  await page.waitForTimeout(700);
  const s = await page.evaluate(() => ({
    src: [...document.querySelectorAll("#srcseg button")].find(b => b.getAttribute("aria-pressed") === "true")?.dataset.source,
    era: state.era,
    open: [...document.querySelectorAll(".row.open .spec-txt")].map(e => e.textContent.trim()),
    inert: [...document.querySelectorAll(".row.open .drawer")].every(d => d.inert === false),
  }));
  assert.equal(s.src, "projection");
  // Post-flip there is no PTR era: the era param is an inert no-op (dropped, the rest
  // of the link still applies — the same rule as a removed overlay's view=) and the
  // view is pinned live; the projection view itself stays reachable through the
  // frozen-forecast lane (B6), which is what keeps src=projection restorable at all.
  assert.equal(s.era, payload().meta.phases.ptr ? "ptr" : "live");
  assert.deepEqual(s.open, ["Destruction"]);
  assert.ok(s.inert, "an open drawer must not be inert");
}, "#src=projection&era=ptr&role=DPS&spec=warlock-destruction");

ui("closed drawers contribute no keyboard tab stops", async page => {
  for (const i of [0, 1, 2]) {
    await page.evaluate(i => document.querySelectorAll(".row.clickable")[i].click(), i);
    await page.waitForTimeout(200);
  }
  await page.evaluate(() => document.getElementById("closeAll").click());
  await page.waitForTimeout(500);
  const state = await page.evaluate(() => ({
    open: document.querySelectorAll(".row.open").length,
    leaky: [...document.querySelectorAll(".row:not(.open) .drawer")].filter(d => d.inert !== true).length,
  }));
  assert.equal(state.open, 0);
  assert.equal(state.leaky, 0, "every closed drawer must be inert");
});

ui("set-only reviews are attributed, cycle-specific and separate from forecast evidence", async (page, t) => {
  if (!payload().meta.phases.ptr) return t.skip("no open PTR cycle");
  const view = await page.evaluate(() => {
    const s = { ...SPECS[0], ptr: null, outlook: { latestTuning: "2030-01-03" },
      ptrSetReview: { marker: PHASE.ptr.marker, asOf: "2030-01-02", author: "Reviewer",
        source: "https://www.wowhead.com/news=123", summary: "A <sample> review." } };
    const read = era => {
      state.era = era;
      const el = document.createElement("div");
      el.innerHTML = cycleSetHTML(s);
      return el.querySelector(".set-review")?.textContent ?? null;
    };
    const summary = () => {
      state.era = "both";
      const el = document.createElement("div");
      el.innerHTML = drawerHTML(s);
      return el.querySelector(".d-summary").textContent;
    };
    const opening = summary();
    const current = [read("both"), read("ptr"), read("live")];
    s.ptrSetReview.marker = "previous cycle";
    const later = summary();
    s.ptr = { verdict: "Mixed", summary: "A writeup.", changes: [], asOf: "2030-01-02", source: "https://www.wowhead.com/news=124" };
    return [...current, read("both"), tuningNote(s,"2030-01-02"), tuningNote(s,"2030-01-03"), opening, later, summary()];
  });
  for (const text of view.slice(0,2)) {
    assert.match(text, /Reviewer, 2030-01-02/);
    assert.match(text, /A <sample> review\./);
    assert.match(text, /excluded from forecast.*predates later tuning/);
  }
  assert.deepEqual(view.slice(2,4), [null,null]);
  assert.match(view[4], /Before 2030-01-03 tuning · counts for less in the forecast/);
  assert.equal(view[5], "");
  assert.match(view[6], /spec as a whole.*Reviewer’s review/);
  assert.doesNotMatch(view[7], /Reviewer’s review/);
  assert.match(view[8], /A writeup\..*Before 2030-01-03 tuning/);
  assert.doesNotMatch(view[8], /counts for less/, "the forecast reads no writeup, so an old one loses nothing");
});

ui("the movers strip uses the displayed forecast and its actual inputs", async (page, t) => {
  const data = payload();
  const expected = [];
  /* Part of the gap to live is only the pull toward the role's average, which is not news from the
     patch. Until the season switch a spec is listed only when the points from the patch's own
     evidence, everything but how it does today, change its letter and point the way it moved
     (2026-12-25), and those points are what it prints. After it the saved record lists every
     letter change. */
  for (const s of data.specs) for (const b of ["raid", "mplus"]) {
    const p = s.projection?.[b], c = s.consensus?.[b];
    if (hasRead(p) && p.score != null && c?.score != null && p.tier && c.tier && p.tier !== c.tier) {
      if (switched(data.meta)) expected.push({ cls: s.class, spec: s.spec, delta: p.score - c.score });
      else if (movedByPatch(data, p, c)) expected.push({ cls: s.class, spec: s.spec, delta: movedByPatch(data, p, c) });
    }
  }
  /* A cycle that has just opened reads only its own evidence (2026-12-01, audit F8), and
     until some lands every forecast cell sits on its consensus letter: there is nothing to
     rank. The strip must then list no one, and the rest of this invariant has no fixture.
     Between cycles the strip compares the frozen record, so an empty list there is a
     failure, as before. */
  if (!expected.length && data.meta.phases.ptr) {
    assert.equal(await page.evaluate(() => document.querySelectorAll("#movers .mvr").length), 0,
      "no forecast cell differs from its consensus letter, yet the strip lists movers");
    t.skip("a PTR cycle is open and no forecast cell has left its consensus letter: no movers to rank");
    return;
  }
  assert.ok(expected.length > 0, "expected the forecast to disagree with the consensus somewhere");

  await page.evaluate(() => document.querySelector("#movers details").open = true);
  if (data.meta.phases.ptr) {
    const patch = fcPatchOf(data.meta);
    assert.deepEqual(await page.locator("#movers .d-h").allTextContents(), [`Rising into ${patch}`, `Falling into ${patch}`]);
    const note = await page.locator("#movers .mvr-note").textContent();
    const saved = data.meta.frozenForecast;
    assert.ok(note.includes(saved ? `saved on ${saved.date}, before release` : await page.evaluate(() => forecastBasisSentence())), note);
    const [now, missing = ""] = note.split("Not in it yet:");
    if (!saved) for (const [key, name] of [["ptrList", `outside ${patch} tier lists`], ["testing", "PTR M+ test logs"], ["panel", "class specialists"]]) {
      const read = data.specs.some(s => ["raid", "mplus"].some(b => s.projection?.[b]?.parts?.points?.[key] != null));
      assert.ok((read ? now : missing).includes(name), `${name} must be named as ${read ? "in" : "missing from"} the forecast: ${note}`);
    }
    assert.ok(note.includes(`Points show how far ${patch} evidence alone moves our score. A spec is listed only when those points change its letter and point the same way as its move from live.`), note);
    assert.match(await page.locator("#movers summary").textContent(), new RegExp(`specs change tier because of ${reEsc(patch)} evidence`));
  }
  await page.waitForTimeout(150);
  const shown = await page.evaluate(() => [...document.querySelectorAll("#movers .mvr")].map(b => ({
    cls: b.dataset.cls, spec: b.dataset.spec,
    delta: +(/(-?\d+) pts?/.exec(b.textContent)?.[1] ?? NaN),
  })));
  assert.ok(shown.length > 0, "expected movers rows");

  // every rendered row must be a real consensus→forecast tier change with the right delta
  for (const row of shown) {
    const match = expected.find(e => e.cls === row.cls && e.spec === row.spec && e.delta === row.delta);
    assert.ok(match, `movers row ${row.cls} ${row.spec} ${row.delta} is not a real forecast-vs-consensus change`);
  }
  // Both lists lead with the BIGGEST move: risers descending (+28 first), fallers
  // ascending (-40 first). Sorting fallers descending would bury the headline drop.
  const risers = shown.filter(r => r.delta > 0), fallers = shown.filter(r => r.delta < 0);
  assert.deepEqual(risers, [...risers].sort((a, b) => b.delta - a.delta), "risers must lead with the biggest gain");
  assert.deepEqual(fallers, [...fallers].sort((a, b) => a.delta - b.delta), "fallers must lead with the biggest drop");
  // it must NOT borrow the movement glyphs — those mean a different axis
  const glyphs = await page.evaluate(() => document.querySelector("#movers").textContent);
  assert.ok(!/[▲▼]/.test(glyphs), "the forecast lane must not reuse the ▲▼ history-movement glyphs");

  // These rows are the ones driven hardest by tiny-n PTR cuts, so they must not headline
  // above their own caveat. renderMovers()'s comment asserted this placement while the
  // markup had it backwards for the strip's whole life (audit 2026-07-25) — assert the DOM,
  // not the comment.
  const order = await page.evaluate(() => {
    const m = document.getElementById("movers"), c = document.getElementById("ptrcaveat");
    return !!(m && c) && (c.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
  assert.equal(order, true, "the movers strip must render BELOW the PTR caveat");

  // The summary counts SPECS, not (spec, bracket) pairs — it published "43 specs change
  // tier" on a 40-spec roster.
  const summary = await page.evaluate(() => document.querySelector("#movers summary").textContent);
  const claimed = +(/(\d+) of (\d+) specs change tier/.exec(summary)?.[1] ?? NaN);
  const realSpecs = new Set(expected.map(e => `${e.cls}|${e.spec}`)).size;
  assert.equal(claimed, realSpecs, `summary says ${claimed} specs, real count is ${realSpecs}: "${summary.trim()}"`);
  assert.ok(claimed <= data.specs.length, "a spec count can never exceed the roster");

  if (switched(data.meta)) {
    // B6: post-flip everything IS the live view and the frozen record renders in it —
    // hiding the strip would hide exactly the record the report card grades.
    assert.equal(await page.evaluate(() => document.getElementById("movers").hidden), false,
      "the movers strip stays visible for the frozen record");
  } else {
    // a 12.0.7-only view has no forecast, so the strip must disappear
    await clickEra(page, "live");
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.getElementById("movers").hidden), true,
      "the movers strip must be era-gated out of a 12.0.7-only view");
  }
});

/* Planted, so each rule of the strip is met on every night's data: a spec that only drifted toward
   its role's average, one whose evidence was too weak to change the letter, one it pulled the other
   way, and four that count, whose order by evidence is not their order by gap. */
ui("the movers strip lists and ranks specs by the points the coming patch's evidence adds", async (page, t) => {
  const { phases, frozenForecast } = payload().meta;
  if (!phases.ptr || frozenForecast) return t.skip("the forecast column is not a live computation");
  const result = await page.evaluate(() => {
    SCALES.consensus.bands = [{ min: 80, tier: "S" }, { min: 60, tier: "A" }, { min: 40, tier: "B" }, { min: 0, tier: "C" }];
    const letter = n => SCALES.consensus.bands.find(b => n >= b.min).tier;
    // [name, live score, forecast score, live standing's points, evidence's points]
    const plan = [["Drift", 20, 62, 0, 0], ["Weak", 20, 75, 5, 10], ["Against", 90, 70, -5, 15],
      ["Big", 55, 85, 2, 30], ["Bigger gap", 10, 82, 1, 5], ["Down", 85, 58, 0, -9], ["One", 85, 79, 0, -1]];
    SPECS.forEach((s, i) => {
      const [, live, score, standing, panel] = plan[i] ?? [];
      s.projection = s.consensus = null;
      if (live == null) return;
      s.spec = plan[i][0];
      s.consensus = { raid: { tier: letter(live), score: live, perSource: [] }, mplus: null };
      s.projection = { raid: { tier: letter(score), score, confidence: "low", basis: "", parts: { evidenceWeight: .5, points: { standing, panel } } }, mplus: null };
    });
    renderMovers();
    const cols = [...document.querySelectorAll("#movers .chlist")];
    return { summary: document.querySelector("#movers summary").textContent, rows: cols.map(col => [...col.querySelectorAll(".mvr")].map(b =>
      [b.dataset.spec, b.querySelector(".mvr-t").textContent, b.querySelector(".mvr-d").textContent])) };
  });
  assert.deepEqual(result.rows, [[["Big", "B → S", "+30 pts"], ["Bigger gap", "C → S", "+5 pts"]],
    [["Down", "S → B", "-9 pts"], ["One", "S → A", "-1 pt"]]]);
  assert.match(result.summary, new RegExp(`4 of ${payload().specs.length} specs change tier because of`));
});

/* One list can move many specs at once, and the strip then reads as if the specs had changed
   (2026-12-25). The build names the lists; the forecast's own strip has other inputs. */
ui("What changed names the lists behind the consensus moves, and never the forecast's", async page => {
  assert.equal(typeof payload().meta.movesFrom, "string", "the build writes the sentence, empty when nothing moved");
  const read = (source, from) => page.evaluate(([source, from]) => {
    META.movesFrom = from;
    META.movementScope = { consensus: true, ranks: true, projection: true };
    SPECS.forEach((s, i) => { s.movement = s.projMovement = i ? null : { raid: { delta: 1, was: "C", since: "2030-01-14" } }; });
    state.source = source;
    renderChanges();
    return document.getElementById("changes").textContent;
  }, [source, from]);
  assert.match(await read("consensus", "All 3 changes come from <i>One</i>'s list."), /All 3 changes come from <i>One<\/i>'s list\./);
  assert.doesNotMatch(await read("projection", "All 3 changes come from One's list."), /changes come from/);
  assert.doesNotMatch(await read("consensus", ""), /undefined|changes come from/);
});

ui("a change-strip row drills through even when a filter is hiding that spec", async page => {
  // openRowFor only searches the CURRENT view and returns false when a filter hides the
  // row, so a naive wiring silently did nothing — the fallback clears filters first.
  await page.evaluate(() => document.querySelector('#roleseg button[data-role="Healer"]').click());
  await page.waitForTimeout(200);
  await page.evaluate(() => { const d = document.querySelector("#changes details"); if (d) d.open = true; });
  await page.waitForTimeout(150);

  const target = await page.evaluate(() => {
    const b = [...document.querySelectorAll("#changes .chjump")]
      .find(x => !x.closest(".chfresh"));
    if (!b) return null;
    b.click();
    return { cls: b.dataset.cls, spec: b.dataset.spec };
  });
  /* A genuinely empty strip is a legitimate state, not a failure: movement tracks
     consensus tiers and metric ranks, so a refresh that only moved projections or
     confidence honestly produces zero rows ("zero movement means nothing actually moved").
     Asserting a non-empty strip tested the DATASET, not the code, and went red the first
     time a real change happened to move nothing movement watches (2026-08-03). Assert the
     invariant instead — rows drill through — and require the empty case to agree with the
     payload rather than be waved through. */
  if (!target) {
    const moved = payload().specs.reduce((n, sp) =>
      n + Object.values(sp.movement ?? {}).filter(Boolean).length, 0);
    assert.equal(moved, 0, "an empty change strip must mean the payload really has no movement");
    return;
  }
  await page.waitForTimeout(1200);
  const open = await page.evaluate(() => [...document.querySelectorAll(".row.open .spec-txt")].map(e => e.textContent.trim()));
  assert.deepEqual(open, [target.spec], `jumping to ${target.cls} ${target.spec} must open it whatever filter was active`);
});

ui("the Ladder shows every name AND every number without panning, at any width", async page => {
  // It used to be a fixed 1000-unit canvas with min-width:780px and values at x=992, so
  // below ~828px you got names or numbers but never both, with no cue that it panned.
  for (const width of [1440, 1024, 768, 560, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.getElementById("ladderbtn").click());
    await page.waitForTimeout(450);
    const r = await page.evaluate(() => {
      const host = document.querySelector("#ladder-chart");
      const h = host.getBoundingClientRect();
      const inView = el => { const b = el.getBoundingClientRect(); return b.left >= h.left - 1 && b.right <= h.right + 1; };
      const vals = [...document.querySelectorAll(".ladderval")], names = [...document.querySelectorAll(".laddername")];
      let overlaps = 0;
      document.querySelectorAll(".ladderrow").forEach(g => {
        const v = g.querySelector(".ladderval"), b = g.querySelector(".ladderbar");
        if (!v || !b) return;
        const vr = v.getBoundingClientRect(), br = b.getBoundingClientRect();
        if (vr.left < br.right && vr.right > br.left && vr.top < br.bottom && vr.bottom > br.top) overlaps++;
      });
      return {
        n: vals.length, valsOut: vals.filter(e => !inView(e)).length, namesOut: names.filter(e => !inView(e)).length,
        pans: host.scrollWidth > host.clientWidth, overlaps,
        targets: [...host.querySelectorAll(".ladderrow")].every(row=>{
          const box = row.getBoundingClientRect();
          return box.height >= 24 && box.width >= h.width - 1;
        }),
        dated: /\d{4}-\d{2}-\d{2}/.test(document.querySelector(".ladder-cap")?.textContent ?? ""),
      };
    });
    assert.ok(r.n > 5, `${width}px: expected a populated ladder`);
    assert.equal(r.valsOut, 0, `${width}px: ${r.valsOut} value labels outside the visible area`);
    assert.equal(r.namesOut, 0, `${width}px: ${r.namesOut} spec names outside the visible area`);
    assert.equal(r.pans, false, `${width}px: the chart must not require horizontal panning`);
    assert.ok(r.targets, `${width}px: every Ladder row is a full-width target at least 24px high`);
    assert.equal(r.overlaps, 0, `${width}px: ${r.overlaps} value labels collide with their own bar`);
    assert.ok(r.dated, `${width}px: every ladder caption must state its own date`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(150);
  }
});

/* Audit 2026-12-23. The box compared the query with the spec's own name, so "Warrior" dimmed
   all 27 DPS bars, both Warriors with them, and a dimmed name was too faint to read. */
ui("the Ladder search finds a class, says what it found and leaves every name readable", async page => {
  await page.locator("#ladderbtn").click();
  await page.waitForFunction(() => !document.querySelector("#ladder-ov.motion-enter"));
  const search = page.locator("#ladder-search");
  const look = async query => {
    await search.fill(query);
    return page.evaluate(() => {
      const rows = [...document.querySelectorAll(".ladderrow")], name = g => `${g.dataset.spec} ${g.dataset.cls}`;
      const rgb = color => color.match(/[\d.]+/g).slice(0, 3).map(Number);
      const light = c => c.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
      const paper = rgb(getComputedStyle(document.querySelector("#ladder-ov .finder-panel")).backgroundColor);
      const contrast = text => {
        let seen = 1;
        for (let el = text; el; el = el.parentElement) seen *= Number(getComputedStyle(el).opacity);
        const a = light(rgb(getComputedStyle(text).fill).map((v, i) => seen * v + (1 - seen) * paper[i])), b = light(paper);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      };
      return { all: rows.map(name), hit: rows.filter(g => g.matches(".hit")).map(name), dim: rows.filter(g => g.matches(".dim")).map(name),
        faint: [...document.querySelectorAll(".laddername, .ladderval")].map(text => [text.textContent, contrast(text)]).filter(([, ratio]) => ratio < 4.5),
        said: document.getElementById("ladder-hits").textContent };
    });
  };
  const { all, hit, dim, said } = await look("");
  assert.ok(all.length > 5);
  assert.deepEqual([hit, dim, said], [[], [], ""], "nothing is marked or announced without a search");

  const cls = await page.locator(".ladderrow").first().getAttribute("data-cls");
  const found = await look(cls.toUpperCase()), want = all.filter(name => name.includes(cls));
  assert.ok(want.length > 0);
  assert.deepEqual(found.hit, want, "every spec of the class is marked");
  assert.deepEqual(found.dim, all.filter(name => !want.includes(name)), "and only the others recede");
  assert.ok(found.said.startsWith(`${want.length} of ${all.length} match`) && (want.length > 4 || want.every(name => found.said.includes(name))), found.said);
  assert.deepEqual(found.faint, [], "a name that recedes keeps 4.5:1");
  assert.equal(await page.locator("#ladder-hits").getAttribute("role"), "status");

  const words = all.at(-1).toLowerCase().split(" ").reverse().join(" ");
  assert.ok((await look(words)).hit.includes(all.at(-1)), "words match in any order, as in the page's own search");
  const nothing = await look("zzz");
  assert.deepEqual([nothing.hit.length, nothing.dim.length, nothing.faint], [0, all.length, []]);
  assert.equal(nothing.said, "No spec here matches");
});

/* Rendered XSS probe. The escaping boundary is the artifact's one load-bearing security
   property, and it can only be checked where the interpolation actually happens: in the
   browser. A static scan of dist/index.html cannot see it — verified by mutation, where
   removing esc() from the take-claim sink left a static check green.

   The fixture deliberately poisons only fields that still PASS validation (build() runs
   the full validator). That is the realistic threat model: an agent distilling a hostile
   creator post writes data that satisfies every schema rule. Identity fields that
   participate in cross-checks — a take's creator/class/spec — are left alone, because
   corrupting those is caught upstream and would make this test prove the wrong thing. */
test("no agent-writable field can inject markup or a handler into the rendered page", skipOpts, async () => {
  const { mkdtemp, rm, cp, readFile, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const MARK = "XSSPROBE";
  const TEXT_BREAK = `${MARK}</` + `script><img src=x onerror="window.__pwned=1">`;
  const ATTR_BREAK = `${MARK}" onmouseover="window.__pwned=1" x="`;

  const root = await mkdtemp(path.join(tmpdir(), "tracker-xss-"));
  try {
    await cp(path.join(ROOT, "data"), path.join(root, "data"), { recursive: true });
    await cp(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true });
    const dp = f => path.join(root, "data", f);
    const load = async f => JSON.parse(await readFile(dp(f), "utf8"));
    const save = (f, v) => writeFile(dp(f), JSON.stringify(v, null, 2) + "\n");

    // Poison the prose of a spec that already HAS a creator take, so every sink in one
    // drawer renders at once.
    const takes = await load("creator-takes.json");
    // The newest one: the page leaves out opinions from before the live season (2026-12-25).
    const newest = list => list.filter(x => !x.superseded).sort((a, b) => b.date.localeCompare(a.date))[0];
    const victim = newest(takes.takes) ?? takes.takes[0];
    const specs = await load("specs.json");
    const s = specs.find(x => x.class === victim.class && x.spec === victim.spec) ?? specs[0];

    // asOf is required on any writeup this fixture SYNTHESISES (the victim spec may not
    // have had one), and it is itself a rendered field — so poison-adjacent values must
    // still be valid data, or the hostile build fails validation before it can be probed.
    /* DERIVE the date, never hard-code it (2026-08-19). The tier-set upkeep gate compares
       tierSet.asOf against the newest build whose notes touch that spec's set, so a literal
       here is a time bomb with a fuse the length of the next set change. It went off: the
       Season-2 launch hotfix advanced Elemental Shaman's tierSet to 2026-08-18, the frozen
       "2026-07-24" fell behind it, and this test died inside build() — before probing a
       single sink — on a fixture fault that looked exactly like a data fault. Reading the
       date off the same feed the gate reads keeps the fixture valid for every future build. */
    const feed = await load("ptr-builds.json");
    const PROBE_DATE = (feed.builds ?? feed).reduce((max, b) => (b.date > max ? b.date : max), "2026-07-24");
    s.ptr = { verdict: "Mixed", theme: TEXT_BREAK, summary: ATTR_BREAK,
      changes: [TEXT_BREAK, ATTR_BREAK], set2: TEXT_BREAK, set4: ATTR_BREAK,
      watch: TEXT_BREAK, source: "https://www.wowhead.com/news/probe", asOf: PROBE_DATE };
    s.tierSet = { set2: TEXT_BREAK, set4: ATTR_BREAK, asOf: PROBE_DATE, source: "https://www.wowhead.com/probe" };
    s.metrics = [...(s.metrics ?? []), { source: "warcraftlogs", bracket: "raid",
      name: `Median rDPS ${TEXT_BREAK}`, value: 1, unit: ATTR_BREAK, asOf: PROBE_DATE },
      /* 2026-12-08: a second poisoned number, for the spec's own static page. That page
         leaves Warcraft Logs' retained aggregates on the tracker, so the row above never
         reaches it; this one, from another metrics source and dated today, does. */
      { source: "murlok", bracket: "raid", name: `Probe number ${TEXT_BREAK}`, value: 2, unit: ATTR_BREAK, asOf: PROBE_DATE }];
    await save("specs.json", specs);

    victim.claim = TEXT_BREAK;                 // creator/class/spec left intact on purpose
    // Both halves of its context: the part beside the date, and the part behind the fold.
    victim.patchContext += ` ${TEXT_BREAK}`;
    victim.patchContext = victim.patchContext.replace(/^(.*?(?: — |$))/, `$1${MARK}<img src=x onerror=window.__pwned=1>. `);
    const note = newest(takes.metaNotes ?? []);
    if (note) note.note = ATTR_BREAK;
    await save("creator-takes.json", takes);

    const community = await load("community.json");
    const cls = (community.classes ?? []).find(c => c.class === s.class);
    if (cls?.creators?.[0]) cls.creators[0].credential = TEXT_BREAK;   // name is cross-checked
    if (cls?.sites?.[0]) cls.sites[0].name = ATTR_BREAK;
    await save("community.json", community);

    /* ptr-builds.json is the most agent-written file in the repo: the nightly ptr-watch
       skill copies `highlights[]` verbatim out of a fetched Discourse thread. It was the
       one sink this fixture never poisoned, and the omission was load-bearing — mutating
       the "Official PTR tuning" list's `esc()` away left this test green (audit 2026-07-25).
       The highlight needs the "<Spec> <Class> " prefix or specBuildChanges drops it and the
       section never renders, which would make a poisoned fixture pass for the wrong reason. */
    const builds = await load("ptr-builds.json");
    const b0 = builds.builds?.[0];
    if (b0) {
      b0.specsAffected = [...new Set([...(b0.specsAffected ?? []), `${s.spec} ${s.class}`])];
      b0.highlights = [`${s.spec} ${s.class} ${TEXT_BREAK}`, ...(b0.highlights ?? [])];
      // Keep the official citation that the intake ledger cross-checks while
      // poisoning this prose sink; otherwise validation correctly rejects the fixture.
      b0.label = `${ATTR_BREAK} ${b0.label ?? ""}`;
      await save("ptr-builds.json", builds);
    }

    const official = await load("official-notes.json");
    for (const source of Object.values(official.sources)) for (const post of source.posts)
      for (const section of post.sections) for (const preview of section.resolution.notes ?? [])
        preview.summary += ` ${TEXT_BREAK}`;
    await save("official-notes.json", official);

    const { build } = await import("../src/build.mjs");
    await build(root);   // real pipeline, including validation
    const hostile = path.join(root, "dist", "index.html");

    const page = await (await ensureBrowser()).newPage({ viewport: { width: 1440, height: 1000 } });
    try {
      await page.goto("file://" + hostile);
      await page.waitForFunction(pageStarted, null, { timeout: 15000 });
      // By class and spec: an opinion about Holy Priest opened Holy Paladin, and the probe saw nothing.
      await page.evaluate(([cls, spec]) => {
        [...document.querySelectorAll(".row.clickable")]
          .find(r => SPECS[r.dataset.idx].class === cls && SPECS[r.dataset.idx].spec === spec)?.click();
      }, [s.class, s.spec]);
      await page.waitForTimeout(700);

      const found = await page.evaluate(mark => ({
        pwned: !!window.__pwned,
        injectedImgs: document.querySelectorAll("img[onerror], img[src='x']").length,
        handlers: [...document.querySelectorAll("*")]
          .filter(e => [...e.attributes].some(a => /^on/i.test(a.name))).length,
        badHrefs: [...document.querySelectorAll("[href]")]
          // The hand-authored brand links are the only sanctioned icon hrefs. Match each
          // exact rel/type/size/path shape; arbitrary relative or data: URLs still fail.
          .filter(e => {
            if(e.tagName !== "LINK") return true;
            const href = e.getAttribute("href") ?? "";
            if(e.rel === "icon" && /^data:image\/svg\+xml,/.test(href)) return false;
            if(e.rel === "icon" && e.type === "image/png" && e.sizes.value === "192x192" && href === "/favicon-192.png") return false;
            if(e.rel === "apple-touch-icon" && e.type === "image/png" && e.sizes.value === "180x180" && href === "/apple-touch-icon.png") return false;
            return true;
          })
          // The pages this build publishes are the ONLY sanctioned relative hrefs:
          // index.html (the tracker itself), forecast-report.html (the forecast banner) and
          // s1.html, the frozen Season-1 archive's footer link (2026-08-12) — a deliberate
          // one-name addition, not a pattern; the 12.2 cycle adds s2 here as its own
          // reviewed edit. The gear explorer's gearing.html, and its #spec=<slug> deep link,
          // left with the explorer (2026-10-28), and with them the only relative href that
          // carried a fragment, so none may now. Anchored both ends; any other relative
          // href, or a path prefix wrapped around one of these, is still a finding.
          .filter(e => !/^(?:index|s1|forecast-report)\.html$/.test(e.getAttribute("href") ?? ""))
          // Spec pages in the footer and open drawer. Both use the same path shape.
          .filter(e => !/^specs\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(e.getAttribute("href") ?? ""))
          .filter(e => !/^roles\/(?:tank|healer|dps)\.html$/.test(e.getAttribute("href") ?? ""))
          .filter(e => !/^(https:|#|$)/.test(e.getAttribute("href") ?? "")).length,
        specPageLinks: [...document.querySelectorAll("[href^='specs/']")].map(e => [e.tagName, e.closest(".specpages") ? "footer" : e.closest("#forecast-summary li") ? "summary" : e.closest(".drawer") ? e.getAttribute("href") : "elsewhere"].join(":")),
        markVisible: document.body.innerText.includes(mark),
        // Count the sinks the probe actually reached. A poisoned field whose section never
        // renders proves nothing, and this fixture has already shipped one of those.
        markedSinks: [...document.querySelectorAll(".drawer *")]
          .filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.includes(mark))).length,
      }), MARK);

      assert.equal(found.pwned, false, "an injected handler executed");
      assert.equal(found.injectedImgs, 0, "injected <img> reached the DOM");
      assert.equal(found.handlers, 0, "an inline on* handler reached the DOM");
      assert.equal(found.badHrefs, 0, "a non-https href reached the DOM");
      assert.equal(found.markVisible, true, "sanity: the probe must render as inert TEXT");
      assert.ok(found.markedSinks >= 4,
        `sanity: the probe must reach several drawer sinks, saw ${found.markedSinks} — a fixture that renders nothing cannot detect anything`);
      // The forecast section's own links (2026-12-25) are counted with it, in the patch chip's test.
      assert.deepEqual(found.specPageLinks.filter(l => l !== "A:summary"), ["A:"+specPageName(s), ...Array(specs.length).fill("A:footer")], "one matching drawer link and one footer link per spec");
    } finally {
      await page.close();
    }

    /* The poisoned spec's OWN page (2026-12-08). It is a second document built from the same
       payload, with its own escaping, so it is probed on its own: the tier set and the
       number above both print there. It is a script-free page, and its links are held to
       its own short list: back to the tracker (bare, drawer or same-role pair), to a
       sibling spec page, to its own #main, or out over https. */
    const slug = `${s.spec} ${s.class}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const hash = `${s.class} ${s.spec}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const pairs = specs.filter(p => p !== s && p.role === s.role).map(p => `../#cmp=${hash},${specHashSlug(p)}`);
    const specPage = await (await ensureBrowser()).newPage({ viewport: { width: 1440, height: 1000 } });
    try {
      const pageErrors = [];
      specPage.on("pageerror", e => pageErrors.push(String(e.message)));
      await specPage.goto("file://" + path.join(root, "dist", "specs", `${slug}.html`));
      const seen = await specPage.evaluate(([mark, hash, slug, counter, pairs]) => ({
        pwned: !!window.__pwned,
        scripts: document.querySelectorAll("script").length,
        // The page's own visit pixel is its one image: the last element of the body, asking
        // the counter's endpoint. Any other image is a finding.
        imgs: [...document.querySelectorAll("img")].filter(e => !(e === document.body.lastElementChild && e.getAttribute("src").startsWith(counter + "?p="))).length,
        handlers: [...document.querySelectorAll("*")].filter(e => [...e.attributes].some(a => /^on/i.test(a.name))).length,
        badHrefs: [...document.querySelectorAll("[href]")].map(e => [e.tagName, e.getAttribute("href") ?? "", e.rel ?? "", e.matches(".pairs a.pair-link")]).filter(([tag, href, rel, pair]) => {
          // The head's hand-authored links: the same three icon shapes the tracker carries,
          // the preloaded typefaces, and https for the canonical address.
          if (tag === "LINK") return !(/^https:\/\//.test(href) || (rel === "preload" && /^\.\.\/fonts\/[a-z-]+\.woff2$/.test(href)) || (rel === "icon" && /^data:image\/svg\+xml,/.test(href)) ||
            (rel === "icon" && href === "/favicon-192.png") || (rel === "apple-touch-icon" && href === "/apple-touch-icon.png"));
          if (href === "../" || href === `../#spec=${hash}` || href === "#main") return false;
          if (tag === "A" && href === `../#src=projection&era=ptr&spec=${hash}`) return false;
          if (pair && pairs.includes(href)) return false;
          if (tag === "A" && href === `../#spec=${hash}&fresh=1` &&
              document.querySelector("[data-list-impact] a")?.getAttribute("href") === href) return false;
          if (/^\.\.\/roles\/(?:tank|healer|dps)\.html$/.test(href)) return false;
          if (/^#h-(history|opinions|live|bugs|ratings)$/.test(href) && document.getElementById(href.slice(1))) return false;
          if (/^[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(href) && href !== `${slug}.html`) return false;
          return !/^https:\/\//.test(href);
        }),
        markedSinks: [...document.querySelectorAll("main *")]
          .filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.includes(mark))).length,
        h1: document.querySelector("h1")?.textContent ?? "",
      }), [MARK, hash, slug, VISIT_COUNTER.endpoint, pairs]);
      assert.equal(seen.pwned, false, "spec page: an injected handler executed");
      assert.equal(seen.scripts, 0, "spec page: a script element reached the DOM");
      assert.equal(seen.imgs, 0, "spec page: an injected <img> reached the DOM");
      assert.equal(seen.handlers, 0, "spec page: an inline on* handler reached the DOM");
      assert.deepEqual(seen.badHrefs, [], "spec page: a link outside its short list reached the DOM");
      assert.ok(seen.h1.includes(`${s.spec} ${s.class}`), `spec page: this is ${s.spec} ${s.class}'s page (${seen.h1})`);
      assert.ok(seen.markedSinks >= 4,
        `spec page: the probe must print as text in the tier set and the number row, saw ${seen.markedSinks} sinks`);
      assert.deepEqual(pageErrors, [], "spec page: no page error");
    } finally {
      await specPage.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

ui("a list for the coming patch stands in the forecast under its own name, and nowhere in the live table", async page => {
  const data = payload(), { phases } = data.meta, brackets = ["raid", "mplus"];
  const subject = data.specs.find(s => brackets.every(b => s.consensus?.[b]?.tier));
  const index = data.specs.indexOf(subject), live = brackets.map(b => subject.consensus[b].tier);
  // Until an outlet publishes, exercise the lane with a raid-only list in this browser tab.
  await page.evaluate(({ index }) => {
    TIER_SOURCES.push({ ...TIER_SOURCES[0], id: "fixture-ptr", name: "Fixture list (12.2 PTR)", era: "ptr", pages: [{ bracket: "raid", role: "All", url: "https://www.icy-veins.com/x", snapshot: "2030-01-02", published: "2030-01-01" }] });
    PTR_TIER_IDS.add("fixture-ptr");
    SPECS[index].ratings.raid["fixture-ptr"] = "D";
    render();
  }, { index });
  const table = () => page.evaluate(() => document.querySelector("#matrix").textContent + document.querySelector(".controls").textContent);
  assert.deepEqual(await tiersOf(page, subject.class, subject.spec), live, "the live average does not move");
  assert.doesNotMatch(await table(), /Fixture list/, "no column and no sort in the live table");
  if (phases.ptr && !phases.ptrSunset) {
    await pickSource(page, "projection");
    const row = page.locator(`.row[data-idx="${index}"]`);
    assert.match(await row.locator(".others").innerText(), /(?:^|: |, )Fixture list D/, "its own letter, under its own name");
    assert.match(await page.locator("#others-note").textContent(), /Who has ranked .*Fixture list raid, Jan 1/);
    for (const other of await page.locator(`.row:not([data-idx="${index}"]) .others`).allInnerTexts()) assert.doesNotMatch(other, /Fixture list/, "a spec the list leaves out says nothing of it");
    assert.doesNotMatch(await page.locator("#others-note").innerText(), /No .* list yet: Fixture/);
    await pickSource(page, "consensus");
  }
  assert.deepEqual(await tiersOf(page, subject.class, subject.spec), live);

  // Derive the count from actual votes. A source can also be excluded
  // because it has moved to a new season before the other publishers.
  const feeding = Math.max(0, ...data.specs.map(sp => Math.max(
    sp.consensus?.raid?.perSource?.length ?? 0, sp.consensus?.mplus?.perSource?.length ?? 0)));
  const words = ["No","One","Two","Three","Four","Five","Six","Seven","Eight","Nine"];
  const shown = await page.evaluate(() => document.getElementById("tlcount")?.textContent ?? "");
  assert.equal(shown, words[feeding], "the derived tier-list count matches the consensus composition");
});

/* The places a test plants stand alone: a site that has published for the coming patch prints its letters
   first, and ordinary data can hold one any day. */
const clearNextLists = page => page.evaluate(() => { for (const { src, brackets } of nextLists()) for (const s of SPECS) for (const b of brackets) delete s.ratings?.[b]?.[src.id]; });

/* Who has ranked the coming patch, and who has not (owner request 2026-12-29: "ptr tier lists that are
   not available yet or tier lists that are outdated we can say that and filter them"). */
ui("the forecast says who has ranked the coming patch, which sites have not, and can leave older rankings out", async (page, t) => {
  const { phases, frozenForecast } = payload().meta;
  if (!phases.ptr || phases.ptrSunset || frozenForecast) return t.skip("no open cycle, or its forecast is saved");
  await clearNextLists(page);
  const plan = await page.evaluate(() => {
    RANKINGS.length = 0;
    const [a, b, c, d] = SPECS.filter(s => s.role === "DPS");
    const place = (s, first, ties = 1) => ({ class: s.class, spec: s.spec, url: "https://youtu.be/fixture", first, tied: ties > 1, place: first + (ties - 1) / 2 });
    for (const s of [a, b, c, d]) s.outlook = { ...s.outlook, latestTuning: "2030-01-05" };
    RANKINGS.push({ creator: "Older", bracket: "mplus", role: "DPS", date: "2030-01-02", of: 5, places: [place(a, 3)] },
      { creator: "Newer", bracket: "mplus", role: "DPS", date: "2030-01-06", of: 4, places: [place(a, 1), place(b, 2, 2), place(c, 2, 2)] });
    setView(true); state.sort = "places"; syncControls(); render();
    return [a, b, c, d].map(s => SPECS.indexOf(s));
  });
  const others = i => page.locator(`.row[data-idx="${plan[i]}"] .others`).innerText();
  assert.deepEqual([await others(0), await others(1), await others(2), await others(3)],
    ["Newer 1st, Older 3rd older", "Newer tied 2nd of 4", "Newer tied 2nd of 4", "not placed yet"]);
  const order = await page.locator("#matrix > .row").evaluateAll(rows => rows.map(r => +r.dataset.idx));
  assert.deepEqual(new Set(order.slice(0, 3)), new Set(plan.slice(0, 3)), "sorted by those places, the ranked specs lead");
  const said = (await page.locator("#others-note").textContent()).replace(/\s+/g, " ");
  assert.match(said, /Who has ranked .*Newer 3 DPS, Jan 6 .*Older 1 DPS, Jan 2/);
  assert.match(said, /All in M\+\./);
  assert.match(said, /We have no \S+ ranking of raid, M\+ healers or M\+ tanks yet\./);
  assert.match(said, /We list rankings of at least half a role, by creators we follow for that role\./, "and who counts is said on the page");
  const sites = await page.evaluate(() => TIER_SOURCES.filter(s => !isPtrSource(s.id)).map(s => s.name));
  for (const site of sites) assert.ok(said.split("list yet:")[1].includes(site), site + " has published nothing for it, and the page says so");
  const filter = page.locator("#exclude-outdated");
  assert.match(await page.locator("#list-filter-label").innerText(), /older rankings/);
  await page.locator("label:has(#exclude-outdated)").click();
  assert.equal(await filter.isChecked(), true);
  assert.equal(await others(0), "Newer 1st of 4", "a ranking from before the spec's latest tuning leaves");
  await page.evaluate(() => { RANKINGS[1].places.shift(); render(); });
  assert.deepEqual([await others(0), await others(3)], ["older place left out", "not placed yet"], "and a spec it placed is not called unplaced");
});

/* Owner decision 2026-12-31: the places come from whole rankings (src/rankings.mjs). The day it was made, the
   page said nobody had ranked raid while a raid ranking of the healers was on file. */
ui("raid and M+ rankings stand apart, in the row, its role's heading and the card", async (page, t) => {
  const { phases, frozenForecast } = payload().meta;
  if (!phases.ptr || phases.ptrSunset || frozenForecast) return t.skip("no open cycle, or its forecast is saved");
  await clearNextLists(page);
  const at = await page.evaluate(() => {
    RANKINGS.length = 0;
    const of = role => SPECS.filter(s => s.role === role), [healer, other] = of("Healer"), [tank] = of("Tank");
    const list = (creator, bracket, s, more) => ({ creator, bracket, role: s.role, date: "2030-01-06", of: 6, places: [{ class: s.class, spec: s.spec, url: "https://youtu.be/fixture", first: 1, tied: false, place: 1, ...more }] });
    RANKINGS.push(list("Raider", "raid", healer, { later: { date: "2030-01-09", url: "https://youtu.be/later" } }), list("Keys", "mplus", healer), list("Keys", "mplus", tank));
    setView(true); state.show = "both"; syncControls(); render();
    return [healer, other, tank].map(s => SPECS.indexOf(s));
  });
  const words = async i => (await page.locator(`.row[data-idx="${at[i]}"] .others`).innerText()).replace(/\s+/g, " ").trim();
  const heading = role => page.locator("#matrix .grouphdr").filter({ hasText: `Live ${role} tier list` }).locator(".gplace").innerText();
  assert.deepEqual([await words(0), await words(1), await words(2)], ["Raid: Raider 1st M+: Keys 1st", "not placed yet", "Keys 1st of 6"]);
  assert.match(await heading("Healer"), /^place out of 6, Jan 6$/, "both lists are as long, so the cells need not say it");
  assert.match(await heading("Tank"), /^Keys in M\+, Jan 6$/, "the heading names the one ranking, so the cells need not");
  assert.match((await page.locator("#others-note").textContent()).replace(/\s+/g, " "), /We have no \S+ ranking of raid DPS, raid tanks or M\+ DPS yet\./);
  // A phone has no role heading, and other groupings have none about places: there every cell says all of it.
  await resizeTo(page, 375, 812);
  assert.deepEqual([await words(0), await words(2)], ["Raid: Raider 1st of 6 M+: Keys 1st of 6", "M+: Keys 1st of 6"]);
  await resizeTo(page, 1440);
  await page.locator('#groupseg button[data-g="rank"]').evaluate(el => el.click());
  assert.deepEqual([await words(0), await words(2)], ["Raid: Raider 1st of 6 M+: Keys 1st of 6", "M+: Keys 1st of 6"]);
  const card = await page.evaluate(i => new DOMParser().parseFromString(whoRankedHTML(SPECS[i]), "text/html").body.innerHTML, at[0]);
  assert.match(card, /<b>Raider<\/b> 1st of 6 healers in Raid, <a href="https:\/\/youtu\.be\/fixture"[^>]*>video of Jan 6<\/a>, <a href="https:\/\/youtu\.be\/later"[^>]*>newer comment Jan 9<\/a>/);
  assert.match(await page.evaluate(i => whoRankedHTML(SPECS[i]), at[1]), /No \S+ ranking we list places this spec yet\./);
  /* A site's list whose author also ranked specs: it speaks for both in the roles it has letters for, and
     in no other. A role with letters alone still has a heading that says of which ranking they are. */
  await page.locator('#groupseg button[data-g="role"]').evaluate(el => el.click());
  const index = await page.evaluate(() => {
    const list = (role, s) => ({ creator: "Author", bracket: "mplus", role, date: "2030-01-06", of: 6, places: [{ class: s.class, spec: s.spec, url: "https://youtu.be/fixture", first: 1, tied: false, place: 1 }] });
    const dps = SPECS.find(s => s.role === "DPS"), tank = SPECS.find(s => s.role === "Tank");
    RANKINGS.splice(1, RANKINGS.length, list("DPS", dps), list("Tank", tank));
    TIER_SOURCES.push({ ...TIER_SOURCES[0], id: "fixture-ptr", name: "Fixture list (PTR)", era: "ptr", pages: ["DPS", "Tank"].map(role => ({ bracket: "mplus", role, author: "Author", url: "https://www.icy-veins.com/x", snapshot: "2030-01-02" })) });
    PTR_TIER_IDS.add("fixture-ptr");
    (dps.ratings.mplus ??= {})["fixture-ptr"] = "A";
    render();
    return [dps, tank].map(s => SPECS.indexOf(s));
  });
  const cell = async i => (await page.locator(`.row[data-idx="${index[i]}"] .others`).innerText()).replace(/\s+/g, " ").trim();
  assert.deepEqual([await cell(0), await cell(1)], ["Fixture list A", "Author 1st of 6"]);
  assert.equal(await heading("DPS"), "All in M+");
  // A live site's list does the same from the day it is on the next season, and not while it is on this one.
  for (const [ahead, said] of [[0, "Author 1st of 6"], [1, "Fixture list A"]]) {
    await page.evaluate(ahead => {
      const src = TIER_SOURCES.at(-1), live = SEASON_ORDER.indexOf(PHASE.liveSeason);
      PTR_TIER_IDS.delete(src.id);
      delete src.era;
      if (!SEASON_ORDER[live + 1]) SEASON_ORDER.push("fixture");
      for (const p of src.pages) p.seasonVerified = SEASON_ORDER[live + ahead];
      render();
    }, ahead);
    assert.deepEqual([await cell(0), await cell(1)], [said, "Author 1st of 6"], `${ahead} seasons ahead`);
  }
  await page.locator('#showseg [data-show="raid"]').click();
  assert.match(await page.locator("#matrix > .head").innerText(), /Creators' places, raid/i, "a list for M+ alone puts no letters beside the raid ranking");
  await page.locator('#showseg [data-show="both"]').click();
  await page.evaluate(() => { RANKINGS.splice(1); render(); });
  // A long name wraps inside its column. Once one could not, and pushed the whole row past the table.
  await page.evaluate(() => { for (const r of RANKINGS) { r.creator = "Averylongcreatorname " + r.creator; for (const p of r.places) { p.tied = true; p.first = 12; } r.of = 24; } render(); });
  for (const width of [1440, 1060, 760, 320]) {
    await resizeTo(page, width);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#matrix > .row")].filter(r => r.scrollWidth > r.clientWidth || [...r.querySelectorAll(".others")].some(o => o.scrollWidth > o.clientWidth)).map(r => r.dataset.idx)), [], `${width}px`);
  }
});

/* Owner decision 2026-12-28. 55 of 80 forecast letters differed from the live one and no row said so.
   The words are read as the reader sees them, at each of the 80 grades. */
ui("every forecast row gives today's letter, our estimate and what moved it, in that order", async (page, t) => {
  const data = payload();
  if (!data.meta.phases.ptr && !data.meta.frozenForecast) return t.skip("no forecast");
  await pickSource(page, "projection");
  const movers = new Set(data.specs.filter(s => !data.meta.frozenForecast && ["raid", "mplus"].some(b => movedByPatch(data, s.projection?.[b], s.consensus?.[b]))));
  for (const group of ["role", "rank"]) {
    await page.locator(`#groupseg button[data-g="${group}"]`).evaluate(el => el.click());
    for (const width of [1440, 375]) {
      await resizeTo(page, width);
      const shown = await page.locator(".row").evaluateAll(rows => rows.map(row => [+row.dataset.idx,
        [...row.querySelectorAll(".bracket")].map(b => [b.querySelector(".nowl")?.lastChild.textContent ?? null, b.querySelector(".tiercell").innerText.replace(/\s+/g, " ").trim(), b.querySelector(".fcmove")?.innerText ?? ""]),
        row.querySelector(".spec-txt").getAttribute("aria-label")]));
      assert.equal(shown.length, data.specs.length);
      for (const [idx, cells, name] of shown) {
        const spec = data.specs[idx], who = `${spec.spec} ${spec.class}, ${group} at ${width}px`;
        assert.deepEqual(cells, ["raid", "mplus"].map(b => gradeText(data, spec, b)), who);
        const live = switched(data.meta) ? [] : ["raid", "mplus"].map(b => spec.consensus?.[b]?.tier).filter(Boolean);
        assert.deepEqual([...name.matchAll(/live consensus ([^,.]+)/g)].map(m => m[1]), live, who + ": the row's spoken name gives the same live grades");
      }
      // The rows and "Biggest movers" follow one rule: they name the same specs.
      assert.deepEqual(new Set(shown.filter(([, cells]) => cells.some(([, , move]) => move)).map(([idx]) => data.specs[idx])), movers);
      assert.equal(await page.locator("#matrix .mv").count(), 0, "the arrows of our own day-to-day moves stay out of a forecast row");
      const miscolored = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement("i"));
        const ink = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
        const up = ink("--v-pos"), down = ink("--v-neg");
        probe.remove();
        return [...document.querySelectorAll("#matrix .fcmove")].filter(el => getComputedStyle(el).color !== (/up$/.test(el.textContent) ? up : down)).map(el => el.textContent);
      });
      assert.deepEqual(miscolored, [], "up is the positive color and down the negative one");
      if (width !== 375) continue;
      /* A card has no column headers, so it heads its own small table, and names the patch there. */
      const cards = await page.locator(".row").evaluateAll(rows => rows.map(row => {
        const heads = [...row.querySelectorAll(".slabels > *")].filter(el => el.getClientRects().length).map(el => el.textContent.trim());
        const [a, b] = [...row.querySelectorAll(".bracket")].map(el => ["nowl", "tiercell"].map(c => el.querySelector("." + c)?.getBoundingClientRect()).filter(Boolean));
        return { idx: +row.dataset.idx, heads, stacked: b.every((box, i) => box.top >= a[i].bottom - 1), sideBySide: a.length < 2 || a[0].right <= a[1].left + 1, tags: [...row.querySelectorAll(".mtag")].map(el => el.innerText) };
      }));
      for (const { idx, ...card } of cards) assert.deepEqual(card, { heads: [fcPatchOf(data.meta), ...(switched(data.meta) ? [] : ["Now"]), "Estimate", data.meta.frozenForecast ? "Confidence" : `${fcPatchOf(data.meta)} evidence`], stacked: true, sideBySide: true, tags: ["Raid", "M+"] }, `${data.specs[idx].spec} ${data.specs[idx].class}, ${group}: the phone card`);
    }
  }
  const claimed = /(\d+) of \d+ specs change tier because of/.exec(await page.locator("#movers").textContent());
  if (!data.meta.frozenForecast) assert.equal(+(claimed?.[1] ?? 0), movers.size, "Biggest movers counts the specs the rows mark");
});

ui("by role, the heading's confidence and the marks beside grades give back every level", async (page, t) => {
  const data = payload();
  if (!data.meta.phases.ptr && !data.meta.frozenForecast) return t.skip("no forecast");
  await pickSource(page, "projection");
  const weakFirst = Object.keys(LEVELS), brackets = [["raid", "Raid"], ["mplus", "M+"]];
  const check = async who => {
    const groups = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll("#matrix > *")) {
        if (el.matches(".grouphdr")) out.push({ role: el.querySelector('[role="heading"]').textContent, says: el.querySelector(".groupconf")?.innerText ?? "", rows: [] });
        if (el.matches(".row")) out.at(-1).rows.push([+el.dataset.idx, [...el.querySelectorAll(".bracket")].map(c => c.querySelector(".conf")?.innerText.trim() ?? null)]);
      }
      return out;
    });
    assert.ok(groups.length > 0, who);
    for (const { role, says, rows } of groups) {
      // The most common level among the rows shown, the weaker one on a tie. Live results alone set it only where nothing else is left.
      const usual = brackets.map(([b]) => {
        const all = rows.map(([idx]) => data.specs[idx].projection?.[b]).filter(hasRead).map(p => p.confidence), some = all.filter(x => x !== "prior-only"), levels = some.length ? some : all;
        const count = level => levels.filter(x => x === level).length, most = Math.max(...weakFirst.map(count));
        return most ? weakFirst.find(level => count(level) === most) : null;
      });
      const read = brackets.map(([, label], i) => [label, usual[i]]).filter(([, level]) => level);
      const words = read.map(([, level]) => LEVELS[level][0]);
      assert.equal(says, !read.length ? "" : "Confidence: " + (new Set(words).size === 1 ? `${words[0]} for ${read.map(([label]) => label).join(" and ")}`
        : read.map(([label], i) => `${label} ${words[i]}`).join(" · ")), `${who}: ${role}`);
      for (const [idx, marks] of rows) brackets.forEach(([b], i) => {
        const spec = data.specs[idx], p = spec.projection?.[b];
        assert.equal(marks[i], !hasRead(p) || p.confidence === usual[i] ? null : LEVELS[p.confidence][2], `${who}: ${spec.spec} ${spec.class} ${b}`);
      });
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, who);
    const covered = await page.locator("#matrix .grouphdr a").evaluateAll(links => links.filter(a => {
      window.scrollTo({ top: 0, behavior: "instant" }); // a heading left above the screen is stuck under the next one
      a.scrollIntoView({ block: "center", behavior: "instant" });
      const x = a.getBoundingClientRect();
      return [x.top + 2, (x.top + x.bottom) / 2, x.bottom - 2].some(y => [x.left + 2, (x.left + x.right) / 2, x.right - 2].some(at => document.elementFromPoint(at, y) !== a));
    }).map(a => a.textContent));
    assert.deepEqual(covered, [], who + ": the confidence text leaves the whole link free to tap");
  };
  for (const width of [1440, 760, 375, 320]) {
    await resizeTo(page, width);
    await check(width + "px");
  }
  // The heading describes the rows shown, so a search can change it.
  await page.locator("#search").fill("Paladin");
  await page.waitForFunction(n => document.querySelectorAll("#matrix > .row").length === n, data.specs.filter(s => s.class === "Paladin").length);
  await check("a search");
});

ui("by class and Rank all, every forecast grade says its own confidence, and no live grade has one", async (page, t) => {
  const data = payload();
  if (!data.meta.phases.ptr && !data.meta.frozenForecast) return t.skip("no forecast");
  await pickSource(page, "projection");
  for (const group of ["class", "rank"]) for (const width of [1440, 760, 375, 320]) {
    await page.locator(`#groupseg button[data-g="${group}"]`).evaluate(el => el.click());
    await resizeTo(page, width);
    assert.equal(await page.locator("#matrix .groupconf").count(), 0, "a heading that mixes roles gives no usual level");
    const shown = await page.locator(".row").evaluateAll(rows => rows.map(row => [+row.dataset.idx,
      [...row.querySelectorAll(".bracket")].map(b => { const el = b.querySelector(".conf"); return el?.offsetWidth ? el.innerText.trim() : null; })]));
    assert.equal(shown.length, data.specs.length);
    for (const [idx, marks] of shown) assert.deepEqual(marks, ["raid", "mplus"].map(b => { const p = data.specs[idx].projection?.[b]; return hasRead(p) ? LEVELS[p.confidence][2] : null; }),
      `${data.specs[idx].spec} ${data.specs[idx].class}, ${group} at ${width}px`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  // A fetched site's letters are not ours to caveat: the average is measured, not forecast.
  await pickSource(page, "consensus");
  assert.equal(await page.locator("#matrix :is(.conf, .groupconf)").count(), 0);
  await page.locator('#groupseg button[data-g="role"]').evaluate(el => el.click());
  assert.equal(await page.locator("#matrix :is(.conf, .groupconf)").count(), 0, "nor in a role heading");
});

/* The header and the rows are separate grids with the same tracks, so a cell too many or too few in
   either one shifts every column after it. One row carries the longest words a forecast can show. */
ui("header cells, row cells and column tracks match in every view, and no grade leaves its track", async page => {
  const data = payload(), forecast = !!(data.meta.phases.ptr || data.meta.frozenForecast);
  // The widest average the live table has: a two-character letter that moved.
  await page.evaluate(() => { for (const s of SPECS) if (/\+$/.test(s.consensus?.raid?.tier)) s.movement = { ...s.movement, raid: { delta: -1, was: "S", since: "2026-12-01" } }; render(); });
  if (forecast && !switched(data.meta)) await page.evaluate(() => {
    const s = SPECS.find(s => s.projection?.raid && s.projection.mplus && s.consensus?.raid && s.consensus.mplus);
    const live = SCALES.consensus.bands.find(b => b.tier === "A+").min;
    for (const [b, confidence] of [["raid", "medium"], ["mplus", "prior-only"]]) {
      s.consensus[b] = { ...s.consensus[b], tier: "A+", score: live };
      s.projection[b] = { ...s.projection[b], tier: "A", score: live - 1, confidence, parts: { ...s.projection[b].parts, points: { panel: -20 }, evidenceWeight: .5 } };
    }
  });
  for (const source of forecast ? ["consensus", "projection"] : ["consensus"]) {
    await pickSource(page, source);
    for (const group of ["role", "class", "rank"]) {
      await page.locator(`#groupseg button[data-g="${group}"]`).evaluate(el => el.click());
      for (const width of [1440, 1060, 900, 760]) {
        await resizeTo(page, width);
        const shown = await page.evaluate(() => {
          const items = el => [...el.children].flatMap(c => {
            const { display } = getComputedStyle(c);
            return display === "none" || c.matches(".drawer, .rowbar") ? [] : display === "contents" ? items(c) : [c];
          });
          const grid = el => {
            const css = getComputedStyle(el), gap = parseFloat(css.columnGap);
            let x = el.getBoundingClientRect().left + parseFloat(css.paddingLeft);
            return css.gridTemplateColumns.replace(/\[[^\]]*\]/g, " ").trim().split(/\s+/).map(parseFloat).map(w => { const at = [x, x + w]; x += w + gap; return at; });
          };
          const head = document.querySelector("#matrix > .head"), tracks = grid(head);
          const misplaced = (cells, at) => cells.filter((c, i) => { const x = c.getBoundingClientRect(); return !at[i] || x.left < at[i][0] - 1 || x.left > at[i][1] + 1; }).length;
          // The bracket names stand over their columns, in a row of their own.
          const labels = items(head).filter(c => !c.matches(".hgroup"));
          const groups = [...head.querySelectorAll(".hgroup")].map(g => { const x = g.getBoundingClientRect(), under = labels.filter(l => { const y = l.getBoundingClientRect(), mid = (y.left + y.right) / 2; return mid > x.left - 8 && mid < x.right + 8; });
            return [g.firstChild.textContent.trim(), ...under.map(l => l.textContent.replace(/\s+/g, " ").trim().split(/ ?(?=▾|▴|outdated|left out)/)[0])]; });
          return { tracks: tracks.length, head: labels.map(c => c.textContent.replace(/\s+/g, " ").trim().split(/ ?(?=▾|▴|outdated|left out)/)[0]), groups, headOff: misplaced(labels, tracks),
            rows: [...document.querySelectorAll("#matrix > .row")].map(row => {
              const cells = items(row), at = grid(row);
              if (row.scrollWidth > row.clientWidth) return "wider than the table";
              const wide = [...row.querySelectorAll(".tiercell, .fcnote")].flatMap(cell => { const track = at[cells.indexOf(cell)];
                return [...cell.children].filter(c => { const x = c.getBoundingClientRect(); return x.width && (x.left < track[0] - 1 || x.right > track[1] + 1); }).map(c => c.textContent); });
              const inside = c => c.closest(".bracket") ? c.closest(".bracket").dataset.b + ":" : "";
              return { cells: cells.map(c => inside(c) + (c.querySelector(".vh") && !c.matches(".tiercell") ? c.querySelector(".vh").textContent.trim() : c.classList[0])).join(" "),
                same: at.every((t, i) => Math.abs(t[0] - tracks[i]?.[0]) < 1), off: misplaced(cells, at), wide };
            }) };
        });
        const where = `${source}, ${group}, ${width}px`;
        // Under 1060px the class and the role stand under the name instead of in columns of their own.
        const wide = width >= 1060, sites = data.sources.filter(s => s.kind === "tier-list" && data.specs.some(x => ["raid", "mplus"].some(b => x.consensus?.[b]?.perSource?.some(v => v.source === s.id)))).map(s => s.name);
        const patch = fcPatchOf(data.meta), others = source === "projection" && await page.locator("#matrix[data-others]").count() > 0;
        const each = b => source === "projection" ? [...(switched(data.meta) ? [] : [["Now", b + ":Live"]]), ["Estimate", b + ":tiercell"], [data.meta.frozenForecast ? "Confidence" : `${patch} evidence`, b + ":fcnote"]]
          : [["Average", b + ":tiercell"], ...sites.map(name => [name, `${b}:${name} ${b === "raid" ? "raid" : "Mythic+"}`])];
        const columns = [["#", "idcell"], ["Spec", wide ? "spec-name" : "spec-cell"], ...(wide ? [["Class", "clscell"], ...(group === "role" ? [] : [["Role", "rolecell"]])] : []), ["Overall", "ovcell"],
          ...each("raid"), ...each("mplus"), ...(others ? [[null, "others"]] : []), ["", "chev"]].filter(([label]) => !(group === "class" && label === "Class"));
        if (others) shown.head[columns.findIndex(c => c[1] === "others")] = null; // its words follow what is on file
        assert.deepEqual(shown.head, columns.map(c => c[0]), where);
        assert.deepEqual(shown.groups.slice(0, 2), [["Raid", ...each("raid").map(c => c[0])], ["Mythic+", ...each("mplus").map(c => c[0])]], where + ": each bracket's name stands over its own columns");
        assert.equal(shown.tracks, columns.length, where + ": one track per column");
        assert.equal(shown.headOff, 0, where + ": every header cell starts in its own track");
        for (const row of shown.rows) assert.deepEqual(row, { cells: columns.map(c => c[1]).join(" "), same: true, off: 0, wide: [] }, where);
      }
    }
  }
});

/* Ten letters a row is the densest this table has been (owner decision 2026-12-29), so no label, date or
   letter may touch the next one, at any width. The planted names and marks are the longest a refresh can bring. */
ui("no letter, label or date runs into its neighbour, from 1440px down to a phone", async page => {
  const { phases, frozenForecast } = payload().meta;
  for (const planted of [false, true]) {
    if (planted) await page.evaluate(() => {
      SPECS.forEach((s, i) => {
        s.movement = i % 2 ? { raid: { was: "A+", delta: 1 }, mplus: { was: "A+", delta: -1 } } : null;
        for (const b of ["raid", "mplus"]) if (s.consensus[b]) s.consensus[b] = { ...s.consensus[b], tier: "A+", score: 100 };
      });
      /* And the dates of lists that moved to the next season, beside lists that give none: in raid words that
         just fit their column, in M+ the longest ones. Each date has its own widths where it could touch. */
      liveLists().forEach((src, i) => {
        if (i % 2 === 0) FROZEN_SOURCES.add(src.id);
        for (const p of src.pages) { delete p.published; p.snapshot = p.bracket === "raid" ? "2030-01-02" : "2030-12-30"; }
        for (const s of SPECS) for (const v of s.consensus.raid?.perSource ?? []) if (i % 2 === 0 && v.source === src.id) Object.assign(v, { lane: "frozen", frozenAsOf: "2030-01-02" });
      });
      render();
    });
    for (const source of phases.ptr || frozenForecast ? ["consensus", "projection"] : ["consensus"]) {
      await pickSource(page, source);
      for (const [group, show] of [["role", "both"], ["class", "both"], ["rank", "both"], ["role", "raid"]]) {
        await page.locator(`#groupseg button[data-g="${group}"]`).evaluate(b => b.click());
        await page.locator(`#showseg button[data-show="${show}"]`).evaluate(b => b.click());
        for (const width of [1440, 1060, 1059, 860, 768, 760, 375, 320]) {
          await resizeTo(page, width);
          const seen = await page.evaluate(() => {
            const seenText = el => { const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = []; while (walk.nextNode()) if (walk.currentNode.data.trim() && !walk.currentNode.parentElement.closest(".vh, .fc-none + .tier")) out.push(walk.currentNode); return out; };
            const ink = el => { const boxes = seenText(el).flatMap(node => { const r = document.createRange(); r.selectNodeContents(node); return [...r.getClientRects()]; }).filter(x => x.width > 1); return boxes.length ? boxes : null; };
            const touching = [];
            const check = (els, what) => { const items = els.filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden").map(el => [seenText(el).map(node => node.data.trim()).join(" "), ink(el)]).filter(([text, box]) => text && box);
              items.forEach(([text, a], i) => items.slice(i + 1).forEach(([next, b]) => {
                if (a.some(x => b.some(y => Math.min(x.right, y.right) - Math.max(x.left, y.left) > -3 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3))) touching.push(`${what}: ${text} | ${next}`); })); };
            check([...document.querySelectorAll("#matrix > .head :is(.hsort, .hcol)")], "heading");
            for (const g of document.querySelectorAll("#matrix > .grouphdr")) check([...g.querySelectorAll(".gt > *, .gd, .groupconf, .gplace")], "role heading");
            for (const r of [...document.querySelectorAll("#matrix > .row")].slice(0, 12)) {
              check([...r.querySelectorAll(".spec-txt, .cls, .newbadge, .bugbadge, .rolechip, .ovnum, .ovonly, .tiercell, .bracket > .sl, .fcnote, .others")], r.querySelector(".spec-txt").textContent);
              check([...r.querySelectorAll(".slabels > *")], "card heading");
            }
            const edge = document.getElementById("matrix").getBoundingClientRect().right;
            const past = [...document.querySelectorAll("#matrix :is(.sl, .tier, .gd, .hsort, .hcol, .slabels > *)")].filter(el => el.getBoundingClientRect().right > edge + 1).map(el => el.textContent);
            return { touching: [...new Set(touching)].slice(0, 6), past: [...new Set(past)].slice(0, 6), over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
          });
          assert.deepEqual(seen, { touching: [], past: [], over: 0 }, `${source}, ${group}, ${show}, ${width}px${planted ? ", longest marks" : ""}`);
        }
      }
    }
  }
});

/* Only the first heading used to be measured. One that wraps further down hid the row under it. */
ui("a focused row stays clear of its role heading on a phone, whichever heading is tallest", async (page, t) => {
  const data = payload();
  if (!data.meta.phases.ptr && !data.meta.frozenForecast) return t.skip("no forecast");
  await pickSource(page, "projection");
  await resizeTo(page, 320, 700);
  for (const wrapped of [false, true]) {
    if (wrapped) await page.evaluate(() => {
      const last = [...document.querySelectorAll("#matrix .grouphdr")].at(-1);
      const text = last.querySelector(".groupconf") ?? last.appendChild(document.createElement("span"));
      text.className = "groupconf";
      text.textContent += " A longer confidence explanation that wraps onto several more lines on a phone.".repeat(2);
    });
    await page.evaluate(() => setStickyOffsets());
    const heads = page.locator("#matrix .grouphdr");
    for (let i = 0; i < await heads.count(); i++) {
      /* The second row's name starts under the stuck heading, at every depth. The browser scrolls it out
         only as far as --group-h tells it the heading reaches. */
      const seen = await heads.nth(i).evaluate(async head => {
        const name = head.nextElementSibling.nextElementSibling.querySelector(".spec-txt"), found = [];
        const frames = n => new Promise(r => { const step = () => n-- ? requestAnimationFrame(step) : r(); step(); });
        for (let covered = 0; covered <= head.offsetHeight; covered += 5) {
          document.activeElement.blur();
          window.scrollTo({ top: name.getBoundingClientRect().top + scrollY - covered, behavior: "instant" });
          await frames(2);
          name.focus();
          for (let y = null; y !== scrollY;) { y = scrollY; await frames(3); }
          found.push(Math.round(name.getBoundingClientRect().top - head.getBoundingClientRect().bottom));
        }
        return { role: head.firstElementChild.textContent, height: head.offsetHeight, nearest: Math.min(...found) };
      });
      assert.ok(seen.nearest >= -1, `${seen.role}${wrapped ? ", with a wrapped heading" : ""}: the name stays ${-seen.nearest}px under its ${seen.height}px heading`);
    }
  }
});

/* "title" text does not exist on a phone, so the legend and its sheet must define the words themselves. */
ui("the legend and its sheet say what each confidence level and the live text mean", async (page, t) => {
  const { meta } = payload();
  await page.locator("#legendbtn").click();
  for (const host of ["#legendwrap", "#legend-ov"]) {
    const text = (await page.locator(host).textContent()).replace(/\s+/g, " ");
    for (const level of ["High means ", "Medium means ", "Low means ", "Live results only is the weakest level", "No read means "]) assert.ok(text.includes(level), `${host}: ${level}`);
    assert.ok(text.includes("It leaves out grades that rest on live results alone, unless they all do. Any grade at another level says so beside the letter."), host);
    assert.match(text, /Most specs do, so even a B can show 50% or more\./, host);
    // Between cycles no row compares a forecast with the live grade.
    const open = !!meta.phases.ptr && !meta.phases.ptrSunset;
    assert.equal(text.includes("Now is the spec's average today."), open, host);
    assert.equal(text.includes(`▲ up and ▼ down mark a letter that ${fcPatchOf(meta)} evidence pushed away from today's.`), open && !meta.frozenForecast, host);
  }
});

/* Clipboard writes are simulated. Serve the built file under an intercepted HTTPS
   origin to test the secure path without contacting the site or the real clipboard. */
ui("Sharing: links preserve pin order, restore current grades and omit filters, preferences and searches", async page => {
  await page.route("https://sharing.invalid/**", r => r.request().isNavigationRequest() ? r.fulfill({ path: DIST, contentType: "text/html" }) : r.abort());
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: {
    async writeText(text){ if(window.denyCopy) throw new Error("denied"); window.copied = text; }
  }}));
  await page.goto("https://sharing.invalid/?source=private#sort=name");
  await page.waitForFunction(pageStarted);
  const { specs } = payload();
  const site = "https://wowspectracker.com/";
  const links = await page.evaluate(() => [...document.querySelectorAll(".row[data-idx]")].map(row => {
    fillDrawer(row);
    return [+row.dataset.idx, row.querySelector(".drawer .link-copy").dataset.link];
  }));
  assert.equal(links.length, specs.length);
  for(const [i, url] of links) assert.equal(url, site + specPageName(specs[i]));
  const indices = [2, 0, 1];
  for(const i of indices){
    const row = page.locator(`.row[data-idx="${i}"]`);
    await row.locator(".spec-txt").click();
    if(i === indices[0]){
      await row.getByRole("button", {name:"Copy consensus page"}).press("Enter");
      assert.equal(await page.evaluate(()=>window.copied), site + specPageName(specs[i]));
      assert.equal(await row.locator(".share-actions [role=status]").textContent(), "Link copied.");
    }
    await row.locator(".cmpbtn").click();
    if(i === indices[0]) assert.ok(await page.locator("#cmp-go").isDisabled());
    await row.locator(".spec-txt").click();
  }
  await page.locator("#search").fill("private search");
  await page.locator("#cmp-go").click();
  await page.locator("#cmp-archive").check();
  // The panel is drawn again and focuses that box a tick later; a key pressed sooner lands on the box.
  await page.waitForFunction(() => document.activeElement?.id === "cmp-archive");
  const panel = page.locator("#cmp-ov");
  const selected = indices.map(i=>specs[i]);
  const slugs = selected.map(s=>`${s.class} ${s.spec}`.toLowerCase().replace(/[^a-z0-9]+/g,"-"));
  await panel.getByRole("button", {name:"Copy comparison link"}).press("Enter");
  const url = await page.evaluate(()=>window.copied);
  assert.equal(url, site + "#" + new URLSearchParams({cmp:slugs.join(",")}));
  await panel.getByRole("button", {name:"Copy for Discord"}).click();
  const summary = await page.evaluate(()=>window.copied);
  const scope = `Patch ${displayedLivePatch()} · Snapshot ${payload().meta.latestSnapshot}`;
  assert.ok((await panel.locator(".cmp-scope").innerText()).includes(scope));
  assert.equal(summary.split("\n")[0], "WoW Midnight · Consensus · " + scope);
  assert.deepEqual(summary.split("\n").slice(1), [...selected.map(s =>
    `${s.spec} ${s.class} (${s.role}) — Raid ${s.consensus?.raid?.tier ?? "—"} · M+ ${s.consensus?.mplus?.tier ?? "—"}`), url]);
  await page.evaluate(()=>{window.denyCopy=true;});
  await panel.getByRole("button", {name:"Copy for Discord"}).click();
  assert.equal(await panel.getByRole("textbox").inputValue(), summary);
  assert.match(await panel.getByRole("status").textContent(), /manually/);
  assert.ok(await panel.getByRole("textbox").evaluate(f=>document.activeElement===f && f.selectionStart===0 && f.selectionEnd===f.value.length));
  // Reopen exactly the copied fragment, locally. Dates and grades are looked up anew.
  await page.goto("https://sharing.invalid/open" + new URL(url).hash);
  await page.waitForFunction(pageStarted);
  assert.ok(await panel.isVisible());
  assert.equal(await page.locator("#cmp-archive").isChecked(), false);
  assert.deepEqual(await panel.locator("thead th:not(:first-child)").allTextContents(), selected.map(s=>s.spec+s.class));
  assert.deepEqual(await panel.locator("tbody tr:nth-child(2) td").evaluateAll(cells=>cells.map(c=>c.querySelector(".tier")?.textContent ?? null)),
    selected.map(s=>s.consensus?.raid?.tier ?? null));
  await page.keyboard.press("Escape");
  await page.reload();
  await page.waitForFunction(pageStarted);
  assert.equal(await panel.isVisible(),false,"closed comparisons stay closed on reload");
  assert.equal(await page.locator(".cmp-item").count(),indices.length,"the pinned choices remain");
});

ui("Sharing: this view restores the open spec, active ratings and public filters only", async page => {
  const data = payload();
  const spec = data.specs[0];
  const slug = specHashSlug(spec);
  await page.setViewportSize({width:375,height:812});
  const drawer = page.locator(".row.open");
  const expected = async () => drawer.locator(".tier").allTextContents();
  const check = async source => {
    const params = new URLSearchParams({src:source, spec:slug, group:"rank", sort:"raid", role:spec.role, q:spec.spec});
    if (source === "consensus" && data.listScenario) params.set("fresh","1");
    if (source === "projection" && data.meta.phases.ptr) params.set("era","ptr");
    await openSharedView(page, "#" + params);
    await waitForOpenDrawer(page);
    const grades = await expected();
    const current = drawer.getByRole("button",{name:"Copy this view"});
    await current.press("Enter");
    const url = new URL(await drawer.getByRole("textbox",{name:"Link to copy"}).inputValue());
    assert.equal(url.origin, "https://wowspectracker.com");
    const publicState = new URLSearchParams(url.hash.slice(1));
    assert.equal(publicState.get("spec"), slug);
    assert.equal(publicState.get("src") ?? "consensus", source);
    for (const k of ["role","group","sort","fresh"]) assert.equal(publicState.get(k),params.get(k));
    for (const k of ["star","cmp","q","view"]) assert.ok(!publicState.has(k));
    assert.equal(await drawer.getByRole("button",{name:"Copy consensus page"}).getAttribute("data-link"),
      url.origin + "/" + specPageName(spec));
    await openSharedView(page, url.hash);
    await waitForOpenDrawer(page);
    assert.deepEqual(await expected(), grades);
    assert.equal(await drawer.locator(".spec-txt").textContent(), spec.spec);
    assert.equal(await page.evaluate(()=>state.source), source);
    if (params.has("era")) assert.equal(await page.evaluate(()=>state.era), "ptr");
    if (params.has("fresh")) assert.equal(await page.locator("#exclude-outdated").isChecked(),true);
  };
  await check("consensus");
  if (data.meta.phases.ptr || data.meta.frozenForecast) await check("projection");
});

ui("Sharing: local files offer selectable public links at 320px, including two pinned specs", async page => {
  await page.setViewportSize({width:320,height:640});
  const indices = await page.evaluate(()=>[...document.querySelectorAll(".row[data-idx]")].slice(0,2).map(row=>+row.dataset.idx));
  const pair = indices.map(i=>payload().specs[i]);
  const drawer = page.locator(`.row[data-idx="${indices[0]}"]`);
  await drawer.locator(".spec-txt").click();
  await drawer.getByRole("button", {name:"Copy consensus page"}).click();
  const field = drawer.getByRole("textbox", {name:"Link to copy"});
  assert.equal(await field.inputValue(), "https://wowspectracker.com/" + specPageName(pair[0]));
  assert.ok(await field.evaluate(el=>el.getBoundingClientRect().right <= innerWidth));
  await page.evaluate(ids=>ids.forEach(i=>toggleCompare(SPECS[i].class+"|"+SPECS[i].spec)), indices);
  await page.locator("#cmp-go").click();
  const panel = page.locator("#cmp-ov");
  const grade = panel.locator("tbody tr").nth(2);
  assert.ok((await grade.boundingBox()).y < (await panel.locator("#cmp-raid").boundingBox()).y);
  assert.ok((await grade.boundingBox()).y < 640);
  await panel.getByRole("button", {name:"Copy comparison link"}).click();
  const link = new URL(await panel.getByRole("textbox").inputValue());
  assert.equal(link.origin, "https://wowspectracker.com");
  assert.deepEqual(new URLSearchParams(link.hash.slice(1)).get("cmp").split(","),pair.map(s=>`${s.class} ${s.spec}`.toLowerCase().replace(/[^a-z0-9]+/g,"-")));
  assert.ok(await panel.evaluate(el=>el.scrollWidth<=innerWidth && [...el.querySelectorAll(".share-actions > *")].every(x=>x.getBoundingClientRect().right<=innerWidth)));
  await page.keyboard.press("Escape");
  assert.ok(await panel.isHidden());
});

/* ---------- Compare all: the full-roster matrix ---------- */

wclUi("Compare all shows each source's OWN letters and each role's OWN ranks", async (page, data) => {
  await page.click("#allbtn");
  await page.click('#all-bkt [data-bkt="raid"]');

  // Every tier cell must equal that source's stored rating for that spec+bracket. This is
  // the guarantee that caught source-view bleed on the main grid; a second surface drawing
  // the same letters needs it independently or it can drift on its own.
  const seen = await page.$$eval("table.alltab tr[data-spec]", rows => {
    const heads = [...document.querySelectorAll("table.alltab thead tr:first-child th")]
      .map(th => th.dataset.k || "nm");
    return rows.map(r => {
      const out = { spec: r.dataset.spec, cls: r.dataset.cls, tiers: {}, ranks: {} };
      [...r.children].forEach((td, i) => {
        const k = heads[i]; if (!k || k === "nm") return;
        const t = td.querySelector(".all-t");
        if (t) out.tiers[k] = t.textContent.trim();
        else if (td.classList.contains("all-g") && td.textContent.trim() !== "—") out.other = k;
        else if (td.classList.contains("all-rk")) out.ranks[k] = td.textContent.trim();
      });
      return out;
    });
  });
  assert.equal(seen.length, data.specs.length, "every spec gets a row");

  let checked = 0;
  for (const row of seen) {
    const spec = data.specs.find(s => s.spec === row.spec && s.class === row.cls);
    for (const [key, shownTier] of Object.entries(row.tiers)) {
      const expected = key === "consensus" ? spec.consensus?.raid?.tier
        : key === "projection" ? forecastLetter(spec.projection?.raid)
        : spec.ratings?.raid?.[key];
      assert.equal(shownTier, expected, `${row.cls} ${row.spec} ${key}: matrix letter must equal the payload's`);
      checked++;
    }
  }
  assert.ok(checked > 100, `expected many tier cells verified, saw ${checked}`);

  // A rank shown against a spec must be that spec's rank in the family matching its ROLE.
  const encounterId = await page.inputValue("#all-encounter");
  let rk = 0;
  for (const row of seen) {
    const shown = row.ranks["m:wcl"];
    if (!shown || !shown.match(/#\d+/)) continue;
    const spec = data.specs.find(s => s.spec === row.spec && s.class === row.cls);
    const m = spec.metrics.find(x => x.bracket === "raid" && x.sample?.kind === "leaderboard-entries" && String(x.sample.encounterId) === encounterId);
    assert.equal(shown.match(/#(\d+)/)[1], String(m.rank),
      `${row.cls} ${row.spec}: WCL rank must come from the ${spec.role} family`);
    rk++;
  }
  assert.ok(rk > 20, `expected many rank cells verified, saw ${rk}`);
});

/* A current-WCL cell in Compare all, read off the page and derived from the payload the way
   the template derives it (wclMetric, wclState, wclStatusText, wclDatesHTML). Its date line
   has three states: the cut's own check time, else the sample the cell still shows, else no
   date. A failed cut has no checkedAt, so its cell falls back to the last sample. The test
   below used to assert "Checked" on every cell, and it failed on 2026-10-06, the first night
   a failed cut landed in the dungeon it selects. */
const wclCells=page=>page.$$eval('table.alltab tr[data-spec]',rows=>{
  const col=[...document.querySelectorAll('table.alltab thead tr:first-child th')].findIndex(h=>h.dataset.k==='m:wcl');
  return rows.map(row=>({cls:row.dataset.cls,spec:row.dataset.spec,text:row.children[col].textContent,
    status:row.children[col].querySelector('.wcl-status')?.textContent??''}));
});
const wclCellSays=cell=>({rank:cell.text.match(/#(\d+)/)?.[1]??null,status:cell.status,
  dates:cell.text.match(/Checked \d{4}-\d\d-\d\d UTC|Last sample checked \d{4}-\d\d-\d\d UTC|Collection date unavailable/g)??[],
  latest:cell.text.match(/Latest log \d{4}-\d\d-\d\d UTC/g)??[]});
const wclCutsOf=data=>new Map(data.wclCoverage.cuts.map(c=>[`${c.class}|${c.spec}|${c.bracket}|${c.encounterId}`,c]));
const wclMetricOf=(s,bracket,id)=>(s.metrics||[]).find(m=>m.source==='warcraftlogs' && m.bracket===bracket
  && m.sample?.kind==='leaderboard-entries' && String(m.sample.encounterId)===String(id));
function wclCellExpected(cuts,s,bracket,id){
  const metric=wclMetricOf(s,bracket,id), cut=cuts.get(`${s.class}|${s.spec}|${bracket}|${id}`);
  const message=cut?.status==='insufficient'?'Insufficient logs':cut?.status==='failed'?'Collection failed'
    :!cut?'Collection status unavailable':!metric?'Awaiting collection':'';
  const status=[message,metric && cut?.status!=='success'?'historical data retained':''].filter(Boolean).join(' · ');
  return {rank:metric?.rank!=null?String(metric.rank):null,
    status:status?status+(cut?.entries!=null?` (n=${cut.entries})`:''):'',
    dates:[cut?.checkedAt?`Checked ${cut.checkedAt.slice(0,10)} UTC`
      :metric?.sample?.observedAt?`Last sample checked ${metric.sample.observedAt.slice(0,10)} UTC`
      :'Collection date unavailable'],
    latest:metric?.sample?.newestRun?[`Latest log ${metric.sample.newestRun.slice(0,10)} UTC`]:[]};
}

wclUi("current WCL comparisons select one encounter and keep historical aggregates optional", async (page, data) => {
  const inventory=data.wclCoverage.encounters, cuts=wclCutsOf(data);
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:1000});
    await page.evaluate(()=>document.getElementById("allbtn").click());
    assert.equal(await page.locator('#all-encounter').count(),0,"logs measure one ranking, so with both there is no encounter to pick");
    await page.click('#all-bkt [data-bkt="raid"]');
    assert.equal(await page.locator('#all-encounter option').count(),inventory.raid.length);
    assert.equal(await page.locator('th[data-k="m:archivewcl"]').count(),0,"historical WCL is opt-in");
    await page.click('#all-bkt [data-bkt="mplus"]');
    assert.equal(await page.locator('#all-encounter option').count(),inventory.mplus.length);
    const selected=inventory.mplus.at(-1);
    await page.selectOption('#all-encounter',String(selected.id));
    const cells=await wclCells(page);
    assert.equal(cells.length,data.specs.length,"every spec has a row to check");
    for(const cell of cells){
      const spec=data.specs.find(s=>s.class===cell.cls && s.spec===cell.spec);
      assert.deepEqual(wclCellSays(cell),wclCellExpected(cuts,spec,'mplus',selected.id),
        `${width}px ${cell.cls} ${cell.spec}: the cell must say what its cut and sample say`);
    }
    assert.ok(new URLSearchParams((await page.evaluate(()=>location.hash)).slice(1)).get('ae')===String(selected.id),"selected encounter travels in the link");
    const bounds=await page.locator('#all-encounter').boundingBox();
    assert.ok(bounds.x>=0 && bounds.x+bounds.width<=width+1,`${width}px: encounter selector must fit on screen`);
    await page.check('#all-archive');
    assert.match(await page.locator('th[data-k="m:archivewcl"]').textContent(),/Historical/);
    await page.uncheck('#all-archive');
    await page.click('#all-bkt [data-bkt="raid"]');
    await page.click('#all-close');
  }
  await page.evaluate(()=>{const pair=SPECS.filter(s=>s.role==='DPS').slice(0,2); pair.forEach(s=>toggleCompare(`${s.class}|${s.spec}`));});
  await page.click('#cmp-go');
  assert.equal(await page.locator('#cmp-raid option').count(),inventory.raid.length);
  assert.equal(await page.locator('#cmp-mplus option').count(),inventory.mplus.length);
  assert.equal(await page.locator('.cmp-table').getByText('Historical WCL raid aggregate',{exact:true}).count(),0);
  await page.selectOption('#cmp-mplus',String(inventory.mplus.at(-1).id));
  const compare=await page.locator('.cmp-table').textContent();
  assert.match(compare,/leaderboard entries/);
  assert.match(compare,/Latest log/);
  assert.doesNotMatch(compare,/Live raid median|Live M\+ median/);
  await page.check('#cmp-archive');
  assert.equal(await page.locator('.cmp-table').getByText('Historical WCL raid aggregate',{exact:true}).count(),1);
});

/* Which date states the test above meets depends on the night's data; it met its first failed
   cut on 2026-10-06. This test sets all three in the selected dungeon before drawing it, with
   a failed cut carrying no entry count and no check time as src/wcl-coverage.mjs writes it,
   and puts each date on its own day so a cell that printed the wrong date would read wrong.
   The fixture runs in Node on the parsed payload and in the page on SPECS and WCL_CUTS (its
   defaults), so the expected cells and the drawn ones come from the same state. */
function applyWclFixture(plan,specs=SPECS,cuts=WCL_CUTS){
  for(const {cut,observedAt} of plan){
    cuts.set(`${cut.class}|${cut.spec}|${cut.bracket}|${cut.encounterId}`,cut);
    const metrics=specs.find(s=>s.class===cut.class && s.spec===cut.spec).metrics;
    const i=metrics.findIndex(m=>m.source==='warcraftlogs' && m.bracket===cut.bracket
      && m.sample?.kind==='leaderboard-entries' && String(m.sample.encounterId)===String(cut.encounterId));
    if(i<0) throw new Error(`no leaderboard sample for ${cut.class} ${cut.spec}`);
    if(observedAt===null) metrics.splice(i,1); else metrics[i].sample.observedAt=observedAt;
  }
}

wclUi("a WCL cell dates what it shows: the cut's own check, the sample it kept, or nothing", async (page, data) => {
  const bracket='mplus', selected=data.wclCoverage.encounters.mplus.at(-1);
  const run=data.wclCoverage.checkedAt, daysBefore=n=>new Date(Date.parse(run)-n*864e5).toISOString();
  const [checked,kept,undated]=data.specs.filter(s=>wclMetricOf(s,bracket,selected.id));
  assert.ok(undated,`fixture has three leaderboard samples in ${selected.name}`);
  const cut=(s,status)=>({class:s.class,spec:s.spec,bracket,encounterId:selected.id,status,
    ...(status==='failed'?{}:{entries:3}),checkedAt:status==='failed'?null:run});
  const plan=[
    {cut:cut(checked,'insufficient'),observedAt:daysBefore(1)}, // checked tonight; sample kept from the night before
    {cut:cut(kept,'failed'),observedAt:daysBefore(2)},          // collection failed; sample kept from two nights before
    {cut:cut(undated,'failed'),observedAt:null}];               // collection failed; no sample at all
  const cuts=wclCutsOf(data);
  applyWclFixture(plan,data.specs,cuts);
  await page.evaluate(applyWclFixture,plan);
  await page.click('#allbtn');
  await page.click(`#all-bkt [data-bkt="${bracket}"]`);
  await page.selectOption('#all-encounter',String(selected.id));
  const cells=await wclCells(page);
  assert.equal(cells.length,data.specs.length,"every spec has a row to check");
  for(const cell of cells){
    const spec=data.specs.find(s=>s.class===cell.cls && s.spec===cell.spec);
    assert.deepEqual(wclCellSays(cell),wclCellExpected(cuts,spec,bracket,selected.id),
      `${cell.cls} ${cell.spec}: the cell must say what its cut and sample say`);
  }
  const said=s=>wclCellSays(cells.find(c=>c.cls===s.class && c.spec===s.spec));
  assert.deepEqual(said(checked).dates,[`Checked ${run.slice(0,10)} UTC`],'a checked cut is dated by its check, not by the sample it kept');
  assert.equal(said(kept).status,'Collection failed · historical data retained');
  assert.deepEqual(said(kept).dates,[`Last sample checked ${daysBefore(2).slice(0,10)} UTC`],'a failed cut is dated by the sample it kept');
  assert.deepEqual(said(undated),{rank:null,status:'Collection failed',dates:['Collection date unavailable'],latest:[]},
    'a failed cut with no sample claims no date');
});

// The committed receipt holds only what the last nightly collected (every raid cut has read
// failed since 2026-09-17), so the WCL status invariants set each status in the page, in the
// shape src/wcl-coverage.mjs writes: a failed cut carries no entry count and no check time.
function setWclStatus([where,status]){
  for(const cut of WCL_CUTS.values()) if(Object.entries(where).every(([k,v])=>cut[k]===v)){
    const failed=status==='failed';
    cut.status=status; cut.checkedAt=failed?null:DATA.wclCoverage.checkedAt;
    if(failed) delete cut.entries; else cut.entries=3; // insufficient: fewer than 10 ranked entries
  }
}

wclUi("WCL coverage distinguishes insufficient logs, failed collection, and retained measurements", async (page, data) => {
  const cut=data.wclCoverage.cuts.find(c=>data.specs.some(s=>s.class===c.class && s.spec===c.spec
    && s.metrics.some(m=>m.bracket===c.bracket && m.sample?.kind==='leaderboard-entries' && m.sample.encounterId===c.encounterId && m.rank)));
  assert.ok(cut,'fixture has a ranked leaderboard sample');
  const where={class:cut.class,spec:cut.spec,bracket:cut.bracket,encounterId:cut.encounterId};
  await page.click('#allbtn');
  await page.click(`#all-bkt [data-bkt="${cut.bracket}"]`);
  await page.evaluate(setWclStatus,[where,'insufficient']);
  await page.selectOption('#all-encounter',String(cut.encounterId));
  assert.match(await page.locator('#all-ov .wcl-coverage:not(.wcl-legend) summary').textContent(),/insufficient logs/);
  await page.evaluate(setWclStatus,[where,'failed']);
  await page.selectOption('#all-encounter',String(cut.encounterId));
  const cell=await page.evaluate(cut=>{
    const row=[...document.querySelectorAll('table.alltab tr[data-spec]')].find(r=>r.dataset.cls===cut.class && r.dataset.spec===cut.spec);
    const col=[...document.querySelectorAll('table.alltab thead tr:first-child th')].findIndex(h=>h.dataset.k==='m:wcl');
    return row.children[col].textContent;
  },cut);
  assert.match(cell,/Collection failed · historical data retained/);
  assert.match(cell,/#\d+/,'the last verified sample remains visible');
  assert.match(cell,/Last sample checked .*Latest log/,'a failed collection keeps the old sample check date explicitly labeled');
  await page.evaluate(cut=>WCL_CUTS.delete(`${cut.class}|${cut.spec}|${cut.bracket}|${cut.encounterId}`),cut);
  await page.selectOption('#all-encounter',String(cut.encounterId));
  assert.match(await page.locator('#all-ov .wcl-coverage:not(.wcl-legend) summary').textContent(),/collection status unavailable/,
    'a missing receipt never implies a verified current sample');
});

wclUi("the Ladder defaults to current WCL and keeps empty encounters selectable", async (page, data) => {
  await page.click('#ladderbtn');
  assert.match(await page.locator('.lgrp .fopt[aria-pressed="true"]').getAttribute('data-key'),/Leaderboard/);
  for(const bracket of ['raid','mplus']){
    await page.click(`#ladder-bkt [data-bkt="${bracket}"]`);
    const group=page.locator('.lgrp').filter({has:page.locator('.d-h').filter({hasText:'Current WCL'})});
    assert.equal(await group.locator('button').count(),data.wclCoverage.encounters[bracket].length);
    for(const encounter of data.wclCoverage.encounters[bracket]){
      assert.equal(await group.getByRole('button',{name:`${encounter.name} · DPS`,exact:true}).count(),1);
    }
  }
  const empty=data.wclCoverage.encounters.raid.find(encounter=>!data.specs.some(s=>s.role==='DPS' && s.metrics.some(m=>m.bracket==='raid' && m.sample?.encounterId===encounter.id)));
  if(empty){
    // An empty encounter stays selectable so it can say why it is empty; each status is set in
    // the page before the encounter is drawn, whatever the last nightly recorded.
    await page.click('#ladder-bkt [data-bkt="raid"]');
    for(const [status,label,other] of [['insufficient',/insufficient logs/,/collection failed/],['failed',/collection failed/,/insufficient logs/]]){
      await page.evaluate(setWclStatus,[{bracket:'raid',encounterId:empty.id},status]);
      await page.getByRole('button',{name:`${empty.name} · DPS`,exact:true}).click();
      assert.equal(await page.locator('#ladder-chart .ladderrow').count(),0);
      const text=await page.locator('#ladder-chart').textContent();
      assert.match(text,label);
      assert.doesNotMatch(text,other);
      assert.match(text,/No usable leaderboard samples/);
    }
  }
});

/* The day of a season switch: the old season's boards are gone and the receipt is the empty one of
   `wcl-coverage.mjs --start`. The Ladder opened on a board without a bar, which said that the
   collection of every spec had failed though none had been tried (2026-12-26). */
test("a new season's empty boards: the Ladder opens on a metric with numbers, and no attempt is called failed", skipOpts, async () => {
  const file = await siteWith(specs => {
    for (const s of specs) s.metrics = (s.metrics ?? []).filter(m => m.sample?.kind !== "leaderboard-entries");
    return { specs, coverage: startingCoverage(specs) };
  });
  const { page, errors } = await newPage("", file);
  try {
    await page.click("#ladderbtn");
    for (const role of ["DPS", "Healer", "Tank"]) for (const bracket of ["raid", "mplus"]) {
      await page.click(`#ladder-role [data-lr="${role}"]`);
      await page.click(`#ladder-bkt [data-bkt="${bracket}"]`);
      assert.ok(await page.locator("#ladder-chart .ladderrow").count() > 1, `${role} ${bracket} opens on a metric with bars`);
      const opened = await page.locator('.lgrp:has(.fopt[aria-pressed="true"]) .d-h').textContent();
      assert.doesNotMatch(opened, /^(?:Current|Historical) WCL/, `${role} ${bracket} opens on ${opened}`);
    }
    await page.locator(".lgrp .fopt").first().click();
    const text = await page.locator("#ladder-chart").textContent();
    assert.match(text, /0\/\d+ Tank specs with verified usable samples · \d+ awaiting collection/);
    assert.doesNotMatch(text, /collection failed|last collection attempt/i);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});

ui("Compare all distinguishes 'no such measurement' from 'not fetched', and era-gates", async page => {
  await page.click("#allbtn");
  await page.click('#all-bkt [data-bkt="raid"]');

  // A healer has no SimC sim by construction (·); that is not the same claim as a metric
  // family that exists for the role but has no row yet (—). Conflating them would let the
  // page imply a fetch is pending for a number that can never exist.
  const marks = await page.$$eval("table.alltab tr[data-spec]", rows => {
    const heads = [...document.querySelectorAll("table.alltab thead tr:first-child th")].map(th => th.dataset.k || "nm");
    const col = heads.indexOf("m:simc");
    return rows.map(r => ({ role: r.dataset.role, txt: r.children[col].textContent.trim() }));
  });
  const healers = marks.filter(m => /Healer/.test(m.role));
  assert.ok(healers.length > 0 && healers.every(m => m.txt === "·"),
    "healers must read '·' (no sim basis), never '—' (pending)");
  assert.ok(marks.some(m => /DPS/.test(m.role) && m.txt.startsWith("#")), "DPS specs do have sim ranks");

  // One patch at a time (2026-12-29): the live table holds nothing of ours or of the test realm's, not even blank.
  const cols = () => page.$$eval("table.alltab thead tr:first-child th", th => th.map(x => x.dataset.k || "nm"));
  const live = await cols(), { meta } = payload();
  assert.ok(!live.some(k => ["projection", "c:delta", "c:takes", "c:notes", "m:ptr", "icyveins-ptr"].includes(k)), `the live table keeps to the live patch: ${live.join(" ")}`);
  const lists = await page.evaluate(() => ({ all: TIER_SOURCES.map(s => s.id), live: liveLists().filter(s => countsIn(s, "raid")).map(s => s.id), next: hasForecastView() ? nextLists().map(l => l.src.id) : [] }));
  assert.ok(live.includes("consensus") && lists.live.length && lists.live.every(id => live.includes(id)), "live-era columns remain");
  if (!meta.phases.ptr && !meta.frozenForecast) return;
  await page.click('#all-era [data-aera="ptr"]');
  const forecast = await cols();
  assert.ok(forecast.includes("projection"), "the forecast is one press away, also as the saved record of a closed cycle");
  assert.ok(!forecast.some(k => lists.all.includes(k) && !lists.next.includes(k)) && !forecast.includes("m:simc"), "without the live lists and ranks beside it");
});

ui("Compare all sorts tiers by scale score, not alphabetically", async page => {
  await page.evaluate(() => { state.group = "rank"; render(); }); // one list, so the order runs through every role
  await page.click("#allbtn");
  await page.click('#all-bkt [data-bkt="raid"]');
  await page.click('.all-sort[data-k="consensus"]');   // already the default key; this toggles
  await page.click('.all-sort[data-k="consensus"]');   // …back to descending
  // Locate the consensus column by its header key — a positional selector silently reads
  // whichever column the era gate happens to have left in that slot.
  const order = await page.$$eval("table.alltab tr[data-spec]", rows => {
    const heads = [...document.querySelectorAll("table.alltab thead tr:first-child th")].map(th => th.dataset.k || "nm");
    const col = heads.indexOf("consensus");
    return rows.map(r => { const t = r.children[col].querySelector(".all-t"); return t ? t.textContent.trim() : null; });
  });
  const data = payload();
  const rank = t => data.scales.consensus.bands.findIndex(b => b.tier === t);
  const seen = order.filter(Boolean).map(rank);
  const expected = data.specs.filter(s=>s.consensus?.raid?.tier).length;
  assert.ok(expected > 0, "fixture has rated raid specs");
  assert.equal(seen.length, expected, "read the actual consensus column for every rated spec");
  // Alphabetically "A+" sorts before "A" and "B+" before "B"; by score the opposite holds.
  // Asserting monotonic band order catches either mistake.
  for (let i = 1; i < seen.length; i++) {
    assert.ok(seen[i] >= seen[i - 1], `tier order must follow the scale, not the alphabet (position ${i})`);
  }
});

/* The day a written list for the coming season is registered (owner decision 2026-12-25), a reader
   must be able to tell it from the live lists wherever its letters stand. The page is built from a
   copy of the data with the prepared entry added and one letter for every spec. */
test("a registered next-season list says which season it ranks in the footer, the drawer and Compare all", skipOpts, async t => {
  const { mkdtemp, cp, rm, writeFile } = await import("node:fs/promises"), { tmpdir } = await import("node:os");
  const root = await mkdtemp(path.join(tmpdir(), "tracker-list-")), [list] = preparedSources;
  let page, errors;
  try {
    for (const dir of ["data", "src"]) await cp(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
    const data = await loadData(root), today = new Date().toISOString().slice(0, 10);
    data.sources = data.sources.filter(s => s.id !== list.id);
    const next = registerSource(list.id, {
      passed: 3, results: list.pages.map(entry => ({ entry, problems: [] })),
      stamps: list.pages.map(({ url }) => ({ source: list.id, url, snapshot: today })),
      ratings: data.specs.map(s => ({ class: s.class, spec: s.spec, bracket: "mplus", source: list.id, tier: "A" }))
    }, data, today);
    for (const file of ["sources", "specs"]) await writeFile(path.join(root, "data", `${file}.json`), JSON.stringify(next[file]));
    const { build } = await import("../src/build.mjs");
    ({ page, errors } = await newPage("", (await build(root)).outPath));

    const fold = page.locator(`.srcfold[data-source="${list.id}"]`);
    assert.equal(await fold.locator(".srcname").evaluate(el => el.firstChild.textContent), list.name);
    assert.equal(await fold.locator(".srccredit").textContent(), list.author, "with its author");

    const cycle = await page.evaluate(() => PHASE.ptr?.label ?? null);
    if (cycle) await pickSource(page, "projection");
    await page.locator(".row.clickable .spec-txt").first().click();
    await waitForShortCard(page);
    // Under the coming patch's own heading its season goes without saying.
    const short = await page.evaluate(id => listName(TIER_SOURCES.find(s => s.id === id)), list.id);
    const rows = page.locator(".row.open .sc p:has(.sl)").filter({ hasText: short });
    if (cycle) assert.ok((await page.locator(".row .others").first().textContent()).replace(/\s+/g, " ").replace(/^.*?M\+: /, "").startsWith(short + " "), "beside our estimate in the row, first among the M+ rankings");
    await page.click("#allbtn");
    await page.click('#all-bkt button[data-bkt="mplus"]');
    const head = page.locator(`table.alltab thead th[data-k="${list.id}"]`);
    if (!cycle) {
      assert.deepEqual([await rows.count(), await head.count()], [0, 0], "with no cycle open its letters stand nowhere beside the live ones");
      return t.diagnostic("no PTR cycle is open: only the footer names the list");
    }
    const said = (await rows.last().textContent()).replace(/\s+/g, " "); // the site's own list may have moved on too
    assert.ok(said.includes(`${short} Mythic+ A`), said);
    await page.keyboard.press("Escape");
    await pickSource(page, "consensus");
    assert.equal(await page.locator("#matrix .sl, .row.open .srcratings th").filter({ hasText: list.name }).count(), 0, "and nowhere beside the live letters");
    await page.click("#allbtn");
    await page.click('#all-bkt button[data-bkt="mplus"]');
    assert.equal(await head.count(), 0, "nor in Compare all's live table");
    await page.click('#all-era [data-aera="ptr"]');
    assert.ok((await head.textContent()).includes(list.name));
    // It was written on the test server, and the column keeps saying so after the launch label.
    assert.equal(await head.locator(".seasontag").textContent(), `${await page.evaluate(() => ptrName())} list`);
    assert.deepEqual(errors, []);
  } finally {
    await page?.close();
    await rm(root, { recursive: true, force: true });
  }
});

/* ---------- overlay deep-linking (UI/UX pass) ---------- */

ui("an overlay deep link restores the view and its state; open state round-trips the URL", async page => {
  // Opening an overlay and changing its state must mirror into the hash…
  await page.click("#allbtn");
  await page.waitForSelector("#all-ov.open");
  await page.click('#all-bkt button[data-bkt="mplus"]');
  let hash = await page.evaluate(() => location.hash);
  assert.match(hash, /view=all/, "the open overlay is in the URL");
  assert.match(hash, /ab=mplus/, "…with its non-default state");
  // …and closing must clear it, or every later link silently reopens a dead overlay.
  await page.click("#all-close");
  hash = await page.evaluate(() => location.hash || "");
  assert.ok(!/view=/.test(hash), "closing removes the view from the URL");
}, "");

ui("a shared overlay link opens on the linked bracket, role and sort", async page => {
  await page.waitForSelector("#all-ov.open table.alltab tr[data-spec]");
  assert.equal(await page.$eval('#all-bkt button[aria-pressed="true"]', e => e.dataset.bkt), "mplus");
  assert.equal(await page.$eval('#all-role button[aria-pressed="true"]', e => e.dataset.ar), "Healer");
  const rows = await page.$$eval("table.alltab tr[data-spec]", r => r.length);
  assert.equal(rows, 7, "seven healers");
  // An invalid sort key in a link must fall back, never draw a sort the table lacks.
}, "#view=all&ab=mplus&ar=Healer&ak=m:nonsense");

ui("a spec with takes but no writeup says what IS known, not 'pending'", async page => {
  const data = payload();
  const takes = data.creatorTakes?.takes ?? [];
  // The fixture must follow the era vocabulary, not outlive it. Pre-flip every live take
  // said "PTR" in its patchContext, so filtering on that picked an era-relevant take. Since
  // the 2026-08-18 launch, watch-creators writes post-launch takes as "Season 2 live — …"
  // by rule, so that filter goes empty the moment the last PTR-era take on the writeup-less
  // spec is superseded — which is exactly what a correct supersede does. It happened on
  // 2026-08-22, when Kalamazi's 08-17 Demonology reads (the only writeup-less spec's only
  // live takes) were replaced by his live-era August 25 tuning reads. Requiring "PTR" while
  // a cycle is open keeps the original selection; requiring only a LIVE take between cycles
  // keeps the invariant testable instead of quietly asserting a stale era.
  // With a cycle open the take must name THAT cycle (2026-12-04, the 12.2 open): the drawer
  // counts takes by PHASE.ptr.marker (takeEra), so a "12.1 PTR — …" take is a live-era read
  // to a 12.2 page, and selecting on bare "PTR" picked a spec the drawer rightly showed as
  // having no takes.
  const marker = data.meta.phases.ptr?.marker;
  const eraOk = marker
    ? t => (t.patchContext || "").includes(marker)
    : () => true;
  let bare = data.specs.find(s => !s.ptr &&
    takes.some(t => t.class === s.class && t.spec === s.spec && !t.superseded && eraOk(t)));
  /* A cycle opens with no evidence of its own: every writeup cleared and no take framed for
     it yet, which is exactly the state the 12.2 open commit ships. Rather than skip, plant
     one cycle-framed take in the page for a writeup-less spec (the drawer is filled lazily on
     click, so it reads the planted take), and the slot's open-cycle wording still runs. */
  if (!bare && marker) {
    // Late in a cycle every spec may have its writeup (39 of 40 did in 12.1), so one is taken away.
    bare = data.specs.find(s => !s.ptr) ?? data.specs[0];
    await page.evaluate(([cls, spec, marker]) => {
      SPECS.find(s => s.class === cls && s.spec === spec).ptr = null;
      CREATOR_TAKES.push({ class: cls, spec, creator: "Fixture", date: "2030-01-01", sentiment: "neutral",
        bracket: "raid", patchContext: `${marker} — raid outlook`, take: "Fixture take.",
        url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" });
    }, [bare.class, bare.spec, marker]);
  }
  assert.ok(bare, "expected a writeup-less spec that carries takes");
  const text = await page.evaluate(([cls, spec]) => {
    const row = [...document.querySelectorAll(".row.clickable")].find(r =>
      r.querySelector(".spec-txt")?.textContent.trim() === spec &&
      r.querySelector(".cls")?.textContent.trim() === cls);
    row.click();
    return row.querySelector(".d-summary")?.textContent ?? "";
  }, [bare.class, bare.spec]);
  if (data.meta.phases.ptr) {
    assert.match(text, /cited creator take/, "the slot points at the takes");
    assert.match(text, new RegExp(`written up ${reEsc(fcPatchOf(data.meta))} for this spec`),
      "the slot names the open cycle's patch, never a closed one");
    // Without a specialist's take, a read from a creator who covers every class is still named.
    const [none, one] = await page.evaluate(([cls, spec, marker]) => {
      const s = SPECS.find(x => x.class === cls && x.spec === spec), mine = x => x.class === cls && x.spec === spec;
      for (const list of [CREATOR_TAKES, META_NOTES]) for (let i = list.length; i--;) if (mine(list[i])) list.splice(i, 1);
      s.buildChanges = [{ date: "2030-01-01", realm: "ptr", kind: "build", url: "https://us.forums.blizzard.com/x", lines: [{ text: "Fixture change." }] }];
      const slot = () => { const box = document.createElement("div"); box.innerHTML = drawerHTML(s); return box.querySelector(".d-summary").textContent; };
      const before = slot();
      META_NOTES.push({ class: cls, spec, creator: "Fixture", date: "2030-01-01", sentiment: "positive", bracket: "raid",
        patchContext: `${marker} — ranking`, note: "Fixture read.", url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" });
      return [before, slot()];
    }, [bare.class, bare.spec, marker]);
    assert.match(none, /No creator take covers it\./);
    assert.match(one, /1 creator who covers every class did, under Meta outlook below\./);
  } else {
    // Post-flip the writeup lane sunsets with the rest of the PTR surfaces (DECISION 3
    // as amended): the drawer shows the live-season baseline slot instead. It must
    // still never apologise with "pending" — that claim was false pre-flip and would
    // be meaningless now.
    assert.ok(text.includes(`${data.meta.phases.liveLabel} baseline view`),
      "the slot names the live-season baseline");
    assert.match(text, /Live-season data\./);
  }
  assert.doesNotMatch(text, /pending/i, "and never implies nothing is known");
});

ui("the legend remembers the user's toggle across reloads — and only the user's", async page => {
  // Hermetic start: clear any leaked state and reload so this IS a first visit.
  await page.evaluate(() => localStorage.removeItem("wct-legend"));
  await page.reload();
  await page.waitForFunction(pageStarted);
  // Wide viewport (harness default): the width heuristic opens it, and the DEFAULT is
  // never written to storage — only a real user toggle is.
  assert.equal(await page.$eval("#legendwrap", el => el.open), true, "wide first visit starts open");
  assert.equal(await page.evaluate(() => localStorage.getItem("wct-legend")), null,
    "the width default must not freeze itself into storage");
  await page.click("#legendwrap > summary");
  await page.waitForFunction(() => localStorage.getItem("wct-legend") === "closed");
  assert.equal(await page.evaluate(() => localStorage.getItem("wct-legend")), "closed");
  await page.reload();
  await page.waitForFunction(pageStarted);
  assert.equal(await page.$eval("#legendwrap", el => el.open), false, "closed survives a reload");
  await page.click("#legendwrap > summary");
  await page.waitForFunction(() => localStorage.getItem("wct-legend") === "open");
  await page.reload();
  await page.waitForFunction(pageStarted);
  assert.equal(await page.$eval("#legendwrap", el => el.open), true, "…and reopened survives too");
});

ui("motion defaults on, marks real entrances, and persists the site reduction control", async page => {
  // The reference site animates even when the OS asks for less motion. This site now does
  // the same by default, with an explicit persisted control for people who want it quiet.
  await page.evaluate(() => localStorage.removeItem("wct-reduce-motion"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.waitForFunction(pageStarted);
  /* .rule and the #stars canvas were retired with the tall masthead (2026-08-22), so the
     ambient probes are gone. The .switch and .chev transitions replace them: both are
     motion surfaces the control governs, and both survive every layout this page has.
     The switch is the control's own (#reduce-motion + .switch). A bare ".switch" found the
     first of three, the "PTR-tracked only" toggle's, whose label is hidden while PHASE.ptr
     is null — and WebKit intermittently kept that unrendered element's 0.15s after the
     control was turned on, while every rendered probe read 0s (CI, 2026-09-21 and 09-22).
     A probe only means something if it is rendered, so that is asserted, not assumed. */
  assert.deepEqual(await page.evaluate(() => ["#reduce-motion + .switch", ".chev"]
    .map(sel => document.querySelector(sel).getClientRects().length > 0)), [true, true],
    "each motion probe is a rendered element");

  const defaultOn = await page.evaluate(() => ({
    rootReduced: document.documentElement.dataset.reduceMotion ?? null,
    stored: localStorage.getItem("wct-reduce-motion"),
    checked: document.getElementById("reduce-motion").checked,
    switchTransition: getComputedStyle(document.querySelector("#reduce-motion + .switch")).transitionDuration,
    chevTransition: getComputedStyle(document.querySelector(".chev")).transitionDuration,
    topScroll: (() => {
      let behavior = null;
      const prior = window.scrollTo;
      window.scrollTo = opts => { behavior = opts.behavior; };
      document.getElementById("toTop").click();
      window.scrollTo = prior;
      return behavior;
    })(),
  }));
  assert.deepEqual(defaultOn, {
    rootReduced: null, stored: null, checked: false,
    switchTransition: "0.15s", chevTransition: "0.18s, 0.15s", topScroll: "smooth",
  });

  // Opening the Ladder animates its shell and its bars together.
  await page.evaluate(() => document.getElementById("ladderbtn").click());
  const opening = await page.evaluate(() => ({
    overlayClass: document.getElementById("ladder-ov").classList.contains("motion-enter"),
    chartClass: document.getElementById("ladder-chart").classList.contains("motion-enter"),
    panelAnimation: getComputedStyle(document.querySelector("#ladder-ov .finder-panel")).animationName,
    barAnimation: getComputedStyle(document.querySelector("#ladder-chart .ladderbar")).animationName,
  }));
  assert.deepEqual(opening, {
    overlayClass: true, chartClass: true, panelAnimation: "ov-rise", barAnimation: "bar-grow",
  });

  // A series swap should animate the new chart, never replay the whole open panel.
  await page.waitForTimeout(500);
  // Of the same kind as the open one: a new season's boards can be empty.
  await page.click('.lgrp:has(.fopt[aria-pressed="true"]) .fopt[aria-pressed="false"]');
  const swapped = await page.evaluate(() => ({
    overlayClass: document.getElementById("ladder-ov").classList.contains("motion-enter"),
    chartClass: document.getElementById("ladder-chart").classList.contains("motion-enter"),
    panelAnimation: getComputedStyle(document.querySelector("#ladder-ov .finder-panel")).animationName,
    barAnimation: getComputedStyle(document.querySelector("#ladder-chart .ladderbar")).animationName,
  }));
  assert.deepEqual(swapped, {
    overlayClass: false, chartClass: true, panelAnimation: "none", barAnimation: "bar-grow",
  });

  // The site control stops an in-flight entrance immediately and persists across reloads.
  await page.evaluate(() => document.getElementById("reduce-motion").click());
  await page.waitForTimeout(80);
  const reducedNow = await page.evaluate(() => ({
    rootReduced: document.documentElement.dataset.reduceMotion,
    stored: localStorage.getItem("wct-reduce-motion"),
    checked: document.getElementById("reduce-motion").checked,
    overlayClass: document.getElementById("ladder-ov").classList.contains("motion-enter"),
    chartClass: document.getElementById("ladder-chart").classList.contains("motion-enter"),
    panelAnimation: getComputedStyle(document.querySelector("#ladder-ov .finder-panel")).animationName,
    barAnimation: getComputedStyle(document.querySelector("#ladder-chart .ladderbar")).animationName,
    switchTransition: getComputedStyle(document.querySelector("#reduce-motion + .switch")).transitionDuration,
    chevTransition: getComputedStyle(document.querySelector(".chev")).transitionDuration,
    topScroll: (() => {
      let behavior = null;
      const prior = window.scrollTo;
      window.scrollTo = opts => { behavior = opts.behavior; };
      document.getElementById("toTop").click();
      window.scrollTo = prior;
      return behavior;
    })(),
  }));
  assert.deepEqual(reducedNow, {
    rootReduced: "true", stored: "reduce", checked: true,
    overlayClass: false, chartClass: false, panelAnimation: "none", barAnimation: "none",
    switchTransition: "0s", chevTransition: "0s", topScroll: "auto",
  });

  await page.reload();
  await page.waitForFunction(pageStarted);
  const persisted = await page.evaluate(() => ({
    rootReduced: document.documentElement.dataset.reduceMotion,
    stored: localStorage.getItem("wct-reduce-motion"),
    checked: document.getElementById("reduce-motion").checked,
    switchTransition: getComputedStyle(document.querySelector("#reduce-motion + .switch")).transitionDuration,
    chevTransition: getComputedStyle(document.querySelector(".chev")).transitionDuration,
  }));
  assert.deepEqual(persisted, {
    rootReduced: "true", stored: "reduce", checked: true,
    switchTransition: "0s", chevTransition: "0s",
  });

  // Re-enabling motion restores transitions and future entrances without a reload.
  await page.evaluate(() => document.getElementById("reduce-motion").click());
  await page.evaluate(() => document.getElementById("ladderbtn").click());
  await page.waitForFunction(() =>
    getComputedStyle(document.querySelector("#reduce-motion + .switch")).transitionDuration !== "0s");
  const resumed = await page.evaluate(() => ({
    rootReduced: document.documentElement.dataset.reduceMotion ?? null,
    stored: localStorage.getItem("wct-reduce-motion"),
    checked: document.getElementById("reduce-motion").checked,
    overlayClass: document.getElementById("ladder-ov").classList.contains("motion-enter"),
    chartClass: document.getElementById("ladder-chart").classList.contains("motion-enter"),
    panelAnimation: getComputedStyle(document.querySelector("#ladder-ov .finder-panel")).animationName,
    barAnimation: getComputedStyle(document.querySelector("#ladder-chart .ladderbar")).animationName,
    switchTransition: getComputedStyle(document.querySelector("#reduce-motion + .switch")).transitionDuration,
  }));
  assert.deepEqual(resumed, {
    rootReduced: null, stored: null, checked: false,
    overlayClass: true, chartClass: true, panelAnimation: "ov-rise", barAnimation: "bar-grow",
    switchTransition: "0.15s",
  });
});

/* THE INVARIANT WHOSE ABSENCE LET A CONTRADICTION SHIP GREEN (2026-08-09).
   The toolbar used to re-derive "which sources count" client-side from the registry —
   a second copy of consensusFor's eligibility rule. The frozen lane broke that copy
   silently: an outlet that has moved to the next season still contributes its final
   live-season letters, so every cell averaged 4 sources while the page said 3, on 79 of
   80 rows, with all 338 tests passing. Nothing compared the sentence to the cells.
   So: assert the visible counts against what the payload's cells actually averaged. */
ui("every visible consensus count equals the number of sources the cells actually averaged", async page => {
  const data = payload();
  /* PER BRACKET (2026-08-19, C1 landing): a transition can split the brackets — Archon's
     M+ pages verified S2 while its raid pages were still rebuilding, so M+ cells honestly
     averaged 4 sources against raid's 3. When they differ the page must say BOTH numbers;
     a single figure would overstate one bracket, which is the exact contradiction this
     invariant exists to catch. */
  const bracketMax = b => {
    const counts = data.specs.map(s => (s.consensus?.[b]?.perSource ?? []).length).filter(n => n > 0);
    return counts.length ? Math.max(...counts) : 0;
  };
  const nRaid = bracketMax("raid"), nMplus = bracketMax("mplus");
  const averaged = Math.max(nRaid, nMplus);
  const split = nRaid > 0 && nMplus > 0 && nRaid !== nMplus;

  const shown = await page.evaluate(() => ({
    toolstatus: document.getElementById("toolstatus")?.textContent ?? "",
    notestamp: document.getElementById("notestamp")?.textContent ?? "",
    tlcount: document.getElementById("tlcount")?.textContent ?? ""
  }));

  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  if (split) {
    assert.match(shown.toolstatus, new RegExp(`consensus of ${nRaid} \\(raid\\) · ${nMplus} \\(M\\+\\) sources`),
      `#toolstatus must state both bracket counts (${nRaid} raid / ${nMplus} M+), got "${shown.toolstatus}"`);
    assert.match(shown.notestamp, new RegExp(`\\b${nRaid}-source \\(raid\\) / ${nMplus}-source \\(M\\+\\) consensus`),
      `#notestamp must agree with #toolstatus, got "${shown.notestamp}"`);
  } else {
    assert.match(shown.toolstatus, new RegExp(`consensus of ${averaged} sources?\\b`),
      `#toolstatus must state the ${averaged} sources the cells averaged, got "${shown.toolstatus}"`);
    assert.match(shown.notestamp, new RegExp(`\\b${averaged}-source consensus`),
      `#notestamp must agree with #toolstatus, got "${shown.notestamp}"`);
  }
  /* The split case: this invariant already argues in the comment above that BOTH numbers
     must be shown when the brackets differ — "a single figure would overstate one bracket,
     which is the exact contradiction this invariant exists to catch" — and enforces that
     for #toolstatus and #notestamp. The blurb was the one place still pinned to the max,
     i.e. the contradiction the comment describes. Widened 2026-08-22 so the assertion
     matches its own reasoning. */
  const expectedBlurb = split
    ? `${words[Math.min(nRaid, nMplus)]} to ${words[Math.max(nRaid, nMplus)].toLowerCase()}`
    : words[averaged];
  assert.equal(shown.tlcount, expectedBlurb,
    `the "N tier lists feed a computed consensus" blurb must agree too, and must say BOTH
     counts when the brackets are split, got "${shown.tlcount}"`);

  /* DIRECTION. A frozen source is AHEAD — it has already published the next season — so
     it must never be described with the lag vocabulary ("updating"), which asserts the
     opposite of what happened. Nine such chips shipped reading "updating for 12.0.7" on
     pages that were all ahead and none behind. */
  const frozen = new Set();
  for (const s of data.specs) for (const b of ["raid", "mplus"])
    for (const p of (s.consensus?.[b]?.perSource ?? [])) if (p.lane === "frozen") frozen.add(p.source);
  if (frozen.size) {
    const names = [...frozen].map(id => data.sources.find(x => x.id === id)?.name ?? id);
    for (const name of names) {
      assert.ok(shown.toolstatus.includes(name),
        `a frozen contributor must be named where the count is stated, got "${shown.toolstatus}"`);
    }
    assert.doesNotMatch(shown.toolstatus, /updating/i,
      "a source that is AHEAD of the live season must never be described as 'updating'");
    assert.doesNotMatch(shown.notestamp, /updating/i,
      "…and the same in the always-visible note above the grid");
  }

  /* The footer chips, both directions. Expected: one chip per page of a live-era source
     that is out of step, none at all for an era:"ptr" list (describing the next patch is
     what it IS), none for an ANCILLARY page, and no lag vocabulary on a page that is ahead. */
  const liveSources = data.sources.filter(s => s.kind === "tier-list" && (s.era ?? "live") === "live");
  const liveSeason = data.meta.phases.liveSeason;
  const order = data.meta.phases.seasonOrder ?? ["s1", "s2"];
  /* `!p.ancillary` mirrors sourceSeasonOk/aheadSeasonFor (2026-08-19 audit, C1). Ancillary
     pages are encounter-tier and drawer-metric inputs, never letter inputs, so they are
     outside the season gate entirely and a lag chip on one is a category error — its
     tooltip claims exclusion "from the consensus until it updates" about a page that is
     never in the consensus. This expectation omitted the predicate and so pinned the bug:
     it required the 3 chips Archon's retired S1 per-boss/per-dungeon/survivability pages
     were wrongly rendering. */
  const chipPages = s => (s.pages ?? []).filter(p =>
    !p.ancillary && p.seasonVerified != null && p.seasonVerified !== liveSeason);
  const expectedChips = liveSources.reduce((n, s) => n + chipPages(s).length, 0);
  const chips = await page.evaluate(() => [...document.querySelectorAll(".lagchip")]
    .map(c => ({ text: c.textContent, title: c.getAttribute("title") ?? "" })));
  assert.equal(chips.length, expectedChips,
    "one season chip per out-of-step page of a LIVE-era source, and none for an era:'ptr' list or an ancillary page");
  /* Pin the C1 rule from the other side: no chip may sit on an ancillary page's row. The
     count above can be satisfied by the right TOTAL landing on the wrong rows, which is
     precisely what a label-keyed lookup would do if the chip moved. */
  const ancillaryLabels = liveSources.flatMap(s => (s.pages ?? [])
    .filter(p => p.ancillary && p.label).map(p => p.label));
  if (ancillaryLabels.length) {
    const rows = await page.evaluate(() => [...document.querySelectorAll(".srcitem")]
      .map(e => ({ text: e.textContent ?? "", chip: !!e.querySelector(".lagchip") })));
    for (const label of ancillaryLabels) {
      const row = rows.find(r => r.text.includes(label));
      if (row) assert.equal(row.chip, false,
        `an ancillary page is outside the season gate and must carry no lag chip — "${label}" has one`);
    }
  }
  for (const chip of chips) {
    const ahead = liveSources.some(s => (s.pages ?? []).some(p =>
      p.seasonVerified != null && order.indexOf(p.seasonVerified) > order.indexOf(liveSeason)));
    if (!ahead) continue;
    assert.doesNotMatch(chip.text, /updating/i,
      `a page that is AHEAD must not read as behind — got "${chip.text}"`);
    assert.doesNotMatch(chip.title, /previous season/i,
      `…nor claim it describes the PREVIOUS season — got "${chip.title}"`);
    if (frozen.size) {
      assert.doesNotMatch(chip.title, /excluded from the consensus/i,
        "a frozen source's letters ARE in the consensus — saying otherwise contradicts the toolbar on the same page");
    }
  }
});

/* THE COLUMN QUALIFIER NAMES THE SEASON ITS LETTERS DESCRIBE (2026-08-09).
   The qualifier exists so a screenshot cannot misattribute a column, and it was a flat
   "12.0.7" for every source view — which stamped the live patch on Wowhead's Season-2
   letters, in the default view and on the mobile .mtag where .head is display:none.
   Generalises the era:"ptr" check: ANY source whose pages describe a season other than
   the live one must be labelled with ITS patch, not the live one. */
ui("the columns' heading names the patch their letters describe", async page => {
  const data = payload(), phases = data.meta.phases;
  // Every site's column holds the letters that count for the live season (their own test above), so one
  // heading serves them all. A list that has moved on or lagged behind has no letters under it.
  for (const [show, n] of [["both", 2], ["raid", 1], ["mplus", 1]]) {
    await page.locator(`#showseg [data-show="${show}"]`).click();
    assert.deepEqual(await page.locator(".head .hqual:visible").allTextContents(), Array(n).fill(phases.liveLabel), show);
  }
  await page.locator('#showseg [data-show="both"]').click();
  assert.deepEqual([...new Set(await page.locator(".slabels .mqual").allTextContents())], [phases.liveLabel], "and so does each phone card's own heading");
  if (!phases.ptr && !data.meta.frozenForecast) return;

  // The forecast column names the patch it forecasts, not the live one.
  const projQuals = await page.evaluate(() => {
    document.querySelector('#srcseg button[data-source="projection"]').click();
    return [...document.querySelectorAll(".head .hqual")].map(e => e.textContent);
  });
  const patch = fcPatchOf(data.meta);
  const ff = data.meta.frozenForecast;
  assert.equal(projQuals.length, 2, "the forecast has both raid and Mythic+ qualifiers");
  for (const q of projQuals) {
    if (ff) {
      // B6: the column is a RECORD, and the qualifier — the anti-misattribution
      // surface — must date the freeze so a screenshot cannot read it as a live opinion.
      assert.equal(q, `${patch} forecast — saved ${ff.date}`,
        `the frozen forecast column must be dated, got "${q}"`);
    } else {
      assert.equal(q, `${patch} forecast`);
    }
  }
});

/* A letter waiting for its second read is on the source's page but not in our average, so the
   drawer has to say so in visible text (audit 2026-12-21, A5). */
test("the drawer names a letter that waits for its second read", skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted, null, { timeout: 15000 });
    const text = await page.evaluate(() => {
      const { id } = liveLists().find(src => countsIn(src, "raid")), s = SPECS.find(x => countedLetter(x, "raid", id));
      s.pendingRatings = { raid: { [id]: { tier: "Z", seen: "2030-01-02" } } };
      return new DOMParser().parseFromString(shortCardHTML(s), "text/html").body.textContent;
    });
    assert.match(text, /showed Z on Jan 2, counts if the next day agrees/);
  } finally { await page.close(); }
});

/* The card opens short since 2026-12-29 (owner decision): who says what, then one button for the older,
   longer card. */
ui("the live card opens on every site's letter and its list's date, with the rest one press away", async page => {
  const data = payload();
  const cards = await page.evaluate(() => SPECS.map(s => {
    const doc = new DOMParser().parseFromString(shortCardHTML(s), "text/html");
    return [...doc.querySelectorAll(".srcratings tbody tr")].map(tr => [...tr.cells].map((cell, i) => !i ? cell.textContent
      : [cell.querySelector(".sl, .tier")?.lastChild.textContent ?? cell.textContent, cell.querySelector("a")?.getAttribute("href") ?? null, cell.querySelector("small")?.textContent ?? ""]));
  }));
  const day = d => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
  data.specs.forEach((s, i) => {
    const who = `${s.spec} ${s.class}`, rows = new Map(cards[i].map(([name, ...cells]) => [name, cells]));
    ["raid", "mplus"].forEach((b, at) => {
      const c = s.consensus?.[b], votes = c?.perSource ?? [];
      assert.equal(rows.get("Average")[at][0], c?.tier ?? "—", `${who} ${b}: the average`);
      if (c) assert.ok(rows.get("Average")[at][2].startsWith(`${c.score} out of 100`), who);
      for (const src of data.sources.filter(x => rows.has(x.name))) {
        const vote = votes.find(v => v.source === src.id), [letter, href, says] = rows.get(src.name)[at];
        if (!vote) { assert.match(letter, /^(–|TBD)$/, `${who} ${b}: ${src.name} has no vote`); continue; }
        const mine = src.pages.filter(p => p.bracket === b && !p.ancillary), page = mine.find(p => p.role === s.role) ?? mine.find(p => p.role === "All" || p.role == null);
        const final = vote.lane === "frozen"; // saved when the site moved to the next season: its page shows other letters now
        assert.deepEqual([letter, href], [vote.tier, final ? null : page.url], `${who} ${b}: ${src.name}'s letter, linked to its list`);
        assert.ok(says.includes(final ? `final ${day(vote.frozenAsOf)}` : day(page.published ?? page.snapshot)), `${who} ${b}: ${src.name} is dated: "${says}"`);
      }
      assert.ok(votes.every(v => data.sources.some(x => x.id === v.source && rows.has(x.name))), `${who} ${b}: every vote has its row`);
    });
  });

  for (const width of [1440, 375]) {
    await resizeTo(page, width);
    const row = page.locator(".row").nth(2), full = row.locator(".fullcard");
    await row.locator(".spec-txt").click();
    await waitForShortCard(page);
    assert.equal(await row.locator(".srcratings").isVisible(), true);
    assert.equal(await full.evaluate(el => el.open), false, "the longer card is folded");
    assert.ok((await row.locator(".sc").boundingBox()).height < (width === 1440 ? 420 : 760), "and the first look is a short one");
    await full.locator(":scope > summary").click();
    assert.equal(await full.locator(".drawer-grid").isVisible(), true);
    // A sort draws every row again. What the reader opened stays open, and what they closed stays closed.
    const idx = await row.getAttribute("data-idx"), same = page.locator(`.row[data-idx="${idx}"]`);
    for (const open of [true, false]) {
      if (!open) await same.locator(".fullcard > summary").click();
      await page.waitForFunction(n => fullCards.size === n, open ? 1 : 0); // a fold reports its change a moment after the click
      await page.evaluate(() => render());
      assert.equal(await same.locator(".fullcard").evaluate(el => el.open), open);
    }
    await page.evaluate(() => closeAllDrawers());
  }
});

ui("the forecast card is a sum that adds up to the estimate, and says who else has ranked the spec", async (page, t) => {
  const data = payload();
  if (!data.meta.phases.ptr && !data.meta.frozenForecast) return t.skip("no forecast");
  await pickSource(page, "projection");
  const cards = await page.evaluate(() => SPECS.map(s => {
    const doc = new DOMParser().parseFromString(shortCardHTML(s), "text/html"), [raid, mplus, others] = doc.querySelectorAll(".sc-cols > div");
    return { sums: [raid, mplus].map(el => ({ head: el.querySelector("h3").textContent.replace(/\s+/g, " ").trim(), points: [...el.querySelectorAll("td.n")].map(td => +td.textContent.replace("−", "-")) })), others: others?.textContent.replace(/\s+/g, " ") ?? "" };
  }));
  let checked = 0;
  data.specs.forEach((s, i) => ["raid", "mplus"].forEach((b, at) => {
    const p = s.projection?.[b], now = switched(data.meta) ? null : s.consensus?.[b]?.tier, { head, points } = cards[i].sums[at], who = `${s.spec} ${s.class} ${b}`;
    if (!hasRead(p)) return assert.match(head, /no read yet/, who);
    assert.ok(head.startsWith(`${b === "raid" ? "Raid" : "Mythic+"} ${p.tier}`) && (!now || head.includes(`today ${now}`)), `${who}: ${head}`);
    if (!points.length) return; // a record saved by an older model reports no terms
    assert.equal(points.at(-1), p.score, who);
    assert.equal(points.slice(0, -1).reduce((sum, n) => sum + n, 0), p.score, `${who}: ${points}`);
    checked++;
  }));
  if (!data.meta.frozenForecast) assert.equal(checked, data.specs.flatMap(s => ["raid", "mplus"].filter(b => hasRead(s.projection?.[b]))).length, "every estimate gives its terms");
  if (!data.meta.phases.ptr) return;
  data.specs.forEach((s, i) => assert.match(cards[i].others, /^Who else has ranked it.+/, `${s.spec} ${s.class}`));
});

/* One meaning of "old" (audit 2026-12-21, A6): the count above the grid called a 21-day-old list
   behind while the switch beside it, which knows each list's own limit, kept that list. */
test("a tier list counts as behind only past its own age limit", skipOpts, async () => {
  const shown = payload();
  const limits = shown.dataHealth.all.filter(s => s.kind === "tier-list" && s.attested === "published");
  assert.ok(limits.length > 0 && limits.every(s => s.limitDays > 0), "each dated list carries its own limit");
  const day = 86400000, oldEnough = s => (Date.now() - Date.parse(s.asOf)) / day;
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted, null, { timeout: 15000 });
    const text = await page.evaluate(() => document.getElementById("datahealth").hidden ? "" : document.getElementById("datahealth").textContent);
    for (const s of limits) {
      if (Math.abs(oldEnough(s) - s.limitDays) < 2) continue; // too near the edge to call from here
      assert.equal(text.includes(`the ${s.label} was published`), oldEnough(s) > s.limitDays, `${s.label}, ${s.asOf}, limit ${s.limitDays}`);
    }
  } finally { await page.close(); }
});

/* Audit 2026-12-21, A2: "4 sources behind" said the forecast's test term "still comes from the
   frozen 2026-12-18 cuts" while no cell read any test result. A stored row is not a used one. */
for (const used of [false, true]) test(`the source warning ${used ? "names" : "never names"} test cuts when ${used ? "a" : "no"} forecast cell reads them`, skipOpts, async () => {
  const { mkdtemp, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const dir = await mkdtemp(path.join(tmpdir(), "tracker-cuts-"));
  try {
    const html = readFileSync(DIST, "utf8");
    const i = html.indexOf("const DATA = ");
    const j = html.indexOf("\n", i);
    const data = readPageData(html);
    // an open cycle, no frozen record, one test row on file and one source long overdue
    const asOf = "2026-12-18", label = "12.2 PTR raid testing score (normalized)";
    delete data.meta.frozenForecast;
    data.meta.phases = { ...data.meta.phases, ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
    data.meta.ptrMetricNames = { ...data.meta.ptrMetricNames, raidTestingScore: { DPS: label } };
    const row = { source: "warcraftlogs", kind: "metrics", era: "ptr", label, asOf };
    data.dataHealth = { ...data.dataHealth, latest: "2026-12-21", series: [],
      all: [{ source: "method", kind: "tier-list", label: "Method raid", asOf: "2026-09-01" }, row] };
    const cells = data.specs.flatMap(s => ["raid", "mplus"].map(b => s.projection?.[b]?.parts)).filter(Boolean);
    assert.ok(cells.length > 0, "the fixture needs forecast cells");
    // The first cell is a raid one. v18 reads the raid rows only for how often each spec was tested.
    for (const p of cells) p.points = { standing: 3 };
    if (used) cells[0].points = { interest: 5 };

    const json = JSON.stringify(data).replace(/</g, "\\u003c");
    const fixture = path.join(dir, "cuts.html");
    await writeFile(fixture, (html.slice(0, i) + "const DATA = " + json + ";" + html.slice(j))
      .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, ""));
    await ensureBrowser();
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    try {
      await page.goto("file://" + fixture);
      await page.waitForFunction(pageStarted, null, { timeout: 15000 });
      const text = await page.evaluate(() => document.getElementById("datahealth").textContent);
      assert.match(text, /Method/, "the warning itself must be showing");
      assert.equal(text.includes(`the test-realm logs in it were read on ${asOf}`), used, text);
    } finally { await page.close(); }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

/* ---- the frozen-forecast mode (DECISION 2, 2026-08-12) -------------------------------
   Post-flip the era toggle is gone (ptr null pins era "live"), and before this lane the
   live view hid every projection surface — so the flip would have silently removed the
   forecast column exactly when it becomes the record the report card grades. This fixture
   doctors the built page's payload into the post-flip state (META.frozenForecast set,
   phases.ptr null) and asserts the frozen record renders, labelled as a record. The CSP
   meta is stripped from the fixture: the doctored inline script no longer matches the
   built hash, and a page whose script cannot run would assert nothing.
   Launch week is the third case (owner decision 2026-12-25): the same record and its date,
   while the cycle is still open under its launch label, so the era views stay. */
for (const [patch, liveSeason, date, projectionVersion, ptr = null] of [
  ["12.1", "s2", "2026-08-11", 13],
  ["12.2", "s3", "2027-01-01", 18], // synthetic date, independent of the release calendar
  ["12.2", "s2", "2027-01-01", 18, { marker: "12.2 PTR", label: "12.2", since: "2026-12-03" }]
]) test(`the FROZEN forecast column renders in ${ptr ? "launch week" : "the post-flip live view"}, labelled as a record (${patch})`, skipOpts, async () => {
  const { mkdtemp, rm, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const dir = await mkdtemp(path.join(tmpdir(), "tracker-frozen-"));
  try {
    const html = readFileSync(DIST, "utf8");
    const i = html.indexOf("const DATA = ");
    const j = html.indexOf("\n", i);
    const data = readPageData(html);

    data.meta.frozenForecast = { date, declaredPhase: `${patch}-ptr`, projectionVersion, gitSha: null };
    data.meta.phases = { ...data.meta.phases, liveSeason, liveLabel: ptr ? "12.1" : patch, ptr };
    // As src/render.mjs writes a saved forecast's reasons.
    for (const s of data.specs) for (const b of ["raid", "mplus"]) if (s.projection?.[b]) s.projection[b].basis = `Saved on ${date}, before release — ${(s.projection[b].basis ?? "").replace(/^Saved on [^—]*— /, "")}`;
    // On the first live day the new record has no settled grade.
    delete data.meta.forecastReport;

    // Same escape as src/build.mjs: the six characters \u003c, not "<". A JS "\u003c" literal
    // IS "<", so this used to be an identity replace (CodeQL js/identity-replacement, 2026-09-22).
    const json = JSON.stringify(data).replace(/</g, "\\u003c");
    const doctored = (html.slice(0, i) + "const DATA = " + json + ";" + html.slice(j))
      .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/, "");
    const fixture = path.join(dir, "frozen.html");
    await writeFile(fixture, doctored);

    await ensureBrowser();
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on("pageerror", e => errors.push(String(e.message)));
    try {
      await page.goto("file://" + fixture);
      await page.waitForFunction(pageStarted, null, { timeout: 15000 });

      // The patch switch keeps the saved forecast one press away for as long as it is being graded.
      assert.deepEqual(await page.locator("#srcseg button").allTextContents(), [`Live ${ptr ? "12.1" : patch}`, `${patch} forecast`]);
      if (ptr) {
        assert.match(await page.locator("#ptrcaveat .cv-wide").textContent(), /^PTR read — what this page read on the 12\.2 PTR is from before release: early evidence, not settled fact\./);
        await clickEra(page, "ptr");
        assert.equal((await lensOf(page)).source, "projection", "the switch opens the forecast");
        await clickEra(page, "both");
      }

      // the forecast button is USABLE in the live view — the whole point of the lane —
      // and says it is a record, not a computation
      const pb = await page.evaluate(() => {
        const b = document.querySelector(".projbtn");
        return { disabled: b?.disabled, title: b?.title ?? "", label: b?.textContent };
      });
      assert.equal(pb.disabled, false, "the frozen forecast must be viewable in the live view");
      assert.ok(pb.title.includes(`Our ${patch} forecast, saved on ${date}, before release.`), pb.title);

      assert.equal(await page.locator("#forecast-grade").isVisible(), false);

      // select it: the column qualifier (.hqual — the anti-misattribution surface) must
      // date the freeze, so a screenshot cannot read the record as a live opinion
      await page.evaluate(() => { document.querySelector(".projbtn").click(); });
      const qualifier = `${patch} forecast — saved ${date}`;
      assert.deepEqual(await page.locator(".head .hqual").allTextContents(), [qualifier, qualifier]);
      for (const width of [1440, 1060, 900, 760]) {
        await resizeTo(page, width);
        assert.deepEqual(await page.locator(".head .hgroup").evaluateAll(gs => gs.filter(g => g.scrollWidth > g.clientWidth + 1).map(g => g.textContent)), [], `${width}px: the date does not run over the next heading`);
      }
      await resizeTo(page, 1440);
      // Today's letter stands beside the saved one until the switch. Then it is a different season's.
      assert.equal(await page.locator("#matrix .nowl").count(), ptr ? 80 : 0);
      assert.deepEqual(await page.locator(".head .hcol").allTextContents(), ptr ? ["Now", "Confidence", "Now", "Confidence"] : ["Confidence", "Confidence"]);
      assert.equal(await page.locator("#legendwrap .livelegend").count(), ptr ? 1 : 0, "the legend explains today's letter only while rows have it");
      assert.equal(await page.locator("#matrix .fcmove, .fc-movedkey").count(), 0, "a saved forecast is not pushed anywhere by a later live grade");
      if (ptr) assert.match(await page.locator("#legendwrap .livelegend").textContent(), /^\s*Now is the spec's average today\. A forecast can differ from it because every spec starts at the average for its role\.\s*$/);
      const unread = await page.evaluate(() => {
        const s = SPECS.find(x => x.projection?.raid && x.consensus?.raid), was = s.projection.raid;
        s.projection.raid = { ...was, parts: { ...was.parts, evidenceWeight: 0 } };
        render();
        const text = document.querySelector(`.row[data-idx="${SPECS.indexOf(s)}"] .tiercell`).innerText.replace(/\s+/g, " ").trim();
        s.projection.raid = was;
        render();
        return text;
      });
      assert.equal(unread, "No read");
      if (ptr) assert.equal(await page.locator("#ptrcaveat .cv-fc").innerText().then(s => s.replace(/\s+/g, " ").toLowerCase()), `our forecast · saved ${date}, before release. not a source`);
      else assert.equal(await page.locator("#ptrcaveat").isVisible(), false);

      // the movers strip — a projection surface — is visible in the live view under FROZEN_FC
      const movers = await page.evaluate(() => document.getElementById("movers")?.hidden ?? null);
      /* The strip lists cells whose forecast letter differs from the consensus letter. This
         fixture doctors the BUILT page, and a page built while a cycle is open with no
         evidence of its own yet has no such cell (audit F8), so the strip is rightly empty
         there. The assertion holds wherever the page has something to list. */
      const hasMover = data.specs.some(s => ["raid", "mplus"].some(b => {
        const p = s.projection?.[b], c = s.consensus?.[b];
        return p?.score != null && c?.score != null && p.tier && c.tier && p.tier !== c.tier;
      }));
      if (movers != null && hasMover) assert.equal(movers, false, "the movers strip must render for the frozen record");

      // Launch week keeps the explanation in the PTR disclosure. After the switch the
      // disclosure is gone, so the forecast must still identify the saved record itself.
      if (ptr) await page.locator("#ptrcaveat .cv-fold > summary").click();
      const note = page.locator(ptr ? "#ptrcaveat .cv-fcbody" : "#viewnote");
      assert.equal(await note.isVisible(), true);
      const viewnote = await note.textContent();
      assert.doesNotMatch(viewnote, /▲|▼/, "a saved forecast's rows have no moves to explain");
      assert.ok(viewnote.includes(`Our ${patch} forecast, saved on ${date}, before release.`), viewnote);
      assert.doesNotMatch(viewnote, /live consensus blended/, "the visible caption must not describe a live computation");

      // a drawer shows the frozen provenance line
      await page.evaluate(() => document.querySelectorAll(".row.clickable")[0].click());
      const drawer = await page.locator(".row.open .projbreak").textContent({ timeout: 5000 });
      assert.ok(drawer.includes(`Our ${patch} forecast`) && drawer.includes("Our own estimate, not a source."));
      assert.equal(await page.locator(".row.open .projbreak .fc-live").count() > 0, !!ptr, "the card's live grades leave with the switch too");
      assert.ok(drawer.includes(`saved on ${date}, before release`), drawer.slice(0, 200));
      // A read dated after the save is on the card and not in the forecast, so the card says up to when reads count.
      const reads = await page.evaluate(() => {
        const s = SPECS[0];
        META_NOTES.push({ class: s.class, spec: s.spec, creator: "Fixture", note: "Late read", date: "2030-01-01", patchContext: PHASE.ptr?.marker ?? "" });
        return metaNotesHTML(s);
      });
      assert.ok(reads.includes(`Each creator's newest read as of ${date} is one input to our ${patch} forecast`), reads.slice(0, 300));

      await waitForShortCard(page); // an opening card has no visible text yet
      assert.doesNotMatch(await page.locator(".row.open .sc tr:first-child th").first().innerText(), /saved/i, "the first line of the sum is its starting point");
      assert.match(await page.locator(".row.open .sc .avgrow th").first().innerText(), new RegExp(`^Our estimate, saved ${date}, `));
      assert.equal(await page.locator(".row.open .sc h3").filter({ hasText: "Who else has ranked it" }).count(), ptr ? 1 : 0, "no heading over nothing");
      // Compare all: the letters are the page's own, under the date, with the gap to live until the switch
      await page.locator("#allbtn").click();
      await page.click('#all-bkt [data-bkt="raid"]');
      const table = await page.$$eval("table.alltab thead tr:first-child th[data-k]", ths => Object.fromEntries(ths.map(th => [th.dataset.k, th.querySelector(".seasontag")?.textContent])));
      assert.equal(table.projection, `saved ${date}`);
      assert.equal("c:delta" in table, !!ptr);
      const row = data.specs.find(s => hasRead(s.projection?.raid));
      assert.ok((await allCells(page, row.class, row.spec)).projection.startsWith(row.projection.raid.tier));
      assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /FROZEN|declared 20/, "the record is named in plain words");

      assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
    } finally { await page.close(); }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

/* THE INVARIANT WHOSE ABSENCE LET THE FLIP HIDE LIVE CONTENT (2026-08-19 audit, A1/A2).
   The drawer's tuning lane and tier-set box were gated on the era VIEW (state.era !==
   "live"), which the flip pinned permanently false — so the launch notes, the live
   Aug-18 hotfix rounds and the S2 set bonuses rendered NOWHERE while the masthead
   promised "patch changes" on every row, and invariants 324/325 stayed green because
   hiding PTR surfaces in live view is exactly what they pin. This is the missing third
   assertion: between cycles, CURRENT-cycle content must be reachable in the live view. */
ui("between cycles, a post-launch hotfix and the tier set are reachable in the live drawer", async (page, t) => {
  const data = payload();
  // Only meaningful between cycles: it also pins the retired writeup lane's baseline
  // placeholder. During a PTR cycle the live view keeps its live-realm feed entries (audit
  // 2026-10-04 F76) and the live tier-set box without the cycle's set lines (owner decision
  // 2026-12-05), which the fixture-driven "cycle open:" invariants at the end of this file
  // pin. Out of scope is a reported skip, never a silent pass (2026-10-04 audit, F71).
  if (data.meta.phases.ptr) { t.skip("a PTR cycle is open: the live lanes and the live tier-set box are pinned by the cycle-open invariants"); return; }
  const liveSince = data.meta.phases.liveSince ?? "";
  const hotfixed = s => (s.buildChanges ?? []).some(b => b.kind === "hotfix" && (!liveSince || b.date >= liveSince));
  /* A season's first days have no hotfix yet, and those are the days this invariant is for: the
     flip is what hid the content. Then the launch notes and a hotfix are planted (2026-12-21). */
  const early = !data.specs.some(hotfixed);
  const target = data.specs.find(s => (early || hotfixed(s)) && s.tierSet && s.ptr);
  assert.ok(target, "fixture must hold a spec with a post-launch hotfix entry, a tierSet and a writeup — if none exists the invariant is vacuous");
  if (early) await page.evaluate(([cls, spec, date, patch]) => {
    const lines = [{ text: "Fixture change", classWide: false }];
    SPECS.find(s => s.class === cls && s.spec === spec).buildChanges.unshift(
      { kind: "hotfix", realm: "live", date, forumUrl: "https://example.com/hotfix", lines },
      { kind: "patch-notes", patch, date, forumUrl: "https://example.com/notes", lines });
    render();
  }, [target.class, target.spec, liveSince, data.meta.phases.liveLabel]);

  const seen = await page.evaluate(([cls, spec]) => {
    const row = [...document.querySelectorAll(".row.clickable")].find(r =>
      r.querySelector(".spec-txt")?.textContent.trim() === spec &&
      r.querySelector(".cls")?.textContent.trim() === cls);
    if (!row) return null;
    row.click();
    const drawer = row.querySelector(".drawer");
    const txt = drawer?.textContent ?? "";
    return {
      hotfixBlock: /Live .* tuning/.test(txt) && txt.includes("hotfix"),
      shippedBlock: /Shipped in/.test(txt) || /Shipping in/.test(txt),
      tierSetBox: /tier set/i.test(txt),
      // A4 guard: the writeup lane must NOT have resurrected with the cycle lane — the
      // decided flip consequence is the baseline placeholder, not the PTR-era read.
      baselinePlaceholder: /baseline view/.test(txt),
    };
  }, [target.class, target.spec]);
  assert.ok(seen, "target row not found in the grid");
  assert.ok(seen.hotfixBlock, "the live hotfix block must render in the between-cycles live drawer");
  assert.ok(seen.shippedBlock, "the launch-notes block must render in the between-cycles live drawer");
  assert.ok(seen.tierSetBox, "the tier-set box must render in the between-cycles live drawer");
  assert.ok(seen.baselinePlaceholder, "the ptr writeup lane must stay retired (A4) — cycle content only");
});

/* Era-gating of the PTR-derived summary surfaces (audit 2026-08-14). The projection lane was
   already gated; the NEW badge and three parts of the "What changed" strip were not, so a
   12.0.7-only view still advertised next-patch activity it had otherwise hidden. Appended at
   the END of this file: the pre-staged flip patch carries hunks through ~:1080 and inserting
   near them breaks `git apply`. */
ui("a 12.0.7-only view hides every PTR-derived summary surface", async (page, t) => {
  /* Cycle-gated. Post-flip `phases.ptr` is null, the Era toggle is not rendered at all
     (template boot), and there is no PTR-derived content left to hide — so the control this
     test clicks does not exist and the whole premise is gone. Caught in the 08-15 flip
     simulation; same guard the pre-staged flip patch applies to every other era-dependent
     invariant in this file. Between cycles it reports a skip, not a pass (2026-10-04 audit, F71). */
  if (!payload().meta.phases.ptr) { t.skip("no PTR cycle is open: no era toggle and nothing PTR-derived to hide"); return; }

  // Both-era baseline: at least one of these must actually be present, or the test proves
  // nothing about gating — it would pass on an empty page.
  const showsSomething = async () => {
    const both = await page.evaluate(() => ({
      // Scoped OUT of .legend: that block carries a static NEW swatch explaining the badge,
      // which is legend chrome rather than a claim about any spec.
      badges: [...document.querySelectorAll(".newbadge")].filter(el => !el.closest(".legend")).length,
      summary: document.querySelector("#changes summary")?.textContent ?? "",
    }));
    return both.badges > 0 || /Dummy Dome shifts|specs with fresh info|latest PTR build/.test(both.summary);
  };
  /* A quiet stretch shows none of them: a cycle that has just opened (2026-12-01, audit F8), or
     three days with no take and no letter moved, which a holiday can bring and which used to fail
     here and cost the night (2026-12-23). So one spec gets a next-patch take from today, which the
     page must show now and hide below. */
  if (!await showsSomething()) await page.evaluate(() => {
    const { class: cls, spec } = SPECS[0];
    CREATOR_TAKES.push({ class: cls, spec, creator: "Fixture creator", date: new Date().toISOString().slice(0, 10),
      patchContext: PHASE.ptr.marker, sentiment: "neutral", claim: "Fixture take", url: "https://example.com/fixture" });
    render();
    renderChanges();
  });
  assert.ok(await showsSomething(), "the both-era view does not show a fresh next-patch take, so there is nothing to gate");

  await clickEra(page, "live");
  await page.waitForTimeout(200);

  const live = await page.evaluate(() => {
    // Scoped OUT of .legend: that block carries a static NEW swatch explaining the badge,
    // which is legend chrome rather than a claim about any spec.
    const targets = [...document.querySelectorAll(".newbadge")].filter(el => !el.closest(".legend"))
      .map(el => el.dataset.freshTarget);
    // Every PTR-side item a badge could point at, by the ids the drawer gives them.
    const ptrIds = new Set();
    for (const s of SPECS) {
      (s.buildChanges ?? []).forEach((b, i) => { if (realmOf(b) !== "live") ptrIds.add(freshTargetId(s, "tuning", i)); });
      CREATOR_TAKES.forEach((t, i) => { if (t.class === s.class && t.spec === s.spec && takeEra(t) === "ptr") ptrIds.add(freshTargetId(s, "take", i)); });
    }
    return { badges: targets.length, ptrTargets: targets.filter(id => ptrIds.has(id)),
      summary: document.querySelector("#changes summary")?.textContent ?? "" };
  });
  /* Since audit 2026-10-04 F76 the live-only view keeps NEW badges for LIVE content (live
     takes, live-realm feed entries), so a badge here is not a leak; one pointing at a
     PTR-realm entry or a PTR-era take is. The fresh-info count counts those same badges. */
  assert.deepEqual(live.ptrTargets, [],
    "a NEW badge in the 12.0.7-only view points at PTR content (a PTR-realm feed entry or a PTR-era take)");
  assert.ok(!/Dummy Dome shifts/.test(live.summary),
    `"What changed" leaked Dummy Dome (zone-52 PTR data) into the live-only view: "${live.summary.trim()}"`);
  const fresh = live.summary.match(/(\d+) specs with fresh info/);
  if (fresh) assert.equal(Number(fresh[1]), live.badges,
    `"What changed" counts fresh info the live-only view does not badge: "${live.summary.trim()}"`);
  assert.ok(!/latest PTR build/.test(live.summary),
    `"What changed" leaked the PTR build date into the live-only view: "${live.summary.trim()}"`);
});

ui("rankings leave fight profiles and score charts in the spec drawer", async page => {
  const { specs, history, meta } = payload();
  const checkGrid = async () => {
    assert.equal(await page.locator("#matrix :is(.sparkcell,.profcell,.spark,.fchips)").count(), 0);
    assert.doesNotMatch(await page.locator(".head").innerText(), /profile|trend/i);
  };
  await checkGrid();
  if (meta.phases.ptr || meta.frozenForecast) {
    await pickSource(page, "projection");
    await checkGrid();
    await pickSource(page, "consensus");
  }

  // A new season can start without sims or with only one snapshot.
  const profile = specs.findIndex(s => s.fightProfile?.labels && s.fightProfile.tag);
  const timeline = specs.findIndex(s => {
    const h = history?.specs?.[`${s.class}|${s.spec}`];
    return [h?.raid, h?.mplus].some(scores => scores?.length >= 2 && scores.some(n => n != null));
  });
  for (const [idx, title, selector] of [[profile, "Fight profile", ".fchips .ptag"], [timeline, "Timeline", ".spark svg"]]) {
    if (idx < 0) continue;
    const row = page.locator(`.row[data-idx="${idx}"]`);
    if (await row.locator(".spec-txt").getAttribute("aria-expanded") !== "true") {
      await row.locator(".spec-txt").click();
      await waitForOpenDrawer(page);
    }
    await row.locator(".dfold > summary", { hasText: new RegExp("^" + title + "$") }).click();
    const item = row.locator(selector).first();
    assert.equal(await item.isVisible(), true, title + " is still available after opening the section");
    if (title === "Fight profile") assert.equal(await item.textContent(), specs[idx].fightProfile.tag);
  }
});

ui("phone rankings jump and comparison picks work without opening drawers", async page => {
  await page.setViewportSize({width:320,height:690});
  await page.locator("#roleseg [data-role=DPS]").click();
  const current = page.url();
  await page.locator('.pitchline a').press('Enter');
  assert.equal(page.url(), current);
  assert.equal(await page.evaluate(()=>document.activeElement.id), "matrix");
  const rows = page.locator(".row");
  for (let i = 0; i < 2; i++) {
    const pick = rows.nth(i).locator(".quickcmp");
    await pick.press("Space");
    assert.equal(await pick.getAttribute("aria-pressed"), "true");
  }
  assert.equal(await page.locator(".row.open").count(), 0);
  assert.equal(await page.locator("#cmp-go").isEnabled(), true);
  await rows.first().locator(".spec-txt").press("Enter");
  const drawerPick = rows.first().locator(".cmpbtn");
  assert.equal(await drawerPick.getAttribute("aria-pressed"), "true");
  await drawerPick.press("Enter");
  assert.equal(await rows.first().locator(".quickcmp").getAttribute("aria-pressed"), "false");
  const query = await rows.first().locator(".cls").textContent();
  await page.locator("#search").fill(query);
  await page.locator("#search").press("Enter");
  assert.equal(await page.evaluate(()=>document.activeElement.id), "matrix");
  assert.ok((await page.locator(".row .cls").allTextContents()).every(cls=>cls===query));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth), 320);
});

ui("comparison keyboard shortcut returns to the pick and the tray leaves room for footer links", async page => {
  await page.setViewportSize({width:375,height:812});
  const picks = page.locator(".quickcmp");
  await picks.nth(0).press("Space");
  await picks.nth(1).press("Space");
  await page.keyboard.press("Tab");
  assert.ok(await page.locator(".cmp-jump:focus").isVisible());
  await page.keyboard.press("Enter");
  await page.waitForFunction(()=>document.activeElement.id==="cmp-close");
  await page.keyboard.press("Escape");
  assert.ok(await picks.nth(1).evaluate(b=>document.activeElement===b));
  const last = page.locator("footer a").last();
  await last.focus();
  await page.waitForFunction(()=>document.activeElement.getBoundingClientRect().bottom <= document.querySelector(".cmp-tray").getBoundingClientRect().top);
  for (const count of [2,1]) {
    await page.locator("[data-uncmp]").first().press("Enter");
    assert.equal(await page.evaluate(()=>document.activeElement.matches("[data-uncmp]")), count===2);
  }
  assert.ok(await picks.nth(1).evaluate(b=>document.activeElement===b));
});

/* Audit 2026-12-23. At 1024×500 Top and Close all covered six controls whole in Chromium, nine
   in Firefox and three in WebKit as the keyboard reached them. */
ui("the keyboard never stops on a control hidden by the floating buttons or the compare tray", async page => {
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll(".row")];
    for (const i of [3, 5]) rows[i].querySelector(".spec-txt").click();
    for (const i of [0, 1]) rows[i].querySelector(".quickcmp").click();
  });
  await page.waitForFunction(() => [...document.querySelectorAll(".row.open .drawer")].filter(d => d.style.maxHeight === "none").length === 2);
  await openFullDetails(page);
  // Whole: no point of the control is free of the two corners.
  const stop = () => page.evaluate(() => {
    const el = document.activeElement, at = (from, size, share) => from + size * share;
    const under = [...el.getClientRects()].every(box => [0.02, 0.25, 0.5, 0.75, 0.98].every(x => [0.1, 0.5, 0.9].every(y =>
      document.elementFromPoint(at(box.left, box.width, x), at(box.top, box.height, y))?.closest(".utilbar, .cmp-tray"))));
    return { name: (el.getAttribute("aria-label") || el.textContent).trim().slice(0, 40), row: [...document.querySelectorAll(".row")].indexOf(el.closest(".row")),
      own: !!el.closest(".utilbar, .cmp-tray, .cmp-jump"), under };
  });
  for (const [key, from, done] of [["Tab", 3, row => row > 5], ["Shift+Tab", 6, row => row >= 0 && row < 3]]) {
    await page.locator(".row .spec-txt").nth(from).focus();
    const hidden = [];
    let stops = 0;
    for (let at; stops < 260 && !(at && done(at.row)); stops++) {
      await page.keyboard.press(ENGINE === "webkit" ? key.replace("Tab", "Alt+Tab") : key);
      at = await stop();
      // WebKit scrolls to the focused control a moment later.
      if (at.under && !at.own) { await page.waitForTimeout(120); at = await stop(); }
      if (at.under && !at.own) hidden.push(at.name);
    }
    assert.ok(stops > 20 && stops < 260, `${key}: walked both open cards in ${stops} stops`);
    assert.deepEqual(hidden, [], `${key}: controls under a floating corner`);
  }
});

/* The same audit: both buttons hide themselves once used, which left the focus nowhere. */
ui("Top and Close all pass keyboard focus on when they hide", async page => {
  await page.setViewportSize({ width: 1024, height: 500 });
  const names = page.locator(".row .spec-txt");
  for (const i of [2, 9, 6]) await names.nth(i).press("Enter");
  await names.nth(2).evaluate(el => el.scrollIntoView({ block: "start", behavior: "instant" })); // another open card is on screen
  const focused = () => page.evaluate(() => ({ id: document.activeElement.id, row: [...document.querySelectorAll(".row .spec-txt")].indexOf(document.activeElement) }));
  // A browser may hold a reader's place by itself while content above it folds. Not every one does, nor every time.
  await page.evaluate(() => { document.documentElement.style.overflowAnchor = "none"; });
  await page.locator("#closeAll").press("Enter");
  assert.equal(await page.locator(".row.open").count(), 0);
  assert.equal((await focused()).row, 6, "Close all returns to the card opened last");
  const places = await page.evaluate(() => new Promise(done => {
    const seen = [], end = performance.now() + 900;
    (function look(){
      const el = document.activeElement, box = el.getBoundingClientRect();
      seen.push({ top: Math.round(box.top), clear: document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === el });
      if (performance.now() < end) requestAnimationFrame(look); else done(seen);
    })();
  }));
  assert.ok(places.length > 3);
  assert.deepEqual(places.filter(place => !place.clear), [], "which stays on screen while the cards above it fold");

  await page.evaluate(() => window.scrollTo(0, 1500));
  await page.locator("#toTop.show").press("Enter");
  assert.equal((await focused()).id, "brandhome", "Top goes to the first control on the page");
  await page.waitForFunction(() => window.scrollY === 0);
});

/* The audit's second look, the same evening: after a mouse click on Close all, the next Tab
   still started the page again. The folding cards also slid the page away from the reader: on a
   phone, a card between two open ones ended above the screen. */
ui("Close all with a mouse keeps the reader's place, and the next Tab goes on from there", async page => {
  await page.evaluate(() => { document.documentElement.style.overflowAnchor = "none"; }); // as above
  const names = page.locator(".row .spec-txt"), last = await names.count() - 1;
  const phone = { width: 375, height: 700 }, short = { width: 1024, height: 500 };
  const at = () => page.evaluate(() => {
    const el = document.activeElement, box = el.getBoundingClientRect();
    // Its first and last line: the pinned heading may cover neither.
    return { card: [...document.querySelectorAll(".row")].indexOf(el.closest(".row")), outline: el.matches(":focus-visible"),
      shown: [box.top + 2, box.bottom - 2].every(y => document.elementFromPoint(box.left + 4, y)?.closest(".spec-txt") === el) };
  });
  // Cards 2, 6 and 9 are open. What the reader is on, in which window, the card across the middle
  // of it, where the top or the end of that card is, and the card that may not move.
  for (const [reading, size, card, edge, y, still] of [
    ["a closed card between two open ones", phone, 8, "top", 330, 8],
    ["the end of an open card's notes", phone, 9, "bottom", 370, 10],
    ["notes that fill the window", phone, 9, "top", -200],
    ["the text below the grid", phone, last, "bottom", 300, last + 1],
    ["a closed card between two open ones", short, 8, "top", 230, 8],
    ["an open card, from its name down", short, 9, "top", 230, 9],
    ["an open card, its name half behind the pinned heading", short, 9, "top", 56],
    ["a card far below the open ones", short, 25, "top", 230, 25],
  ]) {
    await page.setViewportSize(size);
    for (const i of [2, 9, 6]) await names.nth(i).press("Enter");
    await page.waitForFunction(() => [...document.querySelectorAll(".row.open .drawer")].filter(d => d.style.maxHeight === "none").length === 3);
    await openFullDetails(page);
    await names.nth(card).evaluate((el, [edge, y]) => window.scrollBy({ top: el.closest(".row").getBoundingClientRect()[edge] - y, behavior: "instant" }), [edge, y]);
    // Safari gives a clicked button no focus, so there a page last used by key would show the outline.
    if (size === phone) await page.locator("#closeAll").evaluate(el => el.addEventListener("mousedown",
      e => { e.preventDefault(); document.activeElement.blur(); }, { once: true }));
    // Every frame until the cards have folded, not only the last one.
    await page.evaluate(still => {
      const el = document.querySelectorAll(".row .spec-txt")[still] ?? document.querySelector("footer");
      const top = () => el.getBoundingClientRect().top, was = top();
      window.moved = new Promise(done => document.querySelector("#closeAll").addEventListener("click", () => {
        const end = performance.now() + 450;
        let most = 0;
        (function look(){
          most = Math.max(most, Math.abs(top() - was));
          if (performance.now() < end) requestAnimationFrame(look); else done(most);
        })();
      }, { once: true }));
    }, still);
    await page.locator("#closeAll").click();
    const moved = await page.evaluate(() => window.moved), where = `${reading}, ${size.width}px wide`;
    assert.equal(await page.locator('.row.open, .drawer[style*="transition"]').count(), 0, `${where}: every card is closed, and can slide again`);
    if (still !== undefined) assert.ok(moved <= 1.5, `${where}: it stays where it was (it moved ${Math.round(moved)}px)`);
    else assert.ok(await names.nth(card).evaluate(el => el.getBoundingClientRect().top < innerHeight / 3), `${where}: its name comes to the top of the window`);
    assert.deepEqual(await at(), { card, outline: false, shown: true }, `${where}: the keyboard goes there, with no outline under a mouse`);
    // The next stop is that card's bug badge when it has one, else the card after it.
    await page.keyboard.press(ENGINE === "webkit" ? "Alt+Tab" : "Tab");
    const next = (await at()).card;
    assert.ok(next === card || next === (card === last ? -1 : card + 1), `${where}: the next Tab goes on from card ${card} (it went to ${next})`);
  }
});

ui("Compare all keeps keyboard focus clear of the pinned Spec column", async page => {
  await page.setViewportSize({width:360,height:800});
  const openedOn = await page.evaluate(() => {
    document.querySelector("#allbtn").click();
    return document.activeElement.id;
  });
  assert.equal(openedOn, "all-close", "opening sets focus before the reader can move on to a sort button");
  await page.waitForFunction(()=>!document.querySelector("#all-ov.motion-enter"));
  await page.locator("#all-q").focus();
  const n = await page.locator(".all-sort").count();
  assert.ok(n>1);
  for(let i=0;i<n;i++){
    await page.keyboard.press("Shift+Tab");
    const {name,visible} = await page.evaluate(()=>{
      const b = document.activeElement, r = b.getBoundingClientRect();
      const left = document.querySelector("thead .nm").getBoundingClientRect().right;
      const right = document.querySelector(".all-wrap").getBoundingClientRect().right;
      return {name:b.getAttribute("aria-label"), visible:b.matches(".all-sort") && r.left>=left-1 && r.right<=right+1};
    });
    assert.ok(visible, name);
  }
});

ui("Historical trends separate saved methods and open the matching source breakdown on phones", async page => {
  const { history } = payload();
  if (!history?.trends?.[30]?.length) {
    assert.equal(await page.locator("#trend-toggle").isVisible(), false);
    return;
  }
  await page.locator("#trend-toggle").focus();
  await page.keyboard.press("Enter");
  const periods = page.locator("#trend-results .trend-period");
  await page.waitForSelector("#trends");
  for (const days of [30, 7, 30]) {
    await page.locator('#trends [data-days="' + days + '"]').click();
    const saved = history.trends[days];
    assert.equal(await periods.count(), saved.length);
    for (const [i, p] of saved.entries()) {
      assert.ok((await periods.nth(i).innerText()).includes("Scoring version " + p.version));
      if (p.start === p.end) {
        assert.equal(await periods.nth(i).locator("button").count(), 0);
        continue;
      }
      for (const [col, bracket] of ["raid", "mplus"].entries()) {
        const deltas = Object.values(p.rows).map(r=>r[bracket]?.delta).filter(Boolean);
        const expected = [...deltas.filter(d=>d>0).sort((a,b)=>b-a).slice(0,3),
          ...deltas.filter(d=>d<0).sort((a,b)=>a-b).slice(0,3)];
        const scores = await periods.nth(i).locator(".mvr-cols > div").nth(col).locator(".mvr-d").allTextContents();
        assert.deepEqual(scores.map(s=>parseInt(s,10)), expected);
      }
    }
  }
  await page.setViewportSize({width:360, height:740});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), true);
  const first = page.locator("#trends .chjump").first();
  if (await first.count()) {
    const [spec, cls, delta] = await first.evaluate(b=>[b.dataset.spec,b.dataset.cls,b.querySelector(".mvr-d").textContent]);
    await first.click();
    const row = page.locator(".row.open");
    assert.equal(await row.locator(".spec-txt").textContent(), spec);
    assert.equal(await row.locator(".cls").textContent(), cls);
    const detail = row.locator(".trend-detail");
    assert.equal(await detail.isVisible(), true);
    assert.equal(await detail.evaluate(el=>document.activeElement===el), true);
    assert.ok((await detail.innerText()).includes(delta));
    const changes = history.trends[30].flatMap(p=>p.changes[cls+"|"+spec] ?? []);
    assert.equal(await detail.locator("li").count(), changes.length);
    if (changes.length) {
      await detail.locator("summary").first().click();
      const event = await detail.locator("li").first().innerText();
      const date = d => new Date(d).toLocaleDateString("en-US", { timeZone:"UTC", month:"short", day:"numeric" });
      assert.ok(event.includes(date(changes[0].start) + " → " + date(changes[0].end)));
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), true);
    await page.locator('#trends [data-days="7"]').click();
    assert.match(await detail.innerText(), /Live trends · 7 days/);
  }
});

ui("grouping defaults to role, preserves sorting and numbers only visible rows", async page => {
  const modes = page.getByRole("group", { name: "Group rankings" });
  const headings = page.locator('#matrix .grouphdr [role="heading"]');
  const links = page.locator("#matrix .grouphdr a");
  const rows = page.locator("#matrix > .row");
  const roster = payload().specs;
  const readRows = () => rows.evaluateAll(els => els.map(el => [
    Number(el.dataset.idx), Number(el.querySelector(".rank").textContent)
  ]));
  const pressed = () => modes.locator('[aria-pressed="true"]').allTextContents();
  assert.deepEqual(await pressed(), ["By role"]);
  assert.deepEqual(await headings.allTextContents(), ["DPS", "Healer", "Tank"]);
  assert.deepEqual(await links.evaluateAll(els=>els.map(el=>el.getAttribute("href"))), ["roles/dps.html","roles/healer.html","roles/tank.html"]);
  // A jump into the last role must open the clicked row even before scrolling it by hand.
  const last = rows.last().locator(".spec-txt");
  await last.click();
  assert.equal(await last.getAttribute("aria-expanded"), "true");
  await last.click();
  const ranks = new Map();
  for(const [idx, n] of await readRows()){
    const role = roster[idx].role;
    ranks.set(role, (ranks.get(role) || 0) + 1);
    assert.equal(n, ranks.get(role));
  }
  await page.selectOption("#sortsel", "spec");
  await modes.getByText("By class").press("Space");
  assert.deepEqual(await pressed(), ["By class"]);
  assert.equal(await links.count(),0);
  assert.deepEqual(await headings.allTextContents(), [...new Set(roster.map(s => s.class))].sort());
  const byName = (a,b) => a.spec.localeCompare(b.spec) || a.class.localeCompare(b.class);
  const expected = [...roster].sort(byName);
  const grouped = [...expected].sort((a,b) => a.class.localeCompare(b.class));
  assert.deepEqual(await readRows(), grouped.map((s,i) => [roster.indexOf(s), i - grouped.findIndex(t=>t.class===s.class) + 1]));
  await page.reload();
  await page.waitForFunction(pageStarted);
  assert.deepEqual(await pressed(), ["By class"]);
  await modes.getByText("Rank all").click();
  assert.deepEqual(await pressed(), ["Rank all"]);
  assert.equal(await headings.count(), 0);
  assert.deepEqual(await readRows(), expected.map((s,i) => [roster.indexOf(s), i+1]));
  await page.locator('#roleseg [data-role="Tank"]').click();
  await modes.getByText("By role").click();
  assert.deepEqual(await headings.allTextContents(), ["Tank"]);
  assert.deepEqual(await readRows(), expected.filter(s=>s.role==="Tank").map((s,i) => [roster.indexOf(s), i+1]));
});

ui("legacy class links still group by class and explicit role grouping survives reload", async page => {
  const current = page.locator('#groupseg [aria-pressed="true"]');
  assert.equal(await current.textContent(), "By class");
  await page.locator('#groupseg [data-g="role"]').click();
  await page.reload();
  await page.waitForFunction(pageStarted);
  assert.equal(await current.textContent(), "By role");
  assert.equal(await page.locator("#sortsel").inputValue(), "class");
}, "#sort=class");

ui("keyboard sorting preserves the activated header's focus", async page => {
  for(const key of ["Enter", "Space"]){
    await page.locator('.hsort[data-sort="mplus"]').focus();
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(()=>document.activeElement?.dataset.sort), "mplus");
    assert.equal(await page.locator('#sortsel').inputValue(), "mplus");
  }
  await page.locator('#sortsel').focus();
  await page.selectOption('#sortsel', "raid");
  assert.equal(await page.evaluate(()=>document.activeElement?.id), "sortsel", "dropdown sorting must not steal focus");
});

ui("Compare all retains keyboard focus through sorting and filtering, then opens the chosen spec", async page => {
  await page.locator('#allbtn').click();
  await page.waitForFunction(()=>document.activeElement?.id==='all-close');
  const active = () => page.evaluate(()=>({id:document.activeElement?.id,
    bracket:document.activeElement?.dataset.bkt, role:document.activeElement?.dataset.ar,
    sort:document.activeElement?.dataset.k, filter:document.activeElement?.dataset.f}));

  await page.locator('#all-bkt [data-bkt="mplus"]').focus();
  await page.keyboard.press('Enter');
  assert.equal((await active()).bracket, 'mplus');
  await page.locator('#all-role [data-ar="Healer"]').focus();
  await page.keyboard.press('Space');
  assert.equal((await active()).role, 'Healer');
  assert.equal(await page.locator('table.alltab tr[data-spec]').count(), payload().specs.filter(s=>s.role==='Healer').length);

  const sort = '.all-sort[data-k="consensus"]';
  await page.locator(sort).focus();
  await page.keyboard.press('Enter');
  assert.equal((await active()).sort, 'consensus');
  assert.equal(await page.locator('thead th[data-k="consensus"]').getAttribute('aria-sort'), 'ascending');
  await page.keyboard.press('Space');
  assert.equal((await active()).sort, 'consensus');
  assert.equal(await page.locator('thead th[data-k="consensus"]').getAttribute('aria-sort'), 'descending');
  await page.locator('.all-sort[data-k="m:wcl"]').focus();
  await page.keyboard.press('Enter');
  assert.equal((await active()).sort, 'm:wcl');
  assert.equal(await page.locator('thead th[data-k="m:wcl"]').getAttribute('aria-sort'), 'ascending', 'best-first ranks run #1, #2, ...');
  await page.keyboard.press('Space');
  assert.equal((await active()).sort, 'm:wcl');
  assert.equal(await page.locator('thead th[data-k="m:wcl"]').getAttribute('aria-sort'), 'descending');

  const tierFilter = '.all-fs[data-f="consensus"]';
  await page.locator(tierFilter).focus();
  await page.selectOption(tierFilter, {index:1});
  assert.equal((await active()).filter, 'consensus');
  assert.match(await page.locator(tierFilter).getAttribute('aria-label'), /Average.*minimum tier/);
  await page.selectOption(tierFilter, '');
  const rankFilter = '.all-fs[data-f="m:wcl"]';
  await page.locator(rankFilter).focus();
  await page.keyboard.press('ArrowUp');
  assert.equal((await active()).filter, 'm:wcl');
  assert.match(await page.locator(rankFilter).getAttribute('aria-label'), /WCL top sample.*maximum rank/);
  await page.locator(rankFilter).fill('');
  await page.locator(rankFilter).dispatchEvent('change');
  assert.equal((await active()).filter, 'm:wcl', 'committing a dirty number input must not re-enter the dialog render');

  const target = await page.locator('table.alltab tr[data-spec]').first().evaluate(row=>({cls:row.dataset.cls,spec:row.dataset.spec}));
  await page.locator('table.alltab tr[data-spec] .all-spec').first().focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#all-ov').evaluate(el=>el.classList.contains('open')), false);
  const landing = await page.evaluate(()=>({open:document.activeElement?.matches('.row.open .spec-txt[aria-expanded="true"]'),
    cls:document.activeElement?.closest('.row')?.querySelector('.cls')?.textContent,
    spec:document.activeElement?.textContent}));
  assert.deepEqual(landing, {open:true,...target}, "keyboard activation lands on the opened spec, ready to continue reading");
});

ui("Compare all announces raw scores, ranks, and mixed PTR score ordering accurately", async page => {
  // The supported PTR score column is dormant between cycles. Give it two
  // deterministic metrics without changing the published data or other columns.
  const targets = await page.evaluate(cycle=>{
    PHASE.ptr=cycle; PHASE.ptrSunset=false; setView(true); setShow('raid'); syncControls();
    for(const role of ['DPS','Healer','Tank']) PTRNAMES.raidTestingScore[role]='UI test PTR score';
    const specs=SPECS.filter(s=>s.role==='DPS').slice(0,2);
    specs.forEach((s,i)=>(s.metrics ??= []).push({name:'UI test PTR score',bracket:'raid',
      source:'warcraftlogs',value:i?80:20,unit:'/100',rank:null,n:5}));
    render();
    return specs.map(s=>`${s.class}|${s.spec}`);
  }, ALL_CYCLE);
  await page.locator('#allbtn').click();
  const sort=page.locator('.all-sort[data-k="m:ptr"]');
  const direction=()=>page.locator('thead th[data-k="m:ptr"]').getAttribute('aria-sort');
  const first=()=>page.locator('table.alltab tr[data-spec]').first().evaluate(row=>`${row.dataset.cls}|${row.dataset.spec}`);
  // WebKit does not focus buttons after a pointer click; exercise this as an
  // actual keyboard path so subsequent Enter/Space presses target the sort.
  await sort.focus();
  await page.keyboard.press('Enter');
  assert.equal(await direction(),'descending');
  assert.equal(await first(),targets[1],'best-first raw scores put 80 ahead of 20');
  await page.keyboard.press('Enter');
  assert.equal(await direction(),'ascending');
  assert.equal(await first(),targets[0]);

  await page.evaluate(key=>{
    const s=SPECS.find(s=>`${s.class}|${s.spec}`===key);
    Object.assign(s.metrics.find(m=>m.name==='UI test PTR score'),{rank:1,of:2,n:100});
  },targets[0]);
  await page.keyboard.press('Space');
  assert.equal(await direction(),'other','rank 1 followed by an unranked score is a mixed ordering');
  assert.equal(await first(),targets[0],'ranked measurements stay ahead of raw below-floor scores');

  const rankFilter=page.locator('.all-fs[data-f="m:ptr"]');
  await rankFilter.focus();
  await rankFilter.fill('1');
  await rankFilter.dispatchEvent('change');
  assert.equal(await page.locator('table.alltab tr[data-spec]').count(),1);
  assert.equal(await direction(),'ascending','filtering out raw scores leaves a numeric rank ordering');
  await rankFilter.fill('');
  await rankFilter.dispatchEvent('change');
  assert.equal(await direction(),'other','clearing the filter restores the mixed ordering');

  await page.evaluate(key=>{
    const s=SPECS.find(s=>`${s.class}|${s.spec}`===key);
    Object.assign(s.metrics.find(m=>m.name==='UI test PTR score'),{rank:2,of:2,n:100});
  },targets[1]);
  await sort.focus();
  await page.keyboard.press('Enter');
  assert.equal(await direction(),'descending');
  assert.equal(await first(),targets[1],'descending rank numbers put #2 before #1');
  await page.keyboard.press('Space');
  assert.equal(await direction(),'ascending');
  assert.equal(await first(),targets[0]);
});

ui("spec disclosures, watchlist buttons and clear filters keep independent keyboard focus", async page => {
  const row = page.locator('.row').first(), toggle = row.locator('button.spec-txt');
  assert.equal(await page.locator('.row[role="button"]').count(), 0);
  assert.equal(await toggle.getAttribute('aria-controls'), await row.locator('.drawer').getAttribute('id'));
  await toggle.focus();
  for (const [key, open] of [['Enter', true], ['Space', false]]) {
    await page.keyboard.press(key);
    assert.equal(await toggle.getAttribute('aria-expanded'), String(open));
    assert.equal(await row.locator('.drawer').evaluate(el=>el.inert), !open);
  }
  const star = row.locator('.starbtn');
  await star.press('Space');
  assert.equal(await star.getAttribute('aria-pressed'), 'true');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await page.locator('#staronly').press('Space');
  assert.equal(await page.locator('.row').count(), 1);
  await star.press('Space');
  assert.equal(await page.evaluate(()=>document.activeElement.id), 'clearfilters');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.id), 'search');
  assert.equal(await page.locator('.row').count(), payload().specs.length);
});

ui("multi-word matching keeps the Compare all keyboard, caret and sticky column labels", async page => {
  await page.locator('#search').fill('death knight blood');
  await page.waitForFunction(()=>document.querySelectorAll('.row').length === 1);
  assert.equal(await page.locator('.row .spec-txt').textContent(), 'Blood');
  await page.getByRole('button',{name:'Compare all', exact:true}).click();
  const scroller = page.locator('.all-wrap');
  const headers = await scroller.evaluate(el=>{
    el.scrollTop = 380;
    const [first,second] = el.querySelectorAll('thead tr');
    return [el.scrollTop, first.cells[0].getBoundingClientRect().bottom, second.cells[0].getBoundingClientRect().top];
  });
  assert.ok(headers[0] > 0 && Math.abs(headers[1] - headers[2]) <= 1, 'first render pins the filter below the heading');
  const input = page.locator('#all-q');
  await input.focus();
  await page.keyboard.type('Blood Death Knight');
  assert.equal(await input.inputValue(), 'Blood Death Knight');
  assert.equal(await page.locator('.all-spec').count(), 1);
  assert.equal(await page.locator('.all-spec').textContent(), 'Blood');
  assert.match(await page.locator('.all-results').innerText(), /^1 of /);
  await input.evaluate(el=>el.setSelectionRange(5,5));
  await page.keyboard.type(' ');
  assert.equal(await input.evaluate(el=>document.activeElement===el && el.selectionStart), 6);
  assert.equal(await page.locator('.all-spec').count(), 1);
});

test("phone roles stay available, all drawer text fits and landscape leaves the selected spec visible", skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({viewport:{width:320,height:680},hasTouch:true});
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted);
    assert.ok((await page.locator('.topbar').boundingBox()).height <= 110, 'identity, then search and tools');
    // Letters are drawn a little wider on some systems, so fitting here is not enough.
    const right = await page.locator('.topbar').evaluate(bar=>(bar.querySelector('.patchchip') ?? bar.querySelector('#brandhome')).getBoundingClientRect().right);
    const room = (await page.locator('.topbar .gameswitch').boundingBox()).x - right;
    assert.ok(room >= 14, 'the identity line has room to spare: '+room+'px');
    assert.equal(await page.locator('#ctlfold').evaluate(el=>el.open), false);
    const tank = page.locator('#roleseg [data-role="Tank"]');
    await tank.tap();
    const tanks = payload().specs.filter(s=>s.role==='Tank').length;
    assert.equal(await page.locator('.row').count(), tanks);
    assert.equal(await tank.getAttribute('aria-pressed'),'true');
    assert.ok(await page.locator('#result-status').isVisible());
    assert.match(await page.locator('#result-status').textContent(), new RegExp('^'+tanks+' of '));
    await page.locator('#roleseg [data-role="All"]').tap();
    const overflow = await page.evaluate(()=>{
      // Set the motion preference before opening 40 drawers so rotation cannot
      // race their simultaneous collapse and change the scroll destination.
      document.querySelector('#reduce-motion').click();
      const rows = [...document.querySelectorAll('.row')];
      for(const row of rows){
        row.querySelector('.spec-txt').click();
        for(const details of row.querySelectorAll('details')) details.open=true;
      }
      return rows.flatMap(row=>{
        const drawer = row.querySelector('.drawer');
        return drawer.scrollWidth > drawer.clientWidth + 1 ? [drawer.id] : [];
      });
    });
    assert.deepEqual(overflow, [], "including pre-tuning notices and timeline charts");
    await page.evaluate(()=>closeAllDrawers());
    await page.setViewportSize({width:812,height:375});
    await page.waitForFunction(()=>document.querySelector('#ctlfold').open && getComputedStyle(document.querySelector('.controls')).position !== 'sticky');
    assert.equal(await page.locator('#ctlfold #roleseg').count(),1);
    await page.evaluate(()=>openRowFor("Rogue","Subtlety",true));
    await page.waitForFunction(()=>{
      const target = document.activeElement, rect = target.getBoundingClientRect();
      return target.matches('.row.open .spec-txt') && rect.top>0 && rect.bottom<innerHeight &&
        document.elementFromPoint(rect.x+5,rect.y+5)===target;
    });
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),812);
  } finally {await page.close();}
});

/* Audit 2026-12-23. On a phone on its side the two pinned heading rows left Compare all 38px
   for rows of 71px, and the Legend's Close scrolled away with its first lines. */
ui("a short screen shows whole Compare all rows, and a scrolled dialog keeps its Close", async page => {
  const closeInView = id => page.evaluate(id => {
    const x = document.getElementById(id), box = x.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === x;
  }, id);
  let taller = 0; // sizes the Legend does not fit: it is shorter between cycles, when it explains no forecast
  // The last round is a day without Warcraft Logs, whose cells say so and give a longer date (2026-12-26).
  for (const [width, height, failed] of [false, true].flatMap(down => [[568, 320, down], [844, 390, down], [320, 568, down]])) {
    await page.setViewportSize({ width, height });
    const size = `${width}×${height}${failed ? ", every collection failed" : ""}`;
    if (failed) await page.evaluate(setWclStatus, [{}, "failed"]);
    await page.evaluate(() => document.getElementById("allbtn").click());
    const whole = await page.evaluate(() => {
      const wrap = document.querySelector("#all-ov .all-wrap"), table = wrap.querySelector("table");
      wrap.scrollIntoView({ block: "end" });
      wrap.scrollTop = 200;
      const pinned = [...table.tHead.rows].map(row => row.cells[1]).filter(cell => getComputedStyle(cell).top !== "auto");
      const top = Math.max(document.querySelector("#all-ov .finder-head").getBoundingClientRect().bottom, ...pinned.map(cell => cell.getBoundingClientRect().bottom));
      const bottom = Math.min(innerHeight, wrap.getBoundingClientRect().top + wrap.clientHeight);
      return [...table.tBodies[0].rows].map(row => row.getBoundingClientRect()).filter(row => row.top >= top - 1 && row.bottom <= bottom + 1).length;
    });
    assert.ok(whole >= 2, `${size}: ${whole} whole rows between the headings and the edge`);
    assert.ok(await closeInView("all-close"), `${size}: Compare all keeps its Close`);
    await page.keyboard.press("Escape");

    await page.evaluate(() => { window.scrollTo(0, 0); document.getElementById("legendbtn").click(); });
    const scrolled = await page.evaluate(() => { const sheet = document.getElementById("legend-close").closest(".finder-ov"); sheet.scrollTop = 1e6; return sheet.scrollTop; });
    if (scrolled > 0) taller++;
    assert.ok(await closeInView("legend-close"), `${size}: the Legend keeps its Close`);
    await page.locator("#legend-close").click();
    assert.equal(await page.locator(".finder-ov.open").count(), 0);
  }
  assert.ok(taller > 0, "the Legend fits every one of these screens, so nothing was scrolled");
});

ui("the compact Ladder uses the same metric and chart as the full selector", async page => {
  await page.setViewportSize({width:375,height:812});
  await page.locator('#ladderbtn').click();
  const select = page.locator('#ladder-series');
  assert.ok(await select.isVisible());
  assert.equal(await page.locator('.ladder-groups').isVisible(),false);
  const keys = await page.locator('.lgrp .fopt').evaluateAll(nodes=>nodes.map(n=>n.dataset.key));
  assert.deepEqual(await select.evaluate(s=>Array.from(s.options,o=>o.value)),keys);
  assert.ok(keys.length > 1);
  assert.ok((await page.locator('#ladder-chart').boundingBox()).y < 812);
  await select.selectOption({index:1});
  assert.equal(await page.evaluate(()=>document.activeElement.id),'ladder-series');
  assert.equal(await page.locator('.lgrp .fopt[aria-pressed=true]').getAttribute('data-key'),keys[1]);
  await page.setViewportSize({width:1280,height:850});
  await page.waitForSelector('.lgrp .fopt[aria-pressed=true]');
  assert.equal(await page.locator('.lgrp .fopt[aria-pressed=true]').getAttribute('data-key'),keys[1]);
});

ui("phone comparisons retain the metric and column headings during two-axis scrolling", async page => {
  await page.setViewportSize({width:320,height:700});
  await page.locator('#allbtn').click();
  const visible = await page.locator('.all-wrap').evaluate(el=>{
    el.scrollTop=480;
    el.scrollLeft=400;
    el.scrollIntoView();
    const heading = el.querySelector('thead .nm').getBoundingClientRect();
    const input = el.querySelector('#all-q').getBoundingClientRect();
    return el.scrollLeft > 0 && el.scrollTop > 0 && heading.bottom <= input.top + 1 &&
      document.elementFromPoint(input.x+10, input.y+10)?.id === 'all-q';
  });
  assert.ok(visible,'the sticky name and filter are above the scrolling data');
  await page.locator('#all-close').click();
  await page.evaluate(()=>{
    for(const s of SPECS.slice(0,3)) toggleCompare(s.class+'|'+s.spec);
    openCompare();
  });
  assert.ok(await page.locator('.cmp-scroll').evaluate(el=>{
    el.scrollLeft=500;
    el.scrollTop=160;
    const rect = el.getBoundingClientRect();
    const corner = el.querySelector('th').getBoundingClientRect();
    const data = el.querySelector('tbody td').getBoundingClientRect();
    return el.scrollLeft>0 && el.scrollTop>0 && Math.abs(rect.left-corner.left)<2 &&
      Math.abs(rect.top-corner.top)<2 && corner.width+data.width<=el.clientWidth+1;
  }), 'one full value remains readable beside the metric');
});

ui("tracker search matches role names and displayed role abbreviations", async page => {
  for(const [query,role] of [['healer','Healer'],['HLR','Healer'],['tank','Tank'],['TNK','Tank'],['dps','DPS']]){
    await page.locator('#search').fill(query);
    const expected=payload().specs.filter(s=>s.role===role).length;
    // The hash is written after the debounced render, so even two aliases with
    // identical results must each finish rendering before the next query.
    await page.waitForFunction(({query,expected})=>new URLSearchParams(location.hash.slice(1)).get('q')===query
      && document.querySelectorAll('.row').length===expected, {query,expected});
    const roles = await page.locator('.row .rolecell').evaluateAll(elements=>elements.map(el=>el.title));
    assert.equal(roles.length, expected, query);
    assert.ok(roles.every(value=>value===role), query);
  }
});

/* What players type, and exactly which specs it finds (2026-12-25). Before, the first block found
   nothing, or for "demo" every Demon Hunter as well. The second worked and must go on finding the same. Read in all three boxes. */
const DK = "Death Knight", DH = "Demon Hunter";
const SHORT_NAMES = {
  dk: [`Blood ${DK}`, `Frost ${DK}`, `Unholy ${DK}`], bdk: [`Blood ${DK}`], fdk: [`Frost ${DK}`], udk: [`Unholy ${DK}`], uhdk: [`Unholy ${DK}`],
  dh: [`Havoc ${DH}`, `Vengeance ${DH}`, `Devourer ${DH}`], hdh: [`Havoc ${DH}`], vdh: [`Vengeance ${DH}`],
  bm: ["Beast Mastery Hunter", "Brewmaster Monk"], mm: ["Marksmanship Hunter"], sv: ["Survival Hunter"], mw: ["Mistweaver Monk"], ww: ["Windwalker Monk"],
  pally: ["Holy Paladin", "Protection Paladin", "Retribution Paladin"], hpal: ["Holy Paladin"], hpally: ["Holy Paladin"], ppal: ["Protection Paladin"],
  ppally: ["Protection Paladin"], rpal: ["Retribution Paladin"], rpally: ["Retribution Paladin"],
  sp: ["Shadow Priest"], spriest: ["Shadow Priest"], hpriest: ["Holy Priest"],
  shammy: ["Elemental Shaman", "Enhancement Shaman", "Restoration Shaman"], rsham: ["Restoration Shaman"],
  rdruid: ["Restoration Druid"], boomkin: ["Balance Druid"], boomy: ["Balance Druid"], demo: ["Demonology Warlock"], destro: ["Destruction Warlock"],
  tanks: "Tank", healers: "Healer", heals: "Healer",
  "frost dk": [`Frost ${DK}`], "DK frost": [`Frost ${DK}`], "bm hunter": ["Beast Mastery Hunter"], "bm monk": ["Brewmaster Monk"], "sp priest": ["Shadow Priest"],
  "pally tanks": ["Protection Paladin"], "dh tank": [`Vengeance ${DH}`], "dk mage": []
};
const WORKED_BEFORE = {
  ret: ["Retribution Paladin"], disc: ["Discipline Priest"], sub: ["Subtlety Rogue"], resto: ["Restoration Druid", "Restoration Shaman"],
  ele: ["Elemental Shaman"], hlr: "Healer", tnk: "Tank", tank: "Tank", healer: "Healer", dps: "DPS", brew: ["Brewmaster Monk"],
  lock: ["Affliction Warlock", "Demonology Warlock", "Destruction Warlock"], aff: ["Affliction Warlock"], "havoc demo": [`Havoc ${DH}`], "demo warlock": ["Demonology Warlock"],
  "holy pal": ["Holy Paladin"], "death knight blood": [`Blood ${DK}`], "demon hunter": [`Havoc ${DH}`, `Vengeance ${DH}`, `Devourer ${DH}`],
  arms: ["Arms Warrior"], prot: ["Protection Paladin", "Protection Warrior"], constructor: [], zzz: []
};
ui("every short name finds exactly its specs in the search, the Ladder and Compare all", async page => {
  const roster = payload().specs.map(s => ({ name: `${s.spec} ${s.class}`, role: s.role }));
  const table = { ...SHORT_NAMES, ...WORKED_BEFORE };
  const want = Object.fromEntries(Object.entries(table).map(([query, specs]) =>
    [query, (typeof specs === "string" ? roster.filter(s => s.role === specs).map(s => s.name) : specs).slice().sort()]));
  for (const name of Object.values(want).flat()) assert.ok(roster.some(s => s.name === name), `${name} is on the roster`);
  // Each box is driven by its own input event. Enter makes the page's search draw at once.
  const search = (box, rows) => page.evaluate(({ queries, box, rows }) => {
    const found = {};
    for (const query of queries) {
      const input = document.querySelector(box);
      input.value = query;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      found[query] = [...document.querySelectorAll(rows)].map(({ dataset: d }) =>
        d.idx ? `${SPECS[d.idx].spec} ${SPECS[d.idx].class}` : `${d.spec} ${d.cls}`).sort();
    }
    return found;
  }, { queries: Object.keys(want), box, rows });

  assert.deepEqual(await search("#search", "#matrix .row.clickable"), want, "the page's search");
  await page.evaluate(() => { document.getElementById("search").value = ""; state.q = ""; render(); });

  await page.locator("#allbtn").click();
  assert.deepEqual(await search("#all-q", "#all-ov tr[data-spec]"), want, "Compare all");
  await page.keyboard.press("Escape");

  // The Ladder draws one role at a time and marks what it finds, among the specs that have a bar.
  await page.locator("#ladderbtn").click();
  for (const role of ["DPS", "Tank", "Healer"]) {
    await page.locator(`#ladder-role button[data-lr="${role}"]`).click();
    const drawn = await page.locator(".ladderrow").evaluateAll(rows => rows.map(g => `${g.dataset.spec} ${g.dataset.cls}`));
    assert.deepEqual(await search("#ladder-search", ".ladderrow.hit"),
      Object.fromEntries(Object.entries(want).map(([query, names]) => [query, names.filter(name => drawn.includes(name))])), `the Ladder, ${role}`);
  }
});

ui("NEW opens the exact visible take with stable same-date selection and keyboard focus", async page => {
  await page.locator('#reduce-motion').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#reduce-motion').isChecked(),true);
  const expected=await page.evaluate(()=>{
    Date.now=()=>Date.parse('2030-01-15T12:00:00Z');
    PHASE.ptr={label:'Test PTR',marker:'test-ptr'}; PHASE.ptrSunset=false; state.era='ptr';
    const s=SPECS[0]; s.buildChanges=[];
    const base={class:s.class,spec:s.spec,creator:'Fixture creator',date:'2030-01-15',patchContext:'test-ptr',sentiment:'neutral'};
    CREATOR_TAKES.push(
      {...base,date:'2030-01-14',url:'https://example.com/older',claim:'Older visible take'},
      {...base,url:'https://example.com/z',claim:'Same-date second source'},
      {...base,url:'https://example.com/a',claim:'Exact fresh source claim'},
      {...base,date:'2030-01-16',url:'https://example.com/live',patchContext:'live',claim:'Newer but hidden live take'},
      {...base,date:'2030-01-16',url:'https://example.com/superseded',superseded:true,claim:'Superseded take'});
    // A raw feed mention with no scoped lines has no item in this drawer.
    PTR_BUILDS.builds.push({date:'2030-01-16',specsAffected:[`${s.spec} ${s.class}`],highlights:[]});
    const first=newInfoFor(s);
    CREATOR_TAKES.reverse();
    const reordered=newInfoFor(s);
    render();
    return {index:0,key:first.key,reorderedKey:reordered.key,date:reordered.date,target:reordered.targetId};
  });
  assert.equal(expected.key,expected.reorderedKey,'same-date selection follows citation/content identity, not feed order');
  assert.equal(expected.date,'2030-01-15','use the visible source date, not the newer hidden or superseded item');
  const row=page.locator(`.row[data-idx="${expected.index}"]`), badge=row.locator('button.newbadge');
  assert.equal(await badge.getAttribute('data-fresh-target'),expected.target);
  await badge.focus();
  await page.keyboard.press('Enter');
  const target=page.locator(`#${expected.target}`);
  assert.equal(await page.evaluate(()=>document.activeElement.id),expected.target);
  assert.equal(await target.isVisible(),true);
  assert.ok((await target.innerText()).includes('Exact fresh source claim'));
  assert.equal(await target.locator('a').getAttribute('href'),'https://example.com/a');
  assert.ok((await target.locator('a').innerText()).includes(expected.date));

  // An already-open row may contain more than one closed disclosure around its
  // destination. NEW must open every ancestor and never act as a row toggle.
  await target.evaluate(el=>{
    const outer=el.closest('details');
    const nested=document.createElement('details');
    const summary=document.createElement('summary'); summary.textContent='Nested source details';
    nested.append(summary); el.before(nested); nested.append(el);
    outer.open=false;
  });
  await badge.focus();
  await page.keyboard.press('Space');
  assert.equal(await page.evaluate(()=>document.activeElement.id),expected.target);
  assert.equal(await row.locator('.spec-txt').getAttribute('aria-expanded'),'true');
  const visibility=await target.evaluate(el=>{
    const folds=[]; for(let p=el.parentElement;p;p=p.parentElement) if(p.matches('details')) folds.push(p.open);
    const box=el.getBoundingClientRect();
    return {folds,inView:box.top>=0 && box.bottom<=innerHeight};
  });
  assert.ok(visibility.folds.length>=2 && visibility.folds.every(Boolean));
  assert.equal(visibility.inView,true,'the actual fresh item is scrolled into view');
  await page.setViewportSize({width:390,height:844});
  await badge.click();
  assert.equal(await target.isVisible(),true);
  assert.equal(await page.evaluate(()=>document.activeElement.id),expected.target);
  assert.equal(await row.locator('.spec-txt').getAttribute('aria-expanded'),'true','pointer activation also preserves the open row');
});

ui("NEW targets each scoped tuning kind and preserves its exact citation and lines", async page => {
  await page.locator('#reduce-motion').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#reduce-motion').isChecked(),true);
  for(const kind of ['hotfix','patch-notes','build']){
    const expected=await page.evaluate(kind=>{
      Date.now=()=>Date.parse('2030-01-15T12:00:00Z');
      PHASE.ptr=null; state.era='live';
      const s=SPECS[0];
      const lines=[{text:`Exact ${kind} change`,classWide:false},{text:'Applicable class-wide change',classWide:true},
        ...(kind==='build'?Array.from({length:60},(_,i)=>({text:`Additional development change ${i}: preserve this source line while keeping the dated heading visible.`,classWide:false})):[])];
      s.buildChanges=[
        {kind,date:'2030-01-14',forumUrl:'https://example.com/older',lines:[{text:'Older scoped change',classWide:false}]},
        {kind,date:'2030-01-15',forumUrl:`https://example.com/${kind}/a`,forumPostNumber:12,
          lines},
        {kind,date:'2030-01-15',forumUrl:`https://example.com/${kind}/z`,lines:[{text:'Same-date other post',classWide:false}]}];
      const first=newInfoFor(s);
      s.buildChanges.reverse();
      const selected=newInfoFor(s);
      render();
      return {target:selected.targetId,key:first.key,reorderedKey:selected.key,date:selected.date,
        lines:lines.map(line=>(line.classWide?'class-wide':'')+line.text)};
    },kind);
    assert.equal(expected.key,expected.reorderedKey);
    const row=page.locator('.row[data-idx="0"]');
    await row.locator('button.newbadge').click();
    const target=page.locator(`#${expected.target}`);
    assert.equal(await page.evaluate(()=>document.activeElement.id),expected.target);
    assert.equal(await target.isVisible(),true);
    assert.equal(await target.locator('a').getAttribute('href'),`https://example.com/${kind}/a`);
    assert.ok((await target.getAttribute('aria-label')).includes(expected.date));
    assert.deepEqual(await target.locator('li').allTextContents(),expected.lines);
    assert.equal(await target.locator('li.cw').count(),1);
    const position=await target.evaluate(el=>{
      const heading=el.querySelector('.d-h').getBoundingClientRect();
      const obstruction=Math.max(0,...['.controls','.head'].map(selector=>document.querySelector(selector)?.getBoundingClientRect().bottom||0));
      return {headingVisible:heading.top>=obstruction && heading.bottom<=innerHeight,tallerThanViewport:el.getBoundingClientRect().height>innerHeight};
    });
    assert.equal(position.headingVisible,true,'the exact entry heading stays below sticky controls after the jump');
    if(kind==='build') assert.equal(position.tallerThanViewport,true,'exercise an official entry taller than the viewport');
  }
});

ui("NEW requires a visible scoped item within the unchanged freshness window", async page => {
  const seen=await page.evaluate(()=>{
    Date.now=()=>Date.parse('2030-01-15T12:00:00Z');
    PHASE.ptr={label:'Test PTR',marker:'test-ptr'}; PHASE.ptrSunset=false; state.era='ptr';
    const s=SPECS[0]; s.buildChanges=[];
    const base={class:s.class,spec:s.spec,creator:'Fixture',url:'https://example.com/source',claim:'Fixture claim',patchContext:'test-ptr'};
    CREATOR_TAKES.push({...base,date:'2030-01-11'}, {...base,date:'2030-01-18'},
      {...base,date:'2030-01-15',superseded:true}, {...base,date:'2030-01-15',patchContext:'live'});
    PTR_BUILDS.builds.push({date:'2030-01-15',specsAffected:[`${s.spec} ${s.class}`,`${s.class} (hero talents)`],highlights:[]});
    const missing=newInfoFor(s);
    s.buildChanges=[{kind:'build',date:'2030-01-15',lines:[]}];
    const empty=newInfoFor(s);
    /* The live-only view shows the live take the PTR view hid, so the badge finds it there
       (audit 2026-10-04 F76: the badge reads what the view's drawer shows, and no longer
       goes blank in the live-only view while a cycle is open). */
    state.era='live';
    const live=newInfoFor(s);
    const liveBadge=newBadgeHTML(s);
    return {missing,empty,live:live&&{label:live.label,date:live.date},liveBadge:liveBadge.includes('Fixture take · 2030-01-15'),window:NEW_WINDOW_DAYS};
  });
  assert.deepEqual(seen,{missing:null,empty:null,live:{label:'Fixture take',date:'2030-01-15'},liveBadge:true,window:3});
});

ui("supporting labels and comparison names meet small-text contrast", async page => {
  const contrast = selector => page.locator(selector).evaluateAll(elements=>{
    const rgba = color=>color.match(/[\d.]+/g).map(Number);
    const luminance = rgb=>rgb.slice(0,3).map(c=>c/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4)
      .reduce((sum,c,i)=>sum+c*[0.2126,0.7152,0.0722][i],0);
    return elements.filter(el=>el.textContent.trim()).map(el=>{
      let opacity=0, background=[0,0,0];
      for(let parent=el;parent && opacity<1;parent=parent.parentElement){
        const color=rgba(getComputedStyle(parent).backgroundColor), alpha=color[3]??1;
        background=background.map((c,i)=>c+(1-opacity)*alpha*color[i]);
        opacity+=(1-opacity)*alpha;
      }
      background=background.map(c=>c+(1-opacity)*255);
      const color=rgba(getComputedStyle(el).color), alpha=color[3]??1;
      const foreground=color.slice(0,3).map((c,i)=>alpha*c+(1-alpha)*background[i]);
      const light=luminance(foreground), dark=luminance(background);
      return {text:el.textContent.trim().slice(0,80),ratio:(Math.max(light,dark)+0.05)/(Math.min(light,dark)+0.05)};
    });
  });
  assert.equal(await page.locator(".rolecell:visible").count(), 0, "role headings already name each row’s role");
  await page.locator('#groupseg [data-g="rank"]').click();
  assert.equal(await page.locator(".row .rolecell:visible").count(), payload().specs.length);
  await page.locator('.row .spec-txt').first().click();
  const main = await contrast('.rank, .row .rolecell, .row .sl, .row .avn, .hqual, .sc small, .sc a, .dfold-full');
  assert.ok(main.length>=payload().specs.length*2, "main roster rank and role labels are covered");
  assert.deepEqual(main.filter(row=>row.ratio<4.5), [], 'main supporting text has at least 4.5:1 contrast');
  if (payload().meta.phases.ptr || payload().meta.frozenForecast) {
    await pickSource(page, "projection");
    const labels = await contrast(".row .conf, .row .nowl, .fcmove, .others");
    await page.locator('#groupseg [data-g="role"]').click();
    labels.push(...await contrast(".groupconf, .gplace, .row .conf"));
    assert.deepEqual(labels.filter(row => row.ratio < 4.5), [], "the live grades and the confidence are readable");
    await page.locator('#groupseg [data-g="rank"]').click();
    await pickSource(page, "consensus");
  }
  await page.locator('#allbtn').click();
  const all = await contrast('.all-spec');
  assert.equal(all.length, payload().specs.length);
  assert.deepEqual(all.filter(row=>row.ratio<4.5), [], 'every class name in Compare all is readable');
  await page.locator('#all-close').click();
  await page.evaluate(()=>{
    COMPARE.clear();
    for(const cls of ['Death Knight','Demon Hunter','Shaman']){
      const spec=SPECS.find(s=>s.class===cls);
      COMPARE.add(`${spec.class}|${spec.spec}`);
    }
    openCompare();
  });
  const comparison = await contrast('.cmp-table thead th:not(:first-child)');
  assert.equal(comparison.length, 3);
  assert.deepEqual(comparison.filter(row=>row.ratio<4.5), [], 'side-by-side class names meet the same contrast floor');
});

/* Audit 2026-12-23. "Overall 62" on a spec rated in one bracket was that bracket's own score. */
ui("an Overall that rests on one bracket says which, in the row and in its spoken name", async page => {
  const fixtures = await page.evaluate(() => {
    const grade = { tier: "B", score: 62, diverges: false, perSource: [] };
    const cases = [["raid"], ["mplus"], ["raid", "mplus"], []];
    const names = cases.map((rated, i) => {
      SPECS[i].consensus = { raid: null, mplus: null, ...Object.fromEntries(rated.map(b => [b, grade])) };
      return `${SPECS[i].spec} ${SPECS[i].class}`;
    });
    render();
    return names;
  });
  for (const width of [1440, 900, 375]) {
    await page.setViewportSize({ width, height: 900 });
    const rows = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".row")].map(row => {
      const s = SPECS[Number(row.dataset.idx)], cell = row.querySelector(".ovcell"), note = cell.querySelector(".ovonly");
      const inside = !note || (() => { const a = note.getBoundingClientRect(), b = row.getBoundingClientRect(); return a.width > 0 && a.left >= b.left && a.right <= b.right && a.bottom <= b.bottom; })();
      return [`${s.spec} ${s.class}`, { shows: cell.innerText.replace(/\s+/g, " ").trim(), inside, says: row.querySelector(".spec-txt").getAttribute("aria-label"),
        rated: [...row.querySelectorAll(".tier")].map(t => t.textContent.trim() !== "—") }];
    })));
    // A phone card has no column heading, so the number names itself.
    assert.deepEqual(fixtures.map(name => rows[name].shows), ["62 Raid only", "62 M+ only", "62", "—"].map(x => width < 760 ? `Overall ${x}` : x), `${width}px`);
    assert.deepEqual(fixtures.map(name => rows[name].says.match(/Overall ([^.]+)\./)[1]), ["62, raid only", "62, Mythic+ only", "62", "unrated"]);
    for (const [name, row] of Object.entries(rows)) {
      const [raid, mplus] = row.rated;
      assert.equal(/only$/.test(row.shows), raid !== mplus, `${width}px ${name}: "${row.shows}"`);
      assert.ok(row.inside, `${width}px ${name}: the words fit in the row`);
    }
  }
});

ui("fractional consensus presentation explains a rounded boundary without changing scores", async page => {
  const shown = await page.evaluate(()=>{
    const s = SPECS[0];
    s.consensus.mplus = { tier:"B", score:58, diverges:false,
      perSource:[{score:57,label:"First",tier:"B"},{score:58,label:"Second",tier:"A"}] };
    state.source = "consensus";
    const r = ratingFor(s, "mplus");
    const result = {tier:r.tier,score:r.score,html:tierEl(r,null)};
    COMPARE.clear();
    COMPARE.add(`${s.class}|${s.spec}`);
    COMPARE.add(`${SPECS[1].class}|${SPECS[1].spec}`);
    openCompare();
    return {...result,compare:document.getElementById('cmp-ov').innerText};
  });
  assert.equal(shown.tier, "B");
  assert.equal(shown.score, 58, "calculation and ordering remain unchanged");
  assert.match(shown.html, /57\.5\/100/);
  assert.match(shown.compare, /57\.5\/100/);
});

ui("a settled forecast report is reachable and separate from today's comparison", async page => {
  const report = payload().meta.forecastReport;
  if(!report){
    assert.equal(await page.locator('#forecast-grade').isVisible(), false);
    return;
  }
  const chip = page.locator('#forecast-grade');
  assert.equal(await chip.isVisible(), true);
  /* The chip stays up while the next cycle is open (owner decision 2026-12-04), beside that
     cycle's LIVE forecast column, so it names the forecast it grades: the patch read off the
     frozen artifact, never "Forecast" alone. It must never name the open cycle's patch. */
  assert.ok(report.forecastPatch, "the summary names the graded forecast's patch");
  assert.ok((await chip.innerText()).includes(`${report.forecastPatch} forecast: ${report.scorecard.right} of ${report.scorecard.total} right`),
    `chip names the graded patch: ${await chip.innerText()}`);
  const cyclePatch = await page.evaluate(() => PHASE.ptr ? String(PHASE.ptr.label ?? PHASE.ptr.marker ?? '').replace(/\s+PTR$/i, '') : null);
  if(cyclePatch != null) assert.notEqual(report.forecastPatch, cyclePatch, 'the open cycle is not the graded forecast');
  assert.match(await chip.innerText(), /Main-letter match/);
  assert.doesNotMatch(await chip.innerText(), /% exact/);
  assert.ok((await chip.innerText()).includes(report.actualDate));
  assert.equal(await chip.locator('a').getAttribute('href'), 'forecast-report.html');
  assert.ok(!(await page.locator('#movers').innerText()).includes('not yet a grade'));
  await chip.locator('a').click();
  await page.waitForLoadState('domcontentloaded');
  const text = await page.locator('body').innerText();
  assert.ok(text.includes(report.actualDate));
  // The banner summarises the LATEST settled checkpoint (`settleDays`) while the report lists every
  // checkpoint in order, so once +28 settles `.result.first()` is the +14 count, not the banner's.
  // Read the section the banner actually points at (surfaced 2026-09-15, launch +28).
  const settled = page.locator(`section.checkpoint-summary:has(#checkpoint-${report.settleDays})`);
  assert.ok((await settled.locator('.result').innerText()).includes(`${report.scorecard.right} of ${report.scorecard.total} right`),
    'the report uses the same matching rule and count as its entry banner');
  assert.equal(await settled.locator('.baseline').isVisible(), true);
  assert.match(await settled.locator('.baseline').innerText(), /Keeping the old tiers: \d+ of \d+ right/);
  assert.equal(await page.locator('script').count(), 0);
});

ui("retained rating disclosure names each older contributor and its share without changing consensus", async page => {
  /* render.mjs retainedRatings measures the entries, and its unit tests own the arithmetic.
     This checks that the page states every entry, and that each claim agrees with the cells
     and the phase the page itself ships (audit 2026-10-04, F13). */
  const expected = payload().meta.retainedRatings;
  assert.ok(Array.isArray(expected), 'the payload carries meta.retainedRatings');
  const live = await page.evaluate(entries => ({ latest: META.latestSnapshot, since: PHASE.liveSince,
    cells: entries.map(e => Object.fromEntries(Object.keys(e.brackets).map(b => [b, SPECS.filter(s =>
      (s.consensus?.[b]?.perSource ?? []).some(p => p.source === e.source && p.lane !== 'frozen')).length]))) }), expected);
  const details = page.locator('#source-details');
  assert.equal(await page.locator('#retained-ratings').isVisible(), false);
  if(!expected.length) return;
  const summary = details.locator(':scope > summary');
  assert.ok(await summary.isVisible(), "the source warning stays above the grid");
  assert.match(await summary.innerText(), /behind|Older ratings|no longer refreshed/);
  await summary.press("Enter");
  assert.equal(await page.locator('#retained-ratings').isVisible(), true);
  const text = await page.locator('#retained-ratings').innerText();
  assert.match(text, /^Older ratings still in the consensus: /);
  expected.forEach((e, i) => {
    assert.ok(text.includes(e.name), `${e.name} is named`);
    // Several dates are printed as one span, "first to last", so only its two ends are in the text.
    for(const d of [e.dates[0], e.dates.at(-1)]) assert.ok(text.includes(d), `${e.name}: ${d} is stated`);
    for(const d of e.dates) assert.ok(d < (e.kind === 'published' ? live.since : live.latest), `${e.name}: ${d} predates its cutoff`);
    for(const [b, x] of Object.entries(e.brackets)){
      assert.ok(text.includes(`${Math.round(x.minShare*100)}%`), `${e.name} ${b}: its share is stated`);
      assert.ok(x.cells <= live.cells[i][b], `${e.name} ${b}: every cell it counts still averages it in`);
    }
  });
});

for (const fresh of [false, true]) test(`the phone opening screen includes a complete spec card with visible scoring and source context${fresh ? ' and a NEW badge' : ''}`, skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, hasTouch: true,
    ...(ENGINE !== "firefox" ? { isMobile: true } : {}) });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted);
    await page.evaluate(() => document.fonts.ready);
    // Always exercise the conditional 44px NEW button, regardless of today's
    // source dates. Its legitimate wrapping used to fail an arbitrary 140px cap.
    if (fresh) await page.evaluate(() => {
      Date.now = () => Date.parse('2030-01-15T12:00:00Z');
      PHASE.ptr = null; state.era = 'live';
      const s = SPECS[Number(document.querySelector('.row').dataset.idx)];
      s.buildChanges = [{ kind: 'hotfix', date: '2030-01-15', forumUrl: 'https://example.com/phone-fixture',
        lines: [{ text: 'Fresh scoped phone layout fixture', classWide: false }] }];
      render();
    });
    const note = await page.locator('.score-note').innerText();
    assert.match(note, /Average is the mean of the \d+ lists beside it, out of 100/);
    assert.match(note, /S from 88 up/);
    assert.match(note, /within role/);
    assert.equal(await page.locator('.score-note #count').isVisible(), true);
    assert.equal(await page.locator('.score-note #notestamp').isVisible(), true);
    if (payload().listScenario) {
      assert.equal(await page.locator('#source-details').evaluate(el => el.open), false);
      assert.equal(await page.locator('#list-summary').isVisible(), true);
      const changes = await page.locator('.grade-diffs li').count();
      assert.match(await page.locator('#list-summary').innerText(), /outdated: .*still counts?\./);
      assert.ok((await page.locator('#list-effect').innerText()).includes(`changes ${changes} grade`), 'beside the switch that does it');
    }
    assert.ok(note.includes(payload().meta.latestSnapshot), 'the snapshot remains visible with phone controls closed');
    const row = page.locator('.row').first();
    const box = await row.boundingBox();
    assert.ok(box.y + box.height <= 812, 'at least one whole card is visible without scrolling');
    const closedRail = await row.locator('.idcell').boundingBox();
    const headerBottom = await row.evaluate(el => Math.max(...[...el.children]
      .filter(child => !child.matches('.idcell,.drawer') && child.getBoundingClientRect().height > 0)
      .map(child => child.getBoundingClientRect().bottom)));
    assert.ok(Math.abs(closedRail.y + closedRail.height - headerBottom) <= 1,
      'the star rail spans the complete card header without stretching a single line');
    assert.ok((await row.locator('.starbtn').boundingBox()).height >= 44, 'the star retains its touch target');
    if (fresh) assert.ok((await row.locator('button.newbadge').boundingBox()).height >= 44,
      'the fresh-information button is present with its complete touch target');
    assert.equal(await page.getByRole('button', { name: 'Ladder', exact: true }).isVisible(), true);
    assert.equal(await page.getByRole('button', { name: 'Compare all', exact: true }).isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
    // Opening the drawer must not make the star rail span the expanded content.
    await row.locator('.clscell').click();
    const rail = await row.locator('.idcell').boundingBox();
    const drawer = await row.locator('.drawer').boundingBox();
    assert.equal(await row.locator('.spec-txt').getAttribute('aria-expanded'), 'true');
    assert.ok(Math.abs(rail.height - closedRail.height) <= 1, 'opening the drawer does not expand the star rail');
    assert.ok(rail.y + rail.height <= drawer.y + 1, 'the rail ends before the expanded drawer');
  } finally { await page.close(); }
});

ui("source registry keeps credits and page dates distinct in a contained layout", async page => {
  assert.equal(await page.locator("main footer").count(), 0);
  assert.equal(await page.getByRole("region",{name:"Ranking filters and display options"}).count(), 1);
  const links = page.locator(".creditlist a");
  assert.ok(await links.evaluateAll(nodes=>nodes.length && nodes.every(a=>{
    const r = a.getBoundingClientRect();
    return r.width >= 24 && r.height >= 24 && getComputedStyle(a).textDecorationLine.includes("underline");
  })), "desktop credit links are identifiable and large enough");
  const sources = payload().sources.filter(s=>Array.isArray(s.pages));
  assert.equal(await page.locator('#srclist .srcfold').count(), sources.length);
  const dh = payload().dataHealth;
  const today = await page.evaluate(() => new Date().toISOString().slice(0,10));
  const ref = dh.latest > today ? dh.latest : today;
  for (const source of sources) {
    const fold = page.locator(`.srcfold[data-source="${source.id}"]`);
    const summary = fold.locator('summary');
    assert.equal(await summary.locator('.srccredit').count(), 0, 'credits do not crowd the summary date');
    const snapshots = source.pages.map(p=>p.snapshot).filter(Boolean).sort();
    // Dated by the newest data held, not the registry pages alone: a metric feed refreshes
    // its numbers without re-stamping them (2026-11-02: Murlok read 09-17 holding 11-01 data).
    const community = payload().community ?? {};
    const numbers = source.kind === 'community'
      ? [...(community.classes ?? []).flatMap(c => (c.creators ?? []).flatMap(x => [x.verifiedDate, x.discordMark?.verifiedDate])),
          ...(community.generalCreators ?? []).map(x => x.verifiedDate)].filter(Boolean).sort().at(-1)
      : dh.all.filter(s=>s.source===source.id && s.kind!=='tier-list').map(s=>s.asOf).sort().at(-1);
    const latest = [snapshots.at(-1), numbers].filter(Boolean).sort().at(-1);
    if (latest) {
      assert.equal(await summary.locator('time').getAttribute('datetime'), latest);
      assert.match(await summary.innerText(), /Latest data/);
      // Gold only past the banner's own limit, never merely for missing the latest capture day.
      const limit = source.kind === 'tier-list' ? dh.tierStaleDays : dh.staleDays;
      const behind = Math.round((Date.parse(ref) - Date.parse(latest)) / 86400000);
      assert.equal(await summary.locator('.when.stale').count(), Number(behind > limit),
        `${source.id} is gold only when its newest data is over ${limit} days old (${behind})`);
    } else assert.equal(await summary.locator('time').count(), 0, 'undated tools do not gain a date');
    if (new Set(snapshots).size > 1) assert.match(await summary.innerText(), /mixed dates/);
    if (source.author) assert.equal(await fold.locator('.srccredit').textContent(), source.author);
    const rows = fold.locator('.srcpages > .srcitem');
    if(!await fold.evaluate(el => el.open)) {
      assert.equal(await rows.count(), 0, "a closed publisher defers its page list");
      await fold.evaluate(el => new Promise(resolve => {
        el.addEventListener("toggle", () => resolve(), { once:true });
        el.open = true;
      }));
    }
    assert.equal(await rows.count(), source.pages.length);
    for (const [index, sourcePage] of source.pages.entries()) {
      const row = rows.nth(index);
      assert.equal(await row.locator('time').count(), Number(!!sourcePage.snapshot)+Number(!!sourcePage.published));
      for (const [key, label] of [['snapshot','Snapshot'], ['published','Page updated']]) {
        if (!sourcePage[key]) continue;
        const date = row.locator(`time[datetime="${sourcePage[key]}"]`).first();
        assert.equal(await date.textContent(), sourcePage[key]);
        assert.ok((await row.locator('.srcpage-dates').textContent()).includes(label));
      }
      if (!sourcePage.snapshot && source.kind !== 'reference') assert.match(await row.textContent(), /Not recorded/);
    }
  }
  for (const width of [1440, 900, 720, 375, 320]) {
    await page.setViewportSize({width,height:900});
    await page.locator('#srclist .srcfold').evaluateAll(els=>els.forEach(el=>{el.open=true;}));
    const layout = await page.locator('#srclist').evaluate(root=>{
      const bounds = root.getBoundingClientRect();
      const dates = [...root.querySelectorAll('time')].map(el=>{
        const box=el.getBoundingClientRect();
        const range=document.createRange();range.selectNodeContents(el);
        return {left:box.left,right:box.right,lines:range.getClientRects().length};
      });
      const headings=[...root.querySelectorAll('.srcfold > summary')].map(el=>{
        const name=el.querySelector('.srcname').getBoundingClientRect();
        const date=el.querySelector('.when').getBoundingClientRect();
        return {nameRight:name.right,dateLeft:date.left};
      });
      return {left:bounds.left,right:bounds.right,dates,headings};
    });
    assert.ok(layout.dates.every(date=>date.lines===1), `dates stay on one line at ${width}px`);
    assert.ok(layout.dates.every(date=>date.left>=layout.left-1 && date.right<=layout.right+1), `dates stay inside the source column at ${width}px`);
    assert.ok(layout.headings.every(row=>row.nameRight<=row.dateLeft), `names and dates never overlap at ${width}px`);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth), width);
  }
});

ui("official previews keep their attribution and not-live label in mobile spec drawers", async (page, t) => {
  const notes = payload().officialNotes?.previews ?? [];
  // A notes lane may legitimately be empty between previews; that is a skip, not a pass (2026-10-04 audit, F71).
  if (!notes.length) { t.skip("the official-notes preview lane is empty"); return; }
  await page.setViewportSize({ width: 390, height: 844 });
  const footer = await page.locator('#officialnotes').innerText();
  assert.match(footer, /PTR preview — not live/i);
  for (const note of notes) {
    const [cls, spec] = note.specKey.split('|');
    const index = payload().specs.findIndex(s => s.class === cls && s.spec === spec);
    const row = page.locator(`.row[data-idx="${index}"]`);
    // Use the full roster and leave earlier drawers open: their layout must not
    // move a later spec's hit target between pointer-down and pointer-up.
    // A spec can carry previews from more than one official post (the 12.1.5
    // thread's post 1 and post 4 both touch Devourer and Protection Warrior), so
    // a row may be visited twice: the row and fold clicks TOGGLE, and a second
    // click would close what the first opened. Open only what is still closed.
    if (!(await row.evaluate(el => el.classList.contains('open')))) {
      await row.locator('.spec-txt').scrollIntoViewIfNeeded();
      await row.locator('.spec-txt').click();
    }
    await page.waitForFunction(index => {
      const row = document.querySelector(`.row[data-idx="${index}"]`);
      return row?.classList.contains('open') && !row.classList.contains('motion-enter')
        && row.querySelector('.drawer').style.maxHeight === 'none';
    }, index, { timeout: 5000 });
    const fold = row.locator('details.dfold').filter({ has: page.locator('.preview-notes') });
    if (!(await fold.evaluate(el => el.open))) {
      await fold.locator('summary').scrollIntoViewIfNeeded();
      await fold.locator('summary').click();
    }
    assert.match(await fold.locator('summary').innerText(), /PTR preview.*not live/is);
    const preview = row.locator('.preview-notes');
    await preview.waitFor({ state: 'visible', timeout: 5000 });
    assert.ok(await preview.isVisible(), `${note.specKey} has a visible preview`);
    const text = await preview.innerText();
    assert.ok(text.includes(note.summary) && text.includes(note.date));
    // Match the anchor by href rather than taking the first one: with two posts
    // previewing the same spec, the first link belongs to the other post.
    assert.ok(await preview.locator(`a[href="${note.url}"]`).count() >= 1, `${note.specKey} links its source post ${note.url}`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  }
});

/* Build-feed lanes follow REALM, not kind (2026-09-26, 12.1.5 plan step 4). Kind describes
   the citation, so placing by it filed the 07-16 PTR hotfix round under the live heading and
   the 08-15 live "Class Tuning Incoming" post under "PTR development notes". Real data, real
   drawer: both entries are located by their own fresh-item id and must sit under the right
   lane heading. Appended at the end, like every invariant added since the NEW-badge pair. */
ui("build-feed lanes: the 07-16 PTR hotfix sits in the PTR lane and the 08-15 live tuning post in the live lane", async (page, t) => {
  const data = payload();
  const phases = data.meta.phases;
  const seasonName = `Season ${(phases.seasonOrder ?? []).indexOf(phases.liveSeason) + 1}`;
  const has = (s, date, kind) => (s.buildChanges ?? []).findIndex(b => b.date === date && (b.kind ?? "build") === kind);
  const index = data.specs.findIndex(s => has(s, "2026-07-16", "hotfix") >= 0 && has(s, "2026-08-15", "build") >= 0);
  /* With a cycle open the drawer's PTR lane holds that cycle's builds only (2026-12-01,
     audit F8), so the 12.1 PTR hotfix round this invariant is named for is in no drawer and
     the cross-realm fixture does not exist. That absence is the scoping working; the
     live-only view's own invariants for an open cycle are the fixture-driven "cycle open:"
     pair at the end of this file (audit F76). */
  if (index < 0 && phases.ptr) {
    assert.ok(!data.specs.some(s => has(s, "2026-07-16", "hotfix") >= 0),
      "the closed cycle's 07-16 PTR hotfix is still in a drawer while another cycle is open");
    t.skip("a PTR cycle is open: the closed cycle's PTR builds are out of the PTR lane, so no cross-realm fixture exists");
    return;
  }
  assert.ok(index >= 0, "fixture must hold a spec carrying both the 07-16 hotfix and the 08-15 tuning post — if none exists the invariant is vacuous");
  const target = data.specs[index];
  const ptrIdx = has(target, "2026-07-16", "hotfix"), liveIdx = has(target, "2026-08-15", "build");
  assert.equal(target.buildChanges[ptrIdx].realm, "ptr", "the payload resolves the 07-16 hotfix to the PTR realm");
  assert.equal(target.buildChanges[liveIdx].realm, "live", "the payload resolves the 08-15 post to the live realm");

  // Inspect lane placement using the same drawer activation as the between-cycles check.
  await page.evaluate(index => document.querySelector(`.row[data-idx="${index}"] .spec-txt`).click(), index);
  await page.waitForFunction(index => document.querySelector(`.row[data-idx="${index}"]`)?.classList.contains("open"), index, { timeout: 5000 });
  const seen = await page.evaluate(([index, ptrIdx, liveIdx]) => {
    const s = SPECS[index];
    const laneOf = i => {
      const el = document.getElementById(freshTargetId(s, "tuning", i));
      const sec = el?.closest(".d-sec");
      return sec ? { heading: sec.querySelector(".d-h")?.textContent.trim() ?? "", live: sec.classList.contains("shipsec"),
        // the COLLAPSED accordion line, which foldDrawerColumn cuts at the first " ·"/" —"/" ("
        summary: sec.closest("details.dfold")?.querySelector(":scope > summary")?.textContent.trim() ?? "" } : null;
    };
    const drawer = document.querySelector(`.row[data-idx="${index}"] .drawer`);
    const metricHeads = [...(drawer?.querySelectorAll(".metrics > .d-h, .metrics .d-h") ?? [])]
      .map(h => h.textContent.trim()).filter(t => t.startsWith("Current numbers"));
    return { ptr: laneOf(ptrIdx), live: laneOf(liveIdx), metricHeads,
      stamp: document.getElementById("stamp-snapshot")?.textContent ?? "",
      footer: document.getElementById("officialnotes")?.textContent ?? "" };
  }, [index, ptrIdx, liveIdx]);
  assert.ok(seen.ptr, "the 07-16 hotfix entry must render in the drawer");
  assert.ok(seen.live, "the 08-15 tuning entry must render in the drawer");
  assert.match(seen.ptr.heading, /^How it got here — PTR development notes/, `07-16 PTR hotfix sits under "${seen.ptr.heading}"`);
  assert.equal(seen.ptr.live, false);
  assert.match(seen.live.heading, /^Live .* tuning/, `08-15 live tuning post sits under "${seen.live.heading}"`);
  assert.ok(seen.live.heading.startsWith(`Live ${seasonName} tuning`), `the live lane names the season: "${seen.live.heading}"`);
  assert.ok(seen.live.heading.includes("class tuning"), "the live lane's chip says it holds class tuning, not only hotfixes");
  // The collapsed summary must name every kind the lane holds. A draft of this lane joined
  // its chip with " · ", the fold cut the summary there, and 37 of 40 drawers read "Live
  // Season 2 tuning class tuning" with the hotfixes dropped (measured 2026-09-26).
  const liveKinds = new Set(target.buildChanges.filter(b => b.kind !== "patch-notes" && b.realm === "live")
    .map(b => b.kind === "hotfix" ? "hotfixes" : "class tuning"));
  assert.ok(seen.live.summary.startsWith(`Live ${seasonName} tuning`), `live lane summary: "${seen.live.summary}"`);
  for (const k of liveKinds) assert.ok(seen.live.summary.includes(k), `the collapsed live lane summary names "${k}": "${seen.live.summary}"`);
  assert.doesNotMatch(seen.live.summary, /tuning class tuning/, `the summary must not stutter: "${seen.live.summary}"`);
  // Metric headings name the live SEASON, never the patch label.
  for (const h of seen.metricHeads) assert.match(h, new RegExp(`^Current numbers · (Raid|M\\+) \\(${seasonName}\\)$`), h);
  // Masthead stamp follows the newest entry's realm.
  const latest = data.meta.latestBuildKind, realm = data.meta.latestBuildRealm;
  assert.ok(["live", "ptr"].includes(realm), "the payload states the newest feed entry's realm");
  if (latest === "hotfix") assert.match(seen.stamp, realm === "live" ? /Latest live hotfixes:/ : /Latest PTR hotfixes:/);
  else if (latest !== "patch-notes") assert.match(seen.stamp, realm === "live" ? /Latest class tuning:/ : /Latest PTR build:/);
  // The compilation-mode live thread is named for the expansion, not its patch identity field.
  const compilation = (data.officialNotes?.sources ?? []).filter(s => s.mode === "compilation");
  for (const s of compilation) {
    assert.ok(seen.footer.includes("Midnight live hotfixes"), "compilation source renders as Midnight live hotfixes");
    assert.ok(!seen.footer.includes(`${s.patch} live hotfixes`), `compilation source must not render as "${s.patch} live hotfixes"`);
  }
});

/* One "Shipped in {patch}" block per patch, newest patch first; every block but the newest
   says the newer notes supersede it. Fixture-driven (a second patch's notes cannot exist in
   real data until that patch is live), with PHASE.livePatch set the way a later patch's
   display label would be. Also pins the NEW badge's realm wording. */
ui("build-feed: two patches' notes render as ordered Shipped blocks and NEW labels by realm", async page => {
  const seen = await page.evaluate(() => {
    Date.now = () => Date.parse("2030-01-15T12:00:00Z");
    PHASE.livePatch = { label: "12.1.5" };
    // Between cycles, so its PTR build is the "How it got here" history: with a cycle open it
    // would lead as the cycle's own lane (2026-12-05).
    const savedPtr = PHASE.ptr; PHASE.ptr = null;
    const s = SPECS[0];
    const lines = t => [{ text: t, classWide: false }];
    // Older patch FIRST in the array, so the order below is the renderer's, not the feed's.
    s.buildChanges = [
      { kind: "patch-notes", patch: "12.1", date: "2026-08-06", forumUrl: "https://example.com/notes-121", lines: lines("Older patch change") },
      { kind: "build", realm: "ptr", date: "2029-12-01", forumUrl: "https://example.com/ptr", lines: lines("PTR build change") },
      { kind: "patch-notes", patch: "12.1.5", date: "2030-01-10", forumUrl: "https://example.com/notes-1215", lines: lines("Newer patch change") },
      { kind: "hotfix", realm: "live", date: "2030-01-12", wowheadUrl: "https://www.wowhead.com/news=1", lines: lines("Live hotfix change") },
    ];
    const box = document.createElement("div");
    box.innerHTML = buildChangesHTML(s);
    const secs = [...box.querySelectorAll(":scope > .d-sec")].map(sec => ({
      heading: sec.querySelector(".d-h")?.textContent.trim() ?? "",
      note: [...sec.querySelectorAll(".mnote")].map(n => n.textContent).join(" "),
      text: sec.textContent,
    }));
    const label = entries => { s.buildChanges = entries; return newInfoFor(s)?.label ?? null; };
    const one = e => [{ ...e, date: "2030-01-15", forumUrl: "https://example.com/x", lines: lines("x") }];
    const labels = {
      liveBuild: label(one({ kind: "build", realm: "live" })),
      ptrBuild: label(one({ kind: "build", realm: "ptr" })),
      liveHotfix: label(one({ kind: "hotfix", realm: "live" })),
      ptrHotfix: label(one({ kind: "hotfix", realm: "ptr" })),
      notes: label(one({ kind: "patch-notes", patch: "12.1.5" })),
      defaultBuild: label(one({ kind: "build" })),
    };
    delete PHASE.livePatch;
    PHASE.ptr = savedPtr;
    return { secs, labels };
  });
  const heads = seen.secs.map(s => s.heading);
  assert.equal(heads.length, 4, heads.join(" | "));
  assert.match(heads[0], /^Live .* tuning/);
  assert.match(heads[1], /^Shipped in 12\.1\.5\b/);
  assert.match(heads[2], /^Shipped in 12\.1\b(?!\.)/);
  assert.match(heads[3], /^How it got here — PTR development notes/);
  assert.ok(seen.secs[1].text.includes("Newer patch change") && !seen.secs[1].text.includes("Older patch change"));
  assert.ok(seen.secs[2].text.includes("Older patch change") && !seen.secs[2].text.includes("Newer patch change"));
  const SUPERSEDED = "superseded by the newer patch notes where they touch the same values";
  assert.ok(seen.secs[2].note.includes(SUPERSEDED), "the older patch's block carries the supersession note");
  assert.ok(!seen.secs[1].note.includes(SUPERSEDED), "the newest patch's block is not superseded by anything");
  assert.ok(seen.secs[3].note.includes("The outlook tally counts these lines"), "the tally wording is patch-neutral");
  assert.ok(!seen.secs.some(s => /12\.1 outlook tally/.test(s.note)));
  assert.deepEqual(seen.labels, {
    liveBuild: "live class tuning", ptrBuild: "PTR development notes",
    liveHotfix: "live hotfix", ptrHotfix: "PTR hotfix",
    notes: "official 12.1.5 patch notes", defaultBuild: "PTR development notes",
  });
});

/* The masthead stamp reads the newest entry's REALM, with the phase only as the fallback
   for a payload without one. With today's feed (a live hotfix, no PTR cycle) the realm and
   the phase fallback give the same answer, so the lanes invariant's stamp check passed with
   the realm read deleted (repair-round mutation, 2026-09-26). Driving buildStampLabel with
   the phase set AGAINST the realm is what tells the two rules apart. */
ui("the masthead stamp follows the newest feed entry's realm, not the phase", async page => {
  const seen = await page.evaluate(() => {
    const was = PHASE.ptr;
    const run = (ptr, kind, realm) => { PHASE.ptr = ptr; try { return buildStampLabel(kind, realm); } finally { PHASE.ptr = was; } };
    const cycle = { marker: "test-ptr", label: "Test PTR" };
    return {
      rendered: document.getElementById("stamp-snapshot")?.textContent ?? "",
      current: buildStampLabel(META.latestBuildKind, META.latestBuildRealm),
      // realm against the phase, both directions
      ptrHotfixBetweenCycles: run(null, "hotfix", "ptr"),
      liveTuningMidCycle: run(cycle, "build", "live"),
      liveHotfixMidCycle: run(cycle, "hotfix", "live"),
      ptrBuildBetweenCycles: run(null, "build", "ptr"),
      // the phase decides only when the payload carries no realm
      noRealmMidCycle: run(cycle, "build", null),
      noRealmBetweenCycles: run(null, "build", null),
      notes: run(cycle, "patch-notes", "live"),
    };
  });
  const data = payload();
  if (data.meta.latestPtrBuild) assert.ok(seen.rendered.includes(`${seen.current} ${data.meta.latestPtrBuild}`), `stamp: "${seen.rendered}"`);
  assert.equal(seen.ptrHotfixBetweenCycles, "Latest PTR hotfixes:");
  assert.equal(seen.liveTuningMidCycle, "Latest class tuning:");
  assert.equal(seen.liveHotfixMidCycle, "Latest live hotfixes:");
  assert.equal(seen.ptrBuildBetweenCycles, "Latest PTR build:");
  assert.equal(seen.noRealmMidCycle, "Latest PTR build:");
  assert.equal(seen.noRealmBetweenCycles, "Latest class tuning:");
  assert.equal(seen.notes, "Launch notes:");
});

/* With a cycle open, the era views place feed entries by REALM (audit 2026-10-04 F76; owner
   decision 5 of 2026-12-01, docs/122-ptr-cycle-runbook.md Phase 1 item 6). The live-only
   view used to hide the whole feed and every NEW badge during a cycle, live entries
   included, because both gates predated realm placement. Now it keeps live-realm entries
   (live tuning, live hotfixes, patch notes) and their badges and hides only PTR-realm
   entries; the Both and PTR views keep the whole feed, as before. Fixture-driven, because
   no cycle is open in real data between cycles. Two entries disagree with their kind's
   default realm on purpose (a live "build", a PTR "hotfix"), so a gate keyed on kind
   rather than on the resolved realm fails here. */
const CYCLE_FEED_NOW = "2030-01-15T12:00:00Z";
const openCycleFeedFixture = now => {
  Date.now = () => Date.parse(now);
  PHASE.ptr = { label: "Test PTR", marker: "test-ptr", since: "2030-01-01" }; PHASE.ptrSunset = false;
  const L = t => [{ text: t, classWide: false }];
  const [a, b] = SPECS;
  a.buildChanges = [
    { kind: "build", realm: "ptr", patch: "12.2", date: "2030-01-15", forumUrl: "https://example.com/ptr-build", forumPostNumber: 3, lines: L("PTR build change") },
    { kind: "hotfix", realm: "live", date: "2030-01-14", wowheadUrl: "https://www.wowhead.com/news=2", lines: L("Live hotfix change") },
    { kind: "build", realm: "live", date: "2030-01-13", forumUrl: "https://example.com/live-tuning", lines: L("Live class tuning change") },
    { kind: "hotfix", realm: "ptr", date: "2030-01-12", wowheadUrl: "https://www.wowhead.com/news=3", lines: L("PTR hotfix change") },
    { kind: "patch-notes", realm: "live", patch: "12.1.7", date: "2030-01-10", forumUrl: "https://example.com/notes-1217", lines: L("Shipped change") },
  ];
  b.buildChanges = [
    { kind: "build", realm: "ptr", patch: "12.2", date: "2030-01-15", forumUrl: "https://example.com/ptr-only", lines: L("PTR-only change") },
  ];
};
const readCycleView = era => {
  state.era = era; render();
  const [a, b] = SPECS;
  const box = document.createElement("div");
  box.innerHTML = drawerHTML(a);
  const badge = i => {
    const el = document.querySelector(`.row[data-idx="${i}"] .newbadge`);
    return el ? { target: el.dataset.freshTarget, title: el.title } : null;
  };
  return {
    ids: a.buildChanges.map((_, i) => !!box.querySelector(`#${freshTargetId(a, "tuning", i)}`)),
    heads: [...box.querySelectorAll(".d-sec > .d-h")].map(h => h.textContent.replace(/\s+/g, " ").trim()),
    text: box.textContent,
    a: badge(0), b: badge(1),
    ptrBuild: freshTargetId(a, "tuning", 0), liveHotfix: freshTargetId(a, "tuning", 1), bPtr: freshTargetId(b, "tuning", 0),
    strip: (document.querySelector("#changes summary")?.textContent ?? "").replace(/\s+/g, " ").trim(),
  };
};

ui("cycle open: the live-only view keeps live-realm feed entries and their NEW badges, and hides PTR-realm entries", async page => {
  await page.locator('#reduce-motion').focus();
  await page.keyboard.press('Space');
  await page.evaluate(openCycleFeedFixture, CYCLE_FEED_NOW);
  const v = await page.evaluate(readCycleView, "live");
  assert.deepEqual(v.ids, [false, true, true, false, true],
    "live-only view: the live hotfix, the live class-tuning post and the patch notes render, and neither PTR-realm entry does");
  assert.ok(v.heads.some(h => /^Live .* tuning/.test(h)), `the live lane renders: ${v.heads.join(" | ")}`);
  assert.ok(v.heads.some(h => /^Shipped in 12\.1\.7\b/.test(h)), `the patch-notes block renders: ${v.heads.join(" | ")}`);
  assert.ok(!v.heads.some(h => /How it got here/.test(h)), `the PTR lane must not render: ${v.heads.join(" | ")}`);
  assert.ok(!/PTR build change|PTR hotfix change/.test(v.text), "no PTR-realm line reaches the live-only drawer");
  assert.equal(v.a?.target, v.liveHotfix, "the badge points at the newest LIVE entry, not the newer PTR build the view hides");
  assert.match(v.a.title, /live hotfix · 2030-01-14/);
  assert.equal(v.b, null, "a spec whose only fresh entry is PTR-realm has no badge in the live-only view");
  assert.match(v.strip, /\b1 specs with fresh info/, `the fresh-info count follows the badges: "${v.strip}"`);

  // The badge leads to something the view shows: activating it opens the drawer on that entry.
  await page.locator('.row[data-idx="0"] button.newbadge').click();
  const target = page.locator(`#${v.liveHotfix}`);
  await target.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(await page.evaluate(() => document.activeElement.id), v.liveHotfix);
  assert.ok((await target.innerText()).includes("Live hotfix change"));
  const drawer = await page.locator('.row[data-idx="0"] .drawer').evaluate(el => el.textContent);
  assert.ok(drawer.includes("Live class tuning change") && drawer.includes("Shipped change"), "the opened drawer holds the live entries");
  assert.ok(!/PTR build change|PTR hotfix change/.test(drawer), "the opened drawer holds no PTR-realm entry");
});

/* The PTR view keeps to the cycle (owner decision 2026-12-05): it shows the PTR-realm entries
   and hides the live ones, the reverse of the live-only view, while Both keeps the whole feed.
   In both views the cycle's entries lead, under "<cycle label> changes", where they used to
   sit last under "How it got here", a heading written for a patch that had shipped. */
ui("cycle open: Both keeps the whole feed and the PTR view only the cycle's, its lane first, each badging its newest entry", async page => {
  await page.evaluate(openCycleFeedFixture, CYCLE_FEED_NOW);
  for (const era of ["both", "ptr"]) {
    const v = await page.evaluate(readCycleView, era);
    assert.deepEqual(v.ids, era === "both" ? [true, true, true, true, true] : [true, false, false, true, false],
      `${era} view: ${era === "both" ? "every feed entry renders" : "only the PTR-realm entries render"}`);
    assert.match(v.heads[0] ?? "", /^Test PTR changes · /, `${era} view: the cycle's lane comes first: ${v.heads.join(" | ")}`);
    assert.ok(!v.heads.some(h => /How it got here/.test(h)), `${era} view: the cycle's entries are not filed as history: ${v.heads.join(" | ")}`);
    const liveLanes = v.heads.some(h => /^Live .* tuning/.test(h)) && v.heads.some(h => /^Shipped in 12\.1\.7\b/.test(h));
    assert.equal(liveLanes, era === "both", `${era} view, live lanes: ${v.heads.join(" | ")}`);
    if (era === "ptr") assert.ok(!/Live hotfix change|Live class tuning change|Shipped change/.test(v.text), "no live-realm line reaches the PTR view");
    assert.equal(v.a?.target, v.ptrBuild, `${era} view: the badge points at the newest entry, the PTR build`);
    assert.match(v.a.title, /PTR development notes · 2030-01-15/);
    assert.equal(v.b?.target, v.bPtr, `${era} view: a PTR-only spec keeps its badge`);
    assert.match(v.strip, /\b2 specs with fresh info/, `${era} view: "${v.strip}"`);
  }
});

/* On launch day the label loses its " PTR" and the cycle stays open until the season switch, a
   week or more. Every card kept saying "on the PTR, not live" through that window. */
ui("after the launch label no card calls the patch unreleased, and before it every card does", async page => {
  await page.evaluate(openCycleFeedFixture, CYCLE_FEED_NOW);
  const read = label => page.evaluate(label => {
    PHASE.ptr.label = label; META.latestBuildRealm = label.endsWith("PTR") ? "ptr" : "live";
    SPECS[0].buildChanges[0].lines[0].text = "— Fixture. Season 9 class set (new design): 2-Set Bonus: Fixture two. 4-Set Bonus: Fixture four.";
    const text = era => { state.era = era; const box = document.createElement("div"); box.innerHTML = drawerHTML(SPECS[0]); return box.textContent.replace(/\s+/g, " "); };
    const out = { both: text("both"), ptr: text("ptr") };
    state.era = "both"; renderChanges();
    return { ...out, strip: document.querySelector("#changes summary")?.textContent ?? "" };
  }, label);
  const before = await read("Test PTR"), after = await read("Test");
  for (const era of ["both", "ptr"]) {
    assert.match(before[era], /on the PTR, not live.*They can change again before .* ships/, `${era} view, on the PTR`);
    assert.match(before[era], /Season 9 tier set · Test PTR, not live/, `${era} view, on the PTR`);
    assert.doesNotMatch(after[era], /on the PTR, not live|can change again before|Test, not live/, `${era} view, launched`);
    assert.match(after[era], /from the PTR, before .* went live.*What went live can differ/, `${era} view, launched`);
    assert.match(after[era], /Season 9 tier set · not live until the season opens/, `${era} view, launched`);
  }
  assert.doesNotMatch(after.strip, /latest PTR build/, "a live entry is no PTR build");
});

/* The cycle's new tier set gets a box of its own (owner decision 2026-12-05). Blizzard's notes
   describe it after "Season N class set (new design):", and a later edit to one bonus names it
   ("Midnight Season N 4-Set Bonus: …"); the set showed nowhere as a set until this box. The
   box opens with the drawer in the Both and PTR views and is absent from the live-only one; the
   feed line points at it instead of repeating the paragraph; the opening line counts what the
   notes give the spec; and the PTR view drops the live set, Fight profile and Source ratings. */
ui("cycle open: the new tier set has its own open box, the opening line counts the notes, and the PTR view drops live sections", async page => {
  const seen = await page.evaluate(now => {
    Date.now = () => Date.parse(now);
    PHASE.ptr = { label: "Test PTR", marker: "test-ptr", since: "2030-01-01" }; PHASE.ptrSunset = false;
    const s = SPECS.find(x => x.role === "DPS" && x.fightProfile?.labels && x.tierSet) ?? SPECS[0];
    s.ptr = null;
    const L = t => ({ text: t, classWide: false });
    s.buildChanges = [
      { kind: "build", realm: "ptr", patch: "12.2", date: "2030-01-12", forumUrl: "https://example.com/post-6", forumPostNumber: 6,
        lines: [L("— Midnight Season 9 4-Set Bonus: Fixture comet damage reduced by 50%.")] },
      { kind: "build", realm: "ptr", patch: "12.2", date: "2030-01-10", forumUrl: "https://example.com/post-1", forumPostNumber: 1,
        lines: [L("— Fixture Strike damage increased by 5%. Season 9 class set (new design): 2-Set Bonus: Fixture two-piece text. 4-Set Bonus: Fixture four-piece text.")] },
      { kind: "hotfix", realm: "live", date: "2030-01-11", wowheadUrl: "https://www.wowhead.com/news=9", lines: [L("Live fixture hotfix")] },
    ];
    const read = era => {
      state.era = era; state.source = era === "ptr" ? "projection" : "consensus"; render();
      const col = document.createElement("div");
      col.innerHTML = drawerHTML(s);
      for (const c of col.querySelectorAll(".drawer-grid > div")) foldDrawerColumn(c);
      const folds = [...col.querySelectorAll("details.dfold")].map(d => ({ open: d.open, summary: d.querySelector(":scope > summary").textContent.trim() }));
      const setHead = [...col.querySelectorAll(".d-h")].find(h => /^Season 9 tier set/.test(h.textContent.trim()));
      return { folds, text: col.textContent, lists: !!col.querySelector(".sc .srcratings"),
        summary: col.querySelector(".d-summary")?.textContent.replace(/\s+/g, " ").trim() ?? "",
        setRows: setHead ? [...setHead.nextElementSibling.querySelectorAll(".setrow")]
          .map(r => [...r.children].map(c => c.textContent).join(" ").replace(/\s+/g, " ").trim()) : null };
    };
    return { live: read("live"), both: read("both"), ptr: read("ptr"), liveSeason: seasonNameOf(PHASE.liveSeason) };
  }, CYCLE_FEED_NOW);
  const opened = v => v.folds.filter(f => f.open).map(f => f.summary);
  for (const era of ["both", "ptr"]) {
    const v = seen[era];
    assert.ok(v.setRows, `${era} view: a Season 9 tier set box renders`);
    assert.match(v.setRows[0], /^2 pc Fixture two-piece text\.$/, `${era} view, 2 pc: ${v.setRows[0]}`);
    assert.match(v.setRows[1], /^4 pc Fixture four-piece text\. ?Changed .*: Fixture comet damage reduced by 50%\.$/, `${era} view, 4 pc with its later edit: ${v.setRows[1]}`);
    assert.ok(opened(v).includes("Season 9 tier set") && opened(v).includes("Test PTR changes"), `${era} view opens the cycle's set and changes: ${JSON.stringify(opened(v))}`);
    assert.match(v.summary, /^Test PTR: a new Season 9 tier set \(changed once since\) and 1 other change/, `${era} view, opening line: ${v.summary}`);
    assert.doesNotMatch(v.summary, /analysis has surfaced/);
    assert.ok(v.text.includes("Fixture Strike damage increased by 5%."), `${era} view: the line's own change stays in the feed`);
    assert.ok(!v.text.includes("2-Set Bonus: Fixture two-piece"), `${era} view: the feed points at the set box instead of repeating the description`);
  }
  assert.equal(seen.live.setRows, null, "live-only view: no cycle set box");
  assert.ok(!seen.live.text.includes("Fixture two-piece"), "live-only view: no cycle set text anywhere");
  const sums = v => v.folds.map(f => f.summary);
  assert.ok(sums(seen.both).includes(`${seen.liveSeason} tier set`) && sums(seen.both).includes("Fight profile"),
    `Both keeps the live sections: ${JSON.stringify(sums(seen.both))}`);
  assert.deepEqual(opened(seen.both).sort(), ["Season 9 tier set", "Test PTR changes"], "Both opens the cycle's changes and set, nothing else");
  assert.deepEqual([seen.live.lists, seen.both.lists, seen.ptr.lists], [true, true, false], "the sites' letters lead the live card, and the forecast's has none");
  for (const gone of [`${seen.liveSeason} tier set`, "Fight profile"])
    assert.ok(!sums(seen.ptr).includes(gone), `PTR view drops "${gone}": ${JSON.stringify(sums(seen.ptr))}`);
  assert.ok(!seen.ptr.text.includes("Live fixture hotfix"), "PTR view: no live feed entry");
  assert.deepEqual(opened(seen.live), [], "in the live-only view Full details is a list of closed sections");
});

/* One feed line can change both bonuses, the set as a whole and things outside it. Until
   2026-12-25 (audit B4) all of it went under the first bonus the line named, and a change that
   named no single bonus went nowhere. */
ui("cycle open: the set box puts each change under its own bonus, whole-set changes apart, and leaves other changes out", async page => {
  await page.evaluate(now => { Date.now = () => Date.parse(now); }, CYCLE_FEED_NOW);
  const read = label => page.evaluate(label => {
    PHASE.ptr = { label, marker: "test-ptr", since: "2030-01-01" }; PHASE.ptrSunset = false;
    const s = SPECS[0];
    s.ptr = null; state.era = "both";
    s.tierSet = { set2: "Live two", set4: "Live four", asOf: "2029-12-01", source: "https://www.wowhead.com/item=1" };
    const entry = (date, ...lines) => ({ kind: "build", realm: "ptr", patch: "12.2", date, forumUrl: `https://example.com/${date}`,
      lines: lines.map(text => ({ text, classWide: false })) });
    s.buildChanges = [
      entry("2030-01-15", "— Slam damage increased by 5%; Midnight Season 9 2-Set Bonus: Fixture Rot damage reduced to 10% (was 20%; a bug); Fixture Rot now spreads; its range is 8 yards; duration increased to 9 seconds; Crash Bolt damage reduced by 35%; Fixture Rot icon changed; Midnight Season 9 4-Set Bonus: Echo now hits at 30% (was 50%); it stores 300% of the healing from the 2-set bonus. Slam costs 5 less."),
      entry("2030-01-14", "— Midnight Season 9 Set Bonuses: Fixture Rot damage increased by 100%; Hero Tree: fixed Slam."),
      entry("2030-01-13", "— Midnight Season 9 2-Set and 4-Set Bonuses: fixed an issue with both."),
      entry("2030-01-12", "— Slam's range increased; added a highlight when the 4-set bonus triggers; Bash renamed."),
      entry("2030-01-11", "— Slam now stacks (extra stacks from the Season 9 set bonus are not required)."),
      entry("2030-01-11", "— Midnight Season 8 4-Set Bonus: stores 300% of the healing from the 2-set bonus."),
      entry("2030-01-10", "— Season 9 class set (new design): 2-Set Bonus: Slam inflicts Fixture Rot and empowers Crash Bolt. 4-Set Bonus: Slam grants an Echo."),
      entry("2030-01-02", "— Crash Bolt damage increased by 5%."),
    ];
    const box = document.createElement("div");
    box.innerHTML = cycleSetHTML(s);
    const n = cycleChangeCount(s);
    return { edits: n.edits, other: n.other, rows: [...box.querySelectorAll(".setrow")].map(r => [r.querySelector(".pc").textContent.replace(/\s/g, " "),
      ...[...r.querySelectorAll(".mnote")].map(e => e.textContent)]) };
  }, label);
  const seen = await read("Test PTR");
  assert.deepEqual(seen.rows, [
    ["2 pc", "Changed Jan 15 (notes): Fixture Rot damage reduced to 10% (was 20%; a bug); Fixture Rot now spreads; its range is 8 yards; duration increased to 9 seconds"],
    ["4 pc", "Changed Jan 12 (notes): added a highlight when the 4-set bonus triggers",
      "Changed Jan 15 (notes): Echo now hits at 30% (was 50%); it stores 300% of the healing from the 2-set bonus."],
    ["Set", "Changed Jan 13 (notes): fixed an issue with both.", "Changed Jan 14 (notes): Fixture Rot damage increased by 100%"],
  ]);
  assert.deepEqual([seen.edits, seen.other], [4, 6], "four lines edit the set; the three that hold another change too count in both, and last season's set is another change");
  assert.deepEqual(await read("Test"), seen, "the launch label changes none of it");
  assert.equal(await page.evaluate(() => { PHASE.ptr = null; return cycleSetHTML(SPECS[0]); }), "", "between cycles there is no such box");
});

/* A writeup that later tuning overtook no longer sets the arrow, but Compare still printed its
   verdict: "Negative ↗ improving" (audit 2026-12-25, B3). */
ui("Compare's outlook prints the writeup's verdict only when the arrow comes from it, and says what the arrow rests on", async page => {
  const read = (label, outlooks) => page.evaluate(([label, outlooks]) => {
    PHASE.ptr = { label, marker: "test-ptr", since: "2030-01-01" }; PHASE.ptrSunset = false; state.era = "both";
    COMPARE.clear();
    outlooks.forEach((outlook, i) => {
      Object.assign(SPECS[i], { outlook, ptr: { verdict: "Negative", summary: "s", changes: [], source: "https://www.wowhead.com/news=1", asOf: "2030-01-02" } });
      toggleCompare(SPECS[i].class + "|" + SPECS[i].spec);
    });
    openCompare();
    const row = [...document.querySelectorAll(".cmp-table tr")].find(r => /outlook$/.test(r.querySelector("th")?.textContent ?? ""));
    return [...row.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim().replace("; our estimate doesn't read this arrow", " (not read)"));
  }, [label, outlooks]);
  const tally = (direction, buffs, nerfs) => ({ direction, source: "tally", buffs, nerfs, basis: "b" });
  for (const label of ["Test PTR", "Test"]) {
    assert.deepEqual(await read(label, [tally("up", 3, 1), tally("down", 0, 2)]),
      ["↗ improving more buffs than nerfs so far (not read)", "↘ declining more nerfs than buffs so far (not read)"]);
    assert.deepEqual(await read(label, [{ direction: "down", source: "verdict", buffs: 2, nerfs: 0, basis: "b" }, { direction: "up", source: "expert", buffs: 0, nerfs: 0, basis: "b" }]),
      ["Negative ↘ declining from the writeup (not read)", "↗ improving from class specialists (not read)"]);
    assert.deepEqual(await read(label, [tally("flat", 1, 1), tally("flat", 0, 0)]),
      ["→ holding as many buffs as nerfs so far (not read)", "→ holding no clear direction so far (not read)"]);
    assert.deepEqual(await read(label, [null, tally("up", 1, 0)]), ["—", "↗ improving more buffs than nerfs so far (not read)"]);
  }
});

/* The tier-set box (owner decisions of 2026-12-05). spec.tierSet is the LIVE season's set,
   so the heading names the live season and reads "live · as of <asOf>" linked to its source,
   in every era view; it read "datamined · may still tune" until then. The writeup's
   set2/set4/watch are the cycle's set lines (Season 3 bonuses or PTR edits), so with a cycle
   open they carry its label and render only in the Both and PTR views; the live-only view
   used to hide the whole box instead. Between cycles the writeup lines stay unlabelled and
   render in every view, exactly as before. Fixture-driven like the feed invariants above. */
/* Since the cycle's set got a box of its own (owner decision 2026-12-05) the writeup's lines
   sit in that box, labelled, and the live box holds the live set alone: the live-only view and
   Both show it, the PTR view does not. Between cycles nothing moved. */
ui("cycle open: the live set box shows where live content does, and the cycle's set lines sit in the cycle's box, labelled", async page => {
  const seen = await page.evaluate(() => {
    const s = SPECS[0];
    s.buildChanges = []; // no new set in the feed: the cycle's box holds the writeup lines alone
    s.tierSet = { set2: "Live two-piece", set4: "Live four-piece", asOf: "2029-12-01", source: "https://www.wowhead.com/item=1" };
    s.ptr = { verdict: "Mixed", theme: "t", summary: "s", changes: [], set2: "Cycle two-piece",
      set4: "Cycle four-piece", watch: "Cycle watch", source: "https://www.wowhead.com/news=1", asOf: "2030-01-02" };
    const season = seasonNameOf(PHASE.liveSeason) ?? PHASE.liveLabel;
    const read = era => {
      state.era = era; render();
      const box = document.createElement("div");
      box.innerHTML = drawerHTML(s);
      const heads = [...box.querySelectorAll(".d-h")].filter(e => /tier set/i.test(e.textContent));
      const live = heads.find(e => e.textContent.trim().startsWith(`${season} tier set`)), cyc = heads.find(e => e !== live);
      // A tier-set .setbox is its heading's next sibling; the Community box is a .setbox too.
      const lines = h => [...(h?.nextElementSibling?.querySelectorAll(".setrow .mnote") ?? [])].map(e => e.textContent.trim());
      return { head: live ? live.textContent.replace(/\s+/g, " ").trim() : null,
        href: live?.querySelector("a")?.getAttribute("href") ?? null,
        lines: lines(live), cycleHead: cyc ? cyc.textContent.replace(/\s+/g, " ").trim() : null, cycleLines: lines(cyc),
        text: box.textContent };
    };
    PHASE.ptr = { label: "Test PTR", marker: "test-ptr", since: "2030-01-01" }; PHASE.ptrSunset = false;
    const open = { live: read("live"), both: read("both"), ptr: read("ptr") };
    PHASE.ptr = null;
    const between = { live: read("live"), both: read("both") };
    return { season, open, between };
  });
  const head = `${seen.season} tier set · live · as of 2029-12-01`;
  const liveViews = { "cycle open": { live: seen.open.live, both: seen.open.both }, "between cycles": seen.between };
  for (const [phase, views] of Object.entries(liveViews))
    for (const [era, v] of Object.entries(views)) {
      assert.equal(v.head, head, `${phase}, ${era} view: the box names the live set`);
      assert.equal(v.href, "https://www.wowhead.com/item=1", `${phase}, ${era} view: the date links the set's source`);
      assert.ok(v.text.includes("Live two-piece") && v.text.includes("Live four-piece"), `${phase}, ${era} view: the live bonuses render`);
      assert.ok(!/datamined|may still tune/.test(v.text), `${phase}, ${era} view: no pre-release wording`);
    }
  assert.equal(seen.open.ptr.head, null, "cycle open, PTR view: the live set box is left to the other views");
  assert.ok(!/Live (two|four)-piece/.test(seen.open.ptr.text), "cycle open, PTR view: no live bonus");
  assert.deepEqual(seen.open.live.lines, [], "cycle open, live-only view: none of the cycle's set lines render");
  assert.equal(seen.open.live.cycleHead, null, "cycle open, live-only view: no cycle set box");
  assert.ok(!/Cycle (two|four)-piece|Cycle watch/.test(seen.open.live.text), "cycle open, live-only view: no writeup set line or watch");
  for (const era of ["both", "ptr"]) {
    const v = seen.open[era];
    assert.equal(v.cycleHead, "Test PTR tier set · not live", `cycle open, ${era} view: the cycle's box names the cycle`);
    assert.deepEqual(v.cycleLines, ["▸ Test PTR: Cycle two-piece", "▸ Test PTR: Cycle four-piece"], `cycle open, ${era} view: the cycle's set lines carry its label`);
    assert.deepEqual(v.lines, [], `cycle open, ${era} view: the live box holds the live set alone`);
    assert.ok(v.text.includes("Cycle watch"), `cycle open, ${era} view: the watch line renders`);
  }
  for (const era of ["live", "both"]) {
    assert.deepEqual(seen.between[era].lines, ["▸ Cycle two-piece", "▸ Cycle four-piece"], `between cycles, ${era} view: the writeup lines render unlabelled, as before`);
    assert.equal(seen.between[era].cycleHead, null, `between cycles, ${era} view: no cycle box`);
  }
});

/* One switch moves the letters and the cards together (owner decision 2026-12-29, "Yes, one switch").
   There were three controls for it, and two of them could disagree: 12.2 cards under 12.1 letters. */
const PTR_LENS_SKIP = "no open cycle: there is no PTR tab";
const lensOf = page => page.evaluate(() => ({
  source: state.source,
  pressed: document.querySelector('#srcseg button[aria-pressed="true"]')?.dataset.source ?? null,
  note: document.getElementById("viewnote")?.hidden ? "" : (document.getElementById("viewnote")?.textContent ?? ""),
  hash: location.hash,
}));
ui("cycle open: the patch switch moves the letters, the cards and the address together, and back", async (page, t) => {
  const data = payload();
  if (!data.meta.phases.ptr) { t.skip(PTR_LENS_SKIP); return; }
  const spec = data.specs.find(s => s.consensus?.raid?.tier && s.projection?.raid?.tier);
  assert.ok(spec, "expected a spec with both a consensus and a forecast");
  const consensus = [spec.consensus.raid.tier, spec.consensus.mplus.tier];
  const forecast = [forecastLetter(spec.projection.raid), forecastLetter(spec.projection.mplus)];
  assert.deepEqual(await page.locator("#srcseg button").allTextContents(), [`Live ${data.meta.phases.liveLabel}`, `${fcPatchOf(data.meta)} forecast`]);
  assert.equal(await page.locator(".controls :is(#eraseg, #srcsel), .topbar .patchchip").count(), 0, "and nothing else on the page picks a patch");

  for (const width of [1440, 375]) {
    await resizeTo(page, width);
    for (const [source, letters, era] of [["projection", forecast, "ptr"], ["consensus", consensus, "both"]]) {
      await page.locator(`#srcseg [data-source="${source}"]`).click();
      const v = await lensOf(page);
      assert.deepEqual([v.source, v.pressed, await page.evaluate(() => state.era)], [source, source, era]);
      assert.deepEqual(await tiersOf(page, spec.class, spec.spec), letters, source);
      assert.equal(/src=projection/.test(v.hash), source === "projection", "the address says which letters are on screen");
    }
  }
});

/* Links shared before 2026-12-29 name views that are gone. Each still opens what it meant. */
ui("links from before the one switch open what they meant", async (page, t) => {
  const { meta, sources } = payload(), site = sources.find(s => s.kind === "tier-list" && s.era !== "ptr").id;
  if (!meta.phases.ptr) { t.skip(PTR_LENS_SKIP); return; }
  const read = () => page.evaluate(() => [state.source, state.era, state.sort]);
  for (const [hash, want] of [
    ["", ["consensus", "both", "overall"]],
    [`src=${site}`, ["consensus", "both", `raid.${site}`]],
    [`src=${site}&sort=mplus`, ["consensus", "both", `mplus.${site}`]],
    ["era=ptr", ["projection", "ptr", "overall"]],
    [`src=${site}&era=ptr`, ["consensus", "both", `raid.${site}`]],
    ["src=consensus&era=ptr", ["consensus", "both", "overall"]],
    ["src=projection", ["projection", "ptr", "overall"]],
    ["era=live", ["consensus", "live", "overall"]],
    ["src=gone&era=gone&sort=gone&show=gone", ["consensus", "both", "overall"]],
  ]) {
    await openSharedView(page, hash && "#" + hash);
    assert.deepEqual(await read(), want, hash || "no hash");
  }
});

ui("cycle open: an era=ptr deep link with no src opens on the forecast letters", async (page, t) => {
  const data = payload();
  if (!data.meta.phases.ptr) { t.skip(PTR_LENS_SKIP); return; }
  const spec = data.specs.find(s => s.consensus?.raid?.tier && s.projection?.raid?.tier);
  const v = await lensOf(page);
  assert.equal(v.source, "projection", "era=ptr alone reads as the tab's own letters");
  assert.deepEqual(await tiersOf(page, spec.class, spec.spec), [forecastLetter(spec.projection.raid), forecastLetter(spec.projection.mplus)]);
  await clickEra(page, "both");
  await page.waitForTimeout(120);
  assert.equal((await lensOf(page)).source, "consensus", "leaving the tab returns to the default lens");
}, "#era=ptr");

/* Known bugs (owner decision 2026-12-06): the row's BUG mark counts the OPEN bugs the era view
   shows (spec bugs plus class-wide ones, placed by realm like the patch feed), and activating
   it opens the drawer on the Known bugs list, which keeps fixed bugs below the open ones with
   their fix date. Fixture-driven, so it does not age with data/known-bugs.json. */
ui("known bugs: the BUG mark counts the view's open bugs and opens the drawer's list", async page => {
  const v = await page.evaluate(() => {
    PHASE.ptr = { label: "Test PTR", marker: "test-ptr", since: "2030-01-01" }; PHASE.ptrSunset = false;
    const [a, b] = SPECS;
    const by = "Fixture (Server #channel) — Discord";
    KNOWN_BUGS.length = 0;
    KNOWN_BUGS.push(
      { id: "a-open-ptr", class: a.class, spec: a.spec, realm: "ptr", patch: "12.2", title: "Open PTR bug", reported: "2030-01-10", sourceLabel: by, status: "open" },
      { id: "a-classwide", class: a.class, realm: "ptr", patch: "12.2", title: "Class-wide PTR bug", reported: "2030-01-11", sourceLabel: by, status: "open" },
      { id: "a-fixed", class: a.class, spec: a.spec, realm: "ptr", patch: "12.2", title: "Fixed PTR bug", reported: "2030-01-09", sourceLabel: by, status: "fixed", fixed: "2030-01-12", fixedSource: "https://www.wowhead.com/news=9" },
      { id: "a-live", class: a.class, spec: a.spec, realm: "live", patch: "12.1.7", title: "Live bug", reported: "2030-01-08", source: "https://www.wowhead.com/news=8", status: "open" },
    );
    const read = era => {
      state.era = era; render();
      const el = i => document.querySelector(`.row[data-idx="${i}"] .bugbadge`);
      return { a: el(0)?.textContent ?? null, b: el(1)?.textContent ?? null, target: el(0)?.dataset.freshTarget ?? null };
    };
    const out = { both: read("both"), live: read("live"), ptr: read("ptr"), target: bugsTargetId(a), sameClass: a.class === b.class };
    state.era = "both"; render();
    return out;
  });
  assert.equal(v.both.a, "BUG·3", "Both: the spec's two open PTR bugs (one class-wide) and its open live bug; the fixed one is not counted");
  assert.equal(v.live.a, "BUG", "live-only view: the live bug alone");
  assert.equal(v.ptr.a, "BUG·2", "PTR view: the two open PTR bugs");
  for (const era of ["both", "ptr"]) assert.equal(v[era].b, v.sameClass ? "BUG" : null, `${era}: a class-wide bug marks every spec of the class and no other`);
  assert.equal(v.live.b, null, "live-only view: the class-wide PTR bug is hidden");
  assert.equal(v.both.target, v.target);

  await page.locator('.row[data-idx="0"] button.bugbadge').click();
  const target = page.locator(`#${v.target}`);
  await target.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(await page.evaluate(() => document.activeElement.id), v.target, "the BUG mark focuses the list");
  /* Found 2026-12-06 in the preview: without the .fresh-item scroll margin the list
     scrolled to the viewport's top edge, under the sticky controls bar, which hid 165px
     of it at 1366x768. A top >= 0 check (the NEW badge's) cannot see that. */
  const clear = await page.waitForFunction(id => {
    const top = document.getElementById(id).getBoundingClientRect().top;
    const bar = document.querySelector(".controls");
    const barBottom = bar && getComputedStyle(bar).position === "sticky" ? bar.getBoundingClientRect().bottom : 0;
    return top >= barBottom - 1 && top < innerHeight;
  }, v.target, { timeout: 5000 }).then(() => true, () => false);
  assert.ok(clear, "the bugs list lands below the sticky controls bar, not under it");
  const rows =await target.locator(".setrow").evaluateAll(rs => rs.map(r => r.textContent.replace(/\s+/g, " ").trim()));
  assert.deepEqual(rows.map(r => r.match(/^(open|fixed)/)?.[1]), ["open", "open", "open", "fixed"], `open bugs first: ${rows.join(" | ")}`);
  assert.match(rows[0], /Class-wide PTR bug.*all .* specs/, "newest open bug first, marked class-wide");
  assert.match(rows[2], /Live bug.*live 12\.1\.7/);
  assert.match(rows[3], /Fixed PTR bug.*fixed/, "the fixed bug keeps its fix date");
});

/* The Retail / Forever switch (2026-12-07). Its two-word form wrapped the bar at 1000px and
   took a row of its own at 375px when first measured, which on the phone pushes the first
   card towards the fold. So: one link, to the Forever tracker's own site; this page as plain
   text; and the switch on the same line as the name at desktop, tablet and phone widths.
   Since 2026-12-25 the phone chip says "12.2 forecast", which is longer: it wrapped the bar at
   390, 350 and 320px before it was set in a narrower face, so those widths are checked too. */
ui("the tracker switch links the Forever site once and stays on the identity line", async page => {
  for (const width of [1440, 1024, 760, 390, 380, 375, 350, 340, 320]) {
    await page.setViewportSize({ width, height: 812 });
    const s = await page.evaluate(() => {
      const nav = document.querySelector(".gameswitch");
      const mid = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
      const here = nav.querySelector('[aria-current="page"]');
      return {
        hrefs: [...nav.querySelectorAll("a")].map(a => a.getAttribute("href")),
        linkText: nav.querySelector("a").innerText.trim(),
        here: here.textContent.trim(),
        hereIsLink: here.tagName === "A",
        hereShown: getComputedStyle(here).display !== "none",
        offLine: Math.abs(mid(nav) - mid(document.querySelector(".brandname"))),
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bar: document.querySelector(".topbar").offsetHeight,
      };
    });
    assert.ok(s.bar <= (width < 760 ? 100 : 66), `${width}px: the bar took another row (${s.bar}px)`);
    assert.deepEqual(s.hrefs, ["https://forever.wowspectracker.com/"], `${width}px: the switch's only link`);
    assert.match(s.linkText, /^Forever/, `${width}px: the link is labelled in visible text`);
    assert.equal(s.here, "Retail");
    assert.equal(s.hereIsLink, false, "this page is plain text, not a link to itself");
    assert.equal(s.hereShown, width >= 1100, `${width}px: the two-word form shows only from 1100px`);
    assert.ok(s.offLine < 12, `${width}px: the switch left the identity line (${Math.round(s.offLine)}px off the name's centre)`);
    assert.equal(s.overflowX, 0, `${width}px: the page scrolls sideways`);
  }
});

/* Compare all has the page's own patch switch (2026-12-07, and one switch since 2026-12-29), so the grid
   behind the table, the address and a card opened from a row all agree with it. The live table holds the
   lists and the live ranks; the forecast's holds today's average, our estimate, the change, any list for the
   coming patch and the cycle's own columns. Fixture-driven, so it holds between cycles too. */
const ALL_CYCLE = { label: "Test PTR", marker: "test-ptr", since: "2030-01-01" };
const allCols = page => page.$$eval("table.alltab thead tr:first-child th", th => th.map(x => x.dataset.k || "nm"));
const allCells = (page, cls, spec) => page.evaluate(([cls, spec]) => {
  const heads = [...document.querySelectorAll("table.alltab thead tr:first-child th")].map(th => th.dataset.k || "nm");
  const row = [...document.querySelectorAll("table.alltab tr[data-spec]")].find(r => r.dataset.cls === cls && r.dataset.spec === spec);
  return Object.fromEntries(heads.map((k, i) => [k, row.children[i].textContent.replace(/\s+/g, " ").trim()]));
}, [cls, spec]);

const pickPatch = async (page, aera) => {
  // By keyboard: WebKit does not focus a button on a pointer click, and focus is asserted.
  await page.locator(`#all-era button[data-aera="${aera}"]`).focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(forecast => inForecast() === forecast, aera === "ptr");
};
ui("Compare all: its patch switch moves the page's, and each patch draws its own columns", async page => {
  const data = payload(), frozen = switched(data.meta);
  const listsFor = b => data.sources.filter(x => data.specs.some(s => s.consensus?.[b]?.perSource?.some(v => v.source === x.id))).map(x => x.id);
  const next = await page.evaluate(cycle => { PHASE.ptr = cycle; PHASE.ptrSunset = false; setView(false); syncControls(); render(); return nextLists().map(l => l.src.id); }, ALL_CYCLE);
  await page.click("#allbtn");
  const pressed = () => page.$eval('#all-era button[aria-pressed="true"]', b => b.dataset.aera);
  assert.deepEqual(await page.locator("#all-era button").allTextContents(), await page.locator("#srcseg button").allTextContents(), "the same two choices, in the same words, as the page's own");
  assert.equal(await pressed(), "live");
  const live = await allCols(page);
  assert.deepEqual(live.slice(0, -1), ["nm", "overall", ...["raid", "mplus"].flatMap(b => [`${b}.consensus`, ...listsFor(b).map(id => `${b}.${id}`)])], "the average and then every list, for raid and again for Mythic+");
  assert.equal(live.at(-1), "c:bugs");

  await pickPatch(page, "ptr");
  assert.equal(await pressed(), "ptr");
  assert.equal(await page.evaluate(() => document.activeElement?.dataset?.aera), "ptr", "the switch keeps keyboard focus through the redraw");
  const forecast = await allCols(page);
  assert.deepEqual(forecast.slice(0, frozen ? 2 : 5), frozen ? ["nm", "overall"] : ["nm", "overall", "raid.consensus", "raid.projection", "raid.c:delta"], "today, then our estimate, then the change");
  for (const k of ["c:takes", "c:notes", "c:bugs"]) assert.ok(forecast.includes(k), `the forecast draws ${k}`);
  assert.ok(!forecast.some(k => k === "m:wcl" || listsFor("raid").some(id => !next.includes(id) && k.endsWith("." + id))), `no live list or rank in it: ${forecast.join(" ")}`);
  // The page behind the table moved with it.
  const behind = await page.evaluate(() => ({ pressed: document.querySelector('#srcseg button[aria-pressed="true"]')?.dataset.source, hash: location.hash }));
  assert.equal(behind.pressed, "projection", "the page's own switch shows the same patch");
  assert.match(behind.hash, /src=projection/);
  assert.match(behind.hash, /view=all/);

  await page.click('#all-bkt [data-bkt="raid"]');
  assert.equal(await page.locator("#all-encounter").count(), 0, "the WCL encounter picker leaves with its column");
  assert.equal(await page.locator("#all-ov .wcl-coverage:not(.wcl-legend)").count(), 0, "and so does the WCL coverage line");
  assert.doesNotMatch(await page.evaluate(() => location.hash), /(^|[#&])ae=/, "the WCL encounter is not link state while its column is off screen");
  // A sort on a cycle column is link state; leaving for a view without that column drops it.
  await page.locator('.all-sort[data-k="c:takes"]').focus();
  await page.keyboard.press("Enter");
  assert.match(decodeURIComponent(await page.evaluate(() => location.hash)), /ak=c:takes/);
  await pickPatch(page, "live");
  const raid = await allCols(page);
  assert.ok(raid.includes("m:wcl") && raid.includes("consensus") && listsFor("raid").every(k => raid.includes(k)), `the live view draws the lists and ranks: ${raid.join(" ")}`);
  assert.ok(!raid.some(k => k === "projection" || k.startsWith("c:") && k !== "c:bugs"), "and nothing of the forecast's");
  assert.equal(await page.locator("#all-encounter").count(), 1, "the WCL picker is back with its column");
  assert.equal(await page.locator("#all-eranote").count(), 0, "the live view carries no forecast note");
  assert.notEqual(await page.$eval('table.alltab thead th[data-k="consensus"]', th => th.getAttribute("aria-sort")), "none", "a sort the view cannot draw falls back to the average");
  assert.doesNotMatch(await page.evaluate(() => location.hash), /ak=/, "and leaves the address");

  // A filter on a column the next view does not draw must not go on filtering unseen.
  await pickPatch(page, "ptr");
  const total = await page.locator("table.alltab tr[data-spec]").count();
  await page.locator('.all-fs[data-f="projection"]').selectOption({ index: 1 });
  await page.waitForFunction(n => document.querySelectorAll("table.alltab tr[data-spec]").length < n, total);
  await pickPatch(page, "live");
  assert.equal(await page.locator("table.alltab tr[data-spec]").count(), total, "the forecast filter left with the forecast column");

  // A spec picked in the forecast opens its card in the forecast.
  await pickPatch(page, "ptr");
  const target = await page.locator("table.alltab tr[data-spec]").first().evaluate(r => ({ cls: r.dataset.cls, spec: r.dataset.spec }));
  await page.locator("table.alltab tbody .all-spec").first().focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !document.querySelector("#all-ov").classList.contains("open"));
  const landed = await page.evaluate(() => { const r = document.querySelector(".row.open");
    return { source: state.source, cls: r?.querySelector(".cls")?.textContent, spec: r?.querySelector(".spec-txt")?.textContent }; });
  assert.deepEqual(landed, { source: "projection", ...target }, "the card opens on the spec, still in the forecast");
});

ui("Compare all: the forecast's columns restate the spec's change, creators' places, takes, notes and bugs", async page => {
  const data = payload();
  const frozen = switched(data.meta);
  const fx = await page.evaluate(cycle => {
    PHASE.ptr = cycle; PHASE.ptrSunset = false; setView(false); syncControls();
    const a = SPECS[0], b = SPECS.find(s => s.class !== a.class);
    const L = t => ({ text: t, classWide: false });
    const take = (creator, sentiment, more = {}) => ({ class: a.class, spec: a.spec, creator, date: "2030-01-02", sentiment,
      patchContext: "test-ptr — fixture", claim: "Fixture claim", url: "https://youtu.be/fixture", superseded: false, ...more });
    CREATOR_TAKES.push(take("Fixture One", "buff"), take("Fixture Two", "nerf"), take("Fixture Two", "nerf", { superseded: true }),
      take("Fixture Three", "buff", { patchContext: "Season 2 live — fixture" }));
    a.buildChanges = [
      { kind: "build", realm: "ptr", patch: "12.2", date: "2030-01-15", forumUrl: "https://example.com/ptr", lines: [
        L("Season 3 class set (new design): 2-Set Bonus: Two. 4-Set Bonus: Four."), L("Fixture change one"), L("Midnight Season 3 4-Set Bonus: Four, edited.") ] },
      { kind: "hotfix", realm: "live", date: "2030-01-14", wowheadUrl: "https://www.wowhead.com/news=2", lines: [L("Live change")] },
    ];
    b.buildChanges = [];
    const by = "Fixture (Server #channel) — Discord";
    KNOWN_BUGS.length = 0;
    KNOWN_BUGS.push(
      { id: "a-ptr", class: a.class, spec: a.spec, realm: "ptr", patch: "12.2", title: "Open PTR bug", reported: "2030-01-10", sourceLabel: by, status: "open" },
      { id: "a-fixed", class: a.class, spec: a.spec, realm: "ptr", patch: "12.2", title: "Fixed PTR bug", reported: "2030-01-09", sourceLabel: by, status: "fixed", fixed: "2030-01-12", fixedSource: "https://www.wowhead.com/news=9" },
      { id: "a-live", class: a.class, spec: a.spec, realm: "live", patch: "12.1.7", title: "Live bug", reported: "2030-01-08", source: "https://www.wowhead.com/news=8", status: "open" },
    );
    render();
    return { a: { cls: a.class, spec: a.spec }, b: { cls: b.class, spec: b.spec } };
  }, ALL_CYCLE);
  await page.click("#allbtn");

  let a = await allCells(page, fx.a.cls, fx.a.spec);
  assert.equal(a["c:bugs"], "2", "beside the live letters the open PTR bug and the open live one, never the fixed one");
  await pickPatch(page, "ptr");
  a = await allCells(page, fx.a.cls, fx.a.spec);
  const b = await allCells(page, fx.b.cls, fx.b.spec);
  assert.ok(!("c:outlook" in a), "the outlook arrow, which the estimate never read, is not here to contradict it");
  assert.equal(a["c:takes"], "1 buff · 1 nerf", "takes are the cycle's live ones, counted by sentiment: no superseded take, no live-era take");
  assert.equal(a["c:notes"], "new set + 1 set edit + 1 change", "the notes cell counts the cycle's lines the way the card's opening line does");
  assert.equal(b["c:notes"], "—");
  assert.equal(a["c:bugs"], "1", "the forecast counts the open PTR bug alone");
  assert.equal(b["c:bugs"], "0", "no open bug reads as a zero");

  // Sorting by a cycle column orders by its value, best first.
  await page.locator('.all-sort[data-k="c:bugs"]').focus();
  await page.keyboard.press("Enter");
  const inRole = data.specs.find(s => s.class === fx.a.cls && s.spec === fx.a.spec).role;
  assert.deepEqual(await page.locator(`table.alltab tr[data-role="${inRole}"]`).first().evaluate(r => ({ cls: r.dataset.cls, spec: r.dataset.spec })), fx.a,
    "most open bugs first, within the role");
  assert.equal(await page.$eval('table.alltab thead th[data-k="c:bugs"]', th => th.getAttribute("aria-sort")), "descending");

  // The creators' places are the ones in the rows.
  if (data.meta.phases.ptr) {
    const rows = await page.evaluate(() => Object.fromEntries(SPECS.map(s => [`${s.class}|${s.spec}`, placesOf(s, "both").map(p => `${p.creator} ${placeWords(p)} of ${p.of}`)])));
    if (Object.values(rows).some(x => x.length)) for (const s of data.specs) {
      const cell = (await allCells(page, s.class, s.spec))["c:places"], want = rows[`${s.class}|${s.spec}`];
      if (want.length) for (const words of want) assert.ok(cell.includes(words), `${s.spec} ${s.class}: "${words}" in "${cell}"`);
      else assert.equal(cell, "not placed");
    }
  }

  if (frozen) return;
  // The change is the payload's forecast score minus its consensus score, on every row, for both rankings.
  const signed = d => d === 0 ? "0" : d > 0 ? `+${d}` : `−${Math.abs(d)}`;
  let checked = 0;
  for (const s of data.specs) {
    const cells = await allCells(page, s.class, s.spec);
    for (const bracket of ["raid", "mplus"]) {
      const p = s.projection?.[bracket], c = s.consensus?.[bracket], text = cells[`${bracket}.c:delta`];
      if (!hasRead(p) || !c) { assert.equal(text, "—", `${s.class} ${s.spec}: nothing to compare`); continue; }
      const moved = data.meta.frozenForecast ? 0 : movedByPatch(data, p, c);
      assert.equal(text, (moved > 0 ? "▲ up " : moved < 0 ? "▼ down " : "") + signed(Math.round(p.score - c.score)), `${s.class} ${s.spec} ${bracket}: ${p.score} against ${c.score}`);
      checked++;
    }
  }
  assert.equal(checked, data.specs.flatMap(s => ["raid", "mplus"].filter(b => hasRead(s.projection?.[b]) && s.consensus?.[b])).length, "a change for every spec with a read");
});

/* The forecast reads the published consensus. With "Exclude outdated lists" on, the table
   shows the filtered one, and "vs 12.1" used to subtract that: 36 of 40 raid gaps were wrong on
   2026-12-15. The fixture pins the cell whatever tonight's data holds; the real filter is
   compared as well while a list is outdated. */
ui("Compare all: the forecast gap keeps the published baseline while outdated lists are excluded", async page => {
  const data = payload();
  if (switched(data.meta)) return;
  const fx = await page.evaluate(cycle => {
    PHASE.ptr = cycle; PHASE.ptrSunset = false; setView(true); setShow("raid"); syncControls();
    const s = SPECS.find(x => x.projection?.raid && x.consensus?.raid);
    s.projection = { ...s.projection, raid: { ...s.projection.raid, tier: "A", score: 80, parts: { ...s.projection.raid.parts, evidenceWeight: 0.3 } } };
    s.published = { ...s.consensus, raid: { ...s.consensus.raid, tier: "A", score: 77 } };
    s.consensus = { ...s.consensus, raid: { ...s.consensus.raid, tier: "B", score: 50 } };
    render();
    return { cls: s.class, spec: s.spec };
  }, ALL_CYCLE);
  await page.click("#allbtn");
  await page.waitForSelector("table.alltab tr[data-spec]");
  assert.equal((await allCells(page, fx.cls, fx.spec))["c:delta"], "+3", "80 against the published 77, not the filtered 50");

  if (!data.listScenario || !data.meta.phases?.ptr) return;
  const read = async hash => {
    const { page: view, errors } = await newPage(hash);
    await view.waitForSelector("table.alltab tr[data-spec]");
    const out = {};
    for (const bracket of ["raid", "mplus"]) {
      await view.click(`#all-bkt [data-bkt="${bracket}"]`);
      Object.assign(out, await view.$$eval("table.alltab tr[data-spec]", (rows, b) => {
        const keys = [...document.querySelectorAll("table.alltab thead tr:first-child th")].map(th => th.dataset.k);
        return Object.fromEntries(rows.map(r => [[b, r.dataset.cls, r.dataset.spec].join("|"),
          r.children[keys.indexOf("c:delta")].textContent.replace(/\s+/g, " ").trim()]));
      }, bracket));
    }
    const note = await view.locator("#all-eranote").allInnerTexts();
    const filtering = await view.evaluate(() => filteringLists());
    await view.close();
    assert.deepEqual(errors, [], `${hash}: ${errors.join(" | ")}`);
    return { out, note, filtering };
  };
  const published = await read("#src=projection&view=all"), filtered = await read("#src=projection&view=all&fresh=1");
  assert.deepEqual([published.filtering, filtered.filtering], [false, false], "in the forecast the switch leaves out older rankings by creators, never a list our estimate read");
  assert.equal(Object.keys(published.out).length, data.specs.length * 2);
  assert.deepEqual(filtered.out, published.out, "excluding a list moves no forecast gap");
  assert.deepEqual(filtered.note, published.note);
});

/* A PTR measurement column shows once a spec has a row for it. The series are keyed to the open
   cycle, so before its logs land every cell was a dash, and visible text now says so instead. */
ui("Compare all: a PTR measurement column with no rows is not drawn, and the table says why", async (page, t) => {
  await page.evaluate(cycle => {
    PHASE.ptr = cycle; PHASE.ptrSunset = false; setView(true); setShow("raid"); syncControls();
    for (const s of SPECS) { s.metrics = (s.metrics || []).filter(m => !Object.values(PTRNAMES).some(n => Object.values(n).includes(m.name))); delete s.ptrDummy; }
  }, ALL_CYCLE);
  await page.click("#allbtn");
  await page.waitForSelector("table.alltab tr[data-spec]");
  const ptrKeys = ["m:roby", "m:ptr", "m:vapool", "m:dummy", "m:d1", "m:d5"];
  let cols = await allCols(page);
  assert.ok(!cols.some(k => ptrKeys.includes(k)), `no empty PTR column: ${cols.join(" ")}`);
  assert.match(await page.$eval("#all-eranote", e => e.textContent), /No Test PTR logs are on file yet/);

  // Between cycles the page ships no series names: every column shares one empty list, so no
  // single series can land. The checks above have run by then.
  if (await page.evaluate(() => PTRNAMES.raidTestingScore === PTRNAMES.robydoby)) { t.skip("no PTR cycle is open: one landed series was not checked"); return; }
  await page.evaluate(() => {
    for (const role of ["DPS", "Healer", "Tank"]) PTRNAMES.raidTestingScore[role] = "UI test PTR score";
    SPECS.find(s => s.role === "DPS").metrics.push({ name: "UI test PTR score", bracket: "raid", source: "warcraftlogs", value: 50, unit: "/100", rank: null, n: 5 });
  });
  await page.click('#all-bkt button[data-bkt="mplus"]');
  await page.click('#all-bkt button[data-bkt="raid"]');
  cols = await allCols(page);
  assert.ok(cols.includes("m:ptr"), "one landed row brings its column back");
  assert.ok(!cols.includes("m:roby") && !cols.includes("m:d1"), "and only its column");
  assert.doesNotMatch((await page.locator("#all-eranote").allTextContents()).join(" "), /logs are on file yet/, "the no-logs note leaves once a testing column shows");
});

/* Audit 2026-12-23. A 12.2 PTR raid-testing score was headed "Season 2", because its dates fall
   inside the live season. Each heading says what its numbers are: live standings, results from
   the test realm, or figures this site calculated. */
ui("Compare all says which columns are live, which are test results and which are our estimates", async (page, t) => {
  const { meta } = payload(), { frozenForecast } = meta;
  const landed = await page.evaluate(cycle => {
    PHASE.ptr = cycle; PHASE.ptrSunset = false; setView(false); syncControls();
    const list = { ...TIER_SOURCES[0], id: "fixture-ptr", name: "Fixture list", era: "ptr", pages: ["raid", "mplus"].map(bracket => ({ bracket, seasonVerified: PHASE.liveSeason })) };
    TIER_SOURCES.push(list);
    PTR_TIER_IDS.add(list.id);
    for (const b of ["raid", "mplus"]) for (const s of SPECS) if (s.ratings?.[b]) s.ratings[b][list.id] = "A";
    // Between cycles every series shares one empty list of names, so none can land.
    if (PTRNAMES.raidTestingScore === PTRNAMES.robydoby) return false;
    for (const role of ["DPS", "Healer", "Tank"]) PTRNAMES.raidTestingScore[role] = "UI test PTR score";
    SPECS.find(s => s.role === "DPS").metrics.push({ name: "UI test PTR score", bracket: "raid", source: "warcraftlogs", value: 50, unit: "/100", rank: null, n: 5, asOf: PHASE.liveSince });
    return true;
  }, ALL_CYCLE);
  await page.click("#allbtn");
  const live = await page.evaluate(() => seasonNameOf(PHASE.liveSeason));
  for (const bracket of ["raid", "mplus"]) {
    const read = async () => Object.fromEntries(await page.$$eval("table.alltab thead tr:first-child th[data-k]", ths => ths.map(th => [th.dataset.k,
      { chip: th.querySelector(".seasontag")?.textContent ?? "", says: th.querySelector("button").getAttribute("aria-label") }])));
    const spoken = heads => { for (const [key, { chip, says }] of Object.entries(heads)) if (chip) assert.ok(says.endsWith(`, ${chip}`), `${key} is spoken with it: "${says}"`); };
    await page.click(`#all-bkt button[data-bkt="${bracket}"]`);
    await page.click('#all-era [data-aera="live"]');
    const now = await read();
    assert.equal(now.consensus.chip, live, "the average is the live season's");
    assert.ok(!now["fixture-ptr"] && !now.projection, "a test-realm list and our estimate are not among the live columns");
    spoken(now);
    await page.click('#all-era [data-aera="ptr"]');
    const heads = await read();
    if (!switched(meta)) assert.equal(heads.consensus.chip, `${meta.phases.liveLabel} average`, "today's letters say so beside ours");
    assert.equal(heads["c:conf"].chip, "our estimate");
    assert.equal(heads.projection.chip, frozenForecast ? `saved ${frozenForecast.date}` : "our estimate");
    if (!switched(meta)) assert.equal(heads["c:delta"].chip, "our estimate");
    assert.equal(heads["c:takes"].chip, `on ${ALL_CYCLE.label}`);
    for (const key of ["m:roby", "m:ptr", "m:vapool", "m:dummy", "m:d1", "m:d5", "m:keys"].filter(key => heads[key]))
      assert.equal(heads[key].chip, `${ALL_CYCLE.label} test`, `${key} is a test-realm result`);
    assert.equal(heads["fixture-ptr"].chip, `${ALL_CYCLE.label} list`, "a test-realm list never names the live season");
    if (landed && bracket === "raid") assert.ok(heads["m:ptr"], "sanity: the landed score has its column");
    spoken(heads);
  }
  if (!landed) t.diagnostic("no PTR cycle is open: no test-realm column could land");
  assert.match(await page.locator("#all-ov .wcl-legend").textContent(), /“Test PTR test” means results from the test realm, before release\./);
});

/* Audit 2026-12-07. The page read its hash at load and never again, so a deep link followed
   in a tab already on the site changed the address and nothing else. */
test("a deep link followed in an open tab is applied; an in-page anchor and the page's own writes are not", skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted);
    await page.evaluate(() => { window.__sameDocument = true; location.hash = "role=Healer"; });
    await page.waitForFunction(() => !window.__sameDocument && typeof state !== "undefined"
      && state.role === "Healer" && document.querySelectorAll(".row").length > 0);
    const roles = await page.$$eval(".row", rows => rows.map(r => SPECS[Number(r.dataset.idx)].role));
    assert.ok(roles.length > 0 && roles.every(r => r === "Healer"), "the linked filter is on screen");

    await page.evaluate(() => { window.__sameDocument = true; location.hash = "main"; });
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => window.__sameDocument), true, "the skip link's anchor does not reload the page");

    await page.click('#roleseg button[data-role="Tank"]');
    await page.waitForTimeout(400);
    // Between cycles the page has one era, live, and its links say so.
    const { ptr, ptrSunset } = payload().meta.phases, era = ptr && !ptrSunset ? "" : "era=live&";
    assert.deepEqual(await page.evaluate(() => ({ same: window.__sameDocument, role: state.role, hash: location.hash })),
      { same: true, role: "Tank", hash: `#${era}role=Tank` }, "a control still writes the address without a reload");
  } finally { await page.close(); }
});

/* Audit 2026-12-23. While a cycle is open, the page's title and description promise its
   forecast. The chip in the bar was plain text, and nothing in the served page led there. */
ui("the forecast summary gives the forecast's own letters and opens it in place", async page => {
  await page.setViewportSize({ width: 375, height: 812 });
  const summary = page.locator("#forecast-summary");
  const { ptr, ptrSunset } = payload().meta.phases;
  if (ptrSunset || !ptr) {
    assert.deepEqual([await summary.count(), await page.locator(".topbar span.patchchip").count()], [0, 1], "between cycles the chip names the patch in plain text");
    return;
  }
  assert.equal(await page.locator(".patchchip").count(), 0, "the patch switch names both patches, so no chip repeats them");

  // Every letter in the summary is the forecast's own, beside today's live one.
  const rows = await summary.locator("tbody tr").evaluateAll(trs => trs.map(tr => [...tr.cells].map(cell => cell.textContent.trim())));
  const read = (s, b) => hasRead(s.projection?.[b]) ? s.projection[b].tier : "No read";
  const chance = (s, b) => read(s, b) === "No read" || s.projection[b].parts?.chancePct == null ? "" : ` ${s.projection[b].parts.chancePct}%`;
  const alone = (s, b) => read(s, b) !== "No read" && s.projection[b].confidence === "prior-only" ? " live data only" : "";
  const want = payload().specs.filter(s => ["raid", "mplus"].some(b => read(s, b) !== "No read"))
    .map(s => [`${s.spec} ${s.class}`, s.role, ...["raid", "mplus"].map(b => `${read(s, b)}${chance(s, b)} (live ${s.consensus?.[b]?.tier ?? "—"})${alone(s, b)}`)]);
  assert.deepEqual(rows.sort(), want.sort());
  // The best of each role come first in the forecast view too, in the same order and with the same letters.
  const best = await summary.locator("li").evaluateAll(lis => lis.map(li => [...li.querySelectorAll("a")].map(a => [a.textContent, a.nextElementSibling.textContent])));
  const listed = await page.evaluate(() => {
    const was = { source: state.source, role: state.role, sort: state.sort }, out = [];
    for (const role of ["DPS", "Healer", "Tank"]) for (const bracket of ["raid", "mplus"]) {
      Object.assign(state, { source: "projection", role, sort: bracket });
      render();
      const names = [...document.querySelectorAll(".row")].map(r => SPECS[r.dataset.idx]).filter(s => forecastOf(s, bracket)).map(s => [`${s.spec} ${s.class}`, s.projection[bracket].tier]);
      if (names.length) out.push(names);
    }
    Object.assign(state, was);
    render();
    return out;
  });
  assert.deepEqual(best, listed.map((names, i) => names.slice(0, best[i]?.length)));
  const targets = await summary.locator("li a").evaluateAll(as => as.map(a => [a.textContent, a.getAttribute("href")]));
  for (const [name, href] of targets) assert.equal(href, specPageName(payload().specs.find(s => `${s.spec} ${s.class}` === name)));
  assert.ok(best.every(names => names.length >= 1 && names.length <= 5));

  await page.evaluate(() => { window.sameDocument = true; });
  await page.locator("#roleseg [data-role=Healer]").click();
  assert.equal(await summary.locator("a.go").getAttribute("href"), "#src=projection&era=ptr", "a copied link is the forecast's own address");
  {
    assert.ok(await summary.isVisible(), "the summary stands under the live grid");
    await summary.locator("a.go").click();
    const now = await page.evaluate(() => ({ same: window.sameDocument, source: state.source, era: state.era, role: state.role, focus: document.activeElement.id,
      address: Object.fromEntries(new URLSearchParams(location.hash.slice(1))) }));
    assert.deepEqual(now, { same: true, source: "projection", era: "ptr", role: "Healer", focus: "matrix", address: { src: "projection", era: "ptr", role: "Healer" } });
    assert.equal(await summary.isVisible(), false, "and makes way for the forecast itself");
    await page.waitForFunction(() => window.scrollY === 0);
    await pickSource(page, "consensus");
  }
});

/* The audit's second look: without scripts the way to the forecast changed the address and nothing else.
   The served table's caption links the summary instead, since the bar's chip left (2026-12-29). With
   scripts that address means the forecast, so a reader who tapped it before the page was ready, or saved
   it, gets the forecast too. */
test("the served table's forecast link works without scripts, before the page is ready and from a saved address", skipOpts, async t => {
  const { ptr, ptrSunset } = payload().meta.phases;
  if (ptrSunset || !ptr) return t.skip("no open cycle, so there is no forecast to link");
  await ensureBrowser();
  const file = "file://" + DIST, phone = { viewport: { width: 375, height: 700 } };

  const off = await browser.newContext({ ...phone, javaScriptEnabled: false });
  try {
    const page = await off.newPage();
    await page.goto(file);
    // Texts the script fills are already in the served page (audit 2026-12-25).
    for (const gap of await page.locator(".fcpatch").allTextContents()) assert.notEqual(gap.trim(), "");
    await page.locator(".sgrid caption a").click();
    const heading = await page.locator("#forecast-summary h2").boundingBox();
    assert.ok(heading.y >= 0 && heading.y + heading.height <= 700, `without scripts it leads to the summary (its heading is at ${Math.round(heading.y)} of 700)`);

    // Its table fits a small phone, even with the longest cell in every place.
    await page.locator("#forecast-summary details > summary").click();
    const cells = await page.evaluate(() => [...document.querySelectorAll(".fctable td:nth-child(n+3)")].map(td => {
      if (!td.querySelector(".alone")) td.insertAdjacentHTML("beforeend", ' <span class="alone">live data only</span>');
      return td.textContent;
    }));
    for (const width of cells.length ? [375, 340, 320] : []) {
      await page.setViewportSize({ width, height: 700 });
      assert.deepEqual(await page.evaluate(() => { const { scrollWidth, clientWidth } = document.documentElement, table = document.querySelector(".fctable");
        return { over: scrollWidth - clientWidth, pastItsBox: Math.max(0, table.offsetWidth - table.parentElement.clientWidth),
          spilling: [...table.querySelectorAll("td")].filter(td => td.scrollWidth > td.clientWidth).length }; }),
      { over: 0, pastItsBox: 0, spilling: 0 }, `the forecast table at ${width}px`);
    }
  } finally { await off.close(); }

  for (const early of [true, false]) {
    const page = await browser.newPage(phone);
    try {
      // One tap, the moment the link exists. Firefox follows it only once the page is ready, and
      // then the page loads again, with the address in place.
      if (early) await page.addInitScript(() => location.hash || new MutationObserver((_, watch) => {
        const link = document.querySelector(".sgrid caption a");
        if (link) { watch.disconnect(); link.click(); }
      }).observe(document, { childList: true, subtree: true }));
      await page.goto(file + (early ? "" : "#forecast-summary"), { waitUntil: "commit" });
      await page.waitForFunction(() => document.documentElement.classList.contains("booted") && state.source === "projection", null, { timeout: 8000 }).catch(() => {});
      assert.deepEqual(await page.evaluate(() => ({ source: state.source, era: state.era, address: location.hash })),
        { source: "projection", era: "ptr", address: "#src=projection&era=ptr" }, early ? "a tap before the page is ready" : "a saved address");
    } finally { await page.close(); }
  }
});

/* The claim itself must be in plain sight, never only behind "How it works" (2026-12-28). A saved
   forecast is a record: its strip gives the date instead of "early evidence". */
const stripSays = (text, frozen) => {
  const line = text.replace(/\s+/g, " ").toLowerCase();
  for (const words of ["our forecast", "not a source", frozen ? `saved ${frozen.date}, before release` : "early evidence, not settled fact"]) assert.ok(line.includes(words), `"${words}" is missing from "${line}"`);
};

/* The rows' marks are explained where a reader asks how the forecast works, not only in the
   legend. A saved forecast's rows have none. */
const explainsMoves = (text, frozen, phases) => frozen ? assert.doesNotMatch(text, /▲|▼/)
  : assert.ok(text.includes(`“▲ up” and “▼ down” mark letters that ${fcPatchOf({ phases })} evidence moved away from today's. A letter can differ from today's without either, because every spec starts at the average for its role.`), text);

/* Audit 2026-12-07. The forecast note ran to five lines on a phone, which put the PTR view's
   first card past the opening screen (715 to 831px of 812). The default-view test above
   never saw it. */
test("the phone opening screen fits a complete card in the PTR view, with the forecast note in the PTR chip", skipOpts, async t => {
  const { phases, frozenForecast } = payload().meta;
  if (!phases.ptr || phases.ptrSunset) return t.skip("no open cycle");
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 375, height: 812 }, hasTouch: true,
    ...(ENGINE !== "firefox" ? { isMobile: true } : {}) });
  try {
    await page.goto("file://" + DIST + "#era=ptr");
    await page.waitForFunction(pageStarted);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => state.source), "projection", "the PTR tab opens on the forecast");
    assert.equal(await page.locator("#viewnote").isVisible(), false, "no second block for the forecast note on a phone");
    const chip = page.locator("#ptrcaveat .cv-fold"), summary = page.locator("#ptrcaveat .cv-fold > summary");
    stripSays(await summary.innerText(), frozenForecast);
    const box = await page.locator(".row").first().boundingBox();
    assert.ok(box.y + box.height <= 812, `a whole card is visible without scrolling (bottom ${Math.round(box.y + box.height)})`);
    await summary.click();
    const body = await chip.locator(".cv-fcbody").innerText();
    assert.match(body, /\. Open a spec, then Full details, for the odds of reaching S or A\./);
    assert.match(body, frozenForecast ? /Our .* forecast, saved on .*, before release\./i : /Our own forecast — each spec starts at the average for its role/i, "the chip opens to what the forecast is made of");
    assert.match(body, /A projection, not a source: it never feeds the consensus\./);
    explainsMoves(body, frozenForecast, phases);
    await page.evaluate(() => render());
    assert.equal(await chip.evaluate(el => el.open), true, "a re-render keeps it open");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
    // The live table prints nothing from the test realm, so it carries no strip about it.
    await pickSource(page, "consensus");
    assert.equal(await page.locator("#ptrcaveat").isVisible(), false);
  } finally { await page.close(); }
});

ui("desktop keeps the forecast explanation in a single PTR disclosure", async (page, t) => {
  const { phases, frozenForecast } = payload().meta;
  if (!phases.ptr || phases.ptrSunset) return t.skip("no open cycle");
  assert.equal(await page.locator("#viewnote").isVisible(), false);
  const chip = page.locator("#ptrcaveat .cv-fold"), summary = chip.locator(":scope > summary");
  assert.equal(await chip.isVisible(), true);
  stripSays(await summary.innerText(), frozenForecast);
  const body = chip.locator(".cv-fcbody");
  assert.equal(await body.isVisible(), false);
  await summary.click();
  assert.equal(await body.isVisible(), true);
  const text = await body.innerText();
  assert.match(text, frozenForecast ? /Our .* forecast, saved on .*, before release\./i : /Our own forecast — each spec starts at the average for its role/i);
  assert.match(text, /A projection, not a source: it never feeds the consensus\./);
  assert.match(text, /\. Open a spec, then Full details, for the odds of reaching S or A\./, "the live grades are in the rows, so they are no reason to open one");
  explainsMoves(text, frozenForecast, phases);
  assert.doesNotMatch(await page.locator("#viewnote").textContent(), /▲|▼/, "the key to the marks belongs only in the fold");
}, "#src=projection");

/* Audit 2026-12-07. 74 of the 198 takes the live view showed that day were dated before
   Season 2 opened, with nothing saying so. */
test("a take or meta read dated before the live season says so in visible text", skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted);
    const found = await page.evaluate(() => {
      state.source = "consensus"; state.era = "live"; render();
      // The build leaves most of these out since 2026-12-25, so plant one of each kind.
      const s = SPECS[0], old = { class: s.class, spec: s.spec, creator: "Fixture", date: "2020-01-02", sentiment: "neutral", url: "https://youtu.be/fixture", patchContext: "Season 1" };
      CREATOR_TAKES.push({ ...old, claim: "Old take" }); META_NOTES.push({ ...old, note: "Old note" });
      openRowFor(s.class, s.spec);
      const mine = visibleTakesFor(s), notes = visibleOpinions(META_NOTES, s);
      const drawer = document.querySelector(".row.open .drawer");
      const takeRows = [...drawer.querySelectorAll(".setrow.fresh-item[id*='take']")];
      return { season: seasonNameOf(PHASE.liveSeason),
        expected: mine.map(t => t.date < PHASE.liveSince),
        shown: takeRows.map(r => r.querySelector(".seasontag.old")?.textContent ?? null),
        metaExpected: notes.filter(n => n.date < PHASE.liveSince).length,
        tags: drawer.querySelectorAll(".setrow .mnote > .seasontag.old").length };
    });
    assert.ok(found.expected.at(-1) && found.metaExpected, "the planted opinions are old ones, and the oldest comes last");
    assert.equal(found.shown.length, found.expected.length, "every visible take has a row");
    found.expected.forEach((old, i) => assert.equal(found.shown[i], old ? `· before ${found.season}` : null,
      `take ${i}: ${old ? "marked" : "not marked"}`));
    assert.equal(found.tags, found.expected.filter(Boolean).length + found.metaExpected, "meta reads carry the same mark");
  } finally { await page.close(); }
});

/* Audit 2026-12-25 (B8, G3): the drawer listed opinions oldest first and printed our notes about
   the record in full. The build now splits and trims them (test/opinions.test.mjs); this holds
   what the drawer does with the result, on planted opinions, on a desktop and a phone. */
for (const width of [1280, 375]) test(`creator opinions: newest first, with a fold for the rest and a count of those left out (${width}px)`, skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width, height: 812 } });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted);
    const view = era => page.evaluate(era => {
      state.source = era === "ptr" ? "projection" : "consensus"; state.era = era; render();
      openRowFor(SPECS[0].class, SPECS[0].spec);
      const boxes = [...document.querySelectorAll(".row.open .drawer .srcbreak")];
      const box = name => boxes.find(b => b.querySelector(".d-h").textContent.startsWith(name));
      return ["Creator takes", "Meta outlook"].map(name => box(name) && {
        said: [...box(name).querySelectorAll(".setrow .pct")].map(e => e.firstChild.textContent.trim()),
        older: box(name).querySelector(".setbox > p")?.textContent ?? null });
    }, era);
    await page.evaluate(() => {
      PHASE.ptr = { marker: "test-ptr", label: "Test PTR", since: "2030-01-01" }; PHASE.ptrSunset = false;
      const s = SPECS[0], base = { class: s.class, spec: s.spec, creator: "Fixture", sentiment: "neutral", patchContext: "Season 2 live" };
      const link = { url: "https://youtu.be/fixture" };
      CREATOR_TAKES.length = META_NOTES.length = 0;
      CREATOR_TAKES.push(
        { ...base, ...link, date: "2030-01-05", claim: "Live one", contextMore: "Measured on dummies only." },
        { ...base, date: "2030-01-09", claim: "Same day, first", patchContext: "test-ptr — outlook", via: "discord", sourceLabel: "Fixture (Server #chat) — Discord" },
        { ...base, ...link, date: "2030-01-09", claim: "Same day, second", patchContext: "test-ptr — outlook" },
        { ...base, ...link, date: "2030-01-07", claim: "Preview", patchContext: "9.9.5 PTR preview — notes", beforePatch: "9.9.5" });
      META_NOTES.push({ ...base, ...link, date: "2030-01-02", note: "Note one" }, { ...base, ...link, date: "2030-01-03", note: "Note two" });
      s.olderOpinions = { takes: 3, metaNotes: 1 };
    });
    const season = await page.evaluate(() => seasonNameOf(PHASE.liveSeason));
    const older = [`3 older opinions from before ${season} are not listed.`, `1 older opinion from before ${season} is not listed.`];
    assert.deepEqual(await view("both"), [{ said: ["Same day, first", "Same day, second", "Preview", "Live one"], older: older[0] }, { said: ["Note two", "Note one"], older: older[1] }]);
    assert.deepEqual((await view("ptr"))[0], { said: ["Same day, first", "Same day, second"], older: null }, "the PTR view leaves none of its own out");
    assert.deepEqual((await view("live"))[0], { said: ["Preview", "Live one"], older: older[0] });

    const row = page.locator(".row.open");
    await openFullDetails(page);
    await row.locator(".dfold > summary", { hasText: /^Creator takes$/ }).click();
    assert.match(await row.locator(".setrow", { hasText: "Preview" }).innerText(), /9\.9\.5 PTR preview — notes · written before 9\.9\.5 shipped/);
    const fold = row.locator(".ctxmore");
    assert.equal(await fold.count(), 1, "only an opinion with more to say has a fold");
    assert.equal(await fold.getByText("Measured on dummies only.").isVisible(), false);
    const summary = fold.locator("summary");
    assert.ok((await summary.boundingBox()).height >= 24, "the fold is a 24px target");
    await summary.press("Enter");
    assert.equal(await fold.getByText("Measured on dummies only.").isVisible(), true);
    const box = await fold.boundingBox(), drawer = await row.locator(".drawer").boundingBox();
    assert.ok(box.y + box.height <= drawer.y + drawer.height + 1, "the drawer grows with the open fold");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= width, "nothing runs off the side");
  } finally { await page.close(); }
});

/* Audit 2026-12-07 (finding 6): the page had one heading, and a row's accessible name was
   everything inside it, the open drawer included. */
test("the page has headings to navigate by, and a row names itself", skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted);
    assert.equal(await page.locator("main h2.vh").first().textContent(), "Spec grid", "the grid has a heading");
    const heads = await page.$$eval("main + footer h2", hs => hs.map(h => h.textContent.trim()));
    assert.ok(heads.some(h => /^Sources/.test(h)) && heads.some(h => /^Creators/.test(h)), `footer sections are headings: ${heads}`);
    const row = page.locator(".row").first();
    const facts = await row.evaluate(el => { const s = SPECS[Number(el.dataset.idx)];
      return { spec: s.spec, cls: s.class, role: s.role, tiers: [...el.querySelectorAll(".tier")].map(t => t.textContent.trim()) }; });
    const trigger = row.locator("button.spec-txt");
    const label = await trigger.getAttribute("aria-label");
    assert.ok(label.startsWith(`${facts.spec} ${facts.cls}, ${facts.role}. Overall `), label);
    // Compared as strings: a RegExp built from page text would need every metacharacter escaped.
    const said = /Raid (.*), Mythic\+ (.*)\.$/.exec(label);
    assert.ok(said && said[1].endsWith(facts.tiers[0]) && said[2].endsWith(facts.tiers[1]),
      `the label carries the letters the row shows: ${label} vs ${facts.tiers}`);
    await row.locator(".clscell").click();
    await page.waitForFunction(() => document.querySelector(".row .spec-txt").getAttribute("aria-expanded") === "true");
    assert.equal(await trigger.getAttribute("aria-label"), label, "opening the drawer does not change the row's name");
    const star = await row.locator(".starbtn").boundingBox();
    // Firefox reports 23.99997 for a 24px box.
    assert.ok(Math.round(star.width) >= 24 && Math.round(star.height) >= 24,`the star is a 24px target on a mouse (${star.width}x${star.height})`);
  } finally { await page.close(); }
});

/* 2026-12-08: the build writes the grid into #matrix as a plain table, so the page names
   every spec before any script runs. With scripts off it must be visible and say what the
   drawn grid says by default; with scripts on it must be gone, not drawn beside the rows. */
test("static grid: readable with scripts off, replaced with scripts on", skipOpts, async () => {
  await ensureBrowser();
  const off = await browser.newContext({ viewport: { width: 375, height: 812 }, javaScriptEnabled: false });
  let staticRows;
  try {
    const page = await off.newPage();
    await page.goto("file://" + DIST);
    const table = page.locator("#matrix table.sgrid");
    assert.equal(await table.count(), 1, "one static table in the grid mount");
    assert.ok(await table.isVisible(), "the table is visible, not hidden text");
    assert.equal(await page.locator(".row").count(), 0, "no drawn row without scripts");
    assert.equal(await page.locator('#search').isVisible(), false, 'no inactive search box');
    assert.equal(await page.locator('.controls').isVisible(), false, 'no inactive controls');
    assert.match(await page.locator('h1').textContent(), /WoW Midnight/);
    if(payload().meta.forecastReport) assert.ok(await page.locator('footer a[href="forecast-report.html"]').isVisible());
    const box = await table.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 375.5, `the table fits a 375px screen (${box.x} + ${box.width})`);
    const lastCell = await table.locator("tbody tr").first().locator("td").last().boundingBox();
    assert.ok(lastCell.x + lastCell.width <= 375.5, "its last column is on screen");
    await page.setViewportSize({width:320,height:680});
    const compact = await table.boundingBox();
    assert.ok(compact.x + compact.width <= 320.5, "all five columns fit on a small phone");
    staticRows = await table.locator("tbody tr").evaluateAll(trs => trs.map(tr => [...tr.cells].map(c => c.textContent.trim())));
    assert.ok((await table.locator("caption").textContent()).includes(`Latest snapshot ${payload().meta.latestSnapshot}`),
      "the caption dates the letters by the payload's latest snapshot");
    /* 2026-12-08 (owner decision): each spec name links to that spec's own page, and these
       are the table's only links. The cell's text is still the name alone (read above), the
       link is named in full, and its address is a page the build wrote. */
    const links = await table.locator("tbody a").evaluateAll(as => as.map(a => ({ href: a.getAttribute("href"), label: a.getAttribute("aria-label"),
      text: a.textContent, cell: a.parentElement.tagName + (a.parentElement.cellIndex ?? "") })));
    assert.deepEqual(links.map(l => [l.text, l.label, l.cell]), staticRows.map(r => [r[0], `${r[0]} ${r[1]}`, "TH0"]), "one link a row, on the spec name, named spec then class");
    assert.deepEqual(links.map(l => l.href), staticRows.map(r => `specs/${specPageSlugOf(r[0], r[1])}.html`), "each goes to its own spec page");
    for (const l of links) assert.ok(existsSync(path.join(ROOT, "dist", ...l.href.split("/"))), `${l.href} is a page the build wrote`);
    assert.equal(new Set(links.map(l => l.href)).size, links.length, "no two specs share a page");
  } finally { await off.close(); }
  assert.equal(staticRows.length, payload().specs.length, "every spec has a static row");

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.goto("file://" + DIST);
    await page.waitForFunction(pageStarted);
    assert.equal(await page.locator("table.sgrid").count(), 0, "the static table is gone once the grid is drawn");
    assert.equal(await page.locator("#matrix > .row[data-idx]").count(), staticRows.length, "and every spec is drawn once");
    // The default view (consensus, overall order within role) matches the static table.
    const drawn = await page.locator("#matrix > .row[data-idx]").evaluateAll(rows => rows.map(row => [
      row.querySelector(".spec-txt").textContent, row.querySelector(".cls").textContent, row.querySelector(".rolecell").title,
      ...[...row.querySelectorAll(".tier")].map(t => t.textContent.trim())]));
    assert.deepEqual(drawn, staticRows, "same specs, same letters, same order as the grid's default view");
    // The static table's links went with it. The footer's folded "Spec pages" list is the
    // drawn page's way to the same 40 pages: closed until asked for, then every link on screen.
    const fold = page.locator("details.specpages");
    assert.equal(await fold.count(), 1, "one spec-page list in the drawn page");
    assert.equal(await fold.evaluate(d => d.open), false, "folded by default");
    const listed = await fold.locator("a").evaluateAll(as => as.map(a => [a.getAttribute("href"), a.textContent]));
    assert.deepEqual(listed.map(l => l[0]).sort(), staticRows.map(r => `specs/${specPageSlugOf(r[0], r[1])}.html`).sort(), "the same 40 pages the static table linked");
    assert.deepEqual(listed.map(l => l[1]).sort(), staticRows.map(r => `${r[0]} ${r[1]}`).sort(), "each named spec then class");
    assert.equal(await page.locator("a[href^='specs/']:not(#forecast-summary li a)").count(), listed.length, "and none elsewhere in the drawn page but the forecast section's best specs");
    await fold.locator("summary").click();
    assert.equal(await fold.evaluate(d => d.open), true, "the summary opens it");
    assert.ok(await fold.locator("a").first().isVisible() && await fold.locator("a").last().isVisible(), "its links are on the page once open");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "the open list adds no sideways scroll");
  } finally { await page.close(); }
});

/* 2026-12-08: one static page per spec (dist/specs/<spec>-<class>.html), so a search for
   one spec has a page of its own. Read here the way a visitor meets them: scripts off, on a
   phone-width screen, all 40. A page's letters must be the letters the tracker's grid draws
   for that spec, and its way back must be the address that opens that spec's drawer, by the
   tracker's own slugOf rather than a restatement of it. */
const specPageSlugOf = (spec, cls) => `${spec} ${cls}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const specPageFile = (spec, cls) => path.join(ROOT, "dist", "specs", `${specPageSlugOf(spec, cls)}.html`);

test("spec pages: all 40 show the grid's letters, fit a phone and run no script", skipOpts, async () => {
  await ensureBrowser();
  // What the tracker draws by default, and the drawer address its own slugOf gives each spec.
  const tracker = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  let drawn;
  try {
    await tracker.goto("file://" + DIST);
    await tracker.waitForFunction(pageStarted);
    drawn = await tracker.locator("#matrix > .row[data-idx]").evaluateAll(rows => rows.map(row => { const s = SPECS[Number(row.dataset.idx)];
      return { spec: s.spec, cls: s.class, role: s.role, hash: slugOf(s), tiers: [...row.querySelectorAll(".tier")].map(t => t.textContent.trim()) }; }));
  } finally { await tracker.close(); }
  const data = payload();
  assert.equal(drawn.length, data.specs.length, "every spec is drawn");
  const season = `Season ${data.meta.phases.seasonOrder.indexOf(data.meta.phases.liveSeason) + 1}`;

  const off = await browser.newContext({ viewport: { width: 375, height: 812 }, javaScriptEnabled: false });
  try {
    const page = await off.newPage();
    for (const row of drawn) {
      const who = `${row.spec} ${row.cls}`;
      assert.ok(existsSync(specPageFile(row.spec, row.cls)), `${who} has a page`);
      /* The default wait (load), never "domcontentloaded": WebKit applies no stylesheet at
         all, the page's own inline one included, while a linked stylesheet ahead of it is
         still loading (the fonts used one until 2026-12-21), so an earlier read measures an unstyled page (the button read 17px
         tall there, 2026-12-08). `styled` makes that failure name itself if it comes back. */
      await page.goto("file://" + specPageFile(row.spec, row.cls));
      const seen = await page.evaluate(() => {
        const letter = key => document.querySelector(`[data-letter="${key}"]`)?.textContent.trim() ?? null;
        const root = document.documentElement;
        return {
          title: document.title, h1: [...document.querySelectorAll("h1")].map(h => h.textContent.trim()),
          cons: [letter("cons-raid"), letter("cons-mplus")], lede: [letter("lede-raid"), letter("lede-mplus")],
          lists: [...document.querySelectorAll("table.ratings tbody tr:not(.consrow) th")].map(th => th.textContent.trim()),
          back: [...document.querySelectorAll("a.open")].map(a => a.getAttribute("href")),
          backText: document.querySelector("a.open")?.textContent.trim() ?? "",
          backBox: (r => r ? [Math.round(r.width), Math.round(r.height)] : null)(document.querySelector("a.open")?.getBoundingClientRect()),
          scripts: document.querySelectorAll("script").length,
          styled: getComputedStyle(document.querySelector("a.open") ?? document.body).display !== "inline",
          scrollW: root.scrollWidth, clientW: root.clientWidth,
          wide: [...document.querySelectorAll("main *")].filter(e => e.getBoundingClientRect().right > root.clientWidth + 0.5).map(e => e.tagName + "." + e.className).slice(0, 5),
          numberRows: document.querySelectorAll("tr[data-number]").length,
          numbersWithoutSourceOrDate: [...document.querySelectorAll("tr[data-number]")].filter(tr => !tr.querySelector(".msrc b")?.textContent.trim() || !tr.querySelector(".msrc time[datetime]")).length,
          lettersInNumbers: document.querySelectorAll("table.numbers [data-letter], table.numbers .tier").length,
        };
      });
      // The page's letters are the grid's. A dash in the grid is a dash here, and then the
      // lede says so in words instead of showing a letter.
      assert.deepEqual(seen.cons, row.tiers, `${who}: the page's consensus letters are the grid's`);
      assert.deepEqual(seen.lede, row.tiers.map(t => t === "—" ? null : t), `${who}: the opening sentence repeats them`);
      assert.deepEqual(seen.h1, [`${who} tier list`], `${who}: one heading, naming the spec`);
      assert.ok(seen.title.startsWith(`${who} Tier List`) && seen.title.includes(season), `${who}: the title names spec, class and season (${seen.title})`);
      // The way back opens this spec's drawer: the address is the tracker's own slugOf.
      assert.deepEqual(seen.back, [`../#spec=${row.hash}`], `${who}: the button goes to this spec's drawer`);
      assert.equal(seen.backText, `Open ${who} in the tracker`);
      assert.ok(seen.styled, `${who}: the page's stylesheet was applied before it was measured`);
      assert.ok(seen.backBox && seen.backBox[1] >= 40, `${who}: the button is a comfortable target (${seen.backBox})`);
      assert.equal(seen.scripts, 0, `${who}: no script`);
      assert.ok(seen.scrollW <= seen.clientW, `${who}: no sideways scroll at 375px (${seen.scrollW} > ${seen.clientW})`);
      assert.deepEqual(seen.wide, [], `${who}: nothing runs past the right edge`);
      assert.equal(seen.numbersWithoutSourceOrDate, 0, `${who}: every number names its source and its date`);
      assert.equal(seen.lettersInNumbers, 0, `${who}: no number is drawn as a letter`);
      // Each list row is a list that counts for this spec in the payload, by name.
      const spec = data.specs.find(s => s.class === row.cls && s.spec === row.spec);
      const counted = data.sources.filter(s => s.kind === "tier-list" &&
        ["raid", "mplus"].some(b => (spec.consensus?.[b]?.perSource ?? []).some(p => p.source === s.id))).map(s => s.name);
      assert.deepEqual(seen.lists, counted, `${who}: one row per list that counts, in registry order`);
    }
  } finally { await off.close(); }
});

test("role rankings fit a small phone and link only their own specs with scripts off", skipOpts, async () => {
  await ensureBrowser();
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  try {
    for (const role of ["DPS", "Tank", "Healer"]) {
      await page.goto("file://" + path.join(ROOT, "dist", "roles", role.toLowerCase() + ".html"));
      const specs = payload().specs.filter(s => role === s.role);
      const expected = specs.map(s => `../specs/${specPageSlugOf(s.spec, s.class)}.html`).sort();
      for (const bracket of ["raid", "mplus"]) {
        const table = page.locator(`table[aria-labelledby="${bracket}"]`);
        const links = await table.locator("a:not(.pair-link)").evaluateAll(els => els.map(el => el.getAttribute("href")));
        assert.deepEqual(links.sort(), expected);
        const rated = specs.filter(s => s.consensus?.[bracket]?.tier).map(specHashSlug);
        const pairs = await table.locator("a.pair-link").evaluateAll(els => els.map(el => el.getAttribute("href")));
        assert.equal(pairs.length, rated.length > 1 ? rated.length : 0);
        for (const href of pairs) {
          const [, own, peer, sort] = href.match(/^\.\.\/#cmp=([^,]+),([^,&]+)&sort=(raid|mplus)&from=role$/) ?? [];
          assert.equal(sort,bracket);
          assert.ok(own !== peer && rated.includes(own) && rated.includes(peer), href);
        }
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }
  } finally { await page.close(); }
});

test("spec pages: the link back opens that spec's drawer on the tracker", skipOpts, async t => {
  await ensureBrowser();
  const data = payload();
  // Three shapes of name: one word each, a two-word spec, a two-word class.
  const picks = [["Mage", "Frost"], ["Hunter", "Beast Mastery"], ["Death Knight", "Unholy"]]
    .map(([cls, spec]) => data.specs.find(s => s.class === cls && s.spec === spec)).filter(Boolean);
  if (!picks.length) { t.skip("none of the three sample specs is in this payload"); return; }
  for (const s of picks) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on("pageerror", e => errors.push(String(e.message)));
    try {
      // The link names the site root, so follow it on a web address, by the preview's own rules.
      const site = "https://tracker.test";
      await page.route(site + "/**", async route => {
        const file = await fileFor(new URL(route.request().url()).pathname);
        return file ? route.fulfill({ contentType: file.type, body: readFileSync(path.join(ROOT, "dist", ...file.name.split("/"))) })
          : route.fulfill({ status: 404, body: "" });
      });
      await page.goto(`${site}/${specPageName(s)}`);
      await page.locator("a.open").click();
      await page.waitForFunction(() => document.documentElement.classList.contains("booted") && document.querySelectorAll(".row").length > 0 && document.querySelector('.row:has(.spec-txt[aria-expanded="true"])'), null, { timeout: 15000 });
      const open = await page.evaluate(() => ({
        url: location.href,
        rows: [...document.querySelectorAll('.row:has(.spec-txt[aria-expanded="true"])')].map(r => { const x = SPECS[Number(r.dataset.idx)]; return `${x.spec} ${x.class}`; }),
      }));
      assert.deepEqual(open.rows, [`${s.spec} ${s.class}`], `${s.spec} ${s.class}: its drawer, and only its drawer, is open`);
      assert.ok(open.url.startsWith(site + "/#"), `on the tracker's one address (${open.url})`);
      assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
    } finally { await page.close(); }
  }
});

/* 2026-12-25: the static pages link straight to the forecast view while a cycle is open. */
test("spec and role pages: the forecast link opens the forecast, for that role or that spec", skipOpts, async t => {
  await ensureBrowser();
  const data = payload();
  if (!data.meta.phases?.ptr) { t.skip("no cycle is open, so the pages carry no forecast link"); return; }
  const site = "https://tracker.test";
  const cases = [["Mage", "Frost"], ["Priest", "Holy"], ["Death Knight", "Blood"]]
    .map(([cls, spec]) => data.specs.find(s => s.class === cls && s.spec === spec)).filter(Boolean)
    .flatMap(s => [{ from: specPageName(s), role: s.role, spec: `${s.spec} ${s.class}`, of: [s] },
      { from: `roles/${s.role.toLowerCase()}.html`, role: s.role, of: data.specs.filter(x => x.role === s.role) }])
    .filter(c => forecastLabel(c.of, data.meta.phases)); // no forecast, no link
  for (const { from, role, spec } of cases) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    try {
      await page.route(site + "/**", async route => {
        const file = await fileFor(new URL(route.request().url()).pathname);
        return file ? route.fulfill({ contentType: file.type, body: readFileSync(path.join(ROOT, "dist", ...file.name.split("/"))) })
          : route.fulfill({ status: 404, body: "" });
      });
      await page.goto(`${site}/${from}`);
      await page.locator('a[href^="../#src=projection"]').click();
      await page.waitForFunction(() => document.documentElement.classList.contains("booted") && document.querySelectorAll(".row").length > 0, null, { timeout: 15000 });
      const seen = await page.evaluate(() => ({ source: state.source, era: state.era, role: state.role,
        roles: [...new Set([...document.querySelectorAll(".row[data-idx]")].map(r => SPECS[Number(r.dataset.idx)].role))],
        open: [...document.querySelectorAll('.row:has(.spec-txt[aria-expanded="true"])')].map(r => { const x = SPECS[Number(r.dataset.idx)]; return `${x.spec} ${x.class}`; }) }));
      assert.deepEqual([seen.source, seen.era], ["projection", "ptr"], `${from}: the forecast view`);
      if (spec) assert.deepEqual(seen.open, [spec], `${from}: its own card, and no other`);
      else assert.deepEqual([seen.role, seen.roles, seen.open], [role, [role], []], `${from}: that role alone`);
    } finally { await page.close(); }
  }
});

/* 2026-12-08 (owner choice: GoatCounter). Two things only a browser can show: each kind of
   page asks the counter in its own way and nothing else leaves for it, and a test run never
   reaches the counter, so opening 40 spec pages in three engines records no visit. */
test("visit counter: the tracker injects the pinned script, a spec page asks for one pixel, and a test run reaches neither", skipOpts, async () => {
  await ensureBrowser();
  const toCounter = url => VISIT_COUNTER_HOSTS.includes(new URL(url).hostname);
  const s = payload().specs[0];

  // The tracker: one injected script element, pinned, and its request refused here.
  {
    const { page, errors } = await newPage();
    try {
      const tag = await page.evaluate(() => {
        const all = [...document.querySelectorAll("script[data-goatcounter]")];
        const g = all[0];
        return { count: all.length, endpoint: g?.getAttribute("data-goatcounter"), src: g?.src, integrity: g?.integrity, cross: g?.crossOrigin, isAsync: g?.async,
          counted: typeof window.goatcounter?.count === "function" };
      });
      assert.deepEqual(tag, { count: 1, endpoint: VISIT_COUNTER.endpoint, src: VISIT_COUNTER.script, integrity: VISIT_COUNTER.integrity, cross: "anonymous", isAsync: true, counted: false },
        "one pinned, async counter script; it never ran in a test");
      assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
    } finally { await page.close(); }
  }

  // A spec page, scripts off: exactly one request for the counter, for this page's own
  // path, and it fails because the test browser refuses the host.
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await ctx.newPage();
    const asked = [], failed = [], finished = [];
    page.on("request", r => { if (toCounter(r.url())) asked.push(r.url()); });
    page.on("requestfailed", r => { if (toCounter(r.url())) failed.push(r.url()); });
    page.on("requestfinished", r => { if (toCounter(r.url())) finished.push(r.url()); });
    await page.goto("file://" + specPageFile(s.spec, s.class), { waitUntil: "load" });
    await page.waitForTimeout(300);
    assert.equal(asked.length, 1, "one request for the counter");
    const asks = new URL(asked[0]);
    assert.equal(asks.origin + asks.pathname, VISIT_COUNTER.endpoint, "to the counter's endpoint");
    assert.equal(asks.searchParams.get("p"), "/specs/" + path.basename(specPageFile(s.spec, s.class)), "naming this page's own path");
    assert.deepEqual([...asks.searchParams.keys()].sort(), ["p", "t"], "path and title, nothing else");
    assert.deepEqual(finished, [], "no counter request completes in a test run");
    assert.deepEqual(failed, asked, "the test browser refused it");
    const box = await page.locator(`img[src^="${VISIT_COUNTER.endpoint}"]`).boundingBox();
    assert.ok(box && box.width <= 1 && box.height <= 1, "the pixel takes no room");
  } finally { await ctx.close(); }
});

/* 2026-12-08: the markup below the top bar used to be painted before the script that fills
   it had arrived, so the whole page jumped once the notes, the phone controls fold and the
   grid landed, and again when the web fonts did (layout shift 0.45 on desktop, 0.25 on a
   phone). With scripts on that region is now laid out but not shown until the page has
   drawn itself and its fonts are in. Three things must hold: scripts off holds nothing
   back, the hold covers exactly the region below the bar, and it always lifts, fonts or no
   fonts. */
test("page start: the region below the top bar is held until the page has drawn itself, and always shown", skipOpts, async () => {
  await ensureBrowser();
  const HELD = [".controls", ".pitch", "main"];
  const visibility = page => page.evaluate(sels => sels.map(s => getComputedStyle(document.querySelector(s)).visibility), [...HELD, ".masthead"]);

  // Scripts off: no class is ever set, so nothing is held back.
  const off = await browser.newContext({ viewport: { width: 1440, height: 1000 }, javaScriptEnabled: false });
  try {
    const page = await off.newPage();
    await page.goto("file://" + DIST);
    assert.deepEqual(await visibility(page), ["visible", "visible", "visible", "visible"], "with scripts off everything shows");
    assert.equal(await page.locator("html.js").count(), 0, "no script, no hold");
  } finally { await off.close(); }

  // Scripts on: the hold lifts by itself, and while it is on it covers the region below the
  // bar and nothing else. The second half re-applies it to read the rule, since a local file
  // draws itself too fast to catch it in the act.
  const { page, errors } = await newPage();
  try {
    await page.waitForFunction(() => document.documentElement.classList.contains("booted"), { timeout: 5000 });
    assert.ok(await page.locator("html.js.booted").count(), "the page marks itself started");
    assert.deepEqual(await visibility(page), ["visible", "visible", "visible", "visible"], "once started, everything shows");
    await page.evaluate(() => document.documentElement.classList.remove("booted"));
    assert.deepEqual(await visibility(page), ["hidden", "hidden", "hidden", "visible"], "held: below the bar hidden, the bar itself shown");
    assert.equal(await page.locator(".wrap").evaluate(el => getComputedStyle(el).visibility), "hidden",
      "the wrapper stays hidden as the controls take their space");
    const box = await page.locator("#matrix").boundingBox();
    assert.ok(box && box.height > 0, "held content keeps its layout, so nothing moves when it shows");
    await page.evaluate(() => window.__unveil());
    assert.equal(await page.locator("html.booted").count(), 0, "the lift is one-way: it never re-applies or re-fires");
    await page.evaluate(() => document.documentElement.classList.add("booted"));
    assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
  } finally { await page.close(); }

  // Fonts that never answer, and fonts that fail: the page still shows, in its fallback fonts.
  for (const [what, answer] of [["never answer", () => {}], ["fail", res => res.writeHead(404).end()]]) {
    const site = await serveDist(answer);
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    try {
      const p = await ctx.newPage();
      await p.goto(site.origin, { waitUntil: "commit" });
      await p.waitForFunction(pageStarted, null, { timeout: 15000 });
      await p.waitForFunction(() => document.documentElement.classList.contains("booted"), { timeout: 5000 });
      assert.deepEqual(await visibility(p), ["visible", "visible", "visible", "visible"], `fonts that ${what}: everything still shows`);
      assert.ok(site.asked.some(name => name.startsWith("/fonts/")), "sanity: the page asked for its fonts");
    } finally { await ctx.close(); site.close(); }
  }
});

/* 2026-12-21: the typefaces moved from Google Fonts to this site. Each kind of page must
   be able to load all three from here, under its own policy, and ask no other host for anything
   but the visit counter. */
test("typefaces: all three load from this site on every kind of page, which asks no outside host", skipOpts, async () => {
  await ensureBrowser();
  const site = await serveDist();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  try {
    const kinds = ["", specPageName(payload().specs[0]), "roles/dps.html", "s1.html", "forecast-report.html"].filter(name => existsSync(path.join(ROOT, "dist", name || "index.html")));
    for (const name of kinds) {
      const page = await ctx.newPage(), outside = [];
      page.on("request", r => { const { origin, hostname } = new URL(r.url()); if (/^http/.test(origin) && origin + "/" !== site.origin && !VISIT_COUNTER_HOSTS.includes(hostname)) outside.push(r.url()); });
      await page.goto(site.origin + name);
      // `optional` lets a browser skip a late font for one view, so load each file the page names.
      const families = await page.evaluate(() => Promise.all([...document.styleSheets].flatMap(sheet => [...sheet.cssRules])
        .filter(rule => rule instanceof CSSFontFaceRule)
        .map(async rule => {
          const family = rule.style.getPropertyValue("font-family").replace(/["']/g, "");
          await new FontFace(family, rule.style.getPropertyValue("src")).load();
          return family;
        })));
      assert.deepEqual(families.sort(), ["Cinzel", "Inter", "JetBrains Mono"], name || "the tracker");
      assert.deepEqual(outside, [], `${name || "the tracker"} asked another host`);
      await page.close();
    }
  } finally { await ctx.close(); site.close(); }
});
