//! The user data folder and the only path writer the desktop app uses.
//!
//! Every normal run writes under one root: `~/.avante/desktop` (or
//! `AVA_DATA_DIR` when set, which the smoke tests use). Nothing else is
//! written. `safe_relative` refuses absolute paths and `..`, so a manifest or a
//! journal record can never point outside the folder it belongs to.

use std::fs::{self, File, OpenOptions};
use std::io::Write;
use std::path::{Component, Path, PathBuf};

#[derive(Clone, Debug)]
pub struct UserPaths {
    root: PathBuf,
}

impl UserPaths {
    pub fn new(root: impl Into<PathBuf>) -> Self {
        Self { root: root.into() }
    }

    /// The data folder for this user. `AVA_DATA_DIR` wins so the smoke test can
    /// point the app at a throwaway folder and inspect it.
    pub fn discover() -> Self {
        if let Ok(dir) = std::env::var("AVA_DATA_DIR") {
            if !dir.trim().is_empty() {
                return Self::new(dir);
            }
        }
        let home = std::env::var_os("HOME")
            .or_else(|| std::env::var_os("USERPROFILE"))
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from("."));
        Self::new(home.join(".avante").join("desktop"))
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    /// Create every folder the app may write into. Called once at startup.
    pub fn ensure(&self) -> std::io::Result<()> {
        for dir in [
            self.root.clone(),
            self.memory_dir(),
            self.threads_dir(),
            self.secrets_dir(),
            self.fcc_home(),
            self.llama_home(),
            self.tmp_dir(),
            self.cache_dir(),
            self.updates_dir(),
            self.logs_dir(),
        ] {
            fs::create_dir_all(&dir)?;
        }
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = fs::set_permissions(self.secrets_dir(), fs::Permissions::from_mode(0o700));
            let _ = fs::set_permissions(self.root.clone(), fs::Permissions::from_mode(0o700));
        }
        Ok(())
    }

    pub fn memory_dir(&self) -> PathBuf {
        self.root.join("memory")
    }
    pub fn threads_dir(&self) -> PathBuf {
        self.memory_dir().join("threads")
    }
    pub fn secrets_dir(&self) -> PathBuf {
        self.root.join("secrets")
    }
    pub fn logs_dir(&self) -> PathBuf {
        self.root.join("logs")
    }
    pub fn tmp_dir(&self) -> PathBuf {
        self.root.join("tmp")
    }
    pub fn cache_dir(&self) -> PathBuf {
        self.root.join("cache")
    }
    pub fn updates_dir(&self) -> PathBuf {
        self.root.join("updates")
    }
    pub fn fcc_home(&self) -> PathBuf {
        self.root.join("fcc-home")
    }
    pub fn llama_home(&self) -> PathBuf {
        self.root.join("llama")
    }

    pub fn thread_file(&self) -> PathBuf {
        self.threads_dir().join("main.jsonl")
    }
    pub fn facts_file(&self) -> PathBuf {
        self.memory_dir().join("facts.jsonl")
    }
    pub fn watchers_file(&self) -> PathBuf {
        self.memory_dir().join("watchers.jsonl")
    }
    pub fn settings_file(&self) -> PathBuf {
        self.root.join("settings.json")
    }
    pub fn apps_secrets_file(&self) -> PathBuf {
        self.secrets_dir().join("apps.json")
    }
    pub fn fcc_secrets_file(&self) -> PathBuf {
        self.secrets_dir().join("fcc.json")
    }
    pub fn fcc_pid_file(&self) -> PathBuf {
        self.fcc_home().join("fcc.pid")
    }
    pub fn fcc_log_file(&self) -> PathBuf {
        self.logs_dir().join("fcc.log")
    }
    pub fn llama_log_file(&self) -> PathBuf {
        self.logs_dir().join("llama.log")
    }
    pub fn install_marker_file(&self) -> PathBuf {
        self.root.join(".installed")
    }

    /// Append one line to a file under the data root, creating parents.
    /// Returns the bytes written. The newline guard keeps one record per line.
    pub fn append_line(&self, relative: &str, line: &str) -> Result<(), String> {
        if line.contains('\n') || line.contains('\r') {
            return Err("paths: one record is one line".into());
        }
        let rel = safe_relative(relative).ok_or_else(|| format!("paths: refused path {relative}"))?;
        let path = self.root.join(rel);
        if !is_within(&self.root, &path) {
            return Err("paths: refused path outside the data folder".into());
        }
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("paths: cannot create {}: {e}", parent.display()))?;
        }
        let mut file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&path)
            .map_err(|e| format!("paths: cannot open {}: {e}", path.display()))?;
        writeln!(file, "{line}").map_err(|e| format!("paths: cannot write {}: {e}", path.display()))
    }

    /// Write a whole small file under the data root (creating parents).
    pub fn write_file(&self, relative: &str, content: &str) -> Result<PathBuf, String> {
        let rel = safe_relative(relative).ok_or_else(|| format!("paths: refused path {relative}"))?;
        let path = self.root.join(rel);
        if !is_within(&self.root, &path) {
            return Err("paths: refused path outside the data folder".into());
        }
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("paths: cannot create {}: {e}", parent.display()))?;
        }
        let mut file = File::create(&path).map_err(|e| format!("paths: cannot create {}: {e}", path.display()))?;
        file.write_all(content.as_bytes())
            .map_err(|e| format!("paths: cannot write {}: {e}", path.display()))?;
        Ok(path)
    }

    /// Read a file under the data root, or `None` when it does not exist yet.
    pub fn read_file(&self, relative: &str) -> Result<Option<String>, String> {
        let rel = safe_relative(relative).ok_or_else(|| format!("paths: refused path {relative}"))?;
        let path = self.root.join(rel);
        if !is_within(&self.root, &path) {
            return Err("paths: refused path outside the data folder".into());
        }
        match fs::read_to_string(&path) {
            Ok(text) => Ok(Some(text)),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(format!("paths: cannot read {}: {e}", path.display())),
        }
    }

    /// The relative path from the root, for a path already inside it.
    pub fn relative(&self, path: &Path) -> Option<String> {
        let root = self.root.canonicalize().unwrap_or_else(|_| self.root.clone());
        let full = path.canonicalize().ok()?;
        let rel = full.strip_prefix(&root).ok()?;
        Some(rel.to_string_lossy().replace('\\', "/"))
    }
}

