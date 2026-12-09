/* The link from a spec page to Riley's WoW: Forever tracker (2026-12-09, owner go-ahead).

   That tracker is a separate site and repository with its own data. Until this change the
   only link to it anywhere was the masthead switch on the tracker page, so a search engine
   had one path to it. Each spec page's footer now carries one more: to the same spec's
   page there when that game has the spec, else to its home page.

   FOREVER_SPEC_SLUGS is hand-kept: the Forever spec pages whose address is also a retail
   spec page's (`specs/<spec>-<class>.html` on both sites), read off the two sitemaps on
   2026-12-09. It is the one thing of that tracker written here. A slug missing from it only
   costs a deep link (the home page is linked instead); a slug that tracker later drops
   would be a dead link, so its own test suite builds every page named here. Its Feral Druid
   (two pages, DPS and tank) and Combat Rogue have no retail page of the same name and are
   left to the home link. */
import { esc } from "./html-safety.mjs";

export const FOREVER_URL = "https://forever.wowspectracker.com/";

export const FOREVER_SPEC_SLUGS = Object.freeze([
  "affliction-warlock", "arcane-mage", "arms-warrior", "assassination-rogue", "balance-druid",
  "beast-mastery-hunter", "demonology-warlock", "destruction-warlock", "discipline-priest",
  "elemental-shaman", "enhancement-shaman", "fire-mage", "frost-mage", "fury-warrior",
  "holy-paladin", "holy-priest", "marksmanship-hunter", "protection-paladin",
  "protection-warrior", "restoration-druid", "restoration-shaman", "retribution-paladin",
  "shadow-priest", "subtlety-rogue", "survival-hunter",
]);

/** The Forever page for a retail spec-page slug, or null when that game has no page of the name. */
export const foreverSpecHref = slug =>
  FOREVER_SPEC_SLUGS.includes(slug) ? `${FOREVER_URL}specs/${slug}.html` : null;

/** One footer paragraph: the spec's own Forever page when there is one, else that site's home. */
export function foreverNoteHTML(specName, slug) {
  const deep = foreverSpecHref(slug);
  const link = deep
    ? `<a href="${esc(deep)}" rel="noopener">${esc(specName)} on the Forever spec tracker</a> has`
    : `The <a href="${esc(FOREVER_URL)}" rel="noopener">Forever spec tracker</a> has`;
  return `<p class="fine">Playing WoW: Forever? ${link} that game's tier lists.</p>`;
}
