/* R-753: adapter for the whole vendored MIT sindresorhus/trim-right 2.0.0
   package in vendor/trim-right. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import trimRight from "../../../vendor/trim-right/index.js";

export { trimRight };
export default trimRight;

export const TRIM_RIGHT_PROVENANCE = Object.freeze({
  package: "trim-right",
  version: "2.0.0",
  commit: "73ea799f19070ec45801c6c17f432d1ebf526bad",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
