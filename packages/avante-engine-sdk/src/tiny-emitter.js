/* R-725: adapter for the whole vendored MIT scottcorgan/tiny-emitter 2.1.0
   part in vendor/tiny-emitter. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import TinyEmitter from "../../../vendor/tiny-emitter/index.js";

export { TinyEmitter };
export default TinyEmitter;

export const TINY_EMITTER_PROVENANCE = Object.freeze({
  package: "tiny-emitter",
  version: "2.1.0",
  commit: "a6026cc94da5d2d164104dd30586eee6bb4fb29c",
  licence: "MIT",
  licenseSha256: "aada4c7da6a5be46beadf9d4f40d7dba9e222e57180d46289b2bb9112e65daae",
  nested: Object.freeze({}),
});
