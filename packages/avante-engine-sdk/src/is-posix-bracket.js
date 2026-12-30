/* R-677: adapter for the whole vendored MIT jonschlinkert/is-posix-bracket
   0.1.1 part in vendor/is-posix-bracket. No vendor code enters Avante's MIT
   source tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isPosixBracket from "../../../vendor/is-posix-bracket/index.js";

export { isPosixBracket };
export default isPosixBracket;

export const IS_POSIX_BRACKET_PROVENANCE = Object.freeze({
  package: "is-posix-bracket",
  version: "0.1.1",
  commit: "0de773f0d2dbc37f8a71667025809225f9a8e38c",
  licence: "MIT",
  licenseSha256: "7c780ed6eea810915c06e5db8718d6fa770c251824ea2578562f68b7becfc528",
  nested: Object.freeze({}),
});
