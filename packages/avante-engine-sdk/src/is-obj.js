/* R-635: adapter for the whole vendored MIT sindresorhus/is-obj part in
   vendor/is-obj. No vendor code enters Avante's MIT source tree.
   Separate from is-plain-obj; the two helpers have different semantics.
   Browser-safe pure ESM adapter; published source files are used directly. */
import isObject from "../../../vendor/is-obj/index.js";

export { isObject };
export default isObject;

export const IS_OBJ_PROVENANCE = Object.freeze({
  package: "is-obj",
  version: "3.0.0",
  commit: "ff6a675e0f51f7e200374b22c3558cb60dbe302a",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
