/* R-622: adapter for the whole vendored MIT is-absolute-url part in
   vendor/is-absolute-url. No vendor code enters Avante's MIT source tree.

   Browser-safe pure ESM adapter importing the vendor browser entry only. */
import isAbsoluteUrl from "../../../vendor/is-absolute-url/index.js";

export { isAbsoluteUrl };
export default isAbsoluteUrl;

export const IS_ABSOLUTE_URL_PROVENANCE = Object.freeze({
  package: "is-absolute-url",
  version: "5.0.0",
  commit: "76c6aff8bd56c55977f37ec71a5d9562bd55ea64",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
