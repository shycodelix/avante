/* R-681: adapter for the whole vendored MIT mathiasbynens/cssesc 3.0.0
   part in vendor/cssesc. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS cssesc.js is pure JavaScript
   and uses no Node API. Browser safety is source-level plus Node import;
   no browser run was made. */
import cssesc from "../../../vendor/cssesc/cssesc.js";

export { cssesc };
export default cssesc;

export const CSSESC_PROVENANCE = Object.freeze({
  package: "cssesc",
  version: "3.0.0",
  commit: "cb894eb42f27c8d3cd793f16afe35b3ab38000a1",
  licence: "MIT",
  licenseSha256: "483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a",
  nested: Object.freeze({}),
});
