# R-167 · One rainy block

Sync only `packages/avante-engine/src/room-session.js` and `rain-block.js`.
The consumer supplies its existing 60 Hz Avante room module and the existing
embedded Avante pool. No WASM, SDK upgrade, city generation or Skyhouse
collision change is needed.

## Contracts and evidence

- Call the fixed clock once per visible frame. Read commands by completed tick.
  Pause on blur/hide and clear held inputs. A stall consumes at most six ticks.
  A resume discards hidden time. No render or asset completion advances play.
- The street is 7 × 16 m inside four walls. Move forward from (0,4). The
  dispenser is solid even with every decoration absent. At the front choose
  one drink. It takes 42 ticks to dispense. Collect, inspect, then open once.
  The same can survives the transition. Back and side uses are invalid.
- Keep every visual sample addressed by seed, permanent slot and field.
  Draws in another slot, a tier change, or asset delivery order cannot advance
  that sample. Greeting and drinks are authored constants.
- Use one shared optional model lane for the block. Each mount owns one pool,
  ticket and unique model. Pump once per animation frame using the frame
  timestamp. Until even an aborted decode settles the next mount cannot start.
  An abort-ignoring loader's return is released without attachment. Failure
  leaves the authored block playable. The owner must free partial work when
  loading throws, and detach and dispose returned resources on release.
  A one-start budget cannot constrain asynchronous decode or GPU upload time.

Run `KANDA_SITE=/path/to/shycodelix-site node --test scripts/test-rain-block.mjs`.
With Shy 74021526, the first integration replay failed (5/6). At tick 195
positive forward intent had reached z=7.72, so no command was accepted.
Correcting the move vector for the host's sign convention gave 6/6, including
the two schedules with pauses and stalls, 300 equal completed steps, z=−3.86,
actions at 195/240/244/249, all four bounds and the resource ownership tests.
The five host-independent tests run in Avante CI. No speed target.
