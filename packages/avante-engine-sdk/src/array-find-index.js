/* R-682: adapter for the whole vendored MIT sindresorhus/array-find-index
   1.0.2 part in vendor/array-find-index. No vendor code enters Avante's MIT
   source tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import findIndex from "../../../vendor/array-find-index/index.js";

export { findIndex };
export default findIndex;

export const ARRAY_FIND_INDEX_PROVENANCE = Object.freeze({
  package: "array-find-index",
  version: "1.0.2",
  commit: "983f4c827ad22fa0353182b1ddcbfaecd4412859",
  licence: "MIT",
  licenseSha256: "6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c",
  nested: Object.freeze({}),
});
