/* R-723: adapter for the whole vendored MIT sindresorhus/is-webp 2.0.0
   part in vendor/is-webp. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isWebp from "../../../vendor/is-webp/index.js";

export { isWebp };
export default isWebp;

export const IS_WEBP_PROVENANCE = Object.freeze({
  package: "is-webp",
  version: "2.0.0",
  commit: "c5b5eff2b315c9100edec30354af06aee5797e41",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
