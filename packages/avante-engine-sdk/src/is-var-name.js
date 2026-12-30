/* R-711: adapter for the whole vendored ISC shinnn/is-var-name 2.0.0
   part in vendor/is-var-name. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isVarName from "../../../vendor/is-var-name/index.js";

export { isVarName };
export default isVarName;

export const IS_VAR_NAME_PROVENANCE = Object.freeze({
  package: "is-var-name",
  version: "2.0.0",
  commit: "f84d226305ae3c0653b7d6b78b7059ccc901cb46",
  licence: "ISC",
  licenseSha256: "cf6736fe27dabec2eb1d2abfe94c30fbf56e8a590af74ba3c352b94bdeb0ae83",
  nested: Object.freeze({}),
});
