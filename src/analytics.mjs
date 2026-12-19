/* Visit counting (owner choice 2026-12-08: GoatCounter, a separate site per tracker, and an
   image pixel on the script-free pages).

   GoatCounter sets no cookie and needs no consent banner; the dashboard is
   https://wowspectracker.goatcounter.com/. This module is the only place the site code and
   the script's address and hash are written. Two forms:

   - The tracker page loads GoatCounter's script, injected by the head script in
     src/template.html through the __GC_*__ tokens. It is the VERSIONED file with its
     integrity hash, so the browser refuses any other bytes; moving to a newer version is an
     edit here (address and hash together, the hash read off
     https://www.goatcounter.com/help/countjs-versions and re-derived from the file). The
     script does not count visits from localhost, a private network address or a file: URL.
   - The script-free pages (the spec pages, the forecast report, the season archives) carry
     a 1x1 image from the counter. It records the path and title and nothing else: no
     referrer, no screen size. It fires wherever the page is opened in a browser, which is
     why the browser tests block the counter's hosts (withoutVisitCounting, below).

   Neither form sends anything but the page's own path and title. A hash deep link
   (#spec=...) is never sent: the script reads the page's canonical link. */

export const VISIT_COUNTER = Object.freeze({
  endpoint: "https://wowspectracker.goatcounter.com/count",
  script: "https://gc.zgo.at/count.v5.js",
  integrity: "sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ",
});

/* The hosts a counted page talks to, for the tests' block list. */
export const VISIT_COUNTER_HOSTS = Object.freeze(
  [VISIT_COUNTER.endpoint, VISIT_COUNTER.script].map(address => new URL(address).hostname));

/* The pixel for one script-free page. `path` is the page's own address on the site
   ("/specs/frost-mage.html"); `title` is what the dashboard shows beside it. Both are
   percent-encoded, so nothing in a title can leave the attribute. Sized and taken out of
   the flow, so it can never move the page. */
export function visitPixelHTML(path, title) {
  if (typeof path !== "string" || !path.startsWith("/")) throw new Error(`visitPixelHTML: path must start with "/", got ${JSON.stringify(path)}`);
  const query = `p=${encodeURIComponent(path)}` + (title ? `&amp;t=${encodeURIComponent(title)}` : "");
  return `<img src="${VISIT_COUNTER.endpoint}?${query}" alt="" width="1" height="1" ` +
    `style="position:absolute;width:1px;height:1px;border:0;opacity:0;pointer-events:none">`;
}

/* What a script-free page's policy must add to img-src for the pixel to load. */
export const VISIT_PIXEL_IMG_SRC = VISIT_COUNTER.endpoint;

/* TEST SUPPORT. Wrap a Playwright browser so no page it opens can reach the counter: a
   test run opens every spec page in up to three engines, and each pixel would be recorded
   as a visit. Browser.newPage() makes its context through newContext(), so one wrap covers
   both; the "visit counter" UI invariant proves the block holds. */
export function withoutVisitCounting(browser) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async options => {
    const context = await newContext(options);
    await context.route(url => VISIT_COUNTER_HOSTS.includes(url.hostname), route => route.abort());
    return context;
  };
  return browser;
}

/* Separate from visit counting. Only instrument the interactive tracker in an
   explicitly configured deployment. The builder hashes this inline listener
   along with the rest of the head script. No SDK, persistence or autocapture. */
function listenForFeatureClicks(endpoint, token) {
  if (location.origin !== "https://wowspectracker.com" || navigator.webdriver ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1" ||
      window.doNotTrack === "1" || typeof window.crypto?.randomUUID !== "function") return;
  const events = new Map([
    ["allbtn", "wow_compare_all_open"], ["cmp-go", "wow_compare_open"],
    ["ladderbtn", "wow_ladder_open"], ["eraptr", "wow_forecast_select"]
  ]);
  document.addEventListener("click", e => {
    if (!e.isTrusted) return;
    const button = e.target?.closest?.("button");
    const event = events.get(button?.id);
    if (!event || button.disabled) return;
    try {
      fetch(endpoint, {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
        redirect: "error", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: token, distinct_id: window.crypto.randomUUID(), event,
          properties: { $geoip_disable: true, $process_person_profile: false } })
      }).catch(() => {});
    } catch { /* Optional counts must never interrupt the selected action. */ }
  }, { capture: true, passive: true });
}

export function withFeatureCounts(template, env) {
  const host = env.WOW_POSTHOG_HOST;
  const token = env.WOW_POSTHOG_PROJECT_TOKEN;
  if (!["https://us.i.posthog.com", "https://eu.i.posthog.com"].includes(host) ||
      typeof token !== "string" || !/^phc_[a-zA-Z0-9_-]{16,128}$/.test(token)) {
    return { template, connect: "" };
  }
  const endpoint = host + "/i/v0/e/";
  const anchor = "document.head.appendChild(g);";
  const notice = "__SITE_NOTICE__";
  if (template.split(anchor).length !== 2 || template.split(notice).length !== 2) {
    throw new Error("Check the feature listener insertion point and footer notice");
  }
  const script = "(" + listenForFeatureClicks.toString() + ")(" +
    JSON.stringify(endpoint) + "," + JSON.stringify(token) + ");";
  return {
    template: template.replace(anchor, () => anchor + "\n" + script).replace(notice,
      '<span class="keep">PostHog counts clicks on comparison, Ladder and PTR controls without cookies or visitor profiles. Do Not Track and Global Privacy Control disable these counts.</span> ' + notice),
    connect: " " + endpoint
  };
}
