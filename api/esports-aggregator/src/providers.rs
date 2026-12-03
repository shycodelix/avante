//! Upstream providers.
//!
//! Every provider is fetched concurrently, with a strict timeout and a small
//! circuit breaker: after three consecutive failures a provider is skipped for a
//! minute instead of being retried on every request. A provider that fails is
//! reported, never fatal — the snapshot simply contains fewer fixtures.

use std::collections::HashMap;
use std::sync::OnceLock;
use std::time::{Duration, Instant};

use reqwest::Client;
use serde::Deserialize;
use serde_json::Value;
use tokio::sync::Mutex;

use crate::model::{Fixture, MapScore, MatchSide, MatchStatus, ProviderReport, StatRow, TeamRef};

const BREAKER_THRESHOLD: u32 = 3;
const BREAKER_COOLDOWN: Duration = Duration::from_secs(60);
const USER_AGENT: &str = "AvanteEsportsAggregator/1.0 (+https://avanteesports.vercel.app)";

const ACCENTS: [&str; 6] = [
    "#2f4bff", "#e4553d", "#f07a1a", "#35c48a", "#a463f2", "#4f9ad6",
];

#[derive(Default)]
struct Breaker {
    failures: u32,
    open_until: Option<Instant>,
}

static BREAKERS: OnceLock<Mutex<HashMap<String, Breaker>>> = OnceLock::new();

fn breakers() -> &'static Mutex<HashMap<String, Breaker>> {
    BREAKERS.get_or_init(|| Mutex::new(HashMap::new()))
}

async fn breaker_allows(provider: &str) -> bool {
    let mut guards = breakers().lock().await;
    match guards.get(provider).and_then(|state| state.open_until) {
        Some(until) if Instant::now() < until => false,
        Some(_) => {
            if let Some(state) = guards.get_mut(provider) {
                state.open_until = None;
                state.failures = 0;
            }
            true
        }
        None => true,
    }
}

async fn breaker_record(provider: &str, success: bool) {
    let mut guards = breakers().lock().await;
    let state = guards.entry(provider.to_string()).or_default();
    if success {
        state.failures = 0;
        state.open_until = None;
        return;
    }
    state.failures += 1;
    if state.failures >= BREAKER_THRESHOLD {
        state.open_until = Some(Instant::now() + BREAKER_COOLDOWN);
    }
}

/// Deterministic accent so a club keeps the same tint between cold starts.
pub fn accent_for(id: &str) -> String {
    let mut hash: u32 = 0;
    for byte in id.as_bytes() {
        hash = hash.wrapping_mul(31).wrapping_add(u32::from(*byte));
    }
    ACCENTS[(hash as usize) % ACCENTS.len()].to_string()
}

fn short_name(name: &str, acronym: Option<&str>) -> String {
    if let Some(value) = acronym.filter(|value| !value.trim().is_empty()) {
        return value.trim().to_uppercase().chars().take(4).collect();
    }
    name.split_whitespace()
        .take(2)
        .filter_map(|word| word.chars().next())
        .collect::<String>()
        .to_uppercase()
}

/// Circuit region from the league/series/tournament text, never from the clubs.
pub fn classify_region(haystack: &str) -> &'static str {
    let value = haystack.to_lowercase();
    if value.contains("pacific") || value.contains("apac") || value.contains("sea") {
        return "pacific";
    }
    if value.contains("emea") || value.contains("europe") {
        return "emea";
    }
    if value.contains("china") || value.contains("challengers cn") {
        return "china";
    }
    if value.contains("americas") || value.contains("north america") || value.contains("brazil") {
        return "americas";
    }
    if value.contains("korea") || value.contains("japan") {
        return "pacific";
    }
    "global"
}

