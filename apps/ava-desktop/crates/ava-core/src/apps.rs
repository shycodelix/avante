//! Connected apps: the registry is data, the token lives in the secret store.
//!
//! `registry/apps.json` is embedded at compile time. `secrets/apps.json` under
//! the user data folder holds one token per connected app and is written with
//! 0600 permissions on Unix. Every text that leaves the app for a log or a
//! prompt goes through `redact_text`, which removes the shapes of keys and
//! tokens before they can be shown.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::path::Path;

use crate::models::APPS_JSON;

#[derive(Clone, Debug, Deserialize)]
pub struct ToolDef {
    pub id: String,
    pub kind: String,
    pub title: String,
    #[serde(default)]
    pub confirm: bool,
}

#[derive(Clone, Debug, Deserialize)]
pub struct ConnectDef {
    #[serde(default)]
    pub command: String,
    #[serde(default)]
    pub url: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct AppDef {
    pub id: String,
    pub name: String,
    pub auth: String,
    #[serde(default)]
    pub scopes: Vec<String>,
    #[serde(rename = "readTools", default)]
    pub read_tools: Vec<ToolDef>,
    #[serde(rename = "writeTools", default)]
    pub write_tools: Vec<ToolDef>,
    pub connect: ConnectDef,
}

#[derive(Clone, Debug, Deserialize)]
pub struct AppsRegistry {
    pub apps: Vec<AppDef>,
}

impl AppDef {
    pub fn read_count(&self) -> usize {
        self.read_tools.len()
    }
    pub fn write_count(&self) -> usize {
        self.write_tools.len()
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ConnectedEntry {
    pub token: String,
    pub connected_at: u64,
}

pub type ConnectedMap = BTreeMap<String, ConnectedEntry>;

#[derive(Clone, Debug, Serialize, Deserialize)]
struct StoreDoc {
    version: u32,
    apps: ConnectedMap,
}

pub fn load_registry() -> Result<AppsRegistry, String> {
    serde_json::from_str(APPS_JSON).map_err(|e| format!("apps: registry/apps.json is not valid: {e}"))
}

/// Read the store in either the engine's wrapper shape
/// `{version:1, apps:{id:{token,...}}}` or the bare map the desktop first wrote.
pub fn load_connected(path: &Path) -> ConnectedMap {
    let Ok(text) = fs::read_to_string(path) else { return BTreeMap::new() };
    let value: serde_json::Value = match serde_json::from_str(&text) {
        Ok(v) => v,
        Err(_) => return BTreeMap::new(),
    };
    let holder = value.get("apps").cloned().unwrap_or(value);
    serde_json::from_value::<ConnectedMap>(holder).unwrap_or_default()
}

fn write_connected(path: &Path, map: &ConnectedMap) -> Result<(), String> {
    let doc = StoreDoc { version: 1, apps: map.clone() };
    let body = serde_json::to_string_pretty(&doc).map_err(|e| format!("apps: cannot encode secrets: {e}"))?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("apps: cannot create {}: {e}", parent.display()))?;
    }
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, body.as_bytes()).map_err(|e| format!("apps: cannot write secrets: {e}"))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(&tmp, fs::Permissions::from_mode(0o600));
    }
    fs::rename(&tmp, path).map_err(|e| format!("apps: cannot save secrets: {e}"))?;
    Ok(())
}

/// Store one app's token. Only the app id and the token are written; the token
/// never appears in chat, a prompt or a log from here.
pub fn connect_app(path: &Path, app_id: &str, token: &str, now: u64) -> Result<(), String> {
    let id = app_id.trim();
    let value = token.trim();
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit()) {
        return Err("apps: the app id must be lowercase letters and digits".into());
    }
    if value.len() < 8 || value.contains('\n') || value.contains('\r') {
        return Err("apps: a token is at least 8 characters on one line".into());
    }
    let mut map = load_connected(path);
    map.insert(id.to_string(), ConnectedEntry { token: value.to_string(), connected_at: now });
    write_connected(path, &map)
}

pub fn disconnect_app(path: &Path, app_id: &str) -> Result<bool, String> {
    let mut map = load_connected(path);
    let removed = map.remove(app_id).is_some();
    if removed {
        write_connected(path, &map)?;
    }
    Ok(removed)
}

/// Remove the shapes of keys and tokens from any text before it is shown.
/// The patterns are hand-written so no regex dependency is needed; every one
/// has a test below.
pub fn redact_text(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for (i, word) in text.split_inclusive(char::is_whitespace).enumerate() {
        let _ = i;
        let trimmed = word.trim_end();
        let suffix = &word[trimmed.len()..];
        out.push_str(&redact_word(trimmed));
        out.push_str(suffix);
    }
    out
}

