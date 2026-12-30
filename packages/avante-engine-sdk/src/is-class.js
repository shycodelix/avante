/* R-714: adapter for the whole vendored MIT miguelmota/is-class 0.0.9
   part in vendor/is-class. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored UMD main is-class.js is
   pure JavaScript with no Node API. Browser safety is source-level plus
   Node import; no browser run was made. */
import isClass from "../../../vendor/is-class/is-class.js";

export { isClass };
export default isClass;

export const IS_CLASS_PROVENANCE = Object.freeze({
  package: "is-class",
  version: "0.0.9",
  commit: "d38ee85cba43bc9f14838a05c24d6d7a3f52ce26",
  licence: "MIT",
  licenseSha256: "c7d7fd924636995d6460aa11341f8055de124ff8931c14073ddd3a2474ad5ebe",
  nested: Object.freeze({}),
});
