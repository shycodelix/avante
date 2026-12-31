/* R-770: adapter for the whole vendored MIT gillstrom/array-min 1.1.0
   package in vendor/array-min. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arrayMin from "../../../vendor/array-min/index.js";

export { arrayMin };
export default arrayMin;

export const ARRAY_MIN_PROVENANCE = Object.freeze({
  package: "array-min",
  version: "1.1.0",
  commit: "79771784721d7d91d7f84f7353ecd43613068df3",
  licence: "MIT",
  licenseSha256: "8949b2ba58a823c693244638c52760970e0782812df926d94c8a26c7c9016e7b",
  nested: Object.freeze({}),
});
