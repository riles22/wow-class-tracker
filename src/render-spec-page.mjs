/* One static page per spec (2026-12-08, owner decisions the same day: the address is
   specs/<spec>-<class>.html, and a page shows the consensus letters, each list's own letter,
   the live season's numbers and the tier set).

   Why: the tracker's deep links are hash-based, so the whole site was one URL and a search
   for one spec had no page of its own. Each of these is a plain document a crawler can read:
   no script, like the season archive, so its CSP is default-src 'none'.

   Where the content comes from: the PUBLICATION payload, the same object build.mjs
   serialises into the tracker page. A letter here is read off spec.consensus[bracket], which
   is what the grid draws, so the two cannot disagree. Nothing is recomputed.

   Honest source typing (CLAUDE.md hard rule 3) holds here as on the tracker:
   - a number stays a number. Each row keeps its source's name, its date, its sample size
     where the source gives one, and its rank within role. None becomes a letter;
   - a page is about the LIVE season, so it shows a number only when the number is live-era
     and dated on or after the season opened (PHASES.liveSince, the tracker's own season
     test). PTR test numbers, Warcraft Logs' retained pre-season aggregates and anything
     older are counted in one sentence and left on the tracker, where each has its caveat;
   - current-season expert opinions and live game changes get their own dated sections.
     The forecast and PTR notes stay in the interactive tracker; while a cycle is open the
     page links to them (2026-12-25), and still prints no forecast letter.

   src/spec-page-template.html is presentation only (rule 4): every name, letter, number and
   date on a page is injected here, and everything data-driven passes through esc(). */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esc, scriptTagCount } from "./html-safety.mjs";
import { staticFontsHTML } from "./fonts.mjs";
import { PHASES, displayedLivePatch } from "./normalize.mjs";
import { hasForecast, isTuningLine } from "./render.mjs";
import { opinionText } from "./opinions.mjs";
import { VISIT_PIXEL_IMG_SRC, visitPixelHTML } from "./analytics.mjs";
import { siteNoticeLinesHTML } from "./site-notice.mjs";
import { gameSwitchHTML } from "./sister-site.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const SPEC_PAGE_DIR = "specs";
/* The only shape a spec page's file name may take. serve.mjs and verify-deployment.mjs each
   restate it rather than import the renderer (the deploy check runs with no build beside
   it), and so do the UI invariants, whose href allowlists run inside the page. */
export const SPEC_PAGE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const slugify = text => String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** "frost-mage": spec first, the way the spec is searched for. */
export const specPageSlug = spec => slugify(`${spec.spec} ${spec.class}`);
/** "mage-frost": the tracker's own drawer slug. This must stay the template's `slugOf`
    formula exactly, or the page's link back opens no drawer; a build test compares the two. */
