/* R-659: adapter for the whole vendored MIT sindresorhus/escape-goat
   part in vendor/escape-goat. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored ESM runtime index.js is pure ESM and
   uses no Node API. Browser safety is source-level plus Node import; no browser
   run was made. */
import { htmlEscape, htmlUnescape } from "../../../vendor/escape-goat/index.js";

export { htmlEscape, htmlUnescape };

export const ESCAPE_GOAT_PROVENANCE = Object.freeze({
  package: "escape-goat",
  version: "5.0.0",
  commit: "4a65718c16a75d2ec92a1275f6c637ed7908ecd4",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
