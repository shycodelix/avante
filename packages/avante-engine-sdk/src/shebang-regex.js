/* R-646: adapter for the whole vendored MIT sindresorhus/shebang-regex part in
   vendor/shebang-regex. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import shebangRegex from "../../../vendor/shebang-regex/index.js";

export { shebangRegex };
export default shebangRegex;

export const SHEBANG_REGEX_PROVENANCE = Object.freeze({
  package: "shebang-regex",
  version: "4.0.0",
  commit: "a2e85dfd79f7c6d45b2d63ba4989d245e5f8b64a",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