export const SPEC_HASH_SLUG_SOURCE = 'const slugOf = s => `${s.class} ${s.spec}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");';
export const specHashSlug = spec => `${spec.class} ${spec.spec}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const specPageName = spec => `${SPEC_PAGE_DIR}/${specPageSlug(spec)}.html`;

/** Every spec with its page: class, then spec. Throws on a slug two specs would share or
    one that is not a plain file name, so a page can never overwrite another's. */
export function specPagePlan(published) {
  const seen = new Map();
  return [...(published.specs ?? [])]
    .sort((a, b) => a.class.localeCompare(b.class) || a.spec.localeCompare(b.spec))
    .map(spec => {
      const slug = specPageSlug(spec);
      if (!SPEC_PAGE_SLUG.test(slug)) throw new Error(`spec page: "${spec.spec} ${spec.class}" has no usable page name`);
      if (seen.has(slug)) throw new Error(`spec page: ${spec.spec} ${spec.class} and ${seen.get(slug)} would share ${slug}.html`);
      seen.set(slug, `${spec.spec} ${spec.class}`);
      return { spec, slug, name: `${SPEC_PAGE_DIR}/${slug}.html`, hash: specHashSlug(spec) };
    });
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
const day = value => (String(value ?? "").match(ISO_DAY) ?? [null])[0];
export const time = value => { const d = day(value); return d ? `<time datetime="${d}">${d}</time>` : ""; };
const safeHref = url => /^https:\/\//i.test(String(url ?? "")) ? String(url) : null;
const link = (url, text) => { const href = safeHref(url); return href ? `<a href="${esc(href)}" rel="noopener">${text}</a>` : text; };
// The tracker prints numbers with toLocaleString("en-US"); the same call keeps the two alike.
const num = value => typeof value === "number" && Number.isFinite(value) ? value.toLocaleString("en-US") : esc(String(value));
// "A+" -> t-aplus; a minus shares its letter's colour ("A-" -> t-a); an unknown letter
// falls back to the plain chip, as on the archive page.
const tierClass = tier => "t-" + String(tier).toLowerCase().replace(/\+/g, "plus").replace(/[^a-z]/g, "");
/* data-letter is what the build test and the UI invariant read a letter by: "cons-raid",
   "icyveins-mplus". It carries the letter's identity, never the letter. */
export const letterChip = (tier, key) => tier
  ? `<span class="tier ${tierClass(tier)}" data-letter="${esc(key)}">${esc(tier)}</span>`
  : `<span class="none" data-letter="${esc(key)}">—</span>`;

export const BRACKETS = [["raid", "Raid", "raid"], ["mplus", "Mythic+", "Mythic+"]];
export const ROLE_PAGES = Object.freeze({ DPS: "roles/dps.html", Tank: "roles/tank.html", Healer: "roles/healer.html" });
const ROLE_GROUP = { DPS: "DPS specs", Healer: "healers", Tank: "tanks" };
const roleGroup = role => ROLE_GROUP[role] ?? `${role} specs`;
export const seasonNameOf = (phases, season = phases.liveSeason) => {
  const i = (phases.seasonOrder ?? []).indexOf(season);
  return i < 0 ? "the live season" : `Season ${i + 1}`;
};
/** The open cycle's label, before and after launch, when these specs have a forecast to link to. */
export const forecastLabel = (specs, phases) => !phases.ptrSunset &&
  specs.some(s => BRACKETS.some(([b]) => hasForecast(s.projection?.[b]))) && phases.ptr?.label;
const joinWords = list => list.length <= 1 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;

// Use the published score visitors see. For an equal gap prefer the higher score,
// then the first page slug so input order never changes a tie.
export function closestPeer(spec, plan, bracket) {
  const score = s => {
    const c = s.consensus?.[bracket];
    return c?.tier && Number.isFinite(c.score) && c.score >= 0 && c.score <= 100 ? c.score : null;
  };
  const own = score(spec);
  if (own == null || !Object.hasOwn(ROLE_PAGES, spec.role)) return null;
  const hash = specHashSlug(spec);
  const gap = p => Math.abs(score(p.spec) - own);
  return plan.filter(p => p.hash !== hash && p.spec.role === spec.role && score(p.spec) != null)
    .sort((a, b) => gap(a) - gap(b) || score(b.spec) - score(a.spec) || a.slug.localeCompare(b.slug, "en"))[0] ?? null;
}

export function pairLink(spec, peer, bracketLabel, roleBracket = null) {
  if (!peer) return "";
  const own = `${spec.spec} ${spec.class}`;
  const other = `${peer.spec.spec} ${peer.spec.class}`;
  const title = `Compare ${own} with ${other} · ${bracketLabel}`;
  const text = `Compare with ${other}`;
  const label = `${text} · ${bracketLabel} · ${own}`;
  const hash = specHashSlug(spec);
  const context = roleBracket ? `&amp;sort=${esc(roleBracket)}&amp;from=role` : "";
  const anchor = roleBracket ? ` id="${esc(roleBracket)}-${hash}"` : "";
  return `<a class="pair-link" href="../#cmp=${hash},${esc(peer.hash)}${context}"${anchor} aria-label="${esc(label)}" title="${esc(title)}">${esc(text)}</a>`;
}

function pairLinks(spec, plan) {
  const pairs = new Map();
  for (const [bracket, label] of BRACKETS) {
    const peer = closestPeer(spec, plan, bracket);
    if (!peer) continue;
    if (!pairs.has(peer)) pairs.set(peer, []);
    pairs.get(peer).push(label);
  }
  if (!pairs.size) return "";
  const links = [...pairs].map(([peer, labels]) => {
    const label = joinWords(labels);
    return `<span>${label} ${pairLink(spec, peer, label)}</span>`;
  });
  return `<nav class="pairs" aria-label="Compare specs"><b>Closest scores among ${esc(roleGroup(spec.role))}</b>${links.join("")}</nav>`;
}

/* The tracker's own era test for a metric (template.html metricEra): an explicit era wins,
   else a name carrying the open cycle's marker is that cycle's. */
const metricEra = (m, phases) => m.era ?? (phases.ptr && String(m.name ?? "").includes(phases.ptr.marker) ? "ptr" : "live");
const inSeason = (date, phases) => !!day(date) && !!phases.liveSince && day(date) >= phases.liveSince;
// Warcraft Logs' pre-season population aggregates: kept on file with their own dates, no
// longer refreshed, and filed by the tracker under "Historical WCL aggregates".
const retainedAggregate = m => m.source === "warcraftlogs" && m.sample?.kind !== "leaderboard-entries";

/** The numbers a spec page shows, and a count of what it leaves on the tracker. */
export function currentNumbers(spec, phases = PHASES, encounters = null) {
  const shown = { raid: [], mplus: [] };
  const omitted = { ptr: 0, older: 0 };
  for (const m of spec.metrics ?? []) {
    if (!(m.bracket in shown)) continue;
    if (metricEra(m, phases) !== "live") omitted.ptr++;
    else if (retainedAggregate(m) || !inSeason(m.asOf, phases)) omitted.older++;
    else shown[m.bracket].push(m);
  }
  // Per-encounter leaderboard rows follow the collector's own encounter order; every other
  // row keeps the payload's order and comes first.
  for (const [bracket, rows] of Object.entries(shown)) {
    const order = (encounters?.[bracket] ?? []).map(e => String(e.id));
    const at = m => { const i = order.indexOf(String(m.sample?.encounterId)); return i < 0 ? order.length : i; };
    const general = rows.filter(m => m.sample?.kind !== "leaderboard-entries");
    const boards = rows.filter(m => m.sample?.kind === "leaderboard-entries")
      .map((m, i) => ({ m, i })).sort((x, y) => at(x.m) - at(y.m) || x.i - y.i).map(x => x.m);
    shown[bracket] = [...general, ...boards];
  }
  return { ...shown, omitted };
}

/* The registry page a list's letter came from: the spec's own role page, else the all-roles
   page. Ancillary pages (per-boss cuts, survivability) are never a letter's source. */
function listPage(source, bracket, role) {
  const pages = (source.pages ?? []).filter(p => p.bracket === bracket && !p.ancillary);
  return pages.find(p => p.role === role) ?? pages.find(p => p.role === "All" || p.role == null) ?? null;
}

// Only the build decides which votes to omit. Group brackets only when they lose the same lists.
function listImpact(spec, published, phases) {
  const scenario = published.listScenario?.rows[`${spec.class}|${spec.spec}`];
  if (!scenario) return "";
  const byLists = new Map();
  const reasons = [];
  for (const [b, , word] of BRACKETS) {
    if (!Object.hasOwn(scenario, b)) continue;
    const before = spec.consensus[b];
    const after = scenario[b];
    const omitted = published.sources.filter(s => before.perSource.some(p => p.source === s.id) && !after?.perSource.includes(s.id));
    const names = joinWords(omitted.map(s => esc(s.name)));
    // Say why a list from before the season is left out (2026-12-25): its own date is the reason.
    for (const s of omitted) {
      const written = day(listPage(s, b, spec.role)?.published);
      if (!written || !phases.liveSince || written >= phases.liveSince) continue;
      const date = new Date(written).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
      reasons.push(`${esc(s.name)}'s ${word} list is from <time datetime="${written}">${date}</time>, before ${esc(seasonNameOf(phases))} opened.`);
    }
    const label = after ? `${esc(after.tier)} (${esc(after.score)}/100)` : "unrated";
    if (!byLists.has(names)) byLists.set(names, []);
    byLists.get(names).push(`${word} would ${after?.tier === before.tier ? "stay" : "be"} <b>${label}</b>`);
  }
  const summary = [...reasons, ...[...byLists].map(([names, results]) => `Without ${names}, ${joinWords(results)}.`)].join(" ");
  return `<p class="note" data-list-impact>${summary}<br>` +
    `<a href="../#spec=${esc(specHashSlug(spec))}&amp;fresh=1">View rankings without outdated lists</a> · <a href="#h-ratings">Source details</a></p>`;
}

