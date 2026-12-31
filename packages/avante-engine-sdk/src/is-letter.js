/* R-716: adapter for the whole vendored MIT piecioshka/is-letter 2.0.0
   part in vendor/is-letter. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS src/index.js is
   pure JavaScript with no Node API. Browser safety is source-level plus
   Node import; no browser run was made. */
import isLetter from "../../../vendor/is-letter/src/index.js";

export { isLetter };
export default isLetter;

export const IS_LETTER_PROVENANCE = Object.freeze({
  package: "is-letter",
  version: "2.0.0",
  commit: "4132ad0381fbb22aa07ec69b43369ff5f950e790",
  licence: "MIT",
  licenseSha256: "033be93f3155997694e041edd391f2d7b50cb27e886460176bb4d2f5f6a4ec6e",
  nested: Object.freeze({}),
});
