//! The benchmark gate's arithmetic, out of the harness so a test can run it.
//!
//! A committed baseline outlives the machine that recorded it, so the gate has to
//! answer one question on a host it has never seen: did this row get slower, or is
//! this host slower? A calibration row answers it by measuring a fixed lump of
//! integer work in the same pass, and every row is compared after both are moved
//! by the same factor.
//!
//! Run `49135810823` is why this lives in the library rather than in
//! `benches/support/`. Its first attempt failed 15–17 of 55 rows, all of them
//! ray casts, at +26 % to +32 %, while the calibration row read 4 % *faster* than
//! the baseline; its second attempt on a fresh runner, same commit, passed all 55
//! with the calibration at 0.74×. Nothing in `crates/` or `packages/` had changed
//! between those runs. The gate was measuring the runner. Its arithmetic now has
//! tests of its own (`crates/avante-engine/tests/bench_gate.rs`) that plant a
//! slowdown and a calibrated host and check the answer, so a threshold change
//! cannot pass unnoticed.
//!
//! Nothing in this module is on the wasm path: it is `f64` comparisons, and the
//! bench harness is the only caller.

/// The row that says how fast this host was, so the rest can be scaled to it.
pub const CALIBRATION: &str = "cpu calibration";

/// A regression has to be this much slower than the baseline before it fails.
pub const REGRESSION: f64 = 1.25;
/// The CPU rows above 150 ns keep the 25 % limit; the memory class below keeps
/// its 60 % limit. `step_body` at 128 walls and above is in the memory class
/// (R-662); its 16-wall row is still cheap.
/// The same limit for a row this repository reads through the cache: measured
/// hosts differ by about 28 % on these rows with the same CPU speed, so one
/// committed number cannot hold 25 % across the fleet. 1.60 still catches a
/// doubling, and it is the only class with a second limit.
pub const MEMORY_REGRESSION: f64 = 1.60;
/// The row names that mark that class, as prefixes. `raycast` covers
/// `raycast` and `raycast_mut`; `caption lines` joined them with its own
/// measurement: 707 066 ns on the 0.80x host of run 49138650447 and 1 173 502 ns
/// on the 1.00x host of run 49142754669, so the row moves 66 % while the CPU
/// calibration says the two hosts run one instruction stream at the same speed.
/// `step_body` joined them on 2026-12-30 (R-662): every call scans all supplied
/// wall boxes, so at 128..10000 walls it is a linear memory scan. Three CI heads
/// failed at +25.0..+25.8 % on the 4096/10000 rows while the CPU calibration read
/// 2837 ns against 2965 ns (0.957x) and ray rows read +27..+32 % under their 60 %
/// limit; the same three commits passed on retry with baseline-like calibration
/// and `step_body` at +0.0..+3.4 %. The old 25 % CPU limit was wrong because a
/// faster-calibrated host scanned slower. The 60 % memory limit passes those
/// observed hosts and still fails a planted doubling. A row joins this list with
/// a measurement like that, never by opinion.
pub const MEMORY_ROWS: &[&str] = &["raycast", "caption lines", "step_body"];
/// ...and this much in absolute terms, so a 6 ns query does not fail on noise.
pub const FLOOR_NS: f64 = 2.0;
/// Below this the measurement is mostly the cost of the call, so cheap rows are
/// gated at twice the baseline instead.
pub const CHEAP_NS: f64 = 150.0;
pub const CHEAP_REGRESSION: f64 = 2.0;
/// ...plus this much absolute headroom for a sub-microsecond row.
pub const CHEAP_FLOOR_NS: f64 = 8.0;
/// A host may be at most this much slower or faster than the baseline's before
/// the scale stops being believed.
pub const SCALE_MIN: f64 = 0.5;
pub const SCALE_MAX: f64 = 3.0;
/// The slots the harness samples the calibration row in: start, middle, end.
pub const SLOTS: usize = 3;

/// One measured row: a named operation at a named size, in nanoseconds.
#[derive(Clone, Debug)]
pub struct Row {
    pub name: String,
    pub count: usize,
    pub ns: f64,
}

impl Row {
    pub fn new(name: &str, count: usize, ns: f64) -> Row {
        Row { name: name.to_string(), count, ns }
    }
}