/// A relative path with only normal components: no root, no prefix, no `..`.
pub fn safe_relative(value: &str) -> Option<PathBuf> {
    if value.trim().is_empty() || value.contains('\0') {
        return None;
    }
    let candidate = Path::new(value);
    if candidate.is_absolute() {
        return None;
    }
    let mut out = PathBuf::new();
    for component in candidate.components() {
        match component {
            Component::Normal(part) => out.push(part),
            Component::CurDir => {}
            _ => return None,
        }
    }
    if out.as_os_str().is_empty() {
        None
    } else {
        Some(out)
    }
}

/// True when `candidate` is `root` or inside it, without following symlinks.
pub fn is_within(root: &Path, candidate: &Path) -> bool {
    candidate.starts_with(root)
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    #[test]
    fn the_data_folder_layout_is_inside_the_root() {
        let paths = UserPaths::new("/tmp/ava-desktop-test");
        for file in [
            paths.thread_file(),
            paths.facts_file(),
            paths.watchers_file(),
            paths.settings_file(),
            paths.apps_secrets_file(),
            paths.fcc_secrets_file(),
            paths.fcc_log_file(),
        ] {
            assert!(is_within(paths.root(), &file), "{} escaped the root", file.display());
        }
    }

    #[test]
    fn ensure_creates_only_under_the_root() {
        let dir = tempfile::tempdir().unwrap();
        let paths = UserPaths::new(dir.path().join("data"));
        paths.ensure().unwrap();
        paths.append_line("memory/threads/main.jsonl", "{\"a\":1}").unwrap();
        paths.write_file("settings.json", "{}").unwrap();
        let mut seen = vec![];
        fn walk(dir: &Path, out: &mut Vec<PathBuf>) {
            for entry in fs::read_dir(dir).unwrap() {
                let entry = entry.unwrap();
                let path = entry.path();
                if path.is_dir() {
                    walk(&path, out);
                } else {
                    out.push(path);
                }
            }
        }
        walk(dir.path(), &mut seen);
        assert!(!seen.is_empty());
        for path in &seen {
            assert!(path.starts_with(dir.path().join("data")), "{} escaped", path.display());
        }
    }

    proptest! {
        #[test]
        fn a_path_with_parent_or_root_is_refused(raw in ".{0,40}") {
            // A generated string never escapes through safe_relative: either it
            // is refused, or joining it stays inside the root.
            if let Some(rel) = safe_relative(&raw) {
                prop_assert!(!rel.is_absolute());
                prop_assert!(!rel.components().any(|c| matches!(c, Component::ParentDir | Component::RootDir | Component::Prefix(_))));
            }
        }

        #[test]
        fn parent_components_are_always_refused(a in "[a-z]{1,8}", b in "[a-z]{1,8}") {
            let with_parent = format!("../{}", a);
            prop_assert!(safe_relative(&with_parent).is_none());
            let nested = format!("{}/../../{}", a, b);
            prop_assert!(safe_relative(&nested).is_none());
            let rooted = format!("/{}", a);
            prop_assert!(safe_relative(&rooted).is_none());
            let plain = format!("{}/{}", a, b);
            prop_assert!(safe_relative(&plain).is_some());
        }
    }
}
