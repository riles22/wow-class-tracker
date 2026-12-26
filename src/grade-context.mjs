import { consensusFor, consensusFromVotes, frozenLettersFor, savedScore } from "./normalize.mjs";

// One publisher at a time, using the same unrounded mean and tier boundaries
// as the selected consensus. This measures dependence on votes, not accuracy.
export function gradeCheck(votes, scales) {
  if (!votes.length) return "No eligible lists.";
  if (votes.length === 1) return `Only ${votes[0].label} contributes.`;
  const grade = consensusFromVotes(votes, scales).tier;
  const outcomes = new Map();
  for (const vote of votes) {
    const { tier } = consensusFromVotes(votes.filter(v => v.source !== vote.source), scales);
    if (grade === tier) continue;
    if (!outcomes.has(tier)) outcomes.set(tier, []);
    outcomes.get(tier).push(vote.label);
  }
  if (!outcomes.size) return `Removing any one list keeps ${grade}.`;
  const either = names => names.length < 3 ? names.join(" or ") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
  return [...outcomes].map(([tier, names]) => `${tier} without ${either(names)}`).join(" · ") + ".";
}

// Raw ratings can refer to a different season than the vote actually used.
// Replay the saved method, including frozen letters, before naming a source.
export function savedVotes(snapshot, key, bracket) {
  const receipt = snapshot?.sourceReceipts, saved = snapshot?.specs?.[key];
  const ids = saved?.consensusSources?.[bracket];
  if (receipt?.schemaVersion !== 1 || !receipt.liveSeason || !Array.isArray(ids) || !saved.sourceRatings) return null;
  try {
    const frozen = frozenLettersFor(receipt.seasonFinal, key, bracket, receipt.liveSeason);
    const result = consensusFor(saved.sourceRatings[bracket], receipt.sources, receipt.scales,
      bracket, receipt.liveSeason, frozen);
    const votes = result?.perSource ?? [];
    if ((result?.tier ?? null) !== saved.consensus[bracket] ||
        (result?.score ?? null) !== savedScore(saved, bracket, receipt.scales) ||
        votes.length !== ids.length || !votes.every(v => ids.includes(v.source))) return null;
    return votes;
  } catch {
    // Historical files can lack a usable source registry or scale.
    return null;
  }
}

// Every list whose vote differs between two readings of one grade: changed, joined or left.
function voteMoves(before, after) {
  return [...new Set([...after, ...before].map(v => v.source))]
    .map(source => ({ was: before.find(v => v.source === source), now: after.find(v => v.source === source) }))
    .filter(({ was, now }) => !was || !now || was.tier !== now.tier || was.score !== now.score);
}

/* One sentence naming the lists behind a set of changed grades (2026-12-25). In one week all 14
   raid rises among damage specs came from one list, and only the spec pages said so. Each cell is
   { bracket, changed, before, after }, the votes null where the record cannot prove them. Pass the
   unchanged cells too: "no other list changed a letter" is only true if none did there either. */
export function listsBehind(cells) {
  const moved = cells.filter(c => c.changed), proven = cells.every(c => c.before && c.after);
  const lists = c => c.before && c.after ? voteMoves(c.before, c.after).map(m => (m.now ?? m.was).source).sort() : [];
  const votesOn = (when, bracket) => cells.filter(c => !bracket || c.bracket === bracket).flatMap(c => c[when] ?? []);
  const groups = new Map();
  for (const cell of moved) {
    const sources = lists(cell);
    if (!sources.length) continue;
    const id = sources.join("|"), group = groups.get(id) ?? { sources, n: 0, brackets: new Set() };
    group.n++;
    group.brackets.add(cell.bracket);
    groups.set(id, group);
  }
  if (!groups.size) return "";

  const every = [...votesOn("after"), ...votesOn("before")];
  const and = xs => xs.length > 2 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs.join(" and ");
  // A list without a single vote in a bracket on one of the two days was added or dropped there.
  const phrase = ({ sources, brackets }) => (sources.length === 2 ? "both " : "") + and(sources.map(source => {
    const { label } = every.find(v => v.source === source), list = `${label}${/s$/i.test(label) ? "'" : "'s"} list`;
    const absent = when => proven && [...brackets].every(b => !votesOn(when, b).some(v => v.source === source));
    return absent("before") ? `adding ${list}` : absent("after") ? `dropping ${list}` : list;
  })) + (sources.length > 2 ? " together" : "");

  const all = moved.length, sorted = [...groups.values()].sort((a, b) => b.n - a.n);
  const unknown = all - sorted.reduce((sum, g) => sum + g.n, 0);
  if (sorted.length === 1 && !unknown) {
    const [{ sources }] = sorted, named = s => sources.includes(s);
    const count = all === 1 ? "The one change comes" : `${all === 2 ? "The" : "All"} ${all} changes come`;
    const alone = proven && every.some(v => !named(v.source)) && cells.every(c => lists(c).every(named));
    return `${count} from ${phrase(sorted[0])}${alone ? "; no other list changed a letter" : ""}.`;
  }
  const parts = sorted.filter(g => g.sources.length === 1).map(g => ({ n: g.n, from: phrase(g) }));
  const several = sorted.filter(g => g.sources.length > 1);
  if (several.length) parts.push({ n: several.reduce((sum, g) => sum + g.n, 0),
    from: several.length === 1 ? phrase(several[0]) : "more than one list at once" });
  const [first, ...rest] = parts;
  return `${first.n} of the ${all} changes ${first.n === 1 ? "comes" : "come"} from ` +
    and([first.from, ...rest.map(p => `${p.n} from ${p.from}`)]) + "." +
    (unknown ? ` Our records do not show what moved the other ${unknown === 1 ? "one" : unknown}.` : "");
}

