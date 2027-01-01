import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { validateData, loadData, listThird, BUILD_REALM_REQUIRED_FROM, tierSetUpkeepBuilds, emptyConsensusErrors, missingFreezeProblem } from "../src/validate.mjs";
import { PHASES } from "../src/normalize.mjs";
import { comparePatchVersions } from "../src/render.mjs";
import { LIVE_LEADERBOARDS } from "../src/wcl-live.mjs";
import { plantLeaderboards } from "./fixtures/leaderboard-rows.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* A dataset that holds writeups to mutate. The tests below used the committed writeups as
   fixtures, and the 12.2 open commit (2026-12-04) archived all 39 to
   data/ptr-writeups/12.1.json and set every spec.ptr to null. Borrow the archived ones back
   into every EMPTY slot of the CLONE (real shapes, never written to disk), so the fixtures
   stay whole as 12.2 writeups land one by one. The first (Holy Paladin, 2026-12-06) cites a
   Discord post by sourceLabel, so "the cycle has a writeup" no longer means "a writeup with
   a source URL exists". */
async function withWriteups(data) {
  if (data.specs.every(s => s.ptr)) return data;
  const archive = JSON.parse(await readFile(path.join(ROOT, "data/ptr-writeups/12.1.json"), "utf8"));
  for (const s of data.specs) if (!s.ptr) s.ptr = structuredClone(archive.writeups[`${s.class}|${s.spec}`] ?? null);
  return data;
}

test("the repo's real data passes validation", async () => {
  const data = await loadData(ROOT);
  const errors = validateData(data);
  assert.deepEqual(errors, []);
});

test("the repo's data has all 40 Midnight specs across 13 classes", async () => {
  const { specs } = await loadData(ROOT);
  assert.equal(specs.length, 40);
  assert.equal(new Set(specs.map(s => s.class)).size, 13);
  // Midnight-era sanity marker: the third Demon Hunter spec exists.
  assert.ok(specs.some(s => s.class === "Demon Hunter" && s.spec === "Devourer"));
});

test("validateData catches bad tiers, roles, sources and duplicates", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  // find()-based (not positional): survives any reordering of specs.json
  broken.specs.find(s => s.role === "Tank").role = "Bard";
  broken.specs.find(s => s.ratings?.raid?.icyveins).ratings.raid.icyveins = "SS";
  broken.specs.find(s => s.ratings?.raid).ratings.raid.unknownsource = "A";
  broken.specs.push(structuredClone(broken.specs.find(s => s.role === "DPS")));
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes('invalid role "Bard"')));
  assert.ok(errors.some(e => e.includes('tier "SS"')));
  assert.ok(errors.some(e => e.includes('unknown source "unknownsource"')));
  assert.ok(errors.some(e => e.includes("duplicate spec")));
});

test("a tier-list page's author must be a creator on file, or the forecast hears one person twice", async () => {
  // The name is what the forecast matches on (render.mjs, v18), so a misspelled one would switch
  // the guard off in silence.
  const data = await loadData(ROOT);
  const pages = data.sources.flatMap(s => s.pages.filter(p => p.author));
  assert.ok(pages.length, "no page names its author: this test proves nothing");
  assert.ok(!validateData(data).some(e => e.includes("page author")));
  for (const author of ["Petkoo", "", null]) {
    const broken = structuredClone(data);
    broken.sources.find(s => s.pages.some(p => p.author)).pages.find(p => p.author).author = author;
    assert.equal(validateData(broken).filter(e => /page author ".*" is not a creator in community\.json/.test(e)).length, 1, JSON.stringify(author));
  }
});

test("validateData rejects impossible dates, future dates, and duplicate registry entries", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  broken.specs.find(s => (s.metrics ?? []).some(m => m.asOf)).metrics.find(m => m.asOf).asOf = "2026-99-99";
  broken.sources.find(s => (s.pages ?? []).some(p => p.snapshot)).pages.find(p => p.snapshot).snapshot = "2199-01-01";
  broken.sources.push(structuredClone(broken.sources[0]));
  const cls = broken.community.classes.find(c => (c.creators ?? []).length);
  cls.creators.push(structuredClone(cls.creators[0]));
  broken.community.classes.push(structuredClone(broken.community.classes[0]));
  broken.community.generalCreators.push(structuredClone(broken.community.generalCreators[0]));
  const errors = validateData(broken, { now: "2026-07-14" });
  assert.ok(errors.some(e => e.includes('not a real calendar date, got "2026-99-99"')));
  assert.ok(errors.some(e => e.includes("future-dated") && e.includes("2199-01-01")));
  assert.ok(errors.some(e => e.includes("duplicate source id")));
  assert.ok(errors.some(e => e.includes("duplicate creator")));
  assert.ok(errors.some(e => e.includes("duplicate class entry")));
  assert.ok(errors.some(e => e.includes("duplicate general creator")));
});

test("validateData enforces https-only URLs and the take-host allowlist", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  broken.creatorTakes.takes.find(t => t.url).url = "javascript:alert(1)";
  broken.creatorTakes.takes.filter(t => t.url)[1].url = "https://evil.example.com/x";
  broken.community.classes[0].discord.url = "http://discord.gg/x"; // http, not https
  broken.community.generalCreators = [{ name: "Sketchy", url: "javascript:alert(1)" }];
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes("must be https://") && e.includes("javascript:")));
  assert.ok(errors.some(e => e.includes("not in the citation allowlist")));
  assert.ok(errors.some(e => e.includes("discord url must be a valid https:// URL")));
  assert.ok(errors.some(e => e.includes('general creator "Sketchy" url')));
});

test("host allowlists pin every agent-writable URL field, not just creator takes", async () => {
  const data = await loadData(ROOT);
  const broken = await withWriteups(structuredClone(data));
  // Each value is a well-formed https URL — only the HOST is wrong, so any error
  // below comes from hostOk, not the https check.
  broken.specs.find(s => s.ptr?.source).ptr.source = "https://evil.example.com/writeup";
  const cls = broken.community.classes.find(c => (c.creators ?? []).length);
  cls.creators[0].url = "https://evil.example.com/channel";
  cls.discord.url = "https://evil.example.com/invite";
  broken.ptrBuilds.thread = "https://evil.example.com/thread.json";
  broken.ptrBuilds.builds[0].forumUrl = "https://evil.example.com/post/19";
  broken.ptrBuilds.builds[0].wowheadUrl = "https://evil.example.com/news";
  const errors = validateData(broken);
  const pinned = errors.filter(e => e.includes('host "evil.example.com" is not in the approved host allowlist'));
  assert.equal(pinned.length, 6);
  assert.ok(pinned.some(e => e.includes("ptr.source")));
  assert.ok(pinned.some(e => e.includes("creator")));
  assert.ok(pinned.some(e => e.includes("discord url")));
  assert.ok(pinned.some(e => e.includes("ptr-builds.json: thread")));
  assert.ok(pinned.some(e => e.includes("forumUrl")));
  assert.ok(pinned.some(e => e.includes("wowheadUrl")));
  // A malformed URL still reports exactly once (urlOk), never a second hostOk error.
  // Mutate the first kind:"build" entry, NOT builds[0]: a kind:"hotfix" at the top of
  // the feed (the expected launch-week shape) also errors on carrying a forumUrl at
  // all, and that second error is the hotfix rule working, not a urlOk double-report.
  // Pinned after the 08-17/08-18 nightly wrote a hotfix entry, went red on this exact
  // assertion, and backed the entry out.
  const single = structuredClone(data);
  const firstBuild = single.ptrBuilds.builds.find(b => (b.kind ?? "build") === "build");
  firstBuild.forumUrl = "http://us.forums.blizzard.com/x";
  const singleErrors = validateData(single).filter(e => e.includes("forumUrl"));
  assert.equal(singleErrors.length, 1);
  assert.ok(singleErrors[0].includes("must be a valid https:// URL"));
});

test("validateData rejects planted or malformed history snapshots (heartbeat-silencing guard)", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  // A future-dated snapshot would become historySnapshots[0]: the movement baseline
  // AND the freshness heartbeat's proof of life — the exact shape a prompt-injected
  // nightly agent could plant, since its whole data/ tree gets committed.
  broken.historySnapshots.unshift({ date: "2199-01-01", specs: {} });
  broken.historySnapshots.push({ specs: {} });
  broken.historySnapshots.push({ date: "2026-07-01" });
  const errors = validateData(broken, { now: "2026-07-14" });
  assert.ok(errors.some(e => e.includes("data/history") && e.includes("future-dated") && e.includes("2199-01-01")));
  assert.ok(errors.some(e => e.includes("data/history") && e.includes("missing its date")));
  assert.ok(errors.some(e => e.includes("data/history") && e.includes("no specs state")));
});

test("validateData enforces era↔name consistency, finite values, and metric uniqueness", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  const spec = broken.specs.find(s => (s.metrics ?? []).length >= 2);
  spec.metrics[0].value = -10;
  spec.metrics[1].era = "ptr"; // live-named series claiming ptr
  const dupSpec = broken.specs.find(s => s !== spec && (s.metrics ?? []).length >= 1);
  dupSpec.metrics.push(structuredClone(dupSpec.metrics[0]));
  const ptrSpec = broken.specs.find(s => (s.metrics ?? []).some(m => m.name.includes("12.1 PTR")));
  ptrSpec.metrics.find(m => m.name.includes("12.1 PTR")).era = "live"; // PTR-named series claiming live
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes("finite non-negative")));
  assert.ok(errors.some(e => e.includes("no PTR label")));
  assert.ok(errors.some(e => e.includes("duplicate metric")));
  assert.ok(errors.some(e => e.includes('PTR-named but tagged era "live"')));
});

test("PTR metric era stays explicit and correct across active, closed, and later cycles", async () => {
  const data = await loadData(ROOT);
  const originalPtr = PHASES.ptr;
  try {
    for (const ptr of [null, { marker: "12.1 PTR", label: "12.1" }, { marker: "12.2 PTR", label: "12.2" }]) {
      PHASES.ptr = ptr;
      for (const marker of ["12.1 PTR", "12.2 PTR"]) {
        const fixture = structuredClone(data);
        const spec = fixture.specs.find(s => s.metrics?.length);
        const metric = { ...spec.metrics[0], name: `Audit ${marker} measurement`, era: "ptr" };
        spec.metrics.push(metric);
        const metricErrors = () => validateData(fixture).filter(e => e.includes(metric.name));
        assert.deepEqual(metricErrors(), [], `${marker} remains PTR during ${ptr?.marker ?? "closed cycle"}`);
        metric.era = "live";
        assert.ok(metricErrors().some(e => e.includes('PTR-named but tagged era "live"')),
          `${marker} must not claim live during ${ptr?.marker ?? "closed cycle"}`);
        delete metric.era;
        assert.ok(metricErrors().some(e => e.includes("no explicit era")),
          `${marker} must not rely on marker inference during ${ptr?.marker ?? "closed cycle"}`);
      }
    }
  } finally { PHASES.ptr = originalPtr; }
});

test("validateData checks specsAffected, draft provenance, and full roster", async () => {
  const data = await loadData(ROOT);
  const broken = await withWriteups(structuredClone(data));
  broken.ptrBuilds.builds[0].specsAffected.push("Swashbuckler Rogue");
  const writeup = broken.specs.find(s => s.ptr);
  delete writeup.ptr.source; delete writeup.ptr.sourceLabel;
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes('"Swashbuckler Rogue" matches no roster spec')));
  // auto-confirm policy: EVERY writeup must carry provenance (attribution is the honesty)
  assert.ok(errors.some(e => e.includes("writeup needs a source URL or sourceLabel")));
  // fullRoster opt: dropping a spec fails only when the option is on
  const short = structuredClone(data);
  short.specs = short.specs.slice(0, 39);
  assert.ok(!validateData(short).some(e => e.includes("exactly 40")));
  assert.ok(validateData(short, { fullRoster: true }).some(e => e.includes("exactly 40")));
});

test("a bracket with no consensus letter for anyone is refused, with the reason (audit B4)", async () => {
  const data = await loadData(ROOT);
  assert.deepEqual(emptyConsensusErrors(data), [], "the committed data has letters in both brackets");

  // The accident itself: the live season moves on and no list's pages have.
  const none = emptyConsensusErrors(data, "s9");
  assert.equal(none.length, 2);
  assert.match(none[0], /no spec has a raid letter.*liveSeason is "s9".*no tier list describes that season yet.*icyveins s\d.*at least two lists/);
  assert.match(none[1], /Mythic\+ letter/);

  // The same state reaches the build and the CLI through fullRoster, and only through it.
  const blank = structuredClone(data);
  for (const s of blank.specs) for (const b of ["raid", "mplus"]) for (const id of Object.keys(s.ratings?.[b] ?? {})) s.ratings[b][id] = null;
  blank.seasonFinal = null;
  const errors = validateData(blank, { fullRoster: true }).filter(e => e.startsWith("consensus:"));
  assert.equal(errors.length, 2);
  assert.match(errors[0], /have rated nobody|no tier list describes/);
  assert.ok(!validateData(blank).some(e => e.startsWith("consensus:")), "small synthetic fixtures are not held to it");

  // One letter from one list that counts is enough, and it clears its own bracket only. A list whose pages
  // are moving to the next season one at a time counts for nothing.
  const raid = s => s.pages.filter(p => p.bracket === "raid" && !p.ancillary);
  const list = blank.sources.find(s => s.kind === "tier-list" && raid(s).length && raid(s).every(p => p.seasonVerified === PHASES.liveSeason));
  if (list) {
    blank.specs[0].ratings.raid[list.id] = blank.scales.scales[list.scale].tiers[0];
    const after = emptyConsensusErrors(blank);
    assert.equal(after.length, 1);
    assert.match(after[0], /Mythic\+ letter/);
  }
});

