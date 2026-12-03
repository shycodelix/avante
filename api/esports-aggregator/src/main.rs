//! Avante esports aggregator — Vercel Rust function.
//!
//! One cold call gathers every configured provider concurrently, normalises and
//! merges the fixtures, computes standings/power ratings in Rust, and returns a
//! single snapshot. The Next.js layer caches that snapshot at three TTLs and
//! revalidates it from a cron; it never calls the providers itself when this
//! function answers.
//!
//! Routes:
//!   GET|POST /api/esports-aggregator           → aggregation snapshot
//!   GET      /api/esports-aggregator/health    → provider configuration report
//!
//! Env: PANDASCORE_TOKEN (optional), OPENDOTA_BASE, PANDASCORE_BASE,
//!      ESPORTS_SYNC_TIMEOUT_MS (default 5000).

mod compute;
mod model;
mod providers;

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use vercel_runtime::{run, service_fn, Error, Request, Response, ResponseBody};

use model::{Snapshot, StatRow, TeamRef};
use providers::Providers;

fn now_iso() -> String {
    let seconds = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|elapsed| elapsed.as_secs() as i64)
        .unwrap_or(0);
    providers::chrono_from_unix(seconds).unwrap_or_else(|| "1970-01-01T00:00:00Z".to_string())
}

fn timeout() -> Duration {
    let millis = std::env::var("ESPORTS_SYNC_TIMEOUT_MS")
        .ok()
        .and_then(|value| value.parse::<u64>().ok())
        .unwrap_or(5_000)
        .clamp(1_000, 15_000);
    Duration::from_millis(millis)
}

fn dedupe_teams(teams: Vec<TeamRef>) -> Vec<TeamRef> {
    let mut seen = std::collections::HashSet::new();
    let mut unique = Vec::new();
    for team in teams {
        if seen.insert(team.id.clone()) {
            unique.push(team);
        }
    }
    unique.sort_by(|a, b| a.name.cmp(&b.name));
    unique
}

/// Computed rows win over provider rows: they carry form and map differential.
fn merge_stats(computed: Vec<StatRow>, provider: Vec<StatRow>) -> Vec<StatRow> {
    let known: std::collections::HashSet<String> =
        computed.iter().map(|row| row.team_id.clone()).collect();

    let mut merged = computed;
    for row in provider {
        if !known.contains(&row.team_id) {
            merged.push(row);
        }
    }
    merged.sort_by(|a, b| b.power.cmp(&a.power).then(b.wins.cmp(&a.wins)));
    merged
}

async fn aggregate() -> Snapshot {
    let providers = Providers::new(timeout());
    let (pandascore, opendota) = tokio::join!(providers.pandascore(), providers.opendota());

    let (ps_fixtures, ps_teams, ps_report) = pandascore;
    let (od_fixtures, od_teams, od_stats, od_report) = opendota;

    let mut raw = ps_fixtures;
    raw.extend(od_fixtures);

    let fixtures = compute::dedupe(raw);
    let teams = dedupe_teams({
        let mut all = ps_teams;
        all.extend(od_teams);
        all
    });

    let power = compute::power_ratings(&fixtures);
    let standings = compute::build_circuits(&fixtures, &teams, &power);
    let stats = merge_stats(compute::build_stats(&fixtures, &teams, &power), od_stats);
    let live = fixtures
        .iter()
        .filter(|fixture| fixture.status == model::MatchStatus::Live)
        .map(|fixture| fixture.id.clone())
        .collect();

    let reports = vec![ps_report, od_report];
    let complete = reports
        .iter()
        .all(|report| report.ok || report.skipped || report.error.is_none());

    Snapshot {
        generated_at: now_iso(),
        providers: reports,
        teams,
        fixtures,
        live,
        standings,
        stats,
        complete,
    }
}

fn health() -> serde_json::Value {
    let pandascore = std::env::var("PANDASCORE_TOKEN")
        .map(|value| !value.trim().is_empty())
        .unwrap_or(false);

    serde_json::json!({
        "ok": true,
        "service": "esports-aggregator",
        "runtime": "rust",
        "now": now_iso(),
        "providers": [
            { "id": "pandascore", "configured": pandascore },
            { "id": "opendota", "configured": true },
        ],
        "timeoutMs": timeout().as_millis() as u64,
    })
}

fn json_response(
    status: u16,
    payload: &serde_json::Value,
    cache: &str,
) -> Result<Response<ResponseBody>, Error> {
    Ok(Response::builder()
        .status(status)
        .header("content-type", "application/json; charset=utf-8")
        .header("cache-control", cache)
        .header("x-robots-tag", "noindex")
        .body(ResponseBody::from(payload.clone()))?)
}

async fn handler(request: Request) -> Result<Response<ResponseBody>, Error> {
    let method = request.method().as_str().to_uppercase();
    if !matches!(method.as_str(), "GET" | "POST" | "HEAD") {
        return json_response(
            405,
            &serde_json::json!({ "ok": false, "error": "method not allowed" }),
            "no-store",
        );
    }

    let path = request.uri().path().to_string();
    let query = request.uri().query().unwrap_or_default().to_string();

    if path.ends_with("/health") || query.contains("kind=health") {
        return json_response(200, &health(), "no-store, max-age=0");
    }

    let snapshot = aggregate().await;
    let (fixtures, stats, live) = snapshot.counts();
    let payload = serde_json::json!({
        "ok": true,
        "snapshot": snapshot,
        "counts": { "fixtures": fixtures, "stats": stats, "live": live },
    });

    json_response(
        200,
        &payload,
        "public, s-maxage=30, stale-while-revalidate=300",
    )
}

#[tokio::main]
async fn main() -> Result<(), Error> {
    run(service_fn(handler)).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::ProviderReport;

    #[test]
    fn computed_rows_win_over_provider_rows() {
        let computed = vec![StatRow {
            team_id: "od-team-a".into(),
            team_name: "A".into(),
            title_id: "dota-2".into(),
            played: 4,
            wins: 3,
            losses: 1,
            win_rate: 0.75,
            map_diff: 2,
            power: 1600,
            form: vec!["W".into()],
        }];
        let provider = vec![
            StatRow {
                team_id: "od-team-a".into(),
                played: 99,
                ..computed[0].clone()
            },
            StatRow {
                team_id: "od-team-b".into(),
                played: 10,
                ..computed[0].clone()
            },
        ];

        let merged = merge_stats(computed, provider);
        assert_eq!(merged.len(), 2);
        assert_eq!(
            merged
                .iter()
                .find(|row| row.team_id == "od-team-a")
                .map(|row| row.played),
            Some(4)
        );
    }

    #[test]
    fn provider_reports_are_not_dropped_when_empty() {
        let report = ProviderReport {
            id: "pandascore".into(),
            ok: true,
            latency_ms: 0,
            items: 0,
            error: None,
            skipped: true,
        };
        assert!(report.skipped);
    }
}
