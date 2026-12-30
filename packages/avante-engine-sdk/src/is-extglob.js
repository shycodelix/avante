/* R-672: adapter for the whole vendored MIT micromatch/is-extglob 2.1.1
   part in vendor/is-extglob. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript and
   uses no Node API. Browser safety is source-level plus Node import; no
   browser run was made. */
import isExtglob from "../../../vendor/is-extglob/index.js";

export { isExtglob };
export default isExtglob;

export const IS_EXTGLOB_PROVENANCE = Object.freeze({
  package: "is-extglob",
  version: "2.1.1",
  commit: "39ca9f3b937a86f70bd7a00cc30ee6d3a7ddbbb9",
  licence: "MIT",
  licenseSha256: "73b5283588baa142c5baaef5f56d3e8fdea7a30b214e8c5737e87640f882453a",
  nested: Object.freeze({}),
});