function ratingsSection(spec, published, phases) {
  const season = seasonNameOf(phases);
  const lists = (published.sources ?? []).filter(s => s.kind === "tier-list");
  const entry = (bracket, id) => (spec.consensus?.[bracket]?.perSource ?? []).find(p => p.source === id) ?? null;
  const counted = lists.filter(s => BRACKETS.some(([b]) => entry(b, s.id)));

  const consensusCell = ([bracket]) => {
    const c = spec.consensus?.[bracket];
    const n = c?.perSource?.length ?? 0;
    return `<td>${letterChip(c?.tier, `cons-${bracket}`)}` +
      (typeof c?.score === "number" && c.tier ? `<span class="score">${esc(c.score)}</span>` : "") +
      (c?.diverges ? `<span class="div">±</span>` : "") +
      `<span class="when">${n ? `mean of ${n} list${n === 1 ? "" : "s"}` : "no list counted"}</span></td>`;
  };
  const listCell = (source, [bracket]) => {
    const p = entry(bracket, source.id);
    if (!p) return `<td>${letterChip(null, `${source.id}-${bracket}`)}</td>`;
    const page = listPage(source, bracket, spec.role);
    const waits = spec.pendingRatings?.[bracket]?.[source.id]; // one read old, not counted yet
    const dates = p.lane === "frozen"
      ? `final ${esc(season)} letter, frozen ${time(p.frozenAsOf)}`
      : [page?.published ? `published ${time(page.published)}` : "", page?.snapshot ? `checked ${time(page.snapshot)}` : ""]
        .filter(Boolean).join("<br>");
    return `<td>${letterChip(p.tier, `${source.id}-${bracket}`)}` +
      (typeof p.score === "number" ? `<span class="score">${esc(p.score)}</span>` : "") +
      (dates ? `<span class="when">${dates}</span>` : "") +
      (waits && p.lane !== "frozen" ? `<span class="when">showed ${esc(waits.tier)} on ${time(waits.seen)}, counts if the next day agrees</span>` : "") +
      (safeHref(page?.url) ? `<span class="when">${link(page.url, "the list")}</span>` : "") + `</td>`;
  };
  const rows = counted.map(source =>
    `<tr><th scope="row">${esc(source.name)}</th>${BRACKETS.map(b => listCell(source, b)).join("")}</tr>`).join("\n");

  const bands = (published.scales?.consensus?.bands ?? []).map(b => `<b>${esc(b.tier)}</b> from ${esc(b.min)}`).join(" · ");
  const spread = published.scales?.consensus?.spreadThreshold;
  const about = counted.filter(s => s.summary).map(s => `<li><b>${esc(s.name)}</b>: ${esc(s.summary)}</li>`).join("\n");
  const surv = spec.survivability?.tier && inSeason(spec.survivability.asOf, phases)
    ? `<p class="note">${esc((published.sources ?? []).find(s => s.id === spec.survivability.source)?.name ?? spec.survivability.source)} ` +
      `raid survivability tier: <b>${esc(spec.survivability.tier)}</b>, ${time(spec.survivability.asOf)}. A separate rating from that source; it is not part of the consensus.</p>`
    : "";

  return `<section aria-labelledby="h-ratings">
<h2 id="h-ratings">Consensus and each list's letter</h2>
<p class="note">Letters compare ${esc(spec.spec)} ${esc(spec.class)} with other ${esc(roleGroup(spec.role))}, not with every spec in the game. The small number beside a letter is its place on one 0–100 scale; the consensus is the mean of the lists' numbers.</p>
<table class="ratings">
<thead><tr><th scope="col">List</th>${BRACKETS.map(([, title]) => `<th scope="col">${title}</th>`).join("")}</tr></thead>
<tbody>
<tr class="consrow"><th scope="row">Consensus</th>${BRACKETS.map(consensusCell).join("")}</tr>
${rows}
</tbody>
</table>
<p class="note">${bands ? `Consensus letter by mean score: ${bands}. ` : ""}${spread != null ? `<b>±</b> marks lists ${esc(spread)} or more points apart. ` : ""}A dash means the list does not rank this spec there, or its page does not describe ${esc(season)} and is not counted.</p>
${about ? `<ul class="about">\n${about}\n</ul>` : ""}
${surv}
</section>`;
}

