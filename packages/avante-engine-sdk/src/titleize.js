/* R-766: adapter for the whole vendored MIT sindresorhus/titleize 4.0.0
   package in vendor/titleize. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import titleize from "../../../vendor/titleize/index.js";

export { titleize };
export default titleize;

export const TITLEIZE_PROVENANCE = Object.freeze({
  package: "titleize",
  version: "4.0.0",
  commit: "2b0e933d7cda2e1938baa973a04b8398bd9ce9e2",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
