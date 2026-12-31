/* R-782: adapter for the whole vendored MIT sindresorhus/normalize-url 10.0.0
   package in vendor/normalize-url. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import normalizeUrl from "../../../vendor/normalize-url/index.js";

export { normalizeUrl };
export default normalizeUrl;

export const NORMALIZE_URL_PROVENANCE = Object.freeze({
  package: "normalize-url",
  version: "10.0.0",
  commit: "5d0151dd3a702f96becc90241331259d5642b735",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
