/* R-704: adapter for the whole vendored MIT hemanth/is-iterable 1.1.2
   part in vendor/is-iterable. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isIterable from "../../../vendor/is-iterable/index.js";

export { isIterable };
export default isIterable;

export const IS_ITERABLE_PROVENANCE = Object.freeze({
  package: "is-iterable",
  version: "1.1.2",
  commit: "9b4fdd7ba9d8f94e9d38f058272d4d685fa7251a",
  licence: "MIT",
  licenseSha256: "a630036221455fa3ec4224a919c00da89fc5442118d36549ed1cc06d1a31b0d1",
  nested: Object.freeze({}),
});
