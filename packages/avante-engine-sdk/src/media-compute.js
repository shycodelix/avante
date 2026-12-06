/* ---------------------------------------------------------------------------
   @avante/media-compute — the browser half of `avante_runtime::media`.

   The Rust functions and these must agree number for number, because the same
   clip can be indexed natively in Tauri and in a tab. The SDK's `media-compute`
   is the fallback path: when a Worker is available the work goes there, and
   when it is not these still answer.
   --------------------------------------------------------------------------- */

/** Peak amplitude per bucket, laid out proportionally over the signal. */
export function peaks(samples, buckets) {
  if (!buckets || buckets <= 0 || samples.length === 0) return new Float32Array(0);
  const out = new Float32Array(buckets);
  const len = samples.length;
  for (let index = 0; index < len; index += 1) {
    const bucket = Math.floor((index * buckets) / len);
    const amplitude = Math.abs(samples[index]);
    if (amplitude > out[bucket]) out[bucket] = amplitude;
  }
  return out;
}

/** Root-mean-square loudness of a normalised signal. */
export function rms(samples) {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let index = 0; index < samples.length; index += 1) sum += samples[index] * samples[index];
  return Math.sqrt(sum / samples.length);
}

/** Fold interleaved channels down to mono; 0 or 1 channels is a copy. */
export function downmix(interleaved, channels) {
  if (channels <= 1 || interleaved.length === 0) return Float32Array.from(interleaved);
  const frames = Math.floor(interleaved.length / channels);
  const out = new Float32Array(frames);
  for (let frame = 0; frame < frames; frame += 1) {
    let sum = 0;
    const base = frame * channels;
    for (let channel = 0; channel < channels; channel += 1) sum += interleaved[base + channel];
    out[frame] = sum / channels;
  }
  return out;
}

/** Absolute difference between neighbouring frames of a brightness series. */
export function meanAbsDiff(luma) {
  if (luma.length < 2) return new Float32Array(0);
  const out = new Float32Array(luma.length - 1);
  for (let index = 1; index < luma.length; index += 1) out[index - 1] = Math.abs(luma[index] - luma[index - 1]);
  return out;
}

/** Frame indices where a new shot begins (the first frame of the new shot). */
export function sceneCuts(luma, threshold = 0.2) {
  const cuts = [];
  const diffs = meanAbsDiff(luma);
  for (let index = 0; index < diffs.length; index += 1) {
    if (diffs[index] >= threshold) cuts.push(index + 1);
  }
  return cuts;
}

/** Cut list plus duration, as the segments a timeline can scrub. */
export function timelineSegments(luma, { duration = 0, threshold = 0.2, fps = 30 } = {}) {
  const cuts = sceneCuts(luma, threshold);
  const bounds = [0, ...cuts];
  return bounds.map((start, index) => {
    const end = bounds[index + 1] ?? luma.length;
    return {
      index,
      startFrame: start,
      endFrame: end,
      start: fps > 0 ? start / fps : 0,
      end: fps > 0 ? end / fps : 0,
      seconds: fps > 0 ? (end - start) / fps : 0,
    };
  }).filter((segment) => segment.endFrame > segment.startFrame || duration === 0);
}

/**
 * Copy a signal into a fresh ArrayBuffer that a Worker can take without
 * detaching the caller's view. Transferring the source buffer directly would
 * blank the timeline that is still drawing it.
 */
export function toTransferable(samples) {
  const source = samples instanceof Float32Array ? samples : Float32Array.from(samples);
  const copy = new Float32Array(source.length);
  copy.set(source);
  return copy.buffer;
}

/** Rebuild a typed view from a transferred buffer (the other side of the above). */
export function fromTransferable(buffer) {
  return buffer instanceof Float32Array ? buffer : new Float32Array(buffer);
}