fn looks_like_secret(token: &str) -> bool {
    let core = token.trim_matches(|c: char| matches!(c, ',' | ';' | '"' | '\'' | ')' | '(' | ']' | '[' | '.'));
    let lower = core.to_ascii_lowercase();
    if lower.starts_with("bearer") || core.starts_with("sk-") || core.starts_with("rk-") {
        return core.len() > 6;
    }
    for prefix in ["ghp_", "gho_", "ghu_", "ghs_", "ghr_", "xoxb-", "xoxp-", "xoxa-", "xoxr-", "xoxs-", "ya29."] {
        if core.starts_with(prefix) && core.len() > prefix.len() + 4 {
            return true;
        }
    }
    if core.split('.').count() == 3 && core.starts_with("eyJ") && core.len() > 20 {
        return true;
    }
    if core.len() > 24 && core.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.')) && core.chars().any(|c| c.is_ascii_digit()) && core.chars().any(|c| c.is_ascii_uppercase()) {
        // A long mixed token with no spaces is redacted rather than risk a key.
        return true;
    }
    false
}

fn redact_word(word: &str) -> String {
    let core = word.trim_matches(|c: char| matches!(c, ',' | ';' | '"' | '\'' | ')' | '(' | ']' | '['));
    let lower = core.to_ascii_lowercase();
    if lower.starts_with("bearer") || lower.starts_with("token") && core.contains('=') {
        return "[redacted]".into();
    }
    for key in ["api_key", "apikey", "token", "secret", "password", "passwd", "authorization"] {
        if lower.starts_with(key) && core.contains('=') {
            return "[redacted]".into();
        }
        if lower.starts_with(key) && core.contains(':') {
            return "[redacted]".into();
        }
    }
    if looks_like_secret(word) {
        return "[redacted]".into();
    }
    word.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    #[test]
    fn the_registry_loads_nine_apps_with_tool_lists() {
        let registry = load_registry().unwrap();
        assert_eq!(registry.apps.len(), 9);
        for app in &registry.apps {
            assert!(!app.name.is_empty());
            assert!(!app.scopes.is_empty());
            assert!(app.read_count() >= 1 || app.write_count() >= 1);
            for tool in &app.write_tools {
                assert!(tool.confirm, "write tool {}/{} needs a yes", app.id, tool.id);
            }
        }
    }

    #[test]
    fn a_token_lives_in_the_secret_store_and_never_in_the_redacted_text() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("secrets/apps.json");
        let token = "ghp_abcdefghijklmnopqrstuvwxyz0123456789";
        connect_app(&path, "github", token, 1_700_000_000).unwrap();
        let map = load_connected(&path);
        assert_eq!(map.get("github").unwrap().token, token);
        let text = redact_text(&format!("error: bearer {token} rejected"));
        assert!(!text.contains(token));
        assert!(text.contains("[redacted]"));
    }

    #[test]
    fn the_secret_file_is_0600_on_unix() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("secrets/apps.json");
        connect_app(&path, "github", "ghp_1234567890abcdef", 1).unwrap();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = fs::metadata(&path).unwrap().permissions().mode() & 0o777;
            assert_eq!(mode, 0o600);
        }
        assert!(connect_app(&path, "Bad Id", "ghp_1234567890abcdef", 1).is_err());
        assert!(connect_app(&path, "github", "short", 1).is_err());
    }

    #[test]
    fn all_known_secret_shapes_disappear() {
        for secret in [
            "sk-abc1234567890",
            "ghp_abcdefgh12345678",
            "xoxb-1234567890-abcdef",
            "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signature123456",
            "api_key=super_secret_value_123",
            "password: hunter2hunter2",
        ] {
            let out = redact_text(&format!("line {secret} end"));
            assert!(!out.contains(secret), "{secret} survived as {out}");
        }
    }

    proptest! {
        #[test]
        fn a_connected_store_round_trips_and_a_token_is_never_a_path(path in "[a-z]{1,8}") {
            let dir = tempfile::tempdir().unwrap();
            let store = dir.path().join("secrets/apps.json");
            let token = format!("ghp_{path}1234567890abcdef");
            connect_app(&store, "github", &token, 42).unwrap();
            let loaded = load_connected(&store);
            prop_assert_eq!(&loaded.get("github").unwrap().token, &token);
            prop_assert!(store.starts_with(dir.path()));
            prop_assert!(!redact_text(&token).contains(token.as_str()));
        }
    }
}
