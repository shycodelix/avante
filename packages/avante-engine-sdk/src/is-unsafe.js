/* R-783: adapter for the whole vendored MIT NaturalIntelligence/is-unsafe 2.0.4
   package in vendor/is-unsafe. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM src/index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import isUnsafe, { HTML, XML, SVG, SQL, SQL_STRICT, SHELL, REDOS, NOSQL, LOG, VALID_CONTEXTS, whyUnsafe, allUnsafe } from "../../../vendor/is-unsafe/src/index.js";

export { isUnsafe, HTML, XML, SVG, SQL, SQL_STRICT, SHELL, REDOS, NOSQL, LOG, VALID_CONTEXTS, whyUnsafe, allUnsafe };
export default isUnsafe;

export const IS_UNSAFE_PROVENANCE = Object.freeze({
  package: "is-unsafe",
  version: "2.0.4",
  commit: "90f93ac66d772d0a7a3b5609e95872138be7dcb7",
  licence: "MIT",
  licenseSha256: "8e75fc0e776c62ccadb8178ece8d3daa9ba7601fb0a49b2dfb0ea9a7a5c0aa07",
  nested: Object.freeze({}),
});
