/* Build: data/*.json + src/template.html + src/tracker-disclosures.js → dist/index.html
   The application remains self-contained; companion icons give shortcut launchers a
   fetchable image while the inline SVG keeps a standalone file's tab icon working. The
   typefaces are companion files too, and a copy without them shows in system fonts. */

import { readFile, writeFile, mkdir, readdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { SET_KEYWORD, validateData, loadData } from "./validate.mjs";
import { buildPayload, buildRealmOf, hasForecast, publicationPayload, shownChance, PHASES, PROJECTION_VERSION } from "./render.mjs";
import { displayedLivePatch, NEXT_PATCH } from "./normalize.mjs";
import { entryHeadline, latestVideo, pageOpinions } from "./opinions.mjs";
import { forecastPatchOf } from "./digest.mjs";
import { listScenario, tierListLimits } from "./source-reliability.mjs";
import { NOT_FOUND_PAGE, notFoundHTML } from "./not-found-page.mjs";
import { gradeContext, movesFrom } from "./grade-context.mjs";
import { renderSeasonArchive } from "./render-season-archive.mjs";
import { renderSpecPages, specPageLinksHTML, specPageName, SPEC_PAGE_DIR } from "./render-spec-page.mjs";
import { renderRolePages, roleLinks } from "./render-role-pages.mjs";
import { loadSnapshots } from "./report-card.mjs";
import { createForecastReport, forecastReportHeading, renderForecastReport } from "./render-forecast-report.mjs";
import { esc, inlineScripts, scriptTagCount } from "./html-safety.mjs";
import { leaderboardPartitions } from "./wcl-live.mjs";
import { VISIT_COUNTER, VISIT_PIXEL_IMG_SRC, visitPixelHTML } from "./analytics.mjs";
import { SITE_NOTICE_TOKEN, siteNoticeLinesHTML } from "./site-notice.mjs";
import { INDEXNOW_KEY, INDEXNOW_KEY_FILE } from "./indexnow.mjs";
import { FONT_ASSETS, FONT_DIR, trackerFontsHTML } from "./fonts.mjs";
import { fillLater, packPayload, unpackPayload } from "./payload-pack.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ICON_ASSETS = ["favicon-192.png", "apple-touch-icon.png"];
/* og-card.png is the 1200x630 link-preview image every page names in og:image
   (2026-12-08; its source is src/assets/og-card.html, which is not published). */
/* favicon.ico (2026-12-08) is the same brand mark at 16, 32 and 48px. No page links it:
   the pages name the SVG and the PNG above. It is for the crawlers and link-preview tools
   that ask a site's root for /favicon.ico without reading the page, which got a 404. */
const STATIC_ASSETS = [...ICON_ASSETS, "favicon.ico", "og-card.png", ...FONT_ASSETS.map(name => `${FONT_DIR}/${name}`)];
export const SITE_URL = "https://wowspectracker.com/";

/* What a crawler is told (2026-12-08). Both files 404'd until then, so a search engine
   found the forecast report and the archive only by following the page's own links.
   The sitemap lists exactly the pages this build wrote. The tracker, spec and role pages
   use the latest snapshot as a baseline. A later dated report, fix or log check
   only advances the pages that actually show it. The forecast report and archive state none. */
const sitemapDated = name => name === "index.html" || name.startsWith(`${SPEC_PAGE_DIR}/`) || name.startsWith("roles/");
export function robotsTxt() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`;
}
export function sitemapXml(pages, latestSnapshot, rankings = []) {
  const baseline = /^\d{4}-\d{2}-\d{2}$/.test(latestSnapshot ?? "") ? latestSnapshot : null;
  // Each static renderer emits ISO <time> tags only for the evidence it shows.
  const modified = new Map(rankings.map(({ name, html }) => {
    const dates = [...html.matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">/g)].map(m => m[1]);
    return [name, [baseline, ...dates].filter(Boolean).sort().at(-1)];
  }));
  const urls = pages.map(name => {
    const lastmod = modified.get(name) ?? baseline;
    const index = name === "index.html";
    return `  <url><loc>${esc(SITE_URL + (index ? "" : name))}</loc>` +
      `${sitemapDated(name) && lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

/* THE GRID BEFORE SCRIPTS RUN (2026-12-08, owner choice: a plain visible table). The 40
   specs and their letters existed only in the script-drawn payload, so the HTML a crawler
   or a no-script reader received named no spec. This writes one table into the grid's
   mount point (#matrix): spec, class, role, and the raid and Mythic+ consensus letters,
   with the snapshot date in its caption. render() in the template overwrites #matrix on
   startup, so with scripts on the page is what it was and nothing is drawn twice.
   It takes the PUBLICATION payload, the same object the build serialises for the page,
   so a letter here cannot disagree with the letter the script draws. Order is the page's
   default: within each role, sort by overall descending, then class, then spec.
   It uses none of the row classes the UI invariants read (.row, .tier, .spec-txt,
   .cls), so a test can never count a static row as a drawn one.
   Each spec name links to that spec's own page (owner decision 2026-12-08; until then the
   table held no link). These are the links a crawler and a no-script reader get; the
   footer's "Spec pages" list carries the same 40 once the script has replaced this table.
   The cell's text is still the spec name alone, so the table reads as it did. */
export const STATIC_GRID_TOKEN = "__STATIC_GRID__";
export const SPEC_PAGE_LINKS_TOKEN = "__SPEC_PAGE_LINKS__";
export function staticGridRows(published) {
  const overall = spec => {
    const parts = ["raid", "mplus"].map(b => spec.consensus?.[b]?.score).filter(v => typeof v === "number" && v >= 0);
    return parts.length ? parts.reduce((x, y) => x + y, 0) / parts.length : -1;
  };
  const letter = (spec, bracket) => spec.consensus?.[bracket]?.tier ?? "—";
  return [...published.specs]
    .sort((a, b) => a.role.localeCompare(b.role) || overall(b) - overall(a) ||
      a.class.localeCompare(b.class) || a.spec.localeCompare(b.spec))
    .map(spec => ({ spec: spec.spec, class: spec.class, role: spec.role, raid: letter(spec, "raid"), mplus: letter(spec, "mplus"),
      page: specPageName(spec) }));
}
export function staticGridHTML(published, phases = PHASES) {
  const season = `Season ${phases.seasonOrder.indexOf(phases.liveSeason) + 1}`;
  const snapshot = published.meta?.latestSnapshot;
  const dated = /^\d{4}-\d{2}-\d{2}$/.test(snapshot ?? "")
    ? ` Latest snapshot <time datetime="${snapshot}">${snapshot}</time>.` : "";
  const rows = staticGridRows(published).map(r =>
    `<tr><th scope="row"><a href="${esc(r.page)}" aria-label="${esc(`${r.spec} ${r.class}`)}">${esc(r.spec)}</a></th><td>${esc(r.class)}</td><td>${esc(r.role)}</td>` +
    `<td class="sg-t">${esc(r.raid)}</td><td class="sg-t">${esc(r.mplus)}</td></tr>`);
  return `<table class="sgrid">\n` +
    `<caption>WoW Midnight tier list consensus, ${esc(season)} (${esc(phases.liveLabel)}): every spec's raid and Mythic+ letter, compared within role.${dated}</caption>\n` +
    `<thead><tr><th scope="col">Spec</th><th scope="col">Class</th><th scope="col">Role</th><th scope="col">Raid</th><th scope="col">Mythic+</th></tr></thead>\n` +
    `<tbody>\n${rows.join("\n")}\n</tbody>\n</table>`;
}

/* The label of the open cycle: "12.2 PTR", and "12.2" from launch day until the season switch
   closes it. The forecast stays on the page through that week, when most people look for it
   (owner decision 2026-12-25; it used to leave with the label's PTR). */
const openCycle = phases => !phases.ptrSunset && phases.ptr?.label;

const longDay = (iso, year = true) => `<time datetime="${esc(iso)}">${new Date(iso).toLocaleDateString("en-US",
  { timeZone: "UTC", month: "long", day: "numeric", ...(year ? { year: "numeric" } : {}) })}</time>`;
const listed = names => names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join("");

/* THE FORECAST BEFORE SCRIPTS RUN (audit 2026-12-23). While a cycle is open the page's
   title and description promise its forecast, and the served HTML held none of it: a crawler
   and a no-script reader got the live letters alone. This is one section under the grid with
   how much the forecast covers, its best specs per role, its letters beside the live ones, and
   a link to the interactive view. A spec with nothing to go on gets no letter (hasForecast), as
   in the grid, and a grade with nothing from the coming patch that counts says so beside its
   letter: the section's sentence only gives their number. Between cycles there is no section.
   Since 2026-12-25 it also dates its data and says what Blizzard has said about the patch and
   the season (`facts`, NEXT_PATCH in normalize.mjs), and after the launch label it shows the
   saved forecast: published.specs then carry its letters (render.mjs applyFrozenForecast). */
export function forecastSummaryHTML(published, phases = PHASES, facts = NEXT_PATCH) {
  const cycle = openCycle(phases);
  if (!cycle) return "";
  const name = cycle.replace(/\s+PTR$/i, ""), patch = esc(name), frozen = published.meta?.frozenForecast;
  const season = phases.seasonOrder.findIndex(s => phases.seasonLabels?.[s] === name) + 1;
  const read = (spec, b) => hasForecast(spec.projection?.[b], frozen?.projectionVersion ?? PROJECTION_VERSION) ? spec.projection[b] : null;
  const rows = published.specs.map(spec => ({ spec, reads: ["raid", "mplus"].map(b => read(spec, b)) }));
  const covered = rows.filter(r => r.reads.some(Boolean));
  const grades = covered.flatMap(r => r.reads.filter(Boolean));
  const score = ({ reads }) => reads.filter(Boolean).reduce((sum, g, _, all) => sum + g.score / all.length, 0);
  covered.sort((a, b) => a.spec.role.localeCompare(b.spec.role) || score(b) - score(a) ||
    a.spec.class.localeCompare(b.spec.class) || a.spec.spec.localeCompare(b.spec.spec));
  /* The first three of a role in one bracket, in the forecast view's own order (sortList in the
     template: level specs by their live score), with everyone level with the third while that
     makes five names at most. */
  const best = (role, i) => {
    const live = ({ spec }) => spec.consensus?.[["raid", "mplus"][i]]?.score ?? -1;
    const ranked = covered.filter(r => r.spec.role === role && r.reads[i]).sort((a, b) => b.reads[i].score - a.reads[i].score ||
      live(b) - live(a) || a.spec.class.localeCompare(b.spec.class) || a.spec.spec.localeCompare(b.spec.spec));
    const level = ranked.filter(r => r.reads[i].score >= ranked[2]?.reads[i].score).length;
    const shown = ranked.slice(0, level > 3 && level <= 5 ? level : 3);
    return !shown.length ? "" : listed(shown.map(({ spec, reads }) => `<a href="${esc(specPageName(spec))}">${esc(`${spec.spec} ${spec.class}`)}</a> ` +
      `<b>${esc(reads[i].tier)}</b>${reads[i].confidence === "prior-only" ? " (live data only)" : ""}`)) + (level > 5 ? `, with ${level - 3} more level with the third` : "");
  };
  const top = [["DPS", "DPS"], ["Healer", "healers"], ["Tank", "tanks"]].flatMap(([role, group]) => [["raid", 0], ["Mythic+", 1]]
    .map(([where, i]) => [`Top ${group} in ${where}`, best(role, i)])).filter(([, specs]) => specs)
    .map(([label, specs]) => `<li>${label}: ${specs}.</li>`);
  const count = confidence => grades.filter(g => g.confidence === confidence).length, rest = rows.length - covered.length;
  // "prior-only" is the stored name for a grade with nothing from the coming patch that counts.
  const low = count("low"), bare = count("prior-only"), alone = `${bare === 1 ? "rests" : "rest"} on live results alone`;
  const sure = bare && bare === grades.length ? `All ${bare} of its grades rest on live results alone.`
    : low ? `Confidence is low for ${low} of its ${grades.length} grades${bare ? `, and ${bare} more ${alone}` : ""}.`
    : bare ? `${bare} of its ${grades.length} grades ${alone}, and none of the others has low confidence.`
    : `None of its ${grades.length} grades has low confidence.`;
  const says = !covered.length ? `No spec has enough ${patch} evidence for a grade yet, so every spec shows its live grade.`
    : `${frozen ? `Our forecast for ${patch}, saved on ${longDay(frozen.date)}, before release. It covers` : `Our early estimate of the ${patch} tiers. So far it covers`} ` +
      `${covered.length} of ${rows.length} specs. ${sure}` +
      `${rest ? ` Specs with too little ${patch} evidence for a grade (${rest}) show their live grade.` : ""}`;
  const cell = ({ spec, reads }, i) => {
    const live = esc(spec.consensus?.[["raid", "mplus"][i]]?.tier ?? "—"), chance = shownChance(reads[i]?.parts?.chance);
    return `<td>${reads[i] ? `<b>${esc(reads[i].tier)}</b>${chance == null ? "" : ` ${chance}%`}` : "No read"} <span>(live ${live})</span>${
      reads[i]?.confidence === "prior-only" ? ' <span class="alone">live data only</span>' : ""}</td>`;
  };
  const table = covered.length ? `\n<details><summary>${patch} forecast grades beside today's live grades</summary>\n${grades.some(g => g.parts?.chance != null)
      ? "<p>Each percentage is our chance that the spec ends up S or A once the new season's lists settle. Most specs do, so even a B can show 50% or more.</p>\n" : ""}<table class="fctable">\n` +
    `<thead><tr><th scope="col">Spec</th><th scope="col">Role</th><th scope="col">Raid</th><th scope="col">Mythic+</th></tr></thead>\n<tbody>\n` +
    covered.map(r => `<tr><th scope="row">${esc(`${r.spec.spec} ${r.spec.class}`)}</th><td>${esc(r.spec.role)}</td>${cell(r, 0)}${cell(r, 1)}</tr>`).join("\n") +
    "\n</tbody>\n</table></details>" : "";
  const snapshot = !frozen && published.meta?.latestSnapshot;
  const build = (published.ptrBuilds?.builds ?? []).filter(b => buildRealmOf(b) === "ptr" && b.patch === name && !(b.date > frozen?.date))
    .map(b => b.date).sort().at(-1);
  const dates = (snapshot ? ` Data as of ${longDay(snapshot)}.` : "") + (build ? ` Newest ${patch} test build read: ${longDay(build)}.` : "");
  const news = [];
  if (season && facts?.patch === name) {
    const post = `<a href="${esc(facts.source)}">Blizzard</a>`, opens = facts.seasonStart;
    // The release date is news only until the launch label says the patch is out.
    const release = !facts.release || !/\bPTR$/i.test(cycle) ? "" : facts.mayMove
      ? `${post} expects ${patch} around ${longDay(facts.release)} (said on ${longDay(facts.said, false)}; it may move). `
      : `${post} releases ${patch} on ${longDay(facts.release)}. `;
    news.push(`${release}Season ${season} ${opens ? `start date: ${longDay(opens)}` : "has no date yet"}.`,
      `Season ${season} dungeons: ${esc(listed(facts.dungeons))}. Raid: ${esc(facts.raid.name)}, with ${facts.raid.bosses} bosses. ` +
        `From <a href="${esc(facts.contentSource)}">Blizzard's development notes</a>.`);
  }
  return `<section class="fcsum" id="forecast-summary" aria-labelledby="forecast-summary-h"><h2 id="forecast-summary-h">${patch} tier list: our ${season ? `Season ${season} ` : ""}forecast</h2>\n` +
    `<p>${says} It is this site's projection, not a published tier list.${dates}</p>\n${top.length ? `<ul>\n${top.join("\n")}\n</ul>\n` : ""}` +
    `${news.map(line => `<p>${line}</p>\n`).join("")}<a class="go" href="#src=projection&amp;era=ptr">Open the ${patch} forecast</a>${table}</section>`;
}

/* ERA TOKENS (2026-08-11, docs/era-prose-scope.md item 1). The static masthead/footer
   prose used to hardcode "12.1 PTR" and "12.0.7 / Season 1" — era literals, which are
   DATA, in a template CLAUDE.md rule 4 says holds none. Substituting them at build time
   from PHASES means the 22:00 UTC launch flip is one edit to `ptr.label` and the 08-18
   season flip needs no template edit at all. Client-side JS prose reads PHASE directly;
   these tokens exist for the static HTML that renders before boot.
   A pure function of the phases object (2026-09-25) so a test can hand it a launch-state
   fixture instead of editing the real PHASES. */
export function eraTokensFor(phases) {
  const seasonName = s => `Season ${phases.seasonOrder.indexOf(s) + 1}`;
  /* The PATCH a visitor is on, as opposed to the SEASON the data describes. A mid-season
     patch (PHASES.livePatch, e.g. 12.1.5 inside Season 2) moves only the three surfaces
     that name the patch: the chip, its phone form and the "Live:" stamp. The baseline
     names the consensus season and stays on liveLabel; every client-side data label reads
     liveLabel or the season's name, never the patch (the payload never carries livePatch).
     An open PTR cycle still wins. */
  const eraDisplay = phases.ptr ? phases.ptr.label : (phases.livePatch?.label ?? phases.liveLabel);
  const live = seasonName(phases.liveSeason);
  const preview = openCycle(phases);
  return {
    __ERA_TITLE__: esc(preview
      ? `WoW Tier List · Live S${phases.seasonOrder.indexOf(phases.liveSeason) + 1} + ${preview} Forecast — Spec Tracker`
      : "WoW Tier List for Midnight Raid and Mythic+ — Spec Tracker"),
    __ERA_DESCRIPTION__: esc(`Compare live WoW Midnight ${live} raid and Mythic+ rankings for DPS, healers and tanks. ` +
      (preview ? `See how the ${preview} forecast differs from live tiers.` : "See consensus tiers, source ratings, dates and patch notes.")),
    // masthead chip: "12.1 PTR — CURSE OF ULA'TEK" while a cycle's PTR was open, "12.1 — …"
    // off liveLabel once the ptr lane sunset, and the in-season patch once livePatch is set.
    __ERA_CHIP__: `${eraDisplay} — ${phases.patchName.toUpperCase()}`,
    // While a cycle is open the chip links to its forecast (audit 2026-12-23): on a
    // phone the forecast's own button sits inside the closed filters. As served it leads to
    // the section under the grid, so it works without scripts; the page's script gives it
    // the address of the interactive view.
    __ERA_CHIP_OPEN__: preview ? `<a class="patchchip" href="#forecast-summary" title="Open our ${esc(preview)} forecast">` : `<span class="patchchip">`,
    __ERA_CHIP_CLOSE__: preview ? `<span class="vh">: open the forecast</span></a>` : "</span>",
    // the phone form of the same chip: the era without the patch name, which is 192px wide
    // and forced its own row in the compressed bar (2026-08-22). While a cycle is open it says
    // what a tap opens (owner decision 2026-12-25): the first phone screen shows live letters
    // only, and "12.2 PTR" did not say that a 12.2 forecast is here.
    __ERA_SHORT__: preview ? `${preview.replace(/\s+PTR$/i, "")} forecast` : eraDisplay,
    __ERA_BASELINE__: `${phases.liveLabel} / ${seasonName(phases.liveSeason)}`,
    // static fallback only — boot overwrites it from PHASE.ptr.label (template ~:1239)
    __ERA_PTR_BTN__: phases.ptr?.label ?? "",
    // "build feed" is PTR vocabulary. Between cycles the same list is mostly live
    // hotfixes and class-tuning posts, so it is a patch feed (audit 2026-08-22). Named for
    // the SEASON since 2026-09-25: it is the season's one list, and 12.1.5's entries join
    // 12.1's after launch, so a single patch label would misattribute the other patch's.
    __ERA_FEED_HEADING__: phases.ptr ? `${eraDisplay} build feed` : `${seasonName(phases.liveSeason)} patch feed`,
    // __ERA_FOOTCOVER__ retired 2026-08-18: the footer identity block it fed was
    // removed at Riley's request; the masthead chip + baseline carry the same era info.
    __ERA_LIVE_LABEL__: phases.liveLabel,
    // the masthead stamp: which patch this tracker is ABOUT and whether it has shipped.
    // The label itself is the tell — it carries " PTR" only while the patch is on the PTR.
    __ERA_TRACKED_STAMP__: phases.ptr
      ? (phases.ptr.label.includes("PTR")
        ? `<b>PTR:</b> ${phases.ptr.label.replace(/\s*PTR$/, "")} “${phases.patchName}”`
        : `<b>Live:</b> ${phases.ptr.label} “${phases.patchName}”`)
      : `<b>Live:</b> ${eraDisplay} “${phases.patchName}”`,
  };
}

// Keep the disclosures in the tracker's existing script scope, before data
// substitution and hashing. Only template.html may author script boundaries.
export function inlineDisclosures(template, source) {
  const token = "__TRACKER_DISCLOSURES__";
  if (template.split(token).length !== 2) throw new Error(`src/template.html must hold ${token} exactly once`);
  if (!source.trim() || scriptTagCount(source) || source.toLowerCase().includes("</script")) {
    throw new Error("src/tracker-disclosures.js must contain JavaScript without script tags");
  }
  return template.replace(token, () => source.trimEnd());
}

/* In the authored style and script blocks, standalone comment markers
   followed by a space are reserved for maintainer notes. Leave line breaks,
   inline comments and license banners intact. Run only on the source template,
   before inserting any text or JSON and before hashing the finished script. */
export function stripTemplateNotes(template) {
  return template.replace(/^(<style>|<script>)\r?\n([\s\S]*?)^(<\/style>|<\/script>)/gm, (_, open, body, close) => {
    const lines = body.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const text = lines[i].trimStart();
      if (text.startsWith("// ")) lines[i] = "";
      if (!text.startsWith("/* ")) continue;
      const start = i;
      while (i < lines.length && !lines[i].includes("*/")) i++;
      if (i < lines.length && !lines[i].slice(lines[i].indexOf("*/") + 2).trim()) lines.fill("", start, i + 1);
    }
    return open + "\n" + lines.join("\n") + close;
  });
}

/* The interactive tracker prints UTC days and a short list of forecast inputs.
   Keep full audit timestamps, forecast math and diagnostics in the source data
   and in the payload used to render the static reports. */
const utcDay = value => typeof value === "string" && value.endsWith("Z") ? value.slice(0, 10) : value;
function compactMetric(metric) {
  if (!metric.sample) return metric;
  // Metric, difficulty and group size describe the collector query. The
  // interactive page uses the bracket and unit on the parent metric instead.
  const { observedAt, oldestRun, newestRun, metric: queryMetric, difficulty, size, ...sample } = metric.sample;
  return { ...metric, sample: { ...sample,
    observedAt: utcDay(observedAt), oldestRun: utcDay(oldestRun), newestRun: utcDay(newestRun) } };
}
/* What the page reads of a forecast's inputs. A v18 cell gives each input's points, and its
   chances already rounded; a record frozen under an earlier model gives its inputs by name. */
function compactProjection(cell) {
  if (!cell?.parts) return cell;
  const { points, chance, typical, testing, dummy, ptrList, general, panel, evidenceWeight } = cell.parts;
  return { ...cell, parts: points ? { points, chancePct: shownChance(chance), typicalPct: shownChance(typical), evidenceWeight }
    : { testing, dummy, ptrList, general, panel, evidenceWeight } };
}
export function interactivePayload(payload, phases = PHASES) {
  const { specs, ptrBuilds, wclCoverage, community, scales } = payload;
  const named = list => list?.map(cr => cr.latest ? { ...cr, latest: latestVideo(cr.latest) } : cr);
  // Only the home page gets the shorter opinions; the static pages keep reading the full list.
  const { creatorTakes, leftOut } = pageOpinions(payload.creatorTakes, phases);
  return {
    ...payload,
    ...(creatorTakes ? { creatorTakes } : {}),
    specs: specs.map(spec => ({
      ...spec,
      ...(leftOut.has(`${spec.class}|${spec.spec}`) ? { olderOpinions: leftOut.get(`${spec.class}|${spec.spec}`) } : {}),
      metrics: spec.metrics?.map(compactMetric),
      projection: spec.projection && Object.fromEntries(Object.entries(spec.projection)
        .map(([bracket, cell]) => [bracket, compactProjection(cell)]))
    })),
    // The drawer already holds the highlights for each affected spec, and our own notes stay out of the page.
    ptrBuilds: ptrBuilds && { builds: ptrBuilds.builds.map(({ highlights, ...entry }) => ({ ...entry, label: entryHeadline(entry.label) })) },
    ...(community ? { community: { ...community, _comment: undefined, classes: community.classes?.map(cls => ({ ...cls, creators: named(cls.creators) })),
      generalCreators: named(community.generalCreators) } } : {}),
    ...(scales ? { scales: { ...scales, _comment: undefined } } : {}),
    wclCoverage: wclCoverage && { ...wclCoverage, cuts: wclCoverage.cuts.map(({ reason, ...cut }) => ({
      ...cut, checkedAt: utcDay(cut.checkedAt), ...(cut.status === "success" ? {} : { reason })
    })) }
  };
}

/* Text the home page can start without (audit 2026-12-23): only the notes column of an opened card
   and the footer's patch feed print these fields. They were about a third of the download, and on a
   slow phone every control waited for them, so they travel in the page's last script. A card's line
   that says anything about a tier set stays with the rest of the data, because Compare all counts
   those lines. Page code that prints one of these fields goes through whenText() in the template. */
const LATE_TEXT = new Set(["creatorTakes.takes.claim", "creatorTakes.metaNotes.note",
  "creatorTakes.takes.contextMore", "creatorTakes.metaNotes.contextMore", "specs.buildChanges.lines.text",
  "specs.ptrSetReview.summary", "ptrBuilds.builds.label", "community.generalCreators.latest",
  "community.classes.creators.latest", "community.classes.creators.credential"]);
const isSetLine = (path, text) => path === "specs.buildChanges.lines.text" && SET_KEYWORD.test(text);
export const isLateText = (path, text) => LATE_TEXT.has(path) && !isSetLine(path, text);

export async function build(root = ROOT) {
  const data = await loadData(root);
  const errors = validateData(data, { fullRoster: true });
  if (errors.length) {
    throw new Error("Data validation failed:\n" + errors.map(e => "  - " + e).join("\n"));
  }

  const template = stripTemplateNotes(inlineDisclosures(
    await readFile(path.join(root, "src", "template.html"), "utf8"),
    await readFile(path.join(root, "src", "tracker-disclosures.js"), "utf8")
  ));
  if (!template.includes("__DATA_JSON__")) {
    throw new Error("src/template.html is missing the __DATA_JSON__ placeholder");
  }

  const payload = buildPayload(data);
  // Report checkpoints outlive loadData's rolling 120-snapshot timeline window.
  const forecastReport = createForecastReport({ ...data,
    historySnapshots: data.frozenForecast ? await loadSnapshots(root) : [] });
  if (forecastReport?.summary) payload.meta.forecastReport = forecastReport.summary;
  // The drawer names a leaderboard's WCL partition ("12.1") instead of its bare id. Only
  // reviewed partitions have names; any other id renders as its number.
  payload.meta.wclPartitions = leaderboardPartitions();
  const forecastReportHTML = renderForecastReport(forecastReport);
  // Escape "<" so the payload can never terminate the surrounding <script> block.
  const pagePayload = publicationPayload(payload);
  const freshness = JSON.parse(await readFile(path.join(root, "data", "required-sources.json"), "utf8"));
  pagePayload.listScenario = listScenario(freshness, pagePayload);
  // "N sources behind" judges a list by the same limit as the switch beside it (audit
  // 2026-12-21, A6): one 14-day rule for all called a list published 21 days ago behind.
  const limits = tierListLimits(freshness);
  for (const s of pagePayload.dataHealth?.all ?? []) {
    const limit = s.kind === "tier-list" ? limits.get(s.source)?.[s.attested === "published" ? "published" : "checked"] : null;
    if (limit != null) s.limitDays = limit;
  }
  // The public drawer shares exactly the static address written by this build.
  for (const spec of pagePayload.specs) spec.sharePath = specPageName(spec);
  const interactive = interactivePayload(pagePayload);
  const baseline = data.historySnapshots.find(s => s.date === pagePayload.meta.movementSince);
  for (const spec of interactive.specs) spec.gradeContext = gradeContext(spec, pagePayload, baseline);
  interactive.meta = { ...interactive.meta, movesFrom: movesFrom(pagePayload.specs, baseline) };
  const inScript = value => JSON.stringify(value).replace(/</g, "\\u003c");
  const { texts, ...packed } = packPayload(interactive, isLateText);
  // Each static block fills its placeholder exactly once. The report stays reachable
  // without JavaScript even when no comparable grade is ready.
  const staticBlocks = {
    [STATIC_GRID_TOKEN]: staticGridHTML(pagePayload),
    [SPEC_PAGE_LINKS_TOKEN]: specPageLinksHTML(pagePayload),
    __ROLE_LINKS__: roleLinks(),
    __COMPARISON_PATCH__: esc(displayedLivePatch(PHASES)),
    __FORECAST_SUMMARY__: forecastSummaryHTML(pagePayload),
    __FORECAST_REPORT_LINK__: forecastReportHTML
      ? `<p class="fine"><a href="forecast-report.html">${esc(forecastReportHeading(forecastReport))}</a></p>` : "",
    [SITE_NOTICE_TOKEN]: siteNoticeLinesHTML({ newTab: true }),
    __FONTS__: trackerFontsHTML(),
    __UNPACK_PAYLOAD__: `${unpackPayload}\n${fillLater}`,
    // The visit counter's three values (src/analytics.mjs), in the head script.
    __GC_ENDPOINT__: VISIT_COUNTER.endpoint, __GC_SCRIPT__: VISIT_COUNTER.script, __GC_INTEGRITY__: VISIT_COUNTER.integrity,
    __DATA_JSON__: inScript(packed),
    __LATE_TEXT__: inScript(texts)
  };
  for (const token of Object.keys(staticBlocks)) {
    if (template.split(token).length !== 2) throw new Error(`src/template.html must hold the ${token} placeholder exactly once`);
  }

  /* SEASON ARCHIVES (2026-08-12, Riley — the S1 historical record). Each
     data/season-archive/<season>.json (written once by src/freeze-season-archive.mjs,
     Gate-0 immutable) becomes its own static page at dist/<season>.html, and the footer
     gains one "Past seasons" line linking them. Absent directory → no pages, no link,
     and the token renders empty — which is every build until the first freeze, and every
     fixture root the tests synthesize. */
  const archivePages = [];
  let archiveLinks = "";
  try {
    const archiveDir = path.join(root, "data", "season-archive");
    const archiveFiles = (await readdir(archiveDir)).filter(f => /^s\d+\.json$/.test(f)).sort();
    const links = [];
    for (const file of archiveFiles) {
      const archive = JSON.parse(await readFile(path.join(archiveDir, file), "utf8"));
      const page = await renderSeasonArchive(archive, { root });
      archivePages.push({ name: file.replace(/\.json$/, ".html"), page });
      links.push(`<a href="${esc(archive.season)}.html">${esc(archive.seasonName)} (${esc(archive.label)}) — final standings</a>`);
    }
    if (links.length) {
      archiveLinks = `<p class="fine" style="margin-top:10px">Past seasons: ${links.join(" · ")} <span>(frozen records — no longer updated)</span></p>`;
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  /* Every placeholder is filled in ONE pass over the template, so inserted text is never read
     for placeholders. They used to be replaced one after another with the data already in the
     page: a feed line containing the archive-links placeholder passed validation, got that
     link's HTML written into the middle of the JSON, and the page's script no longer parsed
     (audit 2026-12-21, C4). */
  const spread = pagePayload.scales?.consensus?.spreadThreshold;
  const sharedTokens = { ...eraTokensFor(PHASES), __ARCHIVE_LINKS__: archiveLinks,
    // The page's script writes the same two texts. Served empty, they left holes in the sentences
    // around them for a reader without scripts (audit 2026-12-25).
    '<span class="fcpatch"></span>': `<span class="fcpatch">${esc(forecastPatchOf(pagePayload))}</span>`,
    '<span class="spreadnote"></span>': `<span class="spreadnote">${spread != null ? ` by ${spread}+ points` : ""}</span>` };
  for (const token of Object.keys(sharedTokens)) {
    if (!template.includes(token)) throw new Error(`src/template.html is missing the ${token} placeholder`);
  }
  const fill = { ...staticBlocks, ...sharedTokens };
  let html = template.replace(new RegExp(Object.keys(fill).join("|"), "g"), token => fill[token]);

  /* SPEC PAGES (2026-12-08): one static page per spec at dist/specs/<spec>-<class>.html,
     rendered from the publication payload this build serialises above, so a page's
     letters are the grid's. The tracker links to them twice: from the static grid's spec
     names, and from the footer's folded "Spec pages" list (both written above). */
  const specPages = await renderSpecPages({ ...pagePayload, bugsCheckedThrough: data.knownBugs?.checkedThrough }, { root, siteUrl: SITE_URL });
  const rolePages = await renderRolePages(pagePayload, { root, siteUrl: SITE_URL, snapshots: data.historySnapshots });
  // Normalize to LF: the HTML parser normalizes CRLF→LF before the browser hashes inline
  // scripts (a CRLF artifact from a Windows checkout would make the CSP hash unmatchable),
  // and it keeps local (Windows) and CI (Linux) builds byte-identical.
  html = html.replace(/\r\n?/g, "\n");

  // Content-Security-Policy, hashed at build time so only the exact inline script(s) this
  // build produced can execute. Style stays 'unsafe-inline' (the page uses inline style
  // attributes throughout); fonts are this site's own files. Only the script blocks the
  // template authored are hashed: hashing every <script> in the output would also bless one
  // smuggled in by poisoned data that slipped past validation + esc(), so the build refuses
  // an output with more script start tags, in any case or attribute form, than the template
  // has (CodeQL triage 2026-09-22; see src/html-safety.mjs for why this is regex-free).
  const scripts = inlineScripts(html);
  if (scriptTagCount(html) !== scriptTagCount(template) || scripts.length !== scriptTagCount(html)) {
    throw new Error(`dist/index.html has ${scriptTagCount(html)} script start tag(s) and ${scripts.length} bare inline ` +
      `script block(s), but src/template.html authors ${scriptTagCount(template)}; refusing to hash an unexpected script`);
  }
  const scriptHashes = scripts
    .map(body => "'sha256-" + createHash("sha256").update(body, "utf8").digest("base64") + "'");
  // The brand mark has an inline data: fallback plus same-origin PNGs for shortcut and
  // touch launchers. Network images remain refused; the masthead copy is inline SVG DOM.
  // The visit counter (src/analytics.mjs) adds exactly three things: its one pinned script
  // file, the endpoint that script reports to, and the same endpoint as an image, which is
  // the script's own fallback when the report is refused.
  const csp = `default-src 'none'; script-src ${scriptHashes.join(" ")} ${VISIT_COUNTER.script}; ` +
    "style-src 'unsafe-inline'; font-src 'self'; " +
    `img-src 'self' data: ${VISIT_PIXEL_IMG_SRC}; connect-src ${VISIT_COUNTER.endpoint}; base-uri 'none'; form-action 'none'`;
  html = html.replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);

  await mkdir(path.join(root, "dist", FONT_DIR), { recursive: true });
  const outPath = path.join(root, "dist", "index.html");
  await writeFile(outPath, html);
  if (forecastReportHTML) await writeFile(path.join(root, "dist", "forecast-report.html"), forecastReportHTML);
  else await rm(path.join(root, "dist", "forecast-report.html"), { force: true });
  await Promise.all(STATIC_ASSETS.map(async name => {
    const asset = await readFile(path.join(root, "src", "assets", name));
    await writeFile(path.join(root, "dist", name), asset);
  }));
  // Season-archive pages, regenerated from their frozen records every build.
  for (const { name, page } of archivePages) {
    await writeFile(path.join(root, "dist", name), page);
  }
  // Recreate both generated folders so retired ranking pages cannot stay published.
  for (const folder of [SPEC_PAGE_DIR, "roles"]) {
    const dir = path.join(root, "dist", folder);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
  }
  const rankings = [...specPages, ...rolePages];
  for (const { name, html: page } of rankings) {
    await writeFile(path.join(root, "dist", ...name.split("/")), page);
  }
  const published = ["index.html", ...(forecastReportHTML ? ["forecast-report.html"] : []), ...archivePages.map(p => p.name),
    ...rankings.map(p => p.name)];
  await writeFile(path.join(root, "dist", "robots.txt"), robotsTxt());
  await writeFile(path.join(root, "dist", NOT_FOUND_PAGE), notFoundHTML());
  // The IndexNow key file (src/indexnow.mjs): public on purpose, it is how a submission is tied to this host.
  await writeFile(path.join(root, "dist", INDEXNOW_KEY_FILE), INDEXNOW_KEY);
  await writeFile(path.join(root, "dist", "sitemap.xml"), sitemapXml(published, payload.meta.latestSnapshot, rankings));
  return {
    outPath,
    specCount: payload.meta.specCount,
    trackedCount: payload.meta.trackedCount,
    specPages: specPages.length,
    rolePages: rolePages.length,
    bytes: Buffer.byteLength(html)
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const result = await build();
    console.log(`✓ built dist/index.html — ${result.specCount} specs, ${result.trackedCount} PTR-tracked, ${(result.bytes / 1024).toFixed(1)} KB; ${result.specPages} spec pages, ${result.rolePages} role pages`);
  } catch (error) {
    console.error("✗ " + error.message);
    process.exit(1);
  }
}
