/* R-765: adapter for the whole vendored MIT sindresorhus/split-lines 3.0.0
   package in vendor/split-lines. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import splitLines from "../../../vendor/split-lines/index.js";

export { splitLines };
export default splitLines;

export const SPLIT_LINES_PROVENANCE = Object.freeze({
  package: "split-lines",
  version: "3.0.0",
  commit: "149eec42a2e946321ea2b2e5cc6b2df9a4c04653",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
