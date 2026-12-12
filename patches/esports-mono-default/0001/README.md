# 0001 — Black and white is the brand; colour is a setting

Consumer: `shycodelix/avanteesports` at **`f0da852`**. Patch: `black-and-white-default-colourway.patch`.
Files: `src/app/globals.css`, `src/lib/colorway.ts`.

A `mono` capsule — near-black ground, bone type, one neutral grey — is now
`DEFAULT_COLORWAY`, and the four colour capsules stay as settings. The stored
value is still validated: an unknown or tampered capsule resolves to the
default, and the pre-paint script paints `mono` before the first frame.

The gate parses `src/lib/colorway.ts` with esbuild, imports the parsed module,
and asserts: the default is `mono`, it is first, it has five capsules, every
mono swatch is achromatic, a colour capsule still resolves, and an unknown
value falls back. The CSS is checked for both the dark and the light block.

**Not viewed:** the black-and-white look is a picture. Tell me if you want a
capture and I will name the route and widths.

## How this was checked

- `git apply --check` on a clean tree of `f0da852` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
