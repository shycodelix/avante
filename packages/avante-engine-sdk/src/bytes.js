/* R-726: adapter for the whole vendored MIT visionmedia/bytes.js 3.1.2
   package in vendor/bytes. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import bytes from "../../../vendor/bytes/index.js";

export { bytes };
export default bytes;

export const BYTES_PROVENANCE = Object.freeze({
  package: "bytes",
  version: "3.1.2",
  commit: "9ddc13b6c66e0cb293616fba246e05db4b6cef4d",
  licence: "MIT",
  licenseSha256: "e3b44af066615de2ea48d18d852d0762f18c0b2efcea714fa48a6f729d405b85",
  nested: Object.freeze({}),
});
