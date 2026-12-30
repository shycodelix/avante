/* R-692: adapter for the whole vendored MIT regexhq/filename-regex 2.0.1
   part in vendor/filename-regex. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import filenameRegex from "../../../vendor/filename-regex/index.js";

export { filenameRegex };
export default filenameRegex;

export const FILENAME_REGEX_PROVENANCE = Object.freeze({
  package: "filename-regex",
  version: "2.0.1",
  commit: "821fec482acdb1ce3f23a804ce8a86724d02b4e6",
  licence: "MIT",
  licenseSha256: "768ad4389c32b8043e2716b25f85a18943613fce0b1a0fecd2f42a24a7ca6a1e",
  nested: Object.freeze({}),
});
