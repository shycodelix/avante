//! The benchmark harness both benches share.
//!
//! `cargo bench -p avante-engine --bench <name>` prints a table. Two flags make
//! it useful on a machine that has run it before:
//!
//! ```text
//! --baseline <path>   record this run as a baseline (one TSV row per query)
//! --check <path>      compare against a baseline and fail on a real regression
//! ```
//!
//! There is no cargo benchmark harness here on purpose: a plain `main` runs on
//! stable Rust, needs no dependency, and can carry its own baseline format. A row
//! reports the *best* of five timed batches: on a host shared with other builds
//! every median moves by tens of percent between identical runs, while the
//! fastest batch is the one that ran with the machine to itself and is the
//! closest thing to the code's own cost. The check threshold is still 25 % plus
//! two nanoseconds, because a committed baseline outlives the machine it was
//! recorded on — and twice the baseline for a row under 150 ns, where the number
//! is the cost of the call rather than the cost of the engine.
//!
//! That machine may also be slower or busier than the one reading the baseline,
//! so every pass samples a fixed lump of integer work that touches no engine
//! code. The check divides every other row by how far that row has moved, which
//! is what lets one committed baseline hold on a laptop and on a CI runner alike.
//! A check that finds a regression takes up to three passes over the whole table
//! before it reports one, keeping each row's fastest time, so a throttled window
//! is not mistaken for a slow query.
//!
//! This lives in `benches/support/` rather than `benches/harness.rs` because
//! every `.rs` file directly inside `benches/` becomes a bench target of its own.

use std::collections::HashMap;
use std::hint::black_box;
use std::time::{Duration, Instant};

/// Timed batches a row takes; the fastest is the one it reports.
pub const SAMPLES: usize = 5;

/// A regression has to be this much slower than the baseline before it fails:
/// a shared VM's batches move by tens of percent between identical runs.
const REGRESSION: f64 = 1.25;
/// ...and this much in absolute terms, so a 6 ns query does not fail on noise.
const FLOOR_NS: f64 = 2.0;
/// Below this the measurement is mostly the cost of calling into the query at
/// all, and two hosts disagree about that far more than they disagree about the
/// engine, so cheap rows are gated at twice the baseline instead.
const CHEAP_NS: f64 = 150.0;
const CHEAP_REGRESSION: f64 = 2.0;
/// How many passes a failing check may take before it reports.
const ATTEMPTS: usize = 3;
/// The row that says how fast this host was, so the rest can be scaled to it.
const CALIBRATION: &str = "cpu calibration";

/// One measured row: a named operation at a named size, in nanoseconds.
pub struct Result {
    pub name: &'static str,
    pub count: usize,
    pub ns: f64,
}

/// Runs a bench: prints its table, records or checks a baseline, and exits 1 on
/// a regression that survives every attempt.
pub fn run(measure: fn() -> Vec<Result>) {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let baseline = flag(&args, "--baseline");
    let check = flag(&args, "--check");

    let mut results = measure();
    if let Some(path) = baseline {
        write_baseline(&path, &results);
    }
    let Some(path) = check else {
        return;
    };

    let mut failures = check_baseline(&path, &results);
    for attempt in 2..=ATTEMPTS {
        if failures == 0 {
            break;
        }
        // A host shared with another build can be slow for a whole
        // hundred-millisecond stretch, which outlasts one row's five batches.
        // Another pass decides whether that is what this was: a regression
        // reproduces on every pass, a throttled window does not, and a row keeps
        // the fastest pass it saw.
        println!("bench: retrying, attempt {attempt} of {ATTEMPTS}");
        std::thread::sleep(Duration::from_millis(250));
        let again = measure();
        keep_best(&mut results, again);
        failures = check_baseline(&path, &results);
    }
    if failures > 0 {
        std::process::exit(1);
    }
}

/// One sample of how fast this host is right now. `slot` tells the samples within
/// a pass apart (start, middle, end), so the check can take the worst of them.
pub fn calibrate(slot: usize) -> Result {
    report(CALIBRATION, slot, 4_096, || {
        black_box(calibration());
    })
}

/// Fold another pass into the first, keeping the faster time for each row: the
/// gate asks whether any pass still saw the baseline's cost, not whether the
/// average of a busy host did.
fn keep_best(results: &mut [Result], again: Vec<Result>) {
    for fresh in again {
        if let Some(current) = results
            .iter_mut()
            .find(|row| row.name == fresh.name && row.count == fresh.count)
        {
            current.ns = current.ns.min(fresh.ns);
        }
    }
}

/// A fixed amount of dependent integer work: no allocation, no float, and the
/// same trailing dependency chain on every machine. What it measures is how fast
/// this host runs one instruction stream right now, which is what the check needs
/// in order to know what "the same speed" means today.
fn calibration() -> u64 {
    let mut state = 0x2545_f491_4f6c_dd1du64;
    for _ in 0..1_024 {
        state ^= state << 13;
        state ^= state >> 7;
        state ^= state << 17;
        state = state.wrapping_mul(0x9e37_79b9_7f4a_7c15);
    }
    state
}

