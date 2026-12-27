# Absorb jfromaniello/url-join 6.0.1 (pass 79, R-560)

- Repo: https://github.com/jfromaniello/url-join
- Branch and pinned commit: `main` at commit `55fbbcea22334cbd6dbc1638cfdaaa7fb6d9c46a`
- Version and licence: `6.0.1`, MIT (`LICENSE`, sha256 `08e017f066892c56857a93c2168b37222091ad080ca9384972fd5040daf174f4`)
- Whole tree: `vendor/url-join/` (12 upstream files plus `AVANTE-PROVENANCE.md`, no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `url-join`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 117 repos (105 whole-tree, 12 component-scoped); licences and notices are 166 entries.

## Call site

`packages/avante-engine-sdk/src/url-join.js` is the adapter: `joinUrl(...parts)` calls the whole vendored `urlJoin(...parts)`.

`packages/avante-engine-sdk/src/local-lane.js` had two hand-written URL templates: `${lane.baseUrl}/models` in `probeLocalLane()` and `${lane.baseUrl}/chat/completions` in `createLocalLaneClient()`. It now imports `joinUrl` and uses `joinUrl(lane.baseUrl, "models")` and `joinUrl(lane.baseUrl, "chat/completions")`, deleting both templates.

`packages/avante-engine-sdk/src/telegram-bot.js` had a hand-written Bot API template `${root}/bot${key}/${method}` in `createTelegramBotTransport()`. It now imports `joinUrl` and uses `joinUrl(root, \`bot${key}\`, method)`, deleting the template.

For the base URLs accepted by the local lane and Telegram transport (host, optional port, optional single-slash path, trailing slashes stripped), the joined URL is byte-for-byte identical to the old templates. The adapter normalizes repeated slashes and query/hash separators for callers that need that; the removed templates did not handle repeated slashes or query/hash joining. R-562 adds a guard for literal `&` in the configured base: the adapter protects the first part's ampersands through the vendor normalization and restores them, so `/r&d/models` stays `/r&d/models` and an existing `%26` is not double-encoded. No speed target and no speed claim; this is a correctness-preserving replacement.

## Tests

`scripts/test-url-join.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter equals the raw vendor and the old local-lane and Telegram URL templates across seeded host/path/tail/token/method inputs; checks both call sites import the adapter, delete the old templates, and that `probeLocalLane()`, `createLocalLaneClient().ask()` and `createTelegramBotTransport().sendMessage()` issue the same request URLs. Existing local lane and Telegram tests still pass. Invariants: the vendor tree stays whole and unmodified; joined local and Telegram URLs stay identical for accepted base URLs; no vendor file is copied into MIT source; notices and licence entry match the registry.

## Limits

The absorb does not halve the changed area: the vendor tree, provenance, registry and notices add far more lines than the three hand-written URL templates removed. It replaces those templates with the library call behind one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
