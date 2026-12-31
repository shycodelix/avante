/* R-721: adapter for the whole vendored MIT sindresorhus/is-jpg 3.0.0
   part in vendor/is-jpg. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isJpg from "../../../vendor/is-jpg/index.js";

export { isJpg };
export default isJpg;

export const IS_JPG_PROVENANCE = Object.freeze({
  package: "is-jpg",
  version: "3.0.0",
  commit: "a1f9fc4dfaed76e043b54cfdf84361e2a1e7a354",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
