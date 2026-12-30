/* R-715: adapter for the whole vendored MIT kevva/is-negative 2.1.0
   part in vendor/is-negative. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isNegative from "../../../vendor/is-negative/index.js";

export { isNegative };
export default isNegative;

export const IS_NEGATIVE_PROVENANCE = Object.freeze({
  package: "is-negative",
  version: "2.1.0",
  commit: "54355c870aab5b671fc7abe261d004b326a2592d",
  licence: "MIT",
  licenseSha256: "e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f",
  nested: Object.freeze({}),
});
