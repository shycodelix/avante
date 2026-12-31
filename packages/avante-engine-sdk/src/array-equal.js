/* R-757: adapter for the whole vendored MIT sindresorhus/array-equal 2.0.0
   package in vendor/array-equal. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arrayEqual from "../../../vendor/array-equal/index.js";

export { arrayEqual };
export default arrayEqual;

export const ARRAY_EQUAL_PROVENANCE = Object.freeze({
  package: "array-equal",
  version: "2.0.0",
  commit: "78dc254249db512fee04c32b733cffd3bf768164",
  licence: "MIT",
  licenseSha256: "e6dde063cd9b9be71024a4e304edf09256b6b846a9c3bc10adc710eff45fcec9",
  nested: Object.freeze({}),
});
