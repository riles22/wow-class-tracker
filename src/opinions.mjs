/* What the home page carries of the saved creator opinions (audit 2026-12-25, B8 and G3).
   data/creator-takes.json is the record and is never edited here. The page gets less of it:
   - of an opinion's `patchContext`, the patch and the video first, then whatever tells a
     reader something about the opinion, for a fold. Our own bookkeeping (what replaced what,
     who is registered for which class) stays out of the page;
   - a preview of a patch that has shipped since is marked (`beforePatch`);
   - an opinion on the live game from before the live season opened is left out, unless it is
     the newest one the spec has in that list. The rest are counted, so the page can say so.
   Everything else, the forecast and the spec pages included, reads the full record. */

import { comparePatchVersions } from "./render.mjs";
import { PHASES } from "./normalize.mjs";
import { OFFICIAL_NOTE_SOURCES } from "./official-notes.mjs";

/* The patch an opinion looks ahead to: "12.1.7 PTR preview — …". */
export const previewedPatch = t => /^(\d+(?:\.\d+)+) PTR preview/.exec(t.patchContext ?? "")?.[1] ?? null;

/* The forms our own remarks take. A clause in one of them is dropped; any other clause is kept, so a
   remark in new words shows up in the fold and no caveat is lost. Keep each form whole: a bare
   "recorded", "registered" or "out of scope" also stands in sentences about the opinion itself
   ("Recorded only on dummies"), and a dropped caveat is worse than a printed remark. */
const BOOKKEEPING = new RegExp([
  "^(?:it )?supersedes\\b", "^does not supersede\\b", "\\brather than superseding them$", "\\bwhich it supersedes$", "\\bneither supersedes the other$",
  "^complements, not replaces,", "^(?:it )?replaces (?:his|her|their|\\S+['’]s) ", "\\blive lens\\b",
  "\\b(?:reads?|takes?)\\b.*\\b(?:stays?|stands?) (?:live|beside|alongside|for (?:raid|M\\+|Mythic\\+))", "\\bboth stand$",
  "^(?:\\S+ )?first \\d+(?:\\.\\d+)+ PTR (?:[\\w-]+ )*(?:read|take)(?: (?:of|for|from) \\S+(?: \\S+)?)?$", "\\bfirst take here$", "\\bwriteup rests on\\b",
  "\\bpredictions panel\\b", "\\bno tier letters or rank list\\b", "^bracket-split from\\b", "^split by bracket\\b", "\\bis named, so both$",
  "\\bdistilled\\b", "^only\\b.*\\b(?:reads?|lines|placement|part|passage|words|answers|remark|aside|assessment|said)\\b.*\\b(?:is|are) recorded(?: here|:|, including\\b.*)?",
  "\\b(?:is|are) not recorded as (?:his|hers|theirs)$", "^recorded only where\\b",
  "\\b(?:wishlist|rating|mention)\\b.*\\bis not a (?:strength read|read of the spec)\\b", "\\bso (?:they yield )?no (?:new )?take\\b", "\\bnot given a take\\b",
  "\\bregistered (?:for|scope|class(?:es)?)\\b", "\\bfirewalled out\\b", "\\bwrites Method['’]s\\b", "\\bnot folded into this\\b",
  "\\b(?:PvP|Forever)\\b.*\\bout of scope\\b", "\\btracker['’]s owner\\b", "\\banchors the read to\\b", "^nothing here describes\\b", "^NOT LIVE$", "^PvE section$",
].join("|"), "i");
// How the opinion was reached is never ours to drop, whatever else the clause says.
const EVIDENCE = /\b(?:dumm(?:y|ies)|sims?|simmed|untested|not (?:yet )?tested)\b/i;
const ours = text => BOOKKEEPING.test(text) && !EVIDENCE.test(text);

/* Cuts a text at each mark in `marks` that stands outside quotation marks and brackets, so a
   video title or a bracketed remark is never cut in two. Returns [clause, mark after it]. */
