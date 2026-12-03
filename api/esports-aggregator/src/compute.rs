//! In-process compute.
//!
//! Everything CPU-bound that used to happen in the Node render path lives here:
//! de-duplication across providers, form streaks, map differentials, power
//! ratings and circuit classification. The functions are pure and unit-tested, so
//! an upstream shape change shows up as a failing test rather than a wrong table.

use std::collections::HashMap;

use crate::model::{Circuit, Fixture, MatchStatus, StandingRow, StatRow, TeamRef};

const ELO_SEED: f64 = 1500.0;
const ELO_K: f64 = 32.0;

/// Canonical merge key. Two providers reporting the same series agree on the
/// clubs and start within the same ten-minute bucket.
fn merge_key(fixture: &Fixture) -> String {
    let mut sides = [fixture.home.team_id.as_str(), fixture.away.team_id.as_str()];
    sides.sort_unstable();
    let bucket = fixture.starts_at.chars().take(15).collect::<String>();
    format!("{}|{}|{}|{}", fixture.title_id, sides[0], sides[1], bucket)
}

/// Merges overlapping fixtures, preferring the row that is already live and
/// unioning the provider list so provenance survives the merge.
pub fn dedupe(fixtures: Vec<Fixture>) -> Vec<Fixture> {
    let mut order: Vec<String> = Vec::new();
    let mut merged: HashMap<String, Fixture> = HashMap::new();

    for fixture in fixtures {
        let key = merge_key(&fixture);
        match merged.get_mut(&key) {
            Some(existing) => {
                for source in &fixture.sources {
                    if !existing.sources.contains(source) {
                        existing.sources.push(source.clone());
                    }
                }
                let promotes_live =
                    existing.status != MatchStatus::Live && fixture.status == MatchStatus::Live;
                if promotes_live {
                    // The live row wins the metadata, but both providers must stay
                    // credited: provenance is what makes the merge auditable.
                    let mut sources = existing.sources.clone();
                    for source in &fixture.sources {
                        if !sources.contains(source) {
                            sources.push(source.clone());
                        }
                    }
                    let mut replacement = fixture;
                    replacement.sources = sources;
                    *existing = replacement;
                } else if existing.home.score.is_none() && fixture.home.score.is_some() {
                    existing.home.score = fixture.home.score;
                    existing.away.score = fixture.away.score;
                }
            }
            None => {
                order.push(key.clone());
                merged.insert(key, fixture);
            }
        }
    }

    order
        .into_iter()
        .filter_map(|key| merged.remove(&key))
        .collect()
}

/// Chronological completed fixtures, newest last.
fn completed_sorted(fixtures: &[Fixture]) -> Vec<&Fixture> {
    let mut done: Vec<&Fixture> = fixtures
        .iter()
        .filter(|fixture| fixture.status == MatchStatus::Completed)
        .collect();
    done.sort_by(|a, b| a.starts_at.cmp(&b.starts_at));
    done
}

fn expected_score(rating: f64, opponent: f64) -> f64 {
    1.0 / (1.0 + 10f64.powf((opponent - rating) / 400.0))
}

/// Elo/power rating from completed series (K = 32, seed 1500).
pub fn power_ratings(fixtures: &[Fixture]) -> HashMap<String, i32> {
    let mut ratings: HashMap<String, f64> = HashMap::new();

    for fixture in completed_sorted(fixtures) {
        let (Some(home_score), Some(away_score)) = (fixture.home.score, fixture.away.score) else {
            continue;
        };
        if home_score == away_score {
            continue;
        }

        let home = *ratings.get(&fixture.home.team_id).unwrap_or(&ELO_SEED);
        let away = *ratings.get(&fixture.away.team_id).unwrap_or(&ELO_SEED);
        let home_result = if home_score > away_score { 1.0 } else { 0.0 };

        let delta = ELO_K * (home_result - expected_score(home, away));
        ratings.insert(fixture.home.team_id.clone(), (home + delta).clamp(100.0, 3000.0));
        ratings.insert(fixture.away.team_id.clone(), (away - delta).clamp(100.0, 3000.0));
    }

    ratings
        .into_iter()
        .map(|(id, rating)| (id, rating.round() as i32))
        .collect()
}

struct Tally {
    played: u32,
    wins: u32,
    losses: u32,
    map_diff: i32,
    form: Vec<String>,
}

/// Circuit berth from points relative to the strongest team in the same table.
/// This is a window-relative classification, which the UI states explicitly; it
/// is never presented as an official circuit standing.
fn berth_for(points: u32, best: u32) -> &'static str {
    if best == 0 {
        return "unrated";
    }
    let ratio = f64::from(points) / f64::from(best);
    if ratio >= 0.75 {
        "direct_invite"
    } else if ratio >= 0.5 {
        "clinched"
    } else if ratio >= 0.25 {
        "contention"
    } else {
        "eliminated"
    }
}

