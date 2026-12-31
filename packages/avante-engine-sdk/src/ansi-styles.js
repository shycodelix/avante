/* R-738: adapter for the whole vendored MIT chalk/ansi-styles 7.0.0
   package in vendor/ansi-styles. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import ansiStyles from "../../../vendor/ansi-styles/index.js";

export { ansiStyles };
export default ansiStyles;

export const ANSI_STYLES_PROVENANCE = Object.freeze({
  package: "ansi-styles",
  version: "7.0.0",
  commit: "c1c3dd4e017a2938807aaff0d361f46d086aeab7",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
