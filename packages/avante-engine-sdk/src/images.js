/* ---------------------------------------------------------------------------
   Images — generate and edit at full size, on free lanes only.

   Two lanes, both free and both local:
     - `engine`       the engine's own procedural generator, MIT, offline, no key,
                      no network, deterministic from prompt + seed;
     - `local-openai` a local OpenAI-compatible image server on 127.0.0.1
                      (LocalAI MIT, stable-diffusion.cpp MIT), used when one is
                      there and reachable in a quarter second.

   A paid lane does not exist here: every lane is checked by `assertFreeLane`,
   and `localBaseUrl` refuses any host that is not this machine. Nothing in
   this file reads an API key, and nothing here sends an image anywhere.

   PNG is written and read in this file (no zlib dependency, no native module):
   a stored-deflate encoder for the generated image and a full inflater for a
   PNG a local lane returns. Every image stays at the size it was made: there is
   no downscale op, and `resize` is refused by name.

   Rules held here and proven in `scripts/test-ava-image.mjs`:
     - same prompt + seed + size gives byte-identical pixels and PNG;
     - generated and edited images keep their exact full dimensions;
     - an edit never touches the source pixels, and the store keeps revisions;
     - a paid lane, a non-local URL and a card/secret are refused before any call.
   --------------------------------------------------------------------------- */

export const IMAGE_LANES = Object.freeze([
  Object.freeze({
    id: "engine",
    label: "Engine procedural (MIT, offline)",
    licence: "MIT",
    local: true,
    paid: false,
    requires: "none",
  }),
  Object.freeze({
    id: "local-openai",
    label: "Local OpenAI-compatible image server",
    licence: "MIT (LocalAI / stable-diffusion.cpp — separate process, not vendored)",
    local: true,
    paid: false,
    requires: "http://127.0.0.1:8080",
  }),
]);

export const DEFAULT_IMAGE_SIZE = 512;
export const MIN_IMAGE_DIMENSION = 16;
export const MAX_IMAGE_DIMENSION = 2048;
export const MAX_IMAGE_PIXELS = 2048 * 2048;
export const ENGINE_LANE = "engine";
export const LOCAL_LANE_ID = "local-openai";
export const IMAGE_OPS = Object.freeze(["flip-h", "flip-v", "rotate", "invert", "grayscale", "posterize", "crop", "tint", "brightness"]);

export function laneById(id) {
  return IMAGE_LANES.find((lane) => lane.id === id) || null;
}

/** Every free lane the engine can use, or a refusal naming why. */
export function assertFreeLane(id = ENGINE_LANE) {
  const lane = laneById(String(id || ""));
  if (!lane) {
    const known = IMAGE_LANES.map((entry) => entry.id).join(", ");
    throw new Error(`image: unknown lane "${id}"; the free lanes are ${known}; a paid lane is never used`);
  }
  if (lane.paid !== false || lane.local !== true) throw new Error(`image: lane "${lane.id}" is not a free local lane, so it is refused`);
  return lane;
}

/* ------------------------------------------------------------------ bits --- */

export function hash32(text = "") {
  let hash = 0x811c9dc5;
  const body = String(text ?? "");
  for (let i = 0; i < body.length; i += 1) {
    hash ^= body.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hslToRgb(h, s, l) {
  const hue = ((h % 360) + 360) % 360 / 360;
  const sat = Math.min(1, Math.max(0, s));
  const light = Math.min(1, Math.max(0, l));
  if (sat === 0) {
    const v = Math.round(light * 255);
    return [v, v, v];
  }
  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
  const p = 2 * light - q;
  const channel = (t) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [
    Math.round(channel(hue + 1 / 3) * 255),
    Math.round(channel(hue) * 255),
    Math.round(channel(hue - 1 / 3) * 255),
  ];
}

const clampByte = (value) => Math.max(0, Math.min(255, Math.round(value)));

function mix(a, b, t) {
  return [
    clampByte(a[0] + (b[0] - a[0]) * t),
    clampByte(a[1] + (b[1] - a[1]) * t),
    clampByte(a[2] + (b[2] - a[2]) * t),
  ];
}

function putPixel(data, width, x, y, rgb, alpha = 255) {
  const rowBytes = width * 4;
  if (x < 0 || y < 0 || x >= width || y >= data.length / rowBytes) return;
  const at = (y * width + x) * 4;
  if (at + 3 >= data.length) return;
  data[at] = rgb[0];
  data[at + 1] = rgb[1];
  data[at + 2] = rgb[2];
  data[at + 3] = alpha;
}

/* ----------------------------------------------------------------- sizes --- */

/** Parse `512x512`, `{ width, height }` or a number; never silently resizes. */
export function parseImageSize(input, fallback = DEFAULT_IMAGE_SIZE) {
  let width = fallback;
  let height = fallback;
  if (typeof input === "number") {
    width = input;
    height = input;
  } else if (typeof input === "string" && input.trim()) {
    const match = /^\s*(\d+)\s*[x×]\s*(\d+)\s*$/i.exec(input);
    if (!match) throw new Error(`image: size must be WIDTHxHEIGHT, got "${input}"`);
    width = Number(match[1]);
    height = Number(match[2]);
  } else if (input && typeof input === "object") {
    width = Number(input.width ?? fallback);
    height = Number(input.height ?? fallback);
  } else if (input !== undefined && input !== null) {
    throw new Error("image: size must be WIDTHxHEIGHT or { width, height }");
  }
  if (!Number.isInteger(width) || !Number.isInteger(height)) throw new Error("image: width and height must be whole numbers");
  if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
    throw new Error(`image: size ${width}x${height} is under ${MIN_IMAGE_DIMENSION}px; nothing is downscaled`);
  }
  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    throw new Error(`image: size ${width}x${height} is over ${MAX_IMAGE_DIMENSION}px`);
  }
  if (width * height > MAX_IMAGE_PIXELS) throw new Error(`image: ${width}x${height} is over ${MAX_IMAGE_PIXELS} pixels`);
  return { width, height };
}

