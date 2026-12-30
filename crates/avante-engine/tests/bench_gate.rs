//! The benchmark gate has to catch a real regression and survive a slow runner.
//!
//! Both halves are planted here, on the arithmetic only, so the answer does not
//! depend on how fast this machine is or on whether a bench build compiles.
//! Run `49135810823` is the reason: its first attempt failed 15–17 of 55 rows at
//! +26 % to +32 % with the calibration row 4 % faster, and its second attempt on
//! a fresh runner, same commit, passed all 55. These tests pin what the gate must
//! still say after any change to its thresholds.

use avante_engine::bench_gate::{class, failures, scale, verdicts, Class, Row, CALIBRATION};

fn calibration(compute: f64, memory: f64) -> Vec<Row> {
    vec![
        Row::new(CALIBRATION, 0, compute),
        Row::new(CALIBRATION, 1, memory),
        Row::new(CALIBRATION, 2, (compute + memory) / 2.0),
    ]
}

/// A baseline table: the calibration rows plus three ordinary rows.
fn baseline() -> Vec<Row> {
    let mut rows = calibration(2965.0, 7200.0);
    rows.push(Row::new("raycast hit", 1024, 317.0));
    rows.push(Row::new("raycast miss", 1024, 512.0));
    // Above the cheap floor, so it is judged by the cpu limit: the class split
    // needs a cpu row that is not a ray row.
    rows.push(Row::new("sector load", 256, 200.0));
    rows
}

#[test]
fn a_planted_double_slowdown_on_one_row_fails_the_gate() {
    let mut today = baseline();
    for row in today.iter_mut() {
        if row.name == "raycast miss" && row.count == 1024 {
            row.ns *= 2.0;
        }
    }
    let (scale, failed) = failures(&baseline(), &today);
    assert!((scale - 1.0).abs() < 1e-9, "a same-speed host must not be scaled");
    assert_eq!(failed.len(), 1, "exactly the planted row fails: {failed:?}");
    assert_eq!(failed[0].name, "raycast miss");
    assert!(failed[0].today > failed[0].allowed);
    assert!(failed[0].delta > 90.0, "the message must show the real change: {}", failed[0].delta);
}

#[test]
fn a_planted_twenty_percent_slowdown_on_a_calibrated_runner_passes() {
    // The host is 1.25x slower than the baseline's everywhere: every row reads
    // +20 % and the calibration reads +25 %. Scaled down, nothing has moved.
    let baseline = baseline();
    let today: Vec<Row> = baseline
        .iter()
        .map(|row| {
            let factor = if row.name == CALIBRATION { 1.25 } else { 1.20 };
            Row::new(row.name.as_str(), row.count, row.ns * factor)
        })
        .collect();
    let scale = scale(&baseline, &today);
    assert!((scale - 1.25).abs() < 1e-9, "the gate must read the host's 1.25x: {scale}");
    let (_, failed) = failures(&baseline, &today);
    assert!(failed.is_empty(), "a calibrated 20 % slower run must pass: {failed:?}");
    for verdict in verdicts(&baseline, &today, scale).iter() {
        assert!(verdict.delta.abs() < 5.0, "{} must read as moved, not as slower: {:.1}%", verdict.name, verdict.delta);
        assert!(
            (verdict.today / verdict.baseline - 0.96).abs() < 0.01,
            "{} is compared after the scale: {:.3}",
            verdict.name,
            verdict.today / verdict.baseline
        );
    }
}

#[test]
fn the_calibration_scales_every_row_not_only_the_first() {
    let baseline = baseline();
    // A host that is 1.6x slower on the calibration rows only: nothing changed
    // in the code, so no row may fail.
    let today: Vec<Row> = baseline
        .iter()
        .map(|row| {
            let factor = if row.name == CALIBRATION { 1.6 } else { 1.0 };
            Row::new(row.name.as_str(), row.count, row.ns * factor)
        })
        .collect();
    let scale = scale(&baseline, &today);
    assert!((scale - 1.6).abs() < 1e-9, "worst calibration sample wins: {scale}");
    let verdict = verdicts(&baseline, &today, scale);
    assert!(verdict.len() >= 3, "every row with a baseline is compared");
    for row in verdict.iter() {
        assert!(row.today < row.baseline, "{} is scaled: {:.1} vs {:.1}", row.name, row.today, row.baseline);
        assert!(!row.failed, "{} must not fail when only the host moved", row.name);
    }
    // The last row is scaled by the same factor as the first: not only the
    // first row is normalised.
    let first = &verdict[0];
    let last = &verdict[verdict.len() - 1];
    let first_ratio = first.today / first.baseline;
    let last_ratio = last.today / last.baseline;
    assert!((first_ratio - last_ratio).abs() < 1e-9, "one factor for every row: {first_ratio} vs {last_ratio}");
}

