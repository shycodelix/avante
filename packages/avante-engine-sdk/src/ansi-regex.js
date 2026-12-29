/* R-611: adapter for the whole vendored MIT chalk/ansi-regex part in
   vendor/ansi-regex. No vendor code enters Avante's MIT source tree.

   The adapter re-exports the browser-safe ESM function. */
import ansiRegex from "../../../vendor/ansi-regex/index.js";

export { ansiRegex };
export default ansiRegex;

export const ANSI_REGEX_PROVENANCE = Object.freeze({
  package: "ansi-regex",
  version: "6.6.0",
  commit: "7e21a3e137887b61c7f4148992c220548577ba3a",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
});
