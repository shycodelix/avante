# 0009 — fixes found by the engine checks on 0001–0008

Commits `830203f`, `07bb152`, `50cf7cc` and `1987c40` on `freebuff/ava-parity`
(on top of 0008). No ledger row of its own: the fixes belong to rows R-099 to
R-106. Patches: `0009-fix-1.patch` (+19 / −24), `0009-fix-2.patch` (+18 / −8),
`0009-fix-3.patch` (+2 / −2), `0009-fix-4.patch` (+1 / −1).

## What each fix is

- `settings.js`: explicit size/volume phrases parse to numbers, not strings;
  `validateSettings` recognizes camelCase keys (`soundVolume`, `textSize`,
  `iconSize`, `autoSave`), which had made every full-settings validation fail;
  `changedLine` resolves the camelCase changed keys (the field map is lowercase)
  so a change to any of those four builds its reply instead of throwing.
- `test-ava-settings.mjs`: a second change writes the backup before the corrupt
  main recovery check.
- `ava-voice.mjs --check` and `voice.js`: a greeting's empty ack is not a
  failure; a question in Spanish or another known language gets the localized
  `checking` line instead of `on it`.
- `images.js`: the non-http local-lane refusal says "local only".
- `watchers.js`: `appEventWatches` accepts a queued event's `id` field as its
  event id (the heartbeat queues `{app, event, id, detail}`); an app watcher's
  spec allows `*` on the app side (`*:new-mail`).
- `ava-chat.mjs`: free args skip the value of `--file`/`--reason`, so
  `/resume main` is read as a command.
- `scripts/test-parts.mjs`: the Ava parity parts run last so a failing part's
  own lines are the tail of the CI log; settings last of them.

## Speed target

None. No speed target and no timing claim.

## Invariants

The fixes restore the invariants of 0001–0007 (validation total, localized
question ack, one app-event wake per id, append-only chat stop/resume,
wildcard app watcher) and each piece's property test now passes on CI. The
change cannot be halved: every line fixes a distinct failing assertion.
