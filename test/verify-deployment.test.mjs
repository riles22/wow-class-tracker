import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDeploymentManifest, verifyDeployment, DEPLOYED_PAGES } from "../src/verify-deployment.mjs";

const commitSha = "a".repeat(40);
const baseUrl = "https://example.test/tracker/";
function fixture(t) {
  const dist = mkdtempSync(join(tmpdir(), "tracker-deployment-"));
  t.after(() => rmSync(dist, { recursive: true, force: true }));
  mkdirSync(join(dist, "roles"));
  const pages = Object.fromEntries(DEPLOYED_PAGES.map(path => [path, `<!doctype html>\n<html><body>${path}</body></html>\n`]));
  for (const [path, html] of Object.entries(pages)) writeFileSync(join(dist, path), html);
  return { pages, dist, manifest: createDeploymentManifest({ dist, commitSha }) };
}
const htmlResponse = html => new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
const options = extra => ({ expectedSha: commitSha, baseUrl, attempts: 1, retryMs: 0, ...extra });

test("every fixed page must match the trusted commit's exact HTML, normalizing only line endings", async t => {
  const { pages, manifest, dist } = fixture(t);
  for (const [path, html] of Object.entries(pages)) writeFileSync(join(dist, path), html.replaceAll("\n", "\r\n"));
  assert.deepEqual(createDeploymentManifest({ dist, commitSha }), manifest);
  const calls = [];
  const report = await verifyDeployment(options({ manifest, fetchImpl: async (url, init) => {
    calls.push({ url, init });
    return htmlResponse(pages[url.pathname.replace("/tracker/", "")].replaceAll("\n", "\r\n"));
  } }));
  assert.equal(report.ok, true);
  assert.equal(calls.length, DEPLOYED_PAGES.length);
  assert.deepEqual(DEPLOYED_PAGES.slice(2), ["roles/dps.html", "roles/tank.html", "roles/healer.html"]);
  assert.ok(calls.every(({ url, init }) => url.searchParams.get("release") === commitSha && init.redirect === "manual" && init.signal instanceof AbortSignal));
});

test("a stale page causes bounded propagation retries and all pages are rechecked", async t => {
  const { pages, manifest } = fixture(t);
  let calls = 0, waits = 0;
  const report = await verifyDeployment(options({ manifest, attempts: 3, fetchImpl: async url => {
    calls++;
    return htmlResponse(url.searchParams.get("attempt") === "1" ? "<html>old release</html>" : pages[url.pathname.replace("/tracker/", "")]);
  }, sleep: async () => { waits++; } }));
  assert.equal(report.ok, true);
  assert.equal(report.attempt, 2);
  assert.equal(calls, 2 * DEPLOYED_PAGES.length);
  assert.equal(waits, 1);
});

test("wrong hashes stay red after the final retry instead of accepting a working but stale site", async t => {
  const { manifest } = fixture(t);
  const report = await verifyDeployment(options({ manifest, attempts: 2, sleep: async () => {}, fetchImpl: async () => htmlResponse("<html>stale</html>") }));
  assert.equal(report.ok, false);
  assert.equal(report.attempt, 2);
  assert.ok(report.pages.every(page => /does not match/.test(page.error)));
});

test("HTTP errors, redirects, and wrong content types cannot pass with otherwise matching text", async t => {
  const { pages, manifest } = fixture(t);
  for (const [status, contentType] of [[404, "text/html"], [302, "text/html"], [200, "application/json"]]) {
    const report = await verifyDeployment(options({ manifest, fetchImpl: async url => new Response(pages[url.pathname.replace("/tracker/", "")], {
      status, headers: { "content-type": contentType, location: "https://elsewhere.test/" },
    }) }));
    assert.equal(report.ok, false, `${status} ${contentType}`);
    assert.ok(report.pages.every(page => page.status === status));
  }
});

test("timeouts cover both response headers and body consumption", async t => {
  const { manifest } = fixture(t);
  for (const fetchImpl of [async () => new Promise(() => {}), async () => new Response(new ReadableStream({ start() {} }), { headers: { "content-type": "text/html" } })]) {
    const report = await verifyDeployment(options({ manifest, timeoutMs: 10, fetchImpl }));
    assert.equal(report.ok, false);
    assert.ok(report.pages.every(page => /timed out/.test(page.error)));
  }
});

test("oversized responses and network failures are failed checks", async t => {
  const { manifest } = fixture(t);
  const tooBig = await verifyDeployment(options({ manifest, maxBytes: 4, fetchImpl: async () => htmlResponse("<html>too big</html>") }));
  assert.ok(tooBig.pages.every(page => /exceeds/.test(page.error)));
  const unreachable = await verifyDeployment(options({ manifest, fetchImpl: async () => { throw new Error("Network unavailable"); } }));
  assert.ok(unreachable.pages.every(page => /Network unavailable/.test(page.error)));
});

