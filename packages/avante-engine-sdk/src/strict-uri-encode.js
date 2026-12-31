/* R-737: adapter for the whole vendored MIT kevva/strict-uri-encode 2.0.0
   package in vendor/strict-uri-encode. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import strictUriEncode from "../../../vendor/strict-uri-encode/index.js";

export { strictUriEncode };
export default strictUriEncode;

export const STRICT_URI_ENCODE_PROVENANCE = Object.freeze({
  package: "strict-uri-encode",
  version: "2.0.0",
  commit: "0b2dfae92f37618e1cb5f15911bb717e45b71385",
  licence: "MIT",
  licenseSha256: "e6fdf7ac2af533b4436d99aa75df32aa78690510f7d68a3e73e8576967298d2f",
  nested: Object.freeze({}),
});
