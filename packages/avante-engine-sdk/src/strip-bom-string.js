/* R-759: adapter for the whole vendored MIT jonschlinkert/strip-bom-string 1.0.0
   package in vendor/strip-bom-string. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import stripBomString from "../../../vendor/strip-bom-string/index.js";

export { stripBomString };
export default stripBomString;

export const STRIP_BOM_STRING_PROVENANCE = Object.freeze({
  package: "strip-bom-string",
  version: "1.0.0",
  commit: "c67b05e878ba2e0c586eb428cb470372ad001a80",
  licence: "MIT",
  licenseSha256: "aab63d733edfbb74393d94d75ece4ca89577d9f4a852a4cb18fb25cc8e254209",
  nested: Object.freeze({}),
});