fn flag(args: &[String], name: &str) -> Option<String> {
    let index = args.iter().position(|arg| arg == name)?;
    args.get(index + 1).cloned()
}

/// Times one operation and prints its row.
pub fn report(name: &'static str, count: usize, iterations: usize, mut operation: impl FnMut()) -> Result {
    for _ in 0..(iterations / 10).max(32) {
        operation();
    }

    let mut samples = [Duration::ZERO; SAMPLES];
    for sample in &mut samples {
        let started = Instant::now();
        for _ in 0..iterations {
            operation();
        }
        *sample = started.elapsed();
    }
    samples.sort_unstable();

    // The fastest batch, not the middle one: it is the batch that ran while no
    // other build shared the host, so it is reproducible where the median is not.
    let ns_per_query = samples[0].as_nanos() as f64 / iterations as f64;
    println!(
        "{name}: per_kind={count}, iterations={iterations}, best={ns_per_query:.1} ns/query, throughput={:.0} queries/s",
        1_000_000_000.0 / ns_per_query
    );
    Result { name, count, ns: ns_per_query }
}

/// Rows are `name<TAB>count<TAB>nanoseconds`. A `#` line is a comment, so the
/// file is readable in a diff and impossible to mistake for a binary.
fn write_baseline(path: &str, results: &[Result]) {
    let mut text = String::from("# avante-engine benchmark baseline\n# name\tcount\tns_per_query\n");
    for result in results {
        text.push_str(&format!("{}\t{}\t{:.3}\n", result.name, result.count, result.ns));
    }
    if let Err(error) = std::fs::write(path, text) {
        eprintln!("bench: cannot write {path}: {error}");
        std::process::exit(1);
    }
    println!("\nbench: recorded {} results in {path}", results.len());
}

/// Returns how many rows regressed. The caller decides what to do about it.
fn check_baseline(path: &str, results: &[Result]) -> usize {
    let text = match std::fs::read_to_string(path) {
        Ok(text) => text,
        Err(error) => {
            eprintln!("bench: cannot read {path}: {error}");
            std::process::exit(1);
        }
    };

    let mut baseline = HashMap::new();
    for line in text.lines() {
        if line.starts_with('#') || line.trim().is_empty() {
            continue;
        }
        let mut fields = line.split('\t');
        let (Some(name), Some(count), Some(ns)) = (fields.next(), fields.next(), fields.next()) else {
            continue;
        };
        if let (Ok(count), Ok(ns)) = (count.parse::<usize>(), ns.parse::<f64>()) {
            baseline.insert((name.to_string(), count), ns);
        }
    }

    // How much slower this host is than the one the baseline was recorded on, as
    // the worst of the samples both runs took. Clamped, because a lucky
    // calibration batch must not hand every query a free pass, and a burst of
    // contention on somebody else's container must not fail every row either.
    let mut worst: Option<f64> = None;
    for slot in 0..3 {
        let key = (CALIBRATION.to_string(), slot);
        let today = results
            .iter()
            .find(|row| row.name == CALIBRATION && row.count == slot);
        if let (Some(recorded), Some(today)) = (baseline.get(&key), today) {
            if *recorded > 0.0 {
                let ratio = today.ns / recorded;
                worst = Some(worst.map_or(ratio, |seen: f64| seen.max(ratio)));
            }
        }
    }
    let scale = worst.unwrap_or(1.0).clamp(0.5, 3.0);
    if (scale - 1.0).abs() > 0.05 {
        println!(
            "bench: this host runs {scale:.2}x the baseline's cost, so every row is compared scaled"
        );
    }

    let mut failures = 0;
    let mut compared = 0;
    for result in results {
        if result.name == CALIBRATION {
            continue;
        }
        let Some(previous) = baseline.get(&(result.name.to_string(), result.count)) else {
            println!("bench: {} @ {} has no baseline row", result.name, result.count);
            continue;
        };
        compared += 1;
        let allowed = if *previous < CHEAP_NS {
            previous * scale * CHEAP_REGRESSION + FLOOR_NS
        } else {
            previous * scale * REGRESSION + FLOOR_NS
        };
        let today = result.ns / scale;
        let delta = (today - previous) / previous * 100.0;
        if result.ns > allowed {
            failures += 1;
            println!(
                "bench: ✖ {} @ {} is {delta:+.1}% ({today:.1} ns, baseline {previous:.1} ns)",
                result.name, result.count
            );
        } else {
            println!(
                "bench: {} @ {} is {delta:+.1}% ({today:.1} ns, baseline {previous:.1} ns)",
                result.name, result.count
            );
        }
    }

    if compared == 0 {
        eprintln!("bench: {path} has no row that matches this run; record it with --baseline");
        std::process::exit(1);
    }
    if failures == 0 {
        println!(
            "bench: {compared} queries within {:.0}% of {path} ({:.0}x below {CHEAP_NS:.0} ns)",
            (REGRESSION - 1.0) * 100.0,
            CHEAP_REGRESSION
        );
    } else {
        eprintln!("bench: {failures} of {compared} queries regressed against {path}");
    }
    failures
}
