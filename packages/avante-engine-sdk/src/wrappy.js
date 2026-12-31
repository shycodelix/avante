/* R-728: adapter for the whole vendored ISC npm/wrappy 1.0.2
   package in vendor/wrappy. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS wrappy.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import wrappy from "../../../vendor/wrappy/wrappy.js";

export { wrappy };
export default wrappy;

export const WRAPPY_PROVENANCE = Object.freeze({
  package: "wrappy",
  version: "1.0.2",
  commit: "71d91b6dc5bdeac37e218c2cf03f9ab55b60d214",
  licence: "ISC",
  licenseSha256: "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b",
  nested: Object.freeze({}),
});
