/* R-712: adapter for the whole vendored MIT sindresorhus/is-fn 3.0.0
   part in vendor/is-fn. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isFunction from "../../../vendor/is-fn/index.js";

export { isFunction };
export default isFunction;

export const IS_FN_PROVENANCE = Object.freeze({
  package: "is-fn",
  version: "3.0.0",
  commit: "b836d524750a1688e1ac26ad02d0534005e87eb4",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
