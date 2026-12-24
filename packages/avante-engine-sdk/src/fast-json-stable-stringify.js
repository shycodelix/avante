/* Pass 41: adapter for the whole vendored MIT fast-json-stable-stringify part; no vendor code in MIT source. */
import fastJsonStableStringify from "../../../vendor/fast-json-stable-stringify/index.js";
export const stableStringify = (value) => fastJsonStableStringify(value);
