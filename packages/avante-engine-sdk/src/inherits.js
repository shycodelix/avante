/* R-729: adapter for the whole vendored ISC isaacs/inherits 2.0.4
   package in vendor/inherits. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS browser path is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import inherits from "../../../vendor/inherits/inherits_browser.js";

export { inherits };
export default inherits;

export const INHERITS_PROVENANCE = Object.freeze({
  package: "inherits",
  version: "2.0.4",
  commit: "9a2c29400c6d491e0b7beefe0c32efa3b462545d",
  licence: "ISC",
  licenseSha256: "5ffe28e7ade7d8f10d85d5337a73fd793dac5c462fb9a28fbf8c5046c7fbca3b",
  nested: Object.freeze({}),
});
