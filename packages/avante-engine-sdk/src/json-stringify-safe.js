/* R-744: adapter for the whole vendored ISC isaacs/json-stringify-safe 5.0.1
   package in vendor/json-stringify-safe. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS stringify.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import stringify from "../../../vendor/json-stringify-safe/stringify.js";

export { stringify };
export default stringify;

export const JSON_STRINGIFY_SAFE_PROVENANCE = Object.freeze({
  package: "json-stringify-safe",
  version: "5.0.1",
  commit: "3890dceab3ad14f8701e38ca74f38276abc76de5",
  licence: "ISC",
  licenseSha256: "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b",
  nested: Object.freeze({}),
});
