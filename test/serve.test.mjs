import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileFor } from "../src/serve.mjs";
import { INDEXNOW_KEY_FILE } from "../src/indexnow.mjs";
import { FONT_FILES } from "../src/fonts.mjs";

/* The preview server answers by allowlist: a path taken from a request never reaches the
   filesystem unfiltered. The per-spec pages (2026-12-08) are too many to list by name, so
   this pins the rule that stands in for the list. Importing the module must not start a
   server, or this file would hold the port and never exit. */
test("the preview server serves a spec page only when its name has the page shape and the file is in dist/specs", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "tracker-serve-"));
  try {
    await mkdir(path.join(root, "dist", "specs"), { recursive: true });
    await writeFile(path.join(root, "dist", "specs", "frost-mage.html"), "<html></html>");
    await writeFile(path.join(root, "dist", "specs", "notes.txt"), "not a page");
    await writeFile(path.join(root, "dist", "secret.html"), "<html></html>");
    const html = "text/html; charset=utf-8";

    assert.deepEqual(await fileFor("/specs/frost-mage.html", root), { name: "specs/frost-mage.html", type: html });
    for (const role of ["dps", "tank", "healer"]) {
      assert.deepEqual(await fileFor(`/roles/${role}.html`, root), { name: `roles/${role}.html`, type: html });
    }
    for (const pathname of ["/roles/", "/roles/rogue.html", "/roles/../secret.html"]) assert.equal(await fileFor(pathname, root), null);
    // The fixed pages keep their names, and an unknown path keeps the index fallback.
    assert.deepEqual(await fileFor("/", root), { name: "index.html", type: html });
    assert.deepEqual(await fileFor("/forecast-report.html", root), { name: "forecast-report.html", type: html });
    assert.deepEqual(await fileFor("/sitemap.xml", root), { name: "sitemap.xml", type: "application/xml; charset=utf-8" });
    assert.deepEqual(await fileFor("/favicon.ico", root), { name: "favicon.ico", type: "image/x-icon" }, "an icon request is not answered with the page");
    assert.deepEqual(await fileFor(`/${INDEXNOW_KEY_FILE}`, root), { name: INDEXNOW_KEY_FILE, type: "text/plain; charset=utf-8" }, "the IndexNow key file is served as text");
    for (const name of FONT_FILES) assert.deepEqual(await fileFor(`/fonts/${name}`, root), { name: `fonts/${name}`, type: "font/woff2" });
    assert.deepEqual(await fileFor("/fonts/OFL-inter.txt", root), { name: "fonts/OFL-inter.txt", type: "text/plain; charset=utf-8" }, "each typeface's license is served beside it");
    for (const pathname of ["/fonts/", "/fonts/other.woff2", "/fonts/../secret.html"]) assert.equal(await fileFor(pathname, root), null, pathname);
    assert.deepEqual(await fileFor("/anything-else", root), { name: "index.html", type: html });
    assert.deepEqual(await fileFor("/secret.html", root), { name: "index.html", type: html }, "a file in dist that is not allowlisted is never read");

    // Under /specs/ there is no fallback: a name of the wrong shape, or one with no file, is a 404.
    for (const pathname of ["/specs/arms-warrior.html", "/specs/", "/specs/notes.txt", "/specs/Frost-Mage.html", "/specs/frost-mage.htm",
      "/specs/frost-mage.html/", "/specs/a/frost-mage.html", "/specs/..%2Fsecret.html", "/specs/%2e%2e/secret.html", "/specs/frost--mage.html",
      "/specs/frost-mage.html%00", "/specs/\\frost-mage.html"])
      assert.equal(await fileFor(pathname, root), null, pathname);
    // What the URL parser hands the server for a dot-segment request is already outside /specs/.
    assert.equal(new URL("/specs/../secret.html", "http://localhost").pathname, "/secret.html");
    assert.equal(new URL("/specs/%2e%2e/secret.html", "http://localhost").pathname, "/secret.html");
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("with no dist/specs folder a spec-page path is a 404, not an error", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "tracker-serve-empty-"));
  try {
    assert.equal(await fileFor("/specs/frost-mage.html", root), null);
    assert.deepEqual(await fileFor("/index.html", root), { name: "index.html", type: "text/html; charset=utf-8" });
  } finally { await rm(root, { recursive: true, force: true }); }
});
