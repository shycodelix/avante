/* R-702: adapter for the whole vendored MIT arthurvr/is-alphanumeric 1.0.0
   part in vendor/is-alphanumeric. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isAlphanumeric from "../../../vendor/is-alphanumeric/index.js";

export { isAlphanumeric };
export default isAlphanumeric;

export const IS_ALPHANUMERIC_PROVENANCE = Object.freeze({
  package: "is-alphanumeric",
  version: "1.0.0",
  commit: "9bbcc4a6bfe90f565483f74846cafa48efbd0eec",
  licence: "MIT",
  licenseSha256: "3a4909999d4cb5e4caee48395d9ac13085f4a8cb92245eef41526073601aaec8",
  nested: Object.freeze({}),
});