/* -------------------------------------------------------------- the paint --- */

function sceneOf(prompt) {
  const text = String(prompt || "").toLowerCase();
  if (/\b(night|moon|star|space|galaxy|dark)\b/.test(text)) return "night";
  if (/\b(sunset|dusk|sunrise|golden|dawn)\b/.test(text)) return "sunset";
  if (/\b(sea|ocean|water|beach|wave|lake|river)\b/.test(text)) return "ocean";
  if (/\b(forest|tree|wood|jungle|green|leaf)\b/.test(text)) return "forest";
  if (/\b(city|skyline|building|street|town)\b/.test(text)) return "city";
  if (/\b(abstract|geometric|pattern|shapes)\b/.test(text)) return "abstract";
  return "day";
}

/**
 * The engine lane: one prompt, one seed, one exact size.
 *
 * The pixels are deterministic: the same prompt, seed and size produce the
 * same bytes, every pixel is painted, and the size requested is the size made.
 */
export function generatePixels({ prompt = "", width = DEFAULT_IMAGE_SIZE, height = DEFAULT_IMAGE_SIZE, seed = 0 } = {}) {
  const size = parseImageSize({ width, height });
  const w = size.width;
  const h = size.height;
  const scene = sceneOf(prompt);
  const seedBase = (hash32(prompt) ^ Math.trunc(Number(seed) || 0)) >>> 0;
  const rng = mulberry32(seedBase);
  const data = new Uint8Array(w * h * 4);
  const baseHue = rng() * 360;

  let skyTop;
  let skyBottom;
  let hill;
  let ground;
  if (scene === "night") {
    skyTop = hslToRgb(baseHue * 0.3 + 220, 0.55, 0.08);
    skyBottom = hslToRgb(baseHue * 0.3 + 250, 0.5, 0.24);
    hill = hslToRgb(baseHue * 0.2 + 230, 0.35, 0.16);
    ground = hslToRgb(baseHue * 0.2 + 240, 0.3, 0.1);
  } else if (scene === "sunset") {
    skyTop = hslToRgb(268 + rng() * 20, 0.55, 0.34);
    skyBottom = hslToRgb(22 + rng() * 18, 0.85, 0.66);
    hill = hslToRgb(284, 0.35, 0.26);
    ground = hslToRgb(300, 0.25, 0.16);
  } else if (scene === "ocean") {
    skyTop = hslToRgb(198 + rng() * 18, 0.62, 0.58);
    skyBottom = hslToRgb(188 + rng() * 14, 0.55, 0.82);
    hill = hslToRgb(206, 0.42, 0.34);
    ground = hslToRgb(196, 0.66, 0.32);
  } else if (scene === "forest") {
    skyTop = hslToRgb(96 + rng() * 24, 0.36, 0.72);
    skyBottom = hslToRgb(68 + rng() * 18, 0.45, 0.86);
    hill = hslToRgb(131 + rng() * 14, 0.42, 0.28);
    ground = hslToRgb(118, 0.46, 0.2);
  } else if (scene === "city") {
    skyTop = hslToRgb(214 + rng() * 16, 0.46, 0.44);
    skyBottom = hslToRgb(34 + rng() * 16, 0.52, 0.78);
    hill = hslToRgb(224, 0.28, 0.26);
    ground = hslToRgb(222, 0.3, 0.16);
  } else if (scene === "abstract") {
    skyTop = hslToRgb(baseHue, 0.55, 0.3);
    skyBottom = hslToRgb(baseHue + 120, 0.6, 0.68);
    hill = hslToRgb(baseHue + 200, 0.5, 0.44);
    ground = hslToRgb(baseHue + 300, 0.42, 0.24);
  } else {
    skyTop = hslToRgb(204 + rng() * 22, 0.58, 0.6);
    skyBottom = hslToRgb(36 + rng() * 24, 0.5, 0.88);
    hill = hslToRgb(154, 0.32, 0.4);
    ground = hslToRgb(112, 0.42, 0.32);
  }

  // Sky: a full-height gradient first, so every pixel is painted.
  for (let y = 0; y < h; y += 1) {
    const t = h === 1 ? 0 : y / (h - 1);
    const rgb = mix(skyTop, skyBottom, t);
    for (let x = 0; x < w; x += 1) putPixel(data, w, x, y, rgb, 255);
  }

  // Stars on a night scene.
  if (scene === "night") {
    const count = Math.min(1400, Math.floor((w * h) / 900));
    for (let i = 0; i < count; i += 1) {
      const x = Math.floor(rng() * w);
      const y = Math.floor(rng() * h * 0.72);
      const bright = 170 + Math.floor(rng() * 85);
      putPixel(data, w, x, y, [bright, bright, Math.min(255, bright + 20)], 255);
      if (rng() > 0.75 && x + 1 < w) putPixel(data, w, x + 1, y, [bright - 40, bright - 40, bright], 255);
    }
  }

  // The one sun or moon.
  const orbX = Math.floor(w * (0.16 + 0.68 * rng()));
  const orbY = Math.floor(h * (0.14 + 0.22 * rng()));
  const orbR = Math.max(8, Math.floor(Math.min(w, h) * (0.055 + 0.045 * rng())));
  const orbColor = scene === "night" ? [226, 232, 244] : scene === "sunset" ? [255, 224, 168] : [255, 244, 214];
  for (let y = Math.max(0, orbY - orbR * 3); y < Math.min(h, orbY + orbR * 3); y += 1) {
    for (let x = Math.max(0, orbX - orbR * 3); x < Math.min(w, orbX + orbR * 3); x += 1) {
      const d = Math.hypot(x - orbX, y - orbY);
      if (d <= orbR) putPixel(data, w, x, y, orbColor, 255);
      else if (d <= orbR * 2.6) {
        const at = (y * w + x) * 4;
        const glow = Math.max(0, 1 - d / (orbR * 2.6)) * 0.22;
        data[at] = clampByte(data[at] * (1 - glow) + orbColor[0] * glow);
        data[at + 1] = clampByte(data[at + 1] * (1 - glow) + orbColor[1] * glow);
        data[at + 2] = clampByte(data[at + 2] * (1 - glow) + orbColor[2] * glow);
      }
    }
  }

  const horizon = Math.floor(h * (0.54 + 0.14 * rng()));

  // Three hill layers, far to near, so the silhouette reads with depth.
  if (scene !== "abstract" && scene !== "city") {
    for (let layer = 0; layer < 3; layer += 1) {
      const depth = (3 - layer) / 3;
      const amplitude = h * (0.035 + 0.045 * layer) * (0.7 + 0.5 * rng());
      const frequency = (0.004 + 0.004 * rng()) * (1 + layer * 0.5);
      const phase = rng() * Math.PI * 2;
      const tone = mix(mix(skyBottom, hill, 0.35 + 0.2 * layer), ground, 0.55 - 0.2 * layer);
      const offset = horizon - depth * h * 0.12;
      for (let x = 0; x < w; x += 1) {
        const ridge = offset + Math.sin(x * frequency + phase) * amplitude + Math.sin(x * frequency * 2.7 + phase * 1.6) * amplitude * 0.35;
        for (let y = Math.max(0, Math.floor(ridge)); y < h; y += 1) putPixel(data, w, x, y, tone, 255);
      }
    }
  }

  // Foreground by scene.
  if (scene === "ocean") {
    for (let y = horizon; y < h; y += 1) {
      const t = (y - horizon) / Math.max(1, h - horizon);
      const deep = mix(ground, [12, 46, 78], t * 0.55);
      for (let x = 0; x < w; x += 1) {
        const wave = Math.sin((x * 0.05) + y * 0.35 + seedBase) * 10 * (0.3 + t);
        const shine = Math.sin((x * 0.02) - y * 0.6) > 0.86 ? 36 : 0;
        putPixel(data, w, x, y, [clampByte(deep[0] + wave + shine), clampByte(deep[1] + wave + shine), clampByte(deep[2] + wave + shine)], 255);
      }
    }
    for (let x = 0; x < w; x += 1) {
      const y = horizon + Math.floor(Math.abs(x - orbX) * 0.06) + Math.floor((Math.sin(x * 0.08) + 1) * 6);
      if (y < h) putPixel(data, w, x, y, orbColor, 180);
    }
  } else if (scene === "city") {
    const count = 7 + Math.floor(rng() * 8);
    let x = -Math.floor(w * 0.04);
    for (let i = 0; i < count && x < w; i += 1) {
      const bw = Math.max(18, Math.floor(w * (0.05 + 0.08 * rng())));
      const bh = Math.floor(h * (0.14 + 0.34 * rng()));
      const tone = hslToRgb(220 + rng() * 20, 0.22, 0.12 + 0.14 * rng());
      const top = h - bh;
      for (let yy = Math.max(0, top); yy < h; yy += 1) {
        for (let xx = Math.max(0, x); xx < Math.min(w, x + bw); xx += 1) putPixel(data, w, xx, yy, tone, 255);
      }
      for (let yy = top + 8; yy < h - 8; yy += 14) {
        for (let xx = x + 6; xx < x + bw - 6; xx += 12) {
          if (rng() > 0.55) putPixel(data, w, xx, yy, [250, 214, 122], 255);
        }
      }
      x += bw + Math.floor(w * (0.01 + 0.02 * rng()));
    }
  } else if (scene === "forest") {
    const trees = 9 + Math.floor(rng() * 10);
    for (let i = 0; i < trees; i += 1) {
      const tx = Math.floor(rng() * w);
      const th = Math.floor(h * (0.2 + 0.32 * rng()));
      const tw = Math.max(6, Math.floor(th * 0.34));
      const top = h - th;
      const tone = hslToRgb(120 + rng() * 24, 0.44, 0.16 + 0.12 * rng());
      for (let yy = top; yy < h; yy += 1) {
        const spread = Math.floor(((yy - top) / Math.max(1, th)) * tw * 0.6) + 2;
        for (let xx = tx - spread; xx <= tx + spread; xx += 1) putPixel(data, w, xx, yy, tone, 255);
      }
      for (let yy = h - Math.floor(th * 0.25); yy < h; yy += 1) {
        for (let xx = tx - 2; xx <= tx + 2; xx += 1) putPixel(data, w, xx, yy, [70, 46, 28], 255);
      }
    }
  } else if (scene === "abstract") {
    const shapes = 5 + Math.floor(rng() * 8);
    for (let i = 0; i < shapes; i += 1) {
      const hue = (baseHue + i * 47 + rng() * 30) % 360;
      const color = hslToRgb(hue, 0.62, 0.42 + 0.24 * rng());
      const cx = Math.floor(rng() * w);
      const cy = Math.floor(rng() * h);
      const radius = Math.max(10, Math.floor(Math.min(w, h) * (0.04 + 0.16 * rng())));
      const alpha = 0.25 + 0.45 * rng();
      const ring = rng() > 0.5;
      for (let y = Math.max(0, cy - radius); y < Math.min(h, cy + radius); y += 1) {
        for (let x = Math.max(0, cx - radius); x < Math.min(w, cx + radius); x += 1) {
          const d = Math.hypot(x - cx, y - cy);
          if (d > radius) continue;
          if (ring && d < radius * 0.55) continue;
          const at = (y * w + x) * 4;
          data[at] = clampByte(data[at] * (1 - alpha) + color[0] * alpha);
          data[at + 1] = clampByte(data[at + 1] * (1 - alpha) + color[1] * alpha);
          data[at + 2] = clampByte(data[at + 2] * (1 - alpha) + color[2] * alpha);
        }
      }
    }
  } else {
    for (let y = horizon; y < h; y += 1) {
      const t = (y - horizon) / Math.max(1, h - horizon);
      const rgb = mix(hill, ground, t);
      for (let x = 0; x < w; x += 1) {
        const grain = (rng() - 0.5) * 18;
        putPixel(data, w, x, y, [clampByte(rgb[0] + grain), clampByte(rgb[1] + grain), clampByte(rgb[2] + grain)], 255);
      }
    }
  }

  return { width: w, height: h, data, prompt: String(prompt || ""), seed: Math.trunc(Number(seed) || 0), lane: ENGINE_LANE, scene };
}

