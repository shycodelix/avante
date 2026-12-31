/* R-733: adapter for the whole vendored MIT jonathanong/ee-first 1.1.1
   package in vendor/ee-first. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import eeFirst from "../../../vendor/ee-first/index.js";

export { eeFirst };
export default eeFirst;

export const EE_FIRST_PROVENANCE = Object.freeze({
  package: "ee-first",
  version: "1.1.1",
  commit: "512e0ce4cc3643f603708f965a97b61b1a9c0441",
  licence: "MIT",
  licenseSha256: "965ef284f7f4c176842ec2e87fa13e79feed777d56d7a21a5a3b38f1bb6dc288",
  nested: Object.freeze({}),
});
