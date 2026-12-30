/* R-647: adapter for the whole vendored MIT sindresorhus/path-key part in
   vendor/path-key. No vendor code enters Avante's MIT source tree.
   Node-only ESM adapter: explicit env/platform options are pure, but omitted
   options read Node's process global. Browser safety is not claimed. */
import pathKey from "../../../vendor/path-key/index.js";

export { pathKey };
export default pathKey;

export const PATH_KEY_PROVENANCE = Object.freeze({
  package: "path-key",
  version: "4.0.0",
  commit: "d5ad08865acad539d2d64655f14987a7ad764451",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
