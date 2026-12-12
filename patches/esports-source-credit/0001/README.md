# 0001 — Every outside source credits itself, in one line

Consumer: `shycodelix/avanteesports` at **`f0da852`**. Patch: `one-attribution-line.patch`.
Files: `AGENTS.md`, `docs/ATTRIBUTION.md`, `src/components/chiro-stats.tsx`, `src/components/live-stats.tsx`, `src/components/source-credit.tsx`.

`src/components/source-credit.tsx` is the line: `Source · <name>`, muted,
optionally linked, optionally dated. The live stats block credits the
providers it actually counted; the chiro board replaces its hand-written span
with the component.

`docs/ATTRIBUTION.md` is the rule, and `AGENTS.md` carries its one sentence, so
a future block cannot be added without a reader asking where its numbers came
from.

`/api/chiro` already cached: `revalidate = 1800`, a content ETag, and
`stale-while-revalidate=86400` with a `stale` flag. #46's cache half was
already true; this set adds the visible source line it asked for.

Gate: esbuild parses all three components, both blocks import and render the
credit, and the rule is present in both documents.

## How this was checked

- `git apply --check` on a clean tree of `f0da852` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