fn row_for(team_id: &str, tally: &Tally, best: u32, power: i32) -> StandingRow {
    StandingRow {
        team_id: team_id.to_string(),
        played: tally.played,
        wins: tally.wins,
        losses: tally.losses,
        map_diff: tally.map_diff,
        // Match points, three per win, are stated in the table caption. They are
        // computed, not a mirror of an official circuit points column.
        points: tally.wins * 3,
        form: tally.form.clone(),
        power,
        berth: berth_for(tally.wins * 3, best).to_string(),
    }
}

/// Builds one table per circuit: VALORANT groups by broadcast region, Dota 2 into
/// one pro circuit, every other title by league.
pub fn build_circuits(fixtures: &[Fixture], teams: &[TeamRef], power: &HashMap<String, i32>) -> Vec<Circuit> {
    let team_region: HashMap<&str, &str> =
        teams.iter().map(|team| (team.id.as_str(), team.region.as_str())).collect();

    let mut circuit_meta: HashMap<String, (String, String, String)> = HashMap::new();
    let mut groupings: HashMap<String, HashMap<String, Tally>> = HashMap::new();

    for fixture in completed_sorted(fixtures) {
        let region = team_region
            .get(fixture.home.team_id.as_str())
            .copied()
            .unwrap_or(fixture.region.as_str());

        let (key, name, circuit_region) = match fixture.title_id.as_str() {
            "valorant" => (
                format!("vct-{region}"),
                format!("VCT {}", region_label(region)),
                region.to_string(),
            ),
            "dota-2" => (
                "dota-pro-circuit".to_string(),
                "Dota 2 pro circuit".to_string(),
                "global".to_string(),
            ),
            _ => (
                fixture.league_id.clone(),
                fixture.tournament.clone(),
                region.to_string(),
            ),
        };

        circuit_meta
            .entry(key.clone())
            .or_insert((name, circuit_region, fixture.title_id.clone()));

        let rows = groupings.entry(key).or_default();

        let (Some(home_score), Some(away_score)) = (fixture.home.score, fixture.away.score) else {
            continue;
        };
        let home_won = home_score > away_score;

        for (team_id, won, diff) in [
            (&fixture.home.team_id, home_won, home_score - away_score),
            (&fixture.away.team_id, !home_won, away_score - home_score),
        ] {
            let tally = rows.entry(team_id.clone()).or_insert(Tally {
                played: 0,
                wins: 0,
                losses: 0,
                map_diff: 0,
                form: Vec::new(),
            });
            tally.played += 1;
            if won {
                tally.wins += 1;
            } else {
                tally.losses += 1;
            }
            tally.map_diff += diff;
            tally.form.push(if won { "W".into() } else { "L".into() });
            if tally.form.len() > 5 {
                tally.form.remove(0);
            }
        }
    }

    let mut circuits: Vec<Circuit> = circuit_meta
        .into_iter()
        .filter_map(|(id, (name, region, title_id))| {
            let rows = groupings.remove(&id)?;
            let best = rows.values().map(|tally| tally.wins * 3).max().unwrap_or(0);

            let mut table: Vec<StandingRow> = rows
                .iter()
                .map(|(team_id, tally)| {
                    row_for(
                        team_id,
                        tally,
                        best,
                        power.get(team_id).copied().unwrap_or(ELO_SEED as i32),
                    )
                })
                .collect();

            table.sort_by(|a, b| {
                b.points
                    .cmp(&a.points)
                    .then(b.map_diff.cmp(&a.map_diff))
                    .then(b.wins.cmp(&a.wins))
                    .then(a.team_id.cmp(&b.team_id))
            });

            if table.is_empty() {
                return None;
            }

            Some(Circuit { id, name, region, title_id, rows: table })
        })
        .collect();

    circuits.sort_by(|a, b| a.name.cmp(&b.name));
    circuits
}

fn region_label(region: &str) -> &'static str {
    match region {
        "pacific" => "Pacific",
        "emea" => "EMEA",
        "china" => "China",
        "americas" => "Americas",
        _ => "International",
    }
}

