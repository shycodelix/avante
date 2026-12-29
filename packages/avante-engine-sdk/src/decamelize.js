/* R-629: adapter for the whole vendored MIT sindresorhus/decamelize part in
   vendor/decamelize. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import decamelize from "../../../vendor/decamelize/index.js";

export { decamelize };
export default decamelize;

export const DECAMELIZE_PROVENANCE = Object.freeze({
  package: "decamelize",
  version: "7.0.0",
  commit: "48866469ca1793e1f163a964fc77e839f5038a3f",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
