/* ---------------------------------------------------------------------------
   @avante/render — capability detection and the numbers a renderer needs.

   Nothing here draws. It answers four questions that every surface asks badly
   on its own: what can this device actually create, at what resolution should
   it draw, what is inside the frustum, and how should the resolution move when
   frames get expensive.

   The backend ladder is WebGPU → WebGL2 → WebGL → 2D canvas, and the quality
   presets line up with `TIERS` in `engine.js` plus a `psx` tier for the
   low-poly look.
   --------------------------------------------------------------------------- */

export const PRESETS = {
  ultra: { id: "ultra", label: "Ultra", scale: 1, maxDpr: 2, shadows: true, bloom: true, fog: true, drawDistance: 1 },
  high: { id: "high", label: "High", scale: 0.85, maxDpr: 1.75, shadows: true, bloom: false, fog: true, drawDistance: 0.85 },
  performance: { id: "performance", label: "Performance", scale: 0.65, maxDpr: 1.25, shadows: false, bloom: false, fog: true, drawDistance: 0.6 },
  potato: { id: "potato", label: "Potato 60", scale: 0.45, maxDpr: 1, shadows: false, bloom: false, fog: false, drawDistance: 0.42 },
  psx: { id: "psx", label: "PSX Low-Poly", scale: 0.4, maxDpr: 1, shadows: false, bloom: false, fog: false, drawDistance: 0.35, dither: true, filter: "nearest" },
};

export function tierPreset(id) {
  return PRESETS[id] || PRESETS.high;
}

/**
 * What this device can create. Pass an existing canvas only if you have not
 * already taken a context from it: a canvas is permanently bound to the first
 * context type it hands out, so a probe on a live canvas would lock it.
 */
export function detectBackend(canvas) {
  if (typeof navigator !== "undefined" && navigator.gpu) return "webgpu";

  let target = canvas;
  if (!target && typeof document !== "undefined" && typeof document.createElement === "function") {
    target = document.createElement("canvas");
  }
  if (!target || typeof target.getContext !== "function") return "none";

  for (const kind of ["webgl2", "webgl", "experimental-webgl", "2d"]) {
    try {
      if (target.getContext(kind)) return kind === "experimental-webgl" ? "webgl" : kind;
    } catch {
      // A blocked context is a rung to skip, not a failure.
    }
  }
  return "none";
}

/**
 * The device-pixel ratio to render at: the preset's scale, capped by its DPR
 * ceiling, and optionally by a total-pixel budget (which is what stops a 4K
 * panel from asking for 33 million pixels).
 */
export function resolutionScale({ dpr = 1, preset = "high", width = 0, height = 0, maxPixels = 0 } = {}) {
  const tier = tierPreset(preset);
  let scale = Math.min(Number(dpr) || 1, tier.maxDpr) * tier.scale;

  if (maxPixels > 0 && width > 0 && height > 0) {
    const budget = Math.sqrt(maxPixels / (width * height));
    scale = Math.min(scale, budget);
  }

  return Math.max(0.35, Math.round(scale * 100) / 100);
}

/** The pixel dimensions a canvas should be given, in device pixels. */
export function pixelSize({ width, height, dpr = 1, preset = "high", maxPixels = 0 }) {
  const scale = resolutionScale({ dpr, preset, width, height, maxPixels });
  return {
    scale,
    drawWidth: Math.max(1, Math.round(width * scale)),
    drawHeight: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Move the resolution toward the frame budget. One step per call, clamped, so
 * a single bad frame does not drop a scene to mush and back.
 */
export function adaptResolution(current = 1, { frameMs, targetMs = 16.6, step = 0.06, min = 0.35, max = 1 } = {}) {
  if (!Number.isFinite(frameMs) || frameMs <= 0) return current;
  const next = frameMs > targetMs * 1.12 ? current - step : frameMs < targetMs * 0.72 ? current + step : current;
  return Math.min(max, Math.max(min, Math.round(next * 100) / 100));
}

const matrixRow = (m, row) => [m[row], m[4 + row], m[8 + row], m[12 + row]];

function normalizedPlane(a, b, sign) {
  const plane = [
    a[0] + b[0] * sign,
    a[1] + b[1] * sign,
    a[2] + b[2] * sign,
    a[3] + b[3] * sign,
  ];
  const length = Math.hypot(plane[0], plane[1], plane[2]) || 1;
  return plane.map((value) => value / length);
}

/**
 * The six frustum planes of a column-major view-projection matrix (the layout
 * `mat4` uniforms use), each normalised so `distance = dot(plane, p) + w`.
 */
export function frustumPlanes(matrix) {
  if (!matrix || matrix.length < 16) return [];
  const r0 = matrixRow(matrix, 0);
  const r1 = matrixRow(matrix, 1);
  const r2 = matrixRow(matrix, 2);
  const r3 = matrixRow(matrix, 3);
  return [
    normalizedPlane(r3, r0, 1), // left
    normalizedPlane(r3, r0, -1), // right
    normalizedPlane(r3, r1, 1), // bottom
    normalizedPlane(r3, r1, -1), // top
    normalizedPlane(r3, r2, 1), // near
    normalizedPlane(r3, r2, -1), // far
  ];
}

/** A sphere is inside when it is not fully behind any single plane. */
export function sphereInFrustum(planes, center, radius = 0) {
  if (!planes || planes.length === 0) return true;
  for (const [a, b, c, d] of planes) {
    if (a * center.x + b * center.y + c * center.z + d < -radius) return false;
  }
  return true;
}

/**
 * The one call a culling loop makes: frustum test, then the preset's draw
 * distance. `distance` is metres from the camera.
 */
export function isVisible({ planes, position, radius = 0, distance = 0, drawDistance = Infinity }) {
  if (distance > drawDistance) return false;
  return sphereInFrustum(planes, position, radius);
}
