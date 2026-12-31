/* R-775: adapter for the whole vendored MIT taylorhakes/fecha 4.2.1
   package in vendor/fecha. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS lib/fecha.umd.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import fecha from "../../../vendor/fecha/lib/fecha.umd.js";

export { fecha };
export default fecha;

export const FECHA_PROVENANCE = Object.freeze({
  package: "fecha",
  version: "4.2.1",
  commit: "b0f5695f4ec48d79e381c056fc6f4dda29025b43",
  licence: "MIT",
  licenseSha256: "382372d4059c129f65cc19770c463bf3820701e2ff3f8b88666d806cdc803b1c",
  nested: Object.freeze({}),
});
