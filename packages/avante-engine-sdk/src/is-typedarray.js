/* R-700: adapter for the whole vendored MIT hughsk/is-typedarray 1.0.0
   part in vendor/is-typedarray. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isTypedArray from "../../../vendor/is-typedarray/index.js";

export { isTypedArray };
export default isTypedArray;

export const IS_TYPEDARRAY_PROVENANCE = Object.freeze({
  package: "is-typedarray",
  version: "1.0.0",
  commit: "0617cfa871686cf541af62b144f130488f44f6fe",
  licence: "MIT",
  licenseSha256: "435a6722c786b0a56fbe7387028f1d9d3f3a2d0fb615bb8fee118727c3f59b7b",
  nested: Object.freeze({}),
});
