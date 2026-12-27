# Absorb xml-escape 1.1.0 (pass 71, R-544)

- Repo: https://github.com/miketheprogrammer/xml-escape
- Branch and pinned commit: `master` at commit `95f9b26b5146f6ef7f81b0cfe72392302ea65428`
- Version and licence: `1.1.0`, MIT (`LICENSE`, sha256 `7768598d48a074aab4a48fe3c551e54d8804e1f9aa53e5b036e013285b055816`)
- Whole tree: `vendor/xml-escape/` (7 files, 4794 bytes, including `AVANTE-PROVENANCE.md`), no runtime dependencies, no install/postinstall script, no `.git` metadata.
- Registry: `registry/vendor-repos.json` entry `xml-escape`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 109 repos (97 whole-tree, 12 component-scoped); licences and notices are 158 entries.

## Call site

`packages/avante-engine-sdk/src/xml-escape.js` is the adapter. It imports the vendored `xml-escape` and exposes `escapeXml(value)` with the same string conversion as the old helper: `xmlEscape(String(value))`.

`packages/avante-engine/src/seoul-district.js` had a hand-written `escapeXml` with a five-character map used by `renderSeoulDistrictSvg`. The old function and map are deleted. The SVG renderer now imports and calls the adapter. The five XML characters map to the same `&lt;`, `&gt;`, `&amp;`, `&quot;` and `&apos;` values, so generated district SVGs stay unchanged; a district id with markup is still escaped. No speed target.

## Tests

`scripts/test-xml-escape.mjs` checks the whole tree, licence, provenance, inventory and pinned hashes; proves the adapter equals the old escaper on 600 seeded strings and edge values (`null`, `undefined`, numbers, booleans); checks the adapter import; and checks the call site has no old helper and that `renderSeoulDistrictSvg` escapes a special district id. `scripts/test-seoul-district.mjs` still matches the committed map byte for byte. Invariants: vendor tree stays whole and unmodified; every XML special character maps the same as the old helper; ordinary text and Unicode are unchanged; SVG output cannot contain raw `<>&"'` from escaped labels; notices and licence entry match the registry.
