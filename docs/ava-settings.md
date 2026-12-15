# Settings control for Ava

Ava changes the app's own settings — theme, colourway, sounds, volume, text
size, icon size, notifications and auto save — and the result is applied and
named in the same call.

**No speed target** and no speed claim.

## The field table

| Key | Kind | Range / values | Default |
|---|---|---|---|
| `theme` | enum | `light`, `dark`, `system` | `light` |
| `colorway` | enum | `core`, `volt-cobalt`, `sunset-mint`, `carbon-lime` (`ui-rune` COLORWAY_IDS) | `core` |
| `sounds` | bool | on / off | `off` |
| `soundVolume` | int | 0–100 | `70` |
| `textSize` | int | 11–24 px | `15` |
| `iconSize` | int | 16–48 px | `24` |
| `notifications` | bool | on / off | `on` |
| `autoSave` | bool | on / off | `on` |

Every value is checked by `parseSettingValue()`: a wrong type, a number out of
range or an unknown enum name is a plain error. An unknown key is refused.

## What happens on a change

`settingsCommand("/settings …", { store })` parses the request, validates the
whole patch, calls `store.set(next)` **once**, and returns:

- `reply` — one line naming every changed field with its new value, or
  `no change: …` when nothing moved, or `settings stopped: …` on a refusal;
- `settings` — the store's values after the call;
- `changed` — the field keys that changed;
- `view` — `settingsView(settings)`: `classes` and `cssVars` (`--av-theme`,
  `--av-colorway`, `--av-text-size`, `--av-icon-size`, `--av-sound-volume`) a
  surface applies immediately.

`store` is the app's own crash-safe store from `packages/avante-app/src/settings.js`
(backup-first writes, listener notification, corrupt-main recovery). Because
`store.set()` notifies synchronously, a listener has already seen the new value
before `settingsCommand` returns — that is the "show the result at once"
guarantee, and a test checks it.

## Commands

```
node scripts/ava-settings.mjs show
node scripts/ava-settings.mjs set theme dark
node scripts/ava-settings.mjs set sounds=off textSize=18
node scripts/ava-settings.mjs reset
node scripts/ava-settings.mjs "/settings text size 18"
node scripts/ava-settings.mjs check
```

`/settings` in a chat understands:

- `theme dark`, `dark mode`, `light mode`, `system theme`
- `colorway sunset-mint`
- `sounds on|off`, `mute`, `unmute`
- `sound volume 40`
- `text size 18`, `bigger text`, `smaller text`
- `icon size 32`
- `notifications on|off`
- `auto save on|off`
- `key=value` pairs, in any order, in one message
- `/settings show`, `/settings reset`

## Store

The CLI uses the same `createFileStorage()` adapter over
`~/.avante/settings.json` (`AVANTE_SETTINGS_FILE` or `AVANTE_SETTINGS_HOME`
moves it; a path inside the repository is refused). The file is a small JSON
map of the app store's `avante.settings.v1` and its backup, written to a temp
file and renamed, mode 0600. `check` validates both stored values and prints
the current line.

## Invariants and their tests

`scripts/test-ava-settings.mjs`:

1. **A change is synchronous.** For every field, the listener has the new value
   before `settingsCommand` returns, and the reply names the field.
2. **A bad change is total.** One invalid field rejects the whole patch, no
   listener fires and the stored bytes do not move.
3. **One change is one write.** A multi-field request notifies once.
4. **Same value is a no-op.** No write, no notification, reply says `no change`.
5. **Persistence is crash-safe.** A reloaded store keeps the value; a corrupt
   main falls back to the backup.
6. **Random patches land exactly**, in any field order (40 seeded runs).

## Limits

- No surface is edited by this piece: the engine exposes the command, the view
  and the storage; `shycodelix-site` and the desktop shell apply `view.cssVars`
  through their own settings store (not changed here).
- There is no motion-reduction setting: motion is never auto-lowered for anyone
  (Andy's rule from R-061).
