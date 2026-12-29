/* R-631: adapter for the whole vendored MIT sindresorhus/camelcase part in
   vendor/camelcase. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import camelCase from "../../../vendor/camelcase/index.js";

export { camelCase };
export default camelCase;

export const CAMELCASE_PROVENANCE = Object.freeze({
  package: "camelcase",
  version: "10.0.1",
  commit: "78cb275991c513b7fc824a4ba8f6a99de021df57",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
