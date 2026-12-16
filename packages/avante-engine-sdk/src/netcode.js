/* ---------------------------------------------------------------------------
   Absorbed networking techniques, independently written for Avante Engine.

   Chunk C (links 68–70, 2026-12-16) put three permissive third-party repos
   whole under vendor/ and left no vendor code in this MIT tree. Nothing here
   is copied from a vendor tree; these are original implementations of ideas
   credited in docs/absorb-game-chunk-c.md:

   - server-authoritative tick model and input sequencing (Mirror, MIT;
     FishNet, Apache-2.0)
   - message framing with header, checksum and partial-read buffering
     (Mirror, MIT; FishNet, Apache-2.0)
   - lag compensation with bounded rewind history (FishNet, Apache-2.0;
     Mirror, MIT)
   - interest/visibility management around an observer (Mirror, MIT;
     FishNet, Apache-2.0)
   - snapshot buffering and interpolation between server ticks (Mirror, MIT)

   Everything here is opt-in: `AVANTE_NETCODE=1` (or `netcode: true` passed to
   sandbox `createWorld`) creates a netcode session on the world; default
   behavior stays as it was, so the default game and Streamer Room are
   untouched. The Streamer Room never enables it.
   --------------------------------------------------------------------------- */

export const NETCODE_FLAG = "AVANTE_NETCODE";
export const NETCODE_PROTOCOL = 1;
export const MESSAGE_TYPES = Object.freeze(["input", "snapshot", "ping", "pong", "spawn", "despawn", "event"]);
export const NETCODE_LIMITS = Object.freeze({
  maxMessageBytes: 1200,
  maxEntityCount: 1024,
  maxHistoryTicks: 64,
  maxRewindTicks: 12,
  maxVisible: 64,
  maxCatchUpTicks: 8,
  maxTickRate: 120,
});

const MAGIC_A = 0x41; // "A"
const MAGIC_V = 0x56; // "V"
const HEADER_BYTES = 18;
const TYPE_CODE = new Map(MESSAGE_TYPES.map((type, index) => [type, index + 1]));
const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Whether the netcode flag is on. Unknown or absent is off. */
export function isNetcodeEnabled(env = typeof process !== "undefined" ? process.env : null) {
  const raw = env?.[NETCODE_FLAG];
  return raw === true || raw === 1 || raw === "1" || String(raw).toLowerCase() === "true" || String(raw).toLowerCase() === "on";
}

const isFiniteVec3 = (p) => p && [p.x, p.y, p.z].every((n) => typeof n === "number" && Number.isFinite(n));

function fnv1a(bytes) {
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function normalizeEntities(entities, maxEntities = NETCODE_LIMITS.maxEntityCount) {
  const map = new Map();
  if (Array.isArray(entities)) {
    for (const entry of entities) {
      if (!entry || typeof entry.id !== "string" || !entry.id || !isFiniteVec3(entry)) continue;
      if (map.size >= maxEntities) throw new RangeError(`netcode: entity limit ${maxEntities} exceeded`);
      map.set(entry.id, { x: entry.x, y: entry.y, z: entry.z });
    }
  } else if (entities && typeof entities === "object") {
    for (const [id, point] of Object.entries(entities)) {
      if (!id || !isFiniteVec3(point)) continue;
      if (map.size >= maxEntities) throw new RangeError(`netcode: entity limit ${maxEntities} exceeded`);
      map.set(id, { x: point.x, y: point.y, z: point.z });
    }
  }
  return map;
}

const objectFromMap = (map) => Object.fromEntries([...map.entries()].map(([id, p]) => [id, { x: p.x, y: p.y, z: p.z }]));

/* ------------------------------ message framing ------------------------------ */

/**
 * Frame one message: `AV` magic, protocol, type, sequence, ack, payload length,
 * FNV-1a checksum and UTF-8 JSON body. Sequence and ack are uint32.
 */
export function encodeMessage({ type, seq = 0, ack = 0, payload = {}, maxBytes = NETCODE_LIMITS.maxMessageBytes } = {}) {
  const code = TYPE_CODE.get(type);
  if (!code) throw new TypeError(`netcode: unknown message type ${JSON.stringify(type)}`);
  for (const [name, value] of [["seq", seq], ["ack", ack]]) {
    if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) throw new RangeError(`netcode: ${name} must be a uint32`);
  }
  if (!Number.isInteger(maxBytes) || maxBytes < 1) throw new RangeError("netcode: maxBytes must be a positive integer");
  const body = encoder.encode(JSON.stringify(payload ?? null));
  if (body.length > maxBytes) throw new RangeError(`netcode: payload is ${body.length} bytes, over ${maxBytes}`);
  const out = new Uint8Array(HEADER_BYTES + body.length);
  out[0] = MAGIC_A;
  out[1] = MAGIC_V;
  out[2] = NETCODE_PROTOCOL;
  out[3] = code;
  const view = new DataView(out.buffer);
  view.setUint32(4, seq, false);
  view.setUint32(8, ack, false);
  view.setUint16(12, body.length, false);
  view.setUint32(14, fnv1a(body), false);
  out.set(body, HEADER_BYTES);
  return out;
}

