/* What a run changes on the page: every printed letter and score, in the page as built now
   against the one in the last commit. For the run's log entry and report.
   Usage: npm run build, then node src/shown-changes.mjs [<rev>]    (default HEAD)

   Both sides are the published page itself, so what is listed is what a reader would see
   change. Letters come first in each line; a score that moved inside its letter follows.

   Exit 0: both pages were read, whether or not anything changed. Exit 1: one could not be. */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { readPageData } from "./payload-pack.mjs";
import { hasForecast } from "./render.mjs";
import { forecastPatchOf } from "./digest.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function shownChanges(was, now) {
  const before = new Map(was.specs.map(s => [`${s.class}|${s.spec}`, s]));
  const forecast = ["Our", forecastPatchOf(now), "forecast"].filter(Boolean).join(" ");
  const printed = (spec, layer, bracket) => {
    const cell = spec?.[layer]?.[bracket];
    return cell?.tier && (layer === "consensus" || hasForecast(cell)) ? [cell.tier, cell.score] : ["no letter", ""];
  };
  const groups = [];
  for (const [layer, name] of [["consensus", "Consensus"], ["projection", forecast]]) {
    for (const [bracket, label] of [["raid", "raid"], ["mplus", "M+"]]) {
      const letters = [], scores = [];
      for (const s of now.specs) {
        const a = printed(before.get(`${s.class}|${s.spec}`), layer, bracket), b = printed(s, layer, bracket);
        if (a.join() === b.join()) continue;
        (a[0] === b[0] ? scores : letters).push(`${s.spec} ${s.class} ${a[0] === b[0] ? `${b[0]} ${a[1]} → ${b[1]}` : `${a.join(" ").trim()} → ${b.join(" ").trim()}`}`);
      }
      groups.push({ name: `${name}, ${label}`, letters, scores });
    }
  }
  return groups;
}

export const changeLines = groups => groups.map(({ name, letters, scores }) =>
  `${name}: ` + ([letters.length && `${letters.length} letter(s): ${letters.join("; ")}`, scores.length && `${scores.length} score(s) inside a letter: ${scores.join("; ")}`].filter(Boolean).join(" | ") || "no change"));

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const [rev = "HEAD", ...extra] = process.argv.slice(2);
    if (extra.length || rev.startsWith("-")) throw new Error("Usage: node src/shown-changes.mjs [<rev>]");
    const old = execFileSync("git", ["show", `${rev}:dist/index.html`], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const built = readFileSync(path.join(ROOT, "dist", "index.html"), "utf8");
    if (built.replace(/\r\n/g, "\n") === old) console.log(`the built page is the one in ${rev}: if data changed, run npm run build first`);
    console.log(changeLines(shownChanges(readPageData(old), readPageData(built))).join("\n"));
  } catch (error) {
    console.error("✗ " + error.message.split("\n")[0]);
    process.exit(1);
  }
}
