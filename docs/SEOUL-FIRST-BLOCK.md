# Seoul first block — R-465

Version: `seoul-first-block-v1`. Module: `packages/avante-engine/src/seoul-first-block.js`.
Built from the R-479 plan in [SEOUL-DISTRICT-GRAPH.md](SEOUL-DISTRICT-GRAPH.md).

**Playable on the site** since shycodelix-site PR #104 (`9922515b`). This file is the
contract the site uses. Checked on production on 2026-12-29: lift, lobby, street and
exact return by keyboard, emulated touch and the map fallback.

## What it is

One walkable space in metres, x east and z south: the penthouse lift, the tower
lobby, the street door and the street around the tower. Lobby and street share the
district's coordinates, so the street door is a real doorway with no loading step.
The lift is the only transition.

`planFirstBlock(plan)` is pure. It returns the solids, doors, route, sidewalk loop
and what fronts each side of the street. Decorations cannot change it.

`createFirstBlock({ ROOM_STEP, box, createRoom, stepRoom }, { seed })` binds it to
the host's own 60 Hz room step, as `createRainBlock` does. There is no second solver.

| Call | Result |
| --- | --- |
| `depart(anchor)` | Takes the penthouse `x`, `z`, `yaw`, `pitch` and any other state. Returns `false`, with nothing changed, unless the whole route is valid. |
| `step(input)` | One tick. `arrived` holds the same anchor once, on the tick the lift gets home. |
| `available()` | `ride-home` in the lift, `ask-way` at the lobby station, otherwise nothing. |
| `snapshot()`, `restore(saved)` | Plain data. Another seed, another version or a position inside a wall is refused. |
| `directions(plan, layout, node)` | Shortest way on foot from the lobby, or `null` outside this block. |

## What is open

Only Central Tower Hub. Every other building on the street is in `frontage` with
`playable: false`; gaps between buildings are `barrier`. A host must not show a door
prompt for either. The three R-466 venues are open through `seoul-services.js`; any other
shop needs its own enter, use and return pass first.

## Rules for the host

- Keep every solid at least 0.6 m thick. The room step pushes a walker out through
  the nearest face, so a thin wall can be crossed. The validator names one as `thin-solid`.
- Keep the corner notches. Where two flush boxes meet, that same rule pushes a walker
  sideways and they stick. The wall-slide test fails without the notches.
- Draw the lift door from `state.lift.door` and the street door from `state.street`,
  both 0 to 1.
- Add a map fallback, touch controls, streaming and disposal in the site half. None is here.
- When WebGL is lost, hide the canvas as well as showing the map. A lost canvas paints white
  with a broken-picture mark, and a test that only checks the route will not see it.

## Known limits

- The corner hold in the host's room step is fixed (R-495, `4a9bd1fe`).
- No people, traffic or weather.
- No physical phone has been measured.

## Verification

```bash
node --test scripts/test-seoul-first-block.mjs
KANDA_SITE="$SHY_SITE" node --test scripts/test-seoul-first-block.mjs
```

The first runs the 7 layout and state checks. The second adds 6 walking checks on the
site's real room step. CI here has no site checkout, so it runs only the first.
