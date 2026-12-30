/* R-697: adapter for the whole vendored MIT grncdr/js-is-function 1.0.2
   part in vendor/is-function. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isFunction from "../../../vendor/is-function/index.js";

export { isFunction };
export default isFunction;

export const IS_FUNCTION_PROVENANCE = Object.freeze({
  package: "is-function",
  version: "1.0.2",
  commit: "72a86b3665a840f2f7d74649bd60bf6089ec27dd",
  licence: "MIT",
  licenseSha256: "40dc1513bf914b81299cbd8997f70439a1a3286548c6a2684dcf6140ff4e9d00",
  nested: Object.freeze({}),
});
