# 0001 — the six lint rules the site was not running

Consumer: `shycodelix/shycodelix-site` at **`d424e57`**. Patch: `site-lint-config.patch`.
Files: `eslint.config.js`.

R-011's "0 findings" was nine core rules, not zero faults. This commit turns
on the six that find one — `no-unused-vars`, `no-undef`, `no-shadow`,
`eqeqeq`, `no-var`, `prefer-const` — and declares the globals they need
(browser, worker, a Playwright page callback and Node) as data in the config, so
no package is added.

Two exemptions, each with its reason in the file:

- `.claude/**`, `.codex/**` (vendored third-party skill assets) and
  `public/wasm/**`, `public/avante/pkg/**` (wasm-bindgen and Binaryen output) are
  ignored: this repo does not own those bytes.
- In `app/` and `components/` the core `no-unused-vars` is blind to
  `<Component />`, so capitalised vars and args are exempt there. There is no
  `eslint-plugin-react` because that would be a new dependency.

This commit on its own leaves findings — the next patch set fixes them.

## How this was checked

- `git apply --check` on a clean tree of `d424e57` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into `shycodelix/avante`. It does not push to the
consumer: its token has no rights there (run `48704459589`). The item is marked
`[x]` by whoever lands the patch, with the consumer's own commit as the proof.
