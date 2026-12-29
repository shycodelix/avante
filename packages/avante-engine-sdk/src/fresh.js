/* R-628: adapter for the whole vendored MIT jshttp/fresh part in vendor/fresh,
   plus its published dist build. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter. */
import { fresh, preconditionFailed, allowsRange } from "../../../vendor/fresh/dist/index.js";

export { fresh, preconditionFailed, allowsRange };
export default { fresh, preconditionFailed, allowsRange };

export const FRESH_PROVENANCE = Object.freeze({
  package: "fresh",
  version: "3.0.0",
  commit: "388c73ea2bfd40a5d4a9c367f37445b9885e92a6",
  licence: "MIT",
  licenseSha256: "a0ec0dab16b3666f24950f86d257930ac2ad475557b4bfe245620e0817d8a45d",
  nested: Object.freeze({}),
});
