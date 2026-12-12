//! Device scaling profiles: what a device can afford, decided once.
//!
//! The Rust twin of the pure core of `packages/avante-engine/src/device.js` on
//! the site — the part with no `navigator` in it. The browser owns the measuring
//! (`measureRefresh`, the RAF deltas); this module owns the answering: a set of
//! signals in, one [`Profile`] out, on a train, in a worker and in a native
//! build alike, with no platform read anywhere.
//!
//! The profiles answer the prompt's four names — `Low`, `Balanced`, `High`,
//! `Ultra` — and they answer it without a downscale ladder: the render scale
//! only ever goes *up* (1.0 → 1.15 → 1.35, i.e. supersampling on a device with
//! headroom), because a graphics asset is never traded for frame time. What a
//! weak device gives up is effects, draw distance and worker count, never
//! resolution: full native resolution and `devicePixelRatio` crispness are the
//! contract, so `scale < 1.0` does not exist here.

/// Display rates worth naming. A 165 Hz panel buckets to 165, a 59.9 to 60.
pub const REFRESH_STEPS: [f32; 9] = [30.0, 60.0, 75.0, 90.0, 120.0, 144.0, 165.0, 240.0, 360.0];

/// The render-scale ladder: one rung per change, never a jump, and never below
/// 1.0 — see the module doc for why there is no downward rung.
pub const SCALE_LADDER: [f32; 3] = [1.0, 1.15, 1.35];

/// The four device tiers, in the order a device climbs them. Ordered, so a
/// compile-time ceiling can be a comparison rather than a table.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Tier {
    /// A phone, a tablet, a decade-old laptop: 60 FPS, effects off.
    Low,
    /// A solid laptop: 120 FPS, shadows on, no bloom.
    Balanced,
    /// A desktop with a real GPU: 144 FPS, shadows and bloom.
    High,
    /// A high-refresh workstation: 240 FPS+, every effect, supersampled.
    Ultra,
}

impl Tier {
    /// Every tier, cheapest first.
    pub fn all() -> [Tier; 4] {
        [Tier::Low, Tier::Balanced, Tier::High, Tier::Ultra]
    }

    /// The tier for an id, or the safest one for an id nothing wrote.
    pub fn from_id(id: &str) -> Tier {
        match id {
            "low" => Tier::Low,
            "high" => Tier::High,
            "ultra" => Tier::Ultra,
            _ => Tier::Balanced,
        }
    }

    /// The stable id: a settings row, a URL parameter and a log line all read it.
    pub fn id(self) -> &'static str {
        match self {
            Tier::Low => "low",
            Tier::Balanced => "balanced",
            Tier::High => "high",
            Tier::Ultra => "ultra",
        }
    }

    /// What a settings window shows.
    pub fn label(self) -> &'static str {
        match self {
            Tier::Low => "Low · 60 FPS",
            Tier::Balanced => "Balanced · 120 FPS",
            Tier::High => "High · 144 FPS",
            Tier::Ultra => "Ultra · 240 FPS+",
        }
    }
}

/// What a tier promises the frame budget, and what the renderer reads.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Profile {
    pub tier: Tier,
    /// Frames per second the tier is built to hold.
    pub target_fps: u32,
    /// Render scale: 1.0 is native, above 1.0 is supersampling. Never below.
    pub scale: f32,
    pub shadows: bool,
    pub bloom: bool,
    /// Draw distance as a fraction of the tier's full reach.
    pub draw: f32,
    /// Concurrent worker/task slots for procgen, media and streaming work.
    pub workers: u32,
}

/// The table. Indexed by [`Tier`]'s discriminant order, never by a string.
pub const PROFILES: [Profile; 4] = [
    Profile { tier: Tier::Low, target_fps: 60, scale: 1.0, shadows: false, bloom: false, draw: 0.5, workers: 2 },
    Profile { tier: Tier::Balanced, target_fps: 120, scale: 1.0, shadows: true, bloom: false, draw: 0.85, workers: 4 },
    Profile { tier: Tier::High, target_fps: 144, scale: 1.15, shadows: true, bloom: true, draw: 1.0, workers: 6 },
    Profile { tier: Tier::Ultra, target_fps: 240, scale: 1.35, shadows: true, bloom: true, draw: 1.0, workers: 8 },
];

