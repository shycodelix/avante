/* R-772: adapter for the whole vendored MIT hughsk/common-prefix 1.1.0
   package in vendor/common-prefix. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import commonPrefix from "../../../vendor/common-prefix/index.js";

export { commonPrefix };
export default commonPrefix;

export const COMMON_PREFIX_PROVENANCE = Object.freeze({
  package: "common-prefix",
  version: "1.1.0",
  commit: "3525a73ef8f9475d918a3c37e6473a3f3251e032",
  licence: "MIT",
  licenseSha256: "435a6722c786b0a56fbe7387028f1d9d3f3a2d0fb615bb8fee118727c3f59b7b",
  nested: Object.freeze({}),
});
