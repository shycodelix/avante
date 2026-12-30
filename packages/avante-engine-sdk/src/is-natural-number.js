/* R-691: adapter for the whole vendored MIT shinnn/is-natural-number.js 4.0.1
   part in vendor/is-natural-number. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isNaturalNumber from "../../../vendor/is-natural-number/index.js";

export { isNaturalNumber };
export default isNaturalNumber;

export const IS_NATURAL_NUMBER_PROVENANCE = Object.freeze({
  package: "is-natural-number",
  version: "4.0.1",
  commit: "a19fa22c16d1f2b9fafafbcf887efc3cbcd1ae81",
  licence: "MIT",
  licenseSha256: "4ceea53e36c7ff67a946e9905e50b41f350ef7b107c59afec9b91cbe97fbcaea",
  nested: Object.freeze({}),
});
