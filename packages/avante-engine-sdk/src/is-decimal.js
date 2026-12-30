/* R-689: adapter for the whole vendored MIT wooorm/is-decimal 1.0.4
   part in vendor/is-decimal. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript
   and uses no Node API. Browser safety is source-level plus Node import;
   no browser run was made. */
import isDecimal from "../../../vendor/is-decimal/index.js";

export { isDecimal };
export default isDecimal;

export const IS_DECIMAL_PROVENANCE = Object.freeze({
  package: "is-decimal",
  version: "1.0.4",
  commit: "eccc588e219ad3067099fc5f5f2e3950eccdc41e",
  licence: "MIT",
  licenseSha256: "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d",
  nested: Object.freeze({}),
});