/** Decode and validate one complete frame. Throws on any framing fault. */
export function decodeMessage(frame, { maxBytes = NETCODE_LIMITS.maxMessageBytes } = {}) {
  const bytes = frame instanceof Uint8Array ? frame : new Uint8Array(frame);
  if (bytes.length < HEADER_BYTES) throw new Error("netcode: frame is shorter than the header");
  if (bytes[0] !== MAGIC_A || bytes[1] !== MAGIC_V) throw new Error("netcode: bad frame magic");
  if (bytes[2] !== NETCODE_PROTOCOL) throw new Error(`netcode: protocol ${bytes[2]} is not ${NETCODE_PROTOCOL}`);
  const type = MESSAGE_TYPES[bytes[3] - 1];
  if (!type) throw new Error(`netcode: unknown message code ${bytes[3]}`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const seq = view.getUint32(4, false);
  const ack = view.getUint32(8, false);
  const length = view.getUint16(12, false);
  const checksum = view.getUint32(14, false);
  if (length > maxBytes) throw new RangeError(`netcode: payload is ${length} bytes, over ${maxBytes}`);
  if (bytes.length !== HEADER_BYTES + length) throw new Error("netcode: frame length does not match its header");
  const body = bytes.subarray(HEADER_BYTES);
  if (fnv1a(body) !== checksum) throw new Error("netcode: frame checksum mismatch");
  let payload;
  try {
    payload = JSON.parse(decoder.decode(body));
  } catch {
    throw new Error("netcode: payload is not JSON");
  }
  return { type, protocol: NETCODE_PROTOCOL, seq, ack, payload };
}

/** Incremental stream decoder: partial chunks wait until a whole frame arrives. */
export function createFrameDecoder({ maxBytes = NETCODE_LIMITS.maxMessageBytes } = {}) {
  if (!Number.isInteger(maxBytes) || maxBytes < 1) throw new RangeError("netcode: maxBytes must be a positive integer");
  let pending = new Uint8Array(0);
  return {
    push(chunk) {
      const incoming = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
      const merged = new Uint8Array(pending.length + incoming.length);
      merged.set(pending);
      merged.set(incoming, pending.length);
      pending = merged;
      const frames = [];
      while (pending.length >= HEADER_BYTES) {
        if (pending[0] !== MAGIC_A || pending[1] !== MAGIC_V) throw new Error("netcode: bad frame magic");
        const view = new DataView(pending.buffer, pending.byteOffset, pending.byteLength);
        if (pending[2] !== NETCODE_PROTOCOL) throw new Error(`netcode: protocol ${pending[2]} is not ${NETCODE_PROTOCOL}`);
        const length = view.getUint16(12, false);
        if (length > maxBytes) throw new RangeError(`netcode: payload is ${length} bytes, over ${maxBytes}`);
        const total = HEADER_BYTES + length;
        if (pending.length < total) break;
        const frame = pending.slice(0, total);
        pending = pending.slice(total);
        frames.push(decodeMessage(frame, { maxBytes }));
      }
      return frames;
    },
    get bufferedBytes() { return pending.length; },
    reset() { pending = new Uint8Array(0); },
  };
}

/* --------------------------- server-authoritative tick --------------------------- */

/** Fixed-step clock. A server tick is the only source of time. */
export function createTickClock({ tickRate = 30, startTick = 0, maxCatchUp = NETCODE_LIMITS.maxCatchUpTicks } = {}) {
  if (!Number.isFinite(tickRate) || tickRate <= 0 || tickRate > NETCODE_LIMITS.maxTickRate) {
    throw new RangeError(`netcode: tickRate must be in (0, ${NETCODE_LIMITS.maxTickRate}]`);
  }
  if (!Number.isInteger(startTick) || startTick < 0) throw new RangeError("netcode: startTick must be a non-negative integer");
  if (!Number.isInteger(maxCatchUp) || maxCatchUp < 1) throw new RangeError("netcode: maxCatchUp must be a positive integer");
  const step = 1 / tickRate;
  let tick = startTick;
  let accumulator = 0;
  return {
    tickRate,
    step,
    maxCatchUp,
    get tick() { return tick; },
    get accumulator() { return accumulator; },
    timeAt(atTick) { return atTick / tickRate; },
    tickAt(seconds) { return Math.floor(seconds * tickRate + 1e-9); },
    /** Advance by real elapsed seconds and return how many ticks were run. */
    advance(elapsedSeconds) {
      if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) {
        throw new RangeError("netcode: elapsedSeconds must be a finite non-negative number");
      }
      accumulator += elapsedSeconds;
      let due = 0;
      while (accumulator + 1e-9 >= step && due < maxCatchUp) {
        accumulator -= step;
        due += 1;
      }
      // Drop whole unpayable ticks past the catch-up cap so the clock never spirals.
      const dropped = Math.floor((accumulator + 1e-9) / step);
      if (dropped > 0) accumulator -= dropped * step;
      if (accumulator < 0 && accumulator > -1e-6) accumulator = 0;
      tick += due;
      return due;
    },
  };
}

