//! Auto-update decisions as pure functions.
//!
//! The GUI fetches the latest release over HTTPS with the bundled CA bundle and
//! downloads the platform installer into the user data folder. Which asset is
//! for this platform and whether a tag is newer than the running version are
//! pure decisions, tested here without a network.

use serde::Deserialize;
use std::fs;
use std::path::{Path, PathBuf};

/// The build pins the update public key at compile time, never in the repo.
/// A build with no pinned key refuses updates instead of trusting a download.
pub fn pinned_update_public_key() -> Result<String, String> {
    match option_env!("AVA_DESKTOP_UPDATE_PUBLIC_KEY") {
        Some(key) if !key.trim().is_empty() => Ok(key.trim().to_string()),
        _ => Err("no update signing key is pinned in this build".into()),
    }
}

/// Verify a downloaded installer against a pinned minisign public key. The
/// signature and key must parse, and the signature must match the new bytes.
pub fn verify_update_signature(public_key: &str, signature: &str, installer: &[u8]) -> Result<(), String> {
    if public_key.trim().is_empty() {
        return Err("no update public key is pinned".into());
    }
    if signature.trim().is_empty() {
        return Err("update signature is missing".into());
    }
    let key = minisign_verify::PublicKey::from_base64(public_key.trim())
        .map_err(|e| format!("update public key is invalid: {e}"))?;
    let sig = minisign_verify::Signature::decode(signature)
        .map_err(|e| format!("update signature is invalid: {e}"))?;
    key.verify(installer, &sig, false)
        .map_err(|e| format!("update signature rejected: {e}"))
}

/// Verify before rename or update.json. On a bad or missing signature the
/// downloaded file stays untouched and any current installer and update.json
/// are left exactly as they were.
pub fn accept_update(
    updates_dir: &Path,
    name: &str,
    version: &str,
    downloaded: &Path,
    signature: &str,
    public_key: &str,
) -> Result<PathBuf, String> {
    let bytes = fs::read(downloaded).map_err(|e| format!("cannot read the downloaded update: {e}"))?;
    verify_update_signature(public_key, signature, &bytes)?;
    fs::create_dir_all(updates_dir).map_err(|e| format!("cannot create the updates folder: {e}"))?;
    let dest = updates_dir.join(name);
    fs::rename(downloaded, &dest).map_err(|e| format!("cannot finish the update: {e}"))?;
    let update_json = updates_dir.join("update.json");
    let body = format!(
        "{{\"version\":\"{}\",\"asset\":\"{}\",\"path\":\"{}\"}}\n",
        version,
        name,
        dest.display()
    );
    fs::write(&update_json, body).map_err(|e| format!("cannot record the update: {e}"))?;
    Ok(dest)
}

/// One asset of a GitHub release.
#[derive(Clone, Debug, Deserialize, PartialEq, Eq)]
pub struct ReleaseAsset {
    pub name: String,
    #[serde(rename = "browser_download_url")]
    pub url: String,
}

#[derive(Clone, Debug, Deserialize, PartialEq, Eq)]
pub struct Release {
    #[serde(rename = "tag_name")]
    pub tag: String,
    #[serde(default)]
    pub assets: Vec<ReleaseAsset>,
    #[serde(default)]
    pub body: Option<String>,
}

/// The installer filename this repo's CI publishes for a platform.
pub fn preferred_asset_name(os: &str) -> &'static str {
    match os {
        "windows" => "ava-desktop-windows-setup.exe",
        "macos" => "ava-desktop-macos.dmg",
        _ => "ava-desktop-linux.deb",
    }
}

/// Pick the installer asset for a platform. An exact name wins; otherwise a
/// single asset containing the platform word and an installer extension wins.
pub fn asset_for_platform<'a>(release: &'a Release, os: &str) -> Option<&'a ReleaseAsset> {
    let wanted = preferred_asset_name(os);
    if let Some(asset) = release.assets.iter().find(|a| a.name == wanted) {
        return Some(asset);
    }
    let keyword = match os {
        "windows" => "windows",
        "macos" => "macos",
        _ => "linux",
    };
    let ext_ok = |name: &str| {
        let lower = name.to_ascii_lowercase();
        lower.ends_with(".deb") || lower.ends_with(".exe") || lower.ends_with(".msi") || lower.ends_with(".dmg")
    };
    let matches: Vec<&ReleaseAsset> = release
        .assets
        .iter()
        .filter(|a| a.name.to_ascii_lowercase().contains(keyword) && ext_ok(&a.name))
        .collect();
    if matches.len() == 1 {
        matches.first().copied()
    } else {
        matches.first().copied().filter(|_| matches.len() == 1)
    }
}

