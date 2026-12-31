/* R-749: adapter for the whole vendored MIT sindresorhus/split-on-first 4.0.0
   package in vendor/split-on-first. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import splitOnFirst from "../../../vendor/split-on-first/index.js";

export { splitOnFirst };
export default splitOnFirst;

export const SPLIT_ON_FIRST_PROVENANCE = Object.freeze({
  package: "split-on-first",
  version: "4.0.0",
  commit: "7ef74ece990d3f424bb1128daf44b5a49202b290",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
