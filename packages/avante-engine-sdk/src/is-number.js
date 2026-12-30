/* R-644: adapter for the whole vendored MIT jonschlinkert/is-number part in
   vendor/is-number. No vendor code enters Avante's MIT source tree.
   Node-only ESM interop adapter: the vendored package is CommonJS with no
   browser build or browser export, so this adapter relies on Node's CJS
   interop. Browser safety is not claimed. */
import isNumber from "../../../vendor/is-number/index.js";

export { isNumber };
export default isNumber;

export const IS_NUMBER_PROVENANCE = Object.freeze({
  package: "is-number",
  version: "7.0.0",
  commit: "98e8ff1da1a89f93d1397a24d7413ed15421c139",
  licence: "MIT",
  licenseSha256: "35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2",
  nested: Object.freeze({}),
});
