/* R-776: adapter for the whole vendored MIT rawify/Fraction.js 5.2.2
   package in vendor/fraction.js. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS dist/fraction.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import Fraction from "../../../vendor/fraction.js/dist/fraction.js";

export { Fraction };
export default Fraction;

export const FRACTION_JS_PROVENANCE = Object.freeze({
  package: "fraction.js",
  version: "5.2.2",
  commit: "859b36ee3de85172343b1cee23f3fb5d018ed091",
  licence: "MIT",
  licenseSha256: "ea6916b674c353de0e9b84b9c91e3b3f8c620a1000d6a65662961b8a67840f19",
  nested: Object.freeze({}),
});