/* ------------------------------------------------------------------- PNG --- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes, start = 0, end = bytes.length) {
  let crc = 0xffffffff;
  for (let i = start; i < end; i += 1) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function adler32(bytes) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function writeU32BE(target, at, value) {
  const v = value >>> 0;
  target[at] = (v >>> 24) & 0xff;
  target[at + 1] = (v >>> 16) & 0xff;
  target[at + 2] = (v >>> 8) & 0xff;
  target[at + 3] = v & 0xff;
}

function readU32BE(bytes, at) {
  return ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;
}

function asciiBytes(text) {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

function concatBytes(parts) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** A zlib stream made of stored (uncompressed) deflate blocks. Valid everywhere. */
export function zlibStore(data) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const chunks = [];
  let at = 0;
  if (bytes.length === 0) chunks.push(Uint8Array.from([1, 0, 0, 0xff, 0xff]));
  while (at < bytes.length) {
    const len = Math.min(65535, bytes.length - at);
    const final = at + len >= bytes.length ? 1 : 0;
    const header = Uint8Array.from([final, len & 0xff, (len >>> 8) & 0xff, (~len) & 0xff, ((~len) >>> 8) & 0xff]);
    chunks.push(header, bytes.subarray(at, at + len));
    at += len;
  }
  const body = concatBytes(chunks);
  const out = new Uint8Array(2 + body.length + 4);
  out[0] = 0x78;
  out[1] = 0x01;
  out.set(body, 2);
  writeU32BE(out, 2 + body.length, adler32(bytes));
  return out;
}