fn site_title(slug: &str) -> Option<&'static str> {
    match slug {
        "valorant" => Some("valorant"),
        "league-of-legends" => Some("league-of-legends"),
        "counter-strike" | "csgo" | "cs2" | "cs-go" => Some("cs2"),
        "rocket-league" => Some("rocket-league"),
        "dota-2" => Some("dota-2"),
        "tekken-8" | "tekken" => Some("tekken-8"),
        _ => None,
    }
}

fn best_of(games: Option<i64>) -> u8 {
    match games {
        Some(1) => 1,
        Some(5) => 5,
        Some(7) => 7,
        _ => 3,
    }
}

pub struct Fetched {
    pub value: Value,
}

pub struct Providers {
    client: Client,
    pub pandascore_token: Option<String>,
    pub pandascore_base: String,
    pub opendota_base: String,
}

impl Providers {
    pub fn new(timeout: Duration) -> Self {
        let client = Client::builder()
            .user_agent(USER_AGENT)
            .gzip(true)
            .timeout(timeout)
            .build()
            .unwrap_or_default();

        Self {
            client,
            pandascore_token: std::env::var("PANDASCORE_TOKEN")
                .ok()
                .filter(|value| !value.trim().is_empty()),
            pandascore_base: std::env::var("PANDASCORE_BASE")
                .unwrap_or_else(|_| "https://api.pandascore.co".to_string()),
            opendota_base: std::env::var("OPENDOTA_BASE")
                .unwrap_or_else(|_| "https://api.opendota.com".to_string()),
        }
    }

    async fn get_json(
        &self,
        provider: &str,
        url: &str,
        bearer: Option<&str>,
    ) -> Result<Fetched, String> {
        if !breaker_allows(provider).await {
            return Err("circuit open after repeated failures".to_string());
        }

        let mut request = self.client.get(url).header("accept", "application/json");
        if let Some(token) = bearer {
            request = request.bearer_auth(token);
        }

        let result = request.send().await;

        match result {
            Ok(response) if response.status().is_success() => {
                match response.json::<Value>().await {
                    Ok(value) => {
                        breaker_record(provider, true).await;
                        Ok(Fetched { value })
                    }
                    Err(error) => {
                        breaker_record(provider, false).await;
                        Err(format!("invalid JSON: {error}"))
                    }
                }
            }
            Ok(response) => {
                let status = response.status().as_u16();
                // A 4xx other than 429 is a request-shape problem, not an outage:
                // record it but do not trip the breaker on it.
                if status == 429 || status >= 500 {
                    breaker_record(provider, false).await;
                }
                Err(format!("HTTP {status}"))
            }
            Err(error) => {
                breaker_record(provider, false).await;
                Err(error.to_string())
            }
        }
    }

    /// PandaScore fixtures (running + upcoming) and their clubs.
    pub async fn pandascore(&self) -> (Vec<Fixture>, Vec<TeamRef>, ProviderReport) {
        let started = Instant::now();
        let Some(token) = self.pandascore_token.as_deref() else {
            return (
                vec![],
                vec![],
                ProviderReport {
                    id: "pandascore".into(),
                    ok: true,
                    latency_ms: 0,
                    items: 0,
                    error: Some("PANDASCORE_TOKEN not set".into()),
                    skipped: true,
                },
            );
        };

        let running_url = format!("{}/matches/running", self.pandascore_base);
        let upcoming_url = format!("{}/matches/upcoming?per_page=100", self.pandascore_base);

        let (running, upcoming) = tokio::join!(
            self.get_json("pandascore", &running_url, Some(token)),
            self.get_json("pandascore", &upcoming_url, Some(token)),
        );

        let mut fixtures = Vec::new();
        let mut teams = Vec::new();
        let mut errors = Vec::new();

        for result in [running, upcoming] {
            match result {
                Ok(fetched) => {
                    let list = fetched.value.as_array().cloned().unwrap_or_default();
                    for entry in list {
                        if let Some((fixture, fixture_teams)) = map_pandascore(&entry) {
                            fixtures.push(fixture);
                            teams.extend(fixture_teams);
                        }
                    }
                }
                Err(error) => errors.push(error),
            }
        }

        let report = ProviderReport {
            id: "pandascore".into(),
            ok: errors.is_empty(),
            latency_ms: started.elapsed().as_millis() as u64,
            items: fixtures.len(),
            error: if errors.is_empty() {
                None
            } else {
                Some(errors.join("; "))
            },
            skipped: false,
        };

        (fixtures, teams, report)
    }

