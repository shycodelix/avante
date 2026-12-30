/* R-683: adapter for the whole vendored MIT juliangruber/isarray 2.0.5
   part in vendor/isarray. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript
   and uses no Node API. Browser safety is source-level plus Node import;
   no browser run was made. */
import isArray from "../../../vendor/isarray/index.js";

export { isArray };
export default isArray;

export const ISARRAY_PROVENANCE = Object.freeze({
  package: "isarray",
  version: "2.0.5",
  commit: "63ea4ca0a0d6b0574d6a470ebd26880c3026db4a",
  licence: "MIT",
  licenseSha256: "68f12f6e2c33688699249c01d8f9623c534da20aa71989c57b061b7bc1676d14",
  nested: Object.freeze({}),
});
