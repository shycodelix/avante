//! What is inside the installer, verified from the install folder alone.
//!
//! The `doctor` mode and the smoke tests read `bundle.manifest.json` (written
//! by the packaging step) and walk the install's `resources/` folder. Nothing
//! here looks at `PATH` or at any directory outside the install root, which is
//! what makes the "every runtime dependency is inside the installer" property
//! testable on a clean machine with an empty environment.

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};

use crate::paths::{is_within, safe_relative};

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Requirement {
    pub key: &'static str,
    /// Candidate relative paths; the first one that exists is the bundled copy.
    pub candidates: Vec<String>,
    pub directory: bool,
}

#[derive(Clone, Debug)]
pub struct FoundItem {
    pub key: String,
    pub path: PathBuf,
    pub bytes: u64,
}

#[derive(Clone, Debug)]
pub struct BundleReport {
    pub root: PathBuf,
    pub ok: bool,
    pub found: Vec<FoundItem>,
    pub missing: Vec<String>,
}

fn exe_suffix(os: &str) -> &'static str {
    if os == "windows" {
        ".exe"
    } else {
        ""
    }
}

const WHISPER_LINUX_ITEMS: [(&str, &str); 2] = [
    ("whisper-cli", "bin/whisper-cli"),
    ("whisper-licence", "licenses/whisper.cpp.LICENSE"),
];

/// Every runtime dependency the installer must carry. `os` is one of
/// `linux`, `macos`, `windows`.
pub fn requirements(os: &str) -> Vec<Requirement> {
    let exe = exe_suffix(os);
    let mut python = if os == "windows" {
        vec!["fcc/python/python.exe".to_string(), "fcc/python/python3.12.exe".to_string()]
    } else {
        vec![
            "fcc/python/bin/python3.12".to_string(),
            "fcc/python/bin/python3".to_string(),
        ]
    };
    let mut sidecar = vec![format!("bin/ava-engine-sidecar{exe}")];
    let mut ffmpeg = vec![format!("bin/ffmpeg{exe}")];
    let mut llama = vec![format!("bin/llama-server{exe}")];
    python.sort();
    sidecar.sort();
    ffmpeg.sort();
    llama.sort();
    let mut out = vec![
        Requirement { key: "engine-sidecar", candidates: sidecar, directory: false },
        Requirement { key: "ffmpeg", candidates: ffmpeg, directory: false },
        Requirement { key: "local-model-runner", candidates: llama, directory: false },
        Requirement { key: "fcc-python", candidates: python, directory: false },
        Requirement { key: "fcc-launcher", candidates: vec!["fcc/run_fcc.py".into()], directory: false },
        Requirement {
            key: "fcc-source",
            candidates: vec!["fcc/src/free_claude_code/cli/entrypoints.py".into()],
            directory: false,
        },
        Requirement { key: "fcc-site-packages", candidates: vec!["fcc/site-packages".into()], directory: true },
        Requirement { key: "tls-certs", candidates: vec!["certs/cacert.pem".into()], directory: false },
        Requirement { key: "font-ui", candidates: vec!["fonts/dm-sans-variable.ttf".into()], directory: false },
        Requirement { key: "font-label", candidates: vec!["fonts/silkscreen.ttf".into()], directory: false },
        Requirement { key: "font-ui-licence", candidates: vec!["fonts/dm-sans-OFL.txt".into()], directory: false },
        Requirement { key: "font-label-licence", candidates: vec!["fonts/silkscreen-OFL.txt".into()], directory: false },
        Requirement { key: "notices", candidates: vec!["THIRD_PARTY_NOTICES.md".into()], directory: false },
        Requirement { key: "bundle-manifest", candidates: vec!["bundle.manifest.json".into()], directory: false },
    ];
    if os == "linux" {
        out.extend(WHISPER_LINUX_ITEMS.map(|(key, path)| Requirement {
            key, candidates: vec![path.into()], directory: false,
        }));
    }
    out
}

/// Find one requirement inside `root`, refusing any path that could leave it.
pub fn resolve_requirement(root: &Path, requirement: &Requirement) -> Option<FoundItem> {
    for candidate in &requirement.candidates {
        let rel = safe_relative(candidate)?;
        let path = root.join(rel);
        if !is_within(root, &path) {
            continue;
        }
        let meta = fs::metadata(&path).ok()?;
        if requirement.directory && meta.is_dir() {
            return Some(FoundItem { key: requirement.key.to_string(), path, bytes: 0 });
        }
        if !requirement.directory && meta.is_file() && meta.len() > 0 {
            return Some(FoundItem { key: requirement.key.to_string(), path, bytes: meta.len() });
        }
    }
    None
}

