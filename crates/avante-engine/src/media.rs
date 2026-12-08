//! Clip scoring, caption grouping and framing — the Rust twin of
//! `packages/avante-engine-sdk/src/media-compute.js`.
//!
//! The SDK half of media compute was written first, and a surface could not rank
//! a window identically in a Tauri backend and in a tab. This module is the
//! scoring half of that pair: a *window* of a transcript is scored by the same
//! additive table, in the same order, with the same reasons — so the two
//! implementations cannot disagree about which moment is the good one.
//!
//! It carries no dependencies and touches no clock, which is what lets it run
//! under `spawn_blocking` on the native pool and inline on wasm32.
//!
//! ```text
//! let words = [Word::new("why", 0.0, 0.3), Word::new("does", 0.3, 0.6)];
//! let score = score_window(Window::new(0.0, 30.0).words(&words).speech(&[(0.0, 30.0)]));
//! assert!(score.total > 28.0);
//! ```

/// The score a window starts from before any of its signals are read. Shared
/// with the SDK's `CLIP_SCORE_BASE`, because a base that differs by one is a
/// release note nobody reads.
pub const CLIP_SCORE_BASE: f32 = 28.0;

/// One transcribed word and when it was said.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Word<'a> {
    pub text: &'a str,
    pub start: f64,
    pub end: f64,
    /// Faster-Whisper's confidence, 0..1. Zero means "the transcript did not
    /// keep one", which is why clarity is reported as missing rather than 0.
    pub probability: f32,
}

impl<'a> Word<'a> {
    pub fn new(text: &'a str, start: f64, end: f64) -> Self {
        Self {
            text,
            start,
            end,
            probability: 0.0,
        }
    }

    pub fn with_probability(mut self, probability: f32) -> Self {
        self.probability = probability.clamp(0.0, 1.0);
        self
    }
}

/// Which signal a term belongs to. `clarity` is a measurement, never a term.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Signal {
    Hook,
    Pacing,
    Retention,
}

/// One rule that fired, and what it was worth.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Term {
    pub id: &'static str,
    pub signal: Signal,
    pub delta: f32,
}

/// The inputs a window is scored from. Everything optional is empty/neutral by
/// default, so a caller can score a window with only words and speech.
#[derive(Default)]
pub struct Window<'a> {
    pub start: f64,
    pub end: f64,
    pub words: &'a [Word<'a>],
    /// Spoken spans, from VAD or transcript segment bounds.
    pub speech: &'a [(f64, f64)],
    /// Every place the recording could be cut without an artefact, ascending:
    /// scene changes, where loudness jumps, and the end of a word.
    pub pacing_signals: &'a [f64],
    pub niche_keywords: &'a [&'a str],
    pub niche_label: &'a str,
    /// Peak loudness in dBFS.
    pub peak_db: f32,
    pub max_seconds: f64,
    /// The profile's cut cadence in seconds; 0 means "no profile".
    pub cut_every: f64,
}

impl<'a> Window<'a> {
    pub fn new(start: f64, end: f64) -> Self {
        Self {
            start,
            end,
            peak_db: -60.0,
            max_seconds: f64::INFINITY,
            niche_label: "clip",
            ..Self::default()
        }
    }

    pub fn words(mut self, words: &'a [Word<'a>]) -> Self {
        self.words = words;
        self
    }

    pub fn speech(mut self, speech: &'a [(f64, f64)]) -> Self {
        self.speech = speech;
        self
    }

    pub fn niche_keywords(mut self, keywords: &'a [&'a str]) -> Self {
        self.niche_keywords = keywords;
        self
    }

    pub fn niche_label(mut self, label: &'a str) -> Self {
        self.niche_label = label;
        self
    }

    pub fn peak_db(mut self, peak_db: f32) -> Self {
        self.peak_db = peak_db;
        self
    }

    pub fn max_seconds(mut self, max_seconds: f64) -> Self {
        self.max_seconds = max_seconds;
        self
    }

    pub fn cut_every(mut self, cut_every: f64) -> Self {
        self.cut_every = cut_every;
        self
    }
}

