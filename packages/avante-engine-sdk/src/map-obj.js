/* R-643: adapter for the whole vendored MIT sindresorhus/map-obj part in
   vendor/map-obj. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import mapObject, { mapObjectSkip } from "../../../vendor/map-obj/index.js";

export { mapObject, mapObjectSkip };
export default mapObject;

export const MAP_OBJ_PROVENANCE = Object.freeze({
  package: "map-obj",
  version: "7.0.0",
  commit: "a5977f73a2b933443d849a897481dcf072344f21",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
