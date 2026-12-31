/* R-780: adapter for the whole vendored MIT leeoniya/uDSV 0.7.3
   package in vendor/udsv. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS dist/uDSV.cjs.js is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import udsv from "../../../vendor/udsv/dist/uDSV.cjs.js";

export { udsv };
export default udsv;

export const UDSV_PROVENANCE = Object.freeze({
  package: "udsv",
  version: "0.7.3",
  commit: "c11a444b26419b5a3c4db9c5c5400a4328e7741b",
  licence: "MIT",
  licenseSha256: "4ebb5c3e1e70e45ca531bcb89444b03379eebc41bea88ef29ef9ec8ed891b07d",
  nested: Object.freeze({}),
});
