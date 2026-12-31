/* R-739: adapter for the whole vendored MIT jonschlinkert/array-unique 0.3.2
   package in vendor/array-unique. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arrayUnique from "../../../vendor/array-unique/index.js";

export { arrayUnique };
export default arrayUnique;

export const ARRAY_UNIQUE_PROVENANCE = Object.freeze({
  package: "array-unique",
  version: "0.3.2",
  commit: "5dd2bcce28a0bb1e02d163003a775d6982675012",
  licence: "MIT",
  licenseSha256: "73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a",
  nested: Object.freeze({}),
});
