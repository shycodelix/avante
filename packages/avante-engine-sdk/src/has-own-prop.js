/* R-751: adapter for the whole vendored MIT sindresorhus/has-own-prop 3.1.0
   package in vendor/has-own-prop. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import hasOwnProperty from "../../../vendor/has-own-prop/index.js";

export { hasOwnProperty };
export default hasOwnProperty;

export const HAS_OWN_PROP_PROVENANCE = Object.freeze({
  package: "has-own-prop",
  version: "3.1.0",
  commit: "b71c34da65e95fdab6ca1e1d9399fbdd11cc2a63",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
