# Absorb jonschlinkert/strip-comments 2.0.1 (pass 86, R-569)

- Repo: https://github.com/jonschlinkert/strip-comments
- Branch and pinned commit: `master` at commit `d225101be939ed9fbda3f3869855fc67f0309f85`
- Version and licence: `2.0.1`, MIT (`LICENSE`, sha256 `35bdd8a44339719441900fb50fbefc5e2dca1ca662cbaed7a687de842c8b70f2`)
- Whole tree: `vendor/strip-comments/` (76 upstream files plus `AVANTE-PROVENANCE.md`, 77 files, 87,991 bytes; no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata)
- Registry: `registry/vendor-repos.json` entry `strip-comments`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 120 repos (108 whole-tree, 12 component-scoped); licences and notices are 169 entries.

## Call sites

`packages/avante-engine-sdk/src/strip-comments.js` is the adapter: `stripComments(source)` calls the whole vendored `strip-comments` default with `String(source)` and `{ preserveNewlines: true }`, so comments stay stripped while line numbers match the original source.

`packages/avante-engine/src/design/motion-gate.js` had a hand-written 45-line scanner (`//`, block and CSS comments with quote handling). `lintMotion` now imports the adapter and the scanner body is deleted; the gate still exports `stripComments` for its existing callers and tests, and findings after multiline or inline block comments keep their original line.

`scripts/lib/datasource-gate.mjs` repeated a shorter regex comment stripper. `validateDatasources` now imports the same adapter and that duplicate helper is deleted. No vendor file is copied into MIT source.

## Tests

`scripts/test-strip-comments.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves 24 seeded adapter outputs equal raw vendor output with `preserveNewlines`, keep code/URLs/quoted comment text and line counts while dropping comments; checks motion lint ignores comments and preserves finding line numbers; and checks both call sites import the adapter and delete the hand-written helpers while the embedded mirror stays in sync. Existing `scripts/test-motion-gate.mjs` keeps its comments/line-number checks.

## Limits

This absorb does not halve the changed area: the 76-file vendor tree, provenance, registry, licence, notices, generated files and tests add far more lines than the two hand-written helpers removed. It replaces those helpers with the library call behind one small adapter, not duplicate vendor code. There is no speed target and no speed claim.
