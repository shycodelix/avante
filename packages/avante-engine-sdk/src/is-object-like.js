/* R-706: adapter for the whole vendored MIT bendrucker/is-object-like 1.0.1
   part in vendor/is-object-like. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isObjectLike from "../../../vendor/is-object-like/index.js";

export { isObjectLike };
export default isObjectLike;

export const IS_OBJECT_LIKE_PROVENANCE = Object.freeze({
  package: "is-object-like",
  version: "1.0.1",
  commit: "b213b92d50044eca24095fb837b76b3f5e720fb5",
  licence: "MIT",
  licenseSha256: "f057f36739d53d228a746de4440c1e0c644ecde06d6beab45337d39c9d12a393",
  nested: Object.freeze({}),
});
