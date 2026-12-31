/* R-752: adapter for the whole vendored MIT jonschlinkert/repeat-element 1.1.4
   package in vendor/repeat-element. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import repeatElement from "../../../vendor/repeat-element/index.js";

export { repeatElement };
export default repeatElement;

export const REPEAT_ELEMENT_PROVENANCE = Object.freeze({
  package: "repeat-element",
  version: "1.1.4",
  commit: "f2314f3fcf642c7c1c30cdefbd087a1da775e0d7",
  licence: "MIT",
  licenseSha256: "e7d1fee7347ffddccc5fd03327ffdb50f8c112be0d5016d62388a92c4ae6e7a9",
  nested: Object.freeze({}),
});
