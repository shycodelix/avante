# Absorb mri 1.2.0 (pass 73, R-548)

- Repo: https://github.com/lukeed/mri
- Commit: `e73e9f9d5b02124d14ac17dac2c4801687d3e99a` (`master`)
- Licence: MIT, `license.md` sha256 `306fa513e39b23a6e8747520de761809d206b99800ef41907b530226574c59ae`, copyright Luke Edwards
- Whole tree: `vendor/mri/` (15 files, 22498 bytes including `AVANTE-PROVENANCE.md`), no runtime dependencies, no install/postinstall/prepare script, no `.git` metadata
- Registry: `registry/vendor-repos.json` entry `mri`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`. Registry is 111 repos (99 whole-tree, 12 component-scoped); licences and notices are 160 entries.

## Call site

`packages/avante-engine-sdk/src/mri.js` is the adapter. It reads the exact `vendor/mri/src/index.js` source and loads it as an ES module through a data URL (the upstream package.json has no `"type": "module"`, so a direct `.js` import makes Node print a warning to stderr; the vendor tree stays untouched), then exposes `parseRemindFlags`, `flagValue` and `hasFlag`. `scripts/ava-remind.mjs` deletes its hand-written `arg`, `has`, `VALUE_FLAGS` and `freeArgs` parser and calls the adapter for the real reminder CLI, including the new `--list --status` filter from R-547.

mri stays a separate vendor part; no file from `vendor/mri` is copied into or mixed with Avante's MIT source.

## Proof

`scripts/test-mri.mjs` checks the whole tree, licence, provenance, inventory and pinned file hashes; proves the adapter matches the old parser on 200 seeded argv shapes plus edge shapes; checks the raw library call; and checks the CLI call site has no old local parser. `scripts/test-reminder-list-filter.mjs` and the reminder CLI tests still pass. Invariants: vendor tree stays whole and unmodified; value flags stay strings; boolean flags and free positional arguments keep their old behavior; `--list --status` rejects an unknown or missing value with exit 2 and no journal write; no vendor file is copied into MIT source; notices and licence entry match the registry.

## Limits

The absorb does not halve the changed area: the vendor tree, provenance, registry and notices add more lines than the local parser lines removed. It removes the hand-written flag parsing from the CLI into a small adapter, not duplicate vendor code. There is no speed target and no speed claim.
