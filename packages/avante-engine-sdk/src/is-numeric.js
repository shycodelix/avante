/* R-719: adapter for the whole vendored MIT miguelmota/is-numeric 0.0.9
   part in vendor/is-numeric. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored UMD main is-numeric.js is
   pure JavaScript with no Node API. Browser safety is source-level plus
   Node import; no browser run was made. */
import isNumeric from "../../../vendor/is-numeric/is-numeric.js";

export { isNumeric };
export default isNumeric;

export const IS_NUMERIC_PROVENANCE = Object.freeze({
  package: "is-numeric",
  version: "0.0.9",
  commit: "0e4d69bd2f1a05d5cfd3d0920be7a370beae6313",
  licence: "MIT",
  licenseSha256: "defeef50f92084933084afb33482f105809ed9f282c89bdd0e28022679e2b11d",
  nested: Object.freeze({}),
});
