/* R-693: adapter for the whole vendored MIT jonschlinkert/arr-union 3.1.0
   part in vendor/arr-union. No vendor code enters Avante's MIT source tree.
   Browser-safe ESM adapter: the vendored CJS index.js is pure JavaScript
   and uses no Node API. Browser safety is source-level plus Node import;
   no browser run was made. */
import arrUnion from "../../../vendor/arr-union/index.js";

export { arrUnion };
export default arrUnion;

export const ARR_UNION_PROVENANCE = Object.freeze({
  package: "arr-union",
  version: "3.1.0",
  commit: "ede857f5d5082467534e372fd3da45ce5e782e93",
  licence: "MIT",
  licenseSha256: "3672fb6ef1c214578dfee689643516c2685f61ab08d130517ca8ea24f383a840",
  nested: Object.freeze({}),
});
