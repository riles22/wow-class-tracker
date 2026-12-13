/* Static Retail rankings linked from the tracker and each spec. Keep the
   homepage's grades, including ties and temporarily unranked specs. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { esc } from "./html-safety.mjs";
import { PHASES } from "./render.mjs";
import { visitPixelHTML } from "./analytics.mjs";
import { siteNoticeLinesHTML } from "./site-notice.mjs";
import { FOREVER_URL } from "./sister-site.mjs";
import { BRACKETS, ROLE_PAGES, letterChip, scoreChange, seasonNameOf, specPagePlan, staticPageHTML, time } from "./render-spec-page.mjs";

export function roleLinks(current) {
  const links = Object.entries(ROLE_PAGES).filter(([r]) => r !== current)
    .map(([r, url]) => `<a href="${current ? "../" : ""}${url}">${r} tier list</a>`);
  return `<nav class="rolelinks" aria-label="Rankings by role">${links.join(" ")}</nav>`;
}

function rankings(plan, bracket, label, period) {
  const value = item => item.spec.consensus?.[bracket]?.score ?? -1;
  const sorted = [...plan].sort((a, b) => value(b) - value(a));
  const leaders = sorted.filter(item => value(item) >= 0 && value(item) === value(sorted[0]));
  const name = s => `${esc(s.spec)} ${esc(s.class)}`;
  const lead = leaders.length && leaders.length < sorted.length
    ? `<p class="note">Highest score · ${leaders.map(item => name(item.spec)).join(", ")} (${value(leaders[0])}/100)</p>` : "";
  const rows = sorted.map(({ spec, slug, name: file }) => {
    const c = spec.consensus?.[bracket];
    const trend = period?.rows[`${spec.class}|${spec.spec}`]?.[bracket];
    return `<tr><th scope="row"><a href="../${file}">${name(spec)}</a></th>` +
      `<td>${letterChip(c?.tier, slug + "-" + bracket)}<span class="score">${esc(c?.score ?? "")}</span></td>` +
      `<td>${scoreChange(trend)}</td></tr>`;
  }).join("");
  return `<section aria-labelledby="${bracket}"><h2 id="${bracket}">${label} rankings</h2>${lead}` +
    `<table class="rankings" aria-labelledby="${bracket}"><thead><tr><th scope="col">Spec</th><th scope="col">Tier / score</th><th scope="col">Change</th></tr></thead>` +
    `<tbody>${rows}</tbody></table></section>`;
}

export function renderRolePage(role, published, { siteUrl, template, phases = PHASES }) {
  if (!siteUrl || !Object.hasOwn(ROLE_PAGES, role)) throw new Error("Role page requires a known role and site URL.");
  const file = ROLE_PAGES[role];
  const plan = specPagePlan(published).filter(p => p.spec.role === role);
  if (!plan.length) throw new Error(`No specs for ${role} rankings`);
  const season = seasonNameOf(phases);
  const title = `WoW Midnight ${role} Tier List | Raid and Mythic+ ${season}`;
  const description = `Compare ${plan.length} ${role} specs in WoW Midnight ${season}. See raid and Mythic+ tier lists, consensus scores and recent changes by specialization.`;
  const period = published.history?.trends?.[7]?.[0];
  const comparison = period && period.start !== period.end
    ? `Changes compare ${time(period.start)} with ${time(period.end)}. ${period.reason ? esc(period.reason) + " " : ""}A dash indicates missing data.`
    : "Changes will appear after two comparable snapshots.";
  const body = `<nav class="rolelinks" aria-label="Jump to rankings"><a href="#raid">Raid</a><a href="#mplus">Mythic+</a></nav>` +
    `<p class="note">Ranked by the average tier-list score out of 100. Open a spec for sources and history. ${comparison}</p>` +
    BRACKETS.map(([b, label]) => rankings(plan, b, label, period)).join("") + roleLinks(role);
  return staticPageHTML(template, {
    __TITLE__: esc(title), __PREVIEW_TITLE__: esc(title),
    __DESCRIPTION__: esc(description), __PREVIEW_DESCRIPTION__: esc(description),
    __SITE__: esc(siteUrl), __URL__: esc(siteUrl + file),
    __SPEC__: `WoW Midnight ${role}`,
    __KICKER__: `${esc(season)} · ${plan.length} specs · Live rankings`,
    __SEASON_CHIP__: esc(`${season} · ${phases.liveLabel}`.toUpperCase()),
    __TRACKER_HREF__: `../index.html#era=live&amp;role=${role}`,
    __SITE_NOTICE__: siteNoticeLinesHTML(),
    __FOREVER_NOTE__: `<p class="fine">Playing WoW: Forever? <a href="${FOREVER_URL}${file}" rel="noopener">See Forever ${role} rankings</a>.</p>`,
    __VISIT_PIXEL__: visitPixelHTML("/" + file, title),
    __BODY__: body,
  });
}

export async function renderRolePages(published, { root, siteUrl }) {
  const template = await readFile(path.join(root, "src", "spec-page-template.html"), "utf8");
  return Object.entries(ROLE_PAGES).map(([role, name]) => ({
    name, html: renderRolePage(role, published, { template, siteUrl })
  }));
}
