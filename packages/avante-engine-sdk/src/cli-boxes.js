/* R-740: adapter for the whole vendored MIT sindresorhus/cli-boxes 4.0.1
   package in vendor/cli-boxes. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import cliBoxes from "../../../vendor/cli-boxes/index.js";

export { cliBoxes };
export default cliBoxes;

export const CLI_BOXES_PROVENANCE = Object.freeze({
  package: "cli-boxes",
  version: "4.0.1",
  commit: "2ec47ff9e5cdb7792939073af98d47896c643609",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
