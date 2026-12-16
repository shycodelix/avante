//! The model policy and the FCC router as data.
//!
//! `registry/models.json` and `registry/fcc.json` are embedded at compile time
//! so the picker works with no network and no files next to the binary. The
//! free-only guard is pure and testable: a route whose tier is not `free` is
//! refused before any request is built.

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
    pub tier: String,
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

/// The free-only guard: a route whose tier is not `free` is refused before
/// any request is built. Returns a plain line naming the refusal.
pub fn route_guard(_config: &FccConfig, route: &Route) -> Result<(), String> {
    if route.tier != "free" {
        return Err(format!(
            "fcc: refused route {}: only free routes are allowed; no request was sent",
            route.id
        ));
    }
    Ok(())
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
        assert_eq!(fcc.routes_for("coding").last().map(|r| r.id.as_str()), Some("muse-ember"));
    }

    #[test]
    fn free_guard_refuses_a_paid_route_before_a_request() {
        let fcc = load_fcc().unwrap();
        for route in &fcc.routes {
            assert!(route_guard(&fcc, route).is_ok(), "route {} must be free", route.id);
        }
        let mut paid = fcc.routes[0].clone();
        paid.tier = "paid".into();
        let refused = route_guard(&fcc, &paid).unwrap_err();
        assert!(refused.contains("only free routes are allowed"));
    }

    #[test]
    fn the_picker_has_a_hint_on_every_row_and_keeps_free_only() {
        let fcc = load_fcc().unwrap();
        let rows = picker_rows(&fcc);
        assert!(rows.len() >= 4);
        for row in &rows {
            assert!(row.hint.contains("strong") || row.hint.contains("fast") || row.hint.contains("cheap") || row.hint.contains("local"));
            assert!(!row.use_for.is_empty());
        }
        let policy = load_policy().unwrap();
        assert!(enabled_lanes(&policy).iter().all(|m| m.enabled));
        let lead = pick_lane(&policy, "code-lead").unwrap();
        assert!(lead.roles.iter().any(|r| r == "code-lead"));
    }

    proptest! {
        #[test]
        fn any_non_free_tier_is_refused(tier in "[a-z]{1,20}") {
            let fcc = load_fcc().unwrap();
            let mut route = fcc.routes[0].clone();
            route.tier = tier.clone();
            prop_assert_eq!(route_guard(&fcc, &route).is_ok(), tier == "free");
        }

        #[test]
        fn the_fallback_order_never_repeats_and_ends_at_muse_ember(task in prop::sample::select(vec!["coding", "quick", "default", "hard"])) {
            let fcc = load_fcc().unwrap();
            let routes = fcc.routes_for(task);
            let ids: Vec<&str> = routes.iter().map(|r| r.id.as_str()).collect();
            let unique: std::collections::BTreeSet<&str> = ids.iter().copied().collect();
            prop_assert_eq!(ids.len(), unique.len());
            prop_assert_eq!(ids.last().copied(), Some("muse-ember"));
        }
    }
}
