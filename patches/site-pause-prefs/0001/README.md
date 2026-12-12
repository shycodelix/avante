# R-013 #16 — the pause menu holds every preference

Against site `main` **2b9f197**. Publish only: this set was cut from a working-tree
edit and the consumer was not pushed.

## What this is

Item #16 reads "Pause menu holds every preference: quality profile, PSX toggle
(default OFF), sound, sensitivity." All four are **already true** in
`components/openworld/PauseMenu.js`, and so is the wider claim: every one of the
26 fields `lib/openworld/settings.js` persists has a control in the menu, in five
tabs (Graphics & Low-Poly, World & Contracts, Camera & Controls, Audio & Radio,
Avante Engine). The item was open because nobody had checked, not because
something was missing.

What was missing is the gate. Without one, "the menu holds every preference" is a
sentence that is true today and can quietly stop being true the next time a field
is added to the schema and a control is not.

## The set

- **`scripts/test-pause-prefs.mjs`** (new, 55 lines) — three tests:
  1. every key in `DEFAULT_SETTINGS` has an `onChange({ key: … })` write in the
     menu (the field is reachable, not merely rendered);
  2. every key is read as `settings.<key>` somewhere in the menu;
  3. the four preferences #16 names are real controls — the quality tier select
     and its governor switch, the look (PSX) select with `look: "modern"` still
     the default, the sound switch with `sound: false` still the default, and the
     sensitivity multiplier, DPI, profile and in-game value, with the presets
     imported from the engine's own `sensitivity.js`.
- **`scripts/test.mjs`** — adds `test-pause-prefs` to the `npm test` suite list.
- **`package.json`** — adds `check:prefs` so the gate can be run alone.

## How to land it

```sh
cd shycodelix-site                       # at 2b9f197 or a descendant
git apply --check patches/site-pause-prefs/0001/prefs-gate.patch
git apply         patches/site-pause-prefs/0001/prefs-gate.patch
node --test scripts/test-pause-prefs.mjs   # expect 3/3
npm test                                   # the suite now includes it
```

## The gate was not run here

This machine has no shell, so `node --test` and `npm test` were **not** executed
on this patch. What was checked instead, by reading the files:

- `DEFAULT_SETTINGS` is `Object.freeze({ … })` with 26 keys, and each of the 26
  appears as `settings.<key>` in `PauseMenu.js` and as `onChange({ <key>: … })`.
- `look: "modern"` and `sound: false` are the defaults the third test asserts.
- The four controls the third test names exist at `PauseMenu.js` lines 345
  (look), 366 (quality), 624 (sound), 572/579/584/596 (sensitivity).

The patch text is git's own diff of those edits against `2b9f197`, including the
new file, so it applies to that head; run `git apply --check` first anyway.
