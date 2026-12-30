/* R-695: adapter for the whole vendored MIT arthurvr/is-lowercase 1.0.0
   part in vendor/is-lowercase. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isLowercase from "../../../vendor/is-lowercase/index.js";

export { isLowercase };
export default isLowercase;

export const IS_LOWERCASE_PROVENANCE = Object.freeze({
  package: "is-lowercase",
  version: "1.0.0",
  commit: "24778ad53f6352a0e468ff4967f5078faeb2a4b8",
  licence: "MIT",
  licenseSha256: "3a4909999d4cb5e4caee48395d9ac13085f4a8cb92245eef41526073601aaec8",
  nested: Object.freeze({}),
});
