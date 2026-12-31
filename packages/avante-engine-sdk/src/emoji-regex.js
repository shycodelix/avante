/* R-741: adapter for the whole vendored MIT mathiasbynens/emoji-regex 11.0.0
   package in vendor/emoji-regex. No vendor code enters Avante's MIT source
   tree. Browser-safe ESM adapter: the vendored ESM index.mjs is
   pure JavaScript with no Node API. Browser safety is source-level
   plus Node import; no browser run was made. */
import emojiRegex from "../../../vendor/emoji-regex/index.mjs";

export { emojiRegex };
export default emojiRegex;

export const EMOJI_REGEX_PROVENANCE = Object.freeze({
  package: "emoji-regex",
  version: "11.0.0",
  commit: "28a10d9e23663582faed522853d2ddae38868ca9",
  licence: "MIT",
  licenseSha256: "483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a",
  nested: Object.freeze({}),
});
