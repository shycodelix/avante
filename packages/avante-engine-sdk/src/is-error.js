/* R-701: adapter for the whole vendored MIT mk-pmb/is-error-js 2.2.2
   part in vendor/is-error. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript
   and uses no Node API. Browser safety is source-level plus Node import;
   no browser run was made. */
import isError from "../../../vendor/is-error/index.js";

export { isError };
export default isError;

export const IS_ERROR_PROVENANCE = Object.freeze({
  package: "is-error",
  version: "2.2.2",
  commit: "eb9f8288a8917f84227488e6057b69b254e13dff",
  licence: "MIT",
  licenseSha256: "aa0723af232be8bf3b2f937f788909c1596d3ac613c4b3ce9403bbc00034e518",
  nested: Object.freeze({}),
});
