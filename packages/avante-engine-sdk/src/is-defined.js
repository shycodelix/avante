/* R-710: adapter for the whole vendored MIT bendrucker/is-defined 1.0.0
   part in vendor/is-defined. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isDefined from "../../../vendor/is-defined/index.js";

export { isDefined };
export default isDefined;

export const IS_DEFINED_PROVENANCE = Object.freeze({
  package: "is-defined",
  version: "1.0.0",
  commit: "a3ade5699a985aee44aa6583e3677ab26ada3147",
  licence: "MIT",
  licenseSha256: "f057f36739d53d228a746de4440c1e0c644ecde06d6beab45337d39c9d12a393",
  nested: Object.freeze({}),
});