function numberRow(m, spec, sources) {
  const board = m.sample?.kind === "leaderboard-entries";
  const source = sources.get(m.source)?.name ?? m.source;
  // A leaderboard row's date is its newest included log, not the day it was collected.
  const dated = `${board ? "latest included log " : ""}${time(m.asOf)}`;
  const sample = m.n ? ` · n=${num(Number(m.n))}${board ? " leaderboard entries" : ""}${m.thin ? " · thin sample" : ""}` : "";
  const board_url = board && m.sample.zoneId != null && m.sample.encounterId != null
    ? `https://www.warcraftlogs.com/zone/rankings/${encodeURIComponent(m.sample.zoneId)}#boss=${encodeURIComponent(m.sample.encounterId)}` : null;
  const rank = m.rank ? `#${esc(m.rank)}<span class="of"> of ${esc(m.of)}</span>` : `<span class="none">—</span>`;
  return `<tr data-number="${esc(m.bracket)}"><th scope="row"><span class="mname">${esc(m.name)}</span>` +
    `<span class="msrc"><b>${esc(source)}</b> · ${dated}${sample}${board_url ? ` · ${link(board_url, "source leaderboard")}` : ""}</span></th>` +
    `<td class="num">${num(m.value)}${m.unit ? ` <span class="unit">${esc(m.unit)}</span>` : ""}</td>` +
    `<td class="rank">${rank}</td></tr>`;
}

