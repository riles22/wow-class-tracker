/* The report is static HTML: these checks exercise its native disclosures, links,
   keyboard navigation and responsive tables without requiring a shared dist build. */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { settledForecast } from "./fixtures/settled-forecast.mjs";
import { createForecastReport, renderForecastReport } from "../src/render-forecast-report.mjs";
import { VISIT_COUNTER, withoutVisitCounting } from "../src/analytics.mjs";

const ENGINE = process.env.PLAYWRIGHT_BROWSER || "chromium";
if (!["chromium", "firefox", "webkit"].includes(ENGINE)) throw new Error(`Unknown browser: ${ENGINE}`);
let playwright;
try { playwright = await import("playwright"); } catch { /* Optional browser dependency. */ }
let browser;
const dir = mkdtempSync(path.join(tmpdir(), "forecast-report-ui-"));
const report = createForecastReport(await settledForecast());
const artifact = path.join(dir, "forecast-report.html");
writeFileSync(artifact, renderForecastReport(report));
writeFileSync(path.join(dir, "index.html"), '<!doctype html><title>Tracker return target</title><h1>Tracker</h1>');

after(async () => {
  await browser?.close();
  assert.ok(path.resolve(dir).startsWith(path.resolve(tmpdir()) + path.sep));
  rmSync(dir, { recursive: true, force: true });
});

const ui = (name, fn) => test(name, { skip: !playwright ? "playwright not installed — forecast report UI invariants skipped" : false }, async () => {
  // The report carries the visit pixel; the test browser refuses the counter's hosts.
  browser ??= withoutVisitCounting(await playwright[ENGINE].launch(ENGINE === "chromium" && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}));
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [], requests = [];
  page.on("pageerror", e => errors.push(e.message));
  const stylesheet = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=JetBrains+Mono:wght@400;500;700&family=Inter:wght@400;500;600;700&display=swap";
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  page.on("request", r => {
    if (r.resourceType() === "stylesheet" && r.url() === stylesheet) return;
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  try {
    await page.goto(pathToFileURL(artifact).href);
    await fn(page, requests);
    assert.deepEqual(errors, [], "report has no runtime errors");
    const pixel = VISIT_COUNTER.endpoint + "?p=%2Fforecast-report.html";
    assert.deepEqual(requests.filter(url => !url.startsWith(pixel)), [], "source citations do not request external content on load or disclosure");
    assert.ok(requests.length >= 1, "the page includes its visit pixel (refused in a test run)");
    assert.equal(await page.locator("script").count(), 0);
  } finally { await page.close(); }
});

ui("forecast report shows both summaries and the grade before detailed evidence", async page => {
  const layout = await page.evaluate(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    return { result: rect(".result").bottom, coverage: rect(".coverage").bottom,
      pending: rect("#checkpoint-28").top, details: rect(".checkpoint-details").top,
      width: document.documentElement.scrollWidth, viewport: innerWidth };
  });
  assert.ok(layout.result < 900, "headline grade fits in the first desktop viewport");
  assert.ok(layout.result < layout.coverage, "plain count is the headline, with coverage immediately after");
  assert.ok(layout.pending < layout.details, "+28 summary is not buried under 80 rows");
  assert.equal(layout.width, layout.viewport);
  assert.equal(await page.locator(".cells-detail").first().evaluate(e => e.open), false);
});

ui("forecast report mobile rows retain spec, forecast, outcome and difference together", async page => {
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({ width, height: 812 });
    await page.locator(".cells-detail").first().evaluate(e => { e.open = true; });
    const measurement = await page.locator(".cells-detail .cellcards").first().evaluate(el => {
      const row = el.querySelector("tbody tr");
      return { documentWidth: document.documentElement.scrollWidth, viewport: innerWidth,
        regionWidth: el.clientWidth, scrollWidth: el.scrollWidth,
        cells: [...row.children].map(td => ({ text: td.innerText, label: td.dataset.label,
          left: td.getBoundingClientRect().left, right: td.getBoundingClientRect().right,
          display: getComputedStyle(td).display })) };
    });
    assert.equal(measurement.documentWidth, width);
    assert.ok(measurement.scrollWidth <= measurement.regionWidth + 1, "per-spec evidence needs no horizontal scrolling");
    assert.equal(measurement.cells.length, 5);
    for (const label of ["Spec", "Predicted", "Actual", "Result"]) {
      const cell = measurement.cells.find(c => c.label === label);
      assert.ok(cell && cell.text.trim());
      assert.ok(cell.left >= 0 && cell.right <= width, `${label} remains on screen at ${width}px`);
    }
  }
});

