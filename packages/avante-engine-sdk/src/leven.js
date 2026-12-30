/* R-658: adapter for the whole vendored MIT sindresorhus/leven
   part in vendor/leven. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored ESM runtime index.js is pure ESM and
   uses no Node API. Browser safety is source-level plus Node import; no browser
   run was made. */
import leven, { closestMatch } from "../../../vendor/leven/index.js";

export { leven, closestMatch };
export default leven;

export const LEVEN_PROVENANCE = Object.freeze({
  package: "leven",
  version: "4.1.0",
  commit: "235e7758c8ec95fc3a30ef32528ce1fa409c040a",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
