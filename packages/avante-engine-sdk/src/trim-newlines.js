/* R-632: adapter for the whole vendored MIT sindresorhus/trim-newlines part in
   vendor/trim-newlines. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import { trimNewlines, trimNewlinesStart, trimNewlinesEnd } from "../../../vendor/trim-newlines/index.js";

export { trimNewlines, trimNewlinesStart, trimNewlinesEnd };
export default { trimNewlines, trimNewlinesStart, trimNewlinesEnd };

export const TRIM_NEWLINES_PROVENANCE = Object.freeze({
  package: "trim-newlines",
  version: "5.0.0",
  commit: "6980540ee683a660fd82cb1bda37bf1ebd989179",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
