/* The home page's data, packed without losing anything (2026-12-21). Googlebot reads only the
   first 2 MB of a page, counted uncompressed, and the page had reached 2,000,616 bytes. Most
   of it was repetition: the same field names on every object, and the same sentences, dates
   and links in many drawers. So a list of fields and a repeated string are each written once
   and referred to by number:
   - an object is [shape number, ...its values], where the shape is its list of fields;
   - a list is [-1, ...its items];
   - a repeated string is { s: string number }; anything else is itself. */

const MIN_SHARED_LENGTH = 6;

/** Runs in the page: the build writes this function's own source into the template, so what
    packs the data and what unpacks it cannot drift. Keep it free of outside names. */
export function unpackPayload({ shapes, strings, data }) {
  const read = v => {
    if (!Array.isArray(v)) return v && typeof v === "object" ? strings[v.s] : v;
    if (v[0] < 0) return v.slice(1).map(read);
    const out = {};
    shapes[v[0]].forEach((field, i) => { out[field] = read(v[i + 1]); });
    return out;
  };
  return read(data);
}

export function packPayload(payload) {
  const source = JSON.stringify(payload);
  const root = JSON.parse(source); // what the page would have received: no undefined fields
  const counts = new Map();
  const count = v => {
    if (typeof v === "string") counts.set(v, (counts.get(v) ?? 0) + 1);
    else if (v && typeof v === "object") Object.values(v).forEach(count);
  };
  count(root);
  // Most used first, so the commonest strings get the shortest numbers. Shared only where
  // writing it once plus a short reference each time is smaller than repeating it.
  const strings = [...counts].filter(([text, n]) => text.length >= MIN_SHARED_LENGTH && (n - 1) * (text.length + 2) > n * 6)
    .sort((a, b) => b[1] - a[1]).map(([text]) => text);
  const stringAt = new Map(strings.map((text, i) => [text, i]));
  const shapes = [], shapeAt = new Map();
  const write = v => {
    if (typeof v === "string") return stringAt.has(v) ? { s: stringAt.get(v) } : v;
    if (Array.isArray(v)) return [-1, ...v.map(write)];
    if (!v || typeof v !== "object") return v;
    const fields = Object.keys(v), key = JSON.stringify(fields);
    if (!shapeAt.has(key)) { shapeAt.set(key, shapes.length); shapes.push(fields); }
    return [shapeAt.get(key), ...Object.values(v).map(write)];
  };
  const packed = { shapes, strings, data: write(root) };
  // Every build checks its own page: the same fields and values, in the same order.
  if (JSON.stringify(unpackPayload(packed)) !== source) throw new Error("packPayload: the packed page data does not unpack to the original");
  return packed;
}

/** The data inside a built home page, for a test or a tool that reads dist/index.html. */
export function readPageData(html) {
  const line = html.split("\n").find(l => l.startsWith("const DATA = "));
  const json = line?.match(/^const DATA = unpackPayload\((.*)\);$/)?.[1];
  if (!json) throw new Error("no packed data line in this page");
  return unpackPayload(JSON.parse(json));
}