test("wrong commit, missing page, or unsafe URL fail before contacting the site", async t => {
  const { manifest, dist } = fixture(t);
  const fetchImpl = async () => assert.fail("Invalid verification inputs must not fetch.");
  await assert.rejects(verifyDeployment(options({ manifest, expectedSha: "b".repeat(40), fetchImpl })), /trusted expected commit/);
  await assert.rejects(verifyDeployment(options({ manifest: { ...manifest, pages: manifest.pages.slice(0, 1) }, fetchImpl })), /fixed pages/);
  await assert.rejects(verifyDeployment(options({ manifest, baseUrl: "https://example.test/tracker/?redirect=elsewhere", fetchImpl })), /base URL/);
  assert.throws(() => createDeploymentManifest({ dist, commitSha: "master" }), /40-character/);
  rmSync(join(dist, "forecast-report.html"));
  assert.throws(() => createDeploymentManifest({ dist, commitSha }), /ENOENT/);
});

/* 2026-12-08: the build writes one page per spec into dist/specs/. The deploy check holds
   them to the same rule as the fixed pages: every one must be served, byte for byte, by
   the commit that built it. */
test("spec pages join the manifest after the fixed pages and are verified like them", async t => {
  const { pages, dist } = fixture(t);
  assert.deepEqual(createDeploymentManifest({ dist, commitSha }).pages.map(page => page.path), [...DEPLOYED_PAGES], "no specs folder, no spec pages");
  const specPages = Object.fromEntries(["specs/frost-mage.html", "specs/beast-mastery-hunter.html"].map(path => [path, `<!doctype html>\n<html><body>${path}</body></html>\n`]));
  mkdirSync(join(dist, "specs"));
  for (const [path, html] of Object.entries(specPages)) writeFileSync(join(dist, path), html);
  const all = { ...pages, ...specPages };
  const manifest = createDeploymentManifest({ dist, commitSha });
  assert.deepEqual(manifest.pages.map(page => page.path), [...DEPLOYED_PAGES, "specs/beast-mastery-hunter.html", "specs/frost-mage.html"], "the fixed pages, then the spec pages in name order");

  const relative = url => url.pathname.replace("/tracker/", "");
  const requested = [];
  const report = await verifyDeployment(options({ manifest, fetchImpl: async url => { requested.push(relative(url)); return htmlResponse(all[relative(url)]); } }));
  assert.equal(report.ok, true);
  assert.deepEqual(requested.sort(), Object.keys(all).sort(), "each page is requested at its own address, folder included");

  const stale = await verifyDeployment(options({ manifest, fetchImpl: async url => htmlResponse(relative(url) === "specs/frost-mage.html" ? "<html>old release</html>" : all[relative(url)]) }));
  assert.equal(stale.ok, false, "one stale spec page fails the deploy");
  assert.deepEqual(stale.pages.filter(page => !page.ok).map(page => page.path), ["specs/frost-mage.html"]);
  const missing = await verifyDeployment(options({ manifest, fetchImpl: async url => relative(url).startsWith("specs/")
    ? new Response("not found", { status: 404, headers: { "content-type": "text/html" } }) : htmlResponse(all[relative(url)]) }));
  assert.equal(missing.ok, false, "a spec page the site does not serve fails the deploy");
  assert.deepEqual(missing.pages.filter(page => !page.ok).map(page => page.status), [404, 404]);
});

test("a manifest naming anything but the fixed pages and plain spec-page names is refused before any request", async t => {
  const { dist } = fixture(t);
  mkdirSync(join(dist, "specs"));
  for (const name of ["arms-warrior.html", "frost-mage.html"]) writeFileSync(join(dist, "specs", name), `<!doctype html>\n<html><body>${name}</body></html>\n`);
  const manifest = createDeploymentManifest({ dist, commitSha });
  const fixed = manifest.pages.slice(0, DEPLOYED_PAGES.length);
  const [arms, frost] = manifest.pages.slice(fixed.length);
  const fetchImpl = async () => assert.fail("An invalid manifest must not fetch.");
  const refuses = (pages, why) => assert.rejects(verifyDeployment(options({ manifest: { ...manifest, pages }, fetchImpl })), /fixed pages/, why);
  await refuses(fixed.slice(0, -1), "a required role page is missing");

  for (const path of ["specs/../index.html", "specs/a/b.html", "../secrets.html", "other/frost-mage.html", "specs/Frost-Mage.html", "specs/frost-mage.htm",
    "specs/frost--mage.html", "specs/-mage.html", "specs/frost mage.html", "https://elsewhere.test/specs/frost-mage.html", "//elsewhere.test/x.html", "s1.html", ""])
    await refuses([...fixed, { ...frost, path }], `a spec page named ${JSON.stringify(path)}`);
  await refuses([...fixed, { ...frost, path: 7 }], "a name that is not text");
  await refuses([...fixed, frost, arms], "spec pages out of order");
  await refuses([...fixed, frost, frost], "a spec page listed twice");
  await refuses([arms, ...fixed, frost], "a spec page ahead of a fixed page");
  await refuses([...fixed, { ...frost, sha256: "nope" }], "a spec page with no usable hash");
  await refuses([...fixed, ...Array.from({ length: 201 }, (_, i) => ({ ...frost, path: `specs/s${String(i).padStart(3, "0")}.html` }))], "more spec pages than any roster holds");

  // The build's folder is read the same way: a file of any other shape stops the manifest.
  writeFileSync(join(dist, "specs", "notes.txt"), "not a page");
  assert.throws(() => createDeploymentManifest({ dist, commitSha }), /Unexpected content in specs\/: specs\/notes\.txt/);
  rmSync(join(dist, "specs", "notes.txt"));
  mkdirSync(join(dist, "specs", "nested"));
  assert.throws(() => createDeploymentManifest({ dist, commitSha }), /Unexpected content in specs\/: specs\/nested/);
  rmSync(join(dist, "specs", "nested"), { recursive: true });
  writeFileSync(join(dist, "specs", "empty-spec.html"), "");
  assert.throws(() => createDeploymentManifest({ dist, commitSha }), /specs\/empty-spec\.html is empty or is not an HTML document/);
});

