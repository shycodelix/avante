# Third-party notices

This repository contains no vendored third-party source. The notice below is for
an upstream project we build against and pin, whose licence requires attribution
where its work is referenced or redistributed.

## Rune

- Project: Rune, a native GPU-rendered Rust UI framework
- Upstream: https://github.com/anomalyco/rune
- Licence: MIT
- Pinned: branch `dev`, commit `72f309740cad69de3f8014f798c15426f5bc4a12`
- Used for: the shape of `@avante/ui-rune` (spring presets, neutral theme
  tokens, focus/escape stack). No Rune source is copied into this repository;
  see `docs/RUNE.md` for why the upstream is pinned rather than vendored.

MIT licence, as published by the upstream project:

```
MIT License

Copyright (c) the Rune contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

If Rune source is ever vendored here, its upstream `LICENSE` file must be
carried alongside it and this notice updated with the exact path.

## Absorption ledger

Every module the absorption pipeline walks gets one line here, in the exact
format `crates/avante-engine/src/absorb.rs`'s `notice_entry` (and the SDK's
`noticeEntry`) produce — a record that cannot be produced without a permissive
licence and a full 40-character upstream commit. The first walked record is
Rune itself: the gate's `inspect` and `license` stages are the reading and the
pinned licence above, `distill` is the shape of `@avante/ui-rune` (spring
presets, neutral theme tokens, focus/escape stack — no source copied), and
`verify` is the crate, wasm and declaration gates every push runs.

- anomalyco/rune — MIT — upstream https://github.com/anomalyco/rune @ 72f309740cad69de3f8014f798c15426f5bc4a12
