/* R-768: adapter for the whole vendored MIT hzlmn/array-chunk 1.0.0
   package in vendor/array-chunk. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import arrayChunk from "../../../vendor/array-chunk/index.js";

export { arrayChunk };
export default arrayChunk;

export const ARRAY_CHUNK_PROVENANCE = Object.freeze({
  package: "array-chunk",
  version: "1.0.0",
  commit: "b09446548e27ed18c1ab73276762c8dec9bd04ee",
  licence: "MIT",
  licenseSha256: "62d724031843a6f3e35e6498a271dd51f630c00752dfded4f757d35bb6e7f594",
  nested: Object.freeze({}),
});
