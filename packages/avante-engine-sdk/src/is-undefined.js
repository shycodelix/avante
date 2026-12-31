/* R-761: adapter for the whole vendored MIT IonicaBizau/is-undefined 1.0.13
   package in vendor/is-undefined. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS lib/index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import isUndefined from "../../../vendor/is-undefined/lib/index.js";

export { isUndefined };
export default isUndefined;

export const IS_UNDEFINED_PROVENANCE = Object.freeze({
  package: "is-undefined",
  version: "1.0.13",
  commit: "12c6bf0bad59157f87aa0c573b9783e6bde43177",
  licence: "MIT",
  licenseSha256: "5ba3ec22a45526d85143fc4de9a1b653c970b3fd472888494847361d11f0b489",
  nested: Object.freeze({}),
});