function numbersSection(spec, published, phases) {
  const season = seasonNameOf(phases);
  const sources = new Map((published.sources ?? []).map(s => [s.id, s]));
  const numbers = currentNumbers(spec, phases, published.wclCoverage?.encounters);
  const table = ([bracket, title]) => {
    const rows = numbers[bracket];
    if (!rows.length) return "";
    return `<h3>${title}</h3>
<table class="numbers">
<thead><tr><th scope="col">Number, source and date</th><th scope="col">Value</th><th scope="col">Rank</th></tr></thead>
<tbody>
${rows.map(m => numberRow(m, spec, sources)).join("\n")}
</tbody>
</table>`;
  };
  const tables = BRACKETS.map(table).filter(Boolean).join("\n");

  // Sims: DPS specs only, and only a chart dated inside the season.
  const fp = spec.fightProfile;
  const sim = fp?.targets && inSeason(fp.asOf, phases) ? `<h3>Simulated damage by target count</h3>
<table class="numbers sim">
<thead><tr><th scope="col">Targets</th><th scope="col">Simulated DPS</th></tr></thead>
<tbody>
${Object.entries(fp.targets).sort((a, b) => Number(a[0]) - Number(b[0])).map(([count, dps]) =>
    `<tr data-sim="${esc(count)}"><th scope="row">${esc(count)}</th><td class="num">${num(dps)}</td></tr>`).join("\n")}
</tbody>
</table>
<p class="note"><b>${esc(sources.get(fp.source)?.name ?? fp.source)}</b> · chart dated ${time(fp.asOf)}${fp.tier ? ` · sim tier ${esc(fp.tier)}` : ""}. The best build at each target count, simulated against target dummies. A simulation, not logged play.</p>` : "";

  const left = [
    numbers.omitted.ptr ? `${numbers.omitted.ptr} PTR test number${numbers.omitted.ptr === 1 ? "" : "s"}` : "",
    numbers.omitted.older ? `${numbers.omitted.older} number${numbers.omitted.older === 1 ? "" : "s"} measured before ${season} opened on ${phases.liveSince}` : "",
  ].filter(Boolean);
  const leftNote = left.length
    ? `<p class="note" data-omitted="${numbers.omitted.ptr + numbers.omitted.older}">Not shown here: ${esc(joinWords(left))}. The tracker keeps them, each under its own date.</p>` : "";
  if (!tables && !sim) {
    return `<section aria-labelledby="h-numbers">
<h2 id="h-numbers">${esc(season)} numbers</h2>
<p class="note">No ${esc(season)} number is on file for this spec yet.</p>
${leftNote}
</section>`;
  }
  const boards = BRACKETS.some(([b]) => numbers[b].some(m => m.sample?.kind === "leaderboard-entries"));
  return `<section aria-labelledby="h-numbers">
<h2 id="h-numbers">${esc(season)} numbers</h2>
<p class="note">Numbers as their sources publish them, each with its source and date. They stay numbers: none is turned into a letter, and none feeds the consensus above. Rank is this spec's place among ${esc(roleGroup(spec.role))} on that same number, #1 highest.${boards ? " Leaderboard medians describe a capped top sample, not the player population, and entries may repeat players." : ""}</p>
${tables}
${sim}
${leftNote}
</section>`;
}

function tierSetSection(spec, phases) {
  const set = spec.tierSet;
  if (!set?.set2 && !set?.set4) return "";
  const season = seasonNameOf(phases);
  const host = (() => { try { return new URL(set.source).host.replace(/^www\./, ""); } catch { return null; } })();
  return `<section aria-labelledby="h-set">
<h2 id="h-set">${esc(season)} tier set</h2>
<dl class="set">
${set.set2 ? `<dt>2-piece</dt><dd>${esc(set.set2)}</dd>` : ""}
${set.set4 ? `<dt>4-piece</dt><dd>${esc(set.set4)}</dd>` : ""}
</dl>
<p class="note">As recorded ${time(set.asOf)}${host && safeHref(set.source) ? ` from ${link(set.source, esc(host))}` : ""}.</p>
</section>`;
}

// Keep test-realm reports distinct from live issues and retire them with their cycle.
function bugSection(spec, published, phases) {
  const bugs = (published.knownBugs ?? []).filter(b => b.class === spec.class && (b.spec == null || b.spec === spec.spec) &&
    (b.realm === "live" ? inSeason(b.reported, phases) :
      b.realm === "ptr" && !phases.ptrSunset && phases.ptr?.marker === b.patch + " PTR" && b.reported >= phases.ptr.since));
  if (!bugs.length) return "";
  const sections = ["live", "ptr"].map(realm => {
    const group = bugs.filter(b => b.realm === realm).sort((a, b) =>
      Number(b.status === "open") - Number(a.status === "open") || b.reported.localeCompare(a.reported));
    if (!group.length) return "";
    const items = group.map(b => {
      const status = b.status === "fixed" ? `Fixed ${link(b.fixedSource, time(b.fixed))}` : "Open";
      const source = b.source ? link(b.source, "Source report") : esc(b.sourceLabel);
      return `<li data-bug="${esc(b.status)}"><b>${status} · ${esc(b.title)}</b>${b.detail ? "<br>" + esc(b.detail) : ""}` +
        `<small>Patch ${esc(b.patch)}${b.spec == null ? " · All " + esc(b.class) + " specs" : ""} · Reported ${time(b.reported)} · ${source}</small></li>`;
    });
    const heading = realm === "live" ? "Live game" : esc(phases.ptr.marker) + " · Test realm only";
    return `<h3>${heading}</h3><ul class="readings">${items.join("")}</ul>`;
  });
  const through = published.bugsCheckedThrough;
  const open = bugs.filter(b => b.status === "open");
  const pending = open.some(b => b.reported > through) || published.ptrBuilds?.builds?.some(b => b.date > through);
  const review = open.length && through ? ` Patch notes checked through ${time(through)}.${pending ? " Newer reports or notes still need review." : ""}` : "";
  return `<section aria-labelledby="h-bugs"><h2 id="h-bugs">Known bugs and fixes</h2>` +
    `<p class="note">These reports do not affect rankings.${review}</p>${sections.join("")}</section>`;
}

