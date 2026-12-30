/* R-708: adapter for the whole vendored MIT miguelmota/is-base64 1.1.0
   part in vendor/is-base64. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored UMD main is-base64.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isBase64 from "../../../vendor/is-base64/is-base64.js";

export { isBase64 };
export default isBase64;

export const IS_BASE64_PROVENANCE = Object.freeze({
  package: "is-base64",
  version: "1.1.0",
  commit: "d50ec27f0eb22b74c7c04c3374713d88b75d778a",
  licence: "MIT",
  licenseSha256: "defeef50f92084933084afb33482f105809ed9f282c89bdd0e28022679e2b11d",
  nested: Object.freeze({}),
});
