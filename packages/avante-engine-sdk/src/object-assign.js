/* R-665: adapter for the whole vendored MIT sindresorhus/object-assign 4.1.1
   part in vendor/object-assign. No vendor code enters Avante's MIT source tree.
   Node-only ESM adapter: the vendored runtime index.js is CommonJS, so this
   relies on Node CJS interop. Browser safety is not claimed and no browser
   run was made. */
import assign from "../../../vendor/object-assign/index.js";

export { assign };
export default assign;

export const OBJECT_ASSIGN_PROVENANCE = Object.freeze({
  package: "object-assign",
  version: "4.1.1",
  commit: "a89774b252c91612203876984bbd6addbe3b5a0e",
  licence: "MIT",
  licenseSha256: "6fb9754611c20f6649f68805e8c990e83261f29316e29de9e6cedae607b8634c",
  nested: Object.freeze({}),
});
