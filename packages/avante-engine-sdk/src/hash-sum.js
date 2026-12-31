/* R-745: adapter for the whole vendored MIT bevacqua/hash-sum 2.0.0
   package in vendor/hash-sum. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS hash-sum.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import hashSum from "../../../vendor/hash-sum/hash-sum.js";

export { hashSum };
export default hashSum;

export const HASH_SUM_PROVENANCE = Object.freeze({
  package: "hash-sum",
  version: "2.0.0",
  commit: "6b528bacaa7e1c9031cd649c718f4106a17e827d",
  licence: "MIT",
  licenseSha256: "8e07dd904e9341d592acf2a11b34ee64ef559773bc77e89a51f509eae654a6cc",
  nested: Object.freeze({}),
});
