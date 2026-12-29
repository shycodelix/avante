/* R-619: adapter for the whole vendored MIT sindresorhus/filenamify part in
   vendor/filenamify, including its nested filename-reserved-regex tree.
   No vendor code enters Avante's MIT source tree.

   Browser-safe pure ESM adapter: it imports the vendor browser entry
   filenamify.js directly and does not pull in filenamify-path.js (node:path). */
import filenamify from "../../../vendor/filenamify/filenamify.js";

export { filenamify };
export default filenamify;

export const FILENAMIFY_PROVENANCE = Object.freeze({
  package: "filenamify",
  version: "7.0.3",
  commit: "2036ef0f9030294b836499d93cdc6be6e952e84f",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({
    "filename-reserved-regex": Object.freeze({
      version: "4.1.0",
      commit: "46487991020fc94ba03ac908b90306a539247bad",
      licence: "MIT",
      licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
    }),
  }),
});
