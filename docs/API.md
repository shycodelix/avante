# API

The SDK's public surface. Every entry point below is a package export; the
types live beside them in `packages/avante-engine-sdk/types/`. The declarations generated from those types are in [`API-TYPES.md`](API-TYPES.md).

## Entry points

```js
import { createStore } from "@avante/engine-sdk/core";
import { createHost, detectPlatform } from "@avante/engine-sdk/app";
import { pickLane, rankLanes, nextLane, formatPick } from "@avante/engine-sdk/policy";
import { maybeCompact, compact, measureWindow } from "@avante/engine-sdk/compaction";
import { refusalFor, STOPS } from "@avante/engine-sdk/ava-stops";
import { createAdsLedger, paidUnlock, balanceLine } from "@avante/engine-sdk/ads-ledger";
import { absorbUrl, absorbJob } from "@avante/engine-sdk/absorb-url";
import { createWorld, parseScene, importFolder } from "@avante/engine-sdk/sandbox";
import { createAppShell } from "@avante/app";
```

## Core 1 — AI

### Policy (`policy.js`)

- `pickLane(policy, { prompt, mode, effort, pinned, cooling, attempts, allowPaid, modelId })`
  → `{ ok, lane, check, effort, steps, reasons }`. Modes: `ensemble`, `budget`,
  `manual`. Efforts: `Auto`, `Low`, `Balanced` (default), `High`. Every reply
  names the resolved lane via `formatPick(pick)`.
- `rankLanes(policy, { allowPaid, role })` — the free-first order: free lanes,
  then cheap open-weight, then paid (only when `allowPaid`). Ranked by
  measured value: `laneValue(lane) = index / max(0.01, price_in + price_out)`.
- `nextLane(policy, currentId, options)` — one step on a rate limit or credit
  error, then `null` (report; never loop).
- The table is `registry/models.json`; `DEFAULT_POLICY` mirrors it and
  `scripts/test-policy.mjs` holds them equal, prices included.

### Compaction (`compaction.js`)

- `measureWindow(state)` — estimated tokens over system, turns, checkpoints,
  memory and ledger deltas. The one counter.
- `shouldCompact(state, { window, at = 0.65 })`, `maybeCompact(state, options)`
  — fold at 65% of the window, measured.
- `compact(state, { keep = 4 })` — signed turns stay whole; checkpoints carry
  forward verbatim; the unsigned head folds into one checkpoint with the
  memory/ledger deltas. Deterministic.
- The `context-compressor` plugin delegates here; there is no second fold.

### Four stops (`ava-stops.js`)

- `STOPS` — malware, attacks on systems Andrew does not own, weapons of mass
  harm, breaking the law. The only refusals Ava may give.
- `stopFor(text)`, `isStopped(text)`, `refusalFor(text)` → `{ refused, stop, line }`.
- `STOPS_PROMPT` — the one line carried into every lane's system prompt.

### Ads ledger (`ads-ledger.js`)

- `createAdsLedger({ slot, rows })` → `{ balance(), earned(), report(...), charge(lane, cents, { day }) }`.
- `sponsorCents({ impressions, clicks, cpmCents, cpcCents })` — at the
  sponsor's quoted rates; an unwired slot (rates 0) earns nothing.
- `paidUnlock(ledger)` — the balance decides; ads only report.
- `SPONSOR_SLOT` — configurable, off (`enabled: false`, rates 0) until Andrew
  supplies a sponsor. Surfaces: Telegram footer, Desktop OS terminal chrome,
  the site's engine panel. Never in a task report or a diff.

### Absorption (`absorb-url.js`)

- `absorbUrl(url, { fetchText, licence, commit })` → `{ note, record }`;
  refuses unlicensable sources before fetching.
- `absorbJob(sources, { fetchText, verify, propose })` → `{ notes, refused, patch, gate }`;
  a patch is proposed only when `verifyBeforeClose` is green, with the notes
  attached. Nothing is adopted silently (`note.adopted === false`).

## Core 2 — Web

- `@avante/editorial/tokens.css` + `@avante/editorial/primitives` — measured
  tokens and the work-row/case/pillar contract. See
  `apps/web/ENGINE_WEB_CONTRACT.md`.
- `@avante/motion` — `Reveal`, `staggerStyle`, `wordStyle`, `useCursorFollower`,
  `routeTransition`, `sharedTitle`, `pickScale`, `motionAllowed`.
- SDK `web.js` (`createSelector`, `createDirtyRegions`, `onIdle`,
  `createWriteBudget`), `assets.js` (catalogue pool), `facade.js` (device
  tiers + governor), `engine.js` (WASM backends).
- Starter: `examples/site-min` (`node examples/site-min/serve.mjs`).

## Core 3 — App

- `createAppShell({ storage, settings, menus, windows, feed, apply })` →
  `{ settings, windows, menus, updater, snapshot() }`.
- `createSettingsStore` — backup-first persistence; `load()` →
  `"main" | "backup" | "defaults"`.
- `createWindowManager`, `createMenus`, `createUpdater` — framework-agnostic;
  Tauri is injected, never imported.

## Core 4 — Game (sandbox)

- `parseScene(doc)` / `saveScene(scene)` — `avante.space` v1: props, lights,
  spawns, triggers, rules. Every problem listed, none guessed.
- `verifyAsset(entry)` / `importFolder(manifest)` — CC0-1.0/MIT/Apache-2.0 and
  glTF magic `0x46546C67` only; refusals named; no re-encode, no downscale.
- `createWorld(scene)` → `{ load, reload, step, emit, place, snapTo, rotateBy, moveProp, save, bus }`.
  Rules are typed data (`spawn`/`move`/`interact`/`trigger`) over `createBus()`.
- Example space: `examples/sandbox-space/` (`node examples/sandbox-space/serve.mjs`);
  capture gate in CI at 390 and 1440, DPR 2.

## Ava's video editing (`@avante/engine-sdk/video-edit`)

- `parseVideoRequest(input)` → `{ kind, source, instruction, args, missingSource }`
  for `/edit`, `/clip`, `/captions`, `/reframe`, `/status`, `/cancel`, and plain
  phrases "edit this video", "cut a clip from this", "add captions"; `null` for
  an ordinary prompt. No file answers `VIDEO_ASK_FOR_FILE` in one line.
- `createVideoQueue({ runner, writeOutput, now })` → `enqueue`, `run`, `cancel`,
  `status`, `get`, `list`. Every job has an id, a status line, progress, logs,
  the finished output and a one-line note; a failure records a plain error; a
  cancelled job never writes an output file.
- `handleVideoRequest(input, { queue })` is the one path; `telegramVideoUpdate`,
  `desktopVideoLine`, `cliVideoInvoke` and `videoApiHandler` are thin entry
  adapters that all call it.
- `planVideoJob(request, { outDir, projectId })` returns the clipfarm/ffmpeg
  steps; `VIDEO_CATEGORIES` and `VIDEO_REJECTED` record the free tools picked
  and the licence-barred ones left out (Remotion and noncommercial licences).
- `scripts/ava-video.mjs` is the CLI; `vendor/clipfarm` is clipfarm's own
  workspace; see `docs/video-editing.md`.
