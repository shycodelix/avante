/* R-607: adapter for the whole vendored MIT @jridgewell/resolve-uri part in
   vendor/resolve-uri. No vendor code enters Avante's MIT source tree. */
import resolveUri from "../../../vendor/resolve-uri/dist/resolve-uri.mjs";

export { resolveUri };
export default resolveUri;

export const RESOLVE_URI_PROVENANCE = Object.freeze({
  package: "@jridgewell/resolve-uri",
  version: "3.1.3",
  commit: "74c25446288322038f23f3d0aa4cc7252f50ce0a",
  licence: "MIT",
  licenseSha256: "b8778b155bfde5a28b023a558753c0fa058a52bb9de35c343c250be1bbcdedab",
});
