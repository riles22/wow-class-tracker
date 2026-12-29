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

async function launch(t) {
  const browser = withoutVisitCounting(await pw[engine].launch(engine === "chromium" && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}));
  t.after(() => browser.close());
  return browser;
}

/* Stream a real response that stops at `split` until sendRest() is called. WebKit resets
   focus when document.write simulates a chunk. */
async function streamed(t, html, split) {
  let held;
  const server = createServer((req, res) => {
    if (req.url !== "/") return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.write(html.slice(0, split));
    held = res;
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.close(); server.closeAllConnections(); });
  return { url: `http://127.0.0.1:${server.address().port}/`, sendRest: () => held.end(html.slice(split)) };
}

test("the linked consensus table works before the payload and preserves keyboard focus", { skip }, async t => {
  const browser = await launch(t);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const html = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");
  const site = await streamed(t, html, html.indexOf("<script>", html.indexOf('class="sgrid"')));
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
  await page.goto(site.url, { waitUntil: "commit" });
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
  site.sendRest();
  await page.locator("html.booted .row .spec-txt:focus").waitFor({ timeout: 6000 });
  assert.equal(await page.evaluate(() => window.keptTable), true, "the table stays usable while fonts are pending");
  assert.deepEqual(await page.evaluate(() => window.earlyObservers), [], "do not measure a partially restored page");
  assert.ok((await page.locator(".spec-txt:focus").getAttribute("aria-label")).startsWith(name + ","));
  assert.equal(await page.locator(".sgrid").count(), 0);
});

/* The longest text is the page's last script (audit 2026-12-23), so on a slow phone the grid
   and its controls start before it has arrived. In that gap nothing may read wrong or stay
   empty for good. */
test("the grid and a card's grades work before the last script, and its notes fill in after it", { skip }, async t => {
  const browser = await launch(t);
  const html = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");
  const split = html.lastIndexOf("<script>");
  assert.match(html.slice(split), /\nlandText\(\[/, "the last script holds the long text");
  const site = await streamed(t, html, split), errors = [];
  const start = async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on("pageerror", error => errors.push(error.message));
    await page.route("https://**", route => route.abort());
    await page.goto(site.url, { waitUntil: "commit" });
    await page.locator("html.booted " + rows).first().waitFor({ timeout: 15000 });
    return page;
  };
  const land = async page => { site.sendRest(); await page.waitForFunction(() => !textWaiting); };
  // What the grid and both Compare all tables say when drawn afresh.
  const tables = page => page.evaluate(() => {
    render();
    document.getElementById("allbtn").click();
    const all = ["raid", "mplus"].map(b => { document.querySelector(`#all-bkt [data-bkt="${b}"]`).click(); return document.querySelector("table.alltab").textContent; });
    document.getElementById("all-close").click();
    return [document.getElementById("matrix").textContent, ...all];
  });
  const openCards = async page => { // one left open, one closed again
    for (const i of [0, 1, 1]) await page.locator(".row .spec-txt").nth(i).click();
    assert.equal(await page.locator(".row.open").count(), 1);
  };
  const drawers = page => page.evaluate(() => [...document.querySelectorAll(".row .drawer")].filter(d => d.firstChild).map(d => d.innerHTML));

  const page = await start();
  const before = await tables(page);
  await openCards(page);
  const waiting = await page.locator(".row .drawer-grid > :last-child").allTextContents();
  assert.equal(waiting.length, 2);
  for (const text of waiting) assert.match(text, /^Loading this spec’s notes\./, "a card says its notes are on the way");
  assert.ok(await page.locator(".row.open .drawer-grid > :first-child .srcbreak").first().isVisible(), "its grades are there already");
  assert.equal(await page.locator("#buildfeed .srcitem").count(), 0);
  // A NEW badge pressed in the gap opens its card now and shows its item once the text is in.
  const badged = await page.evaluate(() => [...document.querySelectorAll(".row")].findIndex((row, i) => i > 1 && row.querySelector(".newbadge")));
  const badge = page.locator(".row").nth(badged).locator(".newbadge"), target = badged > 1 && await badge.getAttribute("data-fresh-target");
  if (target) { await badge.click(); assert.equal(await page.locator(".row.open").count(), 2, "NEW opens its card at once"); }
  else t.diagnostic("no NEW badge below the second row today");

  await land(page);
  if (target) await page.waitForFunction(id => {
    const box = document.getElementById(id)?.getBoundingClientRect();
    return box && box.height > 0 && box.top < innerHeight && box.bottom > 0;
  }, target, { timeout: 5000 });
  assert.equal(await page.locator(".drawer", { hasText: "Loading this spec’s notes" }).count(), 0, "no card keeps the waiting line");

  // Loaded in one go, the same page must hold the same cards and patch feed.
  const whole = await start();
  await land(whole);
  await openCards(whole);
  const [got, want] = [await drawers(page), await drawers(whole)];
  for (const html of want) assert.ok(got.includes(html), "a card filled in late reads like one filled at once");
  const feed = page => page.locator("#buildfeed").innerHTML();
  assert.ok((await page.locator("#buildfeed .srcitem").count()) > 0, "the patch feed is drawn");
  assert.equal(await feed(page), await feed(whole));
  await page.evaluate(() => closeAllDrawers());
  assert.deepEqual(await tables(page), before, "the grid and Compare all never depended on the late text");
  assert.deepEqual(errors, []);
});

async function checkWidth(page, limit = 320) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(width <= limit, `${page.url()} needs ${width}px on a ${limit}px screen`);
}

