/* R-648: adapter for the whole vendored MIT sindresorhus/is-stream part in
   vendor/is-stream. No vendor code enters Avante's MIT source tree.
   Browser-safe pure ESM adapter; published source files are used directly. */
import {
  isStream,
  isWritableStream,
  isReadableStream,
  isDuplexStream,
  isTransformStream,
} from "../../../vendor/is-stream/index.js";

export {
  isStream,
  isWritableStream,
  isReadableStream,
  isDuplexStream,
  isTransformStream,
};

export const IS_STREAM_PROVENANCE = Object.freeze({
  package: "is-stream",
  version: "4.0.1",
  commit: "0868e196b222faa5e4b58c86c5bc6c480a94a966",
  licence: "MIT",
  licenseSha256: "5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3",
  nested: Object.freeze({}),
});
