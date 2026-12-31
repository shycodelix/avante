/* R-769: adapter for the whole vendored MIT wilmoore/array-head.js 0.1.0
   package in vendor/array-head. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arrayHead from "../../../vendor/array-head/index.js";

export { arrayHead };
export default arrayHead;

export const ARRAY_HEAD_PROVENANCE = Object.freeze({
  package: "array-head",
  version: "0.1.0",
  commit: "bccbb44f14e0b1874fcbabf81686996d79a23cc0",
  licence: "MIT",
  licenseSha256: "fe1d4af1658bd7fdcbd408ba2345f6bd81d127051a53e0efda1bdf8af709a081",
  nested: Object.freeze({}),
});
