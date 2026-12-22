/* Do the tuning numbers in a new PTR feed line come from the post it cites?

   Until 2026-12-21 nothing asked. Typing Subtlety's "-13%" as "+13%" passed validation and
   the manifest gate, and the forecast would have read a nerf as a buff (audit 2026-12-21,
   A3). The collect job now saves the open cycle's development-notes posts before the agent
   runs, and this module compares each new or changed feed line with the saved post.

   The rule is narrow on purpose, because a false alarm costs a night. A line fails only when
   a number in it is absent from its class's part of the cited post, when the post moves that
   number the opposite way everywhere it states a direction, or when "N (was M)" is backwards.
   It cannot see a wrong ability name, two right numbers swapped inside one spec, a direction
   the post also uses for the same number elsewhere in that spec, or a line with no number.
   test/ptr-note-numbers.test.mjs holds the cases. */

const FORUM_ORIGIN = "https://us.forums.blizzard.com";

/** The topic and post a feed entry cites. A bare topic address is its opening post. */
export function citedPost(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const m = u.origin === FORUM_ORIGIN && /^\/en\/wow\/t\/(?:[^/]*[^/\d][^/]*\/)?(\d+)(?:\/(\d+))?\/?$/.exec(u.pathname);
  return m ? { topicId: +m[1], postNumber: m[2] ? +m[2] : 1 } : null;
}

