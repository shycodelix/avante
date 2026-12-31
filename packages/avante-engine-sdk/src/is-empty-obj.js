/* R-760: adapter for the whole vendored MIT IonicaBizau/is-empty-obj 1.0.15
   package in vendor/is-empty-obj. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS lib/index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import isEmptyObj from "../../../vendor/is-empty-obj/lib/index.js";

export { isEmptyObj };
export default isEmptyObj;

export const IS_EMPTY_OBJ_PROVENANCE = Object.freeze({
  package: "is-empty-obj",
  version: "1.0.15",
  commit: "ec6319fdb2f1d623a0b8ab09e9ad219c4c5cdcd3",
  licence: "MIT",
  licenseSha256: "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489",
  nested: Object.freeze({}),
});
