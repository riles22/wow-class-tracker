/* Tiny static server for dist/ — preview only, no dependencies. */

import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { INDEXNOW_KEY_FILE } from "./indexnow.mjs";
import { FONT_ASSETS, FONT_DIR, fontAssetType } from "./fonts.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 8317);

/* The site publishes its pages plus fetchable launcher icons. Allowlisted names only:
   a path taken from the request must never reach the filesystem unfiltered. Unknown
   paths keep the historical index.html fallback used by the preview. s1.html is the
   frozen Season-1 archive (emitted only once its record exists — a 404 before then is
   honest). */
const FILES = new Map([
  ["/", { name: "index.html", type: "text/html; charset=utf-8" }],
  ["/index.html", { name: "index.html", type: "text/html; charset=utf-8" }],
  ["/forecast-report.html", { name: "forecast-report.html", type: "text/html; charset=utf-8" }],
  ["/s1.html", { name: "s1.html", type: "text/html; charset=utf-8" }],
  ...["dps", "tank", "healer"].map(role => [`/roles/${role}.html`, { name: `roles/${role}.html`, type: "text/html; charset=utf-8" }]),
  ["/favicon.ico", { name: "favicon.ico", type: "image/x-icon" }],
  ["/favicon-192.png", { name: "favicon-192.png", type: "image/png" }],
  ["/apple-touch-icon.png", { name: "apple-touch-icon.png", type: "image/png" }],
  ["/og-card.png", { name: "og-card.png", type: "image/png" }],
  ...FONT_ASSETS.map(name => [`/${FONT_DIR}/${name}`, { name: `${FONT_DIR}/${name}`, type: fontAssetType(name) }]),
  ["/robots.txt", { name: "robots.txt", type: "text/plain; charset=utf-8" }],
  ["/sitemap.xml", { name: "sitemap.xml", type: "application/xml; charset=utf-8" }],
  [`/${INDEXNOW_KEY_FILE}`, { name: INDEXNOW_KEY_FILE, type: "text/plain; charset=utf-8" }],
]);

/* The per-spec pages (dist/specs/<spec>-<class>.html, 2026-12-08) are too many to list by
   hand, so the same rule is applied another way: a request names one only by matching the
   page-name shape, and the file that is then read is the entry of that name in the
   folder's own listing, never the request's text. */
const SPEC_PAGE = /^\/specs\/([a-z0-9]+(?:-[a-z0-9]+)*\.html)$/;
async function specPage(pathname, root) {
  const wanted = SPEC_PAGE.exec(pathname)?.[1];
  if (!wanted) return null;
  const listed = (await readdir(path.join(root, "dist", "specs")).catch(() => [])).find(name => name === wanted);
  return listed ? { name: `specs/${listed}`, type: "text/html; charset=utf-8" } : null;
}

/** The file a request path is answered with, or null for a 404. Unknown paths under /specs/,
    /roles/ or /fonts/ get no index.html fallback: the tracker served from a subfolder
    would resolve its own relative links against that folder. */
export async function fileFor(pathname, root = ROOT) {
  return FILES.get(pathname) ?? await specPage(pathname, root) ?? (/^\/(specs|roles|fonts)\//.test(pathname) ? null : FILES.get("/"));
}

// Listens only when run directly (`npm run serve`), so a test can import fileFor.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://localhost").pathname;
    const file = await fileFor(pathname);
    if (!file) {
      // The page GitHub Pages answers a missing address with, when it has been built.
      const page = await readFile(path.join(ROOT, "dist", "404.html")).catch(() => null);
      res.writeHead(404, { "Content-Type": page ? "text/html; charset=utf-8" : "text/plain" });
      res.end(page ?? `${pathname} is not a page of this site`);
      return;
    }
    try {
      const body = await readFile(path.join(ROOT, "dist", ...file.name.split("/")));
      res.writeHead(200, { "Content-Type": file.type });
      res.end(body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end(`dist/${file.name} not found — run \`npm run build\` first`);
    }
  }).listen(PORT, () => console.log(`serving dist/ at http://localhost:${PORT}`));
}
