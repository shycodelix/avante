/* R-790: Node-only adapter for the whole vendored MIT BinaryMuse/toml-node
   5.0.1 repository in vendor/toml. No vendor code enters Avante's MIT source
   tree. The vendored package is CommonJS and reads nothing outside its own
   files; this adapter is for Node build scripts, not browser bundles. */
import toml from "../../../vendor/toml/index.js";

export { toml };
export const parseToml = (text, options) => toml.parse(text, options);

/** The [package].version string from a Cargo.toml, or null when absent. */
export function cargoPackageVersion(text) {
  const version = parseToml(text)?.package?.version;
  return typeof version === "string" ? version : null;
}

/** The [features] table from a Cargo.toml, or an empty object when absent. */
export function cargoFeatures(text) {
  const features = parseToml(text)?.features;
  if (!features || typeof features !== "object" || Array.isArray(features)) return {};
  return features;
}

export const TOML_PROVENANCE = Object.freeze({
  package: "toml",
  version: "5.0.1",
  commit: "9ebfa698682500bbd30ce28e612ecc0208d9f70e",
  licence: "MIT",
  licenseSha256: "655fd92753bf55d35c30781173e8d6e6baaf9e1b6c8bb3d49ad742de1f9fb2f8",
  nested: Object.freeze({}),
});

export default toml;
