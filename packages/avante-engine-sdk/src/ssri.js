/* R-618: adapter for the whole vendored ISC npm/ssri part in vendor/ssri,
   including its nested ISC minipass tree.
   No vendor code enters Avante's MIT source tree.

   Node-only: ssri uses node:crypto and streams through CommonJS minipass,
   and this adapter loads the vendor package through createRequire. */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ssri = require("../../../vendor/ssri/lib/index.js");

export const {
  parse,
  stringify,
  fromHex,
  fromData,
  fromStream,
  checkData,
  checkStream,
  integrityStream,
  create,
} = ssri;
export { ssri };
export default ssri;

export const SSRI_PROVENANCE = Object.freeze({
  package: "ssri",
  version: "14.0.0",
  commit: "b70a4da34d0ead6cf258b5499298f727e3cbc4b5",
  licence: "ISC",
  licenseSha256: "3749709146345fa15546aaba4e3ab1b3b92a4d930077b5bc32d90815cb63afaf",
  nested: Object.freeze({
    minipass: Object.freeze({
      version: "7.0.3",
      commit: "8d95dcac2d3e769bbb8e66d721ce8359a1380d42",
      licence: "ISC",
      licenseSha256: "833faa18ac4b83a6372c05b3643d0d44ecd27d6627b8cd19b0f48fe74260cf39",
    }),
  }),
});
