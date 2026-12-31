/* R-756: adapter for the whole vendored MIT sindresorhus/detect-newline 4.0.1
   package in vendor/detect-newline. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import { detectNewline, detectNewlineGraceful } from "../../../vendor/detect-newline/index.js";

export { detectNewline, detectNewlineGraceful };
export default detectNewline;

export const DETECT_NEWLINE_PROVENANCE = Object.freeze({
  package: "detect-newline",
  version: "4.0.1",
  commit: "78057f25d73b201958ef7415ecde5d1ab662f2f2",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
