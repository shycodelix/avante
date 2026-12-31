/* R-781: adapter for the whole vendored MIT sergeyt/parse-diff 0.15.0
   package in vendor/parse-diff. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import parseDiff from "../../../vendor/parse-diff/index.js";

export { parseDiff };
export default parseDiff;

export const PARSE_DIFF_PROVENANCE = Object.freeze({
  package: "parse-diff",
  version: "0.15.0",
  commit: "c10205db32333b87fb0d8eba00a3b0fe9a2a223e",
  licence: "MIT",
  licenseSha256: "9faef03817b1db602f1d31db7c6bd87598e485565b2a82aa975c5ce5d1efa001",
  nested: Object.freeze({}),
});
