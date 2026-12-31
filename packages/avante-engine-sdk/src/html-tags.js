/* R-748: adapter for the whole vendored MIT sindresorhus/html-tags 5.1.0
   package in vendor/html-tags. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import htmlTags, { voidHtmlTags } from "../../../vendor/html-tags/index.js";

export { htmlTags, voidHtmlTags };
export default htmlTags;

export const HTML_TAGS_PROVENANCE = Object.freeze({
  package: "html-tags",
  version: "5.1.0",
  commit: "fb6a7256553d25b9daa7db4e4adcbaa819720fee",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
