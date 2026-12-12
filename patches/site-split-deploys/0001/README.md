# 0001 — The world deploys apart from the pages

Consumer: `shycodelix/shycodelix-site` at **`37bb1e7`**. Patch: `world-and-pages-apart.patch`.
Files: `docs/DEPLOYS.md`, `package.json`, `scripts/build-surface.mjs`, `scripts/lib/surface-map.mjs`, `scripts/test-surface-split.mjs`.

`npm run build:world` and `npm run build:pages` are the two builds. Each
writes the export, then replaces every route the other surface owns with a
redirect page (meta refresh, canonical, script) to the project that owns it.
No host configuration is needed, and the world build writes `out/surface.json`
so a deploy can be read back.

`docs/DEPLOYS.md` is the one-time Vercel work: a second project, the two env
variables, and the two build commands.

Gate: the route sets are disjoint, every `app/**/page.js` is owned by exactly
one surface, and the redirect page names the other deployment three ways
(`node --test scripts/test-surface-split.mjs`, five tests). **Not proven:** a
real export and a deploy — that needs `npm ci` and Vercel, and the routes here
are checked against the tree, not a built `out/`.

## How this was checked

- `git apply --check` on a clean tree of `37bb1e7` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
