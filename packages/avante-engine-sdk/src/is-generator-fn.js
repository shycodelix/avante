/* R-713: adapter for the whole vendored MIT sindresorhus/is-generator-fn 3.0.0
   part in vendor/is-generator-fn. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isGeneratorFunction from "../../../vendor/is-generator-fn/index.js";

export { isGeneratorFunction };
export default isGeneratorFunction;

export const IS_GENERATOR_FN_PROVENANCE = Object.freeze({
  package: "is-generator-fn",
  version: "3.0.0",
  commit: "a0ca3f924419cc804e55fee55d9dcc95744bb8fe",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