test("a live phase whose cycle has no frozen forecast is refused (audit B5)", async () => {
  const frozen = { phase: "12.1-ptr", date: "2026-08-11" };
  assert.equal(missingFreezeProblem(frozen, "12.2-ptr"), null, "an open cycle has nothing to grade yet");
  assert.equal(missingFreezeProblem(null, "12.2-ptr"), null);
  assert.equal(missingFreezeProblem(frozen, "12.1-live"), null, "the 12.1 record covers the 12.1 phase");
  assert.match(missingFreezeProblem(frozen, "12.2-live"), /no forecast of the 12\.2 cycle was frozen \(newest in data\/forecasts\/: "12\.1-ptr" of 2026-08-11\).*--frozen/);
  assert.match(missingFreezeProblem(null, "12.2-live"), /newest in data\/forecasts\/: none/);
  assert.equal(missingFreezeProblem((await loadData(ROOT)).frozenForecast), null, "the committed phase and records agree");
});

test("set-only reviews require dated attribution on an approved site and cannot assign a verdict", async () => {
  const data = await loadData(ROOT);
  data.specs[0].ptrSetReview = { marker: "12.2 PTR", author: " ", source: "https://example.com/",
    summary: "Set review", asOf: "2026-02-31", verdict: "Positive" };
  const errors = validateData(data).filter(m => m.includes("ptrSetReview")).join("\n");
  for (const pattern of [/author/, /allowlist/, /real calendar date/, /unknown field/]) assert.match(errors, pattern);
});

test("validateData catches malformed ptr writeups", async () => {
  const data = await loadData(ROOT);
  const broken = await withWriteups(structuredClone(data));
  const tracked = broken.specs.find(s => s.ptr);
  tracked.ptr.verdict = "Amazing";
  tracked.ptr.changes = [];
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes('ptr.verdict "Amazing"')));
  assert.ok(errors.some(e => e.includes("ptr.changes")));
});

test("validateData catches unsorted consensus bands", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  broken.scales.consensus.bands = [{ tier: "C", min: 0 }, { tier: "S", min: 88 }];
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes("descending min")));
});

test("validateData requires every scale to declare tiers with numeric values", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  delete broken.scales.scales.method.tiers; // the client legend builder depends on tiers[]
  broken.scales.scales.icyveins.tiers.push("Z");
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes('scale "method" must define a non-empty tiers array')));
  assert.ok(errors.some(e => e.includes('scale "icyveins" tier "Z" has no numeric value')));
});

test("a creator's specs scope must be real specs of that class", async () => {
  const data = await loadData(ROOT);
  const ok = structuredClone(data);
  const dk = ok.community.classes.find(c => c.class === "Death Knight");
  dk.creators[0].specs = ["Frost", "Unholy"]; // both valid DK specs
  assert.deepEqual(validateData(ok), []);

  const bad = structuredClone(data);
  const dk2 = bad.community.classes.find(c => c.class === "Death Knight");
  dk2.creators[0].specs = ["Shadow"]; // a Priest spec — not valid on DK
  const errors = validateData(bad);
  assert.ok(errors.some(e => e.includes('scoped to "Shadow"') && e.includes("not a Death Knight spec")));
});

test("every take's creator must be registered for that class, within their specs scope", async () => {
  const data = await loadData(ROOT);
  assert.deepEqual(validateData(data), [], "real data must satisfy the authority model");
  const broken = structuredClone(data);
  broken.creatorTakes.takes.push({ class: "Mage", spec: "Frost", creator: "TotallyUnregistered",
    date: "2026-07-06", claim: "x", url: "https://youtu.be/x" });
  // an existing scoped creator attributed outside their scope
  const scoped = broken.community.classes.flatMap(c => (c.creators ?? []).map(cr => ({ cls: c.class, cr })))
    .find(x => Array.isArray(x.cr.specs));
  const otherSpec = broken.specs.find(s => s.class === scoped.cls && !scoped.cr.specs.includes(s.spec));
  broken.creatorTakes.takes.push({ class: scoped.cls, spec: otherSpec.spec, creator: scoped.cr.name,
    date: "2026-07-06", claim: "x", url: "https://youtu.be/x" });
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes('"TotallyUnregistered"') && e.includes("no Mage entry")));
  assert.ok(errors.some(e => e.includes("outside their declared specs scope")));
});

test("meta-outlook notes may only be authored by a generalCreators entry", async () => {
  const data = await loadData(ROOT);
  assert.deepEqual(validateData(data), [], "real data must satisfy the meta-note model");
  const broken = structuredClone(data);
  broken.creatorTakes.metaNotes = broken.creatorTakes.metaNotes ?? [];
  // a name that is NOT a generalCreators entry cannot author a metaNote (firewall: those
  // belong in takes[] under a class-scoped creator, not the general news lane)
  broken.creatorTakes.metaNotes.push({ class: "Mage", spec: "Frost", creator: "Not A General Creator",
    date: "2026-07-08", sentiment: "positive", note: "x", url: "https://youtu.be/x" });
  // a valid general creator but an invalid sentiment
  const gc = broken.community.generalCreators?.[0];
  if (gc) broken.creatorTakes.metaNotes.push({ class: "Mage", spec: "Fire", creator: gc.name,
    date: "2026-07-08", sentiment: "bullish", note: "x", url: "https://youtu.be/x" });
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes("must be a generalCreators entry")), "non-general creator rejected");
  if (gc) assert.ok(errors.some(e => e.includes("sentiment") && e.includes("invalid")), "bad sentiment rejected");
});

test("a spec with an omitted ptr key is valid (same as ptr: null)", async () => {
  const data = await loadData(ROOT);
  const clone = structuredClone(data);
  // Any spec will do. Looking for one whose ptr is null fails once all 40 have a writeup.
  delete clone.specs[0].ptr;
  assert.deepEqual(validateData(clone), []);
});

test("pending transcript queue: id shape is a hard gate (ids reach fetch URLs)", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  broken.pendingTranscripts = { videos: [
    { id: "https://evil", creator: "X", title: "t", published: "2026-07-17", queuedAt: "2026-07-17" },
    { id: "Rmkxzb1QQSQ", creator: "", title: "t", published: "2026-07-17", queuedAt: "2026-07-17" },
    { id: "Rmkxzb1QQSQ", creator: "AutomaticJak", title: "dup id", published: "2026-07-17", queuedAt: "2026-07-17" },
    { id: "vK-qyvXOVYM", creator: "izen", title: "ok", published: "2099-01-01", queuedAt: "2026-07-17" },
  ]};
  const errors = validateData(broken, { now: "2026-07-17" });
  assert.ok(errors.some(e => e.includes('"https://evil"') && e.includes("11-char")), "url-shaped id rejected");
  assert.ok(errors.some(e => e.includes("needs a creator")), "empty creator rejected");
  assert.ok(errors.some(e => e.includes("queued twice")), "duplicate id rejected");
  assert.ok(errors.some(e => e.includes("future-dated")), "future publish date rejected");
  // a missing queue file stays valid (lane is optional)
  const none = structuredClone(data);
  none.pendingTranscripts = null;
  assert.ok(!validateData(none, { now: "2026-07-17" }).some(e => e.includes("pending-transcripts")));
});

test("pending transcript queue: skipped[] is durable and cannot overlap the queue", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  broken.pendingTranscripts = {
    videos: [{ id: "Rmkxzb1QQSQ", creator: "AutomaticJak", title: "t", published: "2026-07-17", queuedAt: "2026-07-17" }],
    skipped: [
      // same id in both lanes — the exact ambiguity that let a skipped video be re-queued
      { id: "Rmkxzb1QQSQ", creator: "AutomaticJak", title: "t", reason: "a sufficiently long reason", verifiedAt: "2026-07-17" },
      { id: "Z8Jygl_NpF4", creator: "Shadarek", title: "t", reason: "short", verifiedAt: "2026-07-17" },
      { id: "vK-qyvXOVYM", creator: "izen", title: "t", reason: "a sufficiently long reason", verifiedAt: "2099-01-01" },
      { id: "vK-qyvXOVYM", creator: "izen", title: "dup", reason: "a sufficiently long reason", verifiedAt: "2026-07-17" },
    ],
  };
  const errors = validateData(broken, { now: "2026-07-17" });
  assert.ok(errors.some(e => e.includes("both queued and skipped")), "an id in both lanes is rejected");
  assert.ok(errors.some(e => e.includes("needs a reason")), "a bare/short reason is rejected");
  assert.ok(errors.some(e => e.includes("listed twice")), "duplicate skipped id rejected");
  assert.ok(errors.some(e => e.includes("future-dated")), "future verifiedAt rejected");
  // the lane is optional, and the committed file must itself be clean
  const noSkip = structuredClone(data);
  delete noSkip.pendingTranscripts.skipped;
  assert.ok(!validateData(noSkip, { now: "2026-07-17" }).some(e => e.includes("skipped")));
  assert.deepEqual(validateData(data).filter(e => e.includes("skipped")), []);
});

test("pending transcript lanes: an examined video carries exactly ONE record", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  // A real distilled id from the committed takes, so the "distilled" side is not fabricated.
  const distilled = JSON.stringify(broken.creatorTakes).match(/youtu\.be\/([A-Za-z0-9_-]{11})/)[1];
  broken.pendingTranscripts = {
    videos: [],
    // skipped[] + seen[] — the pair that went unchecked until 2026-08-21 and let
    // 6MlSd4nBtrI sit in both lanes while `npm run validate` reported clean.
    skipped: [{ id: "Z8Jygl_NpF4", creator: "Shadarek", title: "t", reason: "a sufficiently long reason", verifiedAt: "2026-07-17" }],
    seen: ["Z8Jygl_NpF4", distilled],
  };
  const errors = validateData(broken, { now: "2026-08-21" });
  assert.ok(
    errors.some(e => e.includes('"Z8Jygl_NpF4"') && e.includes("skipped[] AND seen[]")),
    "an id in skipped[] and seen[] is rejected",
  );
  assert.ok(
    errors.some(e => e.includes(`"${distilled}"`) && e.includes("distilled") && e.includes("seen[]")),
    "a distilled video also listed in seen[] is rejected",
  );
  // The message must say which record survives, or the fix is a guess.
  assert.ok(errors.some(e => /Keep .+, drop .+\./.test(e)), "the error names the lane to keep and the one to drop");

  // distilled + skipped[] — aqe2LKeMIqQ's shape: a take pulled from a long VOD whose
  // remainder was later filed as "nothing to distil", so the file asserted both.
  const both = structuredClone(data);
  both.pendingTranscripts = {
    videos: [],
    skipped: [{ id: distilled, creator: "Tettles", title: "t", reason: "a sufficiently long reason", verifiedAt: "2026-07-30" }],
    seen: [],
  };
  assert.ok(
    validateData(both, { now: "2026-08-21" }).some(e => e.includes("distilled") && e.includes("skipped[]")),
    "a distilled video also in skipped[] is rejected",
  );

  // A distilled video must not sit in the queue either — it is done, not waiting.
  const queued = structuredClone(data);
  queued.pendingTranscripts = {
    videos: [{ id: distilled, creator: "X", title: "t", published: "2026-08-01", queuedAt: "2026-08-01" }],
    skipped: [], seen: [],
  };
  assert.ok(
    validateData(queued, { now: "2026-08-21" }).some(e => e.includes("distilled") && e.includes("videos[]")),
    "a distilled video left in the queue is rejected",
  );

  // The committed file must itself be clean — this is the assertion that reds if the
  // lanes drift apart again.
  assert.deepEqual(validateData(data).filter(e => e.includes("exactly ONE record")), []);
});

/* The upkeep-gate tests plant an entry about Outlaw Rogue's set, so they own both sides of the
   comparison: the stored set date and the feed. Until 2026-12-21 they borrowed the committed
   ones, and a real live hotfix to Outlaw's set bonus would have moved that date past the
   planted entries and failed the nightly that logged it. */
async function outlawSetFixture() {
  const data = structuredClone(await loadData(ROOT));
  data.ptrBuilds.builds = [];
  data.specs.find(s => s.class === "Rogue" && s.spec === "Outlaw").tierSet.asOf = "2026-07-01";
  return data;
}

test("tier-set upkeep gate: a build highlight naming a spec + set keyword forces tierSet.asOf forward", async () => {
  const broken = await outlawSetFixture();
  // Plant a new build whose highlight touches Outlaw Rogue's tier set. Live realm: since the
  // 12.2 open a PTR-realm set line owes the live tierSet nothing while a cycle is open.
  broken.ptrBuilds.builds.unshift({
    date: "2026-07-19", label: "test build", forumPostNumber: 99, realm: "live",
    forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1/99",
    specsAffected: ["Outlaw Rogue"],
    highlights: ["Outlaw Rogue — The Venomous Abyss 4-set bonus chance increased to 25%."],
  });
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes("Outlaw Rogue tierSet.asOf") && e.includes("2026-07-19")));
  /* Bumping asOf to the build date satisfies the gate. The assertion greps the upkeep gate's
     own wording, so it keeps testing this gate rather than whichever fires first. */
  const fixed = structuredClone(broken);
  fixed.specs.find(s => s.class === "Rogue" && s.spec === "Outlaw").tierSet.asOf = "2026-07-19";
  const after = validateData(fixed);
  assert.ok(!after.some(e => e.includes("Outlaw Rogue tierSet.asOf") && e.includes("predates the")));
});

