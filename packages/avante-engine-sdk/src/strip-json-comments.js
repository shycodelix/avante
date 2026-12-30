/* R-657: adapter for the whole vendored MIT sindresorhus/strip-json-comments
   part in vendor/strip-json-comments. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored ESM runtime index.js is pure ESM and
   uses no Node API. Browser safety is source-level plus Node import; no browser
   run was made. */
import stripJsonComments from "../../../vendor/strip-json-comments/index.js";

export { stripJsonComments };
export default stripJsonComments;

export const STRIP_JSON_COMMENTS_PROVENANCE = Object.freeze({
  package: "strip-json-comments",
  version: "5.1.0",
  commit: "fb80504e71684a1e61eafc619edd8ba357c05470",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
