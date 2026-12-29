/* R-639: adapter for the whole vendored MIT sindresorhus/uint8array-extras part
   in vendor/uint8array-extras. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
export * from "../../../vendor/uint8array-extras/index.js";

export const UINT8ARRAY_EXTRAS_PROVENANCE = Object.freeze({
  package: "uint8array-extras",
  version: "1.6.0",
  commit: "339e05832ab40e45f505980524f053405276702f",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
