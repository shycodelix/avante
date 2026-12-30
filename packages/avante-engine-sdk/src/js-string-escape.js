/* R-676: adapter for the whole vendored MIT joliss/js-string-escape 1.0.1
   part in vendor/js-string-escape. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import jsStringEscape from "../../../vendor/js-string-escape/index.js";

export { jsStringEscape };
export default jsStringEscape;

export const JS_STRING_ESCAPE_PROVENANCE = Object.freeze({
  package: "js-string-escape",
  version: "1.0.1",
  commit: "66d3aff579a45fae65c3d9f8740e44009cdbda26",
  licence: "MIT",
  licenseSha256: "a883e20a0f4f5d3d5fc883ac9b725b05db26c3ea527a0a494770a92201b6b6ae",
  nested: Object.freeze({}),
});
