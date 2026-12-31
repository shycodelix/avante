/* R-717: adapter for the whole vendored MIT sindresorhus/is-observable 3.0.0
   part in vendor/is-observable. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isObservable from "../../../vendor/is-observable/index.js";

export { isObservable };
export default isObservable;

export const IS_OBSERVABLE_PROVENANCE = Object.freeze({
  package: "is-observable",
  version: "3.0.0",
  commit: "89da41f26c54167652ea766048efd5f01dc9cdc4",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