    /// OpenDota pro matches, teams and leagues.
    pub async fn opendota(&self) -> (Vec<Fixture>, Vec<TeamRef>, Vec<StatRow>, ProviderReport) {
        let started = Instant::now();
        let base = &self.opendota_base;

        let matches_url = format!("{base}/api/proMatches");
        let teams_url = format!("{base}/api/teams");
        let leagues_url = format!("{base}/api/leagues");

        let (matches, teams, _leagues) = tokio::join!(
            self.get_json("opendota", &matches_url, None),
            self.get_json("opendota", &teams_url, None),
            self.get_json("opendota", &leagues_url, None),
        );

        let mut fixtures = Vec::new();
        let mut team_refs: Vec<TeamRef> = Vec::new();
        let mut stats: Vec<StatRow> = Vec::new();
        let mut errors = Vec::new();

        match matches {
            Ok(fetched) => {
                for entry in fetched.value.as_array().cloned().unwrap_or_default() {
                    if let Some((fixture, pairs)) = map_opendota_match(&entry) {
                        for (id, name) in pairs {
                            team_refs.push(TeamRef {
                                short: short_name(&name, None),
                                accent: accent_for(&id),
                                id,
                                name,
                                title_id: "dota-2".into(),
                                region: "global".into(),
                            });
                        }
                        fixtures.push(fixture);
                    }
                }
            }
            Err(error) => errors.push(format!("proMatches: {error}")),
        }

        match teams {
            Ok(fetched) => {
                for entry in fetched.value.as_array().cloned().unwrap_or_default() {
                    let Ok(row) = serde_json::from_value::<OdTeam>(entry) else {
                        continue;
                    };
                    let Some(id) = row.team_id else { continue };
                    let Some(name) = row.name.clone().filter(|value| !value.trim().is_empty())
                    else {
                        continue;
                    };
                    let team_id = format!("od-team-{id}");
                    let wins = row.wins.unwrap_or(0).max(0) as u32;
                    let losses = row.losses.unwrap_or(0).max(0) as u32;
                    let played = wins + losses;

                    team_refs.push(TeamRef {
                        id: team_id.clone(),
                        short: short_name(&name, row.tag.as_deref()),
                        accent: accent_for(&team_id),
                        name: name.clone(),
                        title_id: "dota-2".into(),
                        region: "global".into(),
                    });

                    if played == 0 {
                        continue;
                    }

                    stats.push(StatRow {
                        team_id,
                        team_name: name,
                        title_id: "dota-2".into(),
                        played,
                        wins,
                        losses,
                        win_rate: f64::from(wins) / f64::from(played),
                        map_diff: 0,
                        // Provider rating is a real upstream number; when absent the
                        // row keeps the neutral seed instead of an invented value.
                        power: row.rating.unwrap_or(1500.0).round() as i32,
                        form: vec![],
                    });
                }
            }
            Err(error) => errors.push(format!("teams: {error}")),
        }

        let report = ProviderReport {
            id: "opendota".into(),
            ok: errors.is_empty(),
            latency_ms: started.elapsed().as_millis() as u64,
            items: fixtures.len() + stats.len(),
            error: if errors.is_empty() {
                None
            } else {
                Some(errors.join("; "))
            },
            skipped: false,
        };

        (fixtures, team_refs, stats, report)
    }
}

// ── PandaScore ──────────────────────────────────────────────────────────────

