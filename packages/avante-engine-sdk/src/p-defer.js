/* R-640: adapter for the whole vendored MIT sindresorhus/p-defer part in
   vendor/p-defer. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import pDefer from "../../../vendor/p-defer/index.js";

export { pDefer };
export default pDefer;

export const P_DEFER_PROVENANCE = Object.freeze({
  package: "p-defer",
  version: "4.0.1",
  commit: "0f829029b6aae3f5699b1ea8838d3eea65fc98c2",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