/// What one window scored, and where every point came from.
#[derive(Clone, Debug, PartialEq)]
pub struct WindowScore {
    pub start: f64,
    pub end: f64,
    pub duration: f64,
    /// Seconds of speech over window seconds, 0..1.
    pub density: f32,
    /// Words per second.
    pub pace: f32,
    /// The number a ranking sorts on, 0..100.
    pub total: f32,
    /// 0..100 display sub-scores; 50 means no term for that signal fired.
    pub hook: u8,
    pub pacing: u8,
    pub retention: u8,
    /// Mean word confidence as 0..100, or `None` when no word carried one.
    pub clarity: Option<u8>,
    pub terms: Vec<Term>,
    pub reasons: Vec<String>,
    pub hook_line: String,
}

/// The span of points each display signal can cover. Used only to scale the
/// 0..100 sub-scores; the total is never divided by it.
const HOOK_SPAN: f32 = 24.0;
const PACING_SPAN: f32 = 18.0;
const RETENTION_SPAN: f32 = 17.0;

const REACTION_MARKERS: [&str; 4] = ["haha", "laugh", "applause", "crowd"];
const STRONG_OPENERS: [&str; 6] = ["never", "nobody", "the truth", "how ", "why ", "actually"];

fn display(points: f32, span: f32) -> u8 {
    (50.0 + (50.0 * points) / span).clamp(0.0, 100.0).round() as u8
}

fn overlaps(word: &Word<'_>, start: f64, end: f64) -> bool {
    word.end > start && word.start < end
}

/// The words inside `[start, end)` that this window actually covers.
fn words_in<'a, 'b>(window: &'b Window<'a>) -> impl Iterator<Item = &'b Word<'a>> + 'b {
    window
        .words
        .iter()
        .filter(move |word| overlaps(word, window.start, window.end))
}

