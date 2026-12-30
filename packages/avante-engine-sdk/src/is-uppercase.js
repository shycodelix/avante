/* R-696: adapter for the whole vendored MIT arthurvr/is-uppercase 1.0.0
   part in vendor/is-uppercase. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isUppercase from "../../../vendor/is-uppercase/index.js";

export { isUppercase };
export default isUppercase;

export const IS_UPPERCASE_PROVENANCE = Object.freeze({
  package: "is-uppercase",
  version: "1.0.0",
  commit: "db82b505219172659ed028793c0877d66511a413",
  licence: "MIT",
  licenseSha256: "3a4909999d4cb5e4caee48395d9ac13085f4a8cb92245eef41526073601aaec8",
  nested: Object.freeze({}),
});
