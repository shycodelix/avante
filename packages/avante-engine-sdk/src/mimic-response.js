/* R-736: adapter for the whole vendored MIT sindresorhus/mimic-response 4.0.0
   package in vendor/mimic-response. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import mimicResponse from "../../../vendor/mimic-response/index.js";

export { mimicResponse };
export default mimicResponse;

export const MIMIC_RESPONSE_PROVENANCE = Object.freeze({
  package: "mimic-response",
  version: "4.0.0",
  commit: "2cb991bc4801a88e0cff37768d41379fabaa8eef",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
