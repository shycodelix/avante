/* R-777: adapter for the whole vendored MIT pieroxy/lz-string 1.5.0
   package in vendor/lz-string. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS libs/lz-string.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import LZString from "../../../vendor/lz-string/libs/lz-string.js";

export { LZString };
export default LZString;

export const LZ_STRING_PROVENANCE = Object.freeze({
  package: "lz-string",
  version: "1.5.0",
  commit: "4a94308c1e684fb98866f7ba1288f3db6d9f8801",
  licence: "MIT",
  licenseSha256: "433fc9dfe659dbfb1e91eed8351f13651e97bfa3ac6d03394c3d63f61d4bbc80",
  nested: Object.freeze({}),
});
