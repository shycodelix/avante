/* R-680: adapter for the whole vendored MIT davidmarkclements/fast-safe-stringify
   2.1.1 part in vendor/fast-safe-stringify. No vendor code enters Avante's MIT
   source tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import stringify from "../../../vendor/fast-safe-stringify/index.js";

export { stringify };
export const stableStringify = stringify.stable;
export default stringify;
export const FAST_SAFE_STRINGIFY_PROVENANCE = Object.freeze({
  package: "fast-safe-stringify",
  version: "2.1.1",
  commit: "98076ea2d8719e0c95c5d056ffd61f16ca53dbae",
  licence: "MIT",
  licenseSha256: "f0ffe1359ba08038bb99f194c80fbb4f2aae216e749e97b2cd6b006d1861e27b",
  nested: Object.freeze({}),
});