/// The profile for a tier.
pub fn profile_for_tier(tier: Tier) -> Profile {
    PROFILES[tier as usize]
}

/// The highest tier this build may report. Set by the `tier-*` features; no
/// feature means the full ladder. The lowest named feature wins, because a
/// module built for a kiosk must not claim more than the kiosk asked for.
#[cfg(feature = "tier-low")]
pub const CEILING: Tier = Tier::Low;
#[cfg(all(feature = "tier-balanced", not(feature = "tier-low")))]
pub const CEILING: Tier = Tier::Balanced;
#[cfg(all(
    feature = "tier-high",
    not(any(feature = "tier-low", feature = "tier-balanced"))
))]
pub const CEILING: Tier = Tier::High;
#[cfg(not(any(
    feature = "tier-low",
    feature = "tier-balanced",
    feature = "tier-high",
    feature = "tier-ultra"
)))]
pub const CEILING: Tier = Tier::Ultra;

/// A profile, lowered to the build's [`CEILING`] if it is above it. One place,
/// so a caller cannot forget the cap: the answer to "what tier is this device"
/// and the answer to "what may this build report" are the same answer.
pub fn cap_to_ceiling(profile: Profile) -> Profile {
    if profile.tier > CEILING {
        profile_for_tier(CEILING)
    } else {
        profile
    }
}

/// Nearest named refresh rate, biased to the panel's own rate, not the one
/// below. A signal that is missing, zero or not finite reads as 60: a device
/// that does not say is a 60 Hz device until proven otherwise.
pub fn bucket_refresh(hz: f32) -> f32 {
    if !hz.is_finite() || hz <= 0.0 {
        return 60.0;
    }
    let mut best = REFRESH_STEPS[0];
    for step in REFRESH_STEPS {
        if (step - hz).abs() < (best - hz).abs() {
            best = step;
        }
    }
    best
}

/// The refresh rate implied by frame deltas in milliseconds. The median is
/// used, not the mean: one 300 ms GC pause must not turn a 144 Hz panel into a
/// 50 Hz one. Deltas outside a plausible frame (2 ms .. 60 ms) are dropped.
pub fn refresh_from_deltas(deltas: &[f32]) -> f32 {
    let mut clean: Vec<f32> = deltas
        .iter()
        .copied()
        .filter(|delta| delta.is_finite() && *delta > 2.0 && *delta < 60.0)
        .collect();
    if clean.is_empty() {
        return 60.0;
    }
    clean.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let median = clean[clean.len() / 2];
    bucket_refresh(1000.0 / median)
}

/// The 95th percentile of a sample list; the tail is what a player feels. An
/// empty list is 0, and `p` is clamped, so a NaN is not an index.
pub fn percentile(samples: &[f32], p: f32) -> f32 {
    if samples.is_empty() {
        return 0.0;
    }
    let mut sorted: Vec<f32> = samples.to_vec();
    sorted.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let count = sorted.len();
    let clamped = if p.is_finite() { p.clamp(0.0, 100.0) } else { 95.0 };
    let index = ((clamped / 100.0) * count as f32).ceil() as usize;
    sorted[index.saturating_sub(1).min(count - 1)]
}

/// The ladder rung closest to a scale, so a stored scale survives a ladder edit.
pub fn nearest_rung(scale: f32, ladder: &[f32]) -> usize {
    let mut best = 0;
    for (index, rung) in ladder.iter().enumerate() {
        if (rung - scale).abs() < (ladder[best] - scale).abs() {
            best = index;
        }
    }
    best
}

/// What a caller knows about the device. Every field is optional in spirit:
/// [`DeviceInput::default`] is the desktop-safe reading, and a caller that
/// knows nothing is a caller that gets Balanced rather than an error.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct DeviceInput {
    pub cores: u32,
    pub memory: u32,
    /// The measured display rate, in Hz.
    pub refresh: f32,
    pub dpr: f32,
    /// The visitor asked for reduced motion.
    pub reduced: bool,
    /// 0 = software rasteriser, 1 = integrated, 2+ = discrete or Apple-class.
    pub gpu_tier: u32,
    pub mobile: bool,
}