test("CI covers all browsers while Pages verification consumes the same run's trusted artifact", () => {
  const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  const deploy = readFileSync(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
  assert.match(ci, /browser: \[chromium, firefox, webkit\]/);
  assert.match(ci, /PLAYWRIGHT_BROWSER: \$\{\{ matrix.browser \}\}/);
  assert.match(deploy, /verify:\s+needs: \[build, deploy\]/);
  assert.equal((deploy.match(/name: deployment-expected-\$\{\{ github.run_id \}\}/g) || []).length, 2);
  assert.ok(deploy.indexOf("--create --dist dist") < deploy.indexOf("Upload the built site"));
  assert.match(deploy, /--sha "\$DEPLOY_SHA" --url "\$PAGE_URL"/);
  assert.doesNotMatch(deploy, /npm install|playwright install|run-id:/);
});

test("publisher dispatches bind checkout and page verification to the published commit despite an older event SHA", () => {
  const deploy = readFileSync(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
  const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  assert.match(deploy, /workflow_dispatch:\s+inputs:\s+commit_sha:/);
  assert.match(deploy, /DEPLOY_SHA: \$\{\{ inputs\.commit_sha \|\| github\.sha \}\}/);
  const nightly = readFileSync(new URL("../.github/workflows/nightly.yml", import.meta.url), "utf8");
  assert.match(nightly, /gh workflow run deploy\.yml --ref master -f commit_sha="\$\(git rev-parse HEAD\)"/,
    "nightly must dispatch the commit it just pushed");
  assert.match(nightly, /gh workflow run ci\.yml --ref master -f commit_sha="\$\(git rev-parse HEAD\)"/,
    "nightly browser checks must run against the commit it just pushed");
  const build = deploy.slice(deploy.indexOf("  build:"), deploy.indexOf("  deploy:"));
  const verify = deploy.slice(deploy.indexOf("  verify:"));
  for (const job of [build, verify]) {
    assert.ok(job.indexOf("name: Validate deployment commit") < job.indexOf("uses: actions/checkout@"),
      "untrusted dispatch input must be validated before checkout");
    assert.match(job, /ref: \$\{\{ env\.DEPLOY_SHA \}\}/);
    assert.match(job, /git rev-parse HEAD/);
    assert.match(job, /test [^\n]+ = "\$DEPLOY_SHA"/);
    assert.doesNotMatch(job, /--sha "\$GITHUB_SHA"/);
  }
  assert.match(build, /--create[^\n]+--sha "\$DEPLOY_SHA"/);
  assert.match(verify, /--manifest[^\n]+--sha "\$DEPLOY_SHA"/);
  assert.match(verify, /Verified public deployment commit/);
  const validators = [...deploy.matchAll(/\[\[ "\$DEPLOY_SHA" =~ (\S+) \]\]/g)].map((match) => new RegExp(match[1]));
  assert.equal(validators.length, 2);
  for (const validator of validators) {
    assert.ok(validator.test("b".repeat(40)));
    for (const bad of ["master", "refs/heads/master", "a".repeat(39), "a".repeat(41), "a".repeat(40) + "; echo bad"])
      assert.equal(validator.test(bad), false);
  }
  assert.match(ci, /workflow_dispatch:\s+inputs:\s+commit_sha:/);
  assert.match(ci, /CI_SHA: \$\{\{ inputs\.commit_sha \|\| github\.sha \}\}/);
  const ciTest = ci.slice(ci.indexOf("  test:"), ci.indexOf("  ui-invariants:"));
  const ciBrowser = ci.slice(ci.indexOf("  ui-invariants:"));
  for (const job of [ciTest, ciBrowser]) {
    assert.ok(job.indexOf("name: Validate test commit") < job.indexOf("uses: actions/checkout@"));
    assert.match(job, /ref: \$\{\{ env\.CI_SHA \}\}/);
    assert.match(job, /test "\$ACTUAL_SHA" = "\$CI_SHA"/);
    assert.match(job, /Workflow trigger commit/);
    const pattern = /\[\[ "\$CI_SHA" =~ (\S+) \]\]/.exec(job)?.[1];
    assert.ok(pattern);
    assert.equal(new RegExp(pattern).test("master"), false);
    assert.equal(new RegExp(pattern).test("b".repeat(40)), true);
  }
});
