/* R-707: adapter for the whole vendored MIT kevva/is-positive 3.1.0
   part in vendor/is-positive. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isPositive from "../../../vendor/is-positive/index.js";

export { isPositive };
export default isPositive;

export const IS_POSITIVE_PROVENANCE = Object.freeze({
  package: "is-positive",
  version: "3.1.0",
  commit: "c9b30e71d704cd30fa71f2edd1ecc7dcc4985493",
  licence: "MIT",
  licenseSha256: "e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f",
  nested: Object.freeze({}),
});
