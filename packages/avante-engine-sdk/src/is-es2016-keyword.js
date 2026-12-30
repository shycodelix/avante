/* R-703: adapter for the whole vendored MIT inikulin/is-es2016-keyword 1.0.0
   part in vendor/is-es2016-keyword. No vendor code enters Avante's MIT
   source tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isES2016Keyword from "../../../vendor/is-es2016-keyword/index.js";

export { isES2016Keyword };
export default isES2016Keyword;

export const IS_ES2016_KEYWORD_PROVENANCE = Object.freeze({
  package: "is-es2016-keyword",
  version: "1.0.0",
  commit: "576b00a77b5361f993da996091bf1778ff6780b6",
  licence: "MIT",
  licenseSha256: "df3485e14d750bbd53e64077802077f1ddf0570c02c31c72470bbe3d63759038",
  nested: Object.freeze({}),
});
