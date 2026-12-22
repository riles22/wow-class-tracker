/* The home page's compressed size limit, and the early warning for it (2026-12-21, audit E4).

   test/build.test.mjs fails above the limit, and a failing test costs a night its publish.
   The page grew from 354 to 361 KiB in the week to 2026-12-21, so the nightly digest says so
   once it passes WARN_AT of the limit: about six weeks before the limit at that rate, which is
   time to trim the page or to raise the limit on purpose. */
import { execFileSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const HOME_GZIP_LIMIT_KIB = 416;
export const WARN_AT = 0.9;

export const gzipKiB = html => Math.ceil(gzipSync(html).length / 1024);

/* The digest's line for a page of this size, or null while there is room. */
export function pageWeightWarning(kib) {
  if (!(kib > HOME_GZIP_LIMIT_KIB * WARN_AT)) return null;
  const share = Math.floor(kib / HOME_GZIP_LIMIT_KIB * 100);
  return `_Home page size: ${kib} KiB compressed, ${share}% of the ${HOME_GZIP_LIMIT_KIB} KiB limit. Above the limit the build test fails and the night does not publish, so trim the page or raise the limit in src/page-weight.mjs before then._`;
}

/* The built home page as committed at `rev`. */
export const homePageKiBAt = (rev, root = ROOT) =>
  gzipKiB(execFileSync("git", ["show", `${rev}:dist/index.html`], { cwd: root, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 }));
