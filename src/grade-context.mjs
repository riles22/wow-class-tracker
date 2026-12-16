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
function savedVotes(snapshot, key, bracket, saved) {
  const receipt = snapshot.sourceReceipts;
  const ids = saved.consensusSources?.[bracket];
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

function gradeChange(snapshot, key, bracket, current, scales) {
  const saved = snapshot.specs?.[key];
  const was = saved?.consensus?.[bracket], now = current?.tier ?? null;
  if (was === undefined) return null;
  const score = savedScore(saved, bracket, scales);
  const changedScore = Number.isFinite(score) && Number.isFinite(current?.score) && score !== current.score;
  if (was === now && !changedScore) return null;
  const delta = was === now ? `Score ${score} → ${current.score}` : `${was ?? "Unrated"} → ${now ?? "unrated"}`;
  const before = savedVotes(snapshot, key, bracket, saved);
  if (!before) return `${delta} · Earlier votes unavailable.`;

  const after = current?.perSource ?? [];
  const changes = [];
  let held = false, revised = false;
  for (const vote of after) {
    const old = before.find(v => v.source === vote.source);
    const label = vote.lane === "frozen" ? `${vote.label} (archived)` : vote.label;
    if (!old) changes.push(`${label} joined at ${vote.tier}`);
    else if (old.tier === vote.tier && old.score === vote.score) held = true;
    else {
      revised = true;
      changes.push(old.tier !== vote.tier ? `${label} ${old.tier} → ${vote.tier}`
        : `${label} score ${old.score} → ${vote.score}`);
    }
  }
  for (const old of before) {
    if (!after.some(v => v.source === old.source)) changes.push(`${old.label} left the consensus`);
  }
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
