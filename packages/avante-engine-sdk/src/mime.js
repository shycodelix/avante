/* R-612: adapter for the whole vendored MIT broofa/mime part in vendor/mime.
   No vendor code enters Avante's MIT source tree.

   The adapter re-exports the browser-safe ESM default mime instance. */
import mime from "../../../vendor/mime/dist/src/index.js";

export { mime };
export default mime;

export const MIME_PROVENANCE = Object.freeze({
  package: "mime",
  version: "4.1.2",
  commit: "f2e2240c96e64ea60dcbfb9cff54aeda24126b2b",
  licence: "MIT",
  licenseSha256: "68e28d2ab9d180b8fc3d93fac0cc3e5275e4d19a23ab3dcf5458cf4e31e2233b",
});