#[derive(Debug, Default, Deserialize)]
struct PsMatch {
    #[serde(default)]
    id: Option<i64>,
    #[serde(default)]
    status: Option<String>,
    #[serde(default)]
    begin_at: Option<String>,
    #[serde(default)]
    scheduled_at: Option<String>,
    #[serde(default)]
    number_of_games: Option<i64>,
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    opponents: Vec<PsOpponent>,
    #[serde(default)]
    results: Vec<PsResult>,
    #[serde(default)]
    videogame: Option<PsGame>,
    #[serde(default)]
    league: Option<PsNamed>,
    #[serde(default)]
    serie: Option<PsNamed>,
    #[serde(default)]
    tournament: Option<PsNamed>,
    #[serde(default)]
    streams_list: Vec<PsStream>,
    #[serde(default)]
    venue: Option<PsNamed>,
    #[serde(default)]
    maps: Vec<PsMap>,
}

#[derive(Debug, Default, Deserialize)]
struct PsOpponent {
    #[serde(default)]
    opponent: Option<PsTeam>,
}

#[derive(Debug, Default, Deserialize)]
struct PsTeam {
    #[serde(default)]
    id: Option<i64>,
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    acronym: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
struct PsResult {
    #[serde(default)]
    team_id: Option<i64>,
    #[serde(default)]
    score: Option<i32>,
}

#[derive(Debug, Default, Deserialize)]
struct PsGame {
    #[serde(default)]
    slug: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
struct PsNamed {
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    full_name: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
struct PsStream {
    #[serde(default)]
    raw_url: Option<String>,
}

#[derive(Debug, Default, Deserialize)]
struct PsMap {
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    results: Vec<PsResult>,
}

fn ps_score(results: &[PsResult], team_id: i64) -> Option<i32> {
    results
        .iter()
        .find(|entry| entry.team_id == Some(team_id))
        .and_then(|entry| entry.score)
}

fn map_pandascore(raw: &Value) -> Option<(Fixture, Vec<TeamRef>)> {
    let info: PsMatch = serde_json::from_value(raw.clone()).ok()?;

    let id = info.id?;
    let title_id = site_title(info.videogame.as_ref()?.slug.as_deref()?)?;
    let status = match info.status.as_deref()? {
        "running" => MatchStatus::Live,
        "not_started" => MatchStatus::Upcoming,
        "finished" => MatchStatus::Completed,
        _ => return None,
    };

    let starts_at = info
        .begin_at
        .or(info.scheduled_at)
        .filter(|value| !value.trim().is_empty())?;

    if info.opponents.len() < 2 {
        return None;
    }

    let mut teams = Vec::new();
    let mut sides = Vec::new();

    for entry in info.opponents.iter().take(2) {
        let team = entry.opponent.as_ref()?;
        let team_id = team.id?;
        let name = team.name.clone().filter(|value| !value.trim().is_empty())?;
        let site_id = format!("ps-{team_id}");

        teams.push(TeamRef {
            short: short_name(&name, team.acronym.as_deref()),
            accent: accent_for(&site_id),
            id: site_id.clone(),
            name,
            title_id: title_id.to_string(),
            region: classify_region(
                &info
                    .league
                    .as_ref()
                    .and_then(|l| l.name.clone())
                    .unwrap_or_default(),
            )
            .to_string(),
        });
        sides.push((site_id, team_id));
    }

    let league_name = info
        .league
        .as_ref()
        .and_then(|league| league.name.clone())
        .unwrap_or_else(|| "Circuit".to_string());
    let tournament_name = info
        .serie
        .as_ref()
        .and_then(|serie| serie.full_name.clone().or_else(|| serie.name.clone()))
        .or_else(|| {
            info.tournament
                .as_ref()
                .and_then(|event| event.name.clone())
        })
        .unwrap_or_else(|| "Fixture".to_string());

    let (home_id, home_panda) = sides.first()?.clone();
    let (away_id, away_panda) = sides.get(1)?.clone();

    let maps: Vec<MapScore> = info
        .maps
        .iter()
        .filter_map(|map| {
            let name = map.name.clone().filter(|value| !value.trim().is_empty())?;
            Some(MapScore {
                name,
                score_a: ps_score(&map.results, home_panda).unwrap_or(0),
                score_b: ps_score(&map.results, away_panda).unwrap_or(0),
            })
        })
        .collect();

    let region = classify_region(&format!("{league_name} {tournament_name}"));

    let fixture = Fixture {
        id: format!("ps-match-{id}"),
        title_id: title_id.to_string(),
        league_id: format!("ps-league-{}", league_name.to_lowercase().replace(' ', "-")),
        tournament: tournament_name,
        stage: info
            .tournament
            .as_ref()
            .and_then(|event| event.name.clone())
            .or(info.name.clone())
            .unwrap_or_default(),
        status,
        starts_at,
        best_of: best_of(info.number_of_games),
        home: MatchSide {
            team_id: home_id,
            score: if status == MatchStatus::Upcoming {
                None
            } else {
                ps_score(&info.results, home_panda)
            },
        },
        away: MatchSide {
            team_id: away_id,
            score: if status == MatchStatus::Upcoming {
                None
            } else {
                ps_score(&info.results, away_panda)
            },
        },
        stream: info
            .streams_list
            .iter()
            .find_map(|entry| entry.raw_url.clone()),
        venue: info.venue.and_then(|venue| venue.name),
        region: region.to_string(),
        maps,
        sources: vec!["pandascore".into()],
    };

    Some((fixture, teams))
}

// ── OpenDota ────────────────────────────────────────────────────────────────

#[derive(Debug, Default, Deserialize)]
struct OdTeam {
    #[serde(default)]
    team_id: Option<i64>,
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    tag: Option<String>,
    #[serde(default)]
    rating: Option<f64>,
    #[serde(default)]
    wins: Option<i64>,
    #[serde(default)]
    losses: Option<i64>,
}

fn team_slug(name: &str) -> String {
    let slug: String = name
        .to_lowercase()
        .chars()
        .map(|character| {
            if character.is_ascii_alphanumeric() {
                character
            } else {
                '-'
            }
        })
        .collect();
    slug.split('-')
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-")
}

fn map_opendota_match(raw: &Value) -> Option<(Fixture, Vec<(String, String)>)> {
    let id = raw.get("match_id")?.as_i64()?;
    let starts_at = raw.get("start_time")?.as_i64().and_then(chrono_from_unix)?;

    let radiant = raw.get("radiant_name")?.as_str()?.trim().to_string();
    let dire = raw.get("dire_name")?.as_str()?.trim().to_string();
    if radiant.is_empty() || dire.is_empty() {
        return None;
    }

    let radiant_win = raw.get("radiant_win").and_then(Value::as_bool);
    let status = if radiant_win.is_some() {
        MatchStatus::Completed
    } else {
        MatchStatus::Live
    };

    let league_name = raw
        .get("league_name")
        .and_then(Value::as_str)
        .filter(|value| !value.trim().is_empty())
        .unwrap_or("Dota 2 pro circuit")
        .to_string();
    let league_id = raw
        .get("leagueid")
        .and_then(Value::as_i64)
        .map(|value| format!("od-league-{value}"))
        .unwrap_or_else(|| format!("od-league-{}", team_slug(&league_name)));

    let radiant_id = format!("od-team-{}", team_slug(&radiant));
    let dire_id = format!("od-team-{}", team_slug(&dire));

    let score_a = raw
        .get("radiant_score")
        .and_then(Value::as_i64)
        .map(|value| value as i32);
    let score_b = raw
        .get("dire_score")
        .and_then(Value::as_i64)
        .map(|value| value as i32);

    let series = raw.get("series_id").and_then(Value::as_i64);
    // `/proMatches` returns individual games, so a game-level 1–0 is the real
    // result. It is not a series score: `best_of` is 1 for the same reason.
    let home_score = radiant_win.map(|won| if won { 1 } else { 0 });
    let away_score = radiant_win.map(|won| if won { 0 } else { 1 });

    let fixture = Fixture {
        id: format!("od-match-{id}"),
        title_id: "dota-2".into(),
        league_id,
        tournament: league_name.clone(),
        stage: series
            .map(|value| format!("Series {value}"))
            .unwrap_or_default(),
        status,
        starts_at,
        best_of: 1,
        home: MatchSide {
            team_id: radiant_id.clone(),
            score: home_score,
        },
        away: MatchSide {
            team_id: dire_id.clone(),
            score: away_score,
        },
        stream: None,
        venue: None,
        region: classify_region(&league_name).to_string(),
        maps: vec![MapScore {
            name: "Game 1".into(),
            score_a: score_a.unwrap_or(0),
            score_b: score_b.unwrap_or(0),
        }],
        sources: vec!["opendota".into()],
    };

    Some((fixture, vec![(radiant_id, radiant), (dire_id, dire)]))
}

/// ISO-8601 UTC from a unix timestamp, without pulling in a date crate.
pub fn chrono_from_unix(seconds: i64) -> Option<String> {
    let days = seconds.div_euclid(86_400);
    let rem = seconds.rem_euclid(86_400);
    let (year, month, day) = civil_from_days(days);
    if !(1970..=9999).contains(&year) {
        return None;
    }
    Some(format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}Z",
        rem / 3_600,
        (rem % 3_600) / 60,
        rem % 60
    ))
}

/// Howard Hinnant's days-from-civil inverse.
fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let mut year = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let month = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    if month <= 2 {
        year += 1;
    }
    (year, month, day)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unix_seconds_render_as_iso_utc() {
        assert_eq!(chrono_from_unix(0).as_deref(), Some("1970-01-01T00:00:00Z"));
        assert_eq!(
            chrono_from_unix(1_704_067_200).as_deref(),
            Some("2024-01-01T00:00:00Z")
        );
    }

