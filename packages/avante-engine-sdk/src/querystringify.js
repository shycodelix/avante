/* R-778: adapter for the whole vendored MIT unshiftio/querystringify 2.2.0
   package in vendor/querystringify. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import querystringify from "../../../vendor/querystringify/index.js";

export { querystringify };
export default querystringify;

export const QUERYSTRINGIFY_PROVENANCE = Object.freeze({
  package: "querystringify",
  version: "2.2.0",
  commit: "73db95a504f988dce3f790e174e298ceb2b46a8e",
  licence: "MIT",
  licenseSha256: "3b2a6a268aa815dec121d614245e03b5c68db1f044d5b525e36db7d5dc7fb9c3",
  nested: Object.freeze({}),
});
