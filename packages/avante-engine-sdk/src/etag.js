/* R-627: adapter for the whole vendored MIT jshttp/etag part in vendor/etag,
   plus its published dist build. No vendor code enters Avante's MIT source tree.
   Node-only adapter because the vendor package uses node:buffer and node:crypto. */
import { etag } from "../../../vendor/etag/dist/index.js";

export { etag };
export default { etag };

export const ETAG_PROVENANCE = Object.freeze({
  package: "etag",
  version: "2.0.0",
  commit: "ea49ad3e60e0642954d277f88d9db018038717bc",
  licence: "MIT",
  licenseSha256: "a7996721249a136fbcfc1c201bcb5f414f38a701d4a24f28abe65e16cfcce813",
  nested: Object.freeze({}),
});
