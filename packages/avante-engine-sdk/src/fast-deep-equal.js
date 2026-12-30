/* R-652: adapter for the whole vendored MIT epoberezkin/fast-deep-equal part
   in vendor/fast-deep-equal. No vendor code enters Avante's MIT source tree.
   Node-only ESM interop adapter: the vendored package is CommonJS with no
   ESM export, and its published files have no browser field or browser build.
   This adapter relies on Node's CJS interop. Browser safety is not claimed. */
import equal from "../../../vendor/fast-deep-equal/index.js";

export { equal };
export default equal;

export const FAST_DEEP_EQUAL_PROVENANCE = Object.freeze({
  package: "fast-deep-equal",
  version: "3.1.5",
  commit: "3317885ecadeddb501c373187b6591f00778cc41",
  licence: "MIT",
  licenseSha256: "7bf9b2de73a6b356761c948d0e9eeb4be6c1270bd04c79cd489c1e400ffdfc1a",
  nested: Object.freeze({}),
});
