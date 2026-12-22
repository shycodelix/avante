/**
 * Scroll-driven layer switching.
 *
 * `layerOpacity` fades the outgoing layer fully to 0 before the incoming layer
 * starts, so two headlines never occupy the same space. `hardOpacity` cuts on
 * a single active index — use it for stacked drawings that must never leave
 * the stage empty.
 */

const FADE_IN = 0.08;
const HOLD_END = 0.88;
const FADE_OUT = 0.06;

export function layerOpacity(
  progress: number,
  index: number,
  count: number,
): number {
  const u = Math.min(1, Math.max(0, progress)) * count;
  const t = u - index;
  if (t < 0) return 0;
  const fadeIn = index === 0 ? 0 : FADE_IN;
  if (t < fadeIn) return t / fadeIn;
  if (index === count - 1) return 1;
  if (t <= HOLD_END) return 1;
  if (t >= HOLD_END + FADE_OUT) return 0;
  return 1 - (t - HOLD_END) / FADE_OUT;
}

export function activeLayer(progress: number, count: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(count - 1, Math.floor(p * count + 0.0001));
}

/** Hard cut: exactly one layer is visible. */
export function hardOpacity(
  progress: number,
  index: number,
  count: number,
): number {
  return activeLayer(progress, count) === index ? 1 : 0;
}

/**
 * Overlapping crossfade for stacked drawings. Outgoing fades while incoming
 * rises so the stage never hard-cuts or drops to an empty frame.
 */
export function crossfadeOpacity(
  progress: number,
  index: number,
  count: number,
): number {
  if (count <= 1) return 1;
  const fade = 0.18;
  const u = Math.min(1, Math.max(0, progress)) * count;
  const t = u - index;
  if (t < -fade) return 0;
  if (t < 0) return (t + fade) / fade;
  if (index === count - 1) return 1;
  if (t <= 1 - fade) return 1;
  if (t >= 1) return 0;
  return (1 - t) / fade;
}