function pngChunk(type, data) {
  const name = asciiBytes(type);
  const out = new Uint8Array(12 + data.length);
  writeU32BE(out, 0, data.length);
  out.set(name, 4);
  out.set(data, 8);
  const crc = crc32(out, 4, 8 + data.length);
  writeU32BE(out, 8 + data.length, crc);
  return out;
}

/** RGBA pixels -> a real PNG, at the exact size given. */
export function encodePng({ width, height, data } = {}) {
  const size = parseImageSize({ width, height });
  const w = size.width;
  const h = size.height;
  if (!(data instanceof Uint8Array) || data.length !== w * h * 4) {
    throw new Error(`png: expected ${w * h * 4} RGBA bytes, got ${data?.length ?? 0}`);
  }
  const rowBytes = w * 4;
  const raw = new Uint8Array((rowBytes + 1) * h);
  for (let y = 0; y < h; y += 1) {
    const to = y * (rowBytes + 1);
    raw[to] = 0;
    raw.set(data.subarray(y * rowBytes, (y + 1) * rowBytes), to + 1);
  }
  const ihdr = new Uint8Array(13);
  writeU32BE(ihdr, 0, w);
  writeU32BE(ihdr, 4, h);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return concatBytes([
    Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlibStore(raw)),
    pngChunk("IEND", new Uint8Array(0)),
  ]);
}

/* --------------------------------------------------------------- inflate --- */

function buildHuffman(lengths) {
  let maxBits = 0;
  for (const len of lengths) if (len > maxBits) maxBits = len;
  const count = new Uint16Array(maxBits + 1);
  for (const len of lengths) if (len > 0) count[len] += 1;
  const next = new Uint16Array(maxBits + 1);
  let code = 0;
  for (let bits = 1; bits <= maxBits; bits += 1) {
    code = (code + count[bits - 1]) << 1;
    next[bits] = code;
  }
  const table = new Map();
  for (let symbol = 0; symbol < lengths.length; symbol += 1) {
    const len = lengths[symbol];
    if (!len) continue;
    table.set((len << 16) | next[len], symbol);
    next[len] += 1;
  }
  return { table, maxBits };
}

const FIXED_LIT = (() => {
  const lengths = new Array(288).fill(0);
  for (let i = 0; i <= 143; i += 1) lengths[i] = 8;
  for (let i = 144; i <= 255; i += 1) lengths[i] = 9;
  for (let i = 256; i <= 279; i += 1) lengths[i] = 7;
  for (let i = 280; i <= 287; i += 1) lengths[i] = 8;
  return buildHuffman(lengths);
})();

const FIXED_DIST = buildHuffman(new Array(32).fill(5));

const LENGTH_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

class ByteSink {
  constructor(initial = 1024) {
    this.bytes = new Uint8Array(initial);
    this.length = 0;
  }
  ensure(extra) {
    if (this.length + extra <= this.bytes.length) return;
    let size = this.bytes.length || 1024;
    while (size < this.length + extra) size *= 2;
    const next = new Uint8Array(size);
    next.set(this.bytes.subarray(0, this.length));
    this.bytes = next;
  }
  push(byte) {
    this.ensure(1);
    this.bytes[this.length] = byte;
    this.length += 1;
  }
  copyFrom(source, start, count) {
    this.ensure(count);
    for (let i = 0; i < count; i += 1) this.bytes[this.length + i] = source[start + i];
    this.length += count;
  }
  copyBack(distance, count) {
    if (distance <= 0 || distance > this.length) throw new Error("inflate: bad distance");
    this.ensure(count);
    for (let i = 0; i < count; i += 1) {
      this.bytes[this.length] = this.bytes[this.length - distance];
      this.length += 1;
    }
  }
  result() {
    return this.bytes.slice(0, this.length);
  }
}

