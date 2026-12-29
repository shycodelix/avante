/* R-642: adapter for the whole vendored MIT sindresorhus/filter-obj part in
   vendor/filter-obj. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
export { includeKeys, excludeKeys } from "../../../vendor/filter-obj/index.js";

export const FILTER_OBJ_PROVENANCE = Object.freeze({
  package: "filter-obj",
  version: "6.1.0",
  commit: "7bcfe43cb7bfa8fd553110e0a04043e73f5e78f9",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