pub fn verify_bundle(root: &Path, os: &str) -> BundleReport {
    let mut found = Vec::new();
    let mut missing = Vec::new();
    for requirement in requirements(os) {
        match resolve_requirement(root, &requirement) {
            Some(item) => found.push(item),
            None => missing.push(format!("{} ({})", requirement.key, requirement.candidates.join(" or "))),
        }
    }
    BundleReport { root: root.to_path_buf(), ok: missing.is_empty(), found, missing }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ManifestFile {
    pub path: String,
    pub sha256: String,
    pub bytes: u64,
    #[serde(default)]
    pub required: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BundleManifest {
    pub version: u32,
    pub platform: String,
    pub files: Vec<ManifestFile>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ManifestProblem {
    pub path: String,
    pub reason: String,
}

fn sha256_file(path: &Path) -> Result<String, String> {
    let mut file = fs::File::open(path).map_err(|e| format!("cannot open: {e}"))?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 16 * 1024];
    loop {
        let read = file.read(&mut buf).map_err(|e| format!("cannot read: {e}"))?;
        if read == 0 {
            break;
        }
        hasher.update(&buf[..read]);
    }
    Ok(format!("{:x}", hasher.finalize()))
}

/// Check every manifest entry: safe relative path, exists, size matches, sha256
/// matches. A missing or corrupt required file is a problem naming the path.
pub fn verify_manifest(root: &Path, manifest: &BundleManifest) -> Vec<ManifestProblem> {
    let mut problems = Vec::new();
    for file in &manifest.files {
        let Some(rel) = safe_relative(&file.path) else {
            problems.push(ManifestProblem { path: file.path.clone(), reason: "unsafe path".into() });
            continue;
        };
        let full = root.join(rel);
        if !is_within(root, &full) {
            problems.push(ManifestProblem { path: file.path.clone(), reason: "path escapes the install folder".into() });
            continue;
        }
        match fs::metadata(&full) {
            Err(_) => {
                if file.required {
                    problems.push(ManifestProblem { path: file.path.clone(), reason: "missing".into() });
                }
            }
            Ok(meta) => {
                if meta.len() != file.bytes {
                    problems.push(ManifestProblem {
                        path: file.path.clone(),
                        reason: format!("size {} does not match manifest {}", meta.len(), file.bytes),
                    });
                    continue;
                }
                if !file.sha256.is_empty() {
                    match sha256_file(&full) {
                        Ok(digest) if digest.eq_ignore_ascii_case(&file.sha256) => {}
                        Ok(digest) => problems.push(ManifestProblem {
                            path: file.path.clone(),
                            reason: format!("sha256 {digest} does not match manifest {}", file.sha256),
                        }),
                        Err(e) => problems.push(ManifestProblem { path: file.path.clone(), reason: e }),
                    }
                }
            }
        }
    }
    problems
}

pub fn load_manifest(path: &Path) -> Result<BundleManifest, String> {
    let text = fs::read_to_string(path).map_err(|e| format!("bundle: cannot read {}: {e}", path.display()))?;
    serde_json::from_str(&text).map_err(|e| format!("bundle: manifest is not valid JSON: {e}"))
}

/// The complete doctor check: every requirement present and the manifest
/// coherent. Returns all problems as plain lines.
pub fn doctor_problems(resources: &Path, os: &str) -> Vec<String> {
    let mut problems = Vec::new();
    let report = verify_bundle(resources, os);
    for item in &report.missing {
        problems.push(format!("missing bundle item: {item}"));
    }
    let manifest_path = resources.join("bundle.manifest.json");
    match load_manifest(&manifest_path) {
        Ok(manifest) => {
            if manifest.platform != os {
                problems.push(format!("bundle manifest is for {}, not {os}", manifest.platform));
            }
            if os == "linux" {
                for (_, path) in WHISPER_LINUX_ITEMS {
                    if !manifest.files.iter().any(|item| item.required && item.path == path) {
                        problems.push(format!("manifest: {path}: missing required entry"));
                    }
                }
            }
            for problem in verify_manifest(resources, &manifest) {
                problems.push(format!("manifest: {}: {}", problem.path, problem.reason));
            }
        }
        Err(e) => problems.push(e),
    }
    problems
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    fn make_manifest(root: &Path, files: &[(&str, &str)]) -> BundleManifest {
        let mut out = Vec::new();
        for (path, body) in files {
            fs::create_dir_all(root.join(path).parent().unwrap()).unwrap();
            fs::write(root.join(path), body).unwrap();
            out.push(ManifestFile {
                path: (*path).to_string(),
                sha256: sha256_file(&root.join(path)).unwrap(),
                bytes: body.len() as u64,
                required: true,
            });
        }
        BundleManifest { version: 1, platform: "linux".into(), files: out }
    }

    #[test]
    fn every_platform_requires_the_same_kinds_of_runtime() {
        for os in ["linux", "macos", "windows"] {
            let keys: Vec<&str> = requirements(os).iter().map(|r| r.key).collect();
            for wanted in ["engine-sidecar", "ffmpeg", "local-model-runner", "fcc-python", "fcc-site-packages", "tls-certs", "bundle-manifest"] {
                assert!(keys.contains(&wanted), "{os} misses {wanted}");
            }
            let exe = exe_suffix(os);
            let sidecar = requirements(os).into_iter().find(|r| r.key == "engine-sidecar").unwrap();
            assert!(sidecar.candidates[0].ends_with(&format!("ava-engine-sidecar{exe}")));
        }
    }

    #[test]
    fn whisper_binary_and_licence_require_verified_linux_manifest_entries() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        let files = [
            ("bin/whisper-cli", "stub executable"),
            ("licenses/whisper.cpp.LICENSE", "MIT fixture"),
        ];
        let manifest = make_manifest(root, &files);
        let manifest_path = root.join("bundle.manifest.json");
        for os in ["linux", "macos", "windows"] {
            let paths: Vec<String> = requirements(os).into_iter().flat_map(|req| req.candidates).collect();
            for (path, _) in files {
                assert_eq!(paths.iter().any(|candidate| candidate == path), os == "linux");
            }
        }
        fs::write(&manifest_path, serde_json::to_vec(&manifest).unwrap()).unwrap();
        assert!(!doctor_problems(root, "linux").iter().any(|p| p.contains("whisper")));
        let mut missing = manifest;
        missing.files[0].required = false;
        fs::write(&manifest_path, serde_json::to_vec(&missing).unwrap()).unwrap();
        assert!(doctor_problems(root, "linux").iter().any(|p| p == "manifest: bin/whisper-cli: missing required entry"));
    }

    #[test]
    fn a_complete_bundle_passes_and_each_missing_runtime_fails_by_name() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().join("resources");
        // Build a fake bundle with every requirement's first candidate.
        let mut manifest_files: Vec<(String, String)> = Vec::new();
        for req in requirements("linux") {
            if req.key == "bundle-manifest" || req.key == "fcc-site-packages" {
                continue;
            }
            let rel = req.candidates[0].clone();
            let body = format!("stub for {} — {} bytes of filler\n", req.key, 64);
            manifest_files.push((rel, body));
        }
        fs::create_dir_all(root.join("fcc/site-packages")).unwrap();
        fs::write(root.join("fcc/site-packages/mod.py"), "x = 1\n").unwrap();
        let files: Vec<(&str, &str)> = manifest_files.iter().map(|(p, b)| (p.as_str(), b.as_str())).collect();
        let manifest = make_manifest(&root, &files);
        let manifest_path = root.join("bundle.manifest.json");
        fs::write(&manifest_path, serde_json::to_string_pretty(&manifest).unwrap()).unwrap();
        assert!(verify_bundle(&root, "linux").ok);
        assert!(verify_manifest(&root, &manifest).is_empty());

        for req in requirements("linux") {
            if req.key == "bundle-manifest" || req.key == "fcc-site-packages" {
                continue;
            }
            let rel = req.candidates[0].clone();
            let path = root.join(&rel);
            let saved = fs::read(&path).unwrap();
            fs::remove_file(&path).unwrap();
            let report = verify_bundle(&root, "linux");
            assert!(!report.ok, "removing {} still passed", req.key);
            assert!(report.missing.iter().any(|m| m.contains(req.key)), "the failure does not name {}", req.key);
            fs::write(&path, &saved).unwrap();
        }
    }

    #[test]
    fn a_corrupted_file_fails_its_sha_and_a_wrong_size_fails_its_size() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().join("resources");
        let manifest = make_manifest(&root, &[("a.txt", "hello"), ("b.txt", "world")]);
        fs::write(root.join("a.txt"), "hellO").unwrap();
        let problems = verify_manifest(&root, &manifest);
        assert_eq!(problems.len(), 1);
        assert_eq!(problems[0].path, "a.txt");
        assert!(problems[0].reason.contains("sha256"));
        fs::write(root.join("b.txt"), "much longer than before").unwrap();
        let problems = verify_manifest(&root, &manifest);
        assert!(problems.iter().any(|p| p.path == "b.txt" && p.reason.contains("size")));
    }

    proptest! {
        #[test]
        fn a_path_that_leaves_the_install_folder_is_always_a_problem(bad in "(\\.\\./)+[a-z]{1,10}") {
            let dir = tempfile::tempdir().unwrap();
            let root = dir.path().join("resources");
            fs::create_dir_all(&root).unwrap();
            let manifest = BundleManifest {
                version: 1,
                platform: "linux".into(),
                files: vec![ManifestFile { path: bad.clone(), sha256: String::new(), bytes: 0, required: true }],
            };
            let problems = verify_manifest(&root, &manifest);
            prop_assert_eq!(problems.len(), 1);
            prop_assert!(problems[0].reason.contains("unsafe") || problems[0].reason.contains("escapes"));
        }

        #[test]
        fn verify_bundle_never_looks_outside_its_root(body in "[a-z0-9 ]{1,50}") {
            let dir = tempfile::tempdir().unwrap();
            let root = dir.path().join("resources");
            fs::create_dir_all(&root).unwrap();
            let report = verify_bundle(&root, "linux");
            prop_assert!(!report.ok, "an empty bundle cannot pass ({body})");
            for missing in &report.missing {
                prop_assert!(!missing.contains(dir.path().to_str().unwrap_or("")));
            }
        }
    }
}