// Numbers that name something instead of tuning it: addresses, dates, post and topic
// numbers, seasons, set pieces, patches. Removed from both sides, so "2-Set" can neither
// fail a line nor vouch for a "2%".
const NAMES = new RegExp([
  /https?:\/\/\S+/, /\b\d{4}-\d{2}-\d{2}\b/, /\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?\b(?:,? \d{4}\b)?/,
  /\bposts? #?\d+/, /\btopic \d+/, /\bseason \d+/, /\b\d+[- ]?(?:set|piece|pc)\b/,
  /\b\d+\.\d+(?:\.\d+)? (?:ptr|patch)\b/, /\b(?:ptr|patch) \d+\.\d+(?:\.\d+)?/,
].map(r => r.source).join("|"), "gi");
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, double: 2, twice: 2, triple: 3 };
const UP = /\b(?:increas(?:e|es|ed|ing)|rais(?:e|es|ed|ing)|buffed)\b/gi;
const DOWN = /\b(?:reduc(?:e|es|ed|ing)|decreas(?:e|es|ed|ing)|lower(?:s|ed|ing)?|nerfed)\b/gi;
// Words too common in these notes to say which change a clause is about.
const WEAK = new Set(["the", "and", "for", "its", "was", "now", "has", "been", "from", "with", "when", "your", "you", "increased", "increases", "increase", "reduced", "reduces", "reduce", "decreased", "decreases", "bonus", "midnight"]);
const wordsOf = text => new Set((text.toLowerCase().replace(/[’']s\b/g, "").match(/[a-z]{3,}/g) ?? []).filter(w => !WEAK.has(w)));
/** How much two clauses talk about the same thing: shared words over all words. */
const likeness = (a, b) => { const shared = [...a].filter(w => b.has(w)).length; return shared ? shared / (a.size + b.size - shared) : 0; };
const lastIndex = (text, re) => { let at = -1; for (const m of text.matchAll(re)) at = m.index; return at; };

/** Every number in a text: its value, whether it is a percentage, and the direction the
    words around it state (1, -1, or null when they state none). */
export function tuningNumbers(text) {
  const found = [];
  // A sentence bounds a direction word: "damage reduced; haste +5%" says nothing about haste.
  for (const sentence of String(text).replace(NAMES, " ").split(/;|\.(?=\s|$)|\n/)) {
    const undone = /\brevert/i.test(sentence), about = wordsOf(sentence);
    for (const m of sentence.matchAll(/(?<![\w.])\d[\d,]*(?:\.\d+)?(?![\d])/g)) {
      const value = Number(m[0].replace(/,/g, ""));
      const before = sentence.slice(0, m.index), after = sentence.slice(m.index + m[0].length);
      const percent = /^(?:\/\d[\d.]*)*\s?%/.test(after);
      const sign = /(?:^|[\s(])([+\-−–])$/.exec(before)?.[1];
      let direction = null;
      if (undone) direction = null; // "the 13% reduction was reverted" moves it back up
      else if (sign) direction = sign === "+" ? 1 : -1;
      else if (/^%?\s(?:increased|reduced|decreased)\b/.test(after)) direction = /^%?\sincreased/.test(after) ? 1 : -1;
      else if (/\bby (?:up to |an additional |an extra |a further )?(?:\d[\d.]*%?\/)*$/i.test(before)) {
        const up = lastIndex(before, UP), down = lastIndex(before, DOWN);
        if (up !== down) direction = up > down ? 1 : -1;
      }
      found.push({ value, percent, direction, about, shown: `${sign ?? ""}${m[0]}${percent ? "%" : ""}` });
    }
  }
  return found;
}

/** "30% (was 26%)" as [[30, 26]]; "10%/20% (was 5%/10%)" gives both pairs. */
export function wasPairs(text) {
  const pairs = [];
  for (const m of String(text).replace(NAMES, " ").matchAll(/((?:\d[\d.,]*%?\/)*\d[\d.,]*)%?[^()\d;]{0,40}\(was ((?:\d[\d.,]*%?\/)*\d[\d.,]*)/g)) {
    const [now, was] = [m[1], m[2]].map(list => list.split("/").map(v => Number(v.replace(/[,%]/g, ""))));
    if (now.length === was.length) now.forEach((n, i) => pairs.push([n, was[i]]));
  }
  return pairs;
}

/** The spec or class a feed line opens with ("Subtlety Rogue — …", "Druid (class-wide) — …"). */
function headOf(line, roster) {
  const opens = name => line.toLowerCase().startsWith(name.toLowerCase()) && !/^\w/.test(line.slice(name.length));
  const own = roster.find(s => opens(`${s.spec} ${s.class}`));
  const cls = own?.class ?? roster.find(s => opens(s.class))?.class;
  return { own, cls: cls?.toLowerCase(), length: own ? own.spec.length + 1 + own.class.length : cls?.length ?? 0 };
}

/* The part of a post a feed line is about. The saved post is an indented outline (class,
   then spec or hero talents, then the change), so a line's path is itself plus everything it
   hangs under. A spec line reads its class minus the branches of its sibling specs. A line
   with no class in its head, or whose class the post never names, reads the whole post. */
function scopeFor(line, postText, roster) {
  const rows = [], stack = [];
  for (const raw of String(postText).split("\n")) {
    const m = /^(\s*)- (.*)$/.exec(raw);
    if (!m) { stack.length = 0; rows.push({ path: [], text: raw }); continue; }
    const depth = m[1].length / 2;
    stack.length = depth;
    rows.push({ path: [...stack.filter(Boolean), m[2]], text: m[2] });
    stack[depth] = m[2];
  }
  const { own, cls } = headOf(line, roster);
  if (!cls) return rows.map(r => r.text);
  const siblings = own ? new Set(roster.filter(s => s.class === own.class && s.spec !== own.spec).map(s => s.spec.toLowerCase())) : new Set();
  const names = p => p.replace(/:$/, "").trim().toLowerCase();
  const scoped = rows.filter(r => r.path.some(p => names(p) === cls) && !r.path.some(p => siblings.has(names(p))));
  return (scoped.length ? scoped : rows).map(r => r.text);
}

/* Does the post move this number the other way? Yes when every use of it in scope does, and
   yes when the use that reads most like the feed's own clause does, twice as much as any
   other: a big post has "increased by 15%" and "reduced by 15%" under one spec, about
   different spells. */
function opposes(n, same) {
  const near = p => likeness(n.about, p.about);
  const against = same.filter(p => p.direction === -n.direction), others = same.filter(p => p.direction !== -n.direction);
  if (!against.length) return false;
  return !others.length || Math.max(...against.map(near)) >= 2 * Math.max(...others.map(near), 0.1);
}

/** What is wrong with one feed line, as sentences. Empty when the post supports it. */
export function lineProblems(line, postText, roster, patch = null) {
  const problems = [], scope = scopeFor(line, postText, roster);
  const live = [], struck = [];
  for (const text of scope) {
    live.push(...tuningNumbers(text.replace(/\[reverted: [^\]]*\]/g, " ")));
    for (const m of text.matchAll(/\[reverted: ([^\]]*)\]/g)) struck.push(...tuningNumbers(m[1]));
    for (const m of text.matchAll(/\b[a-z]+\b/gi)) {
      const value = WORDS[m[0].toLowerCase()];
      if (value) live.push({ value, percent: false, direction: null, about: new Set() });
    }
  }
  // A struck number is a withdrawn change: it backs a line only when the line says so.
  const posted = /\brevert|\bwithdrawn/i.test(line) ? live.concat(struck) : live;
  const body = line.slice(headOf(line, roster).length);
  for (const n of tuningNumbers(body)) {
    if (n.shown === patch) continue; // "new in 12.2" names the patch
    const same = posted.filter(p => p.value === n.value && (p.percent === n.percent || !n.percent));
    if (!same.length) problems.push(`${n.shown} is not in the post's text for this line`);
    else if (n.direction && opposes(n, same)) {
      problems.push(`the line moves ${n.shown} ${n.direction > 0 ? "up" : "down"}, the post moves it ${n.direction > 0 ? "down" : "up"}`);
    }
  }
  const postPairs = scope.flatMap(wasPairs), has = (a, b) => postPairs.some(p => p[0] === a && p[1] === b);
  for (const [now, was] of wasPairs(body)) {
    if (!has(now, was) && has(was, now)) problems.push(`"${now} (was ${was})" is the wrong way round: the post says ${was} (was ${now})`);
  }
  return problems;
}

/** Compare every new or changed PTR line with the saved posts.
    `notes` is evidence.ptrNotes: { [sourceId]: { topicId, status, posts: [{ postNumber, text }] } }. */
export function checkPtrLines({ ptrBuilds, baseBuilds, notes, specs, sources }) {
  const errors = [], warnings = [];
  const key = (build, line) => JSON.stringify([build.kind, build.forumUrl ?? null, line]);
  const known = new Set((baseBuilds?.builds ?? []).flatMap(b => (b.highlights ?? []).map(line => key(b, line))));
  for (const build of ptrBuilds?.builds ?? []) {
    const cited = citedPost(build.forumUrl);
    const source = cited && sources.find(s => s.topicId === cited.topicId);
    // An entry that cites the PTR topic is checked whatever realm it claims.
    if (build.realm !== "ptr" && !source) continue;
    const fresh = (build.highlights ?? []).filter(line => !known.has(key(build, line)));
    if (!fresh.length) continue;
    const at = `ptr-builds.json ${build.date} ${build.kind}`;
    if (!cited) {
      // Validation refuses a forumUrl on a hotfix round, so there is no post to read.
      warnings.push(`${at}: ${fresh.length} new line(s) cite no official forum post, so their numbers were not checked`);
      continue;
    }
    if (!source) { errors.push(`${at}: cites topic ${cited.topicId}, which PTR_NOTE_SOURCES does not name, so its numbers cannot be checked`); continue; }
    const receipt = notes?.[source.id];
    if (receipt?.status !== "success") {
      errors.push(`${at}: ${fresh.length} new line(s), but the PTR notes were not saved this run (${receipt?.status ?? "missing"}${receipt?.details ? `: ${receipt.details}` : ""}); leave the build for the next run`);
      continue;
    }
    const post = receipt.posts?.find(p => p.postNumber === cited.postNumber);
    if (!post) { errors.push(`${at}: post ${cited.postNumber} is not among the PTR notes saved this run; leave the build for the next run`); continue; }
    for (const line of fresh) for (const problem of lineProblems(line, post.text, specs, source.patch)) {
      errors.push(`${at} "${line.length > 70 ? line.slice(0, 70) + "…" : line}": ${problem} (post ${cited.postNumber})`);
    }
  }
  return { errors, warnings };
}
