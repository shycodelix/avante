/* R-709: adapter for the whole vendored ISC emilbayes/is-domain-name 1.0.1
   part in vendor/is-domain-name. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored CJS index.js is pure
   JavaScript and uses no Node API. Browser safety is source-level plus Node
   import; no browser run was made. */
import isDomainName from "../../../vendor/is-domain-name/index.js";

export { isDomainName };
export default isDomainName;

export const IS_DOMAIN_NAME_PROVENANCE = Object.freeze({
  package: "is-domain-name",
  version: "1.0.1",
  commit: "dfc2cdb11e6cea752dec06745a0af7851a5bffae",
  licence: "ISC",
  licenseSha256: "7fe7c7caf20567222be41181726760fa469d0442c3c3de3b8f6c61cbec48a114",
  nested: Object.freeze({}),
});
