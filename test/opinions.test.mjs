/* Creator opinions on the home page (2026-12-25). Every opinion here is planted: the nightly
   moves data/creator-takes.json, so nothing below may read it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { contextParts, entryHeadline, latestVideo, opinionText, pageOpinions, shippedOn } from "../src/opinions.mjs";
import { interactivePayload } from "../src/build.mjs";

const OPEN = { liveSeason: "s2", liveSince: "2026-08-18", ptr: { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" } };
const LAUNCHED = { ...OPEN, ptr: { ...OPEN.ptr, label: "12.2" } }, BETWEEN = { ...OPEN, ptr: null };
const THREADS = [{ patch: "12.1", era: "live", since: "2026-08-18" }, { patch: "12.1.5", era: "live", since: "2026-10-13" }, { patch: "12.2", era: "ptr", since: "2026-12-03" }];
const take = (claim, date, patchContext, more = {}) => ({ class: "Mage", spec: "Frost", creator: "Ana", date, sentiment: "buff", bracket: "raid", url: "https://youtu.be/aaaaaaaaaaa?t=9", claim, patchContext, superseded: false, ...more });
const page = (takes, phases = OPEN, metaNotes = []) => pageOpinions({ _comment: "ours", takes, metaNotes }, phases, THREADS);
const claims = r => r.creatorTakes.takes.map(t => t.claim);

test("a context shows the patch and the video, and folds only what is about the opinion", () => {
  const parts = (text, date) => contextParts(text, date);
  assert.deepEqual(parts('12.2 PTR — M+ outlook, "Who? | A; B. C (new!)" (published 2026-12-17), a stream of PTR keys with others on voice; only Ana\'s own reads are recorded. It predates post 11 (2026-12-22). Supersedes her 2026-12-09 12.2 PTR M+ read; her raid read stays live, and nothing in the Season 2 live lens is superseded.', "2026-12-17"),
    { shown: '12.2 PTR — M+ outlook, "Who? | A; B. C (new!)"', more: "A stream of PTR keys with others on voice. It predates post 11 (2026-12-22)." });
  assert.deepEqual(parts('Season 2 live (12.1.5) — Ana\'s sims ("Fire?", published 2026-10-24, before the reset), read off dummies. No bracket is named, so both. No tier letters or rank list, so there is no predictions panel.', "2026-10-25"),
    { shown: 'Season 2 live (12.1.5) — Ana\'s sims ("Fire?", published 2026-10-24)', more: "Before the reset. Read off dummies." }, "a video older than the opinion keeps its own date");
  assert.deepEqual(parts('Season 2 live — "Two halves", published 2026-09-16. Raid only: no keys were run. Her 2026-09-01 read stays beside it; it judged the old build.', "2026-09-16"),
    { shown: 'Season 2 live — "Two halves"', more: "Raid only: no keys were run." }, "a clause that leans on a dropped one goes with it");
  assert.deepEqual(parts("12.2 PTR — first look (Server #mage). No content type is named, so both.", "2026-12-03"), { shown: "12.2 PTR — first look (Server #mage)", more: "" });
  assert.deepEqual(parts("12.1 PTR"), { shown: "12.1 PTR", more: "" });
});

test("a context without a known shape loses no words but our own remarks", () => {
  const odd = 'Spoken on a podcast. The host asked about "raw power". Ana had not tested it, i.e. it is a guess vs. 12.1 numbers.';
  assert.deepEqual(contextParts(odd, "2026-12-10"), { shown: "Spoken on a podcast", more: 'The host asked about "raw power". Ana had not tested it, i.e. it is a guess vs. 12.1 numbers.' });
  assert.deepEqual(contextParts("A stray \" mark. Dummies only. Supersedes an older read."), { shown: 'A stray " mark', more: "Dummies only." });
  assert.deepEqual(contextParts(""), { shown: "", more: "" });
  // Close to our own words, but said about the opinion itself.
  const more = text => contextParts(`12.2 PTR — "V" (published 2026-12-10). ${text}.`, "2026-12-10").more;
  for (const caveat of ["The sims were superseded by post 11", "The key is recorded on an alt", "This is not a read on raid strength",
    "Post 11 supersedes the build this was tested on", "Recorded only a day after the build, before any key", "Only two kills are recorded in the log",
    "The bug stays live on the PTR", "Single target is out of scope: every number is AoE", "A reaction to the notes, not a strength read",
    "His first 12.2 PTR read after the 4-set was fixed", "The log registered only one pull", "There is no take on single target, which he had not tried",
    "Measured on dummies, so it stays beside his raid read"])
    assert.equal(more(caveat), `${caveat}.`);
  // A caveat that follows a dropped remark stays.
  assert.equal(more("Supersedes his 2026-12-09 read; it was made on an alt"), "It was made on an alt.");
  assert.equal(more("Only his own reads are recorded — the numbers are a guess"), "The numbers are a guess.");
  // Whose words we left out goes with the remark that we did; a caveat behind the same remark stays.
  for (const rest of ["the build details come from his Mistweaver guest", "the mana reasoning is the guest's", "the hero-tree reasoning is her Restoration Shaman guest's", "the design points come from another tester's write-up"])
    assert.equal(more(`Only his placement is recorded; ${rest}`), "", rest);
  assert.equal(more("Only his placement is recorded; he has not tested the spec himself"), "He has not tested the spec himself.");
  assert.equal(more("The healing figure is his guest's"), "The healing figure is his guest's.");
  // Our own remarks, in the forms they take on file.
  for (const remark of ["Supersedes his 2026-12-09 read, which described the build before that post", "It replaces Ana's 2026-12-09 M+ read for this spec", "His 2026-12-04 both-brackets read, made before the later tuning, stands for raid",
    "Ana's first 12.2 PTR Havoc read; supersedes nothing in the Season 2 live lens", "No bracket is named, so both. ana's first 12.2 PTR read", "Only his placement and his closing remark are recorded",
    "ONLY the Fire section is distilled: the other picks are in no class he is registered for", "The PvP half of the same answer is out of scope for this tracker", "The tracker's owner confirmed the speaker", "PvE section"])
    assert.equal(more(remark), "", remark);
  assert.equal(contextParts("12.2 PTR — first look after approx. 15 keys. Dummies only.").shown, "12.2 PTR — first look after approx. 15 keys", "an abbreviation ends no sentence");
});

test("the page keeps the open cycle and the live season, and each spec's newest older opinion", () => {
  const live = "Season 2 live — raid outlook", ptr = "12.2 PTR — raid outlook", old = "12.1 PTR — raid outlook";
  const takes = [take("old a", "2026-08-01", old), take("old b", "2026-08-17", old), take("opening day", "2026-08-18", live), take("same day 1", "2026-12-05", ptr), take("same day 2", "2026-12-05", ptr),
    take("only old 1", "2026-07-01", old, { spec: "Fire" }), take("only old 2", "2026-07-09", old, { spec: "Fire" }), take("only old 3", "2026-07-09", old, { spec: "Fire" }), take("cycle", "2026-12-06", ptr, { spec: "Fire" }),
    take("discord", "2026-12-04", ptr, { spec: "Arcane", via: "discord", url: undefined, sourceLabel: "Ana (Server #mage) — Discord" })];
  const kept = ["opening day", "same day 1", "same day 2", "only old 2", "cycle", "discord"];
  for (const phases of [OPEN, LAUNCHED]) {
    const r = page(takes, phases, [take("note", "2026-08-01", old), take("newer note", "2026-08-02", old)]);
    assert.deepEqual(claims(r), kept, phases.ptr.label);
    assert.deepEqual([...r.leftOut], [["Mage|Frost", { takes: 2, metaNotes: 1 }], ["Mage|Fire", { takes: 2, metaNotes: 0 }]]);
  }
  assert.deepEqual(claims(page(takes, BETWEEN)), kept.filter(c => c !== "only old 2"), "between cycles the PTR reads of this season are live ones, so Fire has a newer one");
  const discord = page(takes).creatorTakes.takes.at(-1);
  assert.deepEqual([discord.via, discord.sourceLabel, discord.url], ["discord", "Ana (Server #mage) — Discord", undefined]);
  assert.equal(page(takes).creatorTakes._comment, undefined);
});

test("the cycle's marker decides the same opinions before and after the split", () => {
  const takes = [take("a", "2026-12-05", '12.2 PTR — "V" (published 2026-12-05).'), take("b", "2026-09-05", 'Season 2 live — "V" (published 2026-09-05), recorded early. It says nothing on the 12.2 PTR. Supersedes nothing.')];
  const marked = list => list.map(t => t.patchContext.includes(OPEN.ptr.marker));
  assert.deepEqual(marked(page(takes).creatorTakes.takes), marked(takes));
});

test("a preview says so once its patch has shipped, for any patch", () => {
  const preview = (patch, date) => take(patch, date, `${patch} PTR preview — NOT LIVE. The rogue section ("V", published ${date}); nothing here describes the live spec.`);
  const seen = page([preview("12.1.5", "2026-10-06"), preview("12.1.9", "2026-12-20"), take("ordinary", "2026-10-06", "Season 2 live — raid outlook")]).creatorTakes.takes.map(t => [t.patchContext, t.beforePatch]);
  assert.deepEqual(seen, [['12.1.5 PTR preview — The rogue section ("V")', "12.1.5"], ['12.1.9 PTR preview, not live when recorded — The rogue section ("V")', undefined], ["Season 2 live — raid outlook", undefined]]);
  assert.equal(shippedOn("12.1.5", THREADS), "2026-10-13");
  assert.equal(shippedOn("12.1.3", THREADS), "2026-10-13", "a patch with no thread of its own shipped before the next one");
  assert.equal(shippedOn("12.2", THREADS), null, "a thread about a test build is no release");
  assert.equal(shippedOn("12.1.9", [...THREADS, { patch: "12.1.9", era: "live", since: "2027-01-05" }]), "2027-01-05");
});

test("the build shortens the home page's opinions only, and never the lists it was given", () => {
  const source = { specs: [{ class: "Mage", spec: "Frost" }, { class: "Mage", spec: "Fire" }], creatorTakes: { takes: [take("old", "2026-08-01", "12.1 PTR"), take("new", "2026-09-01", 'Season 2 live — "V" (published 2026-09-01), on dummies.')], metaNotes: [] } };
  const before = structuredClone(source), out = interactivePayload(source, OPEN);
  assert.deepEqual(source, before);
  assert.deepEqual(out.creatorTakes.takes.map(t => [t.claim, t.patchContext, t.contextMore]), [["new", 'Season 2 live — "V"', "On dummies."]]);
  assert.deepEqual(out.specs.map(s => s.olderOpinions), [{ takes: 1, metaNotes: 0 }, undefined]);
  assert.equal("creatorTakes" in interactivePayload({ specs: [] }, BETWEEN), false);
});

test("an opinion is printed without the sentence that says which entry it replaced", () => {
  for (const [stored, shown] of [
    ["Strong in the 12.1.5 patch, vs. most others. Supersedes his 2026-10-05 12.1.5 PTR preview read, now that the patch is live.", "Strong in the 12.1.5 patch, vs. most others."],
    ["A new set replaces the old one. Supersedes their two raid takes. Still squishy.", "A new set replaces the old one. Still squishy."],
    ["This build supersedes the old one.", "This build supersedes the old one."], ["Supersedes his first read.", "Supersedes his first read."], [undefined, undefined], [null, null]]) assert.equal(opinionText(stored), shown);
  const lane = { class: "Mage", spec: "Fire", date: "2026-12-10", patchContext: "Season 2 live" };
  const { creatorTakes } = pageOpinions({ takes: [{ ...lane, claim: "Good. Supersedes her old read." }], metaNotes: [{ ...lane, note: "Weak. Supersedes his old read." }] }, OPEN);
  assert.deepEqual([creatorTakes.takes[0].claim, creatorTakes.metaNotes[0].note], ["Good.", "Weak."]);
  assert.deepEqual(["claim" in creatorTakes.metaNotes[0], "note" in creatorTakes.takes[0]], [false, false]);
});

test("a feed entry says what it is, and a creator's newest video is named, without our own log", () => {
  assert.equal(entryHeadline("12.2 PTR Development Notes, post #11 — tuning for 22 specs (+8% for one). Read from the canonical source: A, topic 1. Logged by the nightly."), "12.2 PTR Development Notes, post #11 — tuning for 22 specs (+8% for one)");
  assert.equal(entryHeadline("“Raid Tuning Incoming” (A, us.forums topic 240, post 1, read at version 3) — five bosses.  ⚠️ The configured source had not received it."), "“Raid Tuning Incoming” — five bosses");
  assert.equal(entryHeadline("⚠️ 12.2 PTR Development Notes, post #15 — hotfix round. Logged by the nightly."), "12.2 PTR Development Notes, post #15 — hotfix round", "a symbol in front costs no words");
  assert.equal(entryHeadline(undefined), "");
  for (const [stored, shown] of [
    ["BIG NERF to Unholy! / 12.2 PTR update (3fvR_iH5jAs, 2026-12-22) — distilled 2026-12-23 (local run) into two reads.", "BIG NERF to Unholy! / 12.2 PTR update (2026-12-22)"],
    ["The FINAL Tierlist... (P-FidfzJWag, 2026-10-23). Distilled 2026-10-23 into nine takes.", "The FINAL Tierlist... (2026-10-23)"],
    ["Distilled 2026-12-08 from \"Season 3 Overview\" (2026-12-07): calls the set incredible.", "\"Season 3 Overview\" (2026-12-07)"],
    ["General Hpal Stuff — Server #news (2026-12-04), landed as the writeup. Guide updated 2026-10-13.", "General Hpal Stuff — Server #news (2026-12-04)"],
    ["Weekly recap (2026-11-14), two specs as cases; distilled 2026-11-14 into 2 notes. An older list stands.", "Weekly recap (2026-11-14), two specs as cases"],
    ["Let’s Talk About Void-Scarred... (2026-10-06, GqFmO7zvSTc) — 12.1.5 preview: great tree changes.", "Let’s Talk About Void-Scarred... (2026-10-06) — 12.1.5 preview: great tree changes."],
    ["Two set reviews (2026-12-20) — both distilled 2026-12-21.", "Two set reviews (2026-12-20)"], ["Healer tier list (2026-12-24): queued, no captions yet", "Healer tier list (2026-12-24)"],
    ["Icy Veins Blood DK guide, 2026-06-15 (12.0.7)", "Icy Veins Blood DK guide, 2026-06-15 (12.0.7)"]]) assert.equal(latestVideo(stored), shown);
  const out = interactivePayload({ specs: [], ptrBuilds: { builds: [{ label: "Notes — one fix. Logged by hand.", highlights: ["x"] }] }, scales: { _comment: "ours", scales: { a: 1 }, consensus: { b: 2 } },
    community: { _comment: "ours", classes: [{ class: "Mage", creators: [{ name: "Ana", latest: "V (2026-12-01) — distilled today" }, { name: "Ben" }] }], generalCreators: [] } });
  assert.deepEqual([out.ptrBuilds, out.scales, out.community], [{ builds: [{ label: "Notes — one fix" }] }, { _comment: undefined, scales: { a: 1 }, consensus: { b: 2 } },
    { _comment: undefined, classes: [{ class: "Mage", creators: [{ name: "Ana", latest: "V (2026-12-01)" }, { name: "Ben" }] }], generalCreators: [] }]);
});
