/* R-653: adapter for the whole vendored MIT jonschlinkert/isobject part
   in vendor/isobject. No vendor code enters Avante's MIT source tree.
   Node-only ESM interop adapter: the vendored package entry is CommonJS
   (index.cjs.js), its ESM source index.js is not loadable by Node because the
   package has no "type": "module", and there is no browser build or browser
   field. This adapter relies on Node's CJS interop. Browser safety is not
   claimed. */
import isObject from "../../../vendor/isobject/index.cjs.js";

export { isObject };
export default isObject;

export const ISOBJECT_PROVENANCE = Object.freeze({
  package: "isobject",
  version: "4.1.1",
  commit: "5095eb3cd1de505ef4ba6924a2d3cef4908902e6",
  licence: "MIT",
  licenseSha256: "0ead7e8cd8b0bc66a981ee69acaf1297ffa838cfce1b156a039bb24f997c0a27",
  nested: Object.freeze({}),
});
