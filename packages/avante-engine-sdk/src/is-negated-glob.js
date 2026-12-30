/* R-705: adapter for the whole vendored MIT jonschlinkert/is-negated-glob 1.0.0
   part in vendor/is-negated-glob. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isNegatedGlob from "../../../vendor/is-negated-glob/index.js";

export { isNegatedGlob };
export default isNegatedGlob;

export const IS_NEGATED_GLOB_PROVENANCE = Object.freeze({
  package: "is-negated-glob",
  version: "1.0.0",
  commit: "2de28ca1d482212629b2591ecdf9fa5b0c3a7d07",
  licence: "MIT",
  licenseSha256: "65044263853eb2cdc9a4adc749c552bc22a42b62dd94afad7038e5033400b67b",
  nested: Object.freeze({}),
});
