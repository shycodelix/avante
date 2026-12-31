/* R-764: adapter for the whole vendored MIT mattdesl/parse-unit 1.0.1
   package in vendor/parse-unit. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import parseUnit from "../../../vendor/parse-unit/index.js";

export { parseUnit };
export default parseUnit;

export const PARSE_UNIT_PROVENANCE = Object.freeze({
  package: "parse-unit",
  version: "1.0.1",
  commit: "d6e30cd1e8d6c01c6fce70a924789398aa277bfc",
  licence: "MIT",
  licenseSha256: "91515553fda3d86e82454bab0eb876a2cb9a31c0dcb8be640870fed624e53697",
  nested: Object.freeze({}),
});
