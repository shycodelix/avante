# absorb-repos/0001

Patch: `0001-engine-panel.patch`
Base: `shycodelix-site` main `480c3e4ddb53f9ffb2b71781ccdbfe17e6885942`

## What changes

- `components/EngineBadge.js`: the engine panel now shows tool-call cards with a
  name, live timer, status (running / done / failed), arguments and result;
  `Run a sample` and `Run two at once` add and finish their own card. A yes/no
  approval inbox item lets the owner approve or deny the 512×512 pair run.
- `app/pixel-os.css`: layout and status styles for the cards and inbox, using
  the panel's existing face/line tokens.

## Check

- `node scripts/check-components.mjs` passes on the patched clone.
- `npm run typecheck` passes on the patched clone.
- `git apply --check` passes on clean main `480c3e4`.
- UI not viewed in a browser in this pass; check it on the live desk panel.