/** Inflate a raw deflate stream (RFC 1951) starting at `offset`. */
export function inflateDeflate(bytes, offset = 0) {
  let pos = offset;
  let bitBuf = 0;
  let bitCount = 0;
  const need = (n) => {
    while (bitCount < n) {
      if (pos >= bytes.length) throw new Error("inflate: unexpected end of data");
      bitBuf |= bytes[pos] << bitCount;
      pos += 1;
      bitCount += 8;
    }
  };
  const bits = (n) => {
    if (n === 0) return 0;
    need(n);
    const value = bitBuf & ((1 << n) - 1);
    bitBuf >>>= n;
    bitCount -= n;
    return value;
  };
  const symbol = (huffman) => {
    let code = 0;
    for (let len = 1; len <= huffman.maxBits; len += 1) {
      code = (code << 1) | bits(1);
      const found = huffman.table.get((len << 16) | code);
      if (found !== undefined) return found;
    }
    throw new Error("inflate: bad Huffman code");
  };
  const out = new ByteSink();
  let final = 0;
  while (!final) {
    final = bits(1);
    const type = bits(2);
    if (type === 0) {
      bitBuf = 0;
      bitCount = 0;
      if (pos + 4 > bytes.length) throw new Error("inflate: short stored block");
      const len = bytes[pos] | (bytes[pos + 1] << 8);
      const nlen = bytes[pos + 2] | (bytes[pos + 3] << 8);
      pos += 4;
      if ((len ^ 0xffff) !== nlen) throw new Error("inflate: stored block length mismatch");
      if (pos + len > bytes.length) throw new Error("inflate: short stored data");
      out.copyFrom(bytes, pos, len);
      pos += len;
      continue;
    }
    let lit;
    let dist;
    if (type === 1) {
      lit = FIXED_LIT;
      dist = FIXED_DIST;
    } else if (type === 2) {
      const hlit = bits(5) + 257;
      const hdist = bits(5) + 1;
      const hclen = bits(4) + 4;
      const lengths = new Array(hlit + hdist).fill(0);
      const clLengths = new Array(19).fill(0);
      for (let i = 0; i < hclen; i += 1) clLengths[CL_ORDER[i]] = bits(3);
      const clHuff = buildHuffman(clLengths);
      let at = 0;
      while (at < lengths.length) {
        const sym = symbol(clHuff);
        if (sym < 16) {
          lengths[at] = sym;
          at += 1;
        } else if (sym === 16) {
          if (at === 0) throw new Error("inflate: repeat with no previous length");
          const repeat = bits(2) + 3;
          const prev = lengths[at - 1];
          for (let i = 0; i < repeat; i += 1) lengths[at + i] = prev;
          at += repeat;
        } else if (sym === 17) {
          const repeat = bits(3) + 3;
          at += repeat;
        } else if (sym === 18) {
          const repeat = bits(7) + 11;
          at += repeat;
        } else {
          throw new Error("inflate: bad code length symbol");
        }
      }
      if (at > lengths.length) throw new Error("inflate: code lengths overrun");
      lit = buildHuffman(lengths.slice(0, hlit));
      const distLengths = lengths.slice(hlit);
      if (distLengths.length && distLengths.some((len) => len > 0)) dist = buildHuffman(distLengths);
      else dist = buildHuffman([1]);
    } else {
      throw new Error("inflate: bad block type 3");
    }
    for (;;) {
      const sym = symbol(lit);
      if (sym < 256) {
        out.push(sym);
      } else if (sym === 256) {
        break;
      } else {
        const li = sym - 257;
        if (li < 0 || li >= LENGTH_BASE.length) throw new Error("inflate: bad length symbol");
        const length = LENGTH_BASE[li] + bits(LENGTH_EXTRA[li]);
        const di = symbol(dist);
        if (di < 0 || di >= DIST_BASE.length) throw new Error("inflate: bad distance symbol");
        const distance = DIST_BASE[di] + bits(DIST_EXTRA[di]);
        out.copyBack(distance, length);
      }
    }
  }
  return out.result();
}

/** Inflate a zlib stream (two-byte header, deflate body, Adler-32 trailer). */
export function inflateZlib(bytes) {
  if (!bytes || bytes.length < 6) throw new Error("zlib: stream is too short");
  const cmf = bytes[0];
  const flg = bytes[1];
  if ((cmf & 0x0f) !== 8) throw new Error("zlib: compression method is not deflate");
  if (((cmf << 8) | flg) % 31 !== 0) throw new Error("zlib: header checksum is wrong");
  if (flg & 0x20) throw new Error("zlib: preset dictionary is not supported");
  const out = inflateDeflate(bytes, 2);
  const stated = readU32BE(bytes, bytes.length - 4);
  if (adler32(out) !== stated) throw new Error("zlib: Adler-32 checksum mismatch");
  return out;
}

