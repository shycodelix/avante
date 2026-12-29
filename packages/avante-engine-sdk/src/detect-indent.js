/* R-634: adapter for the whole vendored MIT sindresorhus/detect-indent part in
   vendor/detect-indent. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import detectIndent from "../../../vendor/detect-indent/index.js";

export { detectIndent };
export default detectIndent;

export const DETECT_INDENT_PROVENANCE = Object.freeze({
  package: "detect-indent",
  version: "8.0.0",
  commit: "3391c3a1ef3cde3aa73c853230d7119802fa0d13",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
