import { createAssetPool, validateCatalog, CATALOG_FORMAT, CATALOG_VERSION } from "../../avante-embedded/src/assets.js";

// A field has an address, not a position in a generator's sequence.
export function slotValue(seed, slot, field) {
  let hash = 2166136261;
  for (const part of [seed, slot, field]) {
    for (const c of String(part)) hash = Math.imul(hash ^ c.codePointAt(0), 16777619);
    hash = Math.imul(hash ^ 0xff, 16777619);
  }
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  return (hash >>> 0) / 4294967296;
}

// The consumer supplies a tick-indexed input source. Drop suspension time,
// retain the fractional tick and cap a stalled frame at six completed steps.
export function fixedRoomClock() {
  let last = null, fraction = 0, tick = 0;
  return {
    get tick() { return tick; },
    pause() { last = null; },
    frame(now, step) {
      if (last !== null) fraction += Math.min(6, Math.max(0, now-last)*.06);
      last = now;
      while (fraction >= 1-1e-9) {
        step(tick++);
        fraction -= 1;
      }
    },
  };
}

// Each mount owns a pool and its resources. The lane outlives the mount so
// a decoder ignoring AbortSignal still occupies its slot until settlement.
export function optionalModelLane() {
  let busy = false, lastFrame = null;
  return function mount(entry, {load, attach, release, failed}) {
    let closed = false, owned;
    const pool = createAssetPool({load, fallback:false, budget:{perFrame:1,maxConcurrent:1}});
    pool.use(validateCatalog({format:CATALOG_FORMAT,version:CATALOG_VERSION,
      license:entry.license,entries:[entry]}));
    const ticket = pool.request(entry.id);
    const settled = ticket.promise.then(model => {
      if (closed) return release(model);
      owned = model;
      try { attach(model); }
      catch (error) {
        owned = null;
        release(model);
        throw error;
      }
    }).catch(error => { if (!closed) failed(error); });
    return {
      settled,
      pump(frame) {
        if (closed || busy || frame === lastFrame) return 0;
        const {started} = pool.pump();
        if (started) {
          lastFrame = frame;
          busy = true;
          settled.then(() => { busy = false; });
        }
        return started;
      },
      dispose() {
        if (closed) return;
        closed = true;
        ticket.cancel();
        pool.dispose();
        if (owned) release(owned);
        owned = null;
      },
    };
  };
}
