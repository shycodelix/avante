# Third-party notices

This repository contains no vendored third-party source. The notices below are for
upstream projects we build against and pin, whose licence requires attribution
where its work is referenced or redistributed. Every adopted entry carries its
source URL, licence name and author; `scripts/check-licences.mjs` gates this file.

## Rune

- Project: Rune, a native GPU-rendered Rust UI framework
- Source: https://github.com/anomalyco/rune
- Licence: MIT
- Author: the Rune contributors
- Pinned: branch `dev`, commit `72f309740cad69de3f8014f798c15426f5bc4a12`
- Used for: the shape of `@avante/ui-rune` (spring presets, neutral theme
  tokens, focus/escape stack). No Rune source is copied into this repository;
  see `docs/RUNE.md` for why the upstream is pinned rather than vendored.

## clipfarm media table

- Project: clipfarm (score table, caption grouping, framing)
- Source: https://github.com/shycodelix/clipfarm
- Licence: MIT
- Author: shycodelix
- Used for: the additive scoring table in `crates/avante-engine/src/media.rs`
  and `packages/avante-engine-sdk/src/media-compute.js`, golden-pinned by
  `crates/avante-engine/tests/fixtures/media-golden.json`. The table was
  written for the engine; clipfarm's Rust scorer and the SDK mirror agree
  number for number.

## Autoclipper survey (study only — no code adopted)

- Project: shortsflow, clippyme, clipper, chopify, OpenClipper, auto-editor
- Source: https://github.com/ghost1412/shortsflow (and the repos in clipfarm `docs/RESEARCH.md`)
- Licence: MIT / Unlicense (auto-editor)
- Author: respective upstreams
- Used for: nothing copied. Ideas only (see clipfarm `docs/RESEARCH.md`).

## Studied, never copied (AGPL / noncommercial / paid)

- Project: reelsaw (AGPL-3.0), neonclipping (AGPL-3.0), supoclip (noncommercial custom licence), Remotion (paid company licence)
- Source: https://github.com/osbytes/reelsaw · https://github.com/iamajmeena/neonclipping · https://github.com/FujiwaraChoki/supoclip · https://www.remotion.dev/license
- Licence: AGPL-3.0 / noncommercial / paid company licence — study only
- Author: respective upstreams
- Used for: nothing. Reimplemented from ideas in clipfarm's own code.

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
