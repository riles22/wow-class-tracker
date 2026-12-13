// Input is historySeries' chronologically ordered snapshot list. Never read the
// plot arrays here. They also contain reconstructed points from tier letters.
function compare(first, last, bracket) {
  const from = first?.scores?.[bracket], to = last?.scores?.[bracket];
  if (![from, to].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return null;
  const result = { from, to, delta: to - from };
  const before = first.consensusSources?.[bracket], after = last.consensusSources?.[bracket];
  if (!Array.isArray(before) || !Array.isArray(after)) return result;

  for (const source of new Set([...before, ...after])) {
    // A saved rating may belong to an excluded source. Only describe inputs
    // actually counted on each date. Missing receipts do not imply exclusion.
    const was = before.includes(source), now = after.includes(source);
    if (was !== now) {
      (result.coverage ??= []).push({ source, joined: now });
    } else {
      const a = first.sourceRatings?.[bracket]?.[source], b = last.sourceRatings?.[bracket]?.[source];
      if (typeof a === "string" && typeof b === "string" && a !== b)
        (result.grades ??= []).push({ source, from: a, to: b });
    }
  }
  return result;
}

export function liveTrends(ordered, keys, { liveSeason, liveSince } = {}) {
  const windows = {};
  for (const days of [7, 30]) {
    const cutoff = Date.parse(ordered.at(-1)?.date) - days * 86400000;
    const periods = [];
    let previous;
    for (const snap of ordered) {
      if (!(Date.parse(snap.date) >= cutoff) || (liveSince && snap.date < liveSince)) continue;
      if (liveSeason && snap.sourceReceipts?.liveSeason && snap.sourceReceipts.liveSeason !== liveSeason) {
        previous = undefined;
        continue;
      }
      const version = snap.consensusVersion ?? 1;
      if (previous?.version !== version) {
        const reason = previous?.version === 6 && version === 7
          ? "Archon switched its raid basis from Heroic to Mythic."
          : previous ? "The consensus method changed." : null;
        previous = { version, reason, first: snap, changes: {} };
        periods.push(previous);
      }
      // Retain intermediate observations, including reversals that net to zero.
      // Compare adjacent snapshots only. A missing score leaves a gap.
      if (previous.last) {
        const prior = previous.last;
        for (const key of keys) {
          for (const bracket of ["raid", "mplus"]) {
            const change = compare(prior.specs[key], snap.specs[key], bracket);
            if (!change?.delta && !change?.coverage && !change?.grades) continue;
            (previous.changes[key] ??= []).push({ start: prior.date, end: snap.date, bracket, ...change });
          }
        }
      }
      previous.last = snap;
    }
    windows[days] = periods.reverse().map(({ version, reason, first, last, changes }) => {
      const rows = {};
      if (first.date !== last.date) {
        for (const key of keys) {
          const raid = compare(first.specs[key], last.specs[key], "raid");
          const mplus = compare(first.specs[key], last.specs[key], "mplus");
          if (raid || mplus) rows[key] = { raid, mplus };
        }
      }
      return { version, reason, start: first.date, end: last.date, rows, changes };
    });
  }
  return windows;
}
