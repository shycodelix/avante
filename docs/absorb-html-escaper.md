# Absorb WebReflection/html-escaper 3.0.3 (pass 77, R-556)

- Repo: https://github.com/WebReflection/html-escaper
- Branch and pinned commit: `master` at commit `c6e2b50d7b6f486afb3ddc92bfcfec89857b75d7`
- Version and licence: `3.0.3`, MIT (`LICENSE.txt`, sha256 `27d06bbb2eb031be8aa376868a2e1f11b6acba938d4cc8e1234b66b9739c54a3`)
- Whole tree: `vendor/html-escaper/` (14 upstream files plus `AVANTE-PROVENANCE.md`, no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `html-escaper`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 115 repos (103 whole-tree, 12 component-scoped); licences and notices are 164 entries.

## Call site

`packages/avante-engine-sdk/src/html-escaper.js` is the adapter: `escapeHtmlText(value)` calls the whole vendored `escape(String(value ?? ""))`.

`packages/avante-engine-sdk/src/proposal-tools.js` had a hand-written one-line HTML escape map in `renderProposalHtml()` (`const esc = ... replace(/[&<>"']/g, ...)`). It now imports `escapeHtmlText as esc` and deletes that hand-written line. The mapping for `&`, `<`, `>`, double quote and apostrophe is unchanged, including null or undefined turning into an empty string. No speed target and no speed claim; this is a correctness-preserving replacement.

## Tests

`scripts/test-html-escaper.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter and raw vendor output equal the old escape map on 800 seeded strings plus null, undefined, number and boolean inputs; checks the call site has no old escape map and imports the adapter; and checks `renderProposalHtml()` escapes client, goal and post title fields without leaking raw tags. Existing proposal tests still pass. Invariants: the vendor tree stays whole and unmodified; escaped output is identical for every tested string; raw markup never enters the deck; no vendor file is copied into MIT source; notices and licence entry match the registry.

## Limits

The absorb does not halve the changed area: the vendor tree, provenance, registry and notices add far more lines than the one hand-written escape-map line removed. It replaces that inline map with the library call behind one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