/**
 * Server authority: one tick clock, one pending input per client, stale or
 * duplicate sequence numbers refused. Each tick drains inputs once and calls
 * `simulate` in sorted client order.
 */
export function createServerAuthority({
  tickRate = 30,
  maxCatchUp = NETCODE_LIMITS.maxCatchUpTicks,
  maxClients = 64,
  maxInputBytes = 512,
} = {}) {
  if (!Number.isInteger(maxClients) || maxClients < 1) throw new RangeError("netcode: maxClients must be a positive integer");
  if (!Number.isInteger(maxInputBytes) || maxInputBytes < 1) throw new RangeError("netcode: maxInputBytes must be a positive integer");
  const clock = createTickClock({ tickRate, maxCatchUp });
  const pending = new Map();
  const lastSeq = new Map();
  return {
    clock,
    get tick() { return clock.tick; },
    get pendingCount() { return pending.size; },
    setInput(clientId, seq, input = null) {
      if (typeof clientId !== "string" || !clientId) throw new TypeError("netcode: clientId must be a non-empty string");
      if (!Number.isInteger(seq) || seq < 0) throw new RangeError("netcode: seq must be a non-negative integer");
      if (!pending.has(clientId) && !lastSeq.has(clientId) && lastSeq.size >= maxClients) {
        return { ok: false, error: "client limit reached" };
      }
      const last = lastSeq.get(clientId);
      const pendingSeq = pending.get(clientId)?.seq;
      if ((last !== undefined && seq <= last) || (pendingSeq !== undefined && seq <= pendingSeq)) {
        return { ok: false, error: "stale input" };
      }
      const text = JSON.stringify(input ?? null);
      if (text.length > maxInputBytes) return { ok: false, error: "input too large" };
      pending.set(clientId, { seq, input: JSON.parse(text) });
      return { ok: true, seq };
    },
    /** Advance by elapsed seconds; return one result per tick with drained inputs. */
    step(elapsedSeconds, simulate = () => undefined) {
      if (typeof simulate !== "function") throw new TypeError("netcode: simulate must be a function");
      const ticks = clock.advance(elapsedSeconds);
      const results = [];
      for (let i = 1; i <= ticks; i += 1) {
        const tick = clock.tick - ticks + i;
        const inputs = [...pending.entries()]
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([clientId, { seq, input }]) => ({ clientId, seq, input }));
        for (const item of inputs) lastSeq.set(item.clientId, item.seq);
        pending.clear();
        results.push({ tick, inputs, output: simulate({ tick, inputs }) });
      }
      return results;
    },
  };
}

