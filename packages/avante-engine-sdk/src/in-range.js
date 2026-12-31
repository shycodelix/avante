/* R-767: adapter for the whole vendored MIT sindresorhus/in-range 3.0.0
   package in vendor/in-range. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import inRange from "../../../vendor/in-range/index.js";

export { inRange };
export default inRange;

export const IN_RANGE_PROVENANCE = Object.freeze({
  package: "in-range",
  version: "3.0.0",
  commit: "babef63474651323161b92ffae35166dcb3d204c",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
