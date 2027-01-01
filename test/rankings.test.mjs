/* Who counts as having ranked the coming patch (src/rankings.mjs). Every case is a fixture: the real
   rankings are data a nightly may change. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cycleRankings, listsNotShown } from "../src/rankings.mjs";
import { validateCreatorPredictions } from "../src/creator-predictions.mjs";

const phases = { ptr: { marker: "99.9 PTR", label: "99.9 PTR", since: "2030-01-01" } };
const specs = [["Monk", "Brewmaster", "Tank"], ["Warrior", "Protection", "Tank"], ["Druid", "Guardian", "Tank"], ["Paladin", "Protection", "Tank"],
  ["Warrior", "Arms", "DPS"], ["Mage", "Fire", "DPS"]].map(([cls, spec, role]) => ({ class: cls, spec, role }));
const community = { generalCreators: [{ name: "General" }], classes: [
  { class: "Monk", creators: [{ name: "Owl", specs: ["Brewmaster"] }] },
  { class: "Warrior", creators: [{ name: "Whole class" }] }
] };
const TANKS = ["Monk|Brewmaster", "Warrior|Protection", "Druid|Guardian", "Paladin|Protection"];
/* `tiers` is the list as its author made it, best first: [["A|B"], ["C|D", "E|F"]]. */
const panel = (tiers, { creator = "Owl", date = "2030-01-10", bracket = "mplus", role = "Tank", marker = "99.9 PTR", names = tiers.map((_, i) => `T${i}`), ...more } = {}) => ({
  id: `${creator}-${date}-${bracket}-${role}`, label: "x", creator, season: "s9", date, capturedAt: date, scope: { brackets: [bracket], roles: [role], ...more.scope }, scopeNote: "x",
  nativeOrder: names, ...(more.unranked ? { unranked: more.unranked } : {}), pages: [{ url: "https://youtu.be/fixture", published: date, snapshot: date }],
  rows: tiers.flatMap((keys, i) => keys.map(key => ({ key, bracket, tier: names[i], date, url: "https://youtu.be/fixture?t=5", context: `${marker} — a list`, text: "x", supersededAtFreeze: false }))) });
const ranked = (panels, { takes = [], ...options } = {}) => cycleRankings({ creatorPredictions: { schemaVersion: 1, panels }, creatorTakes: { takes, metaNotes: [] }, specs, community }, { phases, ...options });
const says = list => list.places.map(p => `${p.tied ? "tied " : ""}${p.first} ${p.class} ${p.spec}`);

test("places follow the creator's own tiers, and a tie shares one place", () => {
  const [list, ...rest] = ranked([panel([["Warrior|Protection"], ["Monk|Brewmaster", "Druid|Guardian"], ["Paladin|Protection"]])]);
  assert.equal(rest.length, 0);
  assert.deepEqual([list.creator, list.bracket, list.role, list.date, list.of], ["Owl", "mplus", "Tank", "2030-01-10", 4]);
  assert.deepEqual(says(list), ["1 Warrior Protection", "tied 2 Monk Brewmaster", "tied 2 Druid Guardian", "4 Paladin Protection"]);
  assert.deepEqual(list.places.map(p => p.place), [1, 2.5, 2.5, 4], "the middle of a tie, for sorting");
});

test("a creator's whole ranking stands, also for the specs we take no opinion on", () => {
  // Owl is registered for Brewmaster alone.
  assert.equal(ranked([panel(TANKS.map(k => [k]))])[0].places.length, 4);
  assert.equal(ranked([panel(TANKS.map(k => [k]), { creator: "General" })]).length, 1, "a general creator is followed for every role");
  assert.equal(ranked([panel([["Warrior|Arms"], ["Mage|Fire"]], { creator: "Whole class", role: "DPS" })]).length, 1, "a registration without specs covers the class");
});

test("a ranking of a role the creator is not followed for stays out", () => {
  assert.deepEqual(ranked([panel([["Warrior|Arms"], ["Mage|Fire"]], { role: "DPS" })]), []);
  assert.deepEqual(ranked([panel(TANKS.map(k => [k]), { creator: "Nobody" })]), []);
});