/* ------------------------------- snapshot interpolation ------------------------------- */

/** Linear position interpolation between two snapshots; alpha is clamped to 0..1. */
export function interpolateSnapshots(from, to, alpha) {
  if (!Number.isFinite(alpha)) throw new RangeError("netcode: alpha must be a finite number");
  const a = normalizeEntities(from);
  const b = normalizeEntities(to);
  const t = Math.min(1, Math.max(0, alpha));
  const out = {};
  for (const [id, point] of b) {
    const start = a.get(id);
    if (!start) {
      out[id] = { x: point.x, y: point.y, z: point.z };
      continue;
    }
    out[id] = {
      x: start.x + (point.x - start.x) * t,
      y: start.y + (point.y - start.y) * t,
      z: start.z + (point.z - start.z) * t,
    };
  }
  return out;
}

/**
 * Bounded snapshot history for a client. `sample(renderTick)` clamps at the
 * ends and interpolates between the two bracketing snapshots.
 */
export function createSnapshotBuffer({
  capacity = 32,
  delayTicks = 2,
  maxEntities = NETCODE_LIMITS.maxEntityCount,
} = {}) {
  if (!Number.isInteger(capacity) || capacity < 2) throw new RangeError("netcode: capacity must be at least 2");
  if (!Number.isFinite(delayTicks) || delayTicks < 0) throw new RangeError("netcode: delayTicks must be non-negative");
  if (!Number.isInteger(maxEntities) || maxEntities < 1) throw new RangeError("netcode: maxEntities must be a positive integer");
  const frames = new Map();
  const ticks = () => [...frames.keys()].sort((a, b) => a - b);
  return {
    capacity,
    delayTicks,
    get size() { return frames.size; },
    ticks,
    has(tick) { return frames.has(tick); },
    push(tick, entities) {
      if (!Number.isInteger(tick) || tick < 0) throw new RangeError("netcode: snapshot tick must be a non-negative integer");
      if (frames.has(tick)) return false;
      if (frames.size >= capacity) frames.delete(ticks()[0]);
      frames.set(tick, normalizeEntities(entities, maxEntities));
      return true;
    },
    /** Render tick for a server tick: hold `delayTicks` behind the server. */
    renderTick(serverTick) {
      if (!Number.isFinite(serverTick)) throw new RangeError("netcode: serverTick must be a finite number");
      return serverTick - delayTicks;
    },
    /** Sample the world at a (possibly fractional) render tick. */
    sample(renderTick) {
      if (!Number.isFinite(renderTick)) throw new RangeError("netcode: renderTick must be a finite number");
      const all = ticks();
      if (all.length === 0) return null;
      if (renderTick <= all[0]) return objectFromMap(frames.get(all[0]));
      if (renderTick >= all[all.length - 1]) return objectFromMap(frames.get(all[all.length - 1]));
      let low = all[0];
      let high = all[all.length - 1];
      for (const tick of all) {
        if (tick <= renderTick) low = tick;
        if (tick >= renderTick) { high = tick; break; }
      }
      if (low === high) return objectFromMap(frames.get(low));
      const alpha = (renderTick - low) / (high - low);
      return interpolateSnapshots(objectFromMap(frames.get(low)), objectFromMap(frames.get(high)), alpha);
    },
    retireBefore(tick) {
      for (const key of ticks()) if (key < tick) frames.delete(key);
      return frames.size;
    },
  };
}

/* -------------------------------- lag compensation -------------------------------- */

/**
 * Server history for lag compensation. `rewind(serverTick, latencyTicks)`
 * clamps rewind to `maxRewindTicks` and interpolates between stored frames.
 */
