/* The home page's data, packed without losing anything (2026-12-21). Googlebot reads only the
   first 2 MB of a page, counted uncompressed, and the page had reached 2,000,616 bytes. Most
   of it was repetition: the same field names on every object, and the same sentences, dates
   and links in many drawers. So a list of fields and a repeated string are each written once
   and referred to by number:
   - an object is [shape number, ...its values], where the shape is its list of fields;
   - a list is [-1, ...its items];
   - a repeated string is { s: string number };
   - a text the page can start without is { l: text number } (2026-12-23): those texts travel
     last in the page, so its controls work before the longest part of it has arrived;
   - anything else is itself. */

const MIN_SHARED_LENGTH = 6;

/** Runs in the page: the build writes this function's own source into the template, so what
    packs the data and what unpacks it cannot drift. Keep it free of outside names.
    A late text is left as "" and listed in `later`, for fillLater. */
export function unpackPayload({ shapes, strings, data }, later) {
  const read = v => {
    if (!Array.isArray(v)) return v && typeof v === "object" ? strings[v.s] : v;
    if (v[0] < 0) return v.slice(1).map(read);
    const out = {};
    shapes[v[0]].forEach((field, i) => {
      const late = v[i + 1]?.l >= 0;
      if (late) later.push([out, field, v[i + 1].l]);
      out[field] = late ? "" : read(v[i + 1]);
    });
    return out;
  };
  return read(data);
}

/** Runs in the page too: writes the late texts into the places unpackPayload listed. */
export function fillLater(later, texts) {
  for (const [item, field, number] of later) item[field] = texts[number];
}

/** `isLate(path, text)` picks the texts that travel last. A path is field names only, such as
    "creatorTakes.takes.claim". `texts` holds them, for the page's last script. */
export function packPayload(payload, isLate = () => false) {
  const source = JSON.stringify(payload);
  const root = JSON.parse(source); // what the page would have received: no undefined fields
  const counts = new Map();
  const at = (path, field) => path ? `${path}.${field}` : field;
  const count = (v, path) => {
    if (typeof v === "string") { if (!isLate(path, v)) counts.set(v, (counts.get(v) ?? 0) + 1); }
    else if (Array.isArray(v)) v.forEach(item => count(item, path));
    else if (v && typeof v === "object") for (const [field, value] of Object.entries(v)) count(value, at(path, field));
  };
  count(root, "");
  // Most used first, so the commonest strings get the shortest numbers. Shared only where
  // writing it once plus a short reference each time is smaller than repeating it.
  const strings = [...counts].filter(([text, n]) => text.length >= MIN_SHARED_LENGTH && (n - 1) * (text.length + 2) > n * 6)
    .sort((a, b) => b[1] - a[1]).map(([text]) => text);
  const stringAt = new Map(strings.map((text, i) => [text, i]));
  const shapes = [], shapeAt = new Map(), texts = [], textAt = new Map();
  const write = (v, path) => {
    if (typeof v === "string") {
      if (!isLate(path, v)) return stringAt.has(v) ? { s: stringAt.get(v) } : v;
      if (!textAt.has(v)) { textAt.set(v, texts.length); texts.push(v); }
      return { l: textAt.get(v) };
    }
    if (Array.isArray(v)) return [-1, ...v.map(item => write(item, path))];
    if (!v || typeof v !== "object") return v;
    const fields = Object.keys(v), key = JSON.stringify(fields);
    if (!shapeAt.has(key)) { shapeAt.set(key, shapes.length); shapes.push(fields); }
    return [shapeAt.get(key), ...fields.map(field => write(v[field], at(path, field)))];
  };
  const packed = { shapes, strings, data: write(root, ""), texts };
  // Every build checks its own page: the same fields and values, in the same order.
  if (JSON.stringify(unpackAll(packed)) !== source) throw new Error("packPayload: the packed page data does not unpack to the original");
  return packed;
}

/** Both steps the page takes, in one. */
export function unpackAll({ texts, ...packed }) {
  const later = [], data = unpackPayload(packed, later);
  if (later.some(([, , number]) => number >= texts.length)) throw new Error("the late texts are missing");
  fillLater(later, texts);
  return data;
}

/** The data inside a built home page, for a test or a tool that reads dist/index.html. It also
    reads a page built before 2026-12-23, which has no late texts. */
export function readPageData(html) {
  const lines = html.split("\n");
  const inside = (open, close) => lines.find(l => l.startsWith(open) && l.endsWith(close))?.slice(open.length, -close.length);
  const json = inside("const DATA = unpackPayload(", ");")?.replace(/, LATER$/, "");
  if (!json) throw new Error("no packed data line in this page");
  return unpackAll({ ...JSON.parse(json), texts: JSON.parse(inside("landText(", ");") ?? "[]") });
}
