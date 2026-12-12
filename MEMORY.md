# Memory

The durable facts the bot reads at the start of a turn (section 14.3). The
private working copy is `.internal/AGENT_MEMORY.md`, which is not committed; this
file is the published mirror, so the deployed bridge — which has no checkout of
the private folder — still knows them. Keep every line true in public.

- owner: Andy, Telegram chat id 8576940346, handle shycodelix.
- repos: shycodelix/avante (the engine, default branch master), shycodelix-site, clipfarm, avanteesports.
- site: https://shycodelix.vercel.app, deployed by Vercel on a push to main; the engine wasm is served at /avante/avante_engine.wasm.
- esports: https://avante-esports-w8d1fv.freebuff.site.
- the engine wasm is built from the pinned commit in `.cache/avante-engine`, never from a copy.
- site changes land as `patches/<name>/` on the engine repo, with the base and head SHAs in its README.
- the check gate is `npm test` in the engine; the site adds `npm run check:llm` and a build.
- the queue is `plans/nightly-queue.md`; the sync ledger is `.internal/SYNC_LEDGER.md`.
- the sponsor slot is not live yet, so every lane is a free one.
