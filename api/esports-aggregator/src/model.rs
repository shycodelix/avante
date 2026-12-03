//! Wire model for the aggregation snapshot.
//!
//! The field names are camelCase on purpose: this payload is consumed directly by
//! the Next.js layer, so the Rust side owns the normalisation and the TypeScript
//! side only validates it. Nothing here is synthesised — a field with no upstream
//! value is `None` and is omitted from the JSON rather than filled with a guess.

use serde::{Deserialize, Serialize};

/// A club, as the site's domain expects it (see `src/lib/types.ts`).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TeamRef {
    pub id: String,
    pub name: String,
    pub short: String,
    pub title_id: String,
    pub region: String,
    pub accent: String,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum MatchStatus {
    Live,
    Upcoming,
    Completed,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MatchSide {
    pub team_id: String,
    /// `None` until the series has started; never coerced to zero.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub score: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MapScore {
    pub name: String,
    pub score_a: i32,
    pub score_b: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Fixture {
    pub id: String,
    pub title_id: String,
    pub league_id: String,
    pub tournament: String,
    pub stage: String,
    pub status: MatchStatus,
    pub starts_at: String,
    pub best_of: u8,
    pub home: MatchSide,
    pub away: MatchSide,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub stream: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub venue: Option<String>,
    /// Broadcast region inferred from the circuit name, never from the clubs.
    pub region: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub maps: Vec<MapScore>,
    /// Which provider(s) reported this fixture; a merged row lists all of them.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub sources: Vec<String>,
}

/// One row of a computed table. Every number is derived from the fixtures in the
/// snapshot window, which is why the UI says so instead of calling it an official
/// circuit table.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct StandingRow {
    pub team_id: String,
    pub played: u32,
    pub wins: u32,
    pub losses: u32,
    pub map_diff: i32,
    pub points: u32,
    pub form: Vec<String>,
    /// Rating seeded at 1500 and updated per completed series (K = 32).
    pub power: i32,
    /// `direct_invite`, `clinched`, `contention`, `eliminated` or `unrated`.
    pub berth: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Circuit {
    pub id: String,
    pub name: String,
    pub region: String,
    pub title_id: String,
    pub rows: Vec<StandingRow>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct StatRow {
    pub team_id: String,
    pub team_name: String,
    pub title_id: String,
    pub played: u32,
    pub wins: u32,
    pub losses: u32,
    pub win_rate: f64,
    pub map_diff: i32,
    pub power: i32,
    pub form: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ProviderReport {
    pub id: String,
    pub ok: bool,
    pub latency_ms: u64,
    pub items: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    /// True when the call was skipped because the circuit breaker is open.
    #[serde(default)]
    pub skipped: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub generated_at: String,
    pub providers: Vec<ProviderReport>,
    pub teams: Vec<TeamRef>,
    pub fixtures: Vec<Fixture>,
    pub live: Vec<String>,
    pub standings: Vec<Circuit>,
    pub stats: Vec<StatRow>,
    /// True when every provider answered or was simply unconfigured.
    pub complete: bool,
}

impl Snapshot {
    pub fn counts(&self) -> (usize, usize, usize) {
        (self.fixtures.len(), self.stats.len(), self.live.len())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unstarted_series_omits_its_score() {
        let fixture = Fixture {
            id: "ps-match-1".into(),
            title_id: "valorant".into(),
            league_id: "ps-league-vct".into(),
            tournament: "VCT".into(),
            stage: "Group".into(),
            status: MatchStatus::Upcoming,
            starts_at: "2026-12-04T10:00:00Z".into(),
            best_of: 3,
            home: MatchSide {
                team_id: "ps-1".into(),
                score: None,
            },
            away: MatchSide {
                team_id: "ps-2".into(),
                score: None,
            },
            stream: None,
            venue: None,
            region: "pacific".into(),
            maps: vec![],
            sources: vec!["pandascore".into()],
        };

        let json = serde_json::to_string(&fixture).expect("fixture serialises");
        assert!(!json.contains("\"score\""));
        assert!(json.contains("\"startsAt\""));
    }
}
