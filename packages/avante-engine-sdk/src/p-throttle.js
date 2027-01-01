/* R-789: adapter for the whole vendored MIT sindresorhus/p-throttle 8.1.1
   package in vendor/p-throttle. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import pThrottle from "../../../vendor/p-throttle/index.js";

export { pThrottle };
export default pThrottle;

export const P_THROTTLE_PROVENANCE = Object.freeze({
  package: "p-throttle",
  version: "8.1.1",
  commit: "09f6e9503dd590b9a3c9e33711ff65a23cf1032b",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
