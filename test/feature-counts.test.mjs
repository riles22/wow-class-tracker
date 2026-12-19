import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { withFeatureCounts } from "../src/analytics.mjs";

const template = readFileSync(new URL("../src/template.html", import.meta.url), "utf8");
const env = { WOW_POSTHOG_HOST: "https://us.i.posthog.com", WOW_POSTHOG_PROJECT_TOKEN: "phc_" + "a".repeat(30) };
const origin = "https://wowspectracker.com";

function page(navigator = {}, site = origin, fail = false) {
  const output = withFeatureCounts(template, env);
  const injected = output.template.split("document.head.appendChild(g);")[1].split("\n})();")[0];
  const requests = [];
  let click;
  const window = { crypto: { randomUUID: () => "anonymous-" + requests.length } };
  vm.runInNewContext(injected, {
    window, location: { origin: site, hash: "#private", search: "?private" }, navigator,
    document: { addEventListener: (type, fn) => { if (type === "click") click = fn; } },
    fetch: (url, options) => {
      if (fail) throw new Error("Offline");
      requests.push({ url, options });
      return Promise.resolve();
    }
  });
  return { requests, click: (id, disabled = false, isTrusted = true) =>
    click?.({ isTrusted, target: { closest: () => ({ id, disabled, value: "private" }) } }) };
}

test("no change without complete public configuration, even for malformed tokens", () => {
  for (const settings of [{}, { ...env, WOW_POSTHOG_HOST: "https://example.org" },
    { ...env, WOW_POSTHOG_PROJECT_TOKEN: "phx_" + "x".repeat(40) },
    { ...env, WOW_POSTHOG_PROJECT_TOKEN: env.WOW_POSTHOG_PROJECT_TOKEN + "</script>" }]) {
    assert.deepEqual(withFeatureCounts(template, settings), { template, connect: "" });
  }
  const configured = withFeatureCounts(template, env);
  assert.equal(configured.connect, " https://us.i.posthog.com/i/v0/e/");
  assert.equal(configured.template.split("<script").length, template.split("<script").length);
  assert.match(configured.template, /PostHog counts clicks/);
});

test("only actual clicks on four active controls count, with no visit identifiers", () => {
  const p = page();
  p.click("search"); p.click("cmp-go", true); p.click("allbtn", false, false);
  assert.equal(p.requests.length, 0);
  for (const id of ["allbtn", "cmp-go", "ladderbtn", "eraptr"]) {
    assert.ok(template.includes('id="' + id + '"'));
    p.click(id);
  }
  assert.deepEqual(p.requests.map(r => JSON.parse(r.options.body).event),
    ["wow_compare_all_open", "wow_compare_open", "wow_ladder_open", "wow_forecast_select"]);
  for (const [i, {url, options}] of p.requests.entries()) {
    assert.equal(url, env.WOW_POSTHOG_HOST + "/i/v0/e/");
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.redirect, "error");
    const body = JSON.parse(options.body);
    assert.equal(body.distinct_id, "anonymous-" + i);
    assert.equal(body.api_key, env.WOW_POSTHOG_PROJECT_TOKEN);
    assert.deepEqual(body.properties, { $geoip_disable: true, $process_person_profile: false });
    assert.deepEqual(Object.keys(body).sort(), ["api_key", "distinct_id", "event", "properties"]);
    assert.ok(!options.body.includes("private"));
  }
});

test("privacy preferences, automation and offline copies suppress counting", () => {
  for (const p of [page({globalPrivacyControl:true}), page({doNotTrack:"1"}),
    page({webdriver:true}), page({}, "null"), page({}, "http://localhost:8317")]) {
    p.click("allbtn");
    assert.equal(p.requests.length, 0);
  }
  assert.doesNotThrow(() => page({}, origin, true).click("allbtn"));
});
