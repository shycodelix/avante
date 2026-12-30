/* R-699: adapter for the whole vendored MIT segmentio/is-url 1.2.4
   part in vendor/is-url. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript
   and uses no Node API. Browser safety is source-level plus Node import;
   no browser run was made. */
import isUrl from "../../../vendor/is-url/index.js";

export { isUrl };
export default isUrl;

export const IS_URL_PROVENANCE = Object.freeze({
  package: "is-url",
  version: "1.2.4",
  commit: "d20482833e861b9a0c5bb3712dfe232efa75c87c",
  licence: "MIT",
  licenseSha256: "80957b522b0ea4ce24290953d74d818220c804d1f42cad02b8d7da1c12ce1fc1",
  nested: Object.freeze({}),
});
