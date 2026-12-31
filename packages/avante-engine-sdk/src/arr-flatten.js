/* R-746: adapter for the whole vendored MIT jonschlinkert/arr-flatten 1.1.0
   package in vendor/arr-flatten. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import flatten from "../../../vendor/arr-flatten/index.js";

export { flatten };
export default flatten;

export const ARR_FLATTEN_PROVENANCE = Object.freeze({
  package: "arr-flatten",
  version: "1.1.0",
  commit: "2f47651a69aa1603b70a3895084952a95791fa7b",
  licence: "MIT",
  licenseSha256: "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150",
  nested: Object.freeze({}),
});
