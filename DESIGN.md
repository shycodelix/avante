# Design system

What this product looks like, the numbers it is built from, and where each
pattern came from. The design gates in the next pass check work against this
file. If a screen and this file disagree, one of them is wrong; say which.

## Direction

Warm paper, dark ink, one mint signal. Editorial type on a quiet surface, with a
small 8-bit machine living inside it. Nothing glows, nothing is purple, nothing
is a gradient mesh. A screen should look drawn by a person who had a reason.

Three rules that decide most arguments:

1. **One signal colour.** Mint means "this is the action" or "this passed". Amber
   warns, red stops. A fourth accent is a bug.
2. **Type carries the page.** If a layout needs a decoration to work, the layout
   is not finished.
3. **Motion is a scale, not a taste.** Four durations, four curves, three
   staggers. A fifth is a decision that needs a reason in the commit message.

## Tokens

The source is `packages/avante-engine/src/design/tokens.js`. `cssVariables()`
emits the same values as CSS custom properties, so a consumer never types a hex.

| Group | Names | Values |
|---|---|---|
| Neutral ramp | `--n-0` … `--n-950` | warm grey, 2% chroma, `#ffffff` to `#0a0a09` |
| Signal | `--mint-200/400/500/700` | `#c9fbe8`, `#7cf0c0`, `#3ed6a0`, `#12836a` |
| Warn, danger | `--amber-*`, `--red-*` | `#ffc75c`, `#ff6b5e` |
| Semantic | `--paper`, `--paper-raised`, `--paper-sunk`, `--ink`, `--ink-dim`, `--ink-faint`, `--line`, `--line-strong`, `--signal`, `--signal-ink`, `--warn`, `--danger` | roles, not values |
| Type | `--text-2xs` … `--text-3xl` | 10, 11, 13, 15, 17, 21, 28, 38, 52 px |
| Space | `--space-0` … `--space-24` | 4 px grid: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96 |
| Radius | `--radius-none/sm/md/lg/xl/pill` | 0, 4, 8, 12, 18, 999 |
| Shadow | `--shadow-none/sm/md/lg/sheet` | four steps and a sheet |
| Motion | `--dur-instant/fast/base/slow/settle` | 0, 120, 180, 320, 420 ms |
| Easing | `--ease-standard/enter/exit/stepped` | `cubic-bezier(.2,0,0,1)`, `(.16,1,.3,1)`, `(.4,0,1,1)`, `steps(4,end)` |
| Stagger | `--stagger-tight/base/loose` | 24, 40, 72 ms |

A colour literal may exist in a token file and nowhere else. A duration may come
from a token and nowhere else. `scripts/design-lint.mjs` enforces both.

## Motion

`packages/avante-engine/src/design/motion.js` builds the strings:
`transition("transform", "base", "standard")` → `transform 180ms cubic-bezier(0.2, 0, 0, 1)`.
`staggerDelay(3)` → 120 ms. `reduced(true)` returns no movement and keeps the
state change. Only `transform`, `opacity`, colour, shadow and filter are safe to
animate; the lint fails a transition on `width` or on everything.

## The lint

`node scripts/design-lint.mjs <dir> --strict` runs seven rules with no browser
and no model:

| Rule | Fails on |
|---|---|
| `no-pure-black-white` | `#000`, `#fff` outside a token file |
| `no-transition-all` | animating every property |
| `no-gradient-text` | `background-clip: text` |
| `no-emoji-label` | an emoji used as an icon or a label |
| `raw-duration` | a time literal in a CSS transition |
| `off-grid-spacing` | padding, margin or gap off the 4 px grid (1–3 px allowed) |
| `idle-animation` | an infinite animation with no reduced-motion guard in the file |

## Where each pattern came from

| Source | Licence | What we took | What we did not take |
|---|---|---|---|
| **Impeccable** (`pbakaus/impeccable`) | Apache-2.0 | The idea that taste can be checked by a fixed list of rules that run without a model, and the shape of a `DESIGN.md` that states direction before detail. | Its rules, its engine, its hooks. Our seven rules are written here, for this product. |
| **Knowns UI** (`knowns-dev/knowns-ui`, free tier) | MIT | The registry convention: primitives, then semantic roles that point at them, and one shared state object every view reads. | Its components, its Pro blocks. Nothing was installed. |
| **Transitions** (`transitions.dev`) | Custom: free to use in a product, **not** redistributable | The shape of a small named motion scale with a reason per movement. | Every snippet. The licence is not on our allowed list, so no code was copied; the values here are ours. |
| **21st** (`21st.dev`) | Per component, mixed; free tier is two copies a day | The contract idea: a component is copied into the repo, owns its source, and states its props. | Any component. Per-component licences and a paid tier make it a reference, not a source. |
| **rust-anything** (`erkamyaman/rust-anything`) | MIT OR Apache-2.0 | The gate idea: record what the old code does, replay it against the new code, and refuse to move on until the outputs match. This is why the engine's tests are golden files and why `check-licences` names the file it rejects. | The tool itself. The engine is already Rust; there is no port to prove. |
| **tokio** (`tokio-rs/tokio`) | MIT | The feature-split habit: a core that does not know its runtime, with `#[cfg(feature = …)]` at the edges, so the same crate serves native and wasm. | The runtime. The engine's step is fixed and synchronous on purpose. |
| **Mobbin** | Reference only, paid | Nothing. It was read for how real apps arrange a settings list and a pause sheet. | Everything else. No screen, flow or asset was copied. |

## What we refused

- **Transitions.dev's library.** The licence allows use but not redistribution,
  and it is not MIT, Apache, BSD, ISC, CC0, CC-BY or OFL. Skipped.
- **21st.dev components.** Per-component licences, a two-a-day free tier and a
  paid membership. Skipped as a source; kept as a reference.
- **Knowns UI Pro.** Paid. The free tier is MIT, and only its conventions were
  taken.
- **Mobbin.** Paid. Reference only.

## Open work

- The site's own `DESIGN.md` still describes its four surfaces; this file is the
  engine's half. When they disagree, the site file wins for the site.
- The lint reports findings on the site today. Fixing them is the next pass, in
  small commits, one rule at a time.

## Attribution

A block that shows another source's data credits that source in the block: one
muted line, `Source · <name>`, placed under the numbers and inside the same
card. Name the source as a reader can check it (`chiro.gg/data/query`, not "our
data partner"), link it when it has a page, and date it when the data is a
snapshot. No logo wall, and never a claim of a partnership.

This applies to every surface that renders outside data — the esports site's
live stats and pro board first — and a block that counts only our own rows does
not need a line.
