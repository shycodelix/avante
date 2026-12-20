# Private Telegram edit (R-168)

Production is disabled. The public webhook has no attached durable inbox. Andy
must verify a private host, persistent volume, worker lifetime and cleanup
policy before rollout. Do not use an export folder, serverless scratch space,
a public link, a GitHub artifact or a live Telegram chat for the proof.

## One request

An explicitly configured owner sends one original H.264 MP4 in their private
chat, up to 8 MiB and 30 seconds. Put the command in the upload caption.

```text
/edit trim 1-4
caption 2-3 Hello
```

All times are seconds on the original source. Select 2–12 seconds, with one
to three ordered, non-overlapping captions of 0.5 seconds or longer, each up
to 48 characters. Reply to the upload with `/cancel_edit` before delivery to
cancel. No forwarding, remote input, model selection, transcription or publishing.

## Host contract

On a trusted Linux host with Node 22.13+ and a dedicated private local
directory (0700), open `openPrivateVideo({root, owner, token})` from
`scripts/lib/private-video.mjs`. The numeric owner must be on Shy's existing
allowlist. Use the same existing Telegram bot token on both sides. Keep one
database per bot. Attach this object with Shy's `connectPrivateEdits(inbox)`
in the webhook process. Only a trusted bootstrap can attach it. No HTTP
switch exists. A missing store or failed commit returns 503 for an eligible
request so the identical update can retry.

A supervised private worker opens the same database and awaits `runNext()`
serially on each poll. It returns null when idle. Close each handle with
`close()` at shutdown. The worker needs the vendored Clipfarm CLI, FFmpeg
with libass, FFprobe and Telegram access. Never log the request, media or
bot URLs. The project uses the local rendered export stage directly, so
automatic highlight selection cannot replace the requested interval.

SQLite commits the file ID and cut in one insert. Message and update keys
deduplicate retries. Workers claim a ten-minute lease. A pre-send failure
backs off 30 seconds with at most three attempts. The next poll reclaims
expired work and removes abandoned staging files. A conditional write stores
the private result and marks it for review before sending. A confirmed private
receipt clears the bytes. A lost response, ambiguous receipt or crash at this
boundary requires manual reconciliation with the owner. Never resend blindly.
The first poll after 24 hours clears unresolved result bytes. Small receipt
rows remain for deduplication. Provision capacity and review retention before
enabling this on real media.

## Offline proof with mocked Telegram

Build the locked local CLI with
`cargo build --locked --manifest-path vendor/clipfarm/Cargo.toml -p clipfarm-cli`.
Run `npm run video:test`. From the companion Shy checkout run
`npm run check:llm` and `node scripts/prove-private-edit.mjs /path/to/avante`.
Set CLIPFARM_BIN to the local executable only if the Cargo target is elsewhere.

Before the patch the real handler returned 204 without a durable receipt.
With the adapter the failed commit is retryable, and a restart processes one
private job. The generated 640×640 five-colour source yielded a 360×640 H.264
and AAC MP4. All 75 decoded frames matched source seconds 1–4. Caption pixels
were present on output frames 25–49 only. The test deletes its media. No speed target.