function pageLinks(spec, history, opinions, news, bugs) {
  const links = [
    Object.hasOwn(ROLE_PAGES, spec.role) && `<a href="../${ROLE_PAGES[spec.role]}">${esc(spec.role)} rankings</a>`,
    history && '<a href="#h-history">History</a>',
    opinions && '<a href="#h-opinions">Opinions</a>',
    news && '<a href="#h-live">Updates</a>',
    bugs && '<a href="#h-bugs">Bugs and fixes</a>',
  ].filter(Boolean);
  return links.length ? `<nav class="rolelinks" aria-label="More about this spec">${links.join(" ")}</nav>` : "";
}

export function scoreChange(row) {
  if (!row) return "—";
  const delta = row.delta;
  const label = `${delta > 0 ? "+" : ""}${delta} ${Math.abs(delta) === 1 ? "pt" : "pts"}`;
  return delta ? `<span class="${delta > 0 ? "gain" : "loss"}">${esc(label)}</span>` : label;
}

function historySection(spec, published) {
  const key = `${spec.class}|${spec.spec}`;
  const periods = published.history?.trends?.[30] ?? [];
  const source = id => esc(published.sources?.find(s => s.id === id)?.name ?? id);
  const panels = periods.map(p => {
    const net = BRACKETS.map(([b, label]) => {
      const item = p.rows[key]?.[b];
      return item ? `<b>${label}</b> ${esc(item.from)} → ${esc(item.to)} (${scoreChange(item)})` : "";
    }).filter(Boolean);
    const changes = [...(p.changes[key] ?? [])].reverse().map(item => {
      const reasons = [
        ...(item.grades ?? []).map(g => `${source(g.source)} ${esc(g.from)} → ${esc(g.to)}`),
        ...(item.coverage ?? []).map(c => `${source(c.source)} ${c.joined ? "joined" : "left"} the consensus`),
      ];
      return `<li>${time(item.start)} → ${time(item.end)} · ${item.bracket === "raid" ? "Raid" : "Mythic+"} ` +
        `${esc(item.from)} → ${esc(item.to)}<small>${reasons.join(" · ") || "No source change recorded."}</small></li>`;
    });
    if (!net.length && !changes.length) return "";
    const more = changes.length > 1 ? `<details><summary>Earlier changes (${changes.length - 1})</summary>` +
      `<ul class="readings">${changes.slice(1).join("")}</ul></details>` : "";
    return `<div class="movement"><p class="note">${time(p.start)} – ${time(p.end)}</p>` +
      `<p>${net.join(" · ")}</p>` +
      (changes.length ? `<ul class="readings">${changes[0]}</ul>${more}` : "") + "</div>";
  });
  if (!panels.some(Boolean)) return "";
  const resets = periods.filter(p => p.reason).map(p => `${time(p.start)} · ${esc(p.reason)}`);
  return `<section aria-labelledby="h-history"><h2 id="h-history">Score history</h2>` +
    `<p class="note">Live consensus out of 100 over the last 30 days of saved results. Each comparison uses the same scoring method.</p>` +
    (resets.length ? `<p class="note">${resets.join(" ")}</p>` : "") + panels.join("") + "</section>";
}

/* Select one recent specialist and one broader opinion. A PTR preview from
   a previous patch can be dated inside this season but still concern testing. */
function liveContext(spec, published, phases) {
  const newest = (a, b) => b.date.localeCompare(a.date);
  const { takes = [], metaNotes = [] } = published.creatorTakes ?? {};
  const opinions = [takes, metaNotes].map(list => list.filter(t =>
    t.class === spec.class && t.spec === spec.spec && !t.superseded && (t.claim || t.note) &&
    inSeason(t.date, phases) && !/\bPTR\b/i.test((t.patchContext ?? "").split(" — ")[0])).sort(newest)[0]).filter(Boolean).sort(newest);
  const by = opinions.map(t => {
    const credit = t.via === "discord" ? esc(t.sourceLabel || t.creator) : link(t.url, esc(t.creator));
    const scope = BRACKETS.find(([b]) => b === t.bracket)?.[1];
    return `<li>${credit} · ${time(t.date)}${scope ? " · " + scope : ""}<br>${esc(opinionText(t.claim || t.note))}</li>`;
  });
  const feed = (spec.buildChanges ?? []).filter(b =>
    b.realm === "live" && b.lines?.length && inSeason(b.date, phases)).sort(newest);
  /* The newest entry that changes the spec, plus the newest hotfix. A small bug fix is often the
     newest of all and used to hide the last buff or nerf on 16 pages (2026-12-25). A spec with
     no tuning this season keeps its newest entry of any kind. */
  const tuned = feed.find(b => b.lines.some(line => isTuningLine(line.text))) ?? feed[0];
  const updates = [tuned, feed.find(b => b.kind === "hotfix")].filter((b, i, all) => b && all.indexOf(b) === i).sort(newest);
  const news = updates.map(b => {
    const kind = b.kind === "hotfix" ? "Hotfix" : b.kind === "patch-notes" ? "Patch notes" : "Tuning notes";
    const source = link(b.forumUrl || b.wowheadUrl, kind);
    return `<li>${source} · ${time(b.date)}<br>${b.lines.map(line => esc(line.text.replace(/^[—–-]\s*/, ""))).join("<br>")}</li>`;
  });
  return {
    opinions: by.length ? `<section aria-labelledby="h-opinions"><h2 id="h-opinions">Expert commentary</h2>` +
      `<p class="note">Selected opinions from this season. Only tier lists count toward the consensus.</p><ul class="readings">${by.join("")}</ul></section>` : "",
    news: news.length ? `<section aria-labelledby="h-live"><h2 id="h-live">Live updates</h2>` +
      `<p class="note">Newest changes only. The full list is in the tracker.</p><ul class="readings">${news.join("")}</ul></section>` : "",
  };
}

