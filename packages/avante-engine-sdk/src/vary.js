/* R-626: adapter for the whole vendored MIT jshttp/vary part in vendor/vary,
   plus its published dist build. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter. */
import { append, format, parse, vary } from "../../../vendor/vary/dist/index.js";

export { append, format, parse, vary };
export default { append, format, parse, vary };

export const VARY_PROVENANCE = Object.freeze({
  package: "vary",
  version: "2.0.0",
  commit: "d31197cae861dccf2f635a805cc91a4aaf745eb5",
  licence: "MIT",
  licenseSha256: "bd47ce7b88c7759630d1e2b9fcfa170a0f1fde522be09e13fb1581a79d090400",
  nested: Object.freeze({}),
});
