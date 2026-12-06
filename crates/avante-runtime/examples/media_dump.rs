//! A deterministic media sample, printed as JSON.
//!
//! `scripts/smoke-sdk.mjs` runs this with `cargo run --example media_dump` and
//! compares the numbers against `packages/avante-engine-sdk/src/media-compute.js`,
//! so the Rust and JavaScript implementations cannot drift apart without a
//! failing check. The signal is defined by the formula below on both sides.

use avante_runtime::media::{downmix, peaks, rms, scene_cuts};

const SAMPLES: usize = 64;
const BUCKETS: usize = 8;
const LUMA: usize = 48;

/// `sample(i) = ((i * 37 + 11) mod 101 - 50) / 50`, in -1..1.
fn samples() -> Vec<f32> {
    (0..SAMPLES)
        .map(|index| ((((index * 37 + 11) % 101) as f32) - 50.0) / 50.0)
        .collect()
}

/// Alternating 0.2 / 0.9 shots of sixteen frames, so the cuts are known.
fn luma() -> Vec<f32> {
    (0..LUMA)
        .map(|index| if (index / 16) % 2 == 0 { 0.2 } else { 0.9 })
        .collect()
}

fn list(values: &[f32]) -> String {
    let body: Vec<String> = values.iter().map(|value| format!("{value:.7}")).collect();
    format!("[{}]", body.join(","))
}

fn main() {
    let signal = samples();
    let brightness = luma();
    let folded = downmix(&signal, 2);
    let found = peaks(&signal, BUCKETS);
    let cuts = scene_cuts(&brightness, 0.2);

    println!(
        "{{\"samples\":{},\"buckets\":{},\"peaks\":{},\"rms\":{:.7},\"downmix\":{},\"luma\":{},\"threshold\":0.2,\"cuts\":{}}}",
        list(&signal),
        BUCKETS,
        list(&found),
        rms(&signal),
        list(&folded),
        list(&brightness),
        list(&cuts.iter().map(|index| *index as f32).collect::<Vec<_>>()),
    );
}
