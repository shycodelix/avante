//! Sensitivity, in centimetres — the Rust home of `sensitivity.js`.
//!
//! The engine's converter used to live in a React component, then in the
//! site's vendored fork of this crate. This module is the canonical copy both
//! mirror: the same formula, the same reference feel, and the same promise that
//! a conversion preserves the distance a hand travels rather than the number a
//! game prints.
//!
//! Native tests drive it without a browser, which is the reason it is here at
//! all — a converter whose maths only exists in a component cannot be checked.

/// How many centimetres one inch is. The 360° formula is otherwise imperial.
pub const CM_PER_INCH: f32 = 2.54;

/// One full turn.
pub const TURN_DEGREES: f32 = 360.0;

/// The DPI every shipped preset is stated at.
pub const PRESET_DPI: f32 = 1600.0;

/// The feel the presets represent: 21.38 cm for one full turn.
pub const REFERENCE_CM360: f32 = 21.38;

/// One game's yaw: degrees of camera rotation per mouse count.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Yaw {
    pub id: &'static str,
    pub degrees: f32,
}

/// The yaw table, matching the JavaScript catalogue. Kept short on purpose: the
/// engine only needs the games it converts into, and every value here is used
/// by a test.
pub const YAWS: [Yaw; 6] = [
    Yaw { id: "valorant", degrees: 0.07 },
    Yaw { id: "cs2", degrees: 0.022 },
    Yaw { id: "roblox", degrees: 0.28437 },
    Yaw { id: "pubg", degrees: 0.0006854 },
    Yaw { id: "tarkov", degrees: 0.088 },
    Yaw { id: "avante", degrees: 0.022 },
];

/// The yaw for a game id, or `None` when the id is not in the table.
pub fn yaw_for(id: &str) -> Option<f32> {
    YAWS.iter().find(|entry| entry.id == id).map(|entry| entry.degrees)
}

/// A number that can describe a turn: finite, and greater than zero. `NaN` and
/// an infinity are rejected here so a caller never formats `NaN cm`.
fn usable(value: f32) -> bool {
    value.is_finite() && value > 0.0
}

/// Centimetres of mouse travel for one full turn.
///
/// Returns `None` for inputs that cannot describe a turn (zero or negative DPI,
/// sensitivity or yaw, plus the non-finite numbers that round to those), so a
/// caller never formats `inf`.
pub fn cm_per_360(dpi: f32, sens: f32, yaw: f32) -> Option<f32> {
    if !(usable(dpi) && usable(sens) && usable(yaw)) {
        return None;
    }
    Some((TURN_DEGREES * CM_PER_INCH) / (dpi * sens * yaw))
}

/// Inches for one full turn.
pub fn in_per_360(dpi: f32, sens: f32, yaw: f32) -> Option<f32> {
    cm_per_360(dpi, sens, yaw).map(|cm| cm / CM_PER_INCH)
}

/// Effective DPI — the number two players actually compare.
pub fn edpi(dpi: f32, sens: f32) -> Option<f32> {
    if !(usable(dpi) && usable(sens)) {
        return None;
    }
    Some(dpi * sens)
}

/// The same turn expressed in another game's units.
///
/// `target = source × (sourceYaw / targetYaw) × (sourceDpi / targetDpi)`
pub fn convert_sensitivity(source_sens: f32, source_yaw: f32, target_yaw: f32, source_dpi: f32, target_dpi: f32) -> Option<f32> {
    if !(usable(source_sens) && usable(source_yaw) && usable(target_yaw) && usable(source_dpi) && usable(target_dpi)) {
        return None;
    }
    Some(source_sens * (source_yaw / target_yaw) * (source_dpi / target_dpi))
}

