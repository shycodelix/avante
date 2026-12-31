/* R-771: adapter for the whole vendored MIT sindresorhus/array-shuffle 4.1.0
   package in vendor/array-shuffle. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import { arrayShuffle, arrayToShuffled } from "../../../vendor/array-shuffle/index.js";

export { arrayShuffle, arrayToShuffled };
export default arrayToShuffled;

export const ARRAY_SHUFFLE_PROVENANCE = Object.freeze({
  package: "array-shuffle",
  version: "4.1.0",
  commit: "7a3bd16755529d8b2caebe357a74d71a7e5f022c",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