/// Flat stat table across every title, strongest rating first.
pub fn build_stats(fixtures: &[Fixture], teams: &[TeamRef], power: &HashMap<String, i32>) -> Vec<StatRow> {
    let names: HashMap<&str, (&str, &str)> = teams
        .iter()
        .map(|team| (team.id.as_str(), (team.name.as_str(), team.title_id.as_str())))
        .collect();

    let mut rows: HashMap<String, StatRow> = HashMap::new();

    for fixture in completed_sorted(fixtures) {
        let (Some(home_score), Some(away_score)) = (fixture.home.score, fixture.away.score) else {
            continue;
        };
        let home_won = home_score > away_score;

        for (team_id, won) in [(&fixture.home.team_id, home_won), (&fixture.away.team_id, !home_won)] {
            let (name, title_id) = names
                .get(team_id.as_str())
                .copied()
                .unwrap_or((team_id.as_str(), fixture.title_id.as_str()));

            let row = rows.entry(team_id.clone()).or_insert_with(|| StatRow {
                team_id: team_id.clone(),
                team_name: name.to_string(),
                title_id: title_id.to_string(),
                played: 0,
                wins: 0,
                losses: 0,
                win_rate: 0.0,
                map_diff: 0,
                power: power.get(team_id).copied().unwrap_or(ELO_SEED as i32),
                form: Vec::new(),
            });

            row.played += 1;
            if won {
                row.wins += 1;
            } else {
                row.losses += 1;
            }
            row.map_diff += home_score - away_score;
            row.form.push(if won { "W".into() } else { "L".into() });
            if row.form.len() > 5 {
                row.form.remove(0);
            }
        }
    }

    let mut list: Vec<StatRow> = rows
        .into_values()
        .map(|mut row| {
            row.win_rate = if row.played == 0 {
                0.0
            } else {
                f64::from(row.wins) / f64::from(row.played)
            };
            row
        })
        .collect();

    list.sort_by(|a, b| b.power.cmp(&a.power).then(b.wins.cmp(&a.wins)));
    list
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{MatchSide, MatchStatus};

    fn fixture(id: &str, home: &str, away: &str, hs: i32, as_: i32, status: MatchStatus) -> Fixture {
        Fixture {
            id: id.into(),
            title_id: "valorant".into(),
            league_id: "ps-league-vct-pacific".into(),
            tournament: "VCT Pacific".into(),
            stage: "Group".into(),
            status,
            starts_at: "2026-12-01T10:00:00Z".into(),
            best_of: 3,
            home: MatchSide { team_id: home.into(), score: Some(hs) },
            away: MatchSide { team_id: away.into(), score: Some(as_) },
            stream: None,
            venue: None,
            region: "pacific".into(),
            maps: vec![],
            sources: vec!["pandascore".into()],
        }
    }

    #[test]
    fn duplicate_fixtures_merge_and_keep_provenance() {
        let mut second = fixture("b", "ps-1", "ps-2", 1, 2, MatchStatus::Live);
        second.sources = vec!["opendota".into()];
        let merged = dedupe(vec![fixture("a", "ps-1", "ps-2", 0, 1, MatchStatus::Completed), second]);

        assert_eq!(merged.len(), 1);
        assert_eq!(merged[0].status, MatchStatus::Live);
        let mut sources = merged[0].sources.clone();
        sources.sort();
        assert_eq!(sources, vec!["opendota", "pandascore"]);
    }

    #[test]
    fn winner_gains_and_loser_loses_rating() {
        let fixtures = vec![fixture("a", "ps-1", "ps-2", 2, 0, MatchStatus::Completed)];
        let ratings = power_ratings(&fixtures);

        assert!(ratings["ps-1"] > 1500);
        assert!(ratings["ps-2"] < 1500);
    }

    #[test]
    fn circuits_group_by_region_and_rank_by_points() {
        let fixtures = vec![
            fixture("a", "ps-1", "ps-2", 2, 0, MatchStatus::Completed),
            fixture("b", "ps-1", "ps-3", 2, 1, MatchStatus::Completed),
        ];
        let teams = vec![
            TeamRef {
                id: "ps-1".into(),
                name: "One".into(),
                short: "ONE".into(),
                title_id: "valorant".into(),
                region: "pacific".into(),
                accent: "#2f4bff".into(),
            },
            TeamRef {
                id: "ps-2".into(),
                name: "Two".into(),
                short: "TWO".into(),
                title_id: "valorant".into(),
                region: "pacific".into(),
                accent: "#e4553d".into(),
            },
            TeamRef {
                id: "ps-3".into(),
                name: "Three".into(),
                short: "THR".into(),
                title_id: "valorant".into(),
                region: "pacific".into(),
                accent: "#f07a1a".into(),
            },
        ];

        let circuits = build_circuits(&fixtures, &teams, &power_ratings(&fixtures));
        assert_eq!(circuits.len(), 1);
        assert_eq!(circuits[0].id, "vct-pacific");
        assert_eq!(circuits[0].rows[0].team_id, "ps-1");
        assert_eq!(circuits[0].rows[0].points, 6);
        assert_eq!(circuits[0].rows[0].form, vec!["W", "W"]);
        assert_eq!(circuits[0].rows[0].berth, "direct_invite");
        assert_eq!(circuits[0].rows[2].berth, "eliminated");
    }

    #[test]
    fn stats_average_to_a_win_rate() {
        let fixtures = vec![
            fixture("a", "ps-1", "ps-2", 2, 0, MatchStatus::Completed),
            fixture("b", "ps-2", "ps-1", 2, 1, MatchStatus::Completed),
        ];
        let teams = vec![];
        let stats = build_stats(&fixtures, &teams, &power_ratings(&fixtures));
        let one = stats.iter().find(|row| row.team_id == "ps-1").expect("row exists");

        assert_eq!(one.played, 2);
        assert_eq!(one.wins, 1);
        assert!((one.win_rate - 0.5).abs() < f64::EPSILON);
    }
}
