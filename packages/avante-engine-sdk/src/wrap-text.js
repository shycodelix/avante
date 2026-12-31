/* R-773: adapter for the whole vendored MIT IonicaBizau/wrap-text 2.0.0
   package in vendor/wrap-text. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS lib/index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import wrapText from "../../../vendor/wrap-text/lib/index.js";

export { wrapText };
export default wrapText;

export const WRAP_TEXT_PROVENANCE = Object.freeze({
  package: "wrap-text",
  version: "2.0.0",
  commit: "9a35cd99d001f84fc594f2a89a40b67c100c44fc",
  licence: "MIT",
  licenseSha256: "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489",
  nested: Object.freeze({}),
});
