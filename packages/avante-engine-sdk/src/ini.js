/* R-617: adapter for the whole vendored ISC npm/ini part in vendor/ini.
   No vendor code enters Avante's MIT source tree.

   Node-only adapter because the vendor package is CommonJS and is loaded
   through createRequire. The runtime source uses no Node API. */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ini = require("../../../vendor/ini/lib/ini.js");

export const { parse, decode, stringify, encode, safe, unsafe } = ini;
export { ini };
export default ini;

export const INI_PROVENANCE = Object.freeze({
  package: "ini",
  version: "7.0.0",
  commit: "847941ced4fb8465f0ccb383fd8b15c7e5aa09fc",
  licence: "ISC",
  licenseSha256: "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b",
  nested: Object.freeze({}),
});