#[test]
fn a_missing_calibration_falls_back_to_one_and_says_so() {
    let baseline: Vec<Row> = vec![Row::new("raycast hit", 1024, 317.0)];
    let today: Vec<Row> = vec![Row::new("raycast hit", 1024, 317.0)];
    assert!((scale(&baseline, &today) - 1.0).abs() < 1e-9);
}

/* Two classes, one table: a ray row that reads through the cache is gated at
   60 %, because measured hosts differ by about 28 % on exactly those rows while
   the CPU speed is the same. The ceiling still has to catch a doubling. */
#[test]
fn a_planted_hundred_percent_regression_on_a_memory_row_still_fails_at_sixty_percent() {
    let baseline = baseline();
    let today: Vec<Row> = baseline
        .iter()
        .map(|row| {
            let factor = if row.name == "raycast hit" { 2.0 } else { 1.0 };
            Row::new(row.name.as_str(), row.count, row.ns * factor)
        })
        .collect();
    let (scale, failed) = failures(&baseline, &today);
    assert!((scale - 1.0).abs() < 1e-9, "a same-speed host is not scaled");
    assert_eq!(failed.len(), 1, "exactly the planted row fails: {failed:?}");
    assert_eq!(failed[0].name, "raycast hit");
    assert_eq!(failed[0].class, Class::Memory, "a 317 ns ray row is memory class");
    assert!(
        (failed[0].allowed / failed[0].baseline - 1.6).abs() < 0.02,
        "its limit is 1.60x the baseline: {:.3}",
        failed[0].allowed / failed[0].baseline
    );
    assert!(failed[0].delta > 99.0, "the log shows the real change: {}", failed[0].delta);
}

/* The same runner class that failed run 49135810823: 28 % slower on the memory
   path, at the same CPU speed, with the code unchanged on one row and a real
   30 % slowdown planted on another. The planted 30 % must pass the memory
   ceiling, and a CPU row of the same +30 % must still fail it, which is what
   makes the two limits two limits and not one loose one. */
#[test]
fn a_planted_thirty_percent_memory_slowdown_on_a_slow_runner_passes() {
    let baseline = baseline();
    const HOST: f64 = 1.28;
    let today: Vec<Row> = baseline
        .iter()
        .map(|row| {
            let factor = if row.name == CALIBRATION {
                HOST
            } else if row.name == "raycast hit" || row.name == "sector load" {
                HOST * 1.30
            } else {
                HOST
            };
            Row::new(row.name.as_str(), row.count, row.ns * factor)
        })
        .collect();
    let scale = scale(&baseline, &today);
    assert!((scale - HOST).abs() < 1e-9, "the gate reads the host: {scale}");
    let compared = verdicts(&baseline, &today, scale);
    let memory = compared.iter().find(|v| v.name == "raycast hit").unwrap();
    let cpu = compared.iter().find(|v| v.name == "sector load").unwrap();
    assert!((memory.delta - 30.0).abs() < 0.5, "the memory row reads +30 %: {}", memory.delta);
    assert_eq!(memory.class, Class::Memory);
    assert!(!memory.failed, "30 % on a memory row passes at 60 %: {memory:?}");
    assert!(cpu.failed, "30 % on a cpu row still fails at 25 %: {cpu:?}");
    assert_eq!(class("raycast miss", 26.2), Class::Cheap, "a 26 ns ray row is cheap class");
    assert_eq!(class("sector load", 40.0), Class::Cheap);
    assert_eq!(class("caption lines", 910975.9), Class::Memory, "caption layout is memory class");
    assert_eq!(class("caption lines", 40.0), Class::Cheap, "a cheap row stays cheap whatever its name");
}

