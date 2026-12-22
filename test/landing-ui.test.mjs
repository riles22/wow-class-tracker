/* A real landing-page click must restore the two picks, even without fonts,
   icons or a network. See test/ui-invariants.test.mjs for the optional Playwright setup. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { withoutVisitCounting } from "../src/analytics.mjs";

const engine = process.env.PLAYWRIGHT_BROWSER || "chromium";
if (!["chromium", "firefox", "webkit"].includes(engine)) throw new Error("Unsupported Playwright browser");
const pw = await import("playwright").catch(() => null);
const skip = !pw ? "Playwright not installed" :
  !existsSync(new URL("../dist/index.html", import.meta.url)) ? "build dist/ first" : false;
if (skip && process.env.CI && process.env.PLAYWRIGHT_BROWSER) throw new Error(skip);
const rows = '.row.clickable';
const paths = ["/specs/beast-mastery-hunter.html", "/roles/dps.html"];
const origin = "https://tracker.test";

test("the linked consensus table works before the payload and preserves keyboard focus", { skip }, async t => {
  const browser = withoutVisitCounting(await pw[engine].launch(engine === "chromium" && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}));
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const html = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");
  const split = html.lastIndexOf("<script>");
  assert.ok(split > html.indexOf('class="sgrid"'));
  // Stream a real response. WebKit resets focus when document.write simulates a chunk.
  let sendPayload;
  const server = createServer((req, res) => {
    if (req.url !== "/") return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.write(html.slice(0, split));
    sendPayload = () => res.end(html.slice(split));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.close(); server.closeAllConnections(); });
  await page.route("https://**", route => route.abort());
  await page.addInitScript(() => {
    window.earlyObservers = [];
    const observe = ResizeObserver.prototype.observe;
    ResizeObserver.prototype.observe = function (element, options) {
      if (element.matches(".controls,.cmp-tray") && !document.documentElement.classList.contains("booted"))
        window.earlyObservers.push(element.className);
      return observe.call(this, element, options);
    };
  });
  await page.goto("http://127.0.0.1:" + server.address().port + "/", { waitUntil: "commit" });
  const link = page.locator(".sgrid a").first();
  await link.waitFor({ state: "visible", timeout: 6000 });
  assert.ok((await link.boundingBox()).y < 844, "a spec can be read before the data script arrives");
  assert.equal(await page.locator(".controls").isVisible(), false);
  await link.focus();
  const name = await link.getAttribute("aria-label");
  await page.evaluate(() => {
    let release;
    Object.defineProperty(document.fonts, "ready", { value: new Promise(resolve => { release = resolve; }) });
    document.addEventListener("DOMContentLoaded", () => {
      window.keptTable = !!document.querySelector(".row") &&
        document.activeElement?.matches(".sgrid a") && getComputedStyle(document.activeElement).visibility === "visible";
      release();
    }, { once: true });
  });
  sendPayload();
  await page.locator("html.booted .row .spec-txt:focus").waitFor({ timeout: 6000 });
  assert.equal(await page.evaluate(() => window.keptTable), true, "the table stays usable while fonts are pending");
  assert.deepEqual(await page.evaluate(() => window.earlyObservers), [], "do not measure a partially restored page");
  assert.ok((await page.locator(".spec-txt:focus").getAttribute("aria-label")).startsWith(name + ","));
  assert.equal(await page.locator(".sgrid").count(), 0);
});

async function checkWidth(page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(width <= 320, `${page.url()} needs ${width}px on a 320px screen`);
}

async function checkTarget(page, link) {
  await link.tap({ trial: true }); // Playwright verifies hit testing, without following the external switch.
  const box = await link.boundingBox();
  assert.ok(box.width >= 44 && box.height >= 44, `${await link.innerText()} is ${box.width} × ${box.height}`);
  assert.ok(box.x >= 0 && box.x + box.width <= 320, "control fits horizontally");
  assert.ok(await link.evaluate(el => el.tabIndex >= 0), "link is in the tab order");
  // WebKit follows the system preference to skip links when tabbing.
  if (engine === "webkit") {
    await page.keyboard.press("Tab");
    await link.focus();
  } else {
    for (let i = 0; i < 20 && !await link.evaluate(el => el.matches(":focus")); i++)
      await page.keyboard.press("Tab");
  }
  assert.ok(await link.evaluate(el => el.matches(":focus") && getComputedStyle(el).outlineStyle !== "none"),
    `${await link.innerText()} has visible keyboard focus`);
}

test("320px landing links, keyboard comparison and first role filter", { skip }, async t => {
  const browser = withoutVisitCounting(await pw[engine].launch(engine === "chromium" && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}));
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 320, height: 812 },
    hasTouch: true, isMobile: engine !== "firefox", reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const documents = new Map([...paths, "/"].map(path =>
    [path, readFileSync(new URL("../dist" + (path === "/" ? "/index.html" : path), import.meta.url), "utf8")]));
  await page.route(/^https?:/, route => {
    const url = new URL(route.request().url());
    const body = url.origin === origin && documents.get(url.pathname);
    return body ? route.fulfill({ contentType: "text/html; charset=utf-8", body }) : route.abort();
  });

  // Gate on usable content, not noisy CI wall-clock timings.
  await page.addInitScript(selector => document.addEventListener("DOMContentLoaded", () => {
    window.rankingsReady = { count: document.querySelectorAll(selector).length, ms: Math.round(performance.now()) };
  }), rows);
  for (const path of paths) {
    await page.goto(origin + path);
    await checkWidth(page);
    const nav = page.getByRole("navigation", { name: "Game version" });
    assert.equal(await nav.locator('[aria-current="page"]').innerText(), "Retail");
    const isSpec = path.startsWith("/specs/");
    const peer = nav.getByRole("link", { name: isSpec ? /Forever.*Beast Mastery Hunter/i : /Forever.*DPS/i });
    assert.equal(await peer.getAttribute("href"), "https://forever.wowspectracker.com" + path);
    await checkTarget(page, peer);
    const mplus = page.locator('table[aria-labelledby="mplus"] a.pair-link');
    const hasMplus = await mplus.count();
    if (hasMplus) await page.locator('a[href="#mplus"]').click();
    const pair = (hasMplus ? mplus : page.locator("a.pair-link")).first();
    if (await pair.count()) {
      assert.ok(await pair.and(page.getByRole("link", { name: /compare .+/i })).isVisible());
      await checkTarget(page, pair);
      const params = new URLSearchParams(new URL(await pair.getAttribute("href"), page.url()).hash.slice(1));
      const target = await pair.getAttribute("id");
      if (isSpec) await page.keyboard.press("Enter");
      else await pair.tap();
      const dialog = page.getByRole("dialog", { name: /compar/i });
      await dialog.locator(".cmp-table").waitFor();
      assert.equal(await dialog.locator(".cmp-table thead th").count(), 3);
      const shared = await dialog.getByRole("button", { name: "Copy comparison link" }).getAttribute("data-link");
      const copied = new URLSearchParams(new URL(shared, origin).hash.slice(1));
      assert.equal(copied.get("cmp"), params.get("cmp"), "same pair, same order");
      assert.equal(copied.has("from"),false,"only the original link returns to the role page");
      const activity = params.get("sort")==="mplus" ? "M+" : "Raid";
      assert.equal(await dialog.locator("tbody tr:nth-child(2) th").innerText(), "Consensus · "+activity);
      assert.equal(copied.get("sort") ?? "raid", params.get("sort") ?? "raid");
      await page.locator("#cmp-close:focus").waitFor();
      await checkWidth(page);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      if(!isSpec){
        await page.waitForURL(origin+path+"#"+target);
        assert.ok(await page.locator("#"+target).evaluate(el=>el.matches(":target")), "the same comparison is in view");
        await page.goto(origin+"/");
      }
    } else {
      // Early in a season there may be too few ratings. Still exercise the tracker.
      await page.goto(origin + "/");
      const canCompare = await page.evaluate(isSpec => ["raid", "mplus"].some(bracket => {
        const rated = DATA.specs.filter(s => s.role === "DPS" && s.consensus?.[bracket]?.tier &&
          Number.isFinite(s.consensus[bracket].score));
        return rated.length >= 2 && (!isSpec || rated.some(s => s.spec === "Beast Mastery"));
      }), isSpec);
      assert.equal(canCompare, false, "a rated DPS pair needs a comparison link");
      t.diagnostic(`${path} has no eligible pair`);
    }
    const ready = await page.evaluate(() => window.rankingsReady);
    assert.ok(ready.count > 0, "rankings are present at DOMContentLoaded");

    const tank = page.locator("#roleseg").getByRole("button", { name: "Tank", exact: true });
    await tank.evaluate((button, selector) => button.addEventListener("click", () => {
      const start = performance.now();
      window.firstFrame = new Promise(resolve => requestAnimationFrame(() => resolve({
        count: document.querySelectorAll(selector).length, ms: Math.round(performance.now() - start)
      })));
    }, { once: true, capture: true }), rows);
    await tank.press("Space");
    const filtered = await page.evaluate(() => window.firstFrame);
    assert.equal(await tank.getAttribute("aria-pressed"), "true");
    assert.ok(filtered.count > 0 && filtered.count < ready.count, "role filter updates by the next frame");
    t.diagnostic(`${path} → rankings at DOM ready ${ready.ms}ms, filter to next frame ${filtered.ms}ms`);
    await checkWidth(page);
  }
  const older = await page.evaluate(() => (PTR_BUILDS.builds || []).slice(FEED_OPEN).length);
  if (older) {
    const fold = page.locator("#buildfeed .feedfold");
    assert.equal(await fold.evaluate(el => el.open), false);
    assert.equal(await fold.locator(".srcitem").count(), 0, "older entries are deferred");
    // Wait for each toggle handler, including the second expansion, before counting.
    for (const open of [true, false, true]) {
      const count = await fold.evaluate((el, open) => new Promise(resolve => {
        el.addEventListener("toggle", () => resolve(el.querySelectorAll(".srcitem").length), { once: true });
        el.open = open;
      }), open);
      assert.equal(count, older, "older entries render exactly once");
    }
  }
  assert.deepEqual(errors, []);
});