async function checkTarget(page, link, limit = 320) {
  await link.tap({ trial: true }); // Playwright verifies hit testing, without following the external switch.
  const box = await link.boundingBox();
  assert.ok(box.width >= 44 && box.height >= 44, `${await link.innerText()} is ${box.width} × ${box.height}`);
  assert.ok(box.x >= 0 && box.x + box.width <= limit, "control fits horizontally");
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
  const browser = await launch(t);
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

  // Narrow first, then load: the page moves its role buttons as it crosses 760px, and a key pressed just then is lost.
  const home = async () => { await page.setViewportSize({ width: 320, height: 812 }); await page.goto(origin + "/"); };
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
    /* On a phone a role page leaves its Compare boxes out, since they doubled every row
       (owner decision 2026-12-25). A wider screen keeps them, so the trip runs there. */
    const width = isSpec ? 320 : 768;
    if (!isSpec) {
      for (const hidden of await page.locator(".rankings a.pair-link, .pair-hint").all()) assert.equal(await hidden.isVisible(), false);
      await page.setViewportSize({ width, height: 1024 });
      assert.ok(await page.locator(".pair-hint").isVisible());
    }
    if (await pair.count()) {
      assert.ok(await pair.and(page.getByRole("link", { name: /compare .+/i })).isVisible());
      await checkTarget(page, pair, width);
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
      await checkWidth(page, width);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      if(!isSpec){
        await page.waitForURL(origin+path+"#"+target);
        assert.ok(await page.locator("#"+target).evaluate(el=>el.matches(":target")), "the same comparison is in view");
        await home();
      }
    } else {
      // Early in a season there may be too few ratings. Still exercise the tracker.
      await home();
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

/* Audit 2026-12-25: a link to one spec, and a jump out of Compare all, often stopped at another
   spec. The page scrolled smoothly to where the row was, and then the page moved. */
const tracker = new URL("../dist/index.html", import.meta.url).href;
const started = () => document.documentElement.classList.contains("booted") && document.querySelectorAll(".row").length > 0 && !textWaiting;
// Once nothing has moved for 600ms: how far the open card is from its place, and whether its name is uncovered.
const settledOn = page => page.evaluate(() => new Promise(done => {
  const row = document.querySelector(".row.open"), name = row.querySelector(".spec-txt");
  let last, since = performance.now();
  (function look(){
    const now = performance.now(), at = Math.round(name.getBoundingClientRect().top);
    if (at !== last) { last = at; since = now; }
    if (now - since < 600) return requestAnimationFrame(look);
    const box = name.getBoundingClientRect(), s = SPECS[Number(row.dataset.idx)];
    done({ spec: s.spec + " " + s.class,
      off: Math.round(row.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)),
      shown: [box.top + 3, box.bottom - 3].every(y => name.contains(document.elementFromPoint(box.left + 4, y))) });
  })();
}));
const landed = async (page, s, how) => {
  await page.locator(".row.open").first().waitFor();
  const { spec, off, shown } = await settledOn(page);
  return spec === s.spec + " " + s.class && shown && Math.abs(off) <= 2 ? [] : [`${how}, ${s.spec} ${s.class}: ${spec} is open, ${off}px from its place, name ${shown ? "shown" : "covered"}`];
};

// Declared by name, not in a loop, so that the local run can hold them in two parts (src/run-tests.mjs).
const opensOnScreen = viewport => async t => {
  const browser = await launch(t), missed = [], errors = [];
  const visit = async (hash, use) => {
    const page = await browser.newPage({ viewport });
    page.on("pageerror", error => errors.push(error.message));
    try {
      await page.goto(tracker + hash);
      await page.waitForFunction(started, null, { timeout: 15000 });
      return await use(page);
    } finally { await page.close(); }
  };
  // The first, a middle and the last spec of each role, in the order this view shows them.
  const picks = page => page.evaluate(() => {
    const roles = {};
    for (const row of document.querySelectorAll(".row")) {
      const s = SPECS[Number(row.dataset.idx)];
      (roles[s.role] ??= []).push({ class: s.class, spec: s.spec, slug: slugOf(s) });
    }
    return Object.values(roles).flatMap(list => [list[0], list[list.length >> 1], list.at(-1)]);
  });
  for (const [how, view] of [["live link", ""], ["forecast link", "src=projection&era=ptr&"]]) {
    const todo = await visit("#" + view, picks);
    assert.equal(todo.length, 9);
    const work = async () => {
      for (let s; (s = todo.shift());) missed.push(...await visit("#" + view + "spec=" + s.slug, page => landed(page, s, how)));
    };
    await Promise.all([work(), work(), work()]);
  }
  await visit("", async page => {
    const todo = await picks(page);
    // A link followed in this tab after scrolling: the page loads again, and may not take its old scroll back.
    for (const s of todo.slice(3, 6)) {
      await page.evaluate(slug => { window.scrollTo(0, 1700); window.old = true; location.hash = "spec=" + slug; }, s.slug);
      await page.waitForFunction(() => !window.old && document.querySelector("html.booted .row.open"));
      missed.push(...await landed(page, s, "link in an open tab"));
    }
    await page.evaluate(() => closeAllDrawers());
    for (const s of todo) {
      await page.locator("#allbtn").click();
      await page.locator(`table.alltab tr[data-cls="${s.class}"][data-spec="${s.spec}"]`).first().click();
      missed.push(...await landed(page, s, "Compare all"));
      assert.equal(await page.evaluate(() => document.activeElement.textContent), s.spec, "the keyboard goes there too");
      await page.evaluate(() => closeAllDrawers());
    }
  });
  assert.deepEqual(missed, []);
  assert.deepEqual(errors, []);
};
test("an opened spec is the one on screen, 1440px wide", { skip }, opensOnScreen({ width: 1440, height: 900 }));
test("an opened spec is the one on screen, 375px wide", { skip }, opensOnScreen({ width: 375, height: 812 }));

/* Chrome keeps one thing on the screen still while the page above it grows, and takes the first it finds in
   the page's own order. Three sections came before the grid there and stood below it, so a card opened near
   the end of the grid was pushed off the screen: 12 of 40 specs, most healers and every tank (2026-12-26). */
test("a card opened near the end of the grid stays where it was clicked", { skip }, async t => {
  const browser = await launch(t);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const page = await browser.newPage({ viewport });
    await page.goto(tracker);
    await page.waitForFunction(started, null, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready.then(() => 1));
    assert.deepEqual(await page.evaluate(() => {
      const grid = document.getElementById("matrix"), all = [...grid.parentElement.children];
      return !CSS.supports("overflow-anchor", "none") ? [] : all.slice(0, all.indexOf(grid)).filter(el => el.getClientRects().length
        && el.getBoundingClientRect().top > grid.getBoundingClientRect().top && getComputedStyle(el).overflowAnchor !== "none").map(el => el.id || el.className);
    }), [], "a section shown below the grid, but before it in the page, may not hold the page");
    for (const fromEnd of [1, 5]) {
      const moved = await page.evaluate(async fromEnd => {
        const name = [...document.querySelectorAll(".row .spec-txt")].at(-fromEnd), top = () => name.getBoundingClientRect().top;
        const still = () => new Promise(done => { let last, since = performance.now(); (function look(){ if (top() !== last) { last = top(); since = performance.now(); } performance.now() - since < 500 ? requestAnimationFrame(look) : done(last); })(); });
        window.scrollTo(0, top() + scrollY - 300);
        const was = await still();
        name.click();
        const off = await still() - was;
        closeAllDrawers();
        await still();
        return Math.round(off);
      }, fromEnd);
      assert.ok(Math.abs(moved) <= 2, `${viewport.width}px, card ${fromEnd} from the end: its name moved ${moved}px`);
    }
    await page.close();
  }
});

