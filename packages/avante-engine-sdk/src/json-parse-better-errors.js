/* R-742: adapter for the whole vendored MIT zkat/json-parse-better-errors 1.0.2
   package in vendor/json-parse-better-errors. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import parseJson from "../../../vendor/json-parse-better-errors/index.js";

export { parseJson };
export default parseJson;

export const JSON_PARSE_BETTER_ERRORS_PROVENANCE = Object.freeze({
  package: "json-parse-better-errors",
  version: "1.0.2",
  commit: "0f36e75d0add7e247d84a34361c8c01abd6e22c8",
  licence: "MIT",
  licenseSha256: "6cf2891dd0e66460f7d2ed83e1e3fe4b4b4c1a8c1f1f96c222a3466ad12ff197",
  nested: Object.freeze({}),
});
