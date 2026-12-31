/* R-734: adapter for the whole vendored BSD-3-Clause feross/ieee754 1.2.1
   package in vendor/ieee754. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import ieee754 from "../../../vendor/ieee754/index.js";

const { read, write } = ieee754; export { ieee754, read, write };
export default ieee754;

export const IEEE754_PROVENANCE = Object.freeze({
  package: "ieee754",
  version: "1.2.1",
  commit: "b60d148be9cad718f9ff007c211c2427cdc180a4",
  licence: "BSD-3-Clause",
  licenseSha256: "18d45466ba3253deae04667e267a91ea8de8548f18c1125264d1c9db28194cc1",
  nested: Object.freeze({}),
});
