/* R-673: adapter for the whole vendored MIT jonschlinkert/is-primitive 3.0.1
   part in vendor/is-primitive. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript and
   uses no Node API. Browser safety is source-level plus Node import; no
   browser run was made. */
import isPrimitive from "../../../vendor/is-primitive/index.js";

export { isPrimitive };
export default isPrimitive;

export const IS_PRIMITIVE_PROVENANCE = Object.freeze({
  package: "is-primitive",
  version: "3.0.1",
  commit: "b22c524da5cbac075f14145780ec4b3637afd7dc",
  licence: "MIT",
  licenseSha256: "35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2",
  nested: Object.freeze({}),
});