export function createLagCompensator({
  historyTicks = 32,
  maxRewindTicks = NETCODE_LIMITS.maxRewindTicks,
  maxEntities = NETCODE_LIMITS.maxEntityCount,
} = {}) {
  if (!Number.isInteger(historyTicks) || historyTicks < 2 || historyTicks > NETCODE_LIMITS.maxHistoryTicks) {
    throw new RangeError(`netcode: historyTicks must be in [2, ${NETCODE_LIMITS.maxHistoryTicks}]`);
  }
  if (!Number.isFinite(maxRewindTicks) || maxRewindTicks < 0) throw new RangeError("netcode: maxRewindTicks must be non-negative");
  if (!Number.isInteger(maxEntities) || maxEntities < 1) throw new RangeError("netcode: maxEntities must be a positive integer");
  const history = new Map();
  const ticks = () => [...history.keys()].sort((a, b) => a - b);

  const sample = (targetTick) => {
    const all = ticks();
    if (all.length === 0) return {};
    if (targetTick <= all[0]) return objectFromMap(history.get(all[0]));
    if (targetTick >= all[all.length - 1]) return objectFromMap(history.get(all[all.length - 1]));
    let low = all[0];
    let high = all[all.length - 1];
    for (const tick of all) {
      if (tick <= targetTick) low = tick;
      if (tick >= targetTick) { high = tick; break; }
    }
    if (low === high) return objectFromMap(history.get(low));
    const alpha = (targetTick - low) / (high - low);
    return interpolateSnapshots(objectFromMap(history.get(low)), objectFromMap(history.get(high)), alpha);
  };

  return {
    historyTicks,
    maxRewindTicks,
    get size() { return history.size; },
    ticks,
    record(tick, entities) {
      if (!Number.isInteger(tick) || tick < 0) throw new RangeError("netcode: history tick must be a non-negative integer");
      if (history.has(tick)) return false;
      if (history.size >= historyTicks) history.delete(ticks()[0]);
      history.set(tick, normalizeEntities(entities, maxEntities));
      return true;
    },
    /** Rewind to the shooter's view: current tick minus latency, clamped. */
    rewind(serverTick, latencyTicks = 0) {
      if (!Number.isInteger(serverTick) || serverTick < 0) throw new RangeError("netcode: serverTick must be a non-negative integer");
      if (!Number.isFinite(latencyTicks) || latencyTicks < 0) throw new RangeError("netcode: latencyTicks must be non-negative");
      const rewoundTicks = Math.min(latencyTicks, maxRewindTicks);
      const targetTick = serverTick - rewoundTicks;
      return { tick: targetTick, rewoundTicks, entities: sample(targetTick) };
    },
    /** Closest ray hit against the rewound world. Radius defaults to 0.5. */
    traceShot({ serverTick, latencyTicks = 0, origin, direction, range, radius = 0.5 } = {}) {
      if (!isFiniteVec3(origin)) throw new TypeError("netcode: origin must be { x, y, z }");
      if (!isFiniteVec3(direction)) throw new TypeError("netcode: direction must be { x, y, z }");
      const length = Math.hypot(direction.x, direction.y, direction.z);
      if (!(length > 0)) throw new RangeError("netcode: direction must be non-zero");
      if (!Number.isFinite(range) || range <= 0) throw new RangeError("netcode: range must be positive");
      if (!Number.isFinite(radius) || radius < 0) throw new RangeError("netcode: radius must be non-negative");
      const dx = direction.x / length;
      const dy = direction.y / length;
      const dz = direction.z / length;
      const { tick, rewoundTicks, entities } = this.rewind(serverTick, latencyTicks);
      let best = null;
      for (const [id, point] of Object.entries(entities)) {
        const ox = point.x - origin.x;
        const oy = point.y - origin.y;
        const oz = point.z - origin.z;
        const along = ox * dx + oy * dy + oz * dz;
        if (along < -radius || along > range + radius) continue;
        const distSq = ox * ox + oy * oy + oz * oz;
        const perpSq = distSq - along * along;
        if (perpSq > radius * radius) continue;
        const distance = Math.max(0, along - Math.sqrt(radius * radius - perpSq));
        if (distance > range) continue;
        if (!best || distance < best.distance || (distance === best.distance && id < best.id)) {
          best = {
            id,
            distance,
            point: { x: origin.x + dx * distance, y: origin.y + dy * distance, z: origin.z + dz * distance },
          };
        }
      }
      return best ? { hit: true, tick, rewoundTicks, ...best } : { hit: false, tick, rewoundTicks };
    },
  };
}

