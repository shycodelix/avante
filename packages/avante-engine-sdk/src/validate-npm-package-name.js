/* R-621: adapter for the whole vendored ISC npm/validate-npm-package-name part in
   vendor/validate-npm-package-name. No vendor code enters Avante's MIT source tree.

   Node-only adapter because the vendor package is CommonJS and is loaded
   through createRequire. The runtime source uses no Node API. */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const validate = require("../../../vendor/validate-npm-package-name/lib/index.js");

export { validate };
export default validate;

export const VALIDATE_NPM_PACKAGE_NAME_PROVENANCE = Object.freeze({
  package: "validate-npm-package-name",
  version: "8.0.0",
  commit: "f26d9a9778fcc47bd44fd65f9991c9960e67b282",
  licence: "ISC",
  licenseSha256: "f3e1645267f7dd77ee6545283cc1766e5883e8fb3b5088fe2cfb995defbb3dde",
  nested: Object.freeze({}),
});
