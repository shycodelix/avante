/* R-687: adapter for the whole vendored MIT wooorm/is-whitespace-character
   1.0.4 part in vendor/is-whitespace-character. No vendor code enters Avante's
   MIT source tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isWhitespaceCharacter from "../../../vendor/is-whitespace-character/index.js";

export { isWhitespaceCharacter };
export default isWhitespaceCharacter;

export const IS_WHITESPACE_CHARACTER_PROVENANCE = Object.freeze({
  package: "is-whitespace-character",
  version: "1.0.4",
  commit: "433a8149f14c0a1db3a66224b2757ef9f8611e94",
  licence: "MIT",
  licenseSha256: "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d",
  nested: Object.freeze({}),
});