/// What the gate decided about one row.
#[derive(Clone, Debug)]
pub struct Verdict {
    pub name: String,
    pub count: usize,
    /// The committed number, in nanoseconds.
    pub baseline: f64,
    /// This run's number after the calibration moved it, in nanoseconds.
    pub today: f64,
    /// The worst number this row may read and still pass.
    pub allowed: f64,
    /// The limit this row was judged by, named in the log.
    pub class: Class,
    /// `today` against `baseline`, in percent.
    pub delta: f64,
    pub failed: bool,
}

/// How much slower this host is than the baseline's, as the worst of the
/// calibration samples both runs took.
///
/// The worst, not the middle: one lucky calibration batch must not hand every
/// query a free pass, and a burst of contention must not fail every row either,
/// which is what the clamp is for. Missing calibration rows mean "no idea", and a
/// scale of 1.0 is the honest answer then.
pub fn scale(baseline: &[Row], today: &[Row]) -> f64 {
    let mut worst: Option<f64> = None;
    for slot in 0..SLOTS {
        let recorded = baseline.iter().find(|row| row.name == CALIBRATION && row.count == slot);
        let now = today.iter().find(|row| row.name == CALIBRATION && row.count == slot);
        if let (Some(recorded), Some(now)) = (recorded, now) {
            if recorded.ns > 0.0 {
                let ratio = now.ns / recorded.ns;
                worst = Some(match worst {
                    Some(seen) => seen.max(ratio),
                    None => ratio,
                });
            }
        }
    }
    worst.unwrap_or(1.0).clamp(SCALE_MIN, SCALE_MAX)
}

/// Which limit a row is gated by. Printed with every verdict, so a reader of a
/// red run can see the ceiling that row was given without opening this file.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Class {
    /// Cheap enough that the number is the cost of the call: twice the baseline.
    Cheap,
    /// A row that reads through the cache. The host class moves these rows most.
    Memory,
    /// The rest: 25 %.
    Cpu,
}

impl Class {
    pub fn label(self) -> &'static str {
        match self {
            Class::Cheap => "cheap",
            Class::Memory => "memory",
            Class::Cpu => "cpu",
        }
    }

    /// The multiplier this class is gated by, as printed in the baseline's
    /// comment and in the run summary.
    pub fn factor(self) -> f64 {
        match self {
            Class::Cheap => CHEAP_REGRESSION,
            Class::Memory => MEMORY_REGRESSION,
            Class::Cpu => REGRESSION,
        }
    }
}

/// The class of one row. Cheap wins over memory, so a 26 ns ray row is judged by
/// the cheap rule like any other row of that size.
pub fn class(name: &str, baseline: f64) -> Class {
    if baseline < CHEAP_NS {
        Class::Cheap
    } else if MEMORY_ROWS.iter().any(|prefix| name.starts_with(prefix)) {
        Class::Memory
    } else {
        Class::Cpu
    }
}

/// The worst number a row may read at this scale and still pass.
pub fn allowed(name: &str, baseline: f64, scale: f64) -> f64 {
    match class(name, baseline) {
        Class::Cheap => baseline * scale * CHEAP_REGRESSION + CHEAP_FLOOR_NS,
        Class::Memory => baseline * scale * MEMORY_REGRESSION + FLOOR_NS,
        Class::Cpu => baseline * scale * REGRESSION + FLOOR_NS,
    }
}

/// Every row that has a baseline, with what the gate decided about it.
pub fn verdicts(baseline: &[Row], today: &[Row], scale: f64) -> Vec<Verdict> {
    let mut out = Vec::new();
    for row in today {
        if row.name == CALIBRATION {
            continue;
        }
        let Some(previous) = baseline
            .iter()
            .find(|known| known.name == row.name && known.count == row.count)
        else {
            continue;
        };
        let limit = allowed(&row.name, previous.ns, scale);
        let scaled = row.ns / scale;
        out.push(Verdict {
            name: row.name.clone(),
            count: row.count,
            baseline: previous.ns,
            today: scaled,
            allowed: limit,
            class: class(&row.name, previous.ns),
            delta: (scaled - previous.ns) / previous.ns * 100.0,
            failed: row.ns > limit,
        });
    }
    out
}

/// The scale and the rows that failed, which is what the harness prints and
/// what the process exit code is built from.
pub fn failures(baseline: &[Row], today: &[Row]) -> (f64, Vec<Verdict>) {
    let scale = scale(baseline, today);
    let failed: Vec<Verdict> = verdicts(baseline, today, scale)
        .into_iter()
        .filter(|verdict| verdict.failed)
        .collect();
    (scale, failed)
}
