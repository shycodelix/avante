/* R-610: adapter for the whole vendored ISC npm/node-semver part in
   vendor/semver. No vendor code enters Avante's MIT source tree.

   The adapter loads the published CommonJS entry through createRequire so the
   vendored tree stays intact. It is for Node release/update tooling. */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const semver = require("../../../vendor/semver/index.js");

export const {
  Comparator,
  RELEASE_TYPES,
  Range,
  SEMVER_SPEC_VERSION,
  SemVer,
  clean,
  cmp,
  coerce,
  compare,
  compareBuild,
  compareIdentifiers,
  compareLoose,
  diff,
  eq,
  gt,
  gte,
  gtr,
  inc,
  intersects,
  lt,
  lte,
  ltr,
  major,
  maxSatisfying,
  minSatisfying,
  minVersion,
  minor,
  neq,
  outside,
  parse,
  patch,
  prerelease,
  rcompare,
  rcompareIdentifiers,
  re,
  rsort,
  satisfies,
  simplifyRange,
  sort,
  src,
  subset,
  toComparators,
  tokens,
  truncate,
  valid,
  validRange,
} = semver;

export default semver;

export const SEMVER_PROVENANCE = Object.freeze({
  package: "semver",
  version: "7.8.6",
  commit: "b37b033b585ad5e575afeccadb426ea41bc6cea4",
  licence: "ISC",
  licenseSha256: "4ec3d4c66cd87f5c8d8ad911b10f99bf27cb00cdfcff82621956e379186b016b",
});
