/* R-671: adapter for the whole vendored MIT sindresorhus/is-retry-allowed
   3.0.0 part in vendor/is-retry-allowed. No vendor code enters Avante's MIT
   source tree. Browser-safe ESM adapter: the vendored pure ESM index.js uses
   no Node API. Browser safety is source-level plus Node import; no browser
   run was made. */
import isRetryAllowed from "../../../vendor/is-retry-allowed/index.js";

export { isRetryAllowed };
export default isRetryAllowed;

export const IS_RETRY_ALLOWED_PROVENANCE = Object.freeze({
  package: "is-retry-allowed",
  version: "3.0.0",
  commit: "6f5ef8c4b28d9d333f9a796d31ec68377a0c826e",
  licence: "MIT",
  licenseSha256: "f1a592365975e533851daadd56db86e5739764b713a3afba65dd660415832243",
  nested: Object.freeze({}),
});
