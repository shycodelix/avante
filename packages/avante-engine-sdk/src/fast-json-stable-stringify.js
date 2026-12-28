/* Pass 41 / R-585: adapter for the whole vendored MIT fast-json-stable-stringify part; no vendor code in MIT source.
   Node loads the vendored CommonJS module. A browser module graph cannot link it
   (its raw JavaScript has no ESM export); there the adapter falls back to a
   sorted-key JSON.stringify with the same JSON/undefined rules. */
let fastJsonStableStringify;
try {
  fastJsonStableStringify = (await import("../../../vendor/fast-json-stable-stringify/index.js")).default;
} catch {
  fastJsonStableStringify = (value) => JSON.stringify(value, (_key, item) => (
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map((key) => [key, item[key]]))
      : item
  ));
}
export const stableStringify = (value) => fastJsonStableStringify(value);
