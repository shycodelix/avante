/* R-624: adapter for the whole vendored MIT jshttp/forwarded part in
   vendor/forwarded. No vendor code enters Avante's MIT source tree.
   Node-only adapter because the vendor package is CommonJS. */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const forwarded = require("../../../vendor/forwarded/index.js");

export { forwarded };
export default forwarded;

export const FORWARDED_PROVENANCE = Object.freeze({
  package: "forwarded",
  version: "0.2.0",
  commit: "93d2f4c185edd14cb023632c0b216a9f08646ff1",
  licence: "MIT",
  licenseSha256: "bd47ce7b88c7759630d1e2b9fcfa170a0f1fde522be09e13fb1581a79d090400",
  nested: Object.freeze({}),
});
