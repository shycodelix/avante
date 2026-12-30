/* R-685: adapter for the whole vendored MIT sindresorhus/is-fullwidth-code-point
   3.0.0 part in vendor/is-fullwidth-code-point. No vendor code enters Avante's
   MIT source tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isFullwidthCodePoint from "../../../vendor/is-fullwidth-code-point/index.js";

export { isFullwidthCodePoint };
export default isFullwidthCodePoint;

export const IS_FULLWIDTH_CODE_POINT_PROVENANCE = Object.freeze({
  package: "is-fullwidth-code-point",
  version: "3.0.0",
  commit: "80e5e314d86e5f76bd1b0573aa9d33e615a372db",
  licence: "MIT",
  licenseSha256: "48da2f39e100d4085767e94966b43f4fa95ff6a0698fba57ed460914e35f94a0",
  nested: Object.freeze({}),
});
