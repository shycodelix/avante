/* R-747: adapter for the whole vendored MIT jonschlinkert/array-slice 1.1.0
   package in vendor/array-slice. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arraySlice from "../../../vendor/array-slice/index.js";

export { arraySlice };
export default arraySlice;

export const ARRAY_SLICE_PROVENANCE = Object.freeze({
  package: "array-slice",
  version: "1.1.0",
  commit: "984db8fff30ec5f71f3ce308c320cf3e1fd89c41",
  licence: "MIT",
  licenseSha256: "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150",
  nested: Object.freeze({}),
});
