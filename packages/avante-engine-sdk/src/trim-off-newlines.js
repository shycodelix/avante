/* R-755: adapter for the whole vendored MIT stevemao/trim-off-newlines 1.0.3
   package in vendor/trim-off-newlines. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import trimOffNewlines from "../../../vendor/trim-off-newlines/index.js";

export { trimOffNewlines };
export default trimOffNewlines;

export const TRIM_OFF_NEWLINES_PROVENANCE = Object.freeze({
  package: "trim-off-newlines",
  version: "1.0.3",
  commit: "c3b28d395cf249f77803e9e42e302d129e8b8a8f",
  licence: "MIT",
  licenseSha256: "7fc8259528842b80448511b520c421b4b86b238d2eac8f2cc9ffe2ef9793f832",
  nested: Object.freeze({}),
});