test("tier-set upkeep gate: ignores highlights without a set keyword or naming no spec", async () => {
  const broken = await outlawSetFixture();
  broken.ptrBuilds.builds.unshift({
    date: "2026-07-19", label: "test build", forumPostNumber: 99, realm: "live",
    forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1/99",
    specsAffected: ["Outlaw Rogue"],
    highlights: [
      "Outlaw Rogue — Dispatch damage increased by 10%.",          // no set keyword
      "Season 2 tier sets unlock at renown 12 for all classes.",   // set keyword, no spec name
    ],
  });
  assert.ok(!validateData(broken).some(e => e.includes("tierSet.asOf") && e.includes("2026-07-19")));
});

test("tier-set upkeep gate: matches the '(Class — Spec)' suffix form and the piece idiom", async () => {
  const broken = await outlawSetFixture();
  broken.ptrBuilds.builds.unshift({
    date: "2026-07-19", label: "test build", forumPostNumber: 99, realm: "live",
    forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1/99",
    specsAffected: ["Outlaw Rogue"],
    highlights: ["The Venomous Abyss 4-piece bonus chance increased to 25% (Rogue — Outlaw)"],
  });
  assert.ok(validateData(broken).some(e => e.includes("Outlaw Rogue tierSet.asOf") && e.includes("2026-07-19")));
});

/* Cycle-aware since the 12.2 open (2026-12-04; runbook 122, "Class sets"). spec.tierSet is
   the LIVE Season 2 set as fact. While a cycle is open a PTR-realm set line (Season 3
   bonuses, or 12.2 edits to the Season 2 ones) owes it nothing; a live-realm one still
   does; and between cycles every entry counts, as it did before this change. */
test("tier-set upkeep gate: while a cycle is open a PTR-realm set line owes the live tierSet nothing", async t => {
  const data = await outlawSetFixture(), committed = PHASES.ptr;
  t.after(() => { PHASES.ptr = committed; });
  // Between cycles (after the season switch, 2026-12-21) the same rule is checked on a synthetic one.
  PHASES.ptr ??= { marker: "12.2 PTR", label: "12.2 PTR", since: "2026-12-03" };
  const ptrLine = {
    date: "2026-12-31", forumPostNumber: 997, kind: "build", realm: "ptr", patch: "12.2",
    forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/2437748/997",
    specsAffected: ["Outlaw Rogue"],
    highlights: ["Outlaw Rogue — Season 3 class set: 4-set bonus now grants 10% Haste."],
  };
  const ptr = structuredClone(data);
  ptr.ptrBuilds.builds.unshift(structuredClone(ptrLine));
  assert.deepEqual(validateData(ptr).filter(e => e.includes("tierSet.asOf") && e.includes("whose notes touched")), [],
    "a 12.2 PTR set line must not demand Season 3 bonuses in the live Season 2 field");

  const live = structuredClone(data);
  const liveLine = structuredClone(ptrLine);
  liveLine.realm = "live";
  delete liveLine.patch;
  live.ptrBuilds.builds.unshift(liveLine);
  assert.ok(validateData(live).some(e => e.includes("Outlaw Rogue tierSet.asOf") && e.includes("2026-12-31")),
    "a live-realm set line still obliges tierSet while a cycle is open");

  /* The filter itself, on both sides of the cycle. A hotfix with no realm resolves live and
     a build with no realm resolves ptr (buildRealmOf), so both defaults are covered. */
  const builds = [
    { date: "2026-12-31", kind: "build", realm: "ptr" },
    { date: "2026-12-30", kind: "build", realm: "live" },
    { date: "2026-12-29", kind: "build" },
    { date: "2026-12-28", kind: "hotfix" },
    { date: "undated", kind: "hotfix" },
  ];
  const open = tierSetUpkeepBuilds(builds, PHASES).map(b => b.date);
  assert.deepEqual(open, ["2026-12-30", "2026-12-28"]);
  const between = tierSetUpkeepBuilds(builds, { ...PHASES, ptr: null }).map(b => b.date);
  assert.deepEqual(between, ["2026-12-31", "2026-12-30", "2026-12-29", "2026-12-28"]);
});

test("a new writeup must carry ptr.asOf; the grandfather list is empty since the 12.2 open", async () => {
  /* Without a date, a read from three weeks ago is presented exactly like last night's,
     and nothing on the page can age it — dataHealth() reads metric/sim/dummy dates and
     never sees writeups. It matters most for the unlinkable ones: a Discord post has no
     page to date, so whoever pastes it is the only possible source of the date, and once
     the writeup lands the chance to record it is gone. The 12.1 writeups that predated
     the rule had genuinely unrecoverable dates (14 cited an undated Wowhead preview, 3
     cited Discord), so they were grandfathered rather than back-dated with a guess — hard
     rule 1 — until the 12.2 open archived them. */
  const data = await loadData(ROOT);
  assert.deepEqual(validateData(data).filter(e => /asOf/.test(e)), [],
    "the committed data must pass as-is");

  // A spec gets an undated writeup: rejected. It overwrites whatever that spec holds, because
  // waiting for a spec without one would fail as soon as all 40 have a writeup.
  const added = structuredClone(data);
  const fresh = added.specs[0];
  fresh.ptr = { verdict: "Mixed", summary: "s", changes: ["c"], sourceLabel: "Someone (Server) — Discord" };
  assert.ok(validateData(added).some(e => e.includes(`${fresh.class} / ${fresh.spec} writeup needs ptr.asOf`)),
    "a NEW undated writeup is exactly what this gate exists to stop");

  // …and accepted once dated.
  fresh.ptr.asOf = "2026-07-26";
  assert.deepEqual(validateData(added).filter(e => /asOf/.test(e)), []);

  // Any date a writeup DOES carry is checked: the rule is about having an honest date, not
  // just a date-shaped field.
  const bad = structuredClone(added);
  const dated = bad.specs.find(s => s.class === fresh.class && s.spec === fresh.spec);
  dated.ptr.asOf = "July 2026";
  assert.ok(validateData(bad).some(e => e.includes("ptr.asOf must be YYYY-MM-DD")));
  // Far enough ahead that the calendar never reaches it. This was 2027-01-01, which stops being
  // a future date on 2026-12-31 UTC and would have failed every publish from that hour.
  dated.ptr.asOf = "2099-01-01";
  assert.ok(validateData(bad).some(e => /ptr\.asOf is future-dated/.test(e)),
    "a writeup cannot be dated after the data it describes");

  /* The grandfather list has been EMPTY since the 12.2 open commit (2026-12-04): it held 19
     specs, all of them 12.1 writeups, which that commit archived to
     data/ptr-writeups/12.1.json before clearing spec.ptr. A name left behind would have
     exempted that spec's first 12.2 writeup from the date the cycle window needs. Checked
     behaviourally on every formerly grandfathered spec: an undated writeup there is
     rejected like anywhere else. */
  const archive = JSON.parse(await readFile(path.join(ROOT, "data/ptr-writeups/12.1.json"), "utf8"));
  const formerlyExempt = Object.entries(archive.writeups).filter(([, w]) => w.asOf == null).map(([k]) => k);
  assert.equal(formerlyExempt.length, 19, "the archive holds the 19 undated 12.1 writeups the list used to exempt");
  const undated = structuredClone(data);
  for (const s of undated.specs) {
    if (formerlyExempt.includes(`${s.class}|${s.spec}`)) s.ptr = { verdict: "Mixed", summary: "s", changes: ["c"], sourceLabel: "Someone (Server) — Discord" };
  }
  const missing = validateData(undated).filter(e => e.includes("writeup needs ptr.asOf"));
  assert.equal(missing.length, 19, missing.join("\n"));

  // The list is keyed "Class|Spec" while the error prefix is "Class / Spec" — a mismatch
  // there would silently exempt nobody (or everybody), so pin the key format.
  const src = await readFile(new URL("../src/validate.mjs", import.meta.url), "utf8");
  assert.match(src, /UNDATED_WRITEUPS\.has\(`\$\{spec\.class\}\|\$\{spec\.spec\}`\)/,
    "the grandfather lookup must use the pipe key the list is written in");
});

test("validateData rejects an unknown era rather than defaulting it to live", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  // A typo here is the one mistake the era lane cannot survive quietly: defaulting it to
  // "live" would average a 12.1 tier list into the 12.0.7 consensus with no visible sign.
  broken.sources.find(s => s.kind === "tier-list").era = "PTR";
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes('unknown era "PTR"')), errors.join("\n"));
});

test("validateData accepts the two legal era values", async () => {
  const data = await loadData(ROOT);
  /* Subject DERIVED, never a literal id — and its frozen records dropped. This read
     `find(s => s.id === "method")` until 2026-08-14, when Method rebuilt for Season 2 and
     freeze-season wrote it into season-final.json. Marking a frozen source era:"ptr" then
     correctly raises `"method" is era:"ptr" — a PTR list never fed the live consensus`, so a
     test about ERA VALUES went red on the FROZEN LANE, an invariant it is not measuring and
     which "validateData gates the frozen final-season archive" already covers directly.

     Picking a different literal id would only move the trap to whichever outlet flips next
     (see the same lesson in test/freeze-season.test.mjs, twice). Selecting an unfrozen source
     would go vacuous once every outlet has flipped — the S2 transition, which is precisely
     when this must still work. So take any live-era tier list and strip its frozen records
     from the copy, isolating era handling from the frozen lane. */
  const subject = data.sources.find(s => s.kind === "tier-list" && (s.era ?? "live") === "live");
  assert.ok(subject, "the registry must carry at least one live-era tier list");
  for (const era of ["live", "ptr"]) {
    const copy = structuredClone(data);
    copy.sources.find(s => s.id === subject.id).era = era;
    for (const bySource of Object.values(copy.seasonFinal ?? {})) delete bySource[subject.id];
    assert.deepEqual(validateData(copy).filter(e => e.includes("era")), [],
      `era "${era}" must be accepted on ${subject.id}`);
  }
});

test("validateData rejects a registry whose tier lists are ALL era-gated", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  // Consensus averages live sources only, so a registry of nothing but PTR lists would
  // render 80 empty consensus cells under toggles that still promise a consensus.
  for (const s of broken.sources) if (s.kind === "tier-list") s.era = "ptr";
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes("no LIVE-era tier-list sources")), errors.join("\n"));
});

/* "the PTR tier list is registered as era-gated and M+ only" was RETIRED WITH ITS SUBJECT
   at the 2026-08-18 flip (runbook step 5, RED #2): icyveins-ptr left the registry and its
   40 ratings.mplus keys were stripped in the same commit, so both of the test's assertions
   describe a source that no longer exists. Rewritten as the DERIVED rule below so it
   re-arms by itself when the 12.2 cycle registers a PTR list, rather than pinning a
   literal id — the same derive-don't-pin lesson f02caec applied to four other fixtures. */
test("any era-gated PTR tier list is M+ only and covers every role it has loaded with explicit nulls", async () => {
  const { sources, specs } = await loadData(ROOT);
  const ptrLists = sources.filter(s => s.kind === "tier-list" && s.era === "ptr");
  if (!ptrLists.length) return; // empty lane between cycles — re-arms when 12.2 publishes one
  for (const ptr of ptrLists) {
    // No outlet publishes a PTR raid list; claiming one would invent a source.
    assert.deepEqual([...new Set(ptr.pages.map(p => p.bracket))], ["mplus"],
      `${ptr.id} must be M+ only`);
    assert.equal(specs.filter(s => s.ratings?.raid?.[ptr.id] !== undefined).length, 0,
      `${ptr.id} must carry no raid ratings`);
    // Every spec of a loaded page, any upstream TBD stored as an EXPLICIT null, never omitted.
    // A page without a date still ranks the old season and has given nothing yet (2026-12-25).
    const loaded = new Set(ptr.pages.filter(p => p.snapshot).map(p => p.role));
    assert.deepEqual(specs.filter(s => ptr.id in (s.ratings?.mplus ?? {})).map(s => s.spec),
      specs.filter(s => loaded.has(s.role)).map(s => s.spec), `every spec of a loaded role, and no other, carries a ${ptr.id} M+ key`);
  }
});

test("build coverage gate: a spec in specsAffected with no line that reaches it fails", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  const build = broken.ptrBuilds.builds.find(b => b.highlights.length > 3);
  // Name a spec as affected without giving it any line — the exact shape of the 2026-06-18
  // defect, where 39 specs were listed against 6 highlight lines.
  build.specsAffected.push("Subtlety Rogue");
  build.highlights = build.highlights.filter(h => !h.startsWith("Subtlety Rogue") && !h.startsWith("Rogue ("));
  const errors = validateData(broken, { fullRoster: true });
  assert.ok(errors.some(e => e.includes("no highlight line") && e.includes("Subtlety Rogue")), errors.join("\n"));
});

test("build coverage gate: a class-wide line counts as reaching its build's specs", async () => {
  const data = await loadData(ROOT);
  const copy = structuredClone(data);
  const build = copy.ptrBuilds.builds.find(b => b.date === "2026-07-08" && b.forumPostNumber === 11);
  // Preservation Evoker is covered by its own line; swap it for class-wide-only coverage
  // and the gate must still pass — reachability is specBuildChanges' rule, not a copy.
  build.highlights = build.highlights.filter(h => !h.startsWith("Preservation Evoker"));
  assert.ok(build.specsAffected.includes("Preservation Evoker"));
  assert.ok(build.highlights.some(h => h.startsWith("Evoker (class-wide)")), "fixture needs the class-wide line");
  const errors = validateData(copy, { fullRoster: true }).filter(e => e.includes("Preservation Evoker"));
  assert.deepEqual(errors, []);
});

