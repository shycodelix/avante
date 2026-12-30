/* R-651: adapter for the whole vendored MIT vercel/ms part in vendor/ms.
   No vendor code enters Avante's MIT source tree.
   Node-only ESM interop adapter: the vendored package is CommonJS with no
   browser build or browser export, so this adapter relies on Node's CJS
   interop. Browser safety is not claimed. */
import ms from "../../../vendor/ms/index.js";

export { ms };
export default ms;

export const MS_PROVENANCE = Object.freeze({
  package: "ms",
  version: "2.1.3",
  commit: "1c6264b795492e8fdecbc82cb8802fcfbfc08d26",
  licence: "MIT",
  licenseSha256: "1662fae9b5314d11cf51284e2dcd1f006a354f7343f08712a730fcff9a359801",
  nested: Object.freeze({}),
});
