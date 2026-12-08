//! Clip scoring, captions and framing measured on a realistic transcript.
//!
//! The query bench answers "is the broadphase fast enough"; this one answers the
//! same question for the media half, which runs on a different shape of input: a
//! ten-thousand-word transcript, three hundred speech spans and two thousand
//! candidate windows — a twenty-minute recording indexed in one pass.
//!
//! It shares the harness in `support/`, so its baseline is checked with the same
//! calibration, the same 25 %-plus-two-nanoseconds threshold and the same
//! three-attempt retry the query table uses:
//!
//! ```text
//! cargo bench -p avante-engine --bench media -- --baseline benches/media.baseline.tsv
//! cargo bench -p avante-engine --bench media -- --check benches/media.baseline.tsv
//! ```

use std::hint::black_box;

use avante_engine::{
    aspect_ratio, caption_lines, crop_rect, score_window, Window, Word, CAPTION_DEFAULTS,
};

#[path = "support/mod.rs"]
mod support;

use support::Result;

/// Words in the fixture transcript — a twenty-minute recording at eight words a
/// second.
const WORDS: usize = 10_000;
/// Speech spans over the same recording: a pause-detected VAD on a talk track.
const SPANS: usize = 300;
/// Candidate windows one scan ranks. What `scoreWindows` is handed in practice.
const WINDOWS: usize = 2_000;
/// How long the recording runs, in seconds.
const DURATION: f64 = 3_000.0;

fn main() {
    support::run(measure);
}

fn measure() -> Vec<Result> {
    let words = transcript();
    let speech = speech_spans();
    let windows = candidate_windows();

    let mut results = vec![support::calibrate(0)];

    // Every window scores against the whole transcript, so this is the cost a
    // scan pays per candidate: the row a slow index shows up in first.
    results.push(support::report("score window", WINDOWS, 8, || {
        for &(start, end) in &windows {
            black_box(score_window(
                Window::new(black_box(start), black_box(end))
                    .words(black_box(&words))
                    .speech(black_box(&speech)),
            ));
        }
    }));

    results.push(support::report("caption lines", WORDS, 32, || {
        black_box(caption_lines(
            black_box(&words),
            CAPTION_DEFAULTS.0,
            CAPTION_DEFAULTS.1,
            CAPTION_DEFAULTS.2,
        ));
    }));

    // A 4K source reframed to 9:16: the crop arithmetic every export runs once
    // per clip, and deliberately never a resample.
    let ratio = aspect_ratio("9:16");
    results.push(support::report("crop rect", 1, 2_000, || {
        black_box(crop_rect(
            black_box((3840.0, 2160.0)),
            black_box(ratio),
            black_box((0.5, 0.5)),
        ));
    }));

    results.push(support::calibrate(1));
    results.push(support::calibrate(2));

    results
}

/// A deterministic transcript: twelve words of vocabulary at eight a second, so
/// two runs of the bench score identical input.
fn transcript() -> Vec<Word<'static>> {
    const VOCAB: [&str; 12] = [
        "why", "does", "this", "haha", "clip", "moment", "never", "we", "the", "actually", "um",
        "like",
    ];
    (0..WORDS)
        .map(|index| {
            let start = index as f64 * 0.125;
            Word::new(VOCAB[index % VOCAB.len()], start, start + 0.12)
        })
        .collect()
}

/// Speech spans with the gaps a talk track has: seven and a half seconds of
/// speech every ten, which is a dense but not continuous recording.
fn speech_spans() -> Vec<(f64, f64)> {
    (0..SPANS)
        .map(|index| {
            let start = index as f64 * (DURATION / SPANS as f64);
            (start, start + (DURATION / SPANS as f64) * 0.75)
        })
        .collect()
}

/// Candidate windows spread across the recording, thirty seconds each.
fn candidate_windows() -> Vec<(f64, f64)> {
    (0..WINDOWS)
        .map(|index| {
            let start = index as f64 * ((DURATION - 30.0) / (WINDOWS - 1) as f64);
            (start, start + 30.0)
        })
        .collect()
}
