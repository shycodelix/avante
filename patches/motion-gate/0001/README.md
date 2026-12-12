# The motion gate, applied to the site

Against site `main` **2b9f197**. Publish only: this set was cut from a working-tree
edit and the consumer was not pushed.

## What this is

Section 3 of the pass asks for a gate that fails a commit which animates a layout
property, drops reduced-motion support, or downscales a media asset, and for it to
run on the site as well as in the engine. This set is the site half, and it is
complete on its own: two files and a script entry, nothing conditional. The
earlier cut of this set only shipped the walk and refused to run until the rules
arrived; this one ships the rules with it.

| Path | What it is |
| --- | --- |
| `packages/avante-engine/src/design/motion-gate.js` (new, 136 lines) | The three rules, `MOTION_RULES`, and `lintMotion` / `lintMotionFiles`. A byte-for-byte copy of the engine's file at the same path, so the site runs the engine's list and not a second one. |
| `scripts/check-motion.mjs` (new, 111 lines) | The walk, the options and the exit code. It imports the rules as a namespace and refuses with **exit 2** if they are missing, so a vendored copy that predates them can never pass as "no findings". |
| `package.json` | Adds `check:motion`. |

`motion-gate.js` sits beside `lint.js` rather than inside it on purpose: the
design lint already runs everywhere, and these are rules a tree adopts
deliberately. The gate imports `formatFindings` from `lint.js`, which this tree
already vendors unchanged, so the two files are the whole addition.

## What it catches, and the flags

    node scripts/check-motion.mjs app components lib            # fail on findings
    node scripts/check-motion.mjs app components lib --report   # print, exit 0
    node scripts/check-motion.mjs app components lib --changed  # only what the last commit touched
    node scripts/check-motion.mjs app components lib --guard app/ui-motion.css

- `--changed[=<rev>]` is how a tree with history adopts the rules: the gate holds
  the commit and says nothing about what it inherited. A tree without git falls
  back to the whole walk and says so.
- `--guard` names a stylesheet whose `prefers-reduced-motion` block covers a file
  that imports it — this site has `app/ui-motion.css` for exactly that.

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

## How to land it

```sh
cd shycodelix-site                       # at 2b9f197 or a descendant
git apply --check patches/motion-gate/0001/check-motion.patch
git apply         patches/motion-gate/0001/check-motion.patch
node scripts/check-motion.mjs app components lib --report
```

## What was checked here, and what was not

This machine has no shell, so `git apply --check`, `node scripts/check-motion.mjs`
and the site's `npm test` were **not** executed on this patch. What was checked
instead, by reading the files and counting the patch:

- The patch is 268 lines: 11 for the `package.json` hunk, then 5 + **136** for
  `motion-gate.js` and 5 + **111** for `check-motion.mjs`. Each new-file hunk says
  `@@ -0,0 +1,136 @@` and `@@ -0,0 +1,111 @@`, and the added lines were counted against
  the block boundaries (17–152 and 158–268).
- The `package.json` hunk anchors on lines 57–62 of the site file as it stands
  (`shoot:world`, `check:licences`, `design:lint`, then `build:world`,
  `build:pages`, `}`) and inserts one line, so `@@ -57,6 +57,7 @@` is the count.
- `motion-gate.js` was copied from the engine's
  `packages/avante-engine/src/design/motion-gate.js` byte for byte, not retyped,
  so the two cannot disagree. Its only import, `./lint.js`, is the file this tree
  already has.
- **The gate has not been run on this tree**, so the number of findings the site's
  own pages produce is unknown. `--report` first is the honest first step: it
  prints the count and does not fail, and `--changed` in CI then holds only new
  work to it. Expect findings in the oldest CSS — that is history, not a
  regression, and it is what `--changed` is for.
