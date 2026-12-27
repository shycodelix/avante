/* Adapter for the whole MIT @sindresorhus/fnv1a repository in vendor/fnv1a (4.0.0).

   The vendor package returns a BigInt; Avante's frame checksum is a 32-bit
   unsigned integer, so the adapter converts the 32-bit result to Number. */
import fnv1a from "../../../vendor/fnv1a/index.js";

/** FNV-1a 32-bit unsigned hash of a byte array, matching the old local helper. */
export function fnv1a32(bytes) {
  return Number(fnv1a(bytes, { size: 32 }));
}
