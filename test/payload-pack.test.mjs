/* The home page's data is packed by the build and unpacked by the page (src/payload-pack.mjs).
   Nothing may be lost on the way, and the functions the page runs must stand on their own. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fillLater, packPayload, readPageData, unpackAll, unpackPayload } from "../src/payload-pack.mjs";

const REPEATED = "a sentence that several drawers repeat";
const awkward = {
  empty: {}, none: [], nothing: null, yes: true, zero: 0, blank: "",
  lists: [[-1, 2], [[]], [0], [{ s: 0 }, { s: "0" }]],
  looksLikeAReference: { s: 1 }, looksLikeAShape: [0, "x"],
  repeated: [REPEATED, REPEATED, { note: REPEATED, tag: "ab" }, { note: "</script><b>", tag: "ab" }],
  sameFieldsOtherOrder: [{ a: 1, b: 2 }, { b: 2, a: 1 }]
};
const NOTE = "a long note that only an opened card prints";
const cards = { list: [{ who: "a", note: NOTE, tag: NOTE }, { who: "b", note: `${NOTE} </script>` }, { who: "c", note: NOTE }, { who: "d", note: null }],
  other: { note: NOTE } };
const isLate = path => path === "list.note";

test("packing loses nothing: every value, type, field and field order comes back", () => {
  const packed = JSON.parse(JSON.stringify(packPayload(awkward)));
  const back = unpackAll(packed);
  assert.deepEqual(back, awkward);
  assert.equal(JSON.stringify(back), JSON.stringify(awkward), "in the same order");
  assert.equal(JSON.stringify(packed).split(REPEATED).length, 2, "a repeated string is written once");
  assert.deepEqual(unpackAll(packPayload({ kept: 1, dropped: undefined })), { kept: 1 }, "as JSON would send it");
  assert.deepEqual(packPayload(awkward).texts, [], "nothing travels late unless asked");
});

test("a late text leaves the data, is written once, and comes back where it was", () => {
  const { texts, ...first } = JSON.parse(JSON.stringify(packPayload(cards, isLate)));
  assert.deepEqual(texts, [NOTE, `${NOTE} </script>`]);
  const later = [], data = unpackPayload(first, later);
  assert.deepEqual(data.list.map(c => c.note), ["", "", "", null], "empty until its text arrives");
  assert.deepEqual([data.list[0].tag, data.other.note], [NOTE, NOTE], "the same words in another field stay with the data");
  fillLater(later, texts);
  assert.equal(JSON.stringify(data), JSON.stringify(cards));
});

test("the build refuses data that would not unpack to itself", () => {
  assert.throws(() => packPayload(JSON.parse('{"list":[{"__proto__":{"a":1}}]}')), /does not unpack to the original/);
  assert.throws(() => packPayload({ list: ["only a field can be late"] }, path => path === "list"), /does not unpack to the original/);
});

test("the page's copies of both functions need nothing from their module", () => {
  const { texts, ...packed } = packPayload(cards, isLate);
  const inPage = new Function("packed", "texts", `${unpackPayload}\n${fillLater}\nconst later = [], data = unpackPayload(packed, later); fillLater(later, texts); return data;`);
  assert.deepEqual(inPage(packed, texts), cards);
});

test("readPageData reads a page of either format and says so when a part is missing", () => {
  const inScript = value => JSON.stringify(value).replace(/</g, "\\u003c");
  const { texts, ...packed } = packPayload(cards, isLate);
  const main = `<script>\nconst DATA = unpackPayload(${inScript(packed)}, LATER);\nlet x = 1;\n</script>\n`;
  assert.deepEqual(readPageData(`${main}<script>\n/* last */\nlandText(${inScript(texts)});\n</script>`), cards);
  assert.throws(() => readPageData(main), /late texts are missing/);
  // A page built before 2026-12-23: one line with everything in it.
  const { shapes, strings, data } = packPayload(awkward);
  assert.deepEqual(readPageData(`<script>\nconst DATA = unpackPayload(${inScript({ shapes, strings, data })});\nlet x = 1;\n</script>`), awkward);
  assert.throws(() => readPageData("<script>\nconst DATA = {};\n</script>"), /no packed data line/);
});
