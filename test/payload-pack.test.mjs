/* The home page's data is packed by the build and unpacked by the page (src/payload-pack.mjs).
   Nothing may be lost on the way, and the function the page runs must stand on its own. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { packPayload, readPageData, unpackPayload } from "../src/payload-pack.mjs";

const REPEATED = "a sentence that several drawers repeat";
const awkward = {
  empty: {}, none: [], nothing: null, yes: true, zero: 0, blank: "",
  lists: [[-1, 2], [[]], [0], [{ s: 0 }, { s: "0" }]],
  looksLikeAReference: { s: 1 }, looksLikeAShape: [0, "x"],
  repeated: [REPEATED, REPEATED, { note: REPEATED, tag: "ab" }, { note: "</script><b>", tag: "ab" }],
  sameFieldsOtherOrder: [{ a: 1, b: 2 }, { b: 2, a: 1 }]
};

test("packing loses nothing: every value, type, field and field order comes back", () => {
  const packed = JSON.parse(JSON.stringify(packPayload(awkward)));
  const back = unpackPayload(packed);
  assert.deepEqual(back, awkward);
  assert.equal(JSON.stringify(back), JSON.stringify(awkward), "in the same order");
  assert.equal(JSON.stringify(packed).split(REPEATED).length, 2, "a repeated string is written once");
  assert.deepEqual(unpackPayload(packPayload({ kept: 1, dropped: undefined })), { kept: 1 }, "as JSON would send it");
});

test("the build refuses data that would not unpack to itself", () => {
  assert.throws(() => packPayload(JSON.parse('{"list":[{"__proto__":{"a":1}}]}')), /does not unpack to the original/);
});

test("the page's copy of the unpacker needs nothing from its module", () => {
  const inPage = new Function(`return ${unpackPayload}`)();
  assert.deepEqual(inPage(packPayload(awkward)), awkward);
});

test("readPageData reads the packed line and says so when there is none", () => {
  const line = `const DATA = unpackPayload(${JSON.stringify(packPayload(awkward)).replace(/</g, "\\u003c")});`;
  assert.deepEqual(readPageData(`<script>\n${line}\nlet x = 1;\n</script>`), awkward);
  assert.throws(() => readPageData("<script>\nconst DATA = {};\n</script>"), /no packed data line/);
});
