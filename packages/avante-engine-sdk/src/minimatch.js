/* R-608: adapter for the whole vendored ISC isaacs/minimatch part in
   vendor/minimatch. No vendor code enters Avante's MIT source tree.

   The adapter uses the published CommonJS build through createRequire so the
   vendored runtime and its nested brace-expansion/balanced-match packages stay
   in vendor/minimatch. It is for Node release/pin tooling, not browser code. */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const minimatchPackage = require("../../../vendor/minimatch/dist/commonjs/index.js");

export const {
  AST,
  GLOBSTAR,
  Minimatch,
  braceExpand,
  defaults,
  escape,
  filter,
  makeRe,
  match,
  minimatch,
  sep,
  unescape,
} = minimatchPackage;

export default minimatch;

export const MINIMATCH_PROVENANCE = Object.freeze({
  package: "minimatch",
  version: "9.0.9",
  commit: "8a10e473e2e0ff03c2d4de308f257093af2bce21",
  licence: "ISC",
  licenseSha256: "d11323827fa4edeaafc437cc5b91b6971b335f0127efeeb42bf5122fe8657e8f",
  runtimeDependencies: Object.freeze({
    "brace-expansion": Object.freeze({
      version: "2.0.2",
      commit: "a3efcee659ef0fb381e2b50d759c720900580a15",
      licence: "MIT",
      licenseSha256: "68f12f6e2c33688699249c01d8f9623c534da20aa71989c57b061b7bc1676d14",
    }),
    "balanced-match": Object.freeze({
      version: "1.0.2",
      commit: "c7412e09b95d6ad97fd1e2996f6adca7626a9ae8",
      licence: "MIT",
      licenseSha256: "a1bd5deadb6a06dd74efa852c1b8b23f63b67f2214fbe9c8bd591da51da69268",
    }),
  }),
});
