//! The Desktop OS tokens, as Rust constants.
//!
//! Values are the same ones in `packages/avante-engine/src/design/tokens.js`
//! and `DESIGN.md`: warm paper, dark ink, one mint signal, a 4 px grid, type
//! sizes 10…52 px, radii 0/4/8/12/18/999 and the four durations / four curves
//! / three staggers. Motion has no off switch: this pass keeps it on
//! everywhere, as Andy's rule says.

pub const N0: [u8; 3] = [255, 255, 255];
pub const N50: [u8; 3] = [247, 245, 239];
pub const N100: [u8; 3] = [239, 236, 226];
pub const N200: [u8; 3] = [222, 217, 204];
pub const N300: [u8; 3] = [189, 183, 168];
pub const N400: [u8; 3] = [143, 137, 121];
pub const N500: [u8; 3] = [106, 101, 88];
pub const N600: [u8; 3] = [75, 71, 61];
pub const N700: [u8; 3] = [51, 48, 42];
pub const N800: [u8; 3] = [32, 30, 26];
pub const N850: [u8; 3] = [23, 22, 19];
pub const N900: [u8; 3] = [17, 17, 16];
pub const N950: [u8; 3] = [10, 10, 9];

pub const MINT200: [u8; 3] = [201, 251, 232];
pub const MINT400: [u8; 3] = [124, 240, 192];
pub const MINT500: [u8; 3] = [62, 214, 160];
pub const MINT700: [u8; 3] = [18, 131, 106];
pub const AMBER400: [u8; 3] = [255, 199, 92];
pub const RED400: [u8; 3] = [255, 107, 94];

pub const PAPER: [u8; 3] = N900;
pub const PAPER_RAISED: [u8; 3] = N850;
pub const PAPER_SUNK: [u8; 3] = N950;
pub const INK: [u8; 3] = N50;
pub const INK_DIM: [u8; 3] = N300;
pub const INK_FAINT: [u8; 3] = N500;
pub const LINE: [u8; 3] = N700;
pub const LINE_STRONG: [u8; 3] = N600;
pub const SIGNAL: [u8; 3] = MINT400;
pub const SIGNAL_INK: [u8; 3] = [6, 32, 24];
pub const WARN: [u8; 3] = AMBER400;
pub const DANGER: [u8; 3] = RED400;

pub const SPACE: [f32; 13] = [0.0, 4.0, 8.0, 12.0, 16.0, 20.0, 24.0, 32.0, 40.0, 48.0, 64.0, 80.0, 96.0];
pub const RADIUS: [u8; 6] = [0, 4, 8, 12, 18, 255];

pub const DUR_FAST: f32 = 0.12;
pub const DUR_BASE: f32 = 0.18;
pub const DUR_SLOW: f32 = 0.32;
pub const DUR_SETTLE: f32 = 0.42;

pub const STAGGER_TIGHT: f32 = 0.024;
pub const STAGGER_BASE: f32 = 0.040;
pub const STAGGER_LOOSE: f32 = 0.072;

/// Motion is always on. There is no reduced-motion branch in this app.
pub fn motion_enabled() -> bool {
    true
}

/// The label font family name used by the egui app.
pub const FAMILY_LABEL: &str = "Silkscreen";
/// The ui/body font family name used by the egui app.
pub const FAMILY_UI: &str = "AvaUI";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_motion_scale_matches_the_design_tokens_and_is_never_off() {
        assert_eq!((DUR_FAST, DUR_BASE, DUR_SLOW, DUR_SETTLE), (0.12, 0.18, 0.32, 0.42));
        assert!(DUR_FAST > 0.0 && DUR_BASE > 0.0 && DUR_SLOW > 0.0 && DUR_SETTLE > 0.0);
        assert!(motion_enabled());
        assert!((STAGGER_BASE - 0.040).abs() < 1e-6);
    }

    #[test]
    fn type_spacing_and_radius_are_the_desktop_os_numbers() {
        assert_eq!(SPACE[1], 4.0);
        assert_eq!(SPACE[4], 16.0);
        assert_eq!(RADIUS[2], 8);
        assert_eq!(PAPER, [17, 17, 16]);
        assert_eq!(SIGNAL, [124, 240, 192]);
    }
}
