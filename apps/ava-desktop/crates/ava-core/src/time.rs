//! Time as a number, with the one calendar conversion the journals need.
//!
//! No clock crate: the desktop app only needs epoch seconds and a UTC day
//! string (`YYYY-MM-DD`) for the append-only journals. The conversion is the
//! standard civil-from-days integer algorithm, tested at the epoch and at a
//! leap day.

use std::time::{SystemTime, UNIX_EPOCH};

pub fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// Days since 1970-01-01 for a UTC epoch second.
pub fn days_from_epoch(secs: u64) -> i64 {
    (secs / 86_400) as i64
}

/// UTC day as `YYYY-MM-DD` for an epoch second.
pub fn day_string(secs: u64) -> String {
    civil_from_days(days_from_epoch(secs))
}

/// Howard Hinnant's civil-from-days, using Euclidean division so dates before
/// 1970 stay correct too.
pub fn civil_from_days(days: i64) -> String {
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{:04}-{:02}-{:02}", y, m, d)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_epoch_is_a_day() {
        assert_eq!(day_string(0), "1970-01-01");
        assert_eq!(day_string(86_399), "1970-01-01");
        assert_eq!(day_string(86_400), "1970-01-02");
    }

    #[test]
    fn a_leap_day_is_a_day() {
        // 2024-02-29T00:00:00Z is 19782 days after 1970-01-01.
        assert_eq!(day_string(19_782 * 86_400), "2024-02-29");
        assert_eq!(day_string(19_783 * 86_400), "2024-03-01");
        assert_eq!(civil_from_days(-1), "1969-12-31");
    }
}