ui("forecast filters combine, reset and leave each checkpoint's grade intact", async page => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const { settleDays, scorecard: card } of report.checkpoints.filter(c => c.grade)) {
    const section = page.locator(".cells-detail").filter({ has: page.locator(`#checkpoint-${settleDays}-ours`) });
    await section.locator("summary").click();
    const rows = section.locator(".predictions tbody tr:visible");
    const original = card.rows.filter(r => r.predicted != null);
    const misses = original.filter(r => ["too-high", "too-low"].includes(r.status));
    const sample = misses[0];
    const cls = sample.key.split("|")[0];
    const status = section.getByRole("status");
    const assertCount = async () => {
      const n = await rows.count();
      assert.equal(await status.innerText(), n ? `${n} of ${original.length} shown` : "0 results. Change a filter or reset filters.");
      assert.equal(await status.locator(".match:visible").count(), 1);
    };
    assert.equal(await rows.count(), original.length);
    await assertCount();
    assert.match(await section.locator(".miss-summary").innerText(), /Biggest misses/);
    await section.getByLabel("Misses only").check();
    assert.equal(await rows.count(), misses.length);
    await assertCount();
    await section.getByLabel("Role").selectOption({ label: sample.role });
    assert.equal(await rows.count(), misses.filter(r => r.role === sample.role).length);
    await assertCount();
    await section.getByLabel("Class").selectOption({ label: cls });
    assert.deepEqual(await rows.locator("td:first-child").allTextContents(),
      misses.filter(r => r.role === sample.role && r.key.split("|")[0] === cls).map(r => r.spec));
    assert.ok((await section.locator("summary").innerText()).includes(`${card.right} of ${card.total} right`));
    await assertCount();
    const absent = original.find(r => !original.some(p => p.role === sample.role && p.key.split("|")[0] === r.key.split("|")[0]));
    assert.ok(absent, "a class with no predictions for this role");
    await section.getByLabel("Class").selectOption({ label: absent.key.split("|")[0] });
    assert.equal(await rows.count(), 0);
    await assertCount();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    await section.getByRole("button", { name: "Reset filters" }).click();
    assert.equal(await rows.count(), original.length);
    await assertCount();
  }
});

ui("creator counts are visible and one keyboard action opens predicted versus actual rows", async page => {
  const creators = page.locator('.source-group[data-group="creator"]').first();
  assert.equal(await creators.evaluate(e => e.open), true);
  assert.equal(await page.locator(".source-group").first().getAttribute("data-group"), "creator");
  const cohorts = report.checkpoints.find(c => c.sourcePredictions?.status === "ready").sourcePredictions.cohorts.filter(c => c.kind === "creator");
  const cards = creators.locator(":scope > .source-cohort");
  assert.equal(await cards.count(), cohorts.length);
  for (let i = 0; i < cohorts.length; i++) {
    const card = cards.nth(i), data = cohorts[i].scorecard;
    const summary = card.locator(":scope > summary");
    assert.equal(await card.evaluate(e => e.open), false);
    assert.ok((await summary.innerText()).includes(`${data.right} of ${data.total} ${data.mode === "rank" ? "places right" : "right"}`));
    await summary.focus();
    await page.keyboard.press("Enter");
    const table = card.locator(":scope > .cellcards");
    assert.equal(await table.isVisible(), true, "the comparison is available after one action");
    assert.equal(await table.locator("tbody tr").count(), data.rows.filter(r => r.predicted != null).length);
    assert.deepEqual(await table.locator("thead th").allTextContents(), ["Spec", "Content", "Predicted", "Actual", "Result"]);
    const methods = card.locator(":scope > .source-methods");
    assert.equal(await methods.evaluate(e => e.open), false, "metrics and receipts do not interrupt the simple comparison");
    await summary.focus();
    await page.keyboard.press("Enter");
  }
  for (const group of ["older-season", "later-prelaunch"]) {
    assert.equal(await page.locator(`.source-group[data-group="${group}"]`).first().evaluate(e => e.open), false);
  }
});

