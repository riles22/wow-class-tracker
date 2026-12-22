import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { repeatedKeys, repeatedKeyErrors } from "../src/validate.mjs";

const paths = text => { JSON.parse(text); return repeatedKeys(text).map(k => `${k.path}@${k.line}`); };

test("a key written twice in one object is found, and only then (audit 2026-12-21, A9)", () => {
  assert.deepEqual(paths(`[\n {"spec":"One","ratings":{"raid":{"method":"S",\n  "wowhead":"A","method":"B"}}}\n]`), ["0.ratings.raid.method@3"]);
  // The same key in sibling objects, in a parent and its child, or as a value is ordinary.
  assert.deepEqual(paths(`{"a":{"id":1},"b":{"id":1},"id":[{"id":"id"},{"id":"id"}]}`), []);
  // Text that only looks like a key, brace or comma sits inside a string.
  assert.deepEqual(paths(`{"note":"{\\"note\\": 1, \\"note\\": 2}","next":"a\\\\","list":["note",":","note"]}`), []);
  assert.deepEqual(paths(`{"method":1, "\\u006dethod" : 2}`), ["method@1"]);
  assert.deepEqual(paths(`{"a":[[{"b":1}],[{"b":1},{"b":1,"b":2,"b":3}]]}`), ["a.1.1.b@1", "a.1.1.b@1"]);
});

/* The gate itself. The nightly runs `npm test`, not `npm run validate`, so the saved data is
   read here as well as in the command. */
test("no saved data file repeats a key", async () => {
  assert.deepEqual(await repeatedKeyErrors(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")), []);
});

test("every JSON file under data/ is read, nested folders included, and the message names file and line", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "repeated-keys-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "data", "history"), { recursive: true });
  await writeFile(path.join(root, "data", "run-manifest.json"), `{"run":"2026-07-14"}`);
  await writeFile(path.join(root, "data", "history", "2026-07-14.json"), `{"date":"2026-07-14",\n"date":"2026-07-15"}`);
  assert.deepEqual(await repeatedKeyErrors(root), ["data/history/2026-07-14.json line 2: date is written twice in one object; JSON keeps only the last value"]);
});
