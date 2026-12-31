/* R-763: adapter for the whole vendored MIT sindresorhus/array-union 3.0.1
   package in vendor/array-union. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arrayUnion from "../../../vendor/array-union/index.js";

export { arrayUnion };
export default arrayUnion;

export const ARRAY_UNION_PROVENANCE = Object.freeze({
  package: "array-union",
  version: "3.0.1",
  commit: "c9e401d946d70eb46149ad67973c911c6ad2a335",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