/* The row that made the media bench red at run 49142754669: 1 173 502 ns there
   against 707 066 ns on the 0.80x host, with the CPU calibration equal. A real
   doubling on it still has to fail. */
#[test]
fn a_planted_doubling_on_caption_lines_still_fails_the_media_gate() {
    let mut baseline = calibration(2965.0, 7200.0);
    baseline.push(Row::new("caption lines", 10000, 910_975.9));
    let today: Vec<Row> = baseline
        .iter()
        .map(|row| {
            let factor = if row.name == "caption lines" { 2.0 } else { 1.0 };
            Row::new(row.name.as_str(), row.count, row.ns * factor)
        })
        .collect();
    let (_, failed) = failures(&baseline, &today);
    assert_eq!(failed.len(), 1, "exactly the planted row fails: {failed:?}");
    assert_eq!(failed[0].class, Class::Memory);
    assert!(failed[0].delta > 99.0, "the log shows the doubling: {}", failed[0].delta);
}

/* R-662: step_body scans every supplied wall box on each call, so at 128..10000
   walls it is a linear memory scan like the ray rows, not a pure CPU loop.
   CI head cadff8d1f on 2026-12-30 read calibration 2837.1 ns (baseline 2965.382,
   scale 0.9567x) and raw step_body bests 11587.9 ns @4096 without contact,
   11607.2 with contact, 28226.3 @10000 without contact and 28295.7 with contact.
   The old 25% CPU limit was 11545..28179 ns scaled and failed all four; the same
   commit retried on a baseline-like host at +0.0%..+3.4%. With the 60% memory
   limit the fast-calibration host passes, while a planted doubling still fails. */
#[test]
fn step_body_linear_scans_use_the_memory_host_class_and_catch_a_doubling() {
    let baseline_rows = vec![
        Row::new(CALIBRATION, 0, 2965.382),
        Row::new(CALIBRATION, 1, 2965.133),
        Row::new(CALIBRATION, 2, 2965.345),
        Row::new("step_body without contact", 4096, 9651.270),
        Row::new("step_body with contact", 4096, 9686.555),
        Row::new("step_body without contact", 10000, 23559.289),
        Row::new("step_body with contact", 10000, 23609.062),
    ];
    let today = vec![
        Row::new(CALIBRATION, 0, 2837.1),
        Row::new(CALIBRATION, 1, 2839.0),
        Row::new(CALIBRATION, 2, 2837.2),
        Row::new("step_body without contact", 4096, 11587.9),
        Row::new("step_body with contact", 4096, 11607.2),
        Row::new("step_body without contact", 10000, 28226.3),
        Row::new("step_body with contact", 10000, 28295.7),
    ];
    let scale = scale(&baseline_rows, &today);
    assert!((scale - 2839.0 / 2965.133).abs() < 1e-9, "worst calibration sample: {scale}");
    let (_, failed) = failures(&baseline_rows, &today);
    assert!(failed.is_empty(), "fast-calibration memory-host class must pass: {failed:?}");
    for verdict in verdicts(&baseline_rows, &today, scale) {
        assert_eq!(verdict.class, Class::Memory, "{} is a memory-class scan", verdict.name);
        let old_cpu_limit = verdict.baseline * scale * 1.25 + 2.0;
        assert!(
            verdict.today > old_cpu_limit,
            "the old 25% limit must be shown wrong for {} @ {}: today {:.1} > old limit {:.1}",
            verdict.name,
            verdict.count,
            verdict.today,
            old_cpu_limit
        );
        assert!(!verdict.failed, "new memory limit must pass {}", verdict.name);
    }
    assert_eq!(class("step_body without contact", 51.290), Class::Cheap, "16-wall row stays cheap");
    assert_eq!(class("step_body with contact", 341.941), Class::Memory, "128-wall row joins memory class");

    let mut doubled = today.clone();
    for row in doubled.iter_mut() {
        if row.name.starts_with("step_body") {
            row.ns *= 2.0;
        }
    }
    let (_, failed_doubled) = failures(&baseline_rows, &doubled);
    assert_eq!(failed_doubled.len(), 4, "a planted doubling on every step_body row still fails: {failed_doubled:?}");
    for verdict in failed_doubled {
        assert_eq!(verdict.class, Class::Memory);
        assert!(verdict.delta > 99.0, "the log shows the doubling: {:.1}%", verdict.delta);
    }
}