test("half of the role is enough, and less is not; a ranking inside one class is not one of a role", () => {
  assert.equal(ranked([panel([["Monk|Brewmaster"], ["Druid|Guardian"]])])[0].of, 2);
  assert.deepEqual(ranked([panel([["Monk|Brewmaster"]])]), []);
  assert.deepEqual(ranked([panel([["Monk|Brewmaster"], ["Druid|Guardian"]], { scope: { keys: ["Monk|Brewmaster", "Druid|Guardian"] } })]), []);
});

test("a group beside the tiers gives no place, and neither does a spec the creator held back", () => {
  const list = panel([["Monk|Brewmaster"], ["Warrior|Protection"], ["Druid|Guardian"]], { names: ["S", "Bugged", "B"], unranked: ["Bugged"] });
  list.rows.push({ ...list.rows[0], key: "Paladin|Protection", tier: null, reason: "Held back" });
  const [out] = ranked([list]);
  assert.deepEqual([out.of, says(out)], [2, ["1 Monk Brewmaster", "2 Druid Guardian"]]);
});

test("the newest ranking of a role in a bracket replaces the older one whole, and no other", () => {
  const old = panel(TANKS.map(k => [k])), turned = panel([...TANKS].reverse().map(k => [k]), { date: "2030-01-20" }), raid = panel(TANKS.map(k => [k]), { bracket: "raid" });
  for (const order of [[old, turned, raid], [raid, turned, old]]) {
    const lists = ranked(order);
    assert.deepEqual(lists.map(l => [l.bracket, l.date]).sort(), [["mplus", "2030-01-20"], ["raid", "2030-01-10"]]);
    assert.equal(says(lists.find(l => l.bracket === "mplus"))[0], "1 Paladin Protection");
  }
  // A newer list of too few specs is no ranking, so it replaces nothing.
  assert.equal(ranked([old, panel([["Druid|Guardian"]], { date: "2030-01-25" })])[0].date, "2030-01-10");
});

test("of two rankings on one day, the later entry stands", () => {
  const first = panel(TANKS.map(k => [k])), corrected = panel([...TANKS].reverse().map(k => [k]));
  assert.equal(says(ranked([first, corrected])[0])[0], "1 Paladin Protection");
});

test("one panel over several roles and brackets gives a ranking for each, counted on its own", () => {
  const mixed = panel([["Warrior|Arms", "Monk|Brewmaster"], ["Mage|Fire", "Warrior|Protection"]], { creator: "General" });
  mixed.scope = { brackets: ["mplus", "raid"], roles: ["DPS", "Tank"] };
  mixed.rows.push(...[["Mage|Fire", "T0"], ["Warrior|Protection", "T0"], ["Warrior|Arms", "T1"], ["Druid|Guardian", "T1"], ["Monk|Brewmaster", "T1"]].map(([key, tier]) => ({ ...mixed.rows[0], key, tier, bracket: "raid" })));
  assert.deepEqual(Object.fromEntries(ranked([mixed]).map(l => [`${l.bracket} ${l.role} of ${l.of}`, says(l)])), {
    "mplus DPS of 2": ["1 Warrior Arms", "2 Mage Fire"],
    "mplus Tank of 2": ["1 Monk Brewmaster", "2 Warrior Protection"],
    "raid DPS of 2": ["1 Mage Fire", "2 Warrior Arms"],
    "raid Tank of 3": ["1 Warrior Protection", "tied 2 Druid Guardian", "tied 2 Monk Brewmaster"]
  });
});

const take = (date, more = {}) => ({ class: "Monk", spec: "Brewmaster", creator: "Owl", date, bracket: "mplus", patchContext: "99.9 PTR — M+ outlook", sentiment: "nerf", claim: "x", url: `https://youtu.be/${date}`, ...more });

