//! The model policy and the FCC router as data.
//!
//! `registry/models.json` and `registry/fcc.json` are embedded at compile time
//! so the picker works with no network and no files next to the binary. The
//! APINEX guard is pure and testable: the APINEX lane accepts only `free/`
//! model ids, and a paid id is refused before any request is built.

use serde::Deserialize;
use std::collections::BTreeMap;

pub const MODELS_JSON: &str = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../../registry/models.json"));
pub const FCC_JSON: &str = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../../registry/fcc.json"));
pub const APPS_JSON: &str = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../../registry/apps.json"));

#[derive(Clone, Debug, Deserialize)]
pub struct Mode {
    pub id: String,
    pub label: String,
    pub summary: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Effort {
    pub id: String,
    pub summary: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct PolicyModel {
    pub id: String,
    pub display: String,
    #[serde(default)]
    pub index: f64,
    #[serde(default)]
    pub price_in: f64,
    #[serde(default)]
    pub price_out: f64,
    pub tier: String,
    #[serde(default)]
    pub roles: Vec<String>,
    #[serde(default)]
    pub enabled: bool,
    #[serde(default)]
    pub never_for: Vec<String>,
    #[serde(default)]
    pub restricted: bool,
    #[serde(default)]
    pub probed: Option<String>,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Policy {
    #[serde(default)]
    pub modes: Vec<Mode>,
    #[serde(default)]
    pub efforts: Vec<Effort>,
    #[serde(default)]
    pub models: Vec<PolicyModel>,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Apinex {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub enabled: bool,
    #[serde(rename = "enableEnv", default)]
    pub enable_env: String,
    #[serde(rename = "baseUrl")]
    pub base_url: String,
    #[serde(rename = "baseUrlEnv", default)]
    pub base_url_env: String,
    #[serde(rename = "keyEnv")]
    pub key_env: String,
    #[serde(rename = "freePrefix")]
    pub free_prefix: String,
    #[serde(default)]
    pub models: Vec<String>,
    #[serde(rename = "statusPath", default)]
    pub status_path: String,
    #[serde(rename = "allowanceCacheMs", default)]
    pub allowance_cache_ms: u64,
    #[serde(rename = "requestsPerMinute", default)]
    pub requests_per_minute: u64,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Route {
    pub id: String,
    pub name: String,
    #[serde(rename = "use", default)]
    pub use_for: String,
    pub hint: String,
    #[serde(rename = "providerId")]
    pub provider_id: String,
    #[serde(rename = "keyEnv")]
    pub key_env: String,
    #[serde(rename = "policyRole", default)]
    pub policy_role: String,
    #[serde(rename = "policyModel")]
    pub policy_model: String,
    #[serde(rename = "fccModel")]
    pub fcc_model: String,
    #[serde(default)]
    pub note: Option<String>,
}

#[derive(Clone, Debug, Deserialize)]
pub struct LocalProvider {
    pub id: String,
    pub name: String,
    #[serde(rename = "baseUrl")]
    pub base_url: String,
    pub hint: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct Service {
    pub host: String,
    pub port: u16,
    #[serde(rename = "healthPath")]
    pub health_path: String,
    #[serde(rename = "modelsPath")]
    pub models_path: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct SecretProvider {
    pub id: String,
    pub name: String,
    pub env: String,
    #[serde(default)]
    pub url: Option<String>,
    #[serde(default)]
    pub connect: String,
}

#[derive(Clone, Debug, Default, Deserialize)]
pub struct Secrets {
    #[serde(default)]
    pub providers: Vec<SecretProvider>,
}

#[derive(Clone, Debug, Deserialize)]
pub struct FccConfig {
    pub service: Service,
    pub endpoints: BTreeMap<String, String>,
    pub apinex: Apinex,
    #[serde(default)]
    pub routes: Vec<Route>,
    #[serde(rename = "fallbackOrder", default)]
    pub fallback_order: BTreeMap<String, Vec<String>>,
    #[serde(rename = "localProviders", default)]
    pub local_providers: Vec<LocalProvider>,
    #[serde(default)]
    pub secrets: Secrets,
}

impl FccConfig {
    pub fn base_url(&self) -> String {
        format!("http://{}:{}", self.service.host, self.service.port)
    }

    pub fn secret_provider(&self, id: &str) -> Option<&SecretProvider> {
        self.secrets.providers.iter().find(|p| p.id == id)
    }

    pub fn env_for_provider(&self, provider_id: &str) -> Option<&str> {
        self.secret_provider(provider_id).map(|p| p.env.as_str())
    }

    pub fn routes_for(&self, task: &str) -> Vec<&Route> {
        let order = self.fallback_order.get(task).or_else(|| self.fallback_order.get("default"));
        let Some(order) = order else { return Vec::new() };
        order.iter().filter_map(|id| self.routes.iter().find(|r| &r.id == id)).collect()
    }

    pub fn route(&self, id: &str) -> Option<&Route> {
        self.routes.iter().find(|r| r.id == id)
    }
}

pub fn load_policy() -> Result<Policy, String> {
    serde_json::from_str(MODELS_JSON).map_err(|e| format!("models: registry/models.json is not valid: {e}"))
}

pub fn load_fcc() -> Result<FccConfig, String> {
    serde_json::from_str(FCC_JSON).map_err(|e| format!("models: registry/fcc.json is not valid: {e}"))
}

/// The hard guard: APINEX accepts only model ids with the configured free
/// prefix. Returns a plain line naming the refusal, never sends a request.
pub fn apinex_guard(config: &FccConfig, model: &str) -> Result<(), String> {
    let id = model.trim();
    if id.is_empty() || !id.starts_with(&config.apinex.free_prefix) {
        return Err(format!(
            "fcc: refused APINEX model {}: APINEX accepts only {} model ids; no request was sent",
            if id.is_empty() { "(empty)" } else { id },
            config.apinex.free_prefix
        ));
    }
    Ok(())
}

/// True when the parked APINEX lane is switched on for this process. The
/// registry parks it off by default (`apinex.enabled: false` +
/// `APINEX_ENABLED=1`), matching `scripts/lib/fcc.js` and the ledger row R-111.
pub fn apinex_enabled(config: &FccConfig) -> bool {
    if config.apinex.enabled {
        return true;
    }
    let env = if config.apinex.enable_env.is_empty() { "APINEX_ENABLED" } else { config.apinex.enable_env.as_str() };
    matches!(std::env::var(env).ok().as_deref(), Some("1") | Some("true") | Some("TRUE") | Some("yes"))
}

/// The guard applied to a route: APINEX must be enabled (not parked) and must
/// point at `free/` model ids; remote providers are unaffected. Pure form with
/// an explicit `apinex_on` so tests never race on process environment.
pub fn route_guard_with(config: &FccConfig, route: &Route, apinex_on: bool) -> Result<(), String> {
    if route.provider_id == config.apinex.id {
        if !apinex_on {
            return Err(format!(
                "fcc: APINEX is parked off; set {}=1 to enable the free lane",
                if config.apinex.enable_env.is_empty() { "APINEX_ENABLED" } else { config.apinex.enable_env.as_str() }
            ));
        }
        apinex_guard(config, &route.fcc_model)?;
        apinex_guard(config, &route.policy_model)?;
    }
    Ok(())
}

pub fn route_guard(config: &FccConfig, route: &Route) -> Result<(), String> {
    route_guard_with(config, route, apinex_enabled(config))
}

/// A row for the model picker: what the model is for, and what it is not for.
#[derive(Clone, Debug)]
pub struct PickerRow {
    pub id: String,
    pub name: String,
    pub hint: String,
    pub use_for: String,
    pub provider: String,
    pub fcc_model: String,
    pub key_env: String,
    pub role: String,
}

pub fn picker_rows(config: &FccConfig) -> Vec<PickerRow> {
    config
        .routes
        .iter()
        .filter(|r| route_guard(config, r).is_ok())
        .map(|r| PickerRow {
            id: r.id.clone(),
            name: r.name.clone(),
            hint: r.hint.clone(),
            use_for: r.use_for.clone(),
            provider: r.provider_id.clone(),
            fcc_model: r.fcc_model.clone(),
            key_env: r.key_env.clone(),
            role: r.policy_role.clone(),
        })
        .collect()
}

/// The policy's enabled lanes with use hints ("code lead, never for long
/// prose"). Disabled lanes stay out of the pick, like the web policy.
pub fn enabled_lanes(policy: &Policy) -> Vec<&PolicyModel> {
    let mut lanes: Vec<&PolicyModel> = policy.models.iter().filter(|m| m.enabled).collect();
    lanes.sort_by(|a, b| b.index.partial_cmp(&a.index).unwrap_or(std::cmp::Ordering::Equal));
    lanes
}

pub fn lane_hint(model: &PolicyModel) -> String {
    let roles = if model.roles.is_empty() { "general".to_string() } else { model.roles.join(", ") };
    if model.never_for.is_empty() {
        format!("{} · {} · {}", model.display, model.tier, roles)
    } else {
        format!("{} · {} · {} · never for {}", model.display, model.tier, roles, model.never_for.join(", "))
    }
}

/// Pick a lane for a job: the first enabled lane whose role matches, else the
/// first enabled free lane. `None` when the policy has no enabled lane.
pub fn pick_lane<'a>(policy: &'a Policy, role: &str) -> Option<&'a PolicyModel> {
    let lanes = enabled_lanes(policy);
    lanes
        .iter()
        .find(|m| m.roles.iter().any(|r| r == role))
        .copied()
        .or_else(|| lanes.into_iter().find(|m| m.tier == "free"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    #[test]
    fn the_embedded_registries_load() {
        let policy = load_policy().unwrap();
        assert!(!policy.modes.is_empty());
        assert!(!policy.efforts.is_empty());
        assert!(policy.models.len() > 5);
        let fcc = load_fcc().unwrap();
        assert_eq!(fcc.service.host, "127.0.0.1");
        assert_eq!(fcc.service.port, 8082);
        assert_eq!(fcc.routes_for("coding").first().map(|r| r.id.as_str()), Some("glm-5.3-flash"));
        assert_eq!(fcc.routes_for("coding").last().map(|r| r.id.as_str()), Some("apinex-muse-spark"));
    }

    #[test]
    fn apinex_refuses_a_paid_or_unknown_model_before_a_request() {
        let fcc = load_fcc().unwrap();
        assert!(apinex_guard(&fcc, "free/glm-5.3-flash").is_ok());
        let refused = apinex_guard(&fcc, "openrouter/z-ai/glm-5.4").unwrap_err();
        assert!(refused.contains("refused APINEX model"));
        assert!(apinex_guard(&fcc, "").is_err());
        for route in &fcc.routes {
            assert!(apinex_guard(&fcc, &route.fcc_model).is_ok() || route.provider_id != fcc.apinex.id);
            if route.provider_id == fcc.apinex.id {
                assert!(route_guard_with(&fcc, route, true).is_ok(), "route {} violates the APINEX free guard", route.id);
                let parked = route_guard_with(&fcc, route, false).unwrap_err();
                assert!(parked.contains("parked off"), "APINEX must be parked off by default: {parked}");
            } else {
                assert!(route_guard_with(&fcc, route, false).is_ok());
            }
        }
    }

    #[test]
    fn the_picker_has_a_hint_on_every_row_and_keeps_free_only() {
        let fcc = load_fcc().unwrap();
        let rows = picker_rows(&fcc);
        // APINEX is parked, so the picker keeps the non-APINEX routes; with
        // APINEX on there are more. Either way every row has a use hint.
        assert!(rows.len() >= 4);
        for row in &rows {
            assert!(row.hint.contains("strong") || row.hint.contains("fast") || row.hint.contains("cheap") || row.hint.contains("local"));
            assert!(!row.use_for.is_empty());
            assert!(row.provider != fcc.apinex.id, "a parked APINEX route reached the picker");
        }
        let policy = load_policy().unwrap();
        assert!(enabled_lanes(&policy).iter().all(|m| m.enabled));
        let lead = pick_lane(&policy, "code-lead").unwrap();
        assert!(lead.roles.iter().any(|r| r == "code-lead"));
    }

    proptest! {
        #[test]
        fn any_non_free_apinex_model_is_refused(model in "[a-z0-9/.-]{1,40}") {
            let fcc = load_fcc().unwrap();
            let prefixed = model.trim_start_matches("free/").to_string();
            let id = if prefixed.starts_with("free/") { format!("x/{prefixed}") } else { prefixed };
            if !id.is_empty() && !id.starts_with("free/") {
                prop_assert!(apinex_guard(&fcc, &id).is_err());
            }
        }

        #[test]
        fn the_fallback_order_never_repeats_and_ends_at_muse_spark(task in prop::sample::select(vec!["coding", "quick", "default", "hard"])) {
            let fcc = load_fcc().unwrap();
            let routes = fcc.routes_for(task);
            let ids: Vec<&str> = routes.iter().map(|r| r.id.as_str()).collect();
            let unique: std::collections::BTreeSet<&str> = ids.iter().copied().collect();
            prop_assert_eq!(ids.len(), unique.len());
            prop_assert_eq!(ids.last().copied(), Some("apinex-muse-spark"));
        }
    }
}