/// A look multiplier where 1.0 is the reference feel. Clamped so a pathological
/// DPI cannot turn the camera once per pixel.
pub fn look_gain(dpi: f32, sens: f32, yaw: f32) -> f32 {
    match cm_per_360(dpi, sens, yaw) {
        Some(cm) if cm > 0.0 => (REFERENCE_CM360 / cm).clamp(0.2, 4.0),
        _ => 1.0,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: f32, b: f32, tolerance: f32) -> bool {
        (a - b).abs() <= tolerance
    }

    #[test]
    fn the_valorant_preset_is_the_reference_turn() {
        let cm = cm_per_360(PRESET_DPI, 0.382, 0.07).unwrap();
        assert!(close(cm, REFERENCE_CM360, 0.02), "expected ~21.38 cm, got {cm}");
    }

    #[test]
    fn every_shipped_preset_lands_on_the_same_turn() {
        // VALORANT 0.382, CS2 1.2145892, Roblox 0.094, PUBG 39 — all at 1600 DPI.
        let presets = [
            (0.382_f32, 0.07_f32),
            (1.214_589_2_f32, 0.022),
            (0.094, 0.28437),
            (39.0, 0.0006854),
        ];
        for (sens, yaw) in presets {
            let cm = cm_per_360(PRESET_DPI, sens, yaw).unwrap();
            assert!(close(cm, REFERENCE_CM360, 0.05), "sens {sens} yaw {yaw} gave {cm}");
        }
    }

    #[test]
    fn a_conversion_preserves_the_turn() {
        let cs2 = convert_sensitivity(0.382, 0.07, 0.022, 1600.0, 1600.0).unwrap();
        // 0.382 × 0.07 / 0.022 = 1.21545; the brief's 1.2145892 is the same
        // turn rounded from a slightly different reference, so the test asserts
        // the turn, not the rounded print.
        assert!(close(cs2, 1.215_454_5, 0.0005), "got {cs2}");
        let back = convert_sensitivity(cs2, 0.022, 0.07, 1600.0, 1600.0).unwrap();
        assert!(close(back, 0.382, 0.0005));
    }

    #[test]
    fn a_dpi_change_is_folded_into_the_number() {
        // Half the DPI needs half the sensitivity to keep the same turn.
        let half = convert_sensitivity(1.0, 0.022, 0.022, 1600.0, 800.0).unwrap();
        assert!(close(half, 2.0, 1e-5), "got {half}");
    }

    #[test]
    fn impossible_inputs_are_none_rather_than_infinity() {
        assert_eq!(cm_per_360(0.0, 1.0, 0.022), None);
        assert_eq!(cm_per_360(1600.0, 0.0, 0.022), None);
        assert_eq!(cm_per_360(1600.0, 1.0, 0.0), None);
        assert_eq!(edpi(0.0, 1.0), None);
        assert_eq!(convert_sensitivity(1.0, 0.022, 0.0, 1600.0, 1600.0), None);
        assert_eq!(yaw_for("nope"), None);
    }

    #[test]
    fn a_number_that_is_not_finite_is_not_a_turn() {
        // `<= 0.0` would let `NaN` through and print it as centimetres.
        assert_eq!(cm_per_360(f32::NAN, 1.0, 0.022), None);
        assert_eq!(cm_per_360(f32::INFINITY, 1.0, 0.022), None);
        assert_eq!(edpi(f32::NAN, 1.0), None);
        assert_eq!(convert_sensitivity(f32::NAN, 0.022, 0.07, 1600.0, 1600.0), None);
    }

    #[test]
    fn edpi_is_the_product_and_inches_follow_centimetres() {
        assert_eq!(edpi(1600.0, 0.382), Some(611.2));
        let inches = in_per_360(PRESET_DPI, 0.382, 0.07).unwrap();
        assert!(close(inches, REFERENCE_CM360 / CM_PER_INCH, 0.02));
    }

    #[test]
    fn the_reference_feel_has_unit_gain() {
        assert!(close(look_gain(PRESET_DPI, 0.382, 0.07), 1.0, 0.01));
        // A very fast setup is clamped instead of spinning the camera.
        assert!(look_gain(32000.0, 3.0, 0.088) <= 4.0);
    }

    #[test]
    fn the_yaw_table_covers_the_presets_the_tools_ship() {
        // The five presets a visitor can pick, plus the engine's own yaw, and
        // every one is a positive finite number of degrees per count.
        for id in ["valorant", "cs2", "roblox", "pubg", "tarkov", "avante"] {
            let yaw = yaw_for(id).unwrap_or_else(|| panic!("{id} is missing from the table"));
            assert!(usable(yaw), "{id} has an unusable yaw: {yaw}");
        }
    }
}