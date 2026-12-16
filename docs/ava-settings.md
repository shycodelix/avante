# Settings control (Ava part 12)

Ava changes a setting because Andy asked, shows what changed in one line, and
changes only that. The setting list and its values are **data** —
`registry/settings.json` — not a row of `if` lines, so a new setting is one JSON
entry and every surface has it at once.

## The two files

- `registry/settings.json` — the table. Each setting has an `id`, a `label`, a
  `type` (`enum`, `bool` or `number`), a `default`, a `group`, and the bounds its
  type needs: `values` (+ optional `synonyms`) for an enum, `min`/`max`/`step`
  (+ optional `unit`) for a number.
- `packages/avante-engine-sdk/src/settings.js` — the shared logic, file-free so
  every entry point (Telegram bot, Desktop OS chat, CLI, API, the Rust app)
  imports the same functions. The thin node loader that reads the table is
  `loadSettingsSchema` in `scripts/ava-settings.mjs`.

## The functions

| Function | What it does |
|---|---|
| `assertSchema(schema)` | Refuses a broken table (duplicate id, unknown type, an enum with no values, a number with no range). A value the table does not know is a broken table, not a quiet default. |
| `defaults(schema)` | The default state: every setting at its table default, and nothing else. |
| `coerce(setting, raw)` | A raw input → a valid value, or `{ ok: false, reason }`. Enum takes a value or a synonym, case-free; bool takes on/off, yes/no, true/false, 1/0; number is parsed, clamped to the range and snapped to the step. |
| `applySetting(schema, state, id, raw)` | A new state with only `id` changed, plus a `change` record. An unknown id or an impossible value is one clean line, never a throw. A value equal to the current one reports `changed: false` and leaves the state alone. |
| `describeChange(change)` | The one-line report: `Text size: normal → large`. |
| `renderSettings(schema, state)` | The settings list, in table order, with each value and its unit. |
| `parseSettingRequest(schema, text, state)` | A plain message → one `{ id, value }`, or `null`. It matches a setting by id or label, then a value: a bool word, an enum value or synonym, a number (with or without the unit), or a relative `larger`/`less` that moves one step along an ordered enum or a number. One change per message. |

## The CLI

```sh
node scripts/ava-settings.mjs list                 # every setting and its value
node scripts/ava-settings.mjs get textSize         # one value
node scripts/ava-settings.mjs set theme dark        # Theme: system → dark
node scripts/ava-settings.mjs say "make it larger"  # parse a message, then set
node scripts/ava-settings.mjs --check               # the table is valid
```

State is held in `memory/settings.json`, which only this user's host writes; no
setting value is a secret, so it is plain JSON.

## The four invariants, each proved

`scripts/test-ava-settings.mjs` (the `cores` part of `scripts/test-parts.mjs`):

1. **One key only** — a change touches the asked setting and nothing else
   (property over every setting; the input state is never mutated).
2. **In range, on step** — a number is always within `[min, max]` and on its
   step (property over below/above/non-multiple/unit-string inputs).
3. **One clean line** — an unknown setting or an impossible value is a reason,
   never a throw and never a silent default.
4. **Defaults are the table's** — every default comes from the schema.

## Speed

No speed target: settings control is not a hot path. No before/after claim.
