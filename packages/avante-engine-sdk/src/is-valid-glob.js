/* R-698: adapter for the whole vendored MIT jonschlinkert/is-valid-glob 1.0.0
   part in vendor/is-valid-glob. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isValidGlob from "../../../vendor/is-valid-glob/index.js";

export { isValidGlob };
export default isValidGlob;

export const IS_VALID_GLOB_PROVENANCE = Object.freeze({
  package: "is-valid-glob",
  version: "1.0.0",
  commit: "3eca5b021e1e21cf5ee120a39373f664cd8c54af",
  licence: "MIT",
  licenseSha256: "f9f40678b97b1a6aa62cb1f2166d8169bd7ee0616e48db2cdc4618feea9f97f6",
  nested: Object.freeze({}),
});
