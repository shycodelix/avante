/* R-731: adapter for the whole vendored MIT stream-utils/unpipe 1.0.0
   package in vendor/unpipe. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import unpipe from "../../../vendor/unpipe/index.js";

export { unpipe };
export default unpipe;

export const UNPIPE_PROVENANCE = Object.freeze({
  package: "unpipe",
  version: "1.0.0",
  commit: "d2df901c06487430e78dca62b6edb8bb2fc5e99d",
  licence: "MIT",
  licenseSha256: "1a526fbe8d8577f5a4b1c2821842b55b7c0e18862531c62ae4ce69c9b19b74b6",
  nested: Object.freeze({}),
});