/// Score one candidate window and say where the points went.
///
/// The table is clipfarm's (`crates/clipfarm-core/src/analyze.rs::score_window`)
/// and the SDK's `scoreWindow`, term for term. A reason string is recorded only
/// for the terms a person can act on, which is why the silent terms carry none.
pub fn score_window(window: Window<'_>) -> WindowScore {
    let duration = (window.end - window.start).max(0.1);
    let speech_seconds: f64 = window
        .speech
        .iter()
        .map(|(start, end)| (end.min(window.end) - start.max(window.start)).max(0.0))
        .sum();
    let density = (speech_seconds / duration).clamp(0.0, 1.0) as f32;

    let opening_end = window.start + 8.0;
    let mut word_count = 0usize;
    let mut text = String::new();
    let mut opening = String::new();
    let mut probabilities = Vec::new();
    for word in words_in(&window) {
        word_count += 1;
        text.push(' ');
        text.push_str(word.text);
        if word.end <= opening_end {
            opening.push(' ');
            opening.push_str(word.text);
        }
        if word.probability > 0.0 {
            probabilities.push(word.probability);
        }
    }
    let text = text.to_lowercase();
    let opening = opening.trim().to_string();
    let opening_lower = opening.to_lowercase();
    let pace = word_count as f32 / duration as f32;

    let mut terms: Vec<Term> = Vec::new();
    let mut reasons: Vec<String> = Vec::new();
    let mut add = |id: &'static str, signal: Signal, delta: f32, reason: Option<&str>| {
        terms.push(Term { id, signal, delta });
        if let Some(reason) = reason {
            reasons.push(reason.to_string());
        }
    };

    if (18.0..=52.0).contains(&duration) {
        add("platform-length", Signal::Retention, 9.0, Some("platform-length"));
    }
    if density >= 0.72 {
        add("dense-speech", Signal::Pacing, 8.0, Some("almost no dead air"));
    } else if density < 0.4 {
        add("loose-speech", Signal::Pacing, -6.0, Some("loose pacing"));
    }
    if window.peak_db > -24.0 {
        add("high-energy", Signal::Pacing, 5.0, Some("high energy"));
    }
    if opening_lower.contains('?') {
        add("opens-with-question", Signal::Hook, 6.0, Some("opens with a question"));
    }
    let hits = window
        .niche_keywords
        .iter()
        .filter(|keyword| text.contains(&keyword.to_lowercase()))
        .count();
    if hits > 0 {
        add(
            "niche-keywords",
            Signal::Hook,
            (hits.min(3) as f32) * 3.0,
            Some(&format!("{hits} niche hook words")),
        );
    }
    if REACTION_MARKERS.iter().any(|marker| text.contains(marker)) {
        add("reaction", Signal::Hook, 5.0, Some("reaction in the clip"));
    }
    if STRONG_OPENERS
        .iter()
        .any(|opener| opening_lower.starts_with(opener))
    {
        add("strong-opening", Signal::Hook, 4.0, Some("strong opening line"));
    }
    // Built cuts are a proved streaming behaviour; a lucky pace band is a guess.
    // They are separate terms on purpose: a term that fires at two points and
    // means nothing makes a score nobody can explain.
    let built_cuts =
        snap_to_cut(window.pacing_signals, window.start, 0.24).is_some()
            && snap_to_cut(window.pacing_signals, window.end, 0.24).is_some();
    if built_cuts {
        add("built-cuts", Signal::Pacing, 5.0, Some("beats built into the edit"));
    }
    if (2.2..=5.2).contains(&pace) {
        add("speech-pace", Signal::Pacing, 5.0, None);
    }
    // The profile's own cadence, which is a claim about the feed rather than
    // about this clip.
    if window.cut_every > 0.0 && duration <= window.cut_every * 1.25 {
        add(
            "profile-cadence",
            Signal::Pacing,
            4.0,
            Some(&format!("faster than {}s cuts", window.cut_every)),
        );
    }
    if duration > window.max_seconds {
        add("over-ceiling", Signal::Retention, -8.0, None);
    }

    let total = (CLIP_SCORE_BASE + terms.iter().map(|term| term.delta).sum::<f32>()).clamp(0.0, 100.0);
    let points = |signal: Signal| -> f32 {
        terms
            .iter()
            .filter(|term| term.signal == signal)
            .map(|term| term.delta)
            .sum()
    };
    let clarity = if probabilities.is_empty() {
        None
    } else {
        let mean = probabilities.iter().sum::<f32>() / probabilities.len() as f32;
        Some((mean * 100.0).round() as u8)
    };

    WindowScore {
        start: window.start,
        end: window.end,
        duration,
        density,
        pace,
        total,
        hook: display(points(Signal::Hook), HOOK_SPAN),
        pacing: display(points(Signal::Pacing), PACING_SPAN),
        retention: display(points(Signal::Retention), RETENTION_SPAN),
        clarity,
        terms,
        reasons: if reasons.is_empty() {
            vec!["solid, unremarkable pacing".to_string()]
        } else {
            reasons
        },
        hook_line: hook_line(&opening, window.niche_label, window.start),
    }
}

impl<'a> Window<'a> {
    pub fn pacing_signals(mut self, signals: &'a [f64]) -> Self {
        self.pacing_signals = signals;
        self
    }
}

/// The nearest cut point to `time`, searched in `±slack` seconds. `None` when
/// the window has no cut to snap to and the caller must keep its own edge.
pub fn snap_to_cut(signals: &[f64], time: f64, slack: f64) -> Option<f64> {
    // `partial_cmp` rather than `slack > 0.0`: a NaN slack has no order, and a
    // caller that passes one came from a broken duration, not from a window
    // that wants every cut.
    if slack.partial_cmp(&0.0) != Some(std::cmp::Ordering::Greater) || signals.is_empty() {
        return None;
    }
    let mut best: Option<f64> = None;
    for &signal in signals {
        let distance = (signal - time).abs();
        if distance <= slack && best.is_none_or(|current: f64| (current - time).abs() > distance) {
            best = Some(signal);
        }
    }
    best
}