/** Decode a PNG (8-bit gray, RGB, gray+alpha or RGBA, non-interlaced) to RGBA. */
export function decodePng(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 8 || signature.some((value, index) => bytes[index] !== value)) throw new Error("png: not a PNG file");
  let pos = 8;
  let header = null;
  const idat = [];
  let ended = false;
  while (pos + 8 <= bytes.length) {
    const length = readU32BE(bytes, pos);
    const type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    const start = pos + 8;
    const end = start + length;
    if (end + 4 > bytes.length) throw new Error("png: chunk runs past the end of the file");
    const storedCrc = readU32BE(bytes, end);
    if (crc32(bytes, pos + 4, end) !== storedCrc) throw new Error(`png: ${type} chunk CRC mismatch`);
    if (type === "IHDR") {
      if (length !== 13) throw new Error("png: bad IHDR length");
      header = {
        width: readU32BE(bytes, start),
        height: readU32BE(bytes, start + 4),
        bitDepth: bytes[start + 8],
        colorType: bytes[start + 9],
        compression: bytes[start + 10],
        filter: bytes[start + 11],
        interlace: bytes[start + 12],
      };
    } else if (type === "IDAT") {
      idat.push(bytes.subarray(start, end));
    } else if (type === "IEND") {
      ended = true;
      break;
    }
    pos = end + 4;
  }
  if (!header) throw new Error("png: no IHDR chunk");
  if (!ended) throw new Error("png: no IEND chunk");
  if (header.bitDepth !== 8) throw new Error(`png: bit depth ${header.bitDepth} is not supported (8 only)`);
  if (header.compression !== 0 || header.filter !== 0) throw new Error("png: unknown compression or filter method");
  if (header.interlace !== 0) throw new Error("png: interlaced PNG is not supported");
  const channelsByType = { 0: 1, 2: 3, 4: 2, 6: 4 };
  const channels = channelsByType[header.colorType];
  if (!channels) throw new Error(`png: colour type ${header.colorType} is not supported`);
  if (!idat.length) throw new Error("png: no IDAT chunk");
  const compressed = concatBytes(idat);
  const raw = inflateZlib(compressed);
  const stride = header.width * channels;
  if (raw.length !== (stride + 1) * header.height) throw new Error("png: pixel data is not the size the header says");
  const pixels = new Uint8Array(stride * header.height);
  const bpp = channels;
  for (let y = 0; y < header.height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const outStart = y * stride;
    for (let x = 0; x < stride; x += 1) {
      const byte = raw[rowStart + x];
      const left = x >= bpp ? pixels[outStart + x - bpp] : 0;
      const up = y > 0 ? pixels[outStart - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? pixels[outStart - stride + x - bpp] : 0;
      let value;
      if (filter === 0) value = byte;
      else if (filter === 1) value = byte + left;
      else if (filter === 2) value = byte + up;
      else if (filter === 3) value = byte + Math.floor((left + up) / 2);
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        const predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        value = byte + predictor;
      } else throw new Error(`png: unknown filter ${filter}`);
      pixels[outStart + x] = value & 0xff;
    }
  }
  const rgba = new Uint8Array(header.width * header.height * 4);
  for (let i = 0; i < header.width * header.height; i += 1) {
    if (channels === 4) {
      rgba[i * 4] = pixels[i * 4];
      rgba[i * 4 + 1] = pixels[i * 4 + 1];
      rgba[i * 4 + 2] = pixels[i * 4 + 2];
      rgba[i * 4 + 3] = pixels[i * 4 + 3];
    } else if (channels === 3) {
      rgba[i * 4] = pixels[i * 3];
      rgba[i * 4 + 1] = pixels[i * 3 + 1];
      rgba[i * 4 + 2] = pixels[i * 3 + 2];
      rgba[i * 4 + 3] = 255;
    } else if (channels === 2) {
      rgba[i * 4] = pixels[i * 2];
      rgba[i * 4 + 1] = pixels[i * 2];
      rgba[i * 4 + 2] = pixels[i * 2];
      rgba[i * 4 + 3] = pixels[i * 2 + 1];
    } else {
      rgba[i * 4] = pixels[i];
      rgba[i * 4 + 1] = pixels[i];
      rgba[i * 4 + 2] = pixels[i];
      rgba[i * 4 + 3] = 255;
    }
  }
  return { width: header.width, height: header.height, channels: 4, data: rgba };
}

/* ------------------------------------------------------------------ edits --- */

function parseHexColor(value) {
  const text = String(value || "").trim();
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (!match) throw new Error(`image: "${value}" is not a #rgb or #rrggbb colour`);
  let hex = match[1];
  if (hex.length === 3) hex = hex.split("").map((ch) => ch + ch).join("");
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
}

/**
 * Apply edit ops to a copy. Full size is the rule: the only op that changes
 * dimensions is an explicit `crop`, and `resize` / `scale` refuse by name.
 */
