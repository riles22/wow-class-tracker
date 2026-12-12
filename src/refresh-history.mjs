// Only first-parent publications on the checked-out branch count. A desktop
// sources update and a full nightly manifest are independent proof of work.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trimEnd();
const nightly = /^Nightly refresh \d{4}-\d\d-\d\d:/;
const desktop = /^Local run \d{4}-\d\d-\d\d:/;
function publications(run, range, file, prefix) {
  return run("log", "--first-parent", "--format=%H%x09%cI%x09%s", range, "--", file)
    .split("\n").flatMap(line => {
      const [sha, at, ...rest] = line.split("\t");
      const subject = rest.join(" ");
      return prefix.test(subject) ? [{ sha, at, subject }] : [];
    });
}

export function refreshClocks(run = git) {
  const [full] = publications(run, "HEAD", "data/run-manifest.json", nightly);
  const [local] = publications(run, "HEAD", "data/sources.json", desktop);
  return {
    nightlyManifest: full ? JSON.parse(run("show", full.sha + ":data/run-manifest.json")) : null,
    desktopAt: local?.at ?? null
  };
}

// The issues API also returns pull requests. Closed digest threads still carry
// delivery receipts when the owner rotates the thread or reopens an older one.
export const digestTitle = "Nightly digest — per-run change summaries";
export function digestThreads(pages, owner) {
  if (!owner || !Array.isArray(pages) || !pages.length || !pages.every(Array.isArray))
    throw new Error("Cannot identify digest issues from an incomplete response");
  return pages.flat().filter(issue => !issue.pull_request && issue.title === digestTitle &&
    (issue.user?.login === owner || (issue.user?.login === "github-actions[bot]" && issue.user.type === "Bot")))
    .map(({ number, state }) => {
      if (!Number.isSafeInteger(number) || number < 1 || !["open", "closed"].includes(state))
        throw new Error("Invalid digest issue number or state");
      return { number, state };
    }).sort((a, b) => b.number - a.number);
}

// A posted comment is the checkpoint. Only an unedited bot comment with our
// exact first line can acknowledge a commit, and only an actual prior nightly
// on this branch may be selected. No comment text becomes a Git argument.
export const digestMarker = sha => "<!-- tracker-digest:v1 " + sha + " -->";
export function lastDelivered(comments, nightlies) {
  const receipts = new Set(comments.filter(c => c.user?.login === "github-actions[bot]" &&
    c.user?.type === "Bot" && c.created_at && c.created_at === c.updated_at)
    .map(c => c.body?.split(/\r?\n/, 1)[0]));
  return nightlies.find(n => receipts.has(digestMarker(n.sha)))?.sha ?? null;
}

export function digestWindow(comments, run = git) {
  const head = run("rev-parse", "HEAD");
  const prior = publications(run, "HEAD^", "data/run-manifest.json", nightly);
  const delivered = lastDelivered(comments, prior);
  // Hold the bootstrap point steady even if the first comment fails to post.
  // On a new branch without this helper in history, use the last full run.
  const introduced = !delivered && run("log", "--first-parent", "--diff-filter=A", "-1", "--format=%H", "--", "src/refresh-history.mjs");
  const bootstrap = introduced ? publications(run, introduced, "data/run-manifest.json", nightly)[0] : prior[0];
  const base = delivered ?? bootstrap?.sha ?? run("rev-parse", "HEAD^");
  const locals = publications(run, base + "..HEAD", "data/", desktop).reverse();
  return { base, head, locals, bootstrap: !delivered };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const threads = digestThreads(JSON.parse(readFileSync(0, "utf8")), process.env.GITHUB_REPOSITORY_OWNER);
  for (const { number, state } of threads) console.log(number, state);
}
