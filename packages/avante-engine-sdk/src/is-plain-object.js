/* R-654: adapter for the whole vendored MIT jonschlinkert/is-plain-object part
   in vendor/is-plain-object. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored ESM runtime dist/is-plain-object.mjs
   is pure ESM and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import { isPlainObject } from "../../../vendor/is-plain-object/dist/is-plain-object.mjs";

export { isPlainObject };
export default isPlainObject;

export const IS_PLAIN_OBJECT_PROVENANCE = Object.freeze({
  package: "is-plain-object",
  version: "5.1.0",
  commit: "74620fdf57c9d2809c6b0d112bb12ceaae3d7308",
  licence: "MIT",
  licenseSha256: "4cd903859549d4b20b571041f96dfae1136ed079c476126268f9d7cc1b611150",
  nested: Object.freeze({}),
});
