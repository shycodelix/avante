/* R-732: adapter for the whole vendored MIT sindresorhus/pify 6.1.0
   package in vendor/pify. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import pify from "../../../vendor/pify/index.js";

export { pify };
export default pify;

export const PIFY_PROVENANCE = Object.freeze({
  package: "pify",
  version: "6.1.0",
  commit: "749ba6ad3a5bf746dd9a780d914013764515e554",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
