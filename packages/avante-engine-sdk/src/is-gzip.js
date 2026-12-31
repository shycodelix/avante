/* R-720: adapter for the whole vendored MIT kevva/is-gzip 2.0.0
   part in vendor/is-gzip. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isGzip from "../../../vendor/is-gzip/index.js";

export { isGzip };
export default isGzip;

export const IS_GZIP_PROVENANCE = Object.freeze({
  package: "is-gzip",
  version: "2.0.0",
  commit: "13dab7c877787bd5cff9de5482b1736f00df99c6",
  licence: "MIT",
  licenseSha256: "69dee148a2cc470554dfa7142e830662062394d0fe67cddd379aba90dc60d6b3",
  nested: Object.freeze({}),
});
