/* R-616: adapter for the whole vendored MIT jshttp/negotiator part in
   vendor/negotiator, including its nested content-type tree.
   No vendor code enters Avante's MIT source tree.

   The vendor package is CommonJS, so this adapter loads it through
   createRequire and is Node-only. The runtime source uses no Node API. */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Negotiator = require("../../../vendor/negotiator/index.js");

export { Negotiator };
export default Negotiator;

export const NEGOTIATOR_PROVENANCE = Object.freeze({
  package: "negotiator",
  version: "1.1.0",
  commit: "14b0a7b88e7e7bb1cae38681195951bff29ca2fd",
  licence: "MIT",
  licenseSha256: "553d4d20029a24e315b428a1a54a9e109eaa340f2e958a4f50a92362c2c4070b",
  nested: Object.freeze({
    "content-type": Object.freeze({
      version: "2.1.0",
      commit: "8c2fedda8b40bd519c3ca49cc2a80aebaa1446e3",
      licence: "MIT",
      licenseSha256: "257aed98914108e91a337912727b6a802eef218248507f74b76faffaff517a38",
    }),
  }),
});
