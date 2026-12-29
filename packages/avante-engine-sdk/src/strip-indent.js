/* R-636: adapter for the whole vendored MIT sindresorhus/strip-indent part in
   vendor/strip-indent. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import stripIndent, { dedent } from "../../../vendor/strip-indent/index.js";

export { stripIndent, dedent };
export default stripIndent;

export const STRIP_INDENT_PROVENANCE = Object.freeze({
  package: "strip-indent",
  version: "4.1.1",
  commit: "102b553f9efaec1c2451cd9ac2385269768f1fed",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
