/* Pass 44: adapter for the whole vendored MIT base64-js part; no vendor code in MIT source. */
import base64 from "../../../vendor/base64-js/index.js";

const bytesOf = (input) => input instanceof Uint8Array ? input : new TextEncoder().encode(String(input ?? ""));

export const base64Encode = (input) => base64.fromByteArray(bytesOf(input));
export const base64UrlEncode = (input) => base64Encode(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

export function base64Decode(input) {
  const raw = String(input ?? "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = raw + "=".repeat((4 - (raw.length % 4)) % 4);
  return base64.toByteArray(padded);
}