test("build coverage gate: a no-tuning post with zero highlights is legitimate", async () => {
  const data = await loadData(ROOT);
  const copy = structuredClone(data);
  const build = copy.ptrBuilds.builds.find(b => b.forumPostNumber === 11);
  build.highlights = [];
  const errors = validateData(copy, { fullRoster: true }).filter(e => e.includes("no highlight line"));
  assert.deepEqual(errors, []);
});

test("ptr-builds: a hotfix entry is valid without a forum post", async () => {
  const data = await loadData(ROOT);
  const copy = structuredClone(data);
  // PTR hotfixes are pushed between builds and the forum thread never carries them, so
  // requiring forumUrl on every entry made them unaddable — a real coverage hole that
  // every gate reported as green (2026-08-02).
  copy.ptrBuilds.builds.unshift({
    date: "2026-07-31", kind: "hotfix",
    label: "PTR hotfixes pushed overnight",
    wowheadUrl: "https://www.wowhead.com/news=382321",
    specsAffected: ["Shaman (class-wide)"],
    highlights: ["Shaman (class-wide) Ride the Lightning damage increased by 59%."]
  });
  assert.deepEqual(validateData(copy, { fullRoster: true }), []);
});

test("ptr-builds: each entry kind must carry the citation it actually has", async () => {
  const data = await loadData(ROOT);
  const base = {
    date: "2026-07-31", label: "x", specsAffected: [],
    highlights: ["Shaman (class-wide) something happened."]
  };
  const errs = entry => {
    const c = structuredClone(data); c.ptrBuilds.builds.unshift(entry);
    return validateData(c, { fullRoster: true });
  };
  // a hotfix with no Wowhead round-up has no citation at all
  assert.ok(errs({ ...base, kind: "hotfix" }).some(e => e.includes("missing wowheadUrl")));
  // …and must never be dressed up as a forum build post
  assert.ok(errs({ ...base, kind: "hotfix", wowheadUrl: "https://www.wowhead.com/news=1",
    forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1" }).some(e => e.includes("carries a forumUrl")));
  assert.ok(errs({ ...base, kind: "hotfix", wowheadUrl: "https://www.wowhead.com/news=1",
    forumPostNumber: 19 }).some(e => e.includes("carries a forumPostNumber")));
  // a build still requires its forum post
  assert.ok(errs({ ...base, kind: "build" }).some(e => e.includes("missing forumUrl")));
  // and an unknown kind fails rather than defaulting
  assert.ok(errs({ ...base, kind: "datamine", forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1" })
    .some(e => e.includes('unknown kind "datamine"')));
});

test("ptr-builds: entries without an explicit kind are still builds", async () => {
  const data = await loadData(ROOT);
  // `kind` is optional and was added after every entry then on file. An entry that omits
  // it must still be read as a build — i.e. still held to the forum-post citation.
  // Asserting the file carried NO kind at all was a fixture assumption about the data,
  // not about the behaviour: it broke the moment the first real hotfix was logged
  // (2026-08-02, the 07-31 round-up). Assert the behaviour instead.
  const implicit = data.ptrBuilds.builds.filter(b => b.kind === undefined);
  assert.ok(implicit.length);
  assert.ok(implicit.every(b => b.forumUrl));
  assert.deepEqual(validateData(data, { fullRoster: true }), []);
});

test("validateData gates the take fields the expert model reads", async () => {
  // Since PROJECTION_VERSION v7 the take lane feeds the projection, and the 2026-08-04
  // audit showed a single-field sentiment mutation crossing tier boundaries with nothing
  // failing red. Every field expertRead() consumes is now schema-gated.
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  const [t1, t2, t3, t4, t5] = broken.creatorTakes.takes;
  t1.sentiment = "bullish";
  delete t2.patchContext;
  t3.bracket = "arena";
  t4.superseded = "yes";
  delete t5.date;
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes('sentiment "bullish"')), "sentiment enum");
  assert.ok(errors.some(e => e.includes("needs a patchContext")), "patchContext required");
  assert.ok(errors.some(e => e.includes('bracket "arena"')), "bracket enum when present");
  assert.ok(errors.some(e => e.includes("superseded must be a boolean")), "superseded type");
  assert.ok(errors.some(e => e.includes("needs a date")), "date required");
  // An explicit, valid bracket scope passes.
  const ok = structuredClone(data);
  ok.creatorTakes.takes[0].bracket = "mplus";
  assert.deepEqual(validateData(ok).filter(e => e.includes("bracket")), []);
});

/* ---- season-final.json: the frozen final-season letters (2026-08-09) ----------------
   These letters go straight into the published consensus, rendering as ordinary tiers, so
   a bad record here is invisible on the page. Same gates the live ratings get. */

test("validateData gates the frozen final-season archive", async () => {
  const data = await loadData(ROOT);
  const rec = () => structuredClone(data.seasonFinal.s1.wowhead.raid);

  const badSpec = structuredClone(data);
  badSpec.seasonFinal.s1.wowhead.raid.letters["Not A|Spec"] = "A";
  assert.ok(validateData(badSpec).some(e => /"Not A\|Spec" is not a roster spec/.test(e)));

  const badTier = structuredClone(data);
  badTier.seasonFinal.s1.wowhead.raid.letters["Death Knight|Blood"] = "ZZ";
  assert.ok(validateData(badTier).some(e => /tier "ZZ"/.test(e)));

  const badSource = structuredClone(data);
  badSource.seasonFinal.s1["not-a-source"] = { raid: rec() };
  assert.ok(validateData(badSource).some(e => /is not a tier-list source/.test(e)));

  // A PTR list never fed the live consensus, so it has no final-season letters to freeze;
  // admitting one would inject contributors that were never in the mean. The fixture
  // SYNTHESIZES its era:"ptr" subject (2026-08-18 flip: it used to name icyveins-ptr,
  // which left the registry — naming a live id is the pin f02caec removed elsewhere).
  const ptrFrozen = structuredClone(data);
  ptrFrozen.sources.push({
    id: "synthetic-ptr-list", name: "Synthetic PTR list", kind: "tier-list", era: "ptr",
    scale: "icyveins",
    pages: [{ bracket: "mplus", role: "All", url: "https://example.com/ptr", snapshot: "2026-08-01" }],
  });
  ptrFrozen.seasonFinal.s1["synthetic-ptr-list"] = { mplus: rec() };
  assert.ok(validateData(ptrFrozen).some(e => /era:"ptr"/.test(e)));

  const badSeason = structuredClone(data);
  badSeason.seasonFinal.s9 = { wowhead: { raid: rec() } };
  assert.ok(validateData(badSeason).some(e => /unknown season "s9"/.test(e)));

  const noCommit = structuredClone(data);
  noCommit.seasonFinal.s1.wowhead.raid.fromCommit = "abc123";
  assert.ok(validateData(noCommit).some(e => /fromCommit must be a full 40-hex/.test(e)));

  // An empty freeze is the dangerous one: it looks successful and silently drops the
  // source from the consensus.
  const empty = structuredClone(data);
  empty.seasonFinal.s1.wowhead.raid.letters = {};
  assert.ok(validateData(empty).some(e => /has no letters/.test(e)));

  // A record cannot be frozen before the letters it froze were published.
  const backwards = structuredClone(data);
  backwards.seasonFinal.s1.wowhead.raid.lastSeasonVerifiedSnapshot = "2099-01-01";
  assert.ok(validateData(backwards).some(e => /is after frozenAt/.test(e)));

  // Absent archive is valid — it is the pre-2026-08-09 state.
  const none = structuredClone(data);
  none.seasonFinal = null;
  assert.deepEqual(validateData(none), []);
});

test("the committed archive only holds sources that have actually moved ahead", async () => {
  const data = await loadData(ROOT);
  if (!data.seasonFinal) return;
  const { sourceSeasonOk, seasonRank, PHASES } = await import("../src/normalize.mjs");
  for (const [season, bySource] of Object.entries(data.seasonFinal)) {
    if (season !== PHASES.liveSeason) continue;
    const liveRank = seasonRank(season);
    for (const [id, brackets] of Object.entries(bySource)) {
      const source = data.sources.find(s => s.id === id);
      for (const bracket of Object.keys(brackets)) {
        assert.equal(sourceSeasonOk(source, bracket, season), false,
          `${id}/${bracket} still describes the live season — freezing it would outrank its own live letters`);
        /* The other direction, which asserting only the line above missed: `sourceSeasonOk`
           is false for a LAGGING outlet too, and freezing one writes stale letters into an
           append-only archive permanently. A frozen record is only legitimate when a page
           has moved PAST the live season. */
        const moved = (source?.pages ?? [])
          .filter(p => p.bracket === bracket)
          .some(p => { const r = seasonRank(p.seasonVerified); return r != null && r > liveRank; });
        assert.ok(moved,
          `${id}/${bracket} is frozen but no page has moved past ${season} — a lagging outlet must drop out of the consensus, never be frozen`);
      }
    }
  }
});

/* The coverage gate's premise, pinned (audit 2026-08-14). check-refresh dates a metric family
   by its min-th-freshest row so one fresh row cannot vouch for a stale cut — but probeDate
   filters undated rows out entirely (`.map(m => m.asOf).filter(Boolean)`), so an undated row
   is not counted as stale, it simply vanishes from the sample. Dropping asOf on all but a
   handful of a family therefore dated the whole cut off those few. validateData is the only
   thing standing between that shape and the sanctioned apply-metrics write path.

   Deliberately at the END of this file: docs/s2-flip-test-patch.diff carries a hunk anchored
   on the era↔name test at :127, and inserting anything adjacent to it breaks the pre-staged
   flip patch (caught 2026-08-14 by `git apply --check`). Keep new tests here. */
test("validateData requires asOf on every metric, so undated rows cannot shrink a coverage sample", async () => {
  const data = await loadData(ROOT);
  assert.equal(validateData(data).length, 0, "committed data must already satisfy the rule");

  const broken = structuredClone(data);
  const family = m => m.source === "warcraftlogs" && /Median raw DPS \(12\.1 PTR Dummy Dome/.test(m.name ?? "");
  const rows = broken.specs.flatMap(s => (s.metrics ?? []).filter(family));
  assert.ok(rows.length > 20, "fixture needs a large family to be meaningful");
  // Keep the newest few dated, strip the rest — the exact shape a partial landing produces.
  for (const m of rows.slice(5)) delete m.asOf;

  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes("needs an asOf date")), "undated metric rows must be rejected");
  assert.equal(errors.filter(e => e.includes("needs an asOf date")).length, rows.length - 5,
    "every undated row is named, not just the first");
});

/* The season-ahead-but-never-re-merged warning (audit 2026-08-14). This is the FORECAST-side
   counterpart of the frozen lane: consensusFor is protected from a registry/letters split,
   ptrTierRead is not. Deliberately a warning, not an error — see the note at the function. */
test("seasonLetterWarnings flags a season-ahead source whose letters were never re-merged", async () => {
  const { seasonLetterWarnings } = await import("../src/validate.mjs");
  const { aheadSeasonFor, PHASES } = await import("../src/normalize.mjs");
  const data = await loadData(ROOT);

  // Every warning names a source that really is ahead for that bracket, and really does
  // still match its own frozen record — no warning may fire on a re-merged outlet.
  for (const warning of seasonLetterWarnings(data)) {
    const [id, bracket] = warning.split(":")[0].split("/");
    const source = data.sources.find(s => s.id === id);
    assert.ok(source, `warning names an unknown source "${id}"`);
    assert.ok(aheadSeasonFor(source, bracket, PHASES.liveSeason) != null,
      `${id}/${bracket} warned but is not season-ahead`);
  }

  /* Positive control: force a split by rewinding one source's letters to its frozen record.
     Requires a season-ahead source that HAS a frozen record — which is a live-window
     condition, not a permanent one: the frozen lookup is keyed by season, so at the phase
     flip `seasonFinal[liveSeason]` is simply absent and the lane goes cold by design. Post-
     flip there is nothing to build a control from, so return rather than assert. Found in
     the 2026-08-14 flip dry run, where asserting this was one of five reds at the flip
     state. The check above still runs in every state; only the control needs a subject. */
  const ahead = data.sources.find(s => s.kind === "tier-list"
    && ["raid", "mplus"].some(b => aheadSeasonFor(s, b, PHASES.liveSeason) != null
      && data.seasonFinal?.[PHASES.liveSeason]?.[s.id]?.[b]?.letters));
  if (!ahead) return;
  const bracket = ["raid", "mplus"].find(b => aheadSeasonFor(ahead, b, PHASES.liveSeason) != null
    && data.seasonFinal[PHASES.liveSeason][ahead.id]?.[b]?.letters);

  const rewound = structuredClone(data);
  const frozen = rewound.seasonFinal[PHASES.liveSeason][ahead.id][bracket].letters;
  for (const spec of rewound.specs) {
    const was = frozen[`${spec.class}|${spec.spec}`];
    if (was !== undefined) (spec.ratings[bracket] ??= {})[ahead.id] = was;
  }
  assert.ok(seasonLetterWarnings(rewound).some(w => w.startsWith(`${ahead.id}/${bracket}:`)),
    "a source rewound to its frozen record must warn");

  // Negative control: move a single letter off the frozen value and the warning must clear.
  const moved = structuredClone(rewound);
  const victim = moved.specs.find(s => frozen[`${s.class}|${s.spec}`] !== undefined);
  moved.specs.find(s => s.class === victim.class && s.spec === victim.spec)
    .ratings[bracket][ahead.id] = frozen[`${victim.class}|${victim.spec}`] === "S" ? "C" : "S";
  assert.ok(!seasonLetterWarnings(moved).some(w => w.startsWith(`${ahead.id}/${bracket}:`)),
    "one moved letter is evidence of a re-merge and must clear the warning");
});

/* The creator firewall runs BOTH ways. Only the metaNotes→generalCreators direction had a
   test; the takes[]→generalCreators half — the 2026-08-08 HIGH audit fix, which caught
   Dratnos holding live Warrior takes while sitting in generalCreators — had none, so
   deleting it passed the suite. A dual-membership creator is counted twice by projectionFor:
   once in the expert lane (up to ±12 on a prior-only cell) and again as the ±3 meta nudge. */
test("creator firewall: a generalCreators entry may not also hold specialist takes[]", async () => {
  const data = await loadData(ROOT);
  assert.deepEqual(validateData(data).filter(e => e.includes("never both")), [],
    "committed data must already satisfy the firewall");

  // Promote an existing specialist into generalCreators without removing their takes.
  const broken = structuredClone(data);
  const take = broken.creatorTakes.takes.find(t => t.creator && !t.superseded);
  broken.community.generalCreators.push({
    name: take.creator, credential: "test", url: "https://youtube.com/@test",
  });
  const errors = validateData(broken);
  assert.ok(errors.some(e => e.includes(take.creator) && e.includes("never both")),
    "a creator holding both takes[] and a generalCreators entry must be rejected");

  // The other direction still holds: a metaNote author must BE a generalCreators entry.
  const orphan = structuredClone(data);
  orphan.creatorTakes.metaNotes[0].creator = "Nobody In The Registry";
  assert.ok(validateData(orphan).some(e => e.toLowerCase().includes("generalcreators")),
    "a metaNote from an unregistered author must be rejected");
});

/* The tier-set upkeep gate must see CLASS-WIDE set lines, not just spec-named ones (audit
   2026-08-14). specBuildChanges routes "Warrior (class-wide) — …" to every spec of the
   class, so a set bonus revised class-wide reached all three drawers while owing no
   tierSet.asOf upkeep from any of them. Latent when written — the feed carried zero such
   lines — so the fixture synthesises one rather than relying on live data to stay shaped
   this way. */
test("tier-set upkeep gate: a CLASS-WIDE set line obliges every spec of that class", async () => {
  const data = await loadData(ROOT);
  assert.deepEqual(validateData(data).filter(e => e.includes("tierSet.asOf")), [],
    "committed data must already satisfy the upkeep gate");
  // The day after the newest set on file. A fixed date here fails, and holds up a nightly, once a set is dated later.
  const newest = data.specs.map(s => s.tierSet?.asOf ?? "").sort().at(-1);
  const date = new Date(Date.parse(newest) + 86400000).toISOString().slice(0, 10);

  const withClassWide = structuredClone(data);
  withClassWide.ptrBuilds.builds.unshift({
    date, forumPostNumber: 999, kind: "build", realm: "live",
    specsAffected: ["Warrior (class-wide)"],
    highlights: ["Warrior (class-wide) — the Season 2 4-set bonus now also increases Rage generation by 10%."],
  });
  const errors = validateData(withClassWide).filter(e => e.includes("tierSet.asOf"));
  const warriors = ["Arms Warrior", "Fury Warrior", "Protection Warrior"];
  for (const w of warriors) {
    assert.ok(errors.some(e => e.includes(w)), `${w} must owe tierSet upkeep for a class-wide set line`);
  }
  assert.equal(errors.length, warriors.length, "only that class's specs are obliged");

  /* A HERO-TREE line is deliberately NOT class-wide: "Warrior (Colossus)" reaches only the
     specs specsAffected names outright, which is specBuildChanges' documented rule and the
     reason this gate defers to it instead of re-implementing the match. */
  const heroTree = structuredClone(data);
  heroTree.ptrBuilds.builds.unshift({
    date, forumPostNumber: 998, kind: "build", realm: "live",
    specsAffected: ["Warrior (Colossus hero talents)"],
    highlights: ["Warrior (Colossus hero talents) — the 2-set bonus now scales with Demolish."],
  });
  assert.deepEqual(validateData(heroTree).filter(e => e.includes("tierSet.asOf")), [],
    "a hero-tree set line naming no spec must not oblige the whole class");
});

/* The specsAffected<->highlights gate asks about THIS build, not "any entry sharing its
   date" (audit 2026-08-14). Two dates in the committed feed carry multiple entries
   (2026-07-31 three, 2026-07-08 two), so under the old date-match a spec covered by one
   sibling satisfied the gate for the other. Fired on nothing when tightened — 0 specs were
   being credited by a sibling — so this pins the stricter question rather than a fix. */
test("specsAffected coverage gate: a same-date sibling cannot cover for another entry", async () => {
  const data = await loadData(ROOT);
  assert.deepEqual(validateData(data).filter(e => e.includes("specsAffected")), [],
    "committed feed must already satisfy the coverage gate");

  const dates = (data.ptrBuilds.builds ?? []).map(b => b.date);
  assert.ok(dates.length !== new Set(dates).size,
    "fixture premise: the feed must still carry at least one date with multiple entries");

  const shared = dates.find((d, i) => dates.indexOf(d) !== i);
  const masked = structuredClone(data);
  masked.ptrBuilds.builds.unshift({
    date: shared, forumPostNumber: 9001, kind: "build",
    specsAffected: ["Arms Warrior"],                                  // named…
    highlights: ["Fury Warrior Rampage damage increased by 3%."],     // …but never lined
  });
  const errors = validateData(masked).filter(e => e.includes("specsAffected"));
  assert.equal(errors.length, 1, "an entry naming a spec it has no line for must be caught");
  assert.ok(errors[0].includes("Arms Warrior"));

  // Control: the same entry WITH its own line is fine, sibling or not.
  const covered = structuredClone(masked);
  covered.ptrBuilds.builds[0].highlights.push("Arms Warrior Mortal Strike damage increased by 4%.");
  assert.deepEqual(validateData(covered).filter(e => e.includes("specsAffected")), []);
});

/* The sim-tier mixing guard. This is the ONLY gate that targets mixing rather than
   magnitude: check-refresh's value-move guard takes a human ack, so the night that ack is
   supplied for a legitimate wholesale tier adoption is precisely the night a partial merge
   would otherwise pass. Landed 2026-08-15, when bloodmallet had re-simmed 14 of 27 DPS
   specs to MID2 at a mean 1.79x its MID1 values. */
test("sim-tier guard: a partially re-simmed fightProfile pool fails validation", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  const dps = broken.specs.filter(s => s.role === "DPS" && s.fightProfile?.source === "bloodmallet");
  assert.ok(dps.length >= 4, "fixture needs several bloodmallet profiles to mix");
  // Re-sim only some of them, exactly as adopting a partial upstream roster would. The
  // "next" tier is DERIVED from whatever the stored pool holds (MID1 until 2026-09-03, MID2
  // since the wholesale adoption) so this fixture keeps mixing as the seasons roll — a
  // hard-coded "MID2" became a silent no-op the day the pool itself moved to MID2.
  const current = dps[0].fightProfile.tier ?? "MID1";
  const next = current === "MID2" ? "MID1" : "MID2";
  for (const s of dps.slice(0, 2)) s.fightProfile.tier = next;
  const errors = validateData(broken);
  assert.ok(
    errors.some(e => e.includes("mixes 2 sim tiers") && e.includes("bloodmallet")),
    `expected a mixed-tier error, got: ${errors.join(" | ")}`
  );
});

test("sim-tier guard: a WHOLESALE tier adoption passes, and so does the untiered status quo", async () => {
  const data = await loadData(ROOT);
  // Status quo — the committed pool, whatever single tier it carries.
  assert.deepEqual(validateData(structuredClone(data)), []);
  // Wholesale: every bloodmallet profile moves to the new tier together (derived, see above).
  const adopted = structuredClone(data);
  const current = adopted.specs.find(s => s.fightProfile?.source === "bloodmallet")?.fightProfile.tier ?? "MID1";
  const next = current === "MID2" ? "MID1" : "MID2";
  for (const s of adopted.specs) {
    if (s.fightProfile?.source === "bloodmallet") s.fightProfile.tier = next;
  }
  assert.deepEqual(validateData(adopted), []);
});

test("sim-tier guard: apply-metrics carries the chart's own tier through to fightProfile", async () => {
  const src = await readFile(path.join(ROOT, "src/apply-metrics.mjs"), "utf8");
  // The profiles branch must not drop `tier`, or the guard above can never see a mixed pool.
  assert.match(src, /fightProfile\.tier\s*=\s*row\.tier/);
});

/* The season-mixing guard — the rank-pool sibling of the sim-tier guard above. metricRanks
   keys by (role, bracket, name) with no date, so a PARTIAL re-harvest across a season
   boundary would rank old-season values against new-season values in one published list.
   Landed 2026-08-25, when Archon's S2 raid tables came back 26-of-27 (no Fire Mage) and only
   run discipline kept the one S1 leftover out of the S2 pool. */
const beforeSeason = () => new Date(Date.parse(PHASES.liveSince) - 2 * 86400000).toISOString().slice(0, 10);
test("season guard: a rank pool mixing rows across PHASES.liveSince fails validation", async () => {
  const data = await loadData(ROOT);
  const broken = structuredClone(data);
  // Recreate the exact 08-25 hazard: one DPS spec's row left behind on a pre-flip date
  // while the rest of its family is current.
  const dps = broken.specs.filter(s => s.role === "DPS" &&
    (s.metrics ?? []).some(m => m.source === "archon" && m.bracket === "raid" && m.name === "95th pct DPS (Mythic)"));
  assert.ok(dps.length >= 2, "fixture needs a real multi-spec rank pool");
  // Dates on both sides are set from liveSince: right after a season switch every stored row is
  // still on the old side, and the pool would not be mixed.
  dps.forEach((s, i) => { s.metrics.find(m => m.source === "archon" && m.bracket === "raid" && m.name === "95th pct DPS (Mythic)")
    .asOf = i ? PHASES.liveSince : beforeSeason(); });
  const errors = validateData(broken);
  assert.ok(
    errors.some(e => e.includes("mixes seasons") && e.includes("95th pct DPS (Mythic)")),
    `expected a mixed-season pool error, got: ${errors.join(" | ")}`
  );
});

test("season guard: a WHOLESALE hold passes — the whole pool on the old side is honest staleness, not mixing", async () => {
  const data = await loadData(ROOT);
  const held = structuredClone(data);
  for (const s of held.specs) {
    for (const m of s.metrics ?? []) {
      if (m.source === "archon" && m.bracket === "raid" && m.name === "95th pct DPS (Mythic)") m.asOf = beforeSeason();
    }
  }
  // Staleness is check-refresh's beat (--age flags it); validation only refuses the mix.
  assert.ok(!validateData(held).some(e => e.includes("mixes seasons")));
});

/* The partition sibling (2026-09-25): after a reviewed WCL partition switch, a sparse or
   failed cut would otherwise keep its old-partition row inside a new-partition pool. */
async function loadWithLeaderboards() {
  const data = await loadData(ROOT);
  plantLeaderboards(data.specs);
  return data;
}
function leaderboardFamily(specs) {
  const first = specs.flatMap(s => (s.metrics ?? []).filter(m => m.bracket === "raid" && m.sample?.kind === "leaderboard-entries"
    && s.role === "DPS").map(m => m.name))[0];
  return specs.filter(s => s.role === "DPS").map(s => s.metrics.find(m => m.bracket === "raid" && m.name === first)).filter(Boolean);
}
test("partition guard: a rank pool mixing two reviewed WCL partitions fails; a wholesale move passes", async () => {
  const raid = LIVE_LEADERBOARDS.brackets.find(c => c.bracket === "raid");
  raid.reviewedPartitions.push({ id: raid.partition + 1, name: "fixture partition" });
  try {
    const data = await loadWithLeaderboards();
    const mixed = structuredClone(data), rows = leaderboardFamily(mixed.specs);
    rows[0].sample.partition = raid.partition + 1;
    const errors = validateData(mixed);
    assert.ok(errors.some(e => e.includes("mixes WCL partitions") && e.includes(rows[0].name)
      && e.includes(`partition ${raid.partition + 1} x1`)), `expected a mixed-partition pool error, got: ${errors.join(" | ")}`);
    assert.ok(!errors.some(e => e.includes("invalid WCL leaderboard sample provenance")));
    const moved = structuredClone(data);
    for (const m of leaderboardFamily(moved.specs)) m.sample.partition = raid.partition + 1;
    assert.deepEqual(validateData(moved).filter(e => /WCL partitions|WCL leaderboard sample provenance/.test(e)), []);
  } finally { raid.reviewedPartitions.pop(); }
});

test("a malformed first-weeks minimum in the Warcraft Logs recipe fails validation", async () => {
  const data = await loadData(ROOT), saved = LIVE_LEADERBOARDS.firstWeeks;
  try {
    LIVE_LEADERBOARDS.firstWeeks = { until: "2099-01-01", reason: "typo", minRows: { raid: 0, mplus: 0 } };
    assert.ok(validateData(structuredClone(data)).some(e => /^wcl-live\.mjs: firstWeeks\.until 2099-01-01/.test(e)));
  } finally { LIVE_LEADERBOARDS.firstWeeks = saved; }
  assert.ok(!validateData(data).some(e => e.startsWith("wcl-live.mjs:")));
});

test("partition guard: leaderboard provenance comes from the reviewed recipe, and an unreviewed partition fails", async () => {
  const data = await loadWithLeaderboards();
  const cases = [s => { s.partition = 99; }, s => { s.zoneId = 54; }, s => { s.difficulty = 4; }, s => { s.size = 25; }, s => { s.keystoneLevel = 10; }];
  for (const mutate of cases) {
    const broken = structuredClone(data), [row] = leaderboardFamily(broken.specs);
    mutate(row.sample);
    assert.ok(validateData(broken).some(e => e.includes("invalid WCL leaderboard sample provenance")), String(mutate));
  }
  // The other direction: change the RECIPE and leave the rows alone. Restated literals
  // would keep accepting the stored rows; reading LIVE_LEADERBOARDS refuses them.
  const provenance = errors => errors.filter(e => e.includes("invalid WCL leaderboard sample provenance"));
  const [raid, mplus] = LIVE_LEADERBOARDS.brackets;
  for (const [cfg, field, value] of [[raid, "zoneId", 54], [raid, "difficulty", 4], [raid, "size", 25],
    [raid, "reviewedPartitions", [{ id: 99, name: "fixture partition" }]], [mplus, "keystoneLevel", 11]]) {
    const saved = cfg[field]; cfg[field] = value;
    try { assert.ok(provenance(validateData(structuredClone(data))).length > 0, `${cfg.bracket}.${field}`); }
    finally { cfg[field] = saved; }
  }
  // And rows that follow a changed recipe pass: equality with the config, not with a literal.
  const saved = raid.size; raid.size = 25;
  try {
    const followed = structuredClone(data);
    for (const s of followed.specs) for (const m of s.metrics ?? []) if (m.bracket === "raid" && m.sample?.kind === "leaderboard-entries") m.sample.size = 25;
    assert.deepEqual(provenance(validateData(followed)), []);
  } finally { raid.size = saved; }
  assert.deepEqual(provenance(validateData(structuredClone(data))), []);
});

test("leaderboard provenance: a counted zero-amount skip is a positive integer that fits the page beside n", async () => {
  const data = await loadWithLeaderboards();
  const provenance = errors => errors.filter(e => e.includes("invalid WCL leaderboard sample provenance"));
  const counted = structuredClone(data), [row] = leaderboardFamily(counted.specs);
  row.n = 95; row.sample.zeroAmountEntries = 5;
  assert.deepEqual(provenance(validateData(counted)), []);
  for (const [n, zeroes] of [[95, 0], [95, 6], [27, 2.5], [27, "3"], [27, null]]) {
    const broken = structuredClone(data), [bad] = leaderboardFamily(broken.specs);
    bad.n = n; bad.sample.zeroAmountEntries = zeroes;
    assert.ok(provenance(validateData(broken)).length > 0, `n ${n}, zeroAmountEntries ${JSON.stringify(zeroes)}`);
  }
});

test("ptr-builds: realm is required from the cutoff and must be live or ptr", async () => {
  const data = await loadData(ROOT);
  // Kind cannot say where an entry happened: the live "Class Tuning Incoming" posts are
  // kind "build" and the 07-16/07-31 PTR hotfix rounds are kind "hotfix", so the kind
  // default misfiled six entries (2026-09-26). New entries must record realm.
  const errs = entry => {
    const c = structuredClone(data); c.ptrBuilds.builds.unshift(entry);
    return validateData(c, { fullRoster: true });
  };
  // Fixtures sit AT the cutoff and the day before it, derived from the one constant, so
  // moving the landing date is a one-line change in validate.mjs.
  const dayBefore = new Date(Date.parse(`${BUILD_REALM_REQUIRED_FROM}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const hotfix = {
    date: BUILD_REALM_REQUIRED_FROM, kind: "hotfix", label: "x",
    wowheadUrl: "https://www.wowhead.com/news=1",
    specsAffected: ["Shaman (class-wide)"],
    highlights: ["Shaman (class-wide) something happened."]
  };
  const realmErr = e => e.includes("must record realm");
  // missing on or after the cutoff: fails, and names why the kind cannot stand in
  const missing = errs(hotfix);
  assert.ok(missing.some(realmErr), "a hotfix dated at the cutoff without realm must fail");
  assert.ok(missing.some(e => realmErr(e) && e.includes("kind cannot say")));
  // recorded: passes, for either realm (a PTR entry also names its patch — next test)
  assert.deepEqual(errs({ ...hotfix, realm: "live" }), []);
  assert.deepEqual(errs({ ...hotfix, realm: "ptr", patch: PHASES.livePatch?.label ?? PHASES.liveLabel }), []);
  // an unknown value fails rather than defaulting
  assert.ok(errs({ ...hotfix, realm: "beta" }).some(e => e.includes('unknown realm "beta"')));
  assert.ok(errs({ ...hotfix, date: "2026-07-31", realm: "Live" }).some(e => e.includes('unknown realm "Live"')));
  // before the cutoff the kind default still stands, so history is not rewritten
  assert.ok(!errs({ ...hotfix, date: dayBefore }).some(realmErr));
  // the real feed carries realm on every entry that needs one
  assert.ok(!validateData(data).some(realmErr));
});

/* The feed tests that set a SYNTHETIC PTR cycle plant one entry in a copy of the real feed
   and judge it under that cycle, whose patch they derive from the live one. While a real
   cycle is open the feed also carries that cycle's own PTR entries (patch "12.2" from the
   Eclipse open), which can be newer than the synthetic cycle's patch and then fail its
   ceiling, so a test expecting no errors goes red on the first real entry. That is what
   held Eclipse posts 1 and 6 out of the 2026-12-05 nightly: it wrote them, validation
   passed, and these tests would have failed its publish gate. The backdrop therefore drops
   every entry newer than the live patch; the real feed itself is still validated in full
   by `npm run validate` and the realm test above. */
const livePatchLabel = () => PHASES.livePatch?.label ?? PHASES.liveLabel;
const feedBackdrop = builds => builds.filter(b =>
  !(typeof b.patch === "string" && comparePatchVersions(b.patch, livePatchLabel()) > 0));
/* Dropping entries can leave the fixture's feed ending before the real known-bugs
   `checkedThrough`, the date of the newest feed entry the open bugs were compared with: on
   2026-12-08 that entry was Eclipse post 8, which the backdrop drops, so four tests here
   went red on "checkedThrough … after the newest patch-feed entry" and the nightly could
   not record the check. The receipt belongs to the real feed, so the fixture lowers it to
   its own newest entry. It is only ever lowered, and only in this fixture: the rule itself
   is tested on the unfiltered feed in the known-bugs test below. */
const newestFeedDate = builds => builds.map(b => b?.date).filter(d => typeof d === "string").sort().at(-1) ?? null;
const feedFixture = (data, entry) => {
  const c = structuredClone(data);
  c.ptrBuilds.builds = [entry, ...feedBackdrop(c.ptrBuilds.builds)];
  const newest = newestFeedDate(c.ptrBuilds.builds);
  const through = c.knownBugs?.checkedThrough;
  if (typeof through === "string" && /^\d{4}-\d{2}-\d{2}$/.test(through) && newest !== null && through > newest) c.knownBugs.checkedThrough = newest;
  return c;
};
const plantInFeed = (data, entry) => validateData(feedFixture(data, entry), { fullRoster: true });

test("ptr-builds: the synthetic-cycle backdrop drops an open cycle's entries and nothing else", async () => {
  /* Guards the helper itself, with a real-shaped cycle entry planted in the feed (patch one
     minor above the live patch, as "12.2" sits above 12.1.7). */
  const data = await loadData(ROOT);
  const live = livePatchLabel();
  const [major, minor] = live.split(".").map(Number);
  const cycleEntry = {
    date: BUILD_REALM_REQUIRED_FROM, kind: "build", realm: "ptr", patch: `${major}.${minor + 1}`, label: "x",
    forumPostNumber: 1, forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1",
    specsAffected: ["Shaman (class-wide)"], highlights: ["Shaman (class-wide) something happened."]
  };
  const withCycle = structuredClone(data);
  withCycle.ptrBuilds.builds.unshift(cycleEntry);
  const kept = feedBackdrop(withCycle.ptrBuilds.builds);
  assert.ok(!kept.includes(withCycle.ptrBuilds.builds[0]), "the cycle entry leaves the backdrop");
  assert.deepEqual(kept, feedBackdrop(data.ptrBuilds.builds), "nothing else differs from the real feed's backdrop");
  assert.ok(kept.every(b => typeof b.patch !== "string" || comparePatchVersions(b.patch, live) <= 0),
    "every entry kept is at or below the live patch");
  assert.ok(withCycle.ptrBuilds.builds.filter(b => !kept.includes(b))
    .every(b => comparePatchVersions(b.patch, live) > 0), "every entry dropped is newer than it");
  const hadPtr = PHASES.ptr;
  try {
    // Under a synthetic cycle the old clone reds on the cycle entry; the backdrop does not.
    PHASES.ptr = { marker: `${live}.9 PTR`, label: `${live}.9 PTR` };
    const planted = { ...cycleEntry, patch: `${live}.9` };
    const plain = structuredClone(withCycle);
    plain.ptrBuilds.builds.unshift(planted);
    assert.ok(validateData(plain, { fullRoster: true }).some(e => e.includes(`newer than the open PTR cycle's patch "${live}.9"`)),
      "without the backdrop a real cycle entry fails the synthetic ceiling");
    assert.deepEqual(plantInFeed(withCycle, planted), []);
    // the planted entry itself is always judged, whatever its patch
    PHASES.ptr = null;
    assert.ok(plantInFeed(withCycle, planted).some(e => e.includes("only while a PTR cycle is open")),
      "the entry under test is never filtered out");
  } finally {
    PHASES.ptr = hadPtr;
  }
});

test("ptr-builds: the synthetic-cycle fixture lowers a known-bugs check the backdrop outran, and never raises one", async () => {
  /* The open bugs are compared with the cycle's own entries, which the backdrop drops, so
     the real `checkedThrough` can be newer than anything the fixture keeps. */
  const data = await loadData(ROOT);
  const live = livePatchLabel();
  const [major, minor] = live.split(".").map(Number);
  const hadPtr = PHASES.ptr;
  try {
    PHASES.ptr = { marker: `${live}.9 PTR`, label: `${live}.9 PTR` };
    const planted = {
      date: BUILD_REALM_REQUIRED_FROM, kind: "build", realm: "ptr", patch: `${live}.9`, label: "x",
      forumPostNumber: 1, forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1",
      specsAffected: ["Shaman (class-wide)"], highlights: ["Shaman (class-wide) something happened."]
    };
    const cycleDate = "2099-01-01";
    const withCycle = structuredClone(data);
    withCycle.ptrBuilds.builds.unshift({ ...planted, date: cycleDate, patch: `${major}.${minor + 1}` });
    withCycle.knownBugs ??= { bugs: [] };
    withCycle.knownBugs.checkedThrough = cycleDate;
    const backdropNewest = newestFeedDate([planted, ...feedBackdrop(withCycle.ptrBuilds.builds)]);
    assert.ok(backdropNewest < cycleDate, "the backdrop ends before the check");
    const fixture = feedFixture(withCycle, planted);
    assert.equal(fixture.knownBugs.checkedThrough, backdropNewest, "lowered to the fixture's newest entry");
    assert.equal(withCycle.knownBugs.checkedThrough, cycleDate, "the data passed in is not touched");
    assert.deepEqual(plantInFeed(withCycle, planted), []);
    // the same feed WITHOUT the fixture's adjustment still fails the real rule
    const unclamped = feedFixture(withCycle, planted);
    unclamped.knownBugs.checkedThrough = cycleDate;
    assert.ok(validateData(unclamped, { fullRoster: true }).some(e => e.includes(`checkedThrough ${cycleDate} is after the newest patch-feed entry (${backdropNewest})`)),
      "validation itself is unchanged");
    // an older check is left where it is
    const behind = structuredClone(withCycle);
    behind.knownBugs.checkedThrough = "2026-06-18";
    assert.equal(feedFixture(behind, planted).knownBugs.checkedThrough, "2026-06-18");
    // and so is anything that is not a date: the fixture never repairs a malformed value
    const malformed = structuredClone(withCycle);
    malformed.knownBugs.checkedThrough = "Dec 7";
    assert.ok(plantInFeed(malformed, planted).some(e => e.includes("checkedThrough must be YYYY-MM-DD")));
  } finally {
    PHASES.ptr = hadPtr;
  }
});

test("ptr-builds: a PTR entry from the cutoff names its patch, so early notes cannot pass as a PTR build", async () => {
  const data = await loadData(ROOT);
  const errs = entry => plantInFeed(data, entry);
  const live = PHASES.livePatch?.label ?? PHASES.liveLabel;
  const dayBefore = new Date(Date.parse(`${BUILD_REALM_REQUIRED_FROM}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  // The shape a PTR build is logged in (no `patch`), carrying a tuning line that votes in
  // the outlook tally — the review probe that found this validated it with 0 errors.
  const early = {
    date: BUILD_REALM_REQUIRED_FROM, kind: "build", realm: "ptr", label: "consolidated notes for the next patch",
    forumPostNumber: 1, forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1",
    specsAffected: ["Protection Warrior"], highlights: ["Protection Warrior Shield Slam damage increased by 30%."]
  };
  const patchErr = e => e.includes('is realm "ptr" and must record patch');
  const hadPtr = PHASES.ptr;
  PHASES.ptr = null;
  try {
    assert.ok(errs(early).some(patchErr), "a PTR build without patch must fail from the cutoff");
    // naming the next patch reds on the ceiling instead (no PTR cycle is open)
    const named = errs({ ...early, patch: `${live}.9` });
    assert.ok(!named.some(patchErr) && named.some(e => e.includes("only while a PTR cycle is open")), named.join("\n"));
    // a PTR hotfix is held to the same rule
    const { forumPostNumber, forumUrl, ...rest } = early;
    assert.ok(errs({ ...rest, kind: "hotfix", wowheadUrl: "https://www.wowhead.com/news=1" }).some(patchErr));
    // live entries and entries before the cutoff are not asked for a patch
    assert.ok(!errs({ ...early, realm: "live" }).some(patchErr));
    assert.ok(!errs({ ...early, date: dayBefore }).some(patchErr));
    // during an open cycle a PTR entry names the patch under test and passes (an open
    // cycle's label carries " PTR"; the dotted label is the launched shape)
    PHASES.ptr = { marker: `${live}.9 PTR`, label: `${live}.9 PTR` };
    assert.deepEqual(errs({ ...early, patch: `${live}.9` }), []);
    assert.ok(errs(early).some(patchErr), "an open cycle does not waive the patch");
  } finally {
    PHASES.ptr = hadPtr;
  }
});

/* The two tests below move the live patch themselves. From a patch's launch to the season
   switch the cycle's own label ("12.2") is the displayed patch and would speak over that, so
   the cycle reads as still on the PTR while they run (2026-12-21). */
const cycleOnPtr = t => {
  const had = PHASES.ptr;
  if (!had) return;
  PHASES.ptr = { ...had, label: had.marker };
  t.after(() => { PHASES.ptr = had; });
};

test("ptr-builds: patch-notes must record a patch no newer than the displayed live patch", async t => {
  cycleOnPtr(t);
  const data = await loadData(ROOT);
  const errs = entry => {
    const c = structuredClone(data); c.ptrBuilds.builds.unshift(entry);
    return validateData(c, { fullRoster: true });
  };
  const notes = {
    date: "2026-08-06", kind: "patch-notes", label: "x",
    forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1",
    specsAffected: ["Shaman (class-wide)"],
    highlights: ["Shaman (class-wide) something happened."]
  };
  const live = PHASES.livePatch?.label ?? PHASES.liveLabel;
  // each patch's notes render as their own "Shipped in {patch}" block, so patch is required
  assert.ok(errs(notes).some(e => e.includes("must record patch")));
  assert.deepEqual(errs({ ...notes, patch: live }), []);
  // not a dotted version: fails on any entry kind
  assert.ok(errs({ ...notes, patch: "Patch 12.1" }).some(e => e.includes("must be a dotted version")));
  assert.ok(errs({ ...notes, patch: 12.1 }).some(e => e.includes("must be a dotted version")));
  // newer than the displayed live patch: consolidated notes posted before launch belong in
  // the run report, not the feed
  const newer = `${live}.9`;
  const early = errs({ ...notes, patch: newer });
  assert.ok(early.some(e => e.includes(`"${newer}" is newer than the displayed live patch "${live}"`)), early.join("\n"));
  assert.ok(early.some(e => e.includes("run report")));
  // a set livePatch display label (12.1.5 since its launch) moves the ceiling
  const had = Object.prototype.hasOwnProperty.call(PHASES, "livePatch"), before = PHASES.livePatch;
  PHASES.livePatch = { label: newer };
  try {
    assert.deepEqual(errs({ ...notes, patch: newer }), []);
    assert.ok(errs({ ...notes, patch: `${newer}.1` }).some(e => e.includes("is newer than the displayed live patch")));
  } finally {
    if (had) PHASES.livePatch = before; else delete PHASES.livePatch;
  }
  // the real feed's launch notes carry their patch
  assert.ok(data.ptrBuilds.builds.filter(b => b.kind === "patch-notes").every(b => typeof b.patch === "string"));
});

test("ptr-builds: patch notes are live, one spelling per patch, and the patch ceiling binds every kind", async t => {
  cycleOnPtr(t);
  const data = await loadData(ROOT);
  const errs = entry => plantInFeed(data, entry);
  const base = { date: BUILD_REALM_REQUIRED_FROM, label: "x", specsAffected: ["Shaman (class-wide)"], highlights: ["Shaman (class-wide) something happened."] };
  const notes = { ...base, kind: "patch-notes", forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1" };
  const live = PHASES.livePatch?.label ?? PHASES.liveLabel;
  const newer = `${live}.9`;
  const dayBefore = new Date(Date.parse(`${BUILD_REALM_REQUIRED_FROM}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  // Patch notes are the SHIPPED notes: the drawer renders them as "Shipped in", so a ptr
  // realm on one is a contradiction. From the cutoff their realm must be RECORDED as
  // "live"; only an entry dated before it may omit the realm (the kind default reads live).
  const ptrRealm = errs({ ...notes, realm: "ptr", patch: live });
  assert.ok(ptrRealm.some(e => e.includes('carries realm "ptr"')));
  assert.ok(!ptrRealm.some(e => e.includes("(or omitted)")), "omitting the realm is not an option from the cutoff");
  // patch notes' patch rule is their own (every date); the PTR-entry patch rule never fires on them
  const ptrRealmNoPatch = errs({ ...notes, realm: "ptr" });
  assert.ok(ptrRealmNoPatch.some(e => e.includes("patch-notes") && e.includes("must record patch")), ptrRealmNoPatch.join("\n"));
  assert.ok(!ptrRealmNoPatch.some(e => e.includes('is realm "ptr" and must record patch')), ptrRealmNoPatch.join("\n"));
  assert.deepEqual(errs({ ...notes, realm: "live", patch: live }), []);
  const omitted = errs({ ...notes, patch: live });
  assert.ok(omitted.some(e => e.includes('must record realm "live"')), omitted.join("\n"));
  assert.ok(!omitted.some(e => e.includes("kind cannot say")), "for patch notes the kind DOES say the realm");
  assert.deepEqual(errs({ ...notes, date: dayBefore, patch: live }), []);
  // One spelling per patch: "12.1" and "12.1.0" compare equal but would render as two blocks.
  const trailing = errs({ ...notes, realm: "live", patch: `${live}.0` });
  assert.ok(trailing.some(e => e.includes(`must be written "${live}"`)), trailing.join("\n"));
  assert.ok(errs({ ...notes, realm: "live", patch: "12.01" }).some(e => e.includes('must be written "12.1"')));
  // "12.0" is a minor version, not a trailing zero — valid spelling (and not newer than live).
  assert.ok(!errs({ ...notes, realm: "live", patch: "12.0" }).some(e => e.includes("must be written")));
  // The ceiling binds every kind. A live entry cannot belong to a patch that is not live yet…
  const build = { ...base, kind: "build", forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1" };
  const hotfix = { ...base, kind: "hotfix", wowheadUrl: "https://www.wowhead.com/news=1" };
  assert.ok(errs({ ...build, realm: "live", patch: newer }).some(e => e.includes("a live entry cannot belong")));
  assert.ok(errs({ ...hotfix, realm: "live", patch: newer }).some(e => e.includes("a live entry cannot belong")));
  assert.deepEqual(errs({ ...hotfix, realm: "live", patch: live }), []);
  // …and a PTR entry may name the upcoming patch only while a PTR cycle is open. Logging
  // early consolidated notes as a PTR "build" therefore reds exactly like logging them as
  // patch notes would.
  const hadPtr = PHASES.ptr;
  PHASES.ptr = null;
  try {
    assert.ok(errs({ ...build, realm: "ptr", patch: newer }).some(e => e.includes("only while a PTR cycle is open")));
    // An OPEN cycle's label carries " PTR" (the stamp reads "PTR:"). This fixture used the
    // dotted label until 2026-09-26, but a dotted label is the LAUNCHED shape (the stamp
    // reads "Live:"), which is how it hid the raw-label ceiling bug; see the next test.
    PHASES.ptr = { marker: `${newer} PTR`, label: `${newer} PTR` };
    assert.deepEqual(errs({ ...build, realm: "ptr", patch: newer }), []);
    assert.ok(errs({ ...build, realm: "ptr", patch: `${newer}.1` }).some(e => e.includes(`newer than the open PTR cycle's patch "${newer}"`)));
    // an open cycle never lifts the ceiling for live entries or patch notes
    assert.ok(errs({ ...build, realm: "live", patch: newer }).some(e => e.includes("a live entry cannot belong")));
    assert.ok(errs({ ...notes, patch: newer }).some(e => e.includes("is newer than the displayed live patch")));
  } finally {
    PHASES.ptr = hadPtr;
  }
});

test("ptr-builds: an open cycle's ceiling is its label with the trailing \" PTR\" stripped", async () => {
  /* The project's convention while a patch is on the PTR is a label that CARRIES " PTR":
     build.mjs's "Live:"/"PTR:" stamp keys on exactly that, the build and render fixtures
     use { marker: "12.2 PTR", label: "12.2 PTR" }, and the 12.1 cycle ran with label
     "12.1 PTR" until launch. The first draft of the ceiling tested the raw label, which
     matched no dotted version, so every PTR entry of an open cycle was refused with an
     error saying no cycle was open. The cycle's patch is derived from the live one, so
     this holds after later flips. It plants into the backdrop too: it happens to match the
     12.2 cycle today, but a real cycle two minors ahead would fail its ceiling. */
  const data = await loadData(ROOT);
  const errs = entry => plantInFeed(data, entry);
  const live = PHASES.livePatch?.label ?? PHASES.liveLabel;
  const [major, minor] = live.split(".").map(Number);
  const next = `${major}.${minor + 1}`;
  const build = {
    date: BUILD_REALM_REQUIRED_FROM, kind: "build", realm: "ptr", label: "x",
    forumPostNumber: 1, forumUrl: "https://us.forums.blizzard.com/en/wow/t/x/1",
    specsAffected: ["Shaman (class-wide)"], highlights: ["Shaman (class-wide) something happened."]
  };
  const { forumPostNumber, forumUrl, ...rest } = build;
  const hotfix = { ...rest, kind: "hotfix", wowheadUrl: "https://www.wowhead.com/news=1" };
  const saysNoCycle = e => e.includes("no PTR cycle is open") || e.includes("only while a PTR cycle is open");
  const hadPtr = PHASES.ptr;
  try {
    PHASES.ptr = { marker: `${next} PTR`, label: `${next} PTR` };
    assert.deepEqual(errs({ ...build, patch: next }), [], "a PTR build naming the cycle's patch passes");
    assert.deepEqual(errs({ ...hotfix, patch: next }), [], "so does a PTR hotfix");
    const over = errs({ ...build, patch: `${next}.5` });
    assert.ok(over.some(e => e.includes(`newer than the open PTR cycle's patch "${next}"`)), over.join("\n"));
    assert.ok(!over.some(saysNoCycle), "a cycle IS open, so the error must not say otherwise");
    assert.ok(errs(build).some(e => e.includes('is realm "ptr" and must record patch')), "no patch still fails");
    // the open cycle does not lift the ceiling for a live entry or patch notes
    assert.ok(errs({ ...build, realm: "live", patch: next }).some(e => e.includes("a live entry cannot belong")));
    const notes = { ...rest, kind: "patch-notes", realm: "live", forumUrl, patch: next };
    assert.ok(errs(notes).some(e => e.includes("is newer than the displayed live patch")));
    // the live-entry error points at realm "ptr" only when that would pass: material newer
    // than the cycle's patch belongs in the run report, not the PTR lane
    const liveNext = errs({ ...build, realm: "live", patch: next });
    assert.ok(liveNext.some(e => e.includes(`logged with realm "ptr"`)), liveNext.join("\n"));
    const liveBeyond = errs({ ...build, realm: "live", patch: `${next}.5` });
    assert.ok(liveBeyond.some(e => e.includes("a live entry cannot belong") && e.includes("run report")), liveBeyond.join("\n"));
    assert.ok(!liveBeyond.some(e => e.includes(`logged with realm "ptr"`)), "following the hint would fail again");
    // an entry that has not recorded its realm gets the realm error, not a ceiling error
    // asserting a realm the entry does not state
    const { realm: _r, ...noRealm } = build;
    const unrecorded = errs({ ...noRealm, patch: `${next}.5` });
    assert.ok(unrecorded.some(e => e.includes("must record realm")), unrecorded.join("\n"));
    assert.ok(!unrecorded.some(e => e.includes("is newer than")), unrecorded.join("\n"));
    // …and the same for a realm outside the vocabulary, which is neither lane
    const unknownRealm = errs({ ...build, realm: "beta", patch: `${next}.5` });
    assert.ok(unknownRealm.some(e => e.includes('unknown realm "beta"')), unknownRealm.join("\n"));
    assert.ok(!unknownRealm.some(e => e.includes("is newer than")), unknownRealm.join("\n"));
    // the spelling rule does not depend on the realm, so both errors arrive in one pass
    const unrecordedSpelling = errs({ ...noRealm, patch: `${next}.0` });
    assert.ok(unrecordedSpelling.some(e => e.includes("must record realm")), unrecordedSpelling.join("\n"));
    assert.ok(unrecordedSpelling.some(e => e.includes(`must be written "${next}"`)), unrecordedSpelling.join("\n"));
    // The dotted label is the LAUNCHED shape — 24532b5 ran label "12.1" for the seven days
    // between 12.1's launch and the season flip, and the stamp reads "Live: 12.1" then. The
    // PTR lane keeps the same ceiling, and the displayed live patch IS that label, so live
    // tuning and the launched patch's notes name it without error.
    PHASES.ptr = { marker: `${next} PTR`, label: next };
    assert.deepEqual(errs({ ...build, patch: next }), []);
    assert.ok(errs({ ...build, patch: `${next}.5` }).some(e => e.includes(`newer than the open PTR cycle's patch "${next}"`)));
    assert.deepEqual(errs({ ...hotfix, realm: "live", patch: next }), [], "live tuning for the launched patch");
    assert.deepEqual(errs(notes), [], "the launched patch's notes");
    const launchedBeyond = errs({ ...hotfix, realm: "live", patch: `${next}.5` });
    assert.ok(launchedBeyond.some(e => e.includes(`displayed live patch "${next}"`) && e.includes("run report")), launchedBeyond.join("\n"));
    // a cycle whose label names no version is uncheckable — never reported as no cycle
    PHASES.ptr = { marker: "Next PTR", label: "Next PTR" };
    const garbled = errs({ ...build, patch: next });
    assert.ok(garbled.some(e => e.includes("a PTR cycle is open, but its label")), garbled.join("\n"));
    assert.ok(!garbled.some(saysNoCycle));
    // …and a live entry is never told to log under an unreadable cycle's empty patch name
    const garbledLive = errs({ ...build, realm: "live", patch: next });
    assert.ok(!garbledLive.some(e => e.includes(`patch ""`)), garbledLive.join("\n"));
  } finally {
    PHASES.ptr = hadPtr;
  }
});

/* Discord takes and the server mark (owner decision 2026-12-06). A take may cite a class-
   Discord post by sourceLabel instead of a url, but only from an author whose registry
   entry records the role the server marks them with. */
test("a Discord take needs a server-marked author, a Discord sourceLabel and no url", async () => {
  const data = await loadData(ROOT);
  const take = {
    class: "Priest", spec: "Discipline", creator: "Clandon", date: "2026-12-05", sentiment: "mixed",
    patchContext: "12.2 PTR — test fixture", via: "discord",
    sourceLabel: "Clandon (Warcraft Priests #disc-questions) — Discord", claim: "Fixture claim.", superseded: false,
  };
  const clandon = () => data.community.classes.find(c => c.class === "Priest").creators.find(c => c.name === "Clandon");
  clandon().discordMark = { server: "Warcraft Priests", role: "Disc Team", verifiedDate: "2026-12-06" };
  data.creatorTakes.takes.push(take);
  assert.deepEqual(validateData(data), [], "a marked author's Discord take is valid");

  const run = mutate => { const d = structuredClone(data); mutate(d, d.creatorTakes.takes.at(-1)); return validateData(d); };
  assert.ok(run((d) => { delete d.community.classes.find(c => c.class === "Priest").creators.find(c => c.name === "Clandon").discordMark; })
    .some(e => e.includes("has no discordMark")), "an unmarked author may not hold a Discord take");
  assert.ok(run((d, t) => { t.url = "https://www.youtube.com/watch?v=x"; }).some(e => e.includes("carries a url")));
  assert.ok(run((d, t) => { t.sourceLabel = "Clandon in Warcraft Priests"; }).some(e => e.includes('needs sourceLabel "<Who>')));
  assert.ok(run((d, t) => { t.via = "slack"; }).some(e => e.includes('via "slack" invalid')));
  assert.ok(run((d, t) => { delete t.via; }).some(e => e.includes("has a sourceLabel but no via")));
});

test("an opinion may carry our bookkeeping as text, in both lists (2026-12-25)", async () => {
  const data = await loadData(ROOT);
  for (const lane of ["takes", "metaNotes"]) {
    const entry = data.creatorTakes[lane].at(-1), errs = value => { entry.bookkeeping = value; return validateData(data); };
    assert.deepEqual(errs("Supersedes the 2026-12-01 read."), [], lane);
    for (const bad of ["", " ", 7, null, ["x"]]) assert.ok(errs(bad).some(e => e.includes("bookkeeping must be text")), `${lane} ${JSON.stringify(bad)}`);
    delete entry.bookkeeping;
  }
});

test("a discordMark names one of the class's servers, a role and a date", async () => {
  const data = await loadData(ROOT);
  const entry = data.community.classes.find(c => c.class === "Paladin");
  const mark = { server: "Hammer of Wrath", role: "Holy Staff", verifiedDate: "2026-12-06" };
  entry.creators.push({ name: "Fixture Expert", credential: "fixture", specs: ["Holy"], transcribable: false, discordMark: { ...mark }, verifiedDate: "2026-12-06" });
  assert.deepEqual(validateData(data), [], "a Discord-only expert needs no url");
  const run = mutate => { const d = structuredClone(data); mutate(d.community.classes.find(c => c.class === "Paladin").creators.at(-1)); return validateData(d); };
  assert.ok(run(c => { c.discordMark.server = "Skyhold"; }).some(e => e.includes("is not one of this class's registered servers")));
  assert.ok(run(c => { c.discordMark.role = " "; }).some(e => e.includes("needs the role name")));
  assert.ok(run(c => { delete c.discordMark.verifiedDate; }).some(e => e.includes("discordMark needs a verifiedDate")));
  assert.ok(run(c => { c.discordMark.channel = "x"; }).some(e => e.includes('unknown field "channel"')));
  assert.ok(run(c => { delete c.transcribable; }).some(e => e.includes("must be transcribable: false")));
  assert.ok(run(c => { delete c.discordMark; }).some(e => e.includes("creator needs name + url")), "without a mark the url is required again");
});

/* The spec cards print these fields as they stand (audit 2026-12-25). */
test("a working note in a printed creator field is refused, and passes in an unprinted one", async () => {
  const data = await loadData(ROOT), good = "Raid tank and guide writer";
  const notes = ["Blood scope added by Riley 2026-08-13", "scope added later", "RAID SCOPE ONLY", "owner-confirmed 2026-07-31", "takes scoped to tank specs", "logging M+ would double-count them", "listed in sources.json", "REGISTRY GAP CLOSED", "code rather than a distillable take", "no transcript lane exists"];
  // One creator for each note, all in one run: which of them are refused?
  const refused = (fieldsOf, general) => {
    const d = structuredClone(data), list = general ? d.community.generalCreators : d.community.classes.find(c => c.class === "Paladin").creators;
    notes.forEach((note, i) => list.push({ name: `Fixture ${i}`, credential: good, url: "https://www.youtube.com/@fixture", transcribable: false, ...fieldsOf(note) }));
    return validateData(d).filter(e => e.includes("prints the working note")).map(e => notes[/"Fixture (\d+)"/.exec(e)?.[1]]);
  };
  assert.deepEqual(refused(note => ({ scopeNote: note, laneNote: note })), []);
  for (const [fieldsOf, general] of [[note => ({ credential: `${good}. ${note}` })], [note => ({ latest: note })],
    [note => ({ discordMark: { server: "Hammer of Wrath", role: note, verifiedDate: "2026-12-06" } })],
    [note => ({ credential: `${good}. ${note}` }), true], [note => ({ latest: note }), true]]) assert.deepEqual(refused(fieldsOf, general), notes);
  // The page stops at "— distilled", and the nightly has no other field for what stands behind it.
  assert.deepEqual(refused(note => ({ latest: `A video (2026-12-26) — distilled 2026-12-26: ${note}` })), []);
});

/* A spoken tier (owner decision 2026-12-25): the word follows the place in the creator's own list. */
test("listThird cuts a list of any size in thirds", () => {
  const cut = of => Array.from({ length: of }, (_, i) => listThird({ place: i + 1, of }));
  const thirds = (top, middle, bottom) => [...Array(top).fill(1), ...Array(middle).fill(0), ...Array(bottom).fill(-1)];
  assert.deepEqual(cut(27), thirds(9, 9, 9));
  assert.deepEqual(cut(7), thirds(2, 3, 2));
  assert.deepEqual(cut(6), thirds(2, 2, 2));
  assert.deepEqual([listThird({ place: 2.5, of: 6 }), listThird({ place: 4.5, of: 6 })], [0, 0], "exactly a third from either end is the middle");
});

test("a read whose word contradicts its listPlace is refused, for takes and general notes alike", async () => {
  const data = await loadData(ROOT);
  const clandon = data.community.classes.find(c => c.class === "Priest").creators.find(c => c.name === "Clandon"), general = data.community.generalCreators[0];
  assert.ok(clandon && general);
  const shared = { class: "Priest", spec: "Discipline", date: "2026-12-05", bracket: "raid", patchContext: "12.2 PTR — test fixture", url: "https://youtu.be/fixture0001?t=1", superseded: false };
  const errs = (listPlace, sentiment, lane = "takes") => {
    const d = structuredClone(data);
    d.creatorTakes[lane].push(lane === "takes" ? { ...shared, creator: "Clandon", claim: "Fixture.", sentiment, listPlace } : { ...shared, creator: general.name, note: "Fixture.", sentiment, listPlace });
    return validateData(d).filter(e => e.includes("listPlace")).join("\n");
  };
  assert.deepEqual([errs({ place: 1, of: 7 }, "buff"), errs({ place: 4, of: 7 }, "neutral"), errs({ place: 6.5, of: 7 }, "nerf")], ["", "", ""]);
  assert.deepEqual([errs({ place: 1, of: 7 }, "positive", "metaNotes"), errs({ place: 7, of: 7 }, "negative", "metaNotes")], ["", ""]);
  assert.match(errs({ place: 4, of: 7 }, "buff"), /is 4 of 7, which reads "neutral", not "buff"/);
  assert.match(errs({ place: 1, of: 7 }, "mixed"), /reads "buff", not "mixed"/);
  assert.match(errs({ place: 7, of: 7 }, "positive", "metaNotes"), /reads "negative", not "positive"/);
  assert.match(errs({ place: 1, of: 3 }, "buff"), /ranks 3 of the 7 Healer specs/);
  assert.equal(errs({ place: 1, of: 4 }, "buff"), "", "half of seven is four");
  for (const bad of [{ place: 0, of: 7 }, { place: 8, of: 7 }, { place: 1.25, of: 7 }, { place: "1", of: 7 }, { place: 1 }]) assert.match(errs(bad, "buff"), /must be \{ "place"/, JSON.stringify(bad));
});

/* Known bugs (owner decision 2026-12-06): display only, but every entry is dated and
   sourced at both ends, and validation is the only thing that keeps it so. */
test("known bugs are dated, sourced, placed and closed with a citation", async () => {
  const data = await loadData(ROOT);
  const base = { id: "fixture-bug", class: "Paladin", spec: "Holy", realm: "ptr", patch: "12.2", title: "Fixture bug",
    reported: "2026-12-04", sourceLabel: "Clarius (Hammer of Wrath #holy-announcements) — Discord", status: "open" };
  data.knownBugs = { bugs: [{ ...base }] };
  assert.deepEqual(validateData(data), []);
  const fixed = { status: "fixed", fixed: "2026-12-05", fixedSource: "https://www.wowhead.com/news/fixture" };
  const run = patch => { const d = structuredClone(data); Object.assign(d.knownBugs.bugs[0], patch); for (const [k, v] of Object.entries(patch)) if (v === undefined) delete d.knownBugs.bugs[0][k]; return validateData(d); };
  assert.deepEqual(run(fixed), [], "a fixed bug with its date and announcing post is valid");
  assert.ok(run({ class: "Bard" }).some(e => e.includes('class "Bard" is not a roster class')));
  assert.ok(run({ spec: "Frost" }).some(e => e.includes('spec "Frost" is not a Paladin spec')));
  assert.deepEqual(run({ spec: undefined }), [], "a class-wide bug omits spec");
  assert.ok(run({ realm: "beta" }).some(e => e.includes('realm "beta" invalid')));
  assert.ok(run({ patch: "12.2.x" }).some(e => e.includes("patch must be a dotted version")));
  assert.ok(run({ reported: undefined }).some(e => e.includes("needs a reported date")));
  assert.ok(run({ source: "https://www.wowhead.com/news/x" }).some(e => e.includes("needs exactly one of source")));
  assert.ok(run({ sourceLabel: undefined, source: "https://evil.example.com/x" }).some(e => e.includes('host "evil.example.com"')));
  assert.ok(run({ status: "fixed" }).some(e => e.includes("is fixed and needs fixed")));
  assert.ok(run({ ...fixed, fixed: "2026-12-01" }).some(e => e.includes("is before reported")));
  assert.ok(run({ ...fixed, fixedSource: "https://evil.example.com/x" }).some(e => e.includes("fixedSource host")));
  assert.ok(run({ fixed: "2026-12-05" }).some(e => e.includes("is open but carries fixed")));
  assert.ok(run({ severity: "high" }).some(e => e.includes('unknown field "severity"')));
  const dup = structuredClone(data); dup.knownBugs.bugs.push({ ...base });
  assert.ok(validateData(dup).some(e => e.includes('duplicate bug id "fixture-bug"')));
  /* checkedThrough (2026-12-08): ptr-watch's receipt. A real date, never ahead of the feed. */
  const newestEntry = data.ptrBuilds.builds.map(b => b.date).sort().at(-1);
  const checked = through => { const d = structuredClone(data); d.knownBugs.checkedThrough = through; return validateData(d); };
  assert.deepEqual(checked(newestEntry), [], "compared through the newest feed entry");
  assert.deepEqual(checked("2026-06-18"), [], "an older check is behind, not invalid: the digest reports it");
  assert.ok(checked("Dec 7").some(e => e.includes("checkedThrough must be YYYY-MM-DD")));
  const dayAfter = new Date(Date.parse(`${newestEntry}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  assert.ok(checked(dayAfter).some(e => e.includes("checkedThrough") && (e.includes("is after the newest patch-feed entry") || e.includes("future-dated"))),
    "a check cannot be dated after the newest entry it could have read");
});
