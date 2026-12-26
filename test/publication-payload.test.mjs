import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildPayload, publicationPayload, UNPUBLISHED_MODELS } from "../src/render.mjs";
import { loadData } from "../src/validate.mjs";
import { PHASES } from "../src/normalize.mjs";

/* Run with PHASES as committed (a frozen artifact may carry its own shadow)
   and with a synthetic cycle open, where the live computation
   carries every unpublished model (`spec.shadowProjection` and the rest, UNPUBLISHED_MODELS in
   render.mjs). Those are all publication drops from a spec; every other computed value stays. */
const unpublished = Object.keys(UNPUBLISHED_MODELS).map(name => `${name}Projection`);
for (const [lane, phases] of [["PHASES as committed", PHASES],
  ["a synthetic cycle open", { ...PHASES, ptr: { marker: "99.9 PTR", label: "99.9 PTR", since: "2999-01-01" } }]]) {
  test(`publication omits superseded prose without mutating archives or computed outputs (${lane})`, async () => {
    const data = await loadData(fileURLToPath(new URL("..", import.meta.url)));
    const archiveBefore = JSON.stringify(data.creatorTakes);
    const analytical = buildPayload({ ...data, phases });
    const before = JSON.stringify(analytical);
    const published = publicationPayload(analytical);
    assert.equal(JSON.stringify(data.creatorTakes), archiveBefore);
    assert.equal(JSON.stringify(analytical), before, "publication must not mutate its analytical input");
    const current = list => list.filter(t => !t.superseded).map(({ bookkeeping, ...t }) => t);
    assert.deepEqual(published.creatorTakes.takes, current(data.creatorTakes.takes));
    assert.deepEqual(published.creatorTakes.metaNotes, current(data.creatorTakes.metaNotes));
    for (const spec of analytical.specs) {
      const key = `${spec.class}|${spec.spec}`;
      const expected = analytical.meta.frozenForecast ? !!data.frozenForecast.cells[key]?.shadow : true;
      assert.equal(!!spec.shadowProjection, expected, `shadow must follow the rendered model for ${key}`);
      if (!analytical.meta.frozenForecast) assert.ok(unpublished.every(name => spec[name]), `an open cycle computes every unpublished model for ${key}`);
    }
    assert.ok(published.specs.every(s => !unpublished.some(name => name in s)), "the unpublished models never reach the page");
    assert.deepEqual(published.specs, analytical.specs.map(spec => Object.fromEntries(Object.entries(spec).filter(([k]) => !unpublished.includes(k)))),
      "specs must retain every other value, including computed forecasts");
    for (const key of Object.keys(analytical).filter(k => k !== "creatorTakes" && k !== "specs" && k !== "community")) {
      assert.deepEqual(published[key], analytical[key], `${key} must retain every value, including computed forecasts and history`);
    }
    assert.ok(Buffer.byteLength(JSON.stringify(published)) < Buffer.byteLength(before));
  });
}

test("a creator's maintainer notes stay out of the page, and every other registry value stays in it", () => {
  const notes = { scopeNote: "PRIVATE", laneNote: "PRIVATE", flagNote: "PRIVATE", channelNote: "PRIVATE" };
  const creator = { name: "Owl", credential: "Guide writer", url: "https://example.com/owl", specs: ["Balance"], latest: "A video", transcribable: false, discordMark: { server: "Grove", role: "Expert" }, verifiedDate: "2026-12-01" };
  const discord = { name: "Grove", url: "https://discord.gg/x" }, sites = [{ name: "Site", url: "https://example.com", note: "a printed site note" }];
  const payload = { community: { indexUrl: "https://example.com", classes: [{ class: "Druid", discord, sites, creators: [{ ...creator, ...notes }] }], generalCreators: [{ ...creator, ...notes }] } };
  const before = structuredClone(payload);
  assert.deepEqual(publicationPayload(payload).community, { indexUrl: "https://example.com", classes: [{ class: "Druid", discord, sites, creators: [creator] }], generalCreators: [creator] });
  assert.deepEqual(payload, before);
  assert.equal(publicationPayload({ community: null }).community, null);
});

test("credits preserve superseded-only contributors and original first-URL precedence", () => {
  const payload = { community: { classes: [{ creators: [{ name: "Registered", url: "https://example.com/channel" }] }],
    generalCreators: [{ name: "General", url: "https://example.com/general" }] },
    creatorTakes: { takes: [
      { creator: "Registered", url: "https://youtu.be/registered", superseded: true, claim: "ARCHIVE ONLY" },
      { creator: "Take only", url: "https://youtu.be/old", superseded: true, claim: "ARCHIVE ONLY" },
      { creator: "Take only", url: "https://youtu.be/current", claim: "VISIBLE", bookkeeping: "ARCHIVE ONLY" },
      { creator: "Archived author", url: "https://youtu.be/archive", superseded: true, claim: "ARCHIVE ONLY" },
    ], metaNotes: [
      { creator: "General", url: "https://youtu.be/general", superseded: true, note: "ARCHIVE ONLY" },
      { creator: "Meta only", url: "https://youtu.be/meta", superseded: true, note: "ARCHIVE ONLY" },
      { creator: "General", url: "https://youtu.be/newer", note: "VISIBLE", bookkeeping: "ARCHIVE ONLY" },
    ] } };
  const result = publicationPayload(payload);
  assert.deepEqual(result.creatorCredits, [
    { name: "Registered", url: "https://example.com/channel" },
    { name: "Take only", url: "https://youtu.be/old" },
    { name: "Archived author", url: "https://youtu.be/archive" },
    { name: "General", url: "https://example.com/general" },
    { name: "Meta only", url: "https://youtu.be/meta" },
  ]);
  assert.doesNotMatch(JSON.stringify(result), /ARCHIVE ONLY/);
  assert.match(JSON.stringify(result), /VISIBLE/);
});

test("the footer renders compact credits, escapes them and keeps earlier full payloads compatible", async () => {
  const template = await readFile(new URL("../src/template.html", import.meta.url), "utf8");
  const footer = template.split("/* ---------- footer: collective creator credit")[1].split("/* ---------- controls wiring")[0];
  const body = footer.slice(footer.indexOf("(function(){"));
  const creditElement = { innerHTML: "" };
  const render = new Function("DATA", "COMMUNITY", "CREATOR_TAKES", "document", "esc", "safeHref", body);
  const esc = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const run = payload => {
    render(payload, payload.community ?? {}, payload.creatorTakes?.takes ?? [], { getElementById: () => creditElement }, esc, href => /^https:\/\//.test(href) ? href : "#");
    return creditElement.innerHTML;
  };
  const full = { community: { classes: [{ creators: [{ name: "Registry", url: "https://example.com/registry" }] }] },
    creatorTakes: { takes: [{ creator: "<Archived>", url: "javascript:alert(1)", superseded: true }], metaNotes: [] } };
  const oldHTML = run(full), compactHTML = run(publicationPayload(full));
  assert.equal(compactHTML, oldHTML, "the compact payload must retain exactly the previous visible credits");
  assert.match(compactHTML, /&lt;Archived>/);
  assert.doesNotMatch(compactHTML, /javascript:|<Archived>/);
});
