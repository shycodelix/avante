# Images for Ava: full size, free lanes only

Ava can make a bitmap and edit it, on the engine's own storage, with no paid
service, no key and no card.

**No speed target** for this piece and no speed claim. The only numbers here
are pixel sizes, file sizes and revision numbers.

## The lanes

| Lane | What it is | Licence | Needs |
|---|---|---|---|
| `engine` | the engine's own procedural painter in `packages/avante-engine-sdk/src/images.js` | MIT (this repo) | nothing: offline, deterministic from prompt + seed |
| `local-openai` | a local OpenAI-compatible image server on `127.0.0.1` (LocalAI MIT, stable-diffusion.cpp MIT — separate process, not vendored) | MIT servers | a server listening on `http://127.0.0.1:8080` or `AVANTE_IMAGE_LOCAL_URL` |

Paid lanes do not exist here. `assertFreeLane()` refuses any id that is not one
of the two; `localBaseUrl()` refuses any host that is not `localhost`,
`127.0.0.1` or `::1`, any credentials and any scheme but plain `http`. A paid
service, a remote API and an API key are refused before a request is made.

The local lane is probed only for 250 ms on loopback. If it is up, `auto` uses
it; if it is down or fails, `auto` falls back to the engine lane in one note, so
a missing local server never blocks a turn.

## Full size is the rule

- A generation keeps the exact width and height it was made at (`parseImageSize`
  refuses under 16 px and over 2048 px; nothing is downscaled).
- On the local lane, the server's own PNG size is kept and recorded; a size
  different from the ask is reported in one note, never resized.
- `resize`, `scale`, `downscale` and `shrink` are refused by name.
- A `crop` is the only edit that changes dimensions, and it can only shrink to an
  explicit region the caller named.
- Every other edit (`flip-h`, `flip-v`, `rotate`, `invert`, `grayscale`,
  `posterize`, `tint`, `brightness`) keeps the exact dimensions.

## PNG in the engine

`encodePng` writes a real PNG with stored-deflate blocks and a CRC for every
chunk, with no zlib dependency. `decodePng` reads 8-bit non-interlaced PNG
(gray, RGB, gray+alpha, RGBA) and inflates stored, fixed-Huffman and
dynamic-Huffman deflate streams in pure JavaScript, so a PNG a local lane
returns can be edited without a native module.

## Store

Default root: `~/.avante/images/` (`AVANTE_IMAGE_HOME` moves it; a path inside
the repository is refused).

```
~/.avante/images/
  index.jsonl                      append-only list of images and edits
  img-000001.png                   revision 1, never overwritten
  img-000001-r000002.png           one file per edit
```

Each index line is one JSON object:

```json
{"kind":"image","id":"img-000001","revision":1,"file":"img-000001.png","width":512,"height":512,"bytes":1027123,"sha256":"…","lane":"engine","prompt":"a quiet sea at dusk","seed":7,"of":null,"ops":[],"created":"2026-12-16T00:00:00.000Z"}
```

- The index is append-only; a revision file is written with `wx` and never
  overwritten.
- A prompt is stored scrubbed with `redactText` from `apps.js`: a token-shaped
  string becomes `[redacted]`, and a card-shaped prompt is refused before it is
  stored.
- `check` verifies every line, every file's bytes and sha256, that every PNG
  decodes to the recorded size, that revision numbers are consecutive and point
  at the right parent, that no non-crop edit changed dimensions, that no resize
  op is recorded, that the lane is free and that the index holds no
  secret-shaped value.

## Commands

```
node scripts/ava-image.mjs status
node scripts/ava-image.mjs generate "a quiet sea at dusk" [--size 512x512] [--seed 7] [--lane auto|engine|local-openai]
node scripts/ava-image.mjs edit img-000001 flip-h [rotate invert posterize=4 crop=0,0,256,256]
node scripts/ava-image.mjs list
node scripts/ava-image.mjs show img-000001 [--revision 2]
node scripts/ava-image.mjs copy img-000001 ./out.png
node scripts/ava-image.mjs check
node scripts/ava-image.mjs "/image a red fox in the snow"
```

`/image <prompt>`, `/image list` and `/image edit <id> <ops>` answer in one
line through `imageCommand()`, which the Telegram and terminal surfaces call.

## Invariants and their tests

`scripts/test-ava-image.mjs`:

1. **PNG round-trip is lossless.** Stored PNG, compressed PNG (filters 0, 1, 2)
   and random pixel buffers come back identical.
2. **Generation is deterministic and exact.** Same prompt + seed + size gives
   byte-identical pixels and PNG; every scene paints every pixel; the size is
   the size asked.
3. **Full size survives every edit.** Non-crop edits keep width and height;
   crop returns exactly the requested region; `resize`/`scale`/`downscale` throw;
   the input buffer is not mutated.
4. **Revisions are append-only.** An edit writes the next revision file and the
   first revision's bytes are unchanged; tampering fails `check()`.
5. **Free lanes only.** A paid/unknown lane, a non-local URL and a credential in
   a URL are refused before fetch; the local lane is used when up, kept at its
   own full size, and a failing local lane falls back to the engine in one note.
6. **No secret and no card.** A token-shaped prompt is redacted before storage;
   a card-shaped prompt is refused.

## Limits

- The engine lane is abstract procedural art, not a diffusion model: it paints
  sky, orb, hills, water/forest/city/abstract layers from the prompt's seed. It
  does not render readable text or likenesses.
- The local lane speaks the OpenAI `/v1/images/generations` shape only; a server
  with another protocol falls back to the engine lane.
- `decodePng` supports 8-bit non-interlaced PNG only; 16-bit and palette PNGs
  give one clear error and an edit refuses instead of guessing.
- No image is uploaded anywhere and no image is placed in an artifact by this
  piece; `ava-artifacts add-image` remains the way to put a file in an artifact.
