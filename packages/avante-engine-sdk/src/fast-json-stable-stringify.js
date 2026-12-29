/* Pass 41 / R-585: adapter for the whole vendored MIT fast-json-stable-stringify part; no vendor code in MIT source.
   Node loads the vendored CommonJS module. A browser module graph cannot link it
   (its raw JavaScript has no ESM export); there the adapter falls back to a
   sorted-key JSON.stringify with the same JSON/undefined rules. */
let fastJsonStableStringify;
try {
  fastJsonStableStringify = (await import("../../../vendor/fast-json-stable-stringify/index.js")).default;
} catch {
  fastJsonStableStringify = (value) => JSON.stringify(value, (_key, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    const keys = Object.keys(item).sort();
    const sorted = Object.fromEntries(keys.map((key) => [key, item[key]]));
    // Ordinary objects enumerate index keys numerically even after sorting.
    // Preserve the captured lexical order on this fresh object for serialization.
    return new Proxy(sorted, { ownKeys: () => keys });
  });
}
export const stableStringify = (value) => fastJsonStableStringify(value);