export function applyImageOps(image, ops = []) {
  if (!image || !Number.isInteger(image.width) || !Number.isInteger(image.height) || !(image.data instanceof Uint8Array)) {
    throw new Error("image: an image needs width, height and RGBA data");
  }
  if (image.data.length !== image.width * image.height * 4) throw new Error("image: pixel data does not match its size");
  if (!Array.isArray(ops) || !ops.length) throw new Error("image: an edit needs at least one op");
  let width = image.width;
  let height = image.height;
  let data = image.data.slice();
  for (const raw of ops) {
    const op = raw && typeof raw === "object" ? raw : { op: String(raw || "") };
    const name = String(op.op || "");
    if (name === "resize" || name === "scale" || name === "downscale" || name === "shrink") {
      throw new Error(`image: ${name} is refused — generated images stay at full size; use crop to choose a region`);
    }
    if (name === "flip-h") {
      const next = new Uint8Array(data.length);
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const from = (y * width + x) * 4;
          const to = (y * width + (width - 1 - x)) * 4;
          next[to] = data[from]; next[to + 1] = data[from + 1]; next[to + 2] = data[from + 2]; next[to + 3] = data[from + 3];
        }
      }
      data = next;
    } else if (name === "flip-v") {
      const next = new Uint8Array(data.length);
      for (let y = 0; y < height; y += 1) {
        const toRow = (height - 1 - y) * width * 4;
        const fromRow = y * width * 4;
        next.set(data.subarray(fromRow, fromRow + width * 4), toRow);
      }
      data = next;
    } else if (name === "rotate") {
      const quarter = Number.isFinite(Number(op.turns)) ? ((Math.trunc(Number(op.turns)) % 4) + 4) % 4 : 1;
      for (let turn = 0; turn < quarter; turn += 1) {
        const next = new Uint8Array(data.length);
        const nextWidth = height;
        const nextHeight = width;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const nx = height - 1 - y;
            const ny = x;
            const from = (y * width + x) * 4;
            const to = (ny * nextWidth + nx) * 4;
            next[to] = data[from]; next[to + 1] = data[from + 1]; next[to + 2] = data[from + 2]; next[to + 3] = data[from + 3];
          }
        }
        data = next;
        width = nextWidth;
        height = nextHeight;
      }
    } else if (name === "invert") {
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i]; data[i + 1] = 255 - data[i + 1]; data[i + 2] = 255 - data[i + 2];
      }
    } else if (name === "grayscale") {
      for (let i = 0; i < data.length; i += 4) {
        const value = clampByte(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
        data[i] = value; data[i + 1] = value; data[i + 2] = value;
      }
    } else if (name === "posterize") {
      const levels = Math.trunc(Number(op.levels ?? 4));
      if (!Number.isFinite(levels) || levels < 2 || levels > 64) throw new Error("image: posterize needs levels between 2 and 64");
      const step = 255 / (levels - 1);
      for (let i = 0; i < data.length; i += 4) {
        data[i] = clampByte(Math.round(data[i] / step) * step);
        data[i + 1] = clampByte(Math.round(data[i + 1] / step) * step);
        data[i + 2] = clampByte(Math.round(data[i + 2] / step) * step);
      }
    } else if (name === "brightness") {
      const delta = Math.trunc(Number(op.delta ?? 0));
      if (!Number.isFinite(delta) || delta < -255 || delta > 255) throw new Error("image: brightness needs delta between -255 and 255");
      for (let i = 0; i < data.length; i += 4) {
        data[i] = clampByte(data[i] + delta); data[i + 1] = clampByte(data[i + 1] + delta); data[i + 2] = clampByte(data[i + 2] + delta);
      }
    } else if (name === "tint") {
      const color = parseHexColor(op.color);
      const amount = Math.min(1, Math.max(0, Number.isFinite(Number(op.amount)) ? Number(op.amount) : 0.25));
      for (let i = 0; i < data.length; i += 4) {
        data[i] = clampByte(data[i] * (1 - amount) + color[0] * amount);
        data[i + 1] = clampByte(data[i + 1] * (1 - amount) + color[1] * amount);
        data[i + 2] = clampByte(data[i + 2] * (1 - amount) + color[2] * amount);
      }
    } else if (name === "crop") {
      const x = Math.trunc(Number(op.x ?? 0));
      const y = Math.trunc(Number(op.y ?? 0));
      const w = Math.trunc(Number(op.w ?? width));
      const h = Math.trunc(Number(op.h ?? height));
      if (![x, y, w, h].every(Number.isFinite) || x < 0 || y < 0 || w < 1 || h < 1 || x + w > width || y + h > height) {
        throw new Error(`image: crop ${x},${y},${w},${h} is outside ${width}x${height}`);
      }
      const next = new Uint8Array(w * h * 4);
      for (let row = 0; row < h; row += 1) {
        const from = ((y + row) * width + x) * 4;
        next.set(data.subarray(from, from + w * 4), row * w * 4);
      }
      data = next;
      width = w;
      height = h;
    } else {
      throw new Error(`image: unknown edit op "${name}"; ops are ${IMAGE_OPS.join(", ")}`);
    }
  }
  return { width, height, data };
}

/* ------------------------------------------------------------ local lane --- */

export function localBaseUrl(url) {
  let parsed;
  try {
    parsed = new URL(String(url || ""));
  } catch {
    throw new Error("image: the local lane needs a full http://127.0.0.1:PORT address");
  }
  if (parsed.protocol !== "http:") throw new Error("image: the local lane is local only and plain http on this machine");
  if (parsed.username || parsed.password) throw new Error("image: the local lane carries no credentials");
  const host = parsed.hostname.toLowerCase();
  if (!["localhost", "127.0.0.1", "[::1]", "::1"].includes(host)) {
    throw new Error(`image: refusing ${host} — the image lane is local only; no paid or remote image service is used`);
  }
  return `${parsed.protocol}//${parsed.host}`.replace(/\/+$/, "");
}

function withTimeoutFetch(fetchImpl, timeoutMs) {
  if (typeof fetchImpl !== "function") return Promise.reject(new Error("no fetch available"));
  if (typeof AbortController === "undefined") return fetchImpl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return Promise.resolve()
    .then(() => fetchImpl({ signal: controller.signal }))
    .finally(() => clearTimeout(timer));
}

/** Is a local image server listening? A missing one is one line, never a block. */
export async function probeLocalLane({ url = "http://127.0.0.1:8080", fetchImpl = globalThis.fetch, timeoutMs = 250 } = {}) {
  let base;
  try {
    base = localBaseUrl(url);
  } catch (error) {
    return { id: LOCAL_LANE_ID, url: String(url || ""), up: false, reason: String(error.message || error) };
  }
  try {
    const response = await withTimeoutFetch((options) => fetchImpl(`${base}/v1/models`, { method: "GET", ...options }), timeoutMs);
    if (!response || !response.ok) return { id: LOCAL_LANE_ID, url: base, up: false, reason: `HTTP ${response?.status ?? "?"}` };
    let models = [];
    try {
      const body = await response.json();
      models = (body?.data || body?.models || []).map((entry) => entry?.id || entry?.name).filter(Boolean).slice(0, 20);
    } catch {
      models = [];
    }
    return { id: LOCAL_LANE_ID, url: base, up: true, models };
  } catch (error) {
    const reason = error?.name === "AbortError" || /aborted/i.test(String(error?.message || "")) ? "timed out" : String(error?.message || error);
    return { id: LOCAL_LANE_ID, url: base, up: false, reason: reason.slice(0, 120) };
  }
}

