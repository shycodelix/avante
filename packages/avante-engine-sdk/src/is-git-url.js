/* R-718: adapter for the whole vendored MIT jonschlinkert/is-git-url 1.0.0
   part in vendor/is-git-url. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CommonJS index.js is pure
   JavaScript with no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isGitUrl from "../../../vendor/is-git-url/index.js";

export { isGitUrl };
export default isGitUrl;

export const IS_GIT_URL_PROVENANCE = Object.freeze({
  package: "is-git-url",
  version: "1.0.0",
  commit: "396965ffabf2f46656c8af4c47bef1d69f09292e",
  licence: "MIT",
  licenseSha256: "768ad4389c32b8043e2716b25f85a18943613fce0b1a0fecd2f42a24a7ca6a1e",
  nested: Object.freeze({}),
});