/// Parse `v1.2.3` / `1.2.3` into three integers. Extra pre-release text is
/// ignored after the third number; a missing part is zero.
pub fn parse_version(tag: &str) -> Option<(u64, u64, u64)> {
    let trimmed = tag.trim().trim_start_matches(['v', 'V']);
    if trimmed.is_empty() {
        return None;
    }
    let numeric: String = trimmed.chars().take_while(|c| c.is_ascii_digit() || *c == '.').collect();
    let parts: Vec<&str> = numeric.split('.').filter(|p| !p.is_empty()).collect();
    if parts.is_empty() {
        return None;
    }
    let mut out = [0u64; 3];
    for (i, part) in parts.iter().take(3).enumerate() {
        out[i] = part.parse::<u64>().ok()?;
    }
    Some((out[0], out[1], out[2]))
}

/// True only when the remote version is strictly newer than the running one.
pub fn is_newer(current: &str, remote: &str) -> bool {
    match (parse_version(current), parse_version(remote)) {
        (Some(a), Some(b)) => b > a,
        _ => false,
    }
}

/// One plain line for the settings screen.
pub fn update_line(current: &str, release: &Release, os: &str) -> String {
    let latest = release.tag.trim().to_string();
    if !is_newer(current, &latest) {
        return format!("up to date: {} is the newest release (running {current})", latest);
    }
    match asset_for_platform(release, os) {
        Some(asset) => format!("update {latest} is available ({}, {})", asset.name, "ready to download"),
        None => format!("update {latest} is available, but the release has no installer for {os}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    fn release(tag: &str, names: &[&str]) -> Release {
        Release {
            tag: tag.into(),
            assets: names
                .iter()
                .map(|n| ReleaseAsset { name: (*n).to_string(), url: format!("https://example.invalid/{n}") })
                .collect(),
            body: None,
        }
    }

    #[test]
    fn a_newer_tag_is_an_update_and_a_same_or_older_one_is_not() {
        assert!(is_newer("0.1.0", "v0.2.0"));
        assert!(is_newer("1.9.9", "1.10.0"));
        assert!(!is_newer("0.2.0", "0.2.0"));
        assert!(!is_newer("0.2.0", "0.1.9"));
        assert!(!is_newer("garbage", "0.2.0"));
    }

    #[test]
    fn each_platform_picks_its_own_installer() {
        let r = release("v0.2.0", &["ava-desktop-linux.deb", "ava-desktop-macos.dmg", "ava-desktop-windows-setup.exe"]);
        assert_eq!(asset_for_platform(&r, "linux").unwrap().name, "ava-desktop-linux.deb");
        assert_eq!(asset_for_platform(&r, "macos").unwrap().name, "ava-desktop-macos.dmg");
        assert_eq!(asset_for_platform(&r, "windows").unwrap().name, "ava-desktop-windows-setup.exe");
        let missing = release("v0.2.0", &["notes.txt"]);
        assert!(asset_for_platform(&missing, "linux").is_none());
        assert!(update_line("0.2.0", &r, "linux").contains("up to date"));
        assert!(update_line("0.1.0", &missing, "linux").contains("no installer"));
    }

    proptest! {
        #[test]
        fn version_compare_is_a_total_order(a in 0u64..50, b in 0u64..50, c in 0u64..50, d in 0u64..50) {
            let x = format!("{a}.{b}.{c}");
            let y = format!("{a}.{b}.{d}");
            prop_assert_eq!(is_newer(&x, &y), d > c);
            prop_assert!(!is_newer(&x, &x));
        }

        #[test]
        fn an_asset_for_another_platform_is_never_chosen(name in "[a-z0-9.-]{1,30}", target in prop::sample::select(vec!["linux", "macos", "windows"])) {
            let other = match target { "linux" => "macos", "macos" => "windows", _ => "linux" };
            let other_name = format!("ava-desktop-{other}.deb");
            let r = release("v9.9.9", &[other_name.as_str()]);
            // The exact preferred name check won't match and the keyword does not either.
            if !name.contains(target) {
                let chosen = asset_for_platform(&r, target);
                prop_assert!(chosen.is_none() || !chosen.unwrap().name.contains(other));
            }
        }
    }
}
