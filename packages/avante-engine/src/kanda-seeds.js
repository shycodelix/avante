/* ---------------------------------------------------------------------------
   Kanda Afterlight seed-deterministic generation.

   Every generator is a pure function of its seed (and domain salt). Same seed
   gives byte-identical JSON across calls and process runs. Crowd output is
   static placement data only: no instanced mesh and no draw-call plan, so the
   49-call lane stays untouched. Free CC0 data contracts only; no paid asset
   ids are emitted here.
   --------------------------------------------------------------------------- */

export const KANDA_SEED_DOMAINS = Object.freeze(["world", "street", "interior", "crowd", "encounter"]);
export const KANDA_SEED_VERSION = "kanda-seed-v1";

const UINT32 = 0xffffffff;

function normalizeSeed(seed) {
  if (typeof seed === "string") {
    let hash = 2166136261;
    for (const char of seed) {
      hash ^= char.codePointAt(0);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash >>> 0;
  }
  const number = Number(seed);
  if (!Number.isFinite(number)) throw new Error("kanda-seeds: seed must be a finite number or string");
  return Math.trunc(number) >>> 0;
}

export function seedHash(seed) {
  return normalizeSeed(seed).toString(16).padStart(8, "0");
}

function stream(seed, domain) {
  const index = KANDA_SEED_DOMAINS.indexOf(domain);
  if (index < 0) throw new Error(`kanda-seeds: unknown domain ${domain}`);
  let state = (normalizeSeed(seed) + Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    fixed(value, digits = 4) {
      return Number(value.toFixed(digits));
    },
  };
}

const STREET_KINDS = Object.freeze(["avenue", "night-market", "canal", "market-alley", "transit-row"]);
const STREET_SPELLS = Object.freeze(["drizzle", "dry", "neon-fog", "steam", "wind"]);
const ROOM_KINDS = Object.freeze(["shop", "arcade", "apartment", "kitchen", "garage"]);
const NPC_ROLES = Object.freeze(["vendor", "commuter", "courier", "resident", "player"]);
const ENCOUNTER_KINDS = Object.freeze(["ambient", "favour", "rival", "rumour", "trade"]);
const DIALOGUE_STATES = Object.freeze(["idle", "greeting", "quest", "turned-in"]);

export function generateStreet(seed) {
  const rng = stream(seed, "street");
  const blocks = [];
  const count = rng.int(4, 9);
  for (let index = 0; index < count; index += 1) {
    blocks.push({
      id: `block-${String(index + 1).padStart(2, "0")}`,
      kind: rng.pick(STREET_KINDS),
      width: rng.int(8, 22),
      depth: rng.int(8, 18),
      floors: rng.int(1, 7),
      signCount: rng.int(0, 4),
      wet: rng.next() > 0.35,
    });
  }
  return {
    version: KANDA_SEED_VERSION,
    domain: "street",
    seed: seedHash(seed),
    name: `${rng.pick(STREET_KINDS)}-${seedHash(seed)}`,
    weather: rng.pick(STREET_SPELLS),
    blocks,
  };
}

export function generateInterior(seed) {
  const rng = stream(seed, "interior");
  const rooms = [];
  const count = rng.int(2, 5);
  for (let index = 0; index < count; index += 1) {
    const width = rng.int(4, 12);
    const depth = rng.int(4, 10);
    rooms.push({
      id: `room-${index + 1}`,
      kind: rng.pick(ROOM_KINDS),
      width,
      depth,
      height: rng.int(3, 6),
      props: rng.int(2, 9),
      lit: rng.next() > 0.2,
      doorwayTo: index === count - 1 ? null : `room-${index + 2}`,
    });
  }
  return { version: KANDA_SEED_VERSION, domain: "interior", seed: seedHash(seed), rooms };
}

export function generateCrowd(seed) {
  const rng = stream(seed, "crowd");
  const people = [];
  const count = rng.int(12, 48);
  for (let index = 0; index < count; index += 1) {
    people.push({
      id: `npc-${String(index + 1).padStart(2, "0")}`,
      role: rng.pick(NPC_ROLES),
      x: rng.fixed(rng.next(), 3),
      z: rng.fixed(rng.next(), 3),
      heading: rng.fixed(rng.next() * Math.PI * 2, 4),
      palette: rng.int(0, 5),
    });
  }
  return {
    version: KANDA_SEED_VERSION,
    domain: "crowd",
    seed: seedHash(seed),
    mode: "static-merged-placement",
    instanced: false,
    drawCalls: 0,
    people,
  };
}

export function generateEncounter(seed) {
  const rng = stream(seed, "encounter");
  const kind = rng.pick(ENCOUNTER_KINDS);
  const role = rng.pick(NPC_ROLES);
  const state = rng.pick(DIALOGUE_STATES);
  return {
    version: KANDA_SEED_VERSION,
    domain: "encounter",
    seed: seedHash(seed),
    kind,
    npc: { role, mood: rng.pick(["calm", "busy", "wary", "warm"]), trust: rng.int(0, 10) },
    ambient: rng.pick(["rain-on-awning", "radio", "distant-train", "market-chatter", "quiet"]),
    dialogue: {
      state,
      branches: ["greeting", "quest", "turned-in"].map((branch) => ({
        branch,
        opens: branch === state || branch === "greeting",
        lineId: `${kind}-${branch}-${rng.int(1, 9)}`,
      })),
      stateAware: true,
    },
  };
}

export function generateKandaWorld(seed) {
  return {
    version: KANDA_SEED_VERSION,
    seed: seedHash(seed),
    street: generateStreet(seed),
    interior: generateInterior(seed),
    crowd: generateCrowd(seed),
    encounter: generateEncounter(seed),
  };
}

export { UINT32 as KANDA_SEED_UINT32 };
