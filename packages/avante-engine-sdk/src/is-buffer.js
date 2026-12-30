/* R-684: adapter for the whole vendored MIT Feross/is-buffer 2.0.5
   part in vendor/is-buffer. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript
   and uses no Node API. Browser safety is source-level plus Node import;
   no browser run was made. */
import isBuffer from "../../../vendor/is-buffer/index.js";

export { isBuffer };
export default isBuffer;

export const IS_BUFFER_PROVENANCE = Object.freeze({
  package: "is-buffer",
  version: "2.0.5",
  commit: "ec4bf3415108e8971375e6717ad63dde752faebf",
  licence: "MIT",
  licenseSha256: "c7cc929b57080f4b9d0c6cf57669f0463fc5b39906344dfc8d3bc43426b30eac",
  nested: Object.freeze({}),
});
