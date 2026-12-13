/* The settled report tests need the actual Season 2 declaration, roster and
   prediction ledger even while the newest freeze has no grades yet. */
import { readFile } from "node:fs/promises";
import { loadSnapshots } from "../../src/report-card.mjs";

export async function settledForecast() {
  const read = async name => JSON.parse(await readFile(new URL("../../data/" + name, import.meta.url), "utf8"));
  const sourcePredictions = await read("predictions/s2.json");
  return {
    frozenForecast: await read("forecasts/frozen-2026-08-11.json"),
    sourcePredictions,
    specs: sourcePredictions.roster.map(({ key, role }) => {
      const [className, spec] = key.split("|");
      return { class: className, spec, role };
    }),
    scales: await read("scales.json"),
    historySnapshots: await loadSnapshots()
  };
}