function clausesOf(text, marks) {
  const quotes = (text.match(/"/g) ?? []).length % 2 === 0; // one stray quote would hide the rest
  const out = [];
  let depth = 0, quoted = false, from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"' && quotes) quoted = !quoted;
    else if (!quoted && "([“".includes(c)) depth++;
    else if (!quoted && ")]”".includes(c)) depth = Math.max(0, depth - 1);
    if (quoted || depth) continue;
    const mark = marks.find(m => text.startsWith(m, i));
    if (!mark) continue;
    // A full stop ends a sentence only before a new one, and never inside "i.e." or "vs." A
    // creator's name can open one in lower case ("leak's first …").
    if (mark === ". " && (!/^(?:["“]?[A-Z0-9]|\S+['’]s first )/.test(text.slice(i + 2)) || /(?:\b[a-z]\.[a-z]|\b(?:vs|approx|Dr|Mr|Ms|St|No))$/.test(text.slice(from, i)))) continue;
    out.push([text.slice(from, i), mark]);
    from = i + mark.length;
    i = from - 1;
  }
  out.push([text.slice(from).replace(/\.$/, ""), ""]);
  return out;
}

/* The text without our remarks: sentence by sentence, then clause by clause. */
function withoutBookkeeping(text) {
  const sentences = [];
  for (const [sentence] of clausesOf(text, [". "])) {
    let kept = "", dropped = false, leftOut = false;
    for (const [clause, mark] of clausesOf(sentence, ["; ", " — "])) {
      const bare = outsideBrackets(clause).trim();
      // "…; it judged the set as it was" and "… — he says so himself —" lean on the clause before them, and so
      // does whose words we left out: "Only his placement is recorded; the mana reasoning is his guest's".
      if (ours(bare) || (dropped && /^(?:it judged|he says so himself)\b|\b(?:is|are) not$/.test(clause))
          || (leftOut && /\b(?:is|are|from) (?:(?:his|her|their|the) (?:\S+ ){0,2}guest|another tester)\b/.test(clause))) {
        dropped = true;
        leftOut ||= /^only\b/i.test(bare);
        continue;
      }
      dropped = false;
      kept += withoutBracketRemarks(clause).replace(/, so (?:both|raid|M\+)$/, "") + mark;
    }
    kept = kept.replace(/(?:; | — )$/, "").replace(/, [^,]*\bthis tracker['’]s\b[^,]*/, "").trim();
    if (kept) sentences.push(kept);
  }
  return sentences;
}
const outsideBrackets = text => text.replace(/\([^()]*\)/g, "");
const withoutBracketRemarks = text => text.replace(/ ?\(([^()]*)\)/g, (all, inner) => {
  const kept = inner.split("; ").filter(part => !ours(part));
  return kept.length === inner.split("; ").length ? all : kept.length ? ` (${kept.join("; ")})` : "";
});

const sentenceCase = text => text.replace(/^[\s,;:]+/, "").replace(/^[a-z]/, c => c.toUpperCase());
const HEAD = /^((?:Season \d+|Live|\d+(?:\.\d+)+)\b(?: (?:live|PTR|preview|\d+(?:\.\d+)+))*(?: \([^()]*\))?)(?: [—-] |\. |$)/;
const DATED = "published (\\d{4}-\\d{2}-\\d{2})";
const TITLE = new RegExp(`(\\()?("[^"]+"|“[^”]+”)(?:((?: [\\w-]+){0,3}) \\(${DATED}([^()]*)\\)|, ${DATED}(?:([^()]*)\\))?)`);
const LEAD_LIMIT = 110, SENTENCE_LIMIT = 170;

/* A `patchContext` in two parts: `shown` beside the name and date, `more` for the fold. A
   context in none of the known shapes loses nothing but our remarks. `date` is the opinion's
   own date, which the page prints already. */
export function contextParts(context, date = null) {
  const head = HEAD.exec(context)?.[1] ?? "";
  const rest = head ? context.slice(HEAD.exec(context)[0].length) : context;
  const sentences = withoutBookkeeping(rest);
  const titled = sentences.findIndex(s => TITLE.test(s));
  const lead = sentences.slice(0, Math.max(titled, 0)).join(", "), more = [];
  let shown = "";
  if (titled >= 0) {
    const sentence = sentences[titled], m = TITLE.exec(sentence);
    const [all, open, title, noun = "", day1, extra1, day2, extra2] = m;
    const before = sentence.slice(0, m.index).trim(), after = sentence.slice(m.index + all.length);
    const day = day1 ?? day2, extra = extra1 || extra2;
    const video = title + noun + (day !== date ? `, published ${day}` : "");
    const intro = [lead, before].filter(Boolean).join(lead && before ? ", " : "");
    // A sentence that runs on past a bracketed title is kept whole, without the bracket.
    const runsOn = !!(open || day1) && /^ \w/.test(after);
    if (intro.length <= LEAD_LIMIT && !runsOn) shown = !intro ? video : open ? `${intro} (${video})` : `${intro}${before ? "" : ","} ${video}`;
    else { shown = video; more.push(...[lead, runsOn ? before + after : before.replace(/[,:]$/, "")].map(sentenceCase)); }
    if (extra) more.push(sentenceCase(extra));
    if (!runsOn && after) more.push(sentenceCase(after));
    more.push(...sentences.slice(titled + 1).map(sentenceCase));
  } else {
    if (sentences.length && sentences[0].length <= SENTENCE_LIMIT) shown = sentences.shift();
    more.push(...sentences.map(sentenceCase));
  }
  const text = more.filter(part => part && !ours(part)).join(". ");
  return { shown: [head, shown].filter(Boolean).join(" — "), more: text && text + (/[.!?]$/.test(text) ? "" : ".") };
}

/* When a patch reached the live game, or null while it is not on file as live. Each live patch has
   a hotfix thread in OFFICIAL_NOTE_SOURCES, whose `since` is the patch's release date. A patch
   without a thread of its own had shipped by the time a later one did. */
export const shippedOn = (patch, sources = OFFICIAL_NOTE_SOURCES) =>
  sources.filter(s => s.era === "live" && comparePatchVersions(s.patch, patch) >= 0).map(s => s.since).sort()[0] ?? null;

/* The publication payload's opinions as the home page carries them, and how many each spec has
   that were left out: { creatorTakes, leftOut: Map("Class|Spec" → { takes, metaNotes }) }. */
export function pageOpinions(creatorTakes, phases = PHASES, sources = OFFICIAL_NOTE_SOURCES) {
  const marker = phases.ptr?.marker ?? null, leftOut = new Map();
  const inCycle = context => marker !== null && context.includes(marker);
  const lane = (list = [], name) => {
    const specOf = t => `${t.class}|${t.spec}`, newest = new Map();
    const old = t => !inCycle(t.patchContext ?? "") && t.date < phases.liveSince;
    // The newest live read of each spec stays whatever its date, the first of a day before the rest.
    for (const t of list) if (!inCycle(t.patchContext ?? "") && !(newest.get(specOf(t))?.date >= t.date)) newest.set(specOf(t), t);
    return list.filter(t => {
      if (!old(t) || newest.get(specOf(t)) === t) return true;
      const counts = leftOut.get(specOf(t)) ?? leftOut.set(specOf(t), { takes: 0, metaNotes: 0 }).get(specOf(t));
      counts[name]++;
      return false;
    }).map(({ listPlace, ...t }) => ({ ...t, ...(t.claim ? { claim: opinionText(t.claim) } : {}), ...(t.note ? { note: opinionText(t.note) } : {}) })).map(t => {
      if (!t.patchContext) return t;
      const { shown, more } = contextParts(t.patchContext, t.date), patch = previewedPatch(t);
      // The page places an opinion by the cycle's marker in this field, so a split must not move it.
      if (inCycle(shown) !== inCycle(t.patchContext)) return t;
      const shipped = patch && shippedOn(patch, sources);
      return { ...t, patchContext: patch && !shipped ? shown.replace(/^(.*? preview)/, "$1, not live when recorded") : shown,
        ...(more ? { contextMore: more } : {}), ...(shipped && t.date < shipped ? { beforePatch: patch } : {}) };
    });
  };
  return { creatorTakes: creatorTakes && { takes: lane(creatorTakes.takes, "takes"), metaNotes: lane(creatorTakes.metaNotes, "metaNotes") }, leftOut };
}

/* Two other stored texts end in our own log (2026-12-26). A feed entry's label says what the entry is
   in its first sentence, and then how we read and logged it. A creator's `latest` names the newest
   video, and then what we made of it. The page prints the first part of each. */
export const entryHeadline = label => clausesOf(String(label ?? "").replace(/\s+/g, " ")
  .replace(/^[\p{Extended_Pictographic}\uFE0F ]+/u, "").replace(/\s*\p{Extended_Pictographic}.*$/u, "").trim()
  .replace(/ \([^()]*\btopic \d+[^()]*\)/g, ""), [". "])[0][0];
export const latestVideo = latest => String(latest ?? "").replace(/^Distilled \S+ from ("[^"]+"(?: \([^()]*\))?).*$/s, "$1")
  .split(/(?: — |[.;,:] )(?=(?:both )?(?:distilled|landed as|transcript read|queued)\b)/i)[0]
  .replace(/\((?:[\w-]{11}, (\d{4}-\d\d-\d\d)|(\d{4}-\d\d-\d\d), [\w-]{11})\)/g, "($1$2)");

/* An opinion's words without a last sentence that says which entry of ours it replaced ("Supersedes
   his 2026-08-22 Mythic+ read."). Three saved opinions end so (2026-12-26). */
export function opinionText(text) {
  if (!/\bSupersedes (?:his|her|their)\b/.test(text ?? "")) return text;
  const kept = clausesOf(text, [". "]).map(([sentence]) => sentence).filter(sentence => !/^Supersedes (?:his|her|their)\b/.test(sentence));
  return kept.length ? kept.join(". ") + "." : text;
}
