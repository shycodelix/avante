/* R-641: adapter for the whole vendored MIT sindresorhus/p-is-promise part in
   vendor/p-is-promise. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import isPromise from "../../../vendor/p-is-promise/index.js";

export { isPromise };
export default isPromise;

export const P_IS_PROMISE_PROVENANCE = Object.freeze({
  package: "p-is-promise",
  version: "4.0.0",
  commit: "e4ca18e2cdde865e0809b0e97e5803436918528d",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
