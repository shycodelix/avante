# 0010 — settings control (Ava part 12)

- Base: `b80d2c6` (master at the start of this pass)
- Content head: `da87683`
- Apply: `git apply patches/ava-parity/0010/0010-settings-control.patch`
- Lines: **+517 / −1** (7 files)

Ledger row: **R-116**.

## What it adds

Settings control as data, not `if` lines. `registry/settings.json` holds the
setting list and values; `packages/avante-engine-sdk/src/settings.js` is one
file-free shared module every entry point imports; `scripts/ava-settings.mjs` is
the CLI entry and the thin node loader. Six settings to start: theme, accent,
text size, sounds, transparency, blur.

- `assertSchema` / `defaults` / `settingById`: the table is validated, never a
  quiet default; defaults are exactly the table's.
- `coerce`: enum (value or synonym, case-free), bool (on/off/yes/no/1/0), number
  (parsed, clamped to range, snapped to step); a bad value is one clean line.
- `applySetting`: a new state with only the asked key changed; unknown id or bad
  value is a reason, never a throw; a no-op value reports `changed: false`.
- `parseSettingRequest`: a plain message → one `{ id, value }`, including a
  relative "larger"/"less" step. `describeChange` / `renderSettings` report.

## Tests

`scripts/test-ava-settings.mjs`, 10/10, wired into the `cores` part of
`scripts/test-parts.mjs`. `npm run typecheck` 0. Two bugs the property tests
caught were fixed before commit: a no-digit string coerced to 0, and the "big"
synonym swallowing a relative "bigger".

## Speed

No speed target: settings control is not a hot path. No before/after claim.

## Lines

New module and its table, docs, tests and CLI. Nothing existing was deleted, so
the change cannot be halved: **+517 / −1** over 7 files.

## Invariants (each proved in the test)

1. One key only — a change touches the asked setting and nothing else.
2. In range, on step — a number is always within `[min, max]` and on its step.
3. One clean line — an unknown setting or an impossible value is a reason, never
   a throw and never a silent default.
4. Defaults are the table's — every default comes from the schema.
