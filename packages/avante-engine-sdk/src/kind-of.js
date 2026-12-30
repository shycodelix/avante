/* R-664: adapter for the whole vendored MIT jonschlinkert/kind-of 6.0.3 part
   in vendor/kind-of. No vendor code enters Avante's MIT source tree.
   Node-only ESM adapter: the vendored runtime index.js is CommonJS, so this
   relies on Node CJS interop. Browser safety is not claimed and no browser
   run was made. */
import kindOf from "../../../vendor/kind-of/index.js";

export { kindOf };
export default kindOf;

export const KIND_OF_PROVENANCE = Object.freeze({
  package: "kind-of",
  version: "6.0.3",
  commit: "abab085d65f7ee978011da8f135291892fcd97db",
  licence: "MIT",
  licenseSha256: "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150",
  nested: Object.freeze({}),
});