/* ------------------------------ interest management ------------------------------ */

/** Per-observer visibility: radius filter, nearest first, deterministic tie-break. */
export function createInterestManager({
  radius = 32,
  maxVisible = NETCODE_LIMITS.maxVisible,
  maxObservers = NETCODE_LIMITS.maxEntityCount,
} = {}) {
  if (!Number.isFinite(radius) || radius <= 0) throw new RangeError("netcode: radius must be positive");
  if (!Number.isInteger(maxVisible) || maxVisible < 1) throw new RangeError("netcode: maxVisible must be a positive integer");
  if (!Number.isInteger(maxObservers) || maxObservers < 1) throw new RangeError("netcode: maxObservers must be a positive integer");
  const observers = new Map();
  return {
    radius,
    maxVisible,
    setObserver(id, position) {
      if (typeof id !== "string" || !id) throw new TypeError("netcode: observer id must be a non-empty string");
      if (!isFiniteVec3(position)) throw new TypeError("netcode: observer position must be { x, y, z }");
      if (!observers.has(id) && observers.size >= maxObservers) throw new RangeError("netcode: observer limit reached");
      observers.set(id, { x: position.x, y: position.y, z: position.z });
      return true;
    },
    removeObserver(id) { return observers.delete(id); },
    /** Visible entity ids for one observer, nearest first, capped at maxVisible. */
    visibleFor(observerId, entities) {
      const observer = observers.get(observerId);
      if (!observer) throw new Error(`netcode: unknown observer ${JSON.stringify(observerId)}`);
      const rows = [];
      for (const [id, point] of normalizeEntities(entities)) {
        const dx = point.x - observer.x;
        const dy = point.y - observer.y;
        const dz = point.z - observer.z;
        const distance = Math.hypot(dx, dy, dz);
        if (distance <= radius) rows.push({ id, distance });
      }
      rows.sort((a, b) => a.distance - b.distance || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      return rows.slice(0, maxVisible).map((row) => row.id);
    },
  };
}

/* ------------------------------------ session ------------------------------------ */

/** One opt-in netcode part: clock, authority, snapshots, lag compensation and interest. */
export function createNetcodeSession(options = {}) {
  const tickRate = options.tickRate ?? 30;
  const snapshotRate = options.snapshotRate ?? 10;
  if (!Number.isFinite(snapshotRate) || snapshotRate <= 0) throw new RangeError("netcode: snapshotRate must be positive");
  const interpolationDelayTicks = options.interpolationDelayTicks ?? 2;
  const maxCatchUp = options.maxCatchUp ?? NETCODE_LIMITS.maxCatchUpTicks;
  const clock = createTickClock({ tickRate, maxCatchUp });
  const authority = createServerAuthority({ tickRate, maxCatchUp });
  const snapshots = createSnapshotBuffer({
    delayTicks: interpolationDelayTicks,
    capacity: options.snapshotCapacity ?? 32,
  });
  const lagCompensation = createLagCompensator({
    historyTicks: options.historyTicks ?? 32,
    maxRewindTicks: options.maxRewindTicks ?? NETCODE_LIMITS.maxRewindTicks,
  });
  const interest = createInterestManager({
    radius: options.interestRadius ?? 32,
    maxVisible: options.maxVisible ?? NETCODE_LIMITS.maxVisible,
  });
  const snapshotEveryTicks = Math.max(1, Math.round(tickRate / Math.min(snapshotRate, tickRate)));
  return {
    protocol: NETCODE_PROTOCOL,
    tickRate,
    snapshotRate,
    snapshotEveryTicks,
    interpolationDelayTicks,
    clock,
    authority,
    snapshots,
    lagCompensation,
    interest,
    encodeMessage,
    decodeMessage,
    createFrameDecoder: () => createFrameDecoder({ maxBytes: options.maxMessageBytes ?? NETCODE_LIMITS.maxMessageBytes }),
    isSnapshotTick(tick) {
      if (!Number.isInteger(tick) || tick < 0) throw new RangeError("netcode: tick must be a non-negative integer");
      return tick % snapshotEveryTicks === 0;
    },
  };
}
