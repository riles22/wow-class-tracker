/* dist/404.html: what GitHub Pages answers a mistyped address with (audit 2026-12-21, A11).
   Until then a reader got GitHub's own error page, which has no way back to the site and
   runs off the side of a phone.

   Pages serves this one file for any missing path, at any depth, so every link here is
   root-absolute. It carries no script, no data and no visit counter, tells search engines
   to skip it, and is not in the sitemap. The colours are the site's (src/template.html). */
import { ROLE_PAGES } from "./render-spec-page.mjs";

export const NOT_FOUND_PAGE = "404.html";

export function notFoundHTML() {
  const roles = Object.entries(ROLE_PAGES)
    .map(([role, url]) => `<li><a href="/${url}">${role} tier list</a></li>`).join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>Page not found | Spec Tracker</title>
<link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png">
<style>
  *{box-sizing:border-box}
  body{margin:0; min-height:100vh; display:grid; place-items:center; padding:24px; background:#0B0713; color:#EDE7F7;
    font:16px/1.55 Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
  main{max-width:34rem; min-width:0}
  h1{margin:0 0 8px; font:600 28px/1.25 Cinzel,Georgia,'Times New Roman',serif}
  p{margin:0 0 16px; color:#A99BC7}
  ul{margin:0; padding:0; list-style:none; display:flex; flex-wrap:wrap; gap:8px 20px}
  a{color:#7FD8FF; display:inline-block; padding:6px 0}
  a:focus-visible{outline:2px solid #7FD8FF; outline-offset:3px; border-radius:3px}
</style>
</head>
<body>
<main>
<h1>There is no page at this address</h1>
<p>The link may be old or mistyped. Every spec and its rankings are on the tracker.</p>
<ul><li><a href="/">Spec Tracker</a></li>${roles}</ul>
</main>
</body>
</html>
`;
}
