/* R-762: adapter for the whole vendored MIT mattdesl/array-range 1.0.1
   package in vendor/array-range. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arrayRange from "../../../vendor/array-range/index.js";

export { arrayRange };
export default arrayRange;

export const ARRAY_RANGE_PROVENANCE = Object.freeze({
  package: "array-range",
  version: "1.0.1",
  commit: "d8b6fbdfc29caf846be02229325dfb4967f1dcd6",
  licence: "MIT",
  licenseSha256: "91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697",
  nested: Object.freeze({}),
});
