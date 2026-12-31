/* R-730: adapter for the whole vendored MIT jaredhanson/utils-merge 1.0.1
   package in vendor/utils-merge. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import merge from "../../../vendor/utils-merge/index.js";

export { merge };
export default merge;

export const UTILS_MERGE_PROVENANCE = Object.freeze({
  package: "utils-merge",
  version: "1.0.1",
  commit: "680a65305312a990751fd32b83bd2c12d67809d4",
  licence: "MIT",
  licenseSha256: "6e7d699cdd1e4fa837ba7718ea49841aa67201b449ea8b3f9cf274be15974a64",
  nested: Object.freeze({}),
});
