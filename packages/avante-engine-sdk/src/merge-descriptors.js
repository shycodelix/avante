/* R-735: adapter for the whole vendored MIT sindresorhus/merge-descriptors 2.0.0
   package in vendor/merge-descriptors. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import mergeDescriptors from "../../../vendor/merge-descriptors/index.js";

export { mergeDescriptors };
export default mergeDescriptors;

export const MERGE_DESCRIPTORS_PROVENANCE = Object.freeze({
  package: "merge-descriptors",
  version: "2.0.0",
  commit: "b497f611ec85031e00c2f3cdbb327a550028a7bf",
  licence: "MIT",
  licenseSha256: "70b126abc64d7ea06e1243349073935caa16fa47a41a571773ccf0b350b1d574",
  nested: Object.freeze({}),
});