function relatedSection(spec, plan) {
  const others = plan.filter(p => !(p.spec.class === spec.class && p.spec.spec === spec.spec));
  const list = items => items.map(p => `<li><a href="${esc(p.slug)}.html">${esc(p.spec.spec)} ${esc(p.spec.class)}</a></li>`).join("");
  const sameClass = others.filter(p => p.spec.class === spec.class);
  const sameRole = others.filter(p => p.spec.role === spec.role && p.spec.class !== spec.class);
  return `<section aria-labelledby="h-related">
<h2 id="h-related">Other specs</h2>
${sameClass.length ? `<h3>${esc(spec.class)}</h3>\n<ul class="speclinks">${list(sameClass)}</ul>` : ""}
${sameRole.length ? `<h3>Other ${esc(roleGroup(spec.role))}</h3>\n<ul class="speclinks">${list(sameRole)}</ul>` : ""}
</section>`;
}

/** Title, description and address of one spec's page. */
export function specPageMeta(spec, published, { phases = PHASES, siteUrl } = {}) {
  const name = `${spec.spec} ${spec.class}`;
  const season = seasonNameOf(phases);
  const part = ([bracket, , word]) => {
    const tier = spec.consensus?.[bracket]?.tier;
    return tier ? `${tier} in ${word}` : `unrated in ${word}`;
  };
  const snapshot = day(published.meta?.latestSnapshot);
  // A registry-wide snapshot is not the date of every grade or metric on this page.
  const comparison = BRACKETS.some(([b]) => spec.consensus?.[b]?.perSource?.length > 1);
  return {
    name, season,
    title: `${name} Tier List | WoW Midnight ${season}`,
    previewTitle: [name, ...BRACKETS.map(([b, label]) => `${label} ${spec.consensus?.[b]?.tier ?? "unrated"}`)].join(" · "),
    previewDescription: `WoW Midnight ${season} · Patch ${displayedLivePatch(phases)}` +
      (snapshot ? ` · Snapshot ${snapshot}` : "") + ` · ${spec.role} consensus. ` +
      BRACKETS.map(([b, label]) => {
        const n = spec.consensus?.[b]?.perSource?.length ?? 0;
        return `${label} draws on ${n} tier ${n === 1 ? "list" : "lists"}.`;
      }).join(" ") + " Check each grade and its source date.",
    description: `${name} consensus for WoW Midnight ${season} — ${BRACKETS.map(part).join(" and ")} among ${roleGroup(spec.role)}.` +
      (comparison ? " Compare the tier lists and their dates." : ""),
    url: `${siteUrl}${specPageName(spec)}`,
    trackerHref: `../#spec=${specHashSlug(spec)}`,
  };
}

// Compare only the newest continuous stretch of saved scores, just like the role page.
function recentScores(spec, published) {
  const period = published.history?.trends?.[7]?.[0];
  const scores = period?.rows[`${spec.class}|${spec.spec}`];
  if (!scores || period.start === period.end) return "";
  const changes = BRACKETS.flatMap(([b, label]) => {
    const change = scores[b];
    if (!change) return [];
    return [change.delta
      ? `${label} ${change.delta > 0 ? "rose" : "fell"} from ${esc(change.from)} to ${esc(change.to)}`
      : `${label} scored ${esc(change.to)} on both dates`];
  });
  return changes.length ? `<span class="recent">${time(period.start)} – ${time(period.end)} · ${joinWords(changes)}.</span>` : "";
}

