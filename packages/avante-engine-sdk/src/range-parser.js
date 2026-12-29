/* R-625: adapter for the whole vendored MIT jshttp/range-parser part in
   vendor/range-parser, plus its published dist build. No vendor code enters
   Avante's MIT source tree. Browser-safe pure ESM adapter. */
import { parse, format, combineRanges } from "../../../vendor/range-parser/dist/index.js";

export { parse, format, combineRanges };
export default { parse, format, combineRanges };

export const RANGE_PARSER_PROVENANCE = Object.freeze({
  package: "range-parser",
  version: "2.0.0",
  commit: "a493aad9561a69c44e90051fa4d75d4ad48aed7c",
  licence: "MIT",
  licenseSha256: "f655e6291356ec0de7a8f0e69f294961a2cea86678ec94588be1e6a492e278ab",
  nested: Object.freeze({}),
});
