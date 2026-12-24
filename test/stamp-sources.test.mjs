import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { PHASES } from "../src/normalize.mjs";
import { stampSources } from "../src/stamp-sources.mjs";

const [older, newer] = PHASES.seasonOrder, TODAY = "2026-12-24", url = "https://example.com/dps";
const registry = [{ id: "archon", pages: [
  { url, snapshot: "2026-12-20", published: "2026-12-01", seasonVerified: older },
  { url, label: "Survivability", snapshot: "2026-12-20" },
] }];
const stamp = (over = {}) => ({ source: "archon", url, snapshot: TODAY, ...over });
const refused = (stamps, reason) => assert.throws(() => stampSources(registry, stamps, TODAY), reason);

test("a stamp dates the one entry with its url and label, and leaves the registry it was given alone", () => {
  const { sources, lines, seasonMoved } = stampSources(registry, [stamp({ label: "Survivability" })], TODAY);
  assert.deepEqual(sources[0].pages.map(p => p.snapshot), ["2026-12-20", TODAY]);
  assert.equal(registry[0].pages[1].snapshot, "2026-12-20");
  assert.match(lines[0], /snapshot 2026-12-20 -> 2026-12-24/);
  assert.equal(seasonMoved, false);
  assert.match(stampSources(sources, [stamp({ label: "Survivability" })], TODAY).lines[0], /already dated/);
});

test("dates never go back, reach the future or come before the page they describe", () => {
  refused([stamp({ snapshot: "2026-12-19" })], /snapshot would go back/);
  refused([stamp({ snapshot: "2026-12-25" })], /in the future/);
  refused([stamp({ snapshot: "2026-02-30" })], /not a date/);
  refused([stamp({ published: "2026-11-30" })], /published would go back/);
  refused([stamp({ published: "2026-12-25" })], /after the read/);
});

test("a season label moves forward only, and says that the freeze is due", () => {
  assert.equal(stampSources(registry, [stamp({ seasonVerified: newer })], TODAY).seasonMoved, true);
  const ahead = [{ id: "archon", pages: [{ ...registry[0].pages[0], seasonVerified: newer }] }];
  assert.throws(() => stampSources(ahead, [stamp({ seasonVerified: older })], TODAY), /season label would go back/);
  refused([stamp({ seasonVerified: "s99" })], /unknown season/);
});

test("one bad stamp refuses the whole list, and every fault is named", () => {
  refused([stamp(), stamp({ url: "https://example.com/other" }), stamp({ source: "nobody" }), stamp({ snapshot: "2026-12-19" })],
    /nothing written:\n.*other: 0 registry entries.*\n.*nobody.*0 registry entries.*\n.*go back/);
  refused([], /no stamps/);
});

test("the CLI needs a file", () => {
  const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "stamp-sources.mjs");
  for (const args of [[], ["--force"]]) assert.match(spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" }).stderr, /Usage/);
});
