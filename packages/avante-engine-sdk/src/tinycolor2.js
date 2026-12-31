/* R-774: adapter for the whole vendored MIT bgrins/TinyColor 1.4.2
   package in vendor/tinycolor2. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS tinycolor.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import tinycolor from "../../../vendor/tinycolor2/tinycolor.js";

export { tinycolor };
export default tinycolor;

export const TINYCOLOR2_PROVENANCE = Object.freeze({
  package: "tinycolor2",
  version: "1.4.2",
  commit: "ff16c083d0598612cff9d1f98a3a06e8d9c82112",
  licence: "MIT",
  licenseSha256: "c6cb470a9ba0a50d57611aeec1f31da609c5aefdbee8eac7f289bcb0e30625fa",
  nested: Object.freeze({}),
});
