/* R-722: adapter for the whole vendored MIT sindresorhus/is-gif 4.0.1
   part in vendor/is-gif. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isGif from "../../../vendor/is-gif/index.js";

export { isGif };
export default isGif;

export const IS_GIF_PROVENANCE = Object.freeze({
  package: "is-gif",
  version: "4.0.1",
  commit: "6996c439a5a0d882b865a57e295585a01e5233e2",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