export function base64ToBytes(text) {
  const body = String(text ?? "").replace(/\s+/g, "");
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const out = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of body) {
    if (ch === "=") break;
    const value = alphabet.indexOf(ch);
    if (value < 0) throw new Error("image: base64 text has a character outside the alphabet");
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >>> bits) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

export function bytesToBase64(bytes) {
  const input = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < input.length; i += 3) {
    const b0 = input[i];
    const b1 = i + 1 < input.length ? input[i + 1] : 0;
    const b2 = i + 2 < input.length ? input[i + 2] : 0;
    out += alphabet[b0 >> 2];
    out += alphabet[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < input.length ? alphabet[((b1 & 15) << 2) | (b2 >> 6)] : "=";
    out += i + 2 < input.length ? alphabet[b2 & 63] : "=";
  }
  return out;
}

/** Ask a local OpenAI-compatible server for one PNG and keep its exact size. */
export async function generateLocalImage({
  url = "http://127.0.0.1:8080",
  prompt = "",
  width = DEFAULT_IMAGE_SIZE,
  height = DEFAULT_IMAGE_SIZE,
  model = "local",
  fetchImpl = globalThis.fetch,
  timeoutMs = 120000,
} = {}) {
  const base = localBaseUrl(url);
  const size = parseImageSize({ width, height });
  if (!String(prompt || "").trim()) throw new Error("image: a prompt is required");
  const response = await withTimeoutFetch(
    (options) => fetchImpl(`${base}/v1/images/generations`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, prompt: String(prompt), n: 1, size: `${size.width}x${size.height}`, response_format: "b64_json" }),
      ...options,
    }),
    timeoutMs,
  );
  if (!response || !response.ok) throw new Error(`image: local lane answered HTTP ${response?.status ?? "?"}`);
  const body = await response.json();
  const encoded = body?.data?.[0]?.b64_json ?? body?.images?.[0] ?? "";
  if (!encoded) throw new Error("image: local lane returned no image");
  const bytes = base64ToBytes(encoded);
  const decoded = decodePng(bytes);
  return { bytes, width: decoded.width, height: decoded.height, lane: LOCAL_LANE_ID, model: body?.model || model };
}

/* ---------------------------------------------------------------- command --- */

export function parseImageOps(tokens = []) {
  return tokens.map((token) => {
    const [head, rest = ""] = String(token).split("=");
    if (head === "flip-h" || head === "flip-v" || head === "rotate" || head === "invert" || head === "grayscale") return { op: head };
    if (head === "posterize") return { op: "posterize", levels: Number(rest) };
    if (head === "brightness") return { op: "brightness", delta: Number(rest) };
    if (head === "tint") {
      const [color, amount] = rest.split(",");
      return { op: "tint", color, amount: amount === undefined ? 0.25 : Number(amount) };
    }
    if (head === "crop") {
      const [x, y, w, h] = rest.split(",").map(Number);
      return { op: "crop", x, y, w, h };
    }
    throw new Error(`image: unknown op "${token}"; ops are ${IMAGE_OPS.join(", ")}`);
  });
}

/** `/image <prompt>`, `/image list`, `/image edit <id> <op...>` as one reply. */
export async function imageCommand(input, { generate, edit, list } = {}) {
  if (!/^\/image\b/i.test(String(input ?? "").trim())) return { reply: "That was not an /image command.", image: null };
  const rest = String(input).trim().replace(/^\/image\b/i, "").trim();
  if (!rest) return { reply: "say /image <prompt>, /image list, or /image edit <id> <ops>", image: null };
  try {
    if (rest === "list") {
      const items = typeof list === "function" ? await list() : [];
      if (!items.length) return { reply: "no images yet", image: null };
      return {
        reply: items.slice(-8).map((item) => `${item.id} r${item.revision} ${item.width}x${item.height} ${item.lane} — ${String(item.prompt || "").slice(0, 60)}`).join("\n"),
        image: items[items.length - 1],
        images: items,
      };
    }
    if (/^edit\b/i.test(rest)) {
      const [id, ...tokens] = rest.replace(/^edit\b/i, "").trim().split(/\s+/).filter(Boolean);
      if (!id || !tokens.length) return { reply: "say /image edit <id> <flip-h|flip-v|rotate|invert|grayscale|posterize=4|crop=x,y,w,h>", image: null };
      if (typeof edit !== "function") return { reply: "image editing is not wired here", image: null };
      const image = await edit(id, parseImageOps(tokens));
      return { reply: `image ${image.id} r${image.revision}: ${image.width}x${image.height} — ${image.file}`, image };
    }
    if (typeof generate !== "function") return { reply: "image generation is not wired here", image: null };
    const image = await generate({ prompt: rest });
    return { reply: `image ${image.id} r${image.revision}: ${image.width}x${image.height}, ${image.lane} lane — ${image.file}`, image };
  } catch (error) {
    return { reply: `image stopped: ${String(error.message || error)}`, image: null };
  }
}

export function describeImageLanes(local = null) {
  const lines = ["Image lanes (free and open source only; no paid lane, no card, no key):"];
  lines.push("engine — up, MIT, offline, deterministic from prompt + seed");
  if (local && local.up) lines.push(`local-openai — up at ${local.url}${local.models?.length ? ` (${local.models.slice(0, 3).join(", ")})` : ""}`);
  else lines.push(`local-openai — not found${local?.reason ? ` (${local.reason})` : ""}; the engine lane is used`);
  lines.push("paid lanes — none: any non-local address or paid id is refused before a request");
  return lines.join("\n");
}