test("a later remark on one spec takes no place away, and is pointed to", () => {
  const list = [panel(TANKS.map(k => [k]))];
  const later = takes => ranked(list, { takes })[0].places.map(p => p.later ?? null);
  assert.deepEqual(later([take("2030-01-12"), take("2030-01-14")]), [{ date: "2030-01-14", url: "https://youtu.be/2030-01-14" }, null, null, null], "the newest one");
  assert.deepEqual(later([take("2030-01-14", { url: undefined })])[0], { date: "2030-01-14" }, "a remark without a link is dated alone");
  assert.equal(later([take("2030-01-14", { bracket: "both" })])[0].date, "2030-01-14", "a remark on both brackets");
  const note = cycleRankings({ creatorPredictions: { panels: [panel(TANKS.map(k => [k]), { creator: "General" })] }, creatorTakes: { takes: [], metaNotes: [take("2030-01-14", { creator: "General" })] }, specs, community }, { phases });
  assert.equal(note[0].places[0].later?.date, "2030-01-14", "a general creator's remarks are meta notes");
  for (const [why, other] of [["the ranking's own day", { date: "2030-01-10" }], ["another creator", { creator: "General" }], ["the other bracket", { bracket: "raid", patchContext: "99.9 PTR — raid outlook" }],
    ["the live season", { patchContext: "Season 8 live — M+ outlook" }], ["a remark since replaced", { superseded: true }]]) {
    assert.equal(later([take("2030-01-14", other)])[0], null, why);
  }
});

test("only the open cycle counts, and a saved forecast keeps the rankings of its day", () => {
  const list = [panel(TANKS.map(k => [k]))];
  assert.deepEqual(ranked(list, { phases: { ptr: null } }), [], "between cycles");
  assert.deepEqual(ranked([panel(TANKS.map(k => [k]), { date: "2029-12-31" })]), [], "dated before the cycle");
  assert.deepEqual(ranked([panel(TANKS.map(k => [k]), { marker: "Season 8 live" })]), [], "about the live season");
  const newer = panel([...TANKS].reverse().map(k => [k]), { date: "2030-02-01" });
  assert.equal(ranked([...list, newer], { until: "2030-01-31" })[0].date, "2030-01-10");
  assert.equal(ranked([...list, newer], { until: "2030-02-01" })[0].date, "2030-02-01");
  // Saved after the forecast was: it replaces nothing that stood there on the day.
  assert.equal(ranked([...list, { ...newer, capturedAt: "2030-02-03" }], { until: "2030-02-01" })[0].date, "2030-01-10");
  assert.deepEqual(cycleRankings({ creatorPredictions: null, creatorTakes: null, specs, community }, { phases }), [], "no ledger");
});

test("a live place of the open cycle whose ranking the page does not show is found", () => {
  const list = panel(TANKS.map(k => [k])), place = { listPlace: { place: 1, of: 4 } };
  const missing = (read, panels = [list]) => listsNotShown({ creatorPredictions: { panels }, creatorTakes: { takes: [read], metaNotes: [] }, specs, community }, phases);
  assert.deepEqual(missing(take("2030-01-10", place)), []);
  assert.deepEqual(missing(take("2030-01-08", place)), [], "a newer ranking of theirs stands for it");
  assert.deepEqual(missing(take("2030-01-12", place)), [{ creator: "Owl", date: "2030-01-12", bracket: "mplus", role: "Tank" }], "a newer list, which the older ranking does not hold");
  assert.deepEqual(missing(take("2030-01-10", { ...place, bracket: "both" })).map(l => l.bracket), ["raid"], "a list of both is held once both are saved");
  // Saved with the author's registered specs only, as Sha's list of 2026-12-28 was.
  assert.equal(missing(take("2030-01-10", place), [panel([["Monk|Brewmaster"]])]).length, 1);
  assert.equal(missing(take("2030-01-10", place), [panel(TANKS.map(k => [k]), { scope: { keys: TANKS } })]).length, 1);
  for (const quiet of [take("2030-01-12", { ...place, via: "discord" }), take("2030-01-12"), take("2030-01-12", { ...place, superseded: true }), take("2030-01-12", { ...place, patchContext: "Season 8 live" })]) assert.deepEqual(missing(quiet), []);
});

test("the ledger's `unranked` must name groups of its own order", () => {
  const check = unranked => validateCreatorPredictions({ schemaVersion: 1, panels: [{ ...panel(TANKS.map(k => [k])), unranked }] }, { specs, community, now: "2030-03-01" });
  assert.deepEqual(check(undefined), []);
  assert.deepEqual(check(["T1"]), []);
  for (const bad of [["Bugged"], [], "T1", ["T1", "T1"]]) assert.match(check(bad).join(), /unranked must name groups/, JSON.stringify(bad));
});
