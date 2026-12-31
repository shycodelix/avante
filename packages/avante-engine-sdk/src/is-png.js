/* R-724: adapter for the whole vendored MIT sindresorhus/is-png 3.0.1
   part in vendor/is-png. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isPng from "../../../vendor/is-png/index.js";

export { isPng };
export default isPng;

export const IS_PNG_PROVENANCE = Object.freeze({
  package: "is-png",
  version: "3.0.1",
  commit: "b410a545b1d1767a7499958289f6eb70eeb267c2",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
