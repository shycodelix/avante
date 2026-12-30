/* R-678: adapter for the whole vendored MIT jonschlinkert/longest 2.0.1
   part in vendor/longest. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript and
   uses no Node API. Browser safety is source-level plus Node import; no
   browser run was made. */
import longest from "../../../vendor/longest/index.js";

export { longest };
export default longest;

export const LONGEST_PROVENANCE = Object.freeze({
  package: "longest",
  version: "2.0.1",
  commit: "ac972ba4b20a4eb44ef119b8bc88cf20fa1aef22",
  licence: "MIT",
  licenseSha256: "f4a48aa8354a257785aa534bab2ac5ff2c2a98cd59cdf4a637bb68ee185683f7",
  nested: Object.freeze({}),
});
