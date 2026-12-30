/* R-694: adapter for the whole vendored MIT jonschlinkert/is-whitespace 0.3.0
   part in vendor/is-whitespace. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isWhitespace from "../../../vendor/is-whitespace/index.js";

export { isWhitespace };
export default isWhitespace;

export const IS_WHITESPACE_PROVENANCE = Object.freeze({
  package: "is-whitespace",
  version: "0.3.0",
  commit: "fd009cc73e8054b15a109bf1347dd76936e88df2",
  licence: "MIT",
  licenseSha256: "f3080fc4d4cab42d5fd0b589d87cc7dd35aa5e5b0f83a0bff8970d78540e08a6",
  nested: Object.freeze({}),
});
