/* R-690: adapter for the whole vendored MIT wooorm/is-word-character 1.0.4
   part in vendor/is-word-character. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isWordCharacter from "../../../vendor/is-word-character/index.js";

export { isWordCharacter };
export default isWordCharacter;

export const IS_WORD_CHARACTER_PROVENANCE = Object.freeze({
  package: "is-word-character",
  version: "1.0.4",
  commit: "c69ac2f7221ff5b515fd1f61424738dd6dcb96f2",
  licence: "MIT",
  licenseSha256: "ca4662cb5d1b738fbe5350c0d5485ba11773b4b7208974082ae6e129a52d631d",
  nested: Object.freeze({}),
});
