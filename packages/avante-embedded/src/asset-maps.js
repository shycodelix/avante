/* ---------------------------------------------------------------------------
   Asset map math for Avante Engine asset tools (sprite -> normal, parallax,
   occlusion). This is independent standard height-map math, written here.

   laigter (link 58) was read as a reference only: GPL-3.0 means no code,
   shaders or assets are copied and it is not vendored. See
   docs/absorb-game-chunk-a.md for the notes and link.
   --------------------------------------------------------------------------- */

export const ASSET_MAP_LIMITS = Object.freeze({ maxSide: 2048, maxPixels: 4194304 });

function checkGrid(width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new RangeError("asset-maps: width and height must be positive integers");
  }
  if (width > ASSET_MAP_LIMITS.maxSide || height > ASSET_MAP_LIMITS.maxSide || width * height > ASSET_MAP_LIMITS.maxPixels) {
    throw new RangeError(`asset-maps: grid exceeds ${ASSET_MAP_LIMITS.maxSide} per side / ${ASSET_MAP_LIMITS.maxPixels} pixels`);
  }
  if (!Number.isFinite(width) || !Number.isFinite(height)) throw new RangeError("asset-maps: grid must be finite");
}

function normalizeHeights(width, height, heights) {
  if (!heights || heights.length !== width * height) throw new RangeError(`asset-maps: heights must have ${width * height} values`);
  const out = new Float32Array(width * height);
  for (let i = 0; i < out.length; i += 1) {
    const value = Number(heights[i]);
    if (!Number.isFinite(value)) throw new TypeError("asset-maps: heights must be finite numbers");
    out[i] = value;
  }
  return out;
}

/** Sprite luminance (0..1) as a heightfield; alpha, if present, multiplies it. */
export function heightFromSprite({ width, height, pixels, alpha = false } = {}) {
  checkGrid(width, height);
  const channels = alpha ? 4 : 3;
  if (!pixels || pixels.length !== width * height * channels) {
    throw new RangeError(`asset-maps: pixels must have ${width * height * channels} values`);
  }
  const out = new Float32Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    const base = i * channels;
    const r = Number(pixels[base]) / 255;
    const g = Number(pixels[base + 1]) / 255;
    const b = Number(pixels[base + 2]) / 255;
    if (![r, g, b].every(Number.isFinite)) throw new TypeError("asset-maps: pixel channels must be numbers");
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const a = alpha ? Number(pixels[base + 3]) / 255 : 1;
    out[i] = Math.max(0, Math.min(1, lum * (Number.isFinite(a) ? a : 1)));
  }
  return out;
}

const sampleHeight = (heights, width, height, x, y) => {
  const cx = Math.max(0, Math.min(width - 1, x));
  const cy = Math.max(0, Math.min(height - 1, y));
  return heights[cx + cy * width];
};

/** RGB8 tangent-space normal map from a heightfield (0..1 heights, +Y up). */
export function normalMapFromHeight({ width, height, heights, strength = 2 } = {}) {
  checkGrid(width, height);
  if (!Number.isFinite(strength) || strength < 0) throw new RangeError("asset-maps: strength must be a non-negative finite number");
  const h = normalizeHeights(width, height, heights);
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = (sampleHeight(h, width, height, x + 1, y) - sampleHeight(h, width, height, x - 1, y)) * strength;
      const dy = (sampleHeight(h, width, height, x, y + 1) - sampleHeight(h, width, height, x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const length = Math.hypot(nx, ny, nz) || 1;
      const at = (x + y * width) * 3;
      data[at] = Math.round(((nx / length) * 0.5 + 0.5) * 255);
      data[at + 1] = Math.round(((ny / length) * 0.5 + 0.5) * 255);
      data[at + 2] = Math.round(((nz / length) * 0.5 + 0.5) * 255);
    }
  }
  return { width, height, channels: 3, encoding: "rgb8", data };
}

/** 8-bit height/parallax map plus a UV-offset helper. */
export function parallaxMapFromHeight({ width, height, heights, depth = 0.05 } = {}) {
  checkGrid(width, height);
  if (!Number.isFinite(depth) || depth < 0) throw new RangeError("asset-maps: depth must be a non-negative finite number");
  const h = normalizeHeights(width, height, heights);
  let min = Infinity;
  let max = -Infinity;
  for (const value of h) { if (value < min) min = value; if (value > max) max = value; }
  const span = max - min || 1;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < h.length; i += 1) data[i] = Math.round(((h[i] - min) / span) * 255);
  const sample = (u, v) => {
    const x = Math.max(0, Math.min(width - 1, Math.floor(u * (width - 1))));
    const y = Math.max(0, Math.min(height - 1, Math.floor(v * (height - 1))));
    return (h[x + y * width] - min) / span;
  };
  return {
    width, height, channels: 1, encoding: "gray8", depth,
    data,
    offset(u, v, { scale = 1, view = [-0.5, -0.5] } = {}) {
      if (![u, v, scale, view[0], view[1]].every(Number.isFinite)) throw new TypeError("asset-maps: offset arguments must be finite");
      const heightValue = sample(u, v);
      const shift = heightValue * depth * scale;
      return [u + view[0] * shift, v + view[1] * shift];
    },
  };
}

/** 8-bit ambient occlusion approximation from local height differences. */
export function occlusionMapFromHeight({ width, height, heights, radius = 2, strength = 1 } = {}) {
  checkGrid(width, height);
  if (!Number.isInteger(radius) || radius < 1 || radius > 32) throw new RangeError("asset-maps: radius must be an integer 1..32");
  if (!Number.isFinite(strength) || strength < 0) throw new RangeError("asset-maps: strength must be a non-negative finite number");
  const h = normalizeHeights(width, height, heights);
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const center = sampleHeight(h, width, height, x, y);
      let sum = 0;
      let samples = 0;
      for (let oy = -radius; oy <= radius; oy += 1) {
        for (let ox = -radius; ox <= radius; ox += 1) {
          if (ox === 0 && oy === 0) continue;
          sum += sampleHeight(h, width, height, x + ox, y + oy) - center;
          samples += 1;
        }
      }
      const cavity = samples ? sum / samples : 0;
      const value = Math.max(0, Math.min(1, 1 - Math.max(0, cavity) * strength * radius));
      data[x + y * width] = Math.round(value * 255);
    }
  }
  return { width, height, channels: 1, encoding: "gray8", radius, strength, data };
}
