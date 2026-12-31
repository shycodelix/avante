/* R-754: adapter for the whole vendored MIT jonschlinkert/dashify 2.0.0
   package in vendor/dashify. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import dashify from "../../../vendor/dashify/index.js";

export { dashify };
export default dashify;

export const DASHIFY_PROVENANCE = Object.freeze({
  package: "dashify",
  version: "2.0.0",
  commit: "fa443fb71e6be2f1f030514d8a52d318bd7c46fa",
  licence: "MIT",
  licenseSha256: "e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9",
  nested: Object.freeze({}),
});
