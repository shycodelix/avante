/* R-686: adapter for the whole vendored MIT wooorm/is-hexadecimal 1.0.4
   part in vendor/is-hexadecimal. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isHexadecimal from "../../../vendor/is-hexadecimal/index.js";

export { isHexadecimal };
export default isHexadecimal;

export const IS_HEXADECIMAL_PROVENANCE = Object.freeze({
  package: "is-hexadecimal",
  version: "1.0.4",
  commit: "32211606f81b71f134830764d5079a45536cc8fd",
  licence: "MIT",
  licenseSha256: "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d",
  nested: Object.freeze({}),
});
