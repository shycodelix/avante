/* R-779: adapter for the whole vendored MIT thlorenz/sql-escape-string 1.1.0
   package in vendor/sql-escape-string. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS sql-escape-string.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import escapeString from "../../../vendor/sql-escape-string/sql-escape-string.js";

export { escapeString };
export default escapeString;

export const SQL_ESCAPE_STRING_PROVENANCE = Object.freeze({
  package: "sql-escape-string",
  version: "1.1.0",
  commit: "496768a2c9d00662e24afb8500140a70e8c31a2f",
  licence: "MIT",
  licenseSha256: "a2e19265f99903753f8b0cbc3327b8ea09bc912905755601d5e1e8124025bcbc",
  nested: Object.freeze({}),
});
