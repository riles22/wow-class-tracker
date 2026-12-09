/* The fan-site notice every published page carries in its footer (owner go-ahead
   2026-12-08). Two lines, and this module is the only place their wording is written:

   - whose the game's names are, and that this site is not Blizzard's. The tracker
     credited its outlets and creators and said nothing about Blizzard;
   - where to send a correction or a removal request: the repository's public issues
     page, so an outlet, a creator or a reader has somewhere to go.

   Deliberately NOT here, because the site has nothing they would describe: terms of use
   (no accounts, nothing sold), a cookie notice (no cookies; the visit-counting line
   beside this one says so) and a privacy page (that same line is the whole of it).

   The wording is fixed text, not data, so it is safe to place in a page unescaped. */
export const ISSUES_URL = "https://github.com/riles22/wow-class-tracker/issues";

export const TRADEMARK_NOTICE = "World of Warcraft and Blizzard Entertainment are trademarks or registered trademarks of Blizzard Entertainment, Inc. " +
  "This is a fan-made site, not affiliated with or endorsed by Blizzard Entertainment.";

/* `newTab` follows the page it sits on: the tracker and the archive open outside links in a
   new tab, the spec pages and the forecast report do not. */
export const contactNoticeHTML = ({ newTab = false } = {}) =>
  `Corrections or removal requests: <a href="${ISSUES_URL}"${newTab ? ' target="_blank"' : ""} rel="noopener">open an issue on GitHub</a>.`;

/* For the three templates whose footer ends in a `.credit` block of `.keep` lines. */
export const siteNoticeLinesHTML = options =>
  `<span class="keep">${TRADEMARK_NOTICE}</span>\n      <span class="keep">${contactNoticeHTML(options)}</span>`;

/* For the forecast report, whose footer is one run of sentences. */
export const siteNoticeInlineHTML = options => `${TRADEMARK_NOTICE} ${contactNoticeHTML(options)}`;

export const SITE_NOTICE_TOKEN = "__SITE_NOTICE__";
