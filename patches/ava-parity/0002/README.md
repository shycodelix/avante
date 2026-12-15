# 0002 — settings control, applied and shown at once

Item 12. Commit `fbea3e8` on `freebuff/ava-parity` (on top of 0001).
Ledger row R-100. Patch: `0002-settings.patch` (+852 / −1 over 11 files).

## Outcome

Ava changes the app's own settings (theme, colorway, sounds, sound volume, text
size, icon size, notifications, auto save) through the app's crash-safe store;
the store saves and notifies synchronously, the reply names every changed field
with its new value, and `settingsView()` carries the CSS variables and classes a
surface applies immediately.

## What changed

- `packages/avante-engine-sdk/src/settings.js`: eight-field table, value
  parsing and validation, natural-phrase and `key=value` request parser, atomic
  patch apply, `settingsView()`, `settingsCommand()`.
- `scripts/ava-settings.mjs`: CLI over `~/.avante/settings.json` (off-repo)
  reusing `createSettingsStore` and `SETTINGS_KEY`/`SETTINGS_BACKUP_KEY` from
  `packages/avante-app/src/settings.js`; `show`, `set`, `reset`, `check`, and
  `/settings ...`.
- `scripts/test-ava-settings.mjs`: synchronous apply, atomic refusal,
  idempotence, 40 seeded patches, crash-safe persistence, CLI check.
- `docs/ava-settings.md`, types, shim, exports, scripts and test-parts wiring.

## Speed target

None. No speed target and no timing claim. The change cannot be halved: the
field table, parser, view and store command are each required by one named
rule.

## Invariants and tests

1. A change is synchronous: for every field the listener has the new value
   before `settingsCommand` returns, and the reply names the field.
2. A bad change is total: one invalid field rejects the whole patch, no
   listener fires, stored bytes do not move.
3. A multi-field change notifies once.
4. Same value twice writes nothing, notifies nobody, says `no change`.
5. Persistence survives reload; a corrupt main falls back to the backup.
6. 40 seeded random patches land exactly in any field order.

## What is next / decisions

No site or desktop file is edited by this piece (the engine is the source
repo); a surface applies `view.cssVars` and `view.classes` on its own settings
store. The person decides when to wire that on the site. Motion is not a
setting: motion is never auto-lowered for anyone (Andy's rule, R-061).
