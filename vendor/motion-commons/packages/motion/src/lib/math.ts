/** Small numeric helpers shared by every motion primitive. */

export function clamp(value: number, min = 0, max = 1): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** Maps a value from one range to another, clamped to the output range. */
export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  if (inMin === inMax) return outMin;
  const progress = clamp((value - inMin) / (inMax - inMin));
  return lerp(outMin, outMax, progress);
}

/** Normalized position of `value` between two anchors. */
export function progressBetween(value: number, start: number, end: number): number {
  if (start === end) return 0;
  return clamp((value - start) / (end - start));
}

export function easeOutCubic(progress: number): number {
  const t = clamp(progress);
  return 1 - Math.pow(1 - t, 3);
}
