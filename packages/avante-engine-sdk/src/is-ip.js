/* R-615: adapter for the whole vendored MIT sindresorhus/is-ip part in
   vendor/is-ip, including its nested runtime dependency trees.
   No vendor code enters Avante's MIT source tree.

   Node-only: nested time-span uses process.hrtime and function-timeout uses
   node:vm, so this adapter makes no browser-safety claim. */
import {
  ipVersion,
  isIP,
  isIPv4,
  isIPv6,
} from "../../../vendor/is-ip/index.js";

export { ipVersion, isIP, isIPv4, isIPv6 };

export const IS_IP_PROVENANCE = Object.freeze({
  package: "is-ip",
  version: "5.0.1",
  commit: "b8bc7acdf905168195d9e6892f9abbd65763fabd",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({
    "ip-regex": "5.0.0",
    "super-regex": "0.2.0",
    "time-span": "5.1.0",
    "clone-regexp": "3.0.0",
    "function-timeout": "0.1.0",
    "convert-hrtime": "5.0.0",
    "is-regexp": "3.1.0",
  }),
});
