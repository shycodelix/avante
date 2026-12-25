/* R-416/R-418: adapter for the whole vendored MIT nanoid part.
   No vendor code enters Avante's MIT source tree. */
import { customAlphabet, nanoid } from "../../../vendor/nanoid/index.js";

export const NANOID = Object.freeze({
  repo: "https://github.com/ai/nanoid",
  pin: "194748e3074ecf4252bde95afabf28141b83aade",
  version: "6.0.2",
  licence: "MIT",
  sourcePath: "vendor/nanoid/index.js",
  maxLength: 64,
});

function checkSize(size) {
  if (!Number.isInteger(size) || size < 1 || size > NANOID.maxLength) {
    throw new Error(`nanoid: size must be an integer from 1 to ${NANOID.maxLength}`);
  }
}

/** Make a URL-safe secure random ID. */
export function newId(size = 21) {
  checkSize(size);
  return nanoid(size);
}

/** Make a URL-safe ID from a caller-supplied alphabet. */
export function newIdFromAlphabet(alphabet, size = 21) {
  if (typeof alphabet !== "string" || alphabet.length === 0) {
    throw new Error("nanoid: alphabet must be a non-empty string");
  }
  checkSize(size);
  return customAlphabet(alphabet, size)();
}
