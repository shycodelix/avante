/* R-660: adapter for the whole vendored MIT sindresorhus/lowercase-keys
   part in vendor/lowercase-keys. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored ESM runtime index.js is pure ESM and
   uses no Node API. Browser safety is source-level plus Node import; no browser
   run was made. */
import lowercaseKeys from "../../../vendor/lowercase-keys/index.js";

export { lowercaseKeys };
export default lowercaseKeys;

export const LOWERCASE_KEYS_PROVENANCE = Object.freeze({
  package: "lowercase-keys",
  version: "4.0.1",
  commit: "ad1f8f14777d2f27d516005d62f88e918eb656e5",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
