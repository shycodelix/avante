/* R-679: adapter for the whole vendored MIT qix-/node-is-arrayish 0.3.4
   part in vendor/is-arrayish. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript and
   uses no Node API. Browser safety is source-level plus Node import; no
   browser run was made. */
import isArrayish from "../../../vendor/is-arrayish/index.js";

export { isArrayish };
export default isArrayish;

export const IS_ARRAYISH_PROVENANCE = Object.freeze({
  package: "is-arrayish",
  version: "0.3.4",
  commit: "db809c0ff45fa21ce3e22c3bbf435614aedad21d",
  licence: "MIT",
  licenseSha256: "92b07a2e5b0e051d37dde85042c736d6d551cfcbc0983f39d7ef903b3986bbc1",
  nested: Object.freeze({}),
});