test("a page that grows late keeps the opened spec in place, and a reader who has moved on is left alone", { skip }, async t => {
  const browser = await launch(t);
  // Something 400px tall appears above the grid half a second after the jump, as late fonts can do.
  const grow = page => page.evaluate(() => new Promise(done => setTimeout(() => {
    document.getElementById("matrix").insertAdjacentHTML("beforebegin", '<div style="height:400px"></div>');
    done();
  }, 500)));
  for (const act of [null, page => page.mouse.wheel(0, 300), page => page.keyboard.press("a"), page => page.mouse.click(2, 450), page => page.evaluate(() => document.body.click())]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(tracker);
    await page.waitForFunction(started, null, { timeout: 15000 });
    // Some browsers hold the reader's place by themselves. Not every one does, nor every time.
    await page.evaluate(() => { document.documentElement.style.overflowAnchor = "none"; });
    const s = await page.evaluate(() => { const { class: cls, spec } = SPECS[Number(document.querySelectorAll(".row")[20].dataset.idx)]; openRowFor(cls, spec, true); return { class: cls, spec }; });
    const at = () => page.evaluate(() => Math.round(window.scrollY));
    if (act) await act(page);
    await grow(page);
    const before = await at();
    await page.waitForTimeout(2200);
    if (act) assert.equal(await at(), before, `${act}: the page does not move under the reader`);
    else assert.deepEqual(await landed(page, s, "after the page grew"), []);
    await page.close();
  }
  // The same while a linked spec is still on its way. The card opens, and the page stays.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => window.addEventListener("rankings-ready", () => window.dispatchEvent(new WheelEvent("wheel")), { once: true }));
  await page.goto(tracker + "#spec=mage-frost");
  await page.waitForFunction(started, null, { timeout: 15000 });
  await page.waitForTimeout(2200);
  assert.deepEqual(await page.evaluate(() => [document.querySelectorAll(".row.open").length, window.scrollY]), [1, 0]);
});