ui("creator comparisons retain their counts and all five fields on small phones", async page => {
  const creators = page.locator('.source-group[data-group="creator"]').first();
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    const cards = creators.locator(":scope > .source-cohort");
    for (let i = 0; i < await cards.count(); i++) {
      const card = cards.nth(i);
      await card.evaluate(e => { e.open = true; });
      const measurement = await card.locator(":scope > .cellcards").evaluate(el => ({
        width: el.clientWidth, scroll: el.scrollWidth,
        labels: [...el.querySelector("tbody tr").children].map(td => ({ label: td.dataset.label,
          left: td.getBoundingClientRect().left, right: td.getBoundingClientRect().right }))
      }));
      assert.ok(measurement.scroll <= measurement.width + 1, "a creator's full comparison needs no sideways scroll");
      assert.equal(measurement.labels.length, 5);
      assert.ok(measurement.labels.every(cell => cell.left >= 0 && cell.right <= width));
      await card.evaluate(e => { e.open = false; });
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
});

ui("forecast report keyboard reaches checkpoints, opens disclosures and returns to tracker", async (page, requests) => {
  // WebKit follows the host preference that skips links in ordinary Tab navigation.
  // Explicit focus still verifies keyboard activation and its visible focus indicator.
  if (ENGINE === "webkit") await page.locator('header > a[href="./"]').focus();
  else await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Spec Tracker");
  assert.equal(await page.locator("header .brandmark rect").count(), 4);
  assert.equal(await page.locator("body").evaluate(e => getComputedStyle(e).fontSize), "16px");
  assert.match(await page.locator("h1").evaluate(e => getComputedStyle(e).fontFamily), /Cinzel/);
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert.equal(outline, "solid");
  await page.locator('a[href="#checkpoint-28"]').focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(url => url.hash === "#checkpoint-28", { timeout: 5000 });
  assert.ok(page.url().endsWith("#checkpoint-28"));
  const summary = page.locator(".cells-detail > summary").first();
  await summary.focus();
  await page.keyboard.press("Enter");
  assert.equal(await summary.evaluate(e => e.parentElement.open), true);
  await page.keyboard.press("Enter");
  assert.equal(await summary.evaluate(e => e.parentElement.open), false);
  // The link names the site root, which only a web address can answer.
  const site = "https://report.test/";
  await page.route(site + "**", route => route.fulfill({ contentType: "text/html; charset=utf-8",
    body: readFileSync(route.request().url() === site ? path.join(dir, "index.html") : artifact, "utf8") }));
  await page.goto(site + "forecast-report.html");
  await page.locator('header > a[href="./"]').click();
  assert.equal(await page.title(), "Tracker return target");
  requests.splice(0, requests.length, ...requests.filter(url => !url.startsWith(site)));
});

ui("checkpoint shortcuts reach operable breakdown summaries on desktop and phones", async page => {
  const days = report.checkpoints.find(c => c.grade).settleDays;
  const shortcuts = page.getByRole("navigation", { name: `+${days} day prediction breakdowns` });
  assert.deepEqual(await shortcuts.locator("a").allTextContents(), ["Our predictions", "Creators", "Sites"]);
  for (const width of [1440, 320, 375, 390]) {
    await page.setViewportSize({ width, height: 812 });
    for (const section of ["ours", "creators", "sites"]) {
      const id = `checkpoint-${days}-${section}`;
      const link = shortcuts.locator(`a[href="#${id}"]`);
      await link.focus();
      const bounds = await link.boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width, "shortcut stays within the viewport");
      assert.ok(bounds.height >= 44, "shortcut provides a touch-sized target");
      await page.keyboard.press("Enter");
      await page.waitForURL(url => url.hash === `#${id}`, { timeout: 5000 });
      assert.ok(page.url().endsWith(`#${id}`));
      assert.equal(await page.evaluate(() => document.activeElement.id), id, "fragment moves keyboard focus to its summary");
      const target = page.locator(`#${id}`);
      const wasOpen = await target.evaluate(el => el.parentElement.open);
      await page.keyboard.press("Enter");
      assert.equal(await target.evaluate(el => el.parentElement.open), !wasOpen, "the landing summary responds to the next keyboard action");
      await page.keyboard.press("Enter");
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  assert.equal(await page.locator(".source-group").first().getAttribute("data-group"), "creator", "shortcuts preserve creator-first reading order");
});

ui("all source and provenance disclosures stay inside a phone viewport", async page => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => { for (const details of document.querySelectorAll("details")) details.open = true; });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 375);
  assert.ok(await page.locator(".source-group").count() >= 4);
  assert.ok(await page.locator(".source-cohort").count() >= 1);
  const ids = await page.locator("[id]").evaluateAll(els => els.map(el => el.id));
  assert.equal(ids.length, new Set(ids).size);
  const sourceLinks = await page.locator('.source-predictions a[href^="https:"]').count();
  assert.ok(sourceLinks > 0, "historical source citations remain available offline");
  const comparison = page.locator('.source-predictions [aria-label="Publisher-excluded comparison"]').first();
  const metrics = await comparison.evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth,
    cells: [...el.querySelector('tbody tr').children].map(td => ({ label: td.dataset.label,
      left: td.getBoundingClientRect().left, right: td.getBoundingClientRect().right })) }));
  assert.ok(metrics.scroll <= metrics.width + 1, "source prediction and all accuracy columns stay together");
  assert.ok(metrics.cells.some(c => c.label === "Mean error (bands)"));
  assert.ok(metrics.cells.every(c => c.left >= 0 && c.right <= 375));
  const ordering = await page.locator('.source-predictions [aria-label="Publisher-excluded comparison · ordering"]').first()
    .evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth }));
  assert.ok(ordering.scroll <= ordering.width + 1, "source ranking comparisons also need no horizontal scrolling");
});
