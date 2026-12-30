/* R-688: adapter for the whole vendored MIT wooorm/is-alphabetical 1.0.4
   part in vendor/is-alphabetical. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isAlphabetical from "../../../vendor/is-alphabetical/index.js";

export { isAlphabetical };
export default isAlphabetical;

export const IS_ALPHABETICAL_PROVENANCE = Object.freeze({
  package: "is-alphabetical",
  version: "1.0.4",
  commit: "a2b5486bec2543d16782b2d56f79e70bd1075c51",
  licence: "MIT",
  licenseSha256: "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d",
  nested: Object.freeze({}),
});
