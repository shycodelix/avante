/* R-727: adapter for the whole vendored MIT component/toidentifier 1.0.1
   package in vendor/toidentifier. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import toIdentifier from "../../../vendor/toidentifier/index.js";

export { toIdentifier };
export default toIdentifier;

export const TO_IDENTIFIER_PROVENANCE = Object.freeze({
  package: "toidentifier",
  version: "1.0.1",
  commit: "a885785de8dc9eb3f5dba0c38de034ffdb68223f",
  licence: "MIT",
  licenseSha256: "a832d679750e49ab433626ab196350b89964b60eb0d3edd3341887c7d5f4c128",
  nested: Object.freeze({}),
});
