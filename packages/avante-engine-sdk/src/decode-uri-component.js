/* R-670: adapter for the whole vendored MIT SamVerschueren/decode-uri-component
   0.5.1 part in vendor/decode-uri-component. No vendor code enters Avante's MIT
   source tree. Browser-safe ESM adapter: the vendored ESM runtime index.js is
   pure ESM and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import decodeUriComponent from "../../../vendor/decode-uri-component/index.js";

export { decodeUriComponent };
export default decodeUriComponent;

export const DECODE_URI_COMPONENT_PROVENANCE = Object.freeze({
  package: "decode-uri-component",
  version: "0.5.1",
  commit: "58ed85f5adc7cfaee5e49e4d52b067f172d0bcb6",
  licence: "MIT",
  licenseSha256: "ed7a9a0f74e43951b2520efe1a4349cb9ed5f3dff0b0f268e2e51a4d38df7ea4",
  nested: Object.freeze({}),
});