/// The line a creator reads first: the opening words, cut at a word boundary,
/// with an ellipsis when the sentence had not finished.
pub fn hook_line(opening: &str, niche_label: &str, start: f64) -> String {
    let trimmed = opening.trim();
    if trimmed.is_empty() {
        let minutes = (start / 60.0).floor() as i64;
        let seconds = (start % 60.0).floor() as i64;
        let stamp = if minutes > 0 {
            format!("{minutes}m {seconds:02}s")
        } else {
            format!("{seconds}s")
        };
        return format!("the {} moment at {stamp}", niche_label.to_lowercase());
    }
    let mut line: String = trimmed.split_whitespace().take(11).collect::<Vec<_>>().join(" ");
    line = line.trim_end_matches([',', ';', ':']).to_string();
    if !line.ends_with(['.', '!', '?']) {
        line.push('…');
    }
    line
}

/// A caption line, grouped from word timestamps.
#[derive(Clone, Debug, PartialEq)]
pub struct CaptionLine {
    pub start: f64,
    pub end: f64,
    pub text: String,
    pub words: Vec<String>,
}

/// The defaults clipfarm rebuilds captions with after an edit.
pub const CAPTION_DEFAULTS: (usize, f64, f64) = (42, 3.6, 0.5);

/// Group words into caption lines exactly as clipfarm's `build_captions` does:
/// break on the character budget, a pause past `max_gap`, a line older than
/// `max_seconds`, and always after sentence punctuation.
pub fn caption_lines(words: &[Word<'_>], max_chars: usize, max_seconds: f64, max_gap: f64) -> Vec<CaptionLine> {
    let mut lines = Vec::new();
    let mut current: Vec<(String, f64, f64)> = Vec::new();
    let mut char_count = 0usize;

    let flush = |lines: &mut Vec<CaptionLine>, current: &mut Vec<(String, f64, f64)>| {
        if current.is_empty() {
            return;
        }
        let start = current[0].1;
        let end = current[current.len() - 1].2;
        lines.push(CaptionLine {
            start,
            end,
            text: current
                .iter()
                .map(|(text, ..)| text.as_str())
                .collect::<Vec<_>>()
                .join(" ")
                .replace("  ", " "),
            words: current.iter().map(|(text, ..)| text.clone()).collect(),
        });
        current.clear();
    };

    for word in words {
        let cleaned = word.text.trim();
        if cleaned.is_empty() {
            continue;
        }
        let extra = cleaned.chars().count() + usize::from(!current.is_empty());
        let too_long = char_count + extra > max_chars;
        let too_slow = current
            .last()
            .is_some_and(|(.., last_end)| word.start - last_end > max_gap);
        let too_tall = current
            .first()
            .is_some_and(|(_, first_start, _)| word.end - first_start > max_seconds);
        if !current.is_empty() && (too_long || too_slow || too_tall) {
            flush(&mut lines, &mut current);
            char_count = 0;
        }
        char_count += cleaned.chars().count() + usize::from(!current.is_empty());
        let ends_sentence = cleaned.ends_with(['.', '?', '!']);
        current.push((cleaned.to_string(), word.start, word.end));
        if ends_sentence {
            flush(&mut lines, &mut current);
            char_count = 0;
        }
    }
    flush(&mut lines, &mut current);
    lines
}

/// A rectangle of the source, in source pixels. Never a scale: every rect a
/// framing template returns is inside the source, which is what makes "no
/// downscaling" a property of the algorithm rather than a promise.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct CropRect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// Aspect ratio as width/height. Named ratios cover the short-form platforms.
pub fn aspect_ratio(named: &str) -> f64 {
    match named {
        "9:16" => 9.0 / 16.0,
        "4:5" => 4.0 / 5.0,
        "1:1" => 1.0,
        "16:9" => 16.0 / 9.0,
        _ => f64::NAN,
    }
}

/// The largest rect of `ratio` that fits the source, slid by `focus` (0..1 on
/// each axis) so the subject stays in frame.
pub fn crop_rect(source: (f64, f64), ratio: f64, focus: (f64, f64)) -> CropRect {
    let (width, height) = source;
    let source_ratio = width / height;
    let crop_width = if source_ratio > ratio { height * ratio } else { width };
    let crop_height = if source_ratio > ratio { height } else { width / ratio };
    CropRect {
        x: ((width - crop_width) * focus.0.clamp(0.0, 1.0)).round(),
        y: ((height - crop_height) * focus.1.clamp(0.0, 1.0)).round(),
        width: crop_width.round(),
        height: crop_height.round(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rich() -> (Vec<Word<'static>>, Vec<(f64, f64)>) {
        (
            vec![
                Word::new("why", 0.0, 0.3),
                Word::new("does", 0.3, 0.6),
                Word::new("this", 0.6, 0.9),
                Word::new("haha", 0.9, 1.2),
            ],
            vec![(0.0, 30.0)],
        )
    }

    #[test]
    fn the_score_is_the_sum_of_its_terms_over_the_documented_base() {
        let (words, speech) = rich();
        let score = score_window(
            Window::new(0.0, 30.0)
                .words(&words)
                .speech(&speech)
                .niche_keywords(&["this"])
                .peak_db(-10.0),
        );
        let deltas: f32 = score.terms.iter().map(|term| term.delta).sum();
        assert_eq!(score.total, CLIP_SCORE_BASE + deltas);
        // 28 + 9 platform + 8 dense + 5 energy + 3 niche + 5 reaction + 4 opener
        assert_eq!(score.total, 62.0);
    }

    #[test]
    fn the_sub_scores_and_reasons_match_the_sdk() {
        let (words, speech) = rich();
        let score = score_window(
            Window::new(0.0, 30.0)
                .words(&words)
                .speech(&speech)
                .niche_keywords(&["this"])
                .peak_db(-10.0),
        );
        // These are the numbers `scoreWindow` in media-compute.js returns for
        // the same window; the golden test in scripts/test-media-golden.mjs
        // pins the JavaScript side of the same vector.
        assert_eq!((score.hook, score.pacing, score.retention), (75, 86, 76));
        assert_eq!(
            score.reasons,
            vec![
                "platform-length",
                "almost no dead air",
                "high energy",
                "1 niche hook words",
                "reaction in the clip",
                "strong opening line",
            ]
        );
        assert_eq!(score.hook_line, "why does this haha…");
    }

    #[test]
    fn clarity_is_a_measurement_and_does_not_move_the_total() {
        let (bare, speech) = rich();
        let without = score_window(Window::new(0.0, 30.0).words(&bare).speech(&speech));
        assert_eq!(without.clarity, None);

        let confident: Vec<Word<'static>> = bare
            .iter()
            .map(|word| Word::new(word.text, word.start, word.end).with_probability(0.9))
            .collect();
        let with = score_window(Window::new(0.0, 30.0).words(&confident).speech(&speech));
        assert_eq!(with.clarity, Some(90));
        assert_eq!(with.total, without.total);
    }

    #[test]
    fn a_window_past_the_ceiling_loses_retention_points_only() {
        let score = score_window(Window::new(0.0, 80.0).speech(&[(0.0, 80.0)]).max_seconds(60.0));
        assert!(score.terms.iter().any(|term| term.id == "over-ceiling" && term.delta == -8.0));
        assert!(!score.terms.iter().any(|term| term.id == "platform-length"));
    }

    #[test]
    fn the_hook_line_falls_back_to_a_timestamp_and_never_overflows() {
        assert_eq!(hook_line("", "Gaming", 95.0), "the gaming moment at 1m 35s");
        assert_eq!(hook_line("why does this work,", "gaming", 0.0), "why does this work…");
        let long = hook_line("one two three four five six seven eight nine ten eleven twelve", "clip", 0.0);
        assert_eq!(long.split(' ').count(), 11);
    }

    #[test]
    fn captions_break_on_a_full_stop_and_keep_the_documented_defaults() {
        let (max_chars, max_seconds, max_gap) = CAPTION_DEFAULTS;
        let words = [
            Word::new("one", 0.0, 0.2),
            Word::new("two", 0.2, 0.4),
            Word::new("three.", 0.4, 0.6),
            Word::new("four", 0.6, 0.8),
        ];
        let lines = caption_lines(&words, max_chars, max_seconds, max_gap);
        assert_eq!(lines.len(), 2);
        assert_eq!(lines[0].text, "one two three.");
        assert_eq!((lines[0].start, lines[0].end), (0.0, 0.6));
        assert_eq!(lines[1].words, vec!["four"]);
    }

    #[test]
    fn a_cut_point_is_snapped_to_only_inside_the_slack() {
        let signals = [4.0, 12.5, 30.0];
        assert_eq!(snap_to_cut(&signals, 12.4, 0.24), Some(12.5));
        assert_eq!(snap_to_cut(&signals, 12.0, 0.24), None, "0.5 s away is not a cut to snap to");
        assert_eq!(snap_to_cut(&signals, 30.0, 0.24), Some(30.0));
        assert_eq!(snap_to_cut(&[], 1.0, 0.24), None);
        assert_eq!(snap_to_cut(&signals, 1.0, 0.0), None, "no slack is no snap");
        // The nearest of two candidates wins rather than the first one seen.
        assert_eq!(snap_to_cut(&[10.0, 10.2], 10.15, 0.24), Some(10.2));
    }

    #[test]
    fn built_cuts_award_pacing_only_when_both_edges_sit_on_a_cut() {
        let words = [Word::new("hello", 0.0, 0.4)];
        let both = score_window(
            Window::new(10.0, 30.0)
                .words(&words)
                .pacing_signals(&[10.05, 20.0, 29.9]),
        );
        assert!(both.terms.iter().any(|term| term.id == "built-cuts"));
        assert!(both.reasons.contains(&"beats built into the edit".to_string()));

        let edge = score_window(Window::new(10.0, 30.0).words(&words).pacing_signals(&[10.05, 20.0]));
        assert!(!edge.terms.iter().any(|term| term.id == "built-cuts"), "a loose end is a loose cut");
        assert!(edge.total < both.total);
    }

    #[test]
    fn a_profile_cadence_rewards_a_clip_cut_to_its_pace() {
        let words = [Word::new("fast", 0.0, 0.3)];
        let fast = score_window(Window::new(0.0, 6.0).words(&words).cut_every(6.0));
        assert!(fast.terms.iter().any(|term| term.id == "profile-cadence"));
        assert!(fast.reasons.iter().any(|reason| reason == "faster than 6s cuts"));

        let slow = score_window(Window::new(0.0, 40.0).words(&words).cut_every(6.0));
        assert!(!slow.terms.iter().any(|term| term.id == "profile-cadence"));

        let none = score_window(Window::new(0.0, 6.0).words(&words));
        assert!(!none.terms.iter().any(|term| term.id == "profile-cadence"), "no profile, no claim");
    }

    #[test]
    fn a_crop_never_leaves_the_source_and_keeps_full_height() {
        let rect = crop_rect((3840.0, 2160.0), aspect_ratio("9:16"), (0.5, 0.5));
        assert_eq!(rect.height, 2160.0);
        assert_eq!(rect.width, (2160.0 * 9.0 / 16.0f64).round());
        assert!(rect.x >= 0.0 && rect.x + rect.width <= 3840.0);
        // A source already at the target aspect is not cropped at all.
        let exact = crop_rect((1920.0, 1080.0), aspect_ratio("16:9"), (0.5, 0.5));
        assert_eq!((exact.x, exact.y, exact.width, exact.height), (0.0, 0.0, 1920.0, 1080.0));
    }

    /// The one fixture both implementations answer: the SDK's
    /// `scripts/test-media-golden.mjs` reads this same file, so a term, a reason
    /// or a rounding rule that moves on one side fails a build on the other.
    const GOLDEN: &str = include_str!("../tests/fixtures/media-golden.json");

    fn number(value: &serde_json::Value) -> f64 {
        value.as_f64().unwrap_or_else(|| panic!("{value} is not a number"))
    }

    fn strings(value: &serde_json::Value) -> Vec<String> {
        value
            .as_array()
            .unwrap_or_else(|| panic!("{value} is not a list"))
            .iter()
            .map(|item| item.as_str().expect("a list item is a string").to_string())
            .collect()
    }

    #[test]
    fn the_shared_golden_fixture_answers_the_same_numbers() {
        let fixture: serde_json::Value =
            serde_json::from_str(GOLDEN).expect("tests/fixtures/media-golden.json is valid JSON");
        let window = &fixture["window"];
        let expected = &fixture["expected"];

        let words: Vec<Word<'_>> = window["words"]
            .as_array()
            .expect("words is a list")
            .iter()
            .map(|word| {
                Word::new(
                    word["text"].as_str().expect("a word has text"),
                    number(&word["start"]),
                    number(&word["end"]),
                )
            })
            .collect();
        let speech: Vec<(f64, f64)> = window["speech"]
            .as_array()
            .expect("speech is a list")
            .iter()
            .map(|span| (number(&span["start"]), number(&span["end"])))
            .collect();
        let keywords: Vec<&str> = window["nicheKeywords"]
            .as_array()
            .expect("nicheKeywords is a list")
            .iter()
            .map(|keyword| keyword.as_str().expect("a keyword is a string"))
            .collect();

        let score = score_window(
            Window::new(number(&window["start"]), number(&window["end"]))
                .words(&words)
                .speech(&speech)
                .niche_keywords(&keywords)
                .peak_db(number(&window["peakDb"]) as f32),
        );

        assert_eq!(score.total, number(&expected["total"]) as f32);
        assert_eq!(score.hook, number(&expected["hook"]) as u8);
        assert_eq!(score.pacing, number(&expected["pacing"]) as u8);
        assert_eq!(score.retention, number(&expected["retention"]) as u8);
        assert_eq!(score.clarity, None, "the fixture words carry no confidence");
        assert_eq!(score.reasons, strings(&expected["reasons"]));
        assert_eq!(score.hook_line, expected["hookLine"].as_str().expect("a hook line"));

        let named = |signal: Signal| match signal {
            Signal::Hook => "hook",
            Signal::Pacing => "pacing",
            Signal::Retention => "retention",
        };
        let actual: Vec<(&str, &str, f32)> = score
            .terms
            .iter()
            .map(|term| (term.id, named(term.signal), term.delta))
            .collect();
        let expected_terms: Vec<(&str, &str, f32)> = expected["terms"]
            .as_array()
            .expect("terms is a list")
            .iter()
            .map(|term| {
                (
                    term["id"].as_str().expect("a term has an id"),
                    term["signal"].as_str().expect("a term has a signal"),
                    number(&term["delta"]) as f32,
                )
            })
            .collect();
        assert_eq!(actual, expected_terms, "the terms, in order, are the fixture's");

        let captions = caption_lines(&words, CAPTION_DEFAULTS.0, CAPTION_DEFAULTS.1, CAPTION_DEFAULTS.2);
        let wanted = expected["captions"].as_array().expect("captions is a list");
        assert_eq!(captions.len(), wanted.len());
        for (line, want) in captions.iter().zip(wanted) {
            assert_eq!(line.start, number(&want["start"]));
            assert_eq!(line.end, number(&want["end"]));
            assert_eq!(line.text, want["text"].as_str().expect("a caption has text"));
            assert_eq!(line.words, strings(&want["words"]));
        }

        let rect = crop_rect((3840.0, 2160.0), aspect_ratio("9:16"), (0.5, 0.5));
        let want = &expected["crop"][0];
        assert_eq!(
            (rect.x, rect.y, rect.width, rect.height),
            (number(&want["x"]), number(&want["y"]), number(&want["width"]), number(&want["height"])),
            "a 9:16 crop of a 16:9 source keeps its full height"
        );
    }
}
