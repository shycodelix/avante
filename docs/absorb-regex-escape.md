# Absorb Ionică Bizău/regex-escape.js 5.0.0 (pass 78, R-558)

- Repo: https://github.com/IonicaBizau/regex-escape.js
- Branch and pinned commit: `master` at commit `87eb8e3a16ae2f931638c701596404fd82fd9b21`
- Version and licence: `5.0.0`, MIT (`LICENSE`, sha256 `09451ac317211f2aa5bc2a555afb9e76272c9af574efc6a3de9997f200e6b584`)
- Whole tree: `vendor/regex-escape/` (9 upstream files plus `AVANTE-PROVENANCE.md`, no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `regex-escape`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 116 repos (104 whole-tree, 12 component-scoped); licences and notices are 165 entries.

## Call site

`packages/avante-engine-sdk/src/regex-escape.js` is the adapter: `escapeRegexText(value)` calls the whole vendored `escape(String(value ?? ""))`.

`packages/avante-engine-sdk/src/ai-cli.js` had a hand-written one-line regex escape map (`escapeText`). It now imports `escapeRegexText as escapeText` and deletes that hand-written line; `composeReply()` keeps using it to strip an echoed prompt and ack prefix.

`packages/avante-engine-sdk/src/ava-voice.js` had an inline hand-written escape map inside `cleanCatchphrases()`. It now imports `escapeRegexText` and deletes the inline map.

The withdrawn regex-escape character class covers every character the old map covered plus hyphen and slash. In a `RegExp` constructed from a string, escaping hyphen and slash outside a character class does not change matching or replacement behavior; output strings without hyphen or slash are identical to the old map. Null and undefined still become an empty string. No speed target and no speed claim; this is a correctness-preserving replacement.

## Tests

`scripts/test-regex-escape.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter equals the raw vendor module and behaves like the old escape map on 800 seeded strings plus null, undefined, number and boolean inputs (with exact old-map output when no hyphen or slash appears); checks 600 seeded pattern/haystack test and replace pairs; checks both call sites import the adapter, delete the old maps, and that `composeReply()` and `cleanCatchphrases()` keep their behavior. Existing voice, CLI and absorb tests still pass. Invariants: the vendor tree stays whole and unmodified; escaped patterns match their literal and preserve old matching and replacement semantics; no vendor file is copied into MIT source; notices and licence entry match the registry.

## Limits

The absorb does not halve the changed area: the vendor tree, provenance, registry and notices add far more lines than the two hand-written escape sites removed. It replaces those inline maps with the library call behind one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
