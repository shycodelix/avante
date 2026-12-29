/* R-633: adapter for the whole vendored MIT sindresorhus/indent-string part in
   vendor/indent-string. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import indentString from "../../../vendor/indent-string/index.js";

export { indentString };
export default indentString;

export const INDENT_STRING_PROVENANCE = Object.freeze({
  package: "indent-string",
  version: "6.0.0",
  commit: "4d37be9198352c1ff458e377d60a88797f0cd666",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
