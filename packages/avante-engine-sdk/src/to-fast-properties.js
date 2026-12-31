/* R-750: adapter for the whole vendored MIT sindresorhus/to-fast-properties 4.0.0
   package in vendor/to-fast-properties. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import toFastProperties from "../../../vendor/to-fast-properties/index.js";

export { toFastProperties };
export default toFastProperties;

export const TO_FAST_PROPERTIES_PROVENANCE = Object.freeze({
  package: "to-fast-properties",
  version: "4.0.0",
  commit: "bec19f4a16261c906a2bc1e87bb8ce64cf77d381",
  licence: "MIT",
  licenseSha256: "709d7ac04000a8f8efaabd46f5f43697bbd2d750281fda3fa23ddd8a03705883",
  nested: Object.freeze({}),
});
