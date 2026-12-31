/* R-758: adapter for the whole vendored MIT sindresorhus/trim-left 2.0.0
   package in vendor/trim-left. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import trimLeft from "../../../vendor/trim-left/index.js";

export { trimLeft };
export default trimLeft;

export const TRIM_LEFT_PROVENANCE = Object.freeze({
  package: "trim-left",
  version: "2.0.0",
  commit: "9f6174b5d53886aeb4e49bb22d9a3293afff1998",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