    #[test]
    fn region_comes_from_the_circuit_name() {
        assert_eq!(classify_region("VCT 2026 Pacific"), "pacific");
        assert_eq!(classify_region("Challengers EMEA"), "emea");
        assert_eq!(classify_region("VCT Americas"), "americas");
        assert_eq!(classify_region("VCT China"), "china");
        assert_eq!(classify_region("The International"), "global");
    }

    #[test]
    fn a_single_game_is_reported_as_a_bo1_result() {
        let raw = serde_json::json!({
            "match_id": 9116529506i64,
            "start_time": 1_704_067_200i64,
            "radiant_name": "Aurora Gaming",
            "dire_name": "Huligani",
            "league_name": "DreamLeague Season 30",
            "leagueid": 20635,
            "radiant_win": true,
            "radiant_score": 31,
            "dire_score": 12
        });

        let (fixture, teams) = map_opendota_match(&raw).expect("sample maps");
        assert_eq!(fixture.best_of, 1);
        assert_eq!(fixture.status, MatchStatus::Completed);
        assert_eq!(fixture.home.score, Some(1));
        assert_eq!(fixture.away.score, Some(0));
        assert_eq!(teams.len(), 2);
    }

    #[test]
    fn an_unfinished_game_stays_live_and_scoreless() {
        let raw = serde_json::json!({
            "match_id": 1i64,
            "start_time": 1_704_067_200i64,
            "radiant_name": "A",
            "dire_name": "B",
            "radiant_win": null
        });

        let (fixture, _) = map_opendota_match(&raw).expect("sample maps");
        assert_eq!(fixture.status, MatchStatus::Live);
        assert_eq!(fixture.home.score, None);
    }

    #[test]
    fn unknown_series_lengths_fall_back_to_three() {
        assert_eq!(best_of(Some(1)), 1);
        assert_eq!(best_of(Some(4)), 3);
        assert_eq!(best_of(None), 3);
    }
}
