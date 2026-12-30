/* R-663: adapter for the whole vendored MIT json5/json5 2.2.3 part in
   vendor/json5. No vendor code enters Avante's MIT source tree.
   Node-only ESM adapter: the vendored runtime is CommonJS (lib/index.js uses
   require), so this relies on Node CJS interop. Browser safety is not claimed
   and no browser run was made. */
import json5 from "../../../vendor/json5/lib/index.js";

export const parse = json5.parse;
export const stringify = json5.stringify;
export { json5 };
export default json5;

export const JSON5_PROVENANCE = Object.freeze({
  package: "json5",
  version: "2.2.3",
  commit: "c3a75242772a5026a49c4017a16d9b3543b62776",
  licence: "MIT",
  licenseSha256: "53e59feb13058722d977c699eb0407c7bce2f93c949b681bbd2ff31698535927",
  nested: Object.freeze({}),
});
