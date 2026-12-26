/* Static Retail rankings linked from the tracker and each spec. Keep the
   homepage's grades, including ties and temporarily unranked specs. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { esc } from "./html-safety.mjs";
import { listsBehind, savedVotes } from "./grade-context.mjs";
import { PHASES } from "./render.mjs";
import { openCycle } from "./normalize.mjs";
import { visitPixelHTML } from "./analytics.mjs";
import { siteNoticeLinesHTML } from "./site-notice.mjs";
import { gameSwitchHTML } from "./sister-site.mjs";
import { BRACKETS, ROLE_PAGES, closestPeer, currentNumbers, forecastLabel, letterChip, pairLink, scoreChange,
  seasonNameOf, specPagePlan, staticPageHTML, time } from "./render-spec-page.mjs";

export function roleLinks(current) {
  const links = Object.entries(ROLE_PAGES).filter(([r]) => r !== current)
    .map(([r, url]) => `<a href="${current ? "../" : ""}${url}">${r} tier list</a>`);
  return `<nav class="rolelinks" aria-label="Rankings by role">${links.join(" ")}</nav>`;
}

function rankings(plan, bracket, label, period, snapshots) {
  const value = item => item.spec.consensus?.[bracket]?.score ?? -1;
  const sorted = [...plan].sort((a, b) => value(b) - value(a));
  const leaders = sorted.filter(item => value(item) >= 0 && value(item) === value(sorted[0]));
  const name = s => `${esc(s.spec)} ${esc(s.class)}`;
  const lead = leaders.length && leaders.length < sorted.length
    ? `<p class="note">Highest score · ${leaders.map(item => name(item.spec)).join(", ")} (${value(leaders[0])}/100)</p>` : "";
  const trendFor = spec => period?.rows[`${spec.class}|${spec.spec}`]?.[bracket];
  const size = spec => Math.abs(trendFor(spec)?.delta ?? 0);
  const largest = Math.max(...sorted.map(({ spec }) => size(spec)));
  const movers = sorted.filter(({ spec }) => size(spec) === largest);
  const examples = movers.slice(0, 2).map(({ spec }) => `${name(spec)} ${scoreChange(trendFor(spec))}`);
  // Whose list moved the scores (2026-12-25), read from the two saved days the changes compare.
  const votesOn = (date, spec) => savedVotes(snapshots.find(s => s.date === date), `${spec.class}|${spec.spec}`, bracket);
  const cause = largest ? listsBehind(sorted.map(({ spec }) => ({ bracket, changed: size(spec) > 0,
    before: votesOn(period.start, spec), after: votesOn(period.end, spec) }))) : "";
  const change = period && period.start !== period.end
    ? `<p class="note">${time(period.start)} – ${time(period.end)} · ${largest
      ? `Largest net change · ${examples.join(", ")}${movers.length > 2 ? ` and ${movers.length - 2} more` : ""}${cause && ` · ${esc(cause)}`}`
      : sorted.some(({ spec }) => trendFor(spec)) ? "No net change in comparable scores." : "No comparable scores."}</p>` : "";
  const rows = sorted.map(({ spec, slug, name: file }) => {
    const c = spec.consensus?.[bracket];
    const trend = trendFor(spec);
    const compare = pairLink(spec, closestPeer(spec, plan, bracket), label, bracket);
    return `<tr><th scope="row"><div class="rank-spec"><a href="../${file}">${name(spec)}</a>${compare}</div></th>` +
      `<td>${letterChip(c?.tier, slug + "-" + bracket)}<span class="score">${esc(c?.score ?? "")}</span></td>` +
      `<td>${scoreChange(trend)}</td></tr>`;
  }).join("");
  return `<section aria-labelledby="${bracket}"><h2 id="${bracket}">${label} rankings</h2>${lead}${change}` +
    `<table class="rankings" aria-labelledby="${bracket}"><thead><tr><th scope="col">Spec</th><th scope="col">Tier / score</th><th scope="col">Change</th></tr></thead>` +
    `<tbody>${rows}</tbody></table></section>`;
}

// Compare only the current season's Mythic leaderboard metric for this role.
// Keep the published ranks. A failed refresh may still have an older sample.
function raidComparisons(role, plan, coverage, phases) {
  if (coverage?.season !== phases.liveSeason || !coverage?.encounters?.raid?.length) return "";
  const unit = role === "Healer" ? "HPS" : "DPS";
  const key = (s, id) => `${s.class}|${s.spec}|${id}`;
  const cuts = new Map((coverage.cuts ?? []).filter(c => c.bracket === "raid").map(c => [key(c, c.encounterId), c]));
  const peers = plan.map(({ spec, name }) => {
    const logs = currentNumbers(spec, phases).raid.filter(m => m.source === "warcraftlogs" &&
      m.sample?.kind === "leaderboard-entries" && m.sample.difficulty === 5 && m.sample.metric === unit.toLowerCase());
    return { spec, name, logs };
  });
  // A new season's boards before their first collection (src/wcl-coverage.mjs --start): nothing was tried, so nothing failed.
  const untried = (coverage.cuts ?? []).every(c => c.status === "failed") && !peers.some(p => p.logs.length);
  const tables = coverage.encounters.raid.map(({ id, name }, i) => {
    const rows = peers.map(({ spec, name: file, logs }) => ({
      spec, file, cut: cuts.get(key(spec, id)), m: logs.find(m => String(m.sample.encounterId) === String(id))
    })).sort((a, b) => (a.m?.rank ?? Infinity) - (b.m?.rank ?? Infinity));
    const body = rows.map(({ spec, file, cut, m }) => {
      const status = cut?.status === "failed" ? (untried ? "Awaiting collection" : "Collection failed") : cut?.status === "insufficient" ? "Insufficient logs" :
        !cut ? "Collection status unavailable" : !m ? "Awaiting collection" : "";
      const retained = status && m ? " · Older sample" : "";
      const checked = cut?.checkedAt ?? m?.sample.observedAt;
      const sample = m ? `${esc(m.n)} entries${m.thin ? " · Thin sample" : ""} · Latest log ${time(m.asOf)}` : "";
      const notes = [status + retained, sample, checked && "Checked " + time(checked)].filter(Boolean);
      return `<tr><th scope="row"><a href="../${file}#h-numbers">${esc(spec.spec)} ${esc(spec.class)}</a>` +
        `<small>${notes.join("<br>")}</small></th><td>${m?.rank ? "#" + esc(m.rank) : "—"}</td>` +
        `<td>${m ? esc(m.value.toLocaleString("en-US")) : "—"}</td><td>${esc(spec.consensus?.raid?.tier ?? "—")}</td></tr>`;
    });
    const zone = rows.find(r => r.m)?.m.sample.zoneId;
    const source = zone == null ? "" : `<p class="note"><a href="https://www.warcraftlogs.com/zone/rankings/${encodeURIComponent(zone)}#boss=${encodeURIComponent(id)}" rel="noopener">${esc(name)} on Warcraft Logs</a></p>`;
    return `<details class="boss"${i === 0 ? " open" : ""}><summary>${esc(name)}</summary>
<table aria-label="${esc(name)} Mythic ${role} comparison"><thead><tr>
<th scope="col">Spec</th><th scope="col">Log rank</th><th scope="col">Median ${unit}</th><th scope="col">Raid tier</th>
</tr></thead><tbody>${body.join("")}</tbody></table>${source}</details>`;
  });
  return `<section aria-labelledby="bosses"><h2 id="bosses">Mythic raid results by boss</h2>
<p class="note">${role === "Tank" ? "Tank DPS measures damage dealt. It cannot tell you which tank survives best. " : ""}Warcraft Logs ranks ${role} specs by median ${unit} among their top leaderboard entries. Players can appear more than once. These samples do not represent all players or affect raid tiers. Dates are UTC.</p>
${tables.join("\n")}</section>`;
}

export function renderRolePage(role, published, { siteUrl, template, phases = PHASES, snapshots = [] }) {
  if (!siteUrl || !Object.hasOwn(ROLE_PAGES, role)) throw new Error("Role page requires a known role and site URL.");
  const file = ROLE_PAGES[role];
  const plan = specPagePlan(published).filter(p => p.spec.role === role);
  if (!plan.length) throw new Error(`No specs for ${role} rankings`);
  const season = seasonNameOf(phases);
  const title = `WoW Midnight ${role} Tier List | Raid and Mythic+ ${season}`;
  const bosses = raidComparisons(role, plan, published.wclCoverage, phases);
  const description = `Compare ${plan.length} ${role} specs in WoW Midnight ${season}. See raid and Mythic+ tier lists, consensus scores${bosses ? ", Mythic boss results" : ""} and recent changes.`;
  const period = published.history?.trends?.[7]?.[0];
  const report = published.meta?.forecastReport;
  const pastAccuracy = report?.comparable && report.forecastPatch
    ? `<p class="note"><a href="../forecast-report.html">How accurate was our ${esc(report.forecastPatch)} forecast?</a> Compare past predictions with settled raid and Mythic+ tiers.</p>` : "";
  const comparison = period && period.start !== period.end
    ? `${period.reason ? esc(period.reason) + " " : ""}A dash indicates missing data.`
    : "Changes will appear after two comparable snapshots.";
  // A link only: these tables stay the live season's (owner decision 2026-12-25).
  const forecast = forecastLabel(plan.map(p => p.spec), phases)
    ? `<p class="cta"><a class="open" href="../#src=projection&amp;era=ptr&amp;role=${role}">${esc(openCycle(phases).patch)} forecast for ${role === "DPS" ? role : role.toLowerCase() + "s"}</a></p>` : "";
  const body = `${forecast}<nav class="rolelinks" aria-label="Jump to rankings"><a href="#raid">Raid</a><a href="#mplus">Mythic+</a>${bosses ? '<a href="#bosses">Results by boss</a>' : ""}</nav>` +
    `<p class="note">Ranked by the average tier-list score out of 100. Open a spec for sources and history. <span class="pair-hint">Choose Compare to see the closest score in the same rankings. </span>${comparison}</p>` +
    BRACKETS.map(([b, label]) => rankings(plan, b, label, period, snapshots)).join("") + bosses + pastAccuracy + roleLinks(role);
  return staticPageHTML(template, {
    __TITLE__: esc(title), __PREVIEW_TITLE__: esc(title),
    __DESCRIPTION__: esc(description), __PREVIEW_DESCRIPTION__: esc(description),
    __SITE__: esc(siteUrl), __URL__: esc(siteUrl + file),
    __SPEC__: `WoW Midnight ${role}`,
    __KICKER__: `${esc(season)} · ${plan.length} specs · Live rankings`,
    __SEASON_CHIP__: esc(`${season} · ${phases.liveLabel}`.toUpperCase()),
    __TRACKER_HREF__: `../#era=live&amp;role=${role}`,
    __SOURCES_NOTE__: "Open a spec for links to each tier list behind its grades.",
    __SITE_NOTICE__: siteNoticeLinesHTML(),
    __GAME_SWITCH__: gameSwitchHTML(role),
    __VISIT_PIXEL__: visitPixelHTML("/" + file, title),
    __BODY__: body,
  });
}

export async function renderRolePages(published, { root, siteUrl, snapshots }) {
  const template = await readFile(path.join(root, "src", "spec-page-template.html"), "utf8");
  return Object.entries(ROLE_PAGES).map(([role, name]) => ({
    name, html: renderRolePage(role, published, { template, siteUrl, snapshots })
  }));
}
