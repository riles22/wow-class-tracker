/* Shared spec addresses in the Retail and Forever sitemaps. Keep these in sync
   with the other tracker. Forever has two Feral pages, so route Retail's Feral
   to DPS explicitly. For other unmatched specs offer the role's rankings. */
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

export const foreverSpecHref = slug =>
  slug === "feral-druid" ? `${FOREVER_URL}specs/feral-druid-dps.html` :
  FOREVER_SPEC_SLUGS.includes(slug) ? `${FOREVER_URL}specs/${slug}.html` : null;

export function gameSwitchHTML(role, slug, specName) {
  const deep = foreverSpecHref(slug);
  const known = ["DPS", "Healer", "Tank"].includes(role);
  const href = deep ?? (known ? `${FOREVER_URL}roles/${role.toLowerCase()}.html` : FOREVER_URL);
  const label = deep ? `Forever · ${specName}${slug === "feral-druid" ? " DPS" : ""}`
    : known ? `Forever ${role} rankings` : "Forever spec tracker";
  const text = slug && !deep && known ? `Forever ${role}` : "Forever";
  return `<nav class="gameswitch" aria-label="Game version"><span aria-current="page">Retail</span>` +
    `<a href="${esc(href)}" rel="noopener" aria-label="${esc(label)}" title="${esc(label)}">${esc(text)}</a></nav>`;
}
