/* R-649: adapter for the whole vendored MIT sindresorhus/is-docker part in
   vendor/is-docker. No vendor code enters Avante's MIT source tree.
   Node-only ESM adapter: vendored runtime imports node:fs and reads Linux
   marker files. Browser safety is not claimed. */
import isDocker from "../../../vendor/is-docker/index.js";

export { isDocker };
export default isDocker;

export const IS_DOCKER_PROVENANCE = Object.freeze({
  package: "is-docker",
  version: "4.0.0",
  commit: "59379f14b6dda26a0167fce55d80bf546857f92d",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