export function renderSpecPage(spec, published, { template, phases = PHASES, siteUrl, plan = specPagePlan(published) }) {
  if (!siteUrl) throw new Error("render-spec-page: siteUrl is required");
  const meta = specPageMeta(spec, published, { phases, siteUrl });
  const snapshot = day(published.meta?.latestSnapshot);
  const summary = BRACKETS.map(([bracket, , word]) => {
    const { tier, score } = spec.consensus?.[bracket] ?? {};
    if (!tier) return `not rated in ${word}`;
    const peers = plan.filter(p => p.spec.role === spec.role).map(p => p.spec.consensus?.[bracket]?.score).filter(Number.isFinite);
    const rank = 1 + peers.filter(n => n > score).length;
    const tied = peers.filter(n => n === score).length > 1;
    const place = Number.isFinite(score) && peers.length > 1 ? ` (${tied ? "tied for " : ""}#${rank} of ${peers.length})` : "";
    return `${letterChip(tier, `lede-${bracket}`)} in ${word}${place}`;
  }).join(" and ");
  const cycle = forecastLabel([spec], phases);
  const see = cycle ? `<a href="../#src=projection&amp;era=ptr&amp;spec=${esc(specHashSlug(spec))}">See the ${esc(cycle)} forecast</a> and check` : "Check";
  const lede = `<p class="lede">On the ${esc(meta.season)} consensus, ${esc(meta.name)} is ${summary}, among ${esc(roleGroup(spec.role))}.` +
    `${snapshot ? ` Latest snapshot ${time(snapshot)}.` : ""}${recentScores(spec, published)}</p>
${listImpact(spec, published, phases)}
<p class="cta"><a class="open" href="${esc(meta.trackerHref)}">Open ${esc(meta.name)} in the tracker</a>` +
    `<span>${see} for patch notes, expert takes and bug reports.</span></p>`;

  const history = historySection(spec, published);
  const { opinions, news } = liveContext(spec, published, phases);
  const bugs = bugSection(spec, published, phases);
  const tokens = {
    // The page has no script, so its visit is counted by a 1x1 image (src/analytics.mjs).
    __VISIT_PIXEL__: visitPixelHTML(new URL(meta.url).pathname, meta.name),
    __SOURCES_NOTE__: "Follow the source links for the full tier lists.",
    // The footer's fan-site notice, the same fixed text on every page (src/site-notice.mjs).
    __SITE_NOTICE__: siteNoticeLinesHTML(),
    __GAME_SWITCH__: gameSwitchHTML(spec.role, specPageSlug(spec), meta.name),
    __TITLE__: esc(meta.title),
    __PREVIEW_TITLE__: esc(meta.previewTitle),
    __PREVIEW_DESCRIPTION__: esc(meta.previewDescription),
    __DESCRIPTION__: esc(meta.description),
    __URL__: esc(meta.url),
    __SITE__: esc(siteUrl),
    __SPEC__: esc(meta.name),
    __KICKER__: esc(`${spec.role} · WoW Midnight ${meta.season} (${phases.liveLabel})`),
    __SEASON_CHIP__: esc(`${meta.season} · ${phases.liveLabel}`.toUpperCase()),
    __TRACKER_HREF__: esc(meta.trackerHref),
    __BODY__: [lede, pairLinks(spec, plan), pageLinks(spec, history, opinions, news, bugs), ratingsSection(spec, published, phases),
      history, opinions, news, bugs, numbersSection(spec, published, phases),
      tierSetSection(spec, phases), relatedSection(spec, plan)].filter(Boolean).join("\n\n"),
  };
  return staticPageHTML(template, tokens);
}

export function staticPageHTML(template, pageTokens) {
  // Both kinds of page sit one folder below the site root.
  const tokens = { __FONTS__: staticFontsHTML("../"), ...pageTokens };
  for (const token of Object.keys(tokens)) {
    if (!template.includes(token)) throw new Error(`spec-page-template.html is missing the ${token} placeholder`);
  }
  // One pass over the TEMPLATE: an inserted value is never scanned again, so page text that
  // happens to spell a token is left as text.
  let html = template.replace(/__[A-Z_]+__/g, token => {
    if (!(token in tokens)) throw new Error(`spec-page-template.html holds an unknown placeholder ${token}`);
    return tokens[token];
  });
  html = html.replace(/\r\n?/g, "\n");
  // Script-free, so there is no hash to compute: default-src 'none' refuses script outright.
  // The one image host is the visit counter's pixel.
  const csp = "default-src 'none'; style-src 'unsafe-inline'; " +
    `font-src 'self'; img-src 'self' data: ${VISIT_PIXEL_IMG_SRC}; base-uri 'none'; form-action 'none'`;
  html = html.replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
  if (scriptTagCount(html) !== 0) {
    throw new Error(`render-spec-page: a script tag reached ${tokens.__SPEC__}'s page; these pages are script-free by contract`);
  }
  return html;
}

/** Every spec's page: [{ name: "specs/frost-mage.html", html }]. */
export async function renderSpecPages(published, { root = ROOT, phases = PHASES, siteUrl } = {}) {
  const template = await readFile(path.join(root, "src", "spec-page-template.html"), "utf8");
  const plan = specPagePlan(published);
  return plan.map(({ spec, name }) => ({ name, html: renderSpecPage(spec, published, { template, phases, siteUrl, plan }) }));
}

/** The tracker footer's folded list of all spec pages. Unlike the static grid's links, it is
    still in the page after the script has drawn the grid. */
export function specPageLinksHTML(published) {
  const plan = specPagePlan(published);
  if (!plan.length) return "";
  return `<details class="specpages"><summary>Spec pages <span>one page per spec: its letters, numbers and tier set</span></summary>` +
    `<ul>${plan.map(p => `<li><a href="${esc(p.name)}">${esc(p.spec.spec)} ${esc(p.spec.class)}</a></li>`).join("")}</ul></details>`;
}
