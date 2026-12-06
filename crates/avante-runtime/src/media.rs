//! Media maths, kept pure.
//!
//! These are the four numbers a clipper needs before any pixels are decoded:
//! a waveform, its loudness, a mono fold-down, and where the cuts are. Written
//! with no dependencies so the same functions run on a native worker pool via
//! `spawn_blocking`, and on the main thread of a browser build — where
//! `packages/avante-engine-sdk/src/media-compute.js` mirrors them line for line.

/// Peak amplitude per bucket, which is what a waveform is drawn from.
///
/// Buckets are laid out proportionally over the sample range, so the last
/// bucket absorbs the remainder and no sample is dropped.
pub fn peaks(samples: &[f32], buckets: usize) -> Vec<f32> {
    if buckets == 0 || samples.is_empty() {
        return Vec::new();
    }
    let mut out = vec![0.0f32; buckets];
    let len = samples.len() as u64;
    let count = buckets as u64;
    for (index, sample) in samples.iter().enumerate() {
        let bucket = ((index as u64 * count) / len) as usize;
        let amplitude = sample.abs();
        if amplitude > out[bucket] {
            out[bucket] = amplitude;
        }
    }
    out
}

/// Root-mean-square loudness, 0..1 for a normalised signal.
pub fn rms(samples: &[f32]) -> f32 {
    if samples.is_empty() {
        return 0.0;
    }
    let sum: f32 = samples.iter().map(|sample| sample * sample).sum();
    (sum / samples.len() as f32).sqrt()
}

/// Fold interleaved channels down to mono. `channels` of 0 or 1 is a copy.
pub fn downmix(interleaved: &[f32], channels: usize) -> Vec<f32> {
    if channels <= 1 || interleaved.is_empty() {
        return interleaved.to_vec();
    }
    let frames = interleaved.len() / channels;
    let mut out = Vec::with_capacity(frames);
    for frame in 0..frames {
        let base = frame * channels;
        let sum: f32 = interleaved[base..base + channels].iter().sum();
        out.push(sum / channels as f32);
    }
    out
}

/// Absolute difference between neighbouring frames of a brightness series.
pub fn mean_abs_diff(luma: &[f32]) -> Vec<f32> {
    if luma.len() < 2 {
        return Vec::new();
    }
    luma.windows(2)
        .map(|pair| (pair[1] - pair[0]).abs())
        .collect()
}

/// Frame indices where a new shot begins: the brightness jumped by at least
/// `threshold` against the previous frame. The index is the *first frame of the
/// new shot*, which is what a timeline wants to scrub to.
pub fn scene_cuts(luma: &[f32], threshold: f32) -> Vec<usize> {
    let mut cuts = Vec::new();
    for (index, diff) in mean_abs_diff(luma).into_iter().enumerate() {
        if diff >= threshold {
            cuts.push(index + 1);
        }
    }
    cuts
}