impl Default for DeviceInput {
    fn default() -> Self {
        DeviceInput { cores: 4, memory: 4, refresh: 60.0, dpr: 1.0, reduced: false, gpu_tier: 1, mobile: false }
    }
}

/// The initial profile for a device's signals.
///
/// The decision order mirrors the site's `profileFor`: a phone is judged on
/// its cores and memory before its screen, a core-poor machine is `Low` no
/// matter how fast its panel is, and reduced motion is a reason to sit one
/// tier down. `dpr` is read but does not demote: a high-density phone screen
/// is a screen that needs *more* pixels, not fewer.
pub fn profile_for(input: DeviceInput) -> Profile {
    cap_to_ceiling(device_profile(input))
}

/// The device's own answer, before the build's ceiling is applied. The policy
/// tests read this one: they are about the device, not about the build.
pub(crate) fn device_profile(input: DeviceInput) -> Profile {
    let hz = bucket_refresh(input.refresh);
    // The first two rules are one condition: a phone judged on its cores and a
    // machine judged on its cores are both `Low`, and two arms with the same
    // body are one arm.
    if (input.mobile && (input.cores <= 4 || input.memory <= 3))
        || input.cores <= 2
        || input.memory <= 2
        || input.gpu_tier == 0
    {
        profile_for_tier(Tier::Low)
    } else if input.cores <= 4 || input.memory <= 4 {
        if input.reduced {
            profile_for_tier(Tier::Low)
        } else {
            profile_for_tier(Tier::Balanced)
        }
    } else if hz >= 200.0 && input.cores >= 8 && input.gpu_tier >= 2 {
        profile_for_tier(Tier::Ultra)
    } else if hz >= 120.0 && input.cores >= 6 {
        profile_for_tier(Tier::High)
    } else if hz >= 100.0 || input.reduced {
        profile_for_tier(Tier::Balanced)
    } else {
        profile_for_tier(Tier::High)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_phone_is_the_low_tier_before_its_screen_is_read() {
        // A 120 Hz phone with four cores and 3 GB is a phone.
        let profile = device_profile(DeviceInput { cores: 4, memory: 3, refresh: 120.0, mobile: true, ..DeviceInput::default() });
        assert_eq!(profile.tier, Tier::Low);
    }

    #[test]
    fn a_core_poor_machine_is_low_whatever_its_panel_says() {
        let profile = device_profile(DeviceInput { cores: 2, memory: 8, refresh: 240.0, ..DeviceInput::default() });
        assert_eq!(profile.tier, Tier::Low);
        let software = device_profile(DeviceInput { cores: 8, memory: 8, refresh: 240.0, gpu_tier: 0, ..DeviceInput::default() });
        assert_eq!(software.tier, Tier::Low);
    }

    #[test]
    fn a_mid_machine_is_balanced_and_a_reduced_motion_one_is_low() {
        let base = DeviceInput { cores: 4, memory: 4, refresh: 60.0, ..DeviceInput::default() };
        assert_eq!(device_profile(base).tier, Tier::Balanced);
        assert_eq!(device_profile(DeviceInput { reduced: true, ..base }).tier, Tier::Low);
    }

    #[test]
    fn a_high_refresh_desktop_with_a_real_gpu_is_ultra() {
        let profile = device_profile(DeviceInput { cores: 8, memory: 16, refresh: 240.0, gpu_tier: 2, ..DeviceInput::default() });
        assert_eq!(profile.tier, Tier::Ultra);
        assert!(profile.scale > 1.0, "ultra supersamples rather than crops");
    }

    #[test]
    fn a_fast_panel_needs_six_cores_for_high_and_five_fall_to_balanced() {
        // The thresholds read the bucketed rate, so 120 Hz is the first rung
        // that can be High: six cores reaches it, five fall to the `hz >= 100`
        // arm, which exists for a fast panel a machine cannot feed.
        let high = device_profile(DeviceInput { cores: 6, memory: 16, refresh: 120.0, gpu_tier: 2, ..DeviceInput::default() });
        assert_eq!(high.tier, Tier::High);
        let few = device_profile(DeviceInput { cores: 5, memory: 16, refresh: 120.0, gpu_tier: 2, ..DeviceInput::default() });
        assert_eq!(few.tier, Tier::Balanced);
        // And 100 Hz is not a step at all: it buckets to 90, which sits under
        // every fast-panel arm and lands on the desktop default.
        assert_eq!(bucket_refresh(100.0), 90.0);
        let ninety = device_profile(DeviceInput { cores: 8, memory: 16, refresh: 90.0, gpu_tier: 2, ..DeviceInput::default() });
        assert_eq!(ninety.tier, Tier::High, "a 90 Hz desktop is the safe default, not a demotion");
    }

    #[test]
    fn the_ladder_never_goes_below_native_resolution() {
        // The zero-downscale policy in one assertion: every tier renders at
        // 1.0 or above, and what a weak device gives up is the effects row.
        for profile in PROFILES {
            assert!(profile.scale >= 1.0, "{} scales below native", profile.tier.id());
        }
        let low = profile_for_tier(Tier::Low);
        assert!(!low.shadows && !low.bloom && low.draw < 1.0, "low gives up effects, not pixels");
    }

    #[test]
    fn a_panel_buckets_to_its_own_rate() {
        assert_eq!(bucket_refresh(165.0), 165.0);
        assert_eq!(bucket_refresh(59.9), 60.0);
        assert_eq!(bucket_refresh(143.0), 144.0);
        assert_eq!(bucket_refresh(0.0), 60.0);
        assert_eq!(bucket_refresh(f32::NAN), 60.0);
    }

    #[test]
    fn one_garbage_collection_pause_is_not_a_fifty_hertz_panel() {
        // Ten 6.944 ms frames (144 Hz) and one 300 ms GC pause: the median is
        // the frame, so the panel still reads 144.
        let mut deltas = vec![6.944_f32; 10];
        deltas.push(300.0);
        assert_eq!(refresh_from_deltas(&deltas), 144.0);
        assert_eq!(refresh_from_deltas(&[]), 60.0);
        assert_eq!(refresh_from_deltas(&[f32::NAN, 1.0, 80.0]), 60.0);
    }

    #[test]
    fn the_percentile_is_the_tail_not_the_average() {
        let samples: Vec<f32> = (1..=10).map(|value| value as f32).collect();
        assert_eq!(percentile(&samples, 95.0), 10.0);
        assert_eq!(percentile(&samples, 50.0), 5.0);
        assert_eq!(percentile(&[], 95.0), 0.0);
        assert_eq!(percentile(&samples, f32::NAN), 10.0);
    }

    #[test]
    fn a_stored_scale_survives_a_ladder_edit() {
        assert_eq!(nearest_rung(1.16, &SCALE_LADDER), 1);
        assert_eq!(nearest_rung(1.0, &SCALE_LADDER), 0);
        // A scale from an older, finer ladder lands on the nearest rung
        // rather than crashing or inventing a new one.
        assert_eq!(nearest_rung(1.07, &SCALE_LADDER), 0);
    }

    #[test]
    fn a_build_never_reports_a_tier_above_its_ceiling() {
        let deck = DeviceInput { cores: 16, memory: 32, refresh: 240.0, gpu_tier: 2, ..DeviceInput::default() };
        let profile = profile_for(deck);
        assert!(profile.tier <= CEILING, "a build promised at most {:?}", CEILING);
        // The cap lowers the tier without inventing a new ladder: the profile
        // that comes back is the ceiling's own row, native resolution included.
        assert_eq!(profile, cap_to_ceiling(profile));
        assert!(profile.scale >= 1.0, "a cap is a smaller effects row, not a downscale");
    }

    #[test]
    fn a_tier_id_round_trips_and_an_unknown_one_is_balanced() {
        for tier in Tier::all() {
            assert_eq!(Tier::from_id(tier.id()), tier);
        }
        assert_eq!(Tier::from_id("potato"), Tier::Balanced);
        assert_eq!(Tier::from_id(""), Tier::Balanced);
    }

    #[test]
    fn the_default_reading_is_the_desktop_safe_one() {
        assert_eq!(DeviceInput::default().cores, 4);
        // Four cores, 4 GB, 60 Hz, a discrete-less GPU: Balanced, not Low.
        assert_eq!(device_profile(DeviceInput::default()).tier, Tier::Balanced);
        // ...and the surface a caller uses never exceeds what this build promised.
        assert!(profile_for(DeviceInput::default()).tier <= CEILING);
    }
}