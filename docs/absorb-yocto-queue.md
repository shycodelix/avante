# Absorb yocto-queue 1.2.2 (pass 99, R-534)

- Repo: https://github.com/sindresorhus/yocto-queue
- Branch and pinned commit: `main` at tag `v1.2.2`, commit `b07eac099753833b29d06c614149904445739776`
- Version and licence: `1.2.2`, MIT (`license`, sha256 `5c932d88256b4ab958f64a856fa48e8bd1f55bc1d96b8149c65689e0c61789d3`)
- Whole tree: `vendor/yocto-queue/` (13 upstream files plus `AVANTE-PROVENANCE.md`, 14 files, 11513 bytes), no runtime dependencies, no postinstall scripts, no `.git` metadata.
- Registry: `registry/vendor-repos.json` entry `yocto-queue`; licence entry in `licenses.json`; notices regenerated in `THIRD_PARTY_NOTICES.md` and `lib/licences.generated.js`.

## Call site

`packages/avante-engine-sdk/src/yocto-queue.js` is the small adapter. It imports the vendored `Queue` and exposes `createQueue()`.

`packages/avante-engine-sdk/src/async-io.js` `createTelemetrySocket` had a hand-written FIFO array queue: `const queue = []`, `queue.push(payload)`, `queue.shift()`, `queue.length`, and `queue.length = 0`. It now uses one queue from the adapter:

- `while (queue.size) socket.send(queue.dequeue())` on open;
- `if (queue.size < 64) queue.enqueue(payload)` keeps the 64-frame bound;
- `queue.clear()` on close;
- `get queued()` returns `queue.size`.

The hand-written array queue code is deleted. The observable socket behaviour is unchanged: bound 64, FIFO order, queued count, flush order on open, and close drops queued frames. No speed target.

## Tests

`scripts/test-yocto-queue.mjs` checks the whole tree and licence/provenance hashes, proves the adapter equals a hand-written array-queue oracle over 1200 seeded operations, checks the socket bound/FIFO/open-flush/close-clear behaviour, and checks `async-io.js` uses the adapter with no old hand-written queue methods. Invariants: queue size is never negative; dequeue and peek on empty return `undefined`; iteration and drain preserve FIFO order; the telemetry socket never buffers more than 64 frames before open and drops them all on close. No clipfarm push.
