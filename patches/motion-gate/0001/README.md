# The motion gate, published to the site

Against site `main` **2b9f197**. Publish only: this set was cut from a working-tree
edit and the consumer was not pushed.

## What this is

Section 3 of the pass asks for a gate that fails a commit which animates a layout
property, drops reduced-motion support, or downscales a media asset — and asks for
it to be wired into the engine's own check and into the site's CI.

The engine half is `scripts/check-motion.mjs` plus `MOTION_RULES` in
`packages/avante-engine/src/design/lint.js` (the same file this tree vendors). The
site half is this set: a `scripts/check-motion.mjs` that walks the tree and hands
the files to the vendored rules, so the site runs the engine's list and not a
second copy of it.

## The set

- **`scripts/check-motion.mjs`** (new, 112 lines) — the walk, the options and the
  exit code. It imports `MOTION_RULES` from the vendored `design/lint.js` as a
  namespace and refuses with **exit 2** when the copy predates the rules: a gate
  that finds no rules has checked nothing, and passing would be a lie.
  - `--changed[=<rev>]` holds only the files a commit touched (`HEAD~1` by
    default), which is how a tree with history adopts new rules without going red
    on everything it inherited.
  - `--report` prints and exits 0; `--guard <file>` names a stylesheet whose
    `prefers-reduced-motion` block covers a file that imports it.
- **`package.json`** — adds `check:motion`.

## The one line that cannot land in a set

`.github/workflows/` may not be changed by a patch set: `GITHUB_TOKEN` cannot push
a workflow file, so `apply-set` refuses one. Add this by hand to the `build` job of
`.github/workflows/ci.yml`, after `npm run check:design`, and give that job's
checkout two commits of history so `--changed` has a parent to diff against:

```yaml
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2
      # …
      - run: npm run check:motion
```

Until the vendored `packages/avante-engine/src/design/lint.js` is re-copied from
an engine release that carries `MOTION_RULES`, `check:motion` exits 2 with the
reason. That is deliberate: the gate is in place and says what it is waiting for,
rather than passing every file.

## How to land it

```sh
cd shycodelix-site                       # at 2b9f197 or a descendant
git apply --check patches/motion-gate/0001/check-motion.patch
git apply         patches/motion-gate/0001/check-motion.patch
node scripts/check-motion.mjs app components lib --report
```

## What was checked here, and what was not

This machine has no shell, so `git apply --check`, `node scripts/check-motion.mjs`
and the engine's `npm run check` were **not** executed on this patch. What was
checked instead, by reading the files:

- The new file is 112 lines and the patch's hunk is `@@ -0,0 +1,112 @@`; the patch
  text is 128 lines, of which 16 are the two file headers and 112 the added body.
- The `package.json` hunk anchors on lines 57–62 of the site file as it stands
  (`shoot:world`, `check:licences`, `design:lint`, then `build:world`,
  `build:pages`, `}`), inserting one line, so `@@ -57,6 +57,7 @@` is the count.
- The engine's own `check` script now ends with
  `node scripts/check-motion.mjs packages/avante-motion packages/avante-editorial
  packages/avante-engine/src/design`, and `scripts/test-motion-gate.mjs` proves
  each of the three rules fires and stops firing where it should.