// The same for the tier moves "What changed" lists on the home page: this build against its baseline.
export function movesFrom(specs, baseline) {
  return listsBehind(specs.flatMap(spec => ["raid", "mplus"].map(bracket => ({ bracket, changed: !!spec.movement?.[bracket],
    before: savedVotes(baseline, `${spec.class}|${spec.spec}`, bracket), after: spec.consensus[bracket]?.perSource ?? [] }))));
}

function gradeChange(snapshot, key, bracket, current, scales) {
  const saved = snapshot.specs?.[key];
  const was = saved?.consensus?.[bracket], now = current?.tier ?? null;
  if (was === undefined) return null;
  const score = savedScore(saved, bracket, scales);
  const changedScore = Number.isFinite(score) && Number.isFinite(current?.score) && score !== current.score;
  if (was === now && !changedScore) return null;
  const delta = was === now ? `Score ${score} → ${current.score}` : `${was ?? "Unrated"} → ${now ?? "unrated"}`;
  const before = savedVotes(snapshot, key, bracket);
  if (!before) return `${delta} · Earlier votes unavailable.`;

  const after = current?.perSource ?? [];
  const moves = voteMoves(before, after);
  const changes = moves.map(({ was: old, now: vote }) => {
    if (!vote) return `${old.label} left the consensus`;
    const label = vote.lane === "frozen" ? `${vote.label} (archived)` : vote.label;
    if (!old) return `${label} joined at ${vote.tier}`;
    return old.tier !== vote.tier ? `${label} ${old.tier} → ${vote.tier}` : `${label} score ${old.score} → ${vote.score}`;
  });
  const held = after.length > moves.filter(m => m.now).length, revised = moves.some(m => m.was && m.now);
  if (!changes.length) return `${delta} · No source change recorded.`;
  return `${delta} · ${changes.join(" · ")}.${held && !revised ? " Other grades held." : ""}`;
}

// Attach explanations only to the interactive page. Filtered results have
// no historical comparison, and the published movement baseline stays intact.
export function gradeContext(spec, { meta, scales, listScenario }, snapshot) {
  const key = `${spec.class}|${spec.spec}`;
  const filtered = listScenario?.rows[key];
  const season = snapshot?.sourceReceipts?.liveSeason;
  const comparable = snapshot && meta.movementScope?.consensus && snapshot.date === meta.movementSince &&
    (!meta.phases.liveSince || snapshot.date >= meta.phases.liveSince) && (!season || season === meta.phases.liveSeason);
  const result = {};
  for (const bracket of ["raid", "mplus"]) {
    const current = spec.consensus[bracket];
    const votes = current?.perSource ?? [];
    const row = { check: gradeCheck(votes, scales) };
    if (filtered && Object.hasOwn(filtered, bracket)) {
      row.filtered = gradeCheck(votes.filter(v => filtered[bracket]?.perSource.includes(v.source)), scales);
    }
    const change = comparable && gradeChange(snapshot, key, bracket, current, scales);
    if (change) row.change = change;
    result[bracket] = row;
  }
  return result;
}
