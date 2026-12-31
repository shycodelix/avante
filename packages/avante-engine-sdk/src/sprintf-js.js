/* R-743: adapter for the whole vendored BSD-3-Clause alexei/sprintf.js 1.1.3
   package in vendor/sprintf-js. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS src/sprintf.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import sprintfJs from "../../../vendor/sprintf-js/src/sprintf.js";

const { sprintf, vsprintf } = sprintfJs; export { sprintf, vsprintf };
export default sprintfJs;

export const SPRINTF_JS_PROVENANCE = Object.freeze({
  package: "sprintf-js",
  version: "1.1.3",
  commit: "3a0d8c26d291b5bd9f1974877ecc50739921d6f5",
  licence: "BSD-3-Clause",
  licenseSha256: "f8287e4dd9480be58c56aca4a55c23b782c43a86e69aabad78fff4df0d29edef",
  nested: Object.freeze({}),
});
