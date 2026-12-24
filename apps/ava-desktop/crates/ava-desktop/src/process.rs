//! Everything the desktop app runs or reaches for, resolved from the install
//! folder only: the Avante engine sidecar, the bundled FCC CPython runtime,
//! static ffmpeg, llama-server, the TLS CA bundle, the bundled HTTP client and
//! the auto-update download. Nothing here looks a tool up on `PATH` except the
//! bundled directories it puts first itself.

use ava_core::apps::redact_text;
use ava_core::bundle::{self, BundleReport};
use ava_core::models::{route_guard, FccConfig, Route};
use ava_core::paths::UserPaths;
use ava_core::update::{accept_update, asset_for_platform, is_newer, pinned_update_public_key, Release};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::fs::{self, File, OpenOptions};
use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};
use std::time::{Duration, Instant};

pub fn os_name() -> &'static str {
    if cfg!(target_os = "windows") {
        "windows"
    } else if cfg!(target_os = "macos") {
        "macos"
    } else {
        "linux"
    }
}

fn exe_name(base: &str) -> String {
    if cfg!(windows) {
        format!("{base}.exe")
    } else {
        base.to_string()
    }
}

#[derive(Clone, Debug)]
pub struct Resources {
    pub root: PathBuf,
}

impl Resources {
    /// Find the bundled resources folder. Installed layouts:
    /// - Linux: `<prefix>/lib/ava-desktop/resources` next to the binary
    /// - Windows: `<install>\resources` next to `ava-desktop.exe`
    /// - macOS: `Ava Desktop.app/Contents/Resources` (sibling of `MacOS/`)
    /// `AVA_RESOURCE_DIR` overrides all of them for the tests.
    pub fn discover() -> Self {
        if let Ok(dir) = std::env::var("AVA_RESOURCE_DIR") {
            if !dir.trim().is_empty() {
                return Self { root: PathBuf::from(dir) };
            }
        }
        if let Ok(exe) = std::env::current_exe() {
            if let Some(dir) = exe.parent() {
                let candidates = [dir.join("resources"), dir.parent().map(|p| p.join("Resources")).unwrap_or_default()];
                for candidate in candidates {
                    if candidate.join("bundle.manifest.json").is_file() {
                        return Self { root: candidate };
                    }
                }
                return Self { root: dir.join("resources") };
            }
        }
        Self { root: PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../resources") }
    }

    pub fn bin_dir(&self) -> PathBuf {
        self.root.join("bin")
    }
    pub fn python_dir(&self) -> PathBuf {
        self.root.join("fcc/python")
    }
    pub fn python_bin_dir(&self) -> PathBuf {
        if cfg!(windows) {
            self.python_dir()
        } else {
            self.python_dir().join("bin")
        }
    }
    pub fn python(&self) -> PathBuf {
        let candidates: Vec<PathBuf> = if cfg!(windows) {
            vec![
                self.python_dir().join("python.exe"),
                self.python_dir().join("python3.12.exe"),
            ]
        } else {
            vec![
                self.python_dir().join("bin/python3.12"),
                self.python_dir().join("bin/python3"),
            ]
        };
        candidates
            .iter()
            .find(|p| p.is_file())
            .cloned()
            .unwrap_or_else(|| candidates[0].clone())
    }
    pub fn sidecar(&self) -> PathBuf {
        self.bin_dir().join(exe_name("ava-engine-sidecar"))
    }
    pub fn ffmpeg(&self) -> PathBuf {
        self.bin_dir().join(exe_name("ffmpeg"))
    }
    pub fn llama_server(&self) -> PathBuf {
        self.bin_dir().join(exe_name("llama-server"))
    }
    pub fn fcc_src(&self) -> PathBuf {
        self.root.join("fcc/src")
    }
    pub fn fcc_site_packages(&self) -> PathBuf {
        self.root.join("fcc/site-packages")
    }
    pub fn fcc_launcher(&self) -> PathBuf {
        self.root.join("fcc/run_fcc.py")
    }
    pub fn certs_file(&self) -> PathBuf {
        self.root.join("certs/cacert.pem")
    }
}

fn path_sep() -> &'static str {
    if cfg!(windows) {
        ";"
    } else {
        ":"
    }
}

/// The environment every child process gets. `PATH` contains only the bundled
/// directories (plus System32 on Windows, which is the OS itself), HOME points
/// inside the user data folder so FCC's `Path.home()/.fcc` never touches the
/// real home, and TMPDIR / XDG dirs are inside the data folder too.
pub fn child_env(res: &Resources, data: &UserPaths) -> Vec<(String, String)> {
    let mut env: Vec<(String, String)> = Vec::new();
    for key in [
        "SYSTEMROOT",
        "WINDIR",
        "LANG",
        "LC_ALL",
        "DISPLAY",
        "WAYLAND_DISPLAY",
        "XDG_RUNTIME_DIR",
        "DBUS_SESSION_BUS_ADDRESS",
    ] {
        if let Ok(value) = std::env::var(key) {
            if !value.is_empty() {
                env.push((key.to_string(), value));
            }
        }
    }
    let home = data.fcc_home();
    let tmp = data.tmp_dir();
    let mut path_parts = vec![res.bin_dir().display().to_string(), res.python_bin_dir().display().to_string()];
    if cfg!(windows) {
        if let Ok(root) = std::env::var("SYSTEMROOT") {
            path_parts.push(format!("{root}\\System32"));
        }
    }
    let python_lib = res.python_dir().join("lib");
    let mut lib_path = vec![res.bin_dir().display().to_string()];
    if python_lib.is_dir() {
        lib_path.push(python_lib.display().to_string());
    }
    let mut envs = vec![
        ("PATH".to_string(), path_parts.join(path_sep())),
        ("HOME".to_string(), home.display().to_string()),
        ("USERPROFILE".to_string(), home.display().to_string()),
        ("TMPDIR".to_string(), tmp.display().to_string()),
        ("TMP".to_string(), tmp.display().to_string()),
        ("TEMP".to_string(), tmp.display().to_string()),
        ("XDG_CACHE_HOME".to_string(), data.cache_dir().display().to_string()),
        ("XDG_CONFIG_HOME".to_string(), data.root().join("config").display().to_string()),
        ("XDG_DATA_HOME".to_string(), data.root().join("share").display().to_string()),
        ("XDG_STATE_HOME".to_string(), data.root().join("state").display().to_string()),
        ("LD_LIBRARY_PATH".to_string(), lib_path.join(path_sep())),
        ("DYLD_LIBRARY_PATH".to_string(), lib_path.join(path_sep())),
        (
            "PYTHONPATH".to_string(),
            format!("{}{}{}", res.fcc_src().display(), path_sep(), res.fcc_site_packages().display()),
        ),
        ("PYTHONDONTWRITEBYTECODE".to_string(), "1".to_string()),
        ("PYTHONNOUSERSITE".to_string(), "1".to_string()),
        (
            "MESA_SHADER_CACHE_DIR".to_string(),
            data.cache_dir().join("mesa").display().to_string(),
        ),
        (
            "__GL_SHADER_DISK_CACHE_PATH".to_string(),
            data.cache_dir().join("gl").display().to_string(),
        ),
    ];
    env.append(&mut envs);
    env
}

fn merge_env(cmd: &mut Command, envs: &[(String, String)]) {
    cmd.env_clear();
    for (key, value) in envs {
        cmd.env(key, value);
    }
}

pub fn run_with_timeout(
    program: &Path,
    args: &[&str],
    envs: &[(String, String)],
    timeout: Duration,
) -> Result<(i32, String, String), String> {
    let mut cmd = Command::new(program);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    merge_env(&mut cmd, envs);
    let mut child = cmd.spawn().map_err(|e| format!("cannot start {}: {e}", program.display()))?;
    let started = Instant::now();
    loop {
        match child.try_wait() {
            Ok(Some(_)) => break,
            Ok(None) => {
                if started.elapsed() >= timeout {
                    let _ = child.kill();
                    let _ = child.wait();
                    return Err(format!("timed out after {}s", timeout.as_secs()));
                }
                std::thread::sleep(Duration::from_millis(40));
            }
            Err(e) => return Err(format!("wait failed: {e}")),
        }
    }
    let output = child.wait_with_output().map_err(|e| format!("cannot read output: {e}"))?;
    let code = output.status.code().unwrap_or(-1);
    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    Ok((code, stdout, stderr))
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Check {
    pub key: String,
    pub ok: bool,
    pub detail: String,
    pub path: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct DoctorReport {
    pub ok: bool,
    pub platform: String,
    pub resources: String,
    pub checks: Vec<Check>,
    pub problems: Vec<String>,
}

/// Check every bundled file and run each bundled binary, all resolved from the
/// install folder with no `PATH` lookup. This is the machine-checkable form of
/// "every runtime dependency is inside the installer".
pub fn doctor(res: &Resources, data: &UserPaths) -> DoctorReport {
    let mut problems = bundle::doctor_problems(&res.root, os_name());
    let bundle_verified = problems.is_empty();
    let report: BundleReport = bundle::verify_bundle(&res.root, os_name());
    let mut checks: Vec<Check> = Vec::new();
    for item in &report.found {
        checks.push(Check {
            key: format!("bundle:{}", item.key),
            ok: true,
            detail: format!("{} bytes", item.bytes),
            path: item.path.display().to_string(),
        });
    }
    for missing in &report.missing {
        checks.push(Check { key: "bundle:missing".into(), ok: false, detail: missing.clone(), path: String::new() });
    }

    // The engine sidecar answers with the deterministic engine probe.
    let sidecar = res.sidecar();
    let envs = child_env(res, data);
    match run_with_timeout(&sidecar, &["ping"], &envs, Duration::from_secs(6)) {
        Ok((0, stdout, _)) => match serde_json::from_str::<Value>(&stdout) {
            Ok(doc) if doc["ok"] == true => checks.push(Check {
                key: "run:sidecar".into(),
                ok: true,
                detail: format!(
                    "avante-engine probe height={}cm biome={}",
                    doc["probe"]["height_cm"], doc["probe"]["biome_index"]
                ),
                path: sidecar.display().to_string(),
            }),
            Ok(doc) => {
                let detail = format!("sidecar answered not ok: {doc}");
                problems.push(format!("run:sidecar: {detail}"));
                checks.push(Check { key: "run:sidecar".into(), ok: false, detail, path: sidecar.display().to_string() });
            }
            Err(e) => {
                let detail = format!("sidecar output is not JSON: {e}");
                problems.push(format!("run:sidecar: {detail}"));
                checks.push(Check { key: "run:sidecar".into(), ok: false, detail, path: sidecar.display().to_string() });
            }
        },
        Ok((code, _, err)) => {
            let detail = format!("sidecar ping exited {code}: {}", first_line(&err));
            problems.push(format!("run:sidecar: {detail}"));
            checks.push(Check { key: "run:sidecar".into(), ok: false, detail, path: sidecar.display().to_string() });
        }
        Err(e) => {
            problems.push(format!("run:sidecar: {e}"));
            checks.push(Check { key: "run:sidecar".into(), ok: false, detail: e, path: sidecar.display().to_string() });
        }
    }

    // Static ffmpeg.
    let ffmpeg = res.ffmpeg();
    match run_with_timeout(&ffmpeg, &["-version"], &envs, Duration::from_secs(6)) {
        Ok((0, stdout, _)) if stdout.to_ascii_lowercase().contains("ffmpeg version") => checks.push(Check {
            key: "run:ffmpeg".into(),
            ok: true,
            detail: first_line(&stdout),
            path: ffmpeg.display().to_string(),
        }),
        other => {
            let detail = match other {
                Ok((code, out, err)) => format!("ffmpeg exited {code}: {}", first_line(&format!("{out}{err}"))),
                Err(e) => e,
            };
            problems.push(format!("run:ffmpeg: {detail}"));
            checks.push(Check { key: "run:ffmpeg".into(), ok: false, detail, path: ffmpeg.display().to_string() });
        }
    }

    // Probe only the resolved, hash-checked installer binary, without a model.
    if os_name() == "linux" && bundle_verified {
        if let Some(tool) = report.found.iter().find(|item| item.key == "whisper-cli") {
            let (ok, detail) = match run_with_timeout(&tool.path, &["--version"], &envs, Duration::from_secs(6)) {
                Ok((0, stdout, _)) if stdout.starts_with("whisper.cpp version: ") => {
                    (true, first_line(&stdout))
                }
                Ok((code, stdout, stderr)) => {
                    (false, format!("whisper-cli exited {code}: {}", first_line(&format!("{stdout}{stderr}"))))
                }
                Err(error) => (false, error),
            };
            if !ok {
                problems.push(format!("run:whisper-cli: {detail}"));
            }
            checks.push(Check {
                key: "run:whisper-cli".into(),
                ok,
                detail,
                path: tool.path.display().to_string(),
            });
        }
    }

    // The local model runner (llama.cpp server). It only needs to start and
    // name itself; weights are the user's.
    let llama = res.llama_server();
    match run_with_timeout(&llama, &["--version"], &envs, Duration::from_secs(8)) {
        Ok((code, stdout, stderr)) => {
            let text = format!("{stdout}{stderr}");
            let lower = text.to_ascii_lowercase();
            let ok = code == 0 || (lower.contains("llama") && (lower.contains("version") || lower.contains("usage")));
            let detail = first_line(&text);
            if ok {
                checks.push(Check { key: "run:local-runner".into(), ok: true, detail, path: llama.display().to_string() });
            } else {
                let detail = format!("llama-server exited {code}: {}", first_line(&text));
                problems.push(format!("run:local-runner: {detail}"));
                checks.push(Check { key: "run:local-runner".into(), ok: false, detail, path: llama.display().to_string() });
            }
        }
        Err(e) => {
            problems.push(format!("run:local-runner: {e}"));
            checks.push(Check { key: "run:local-runner".into(), ok: false, detail: e, path: llama.display().to_string() });
        }
    }

    // The bundled CPython runtime, then the FCC imports from bundled packages.
    let python = res.python();
    match run_with_timeout(
        &python,
        &["-c", "import sys; print(sys.version.split()[0])"],
        &envs,
        Duration::from_secs(10),
    ) {
        Ok((0, stdout, _)) if stdout.trim().starts_with('3') => checks.push(Check {
            key: "run:fcc-python".into(),
            ok: true,
            detail: format!("python {}", stdout.trim()),
            path: python.display().to_string(),
        }),
        other => {
            let detail = match other {
                Ok((code, out, err)) => format!("python exited {code}: {}", first_line(&format!("{out}{err}"))),
                Err(e) => e,
            };
            problems.push(format!("run:fcc-python: {detail}"));
            checks.push(Check { key: "run:fcc-python".into(), ok: false, detail, path: python.display().to_string() });
        }
    }
    match run_with_timeout(
        &python,
        &["-c", "import free_claude_code, fastapi, uvicorn, pydantic; print('fcc imports ok')"],
        &envs,
        Duration::from_secs(20),
    ) {
        Ok((0, stdout, _)) if stdout.contains("fcc imports ok") => checks.push(Check {
            key: "run:fcc-imports".into(),
            ok: true,
            detail: "free_claude_code + fastapi + uvicorn import from bundled packages".into(),
            path: res.fcc_site_packages().display().to_string(),
        }),
        other => {
            let detail = match other {
                Ok((code, out, err)) => format!("imports exited {code}: {}", first_line(&format!("{out}{err}"))),
                Err(e) => e,
            };
            problems.push(format!("run:fcc-imports: {detail}"));
            checks.push(Check {
                key: "run:fcc-imports".into(),
                ok: false,
                detail,
                path: res.fcc_site_packages().display().to_string(),
            });
        }
    }

    // The bundled TLS root bundle must actually hold roots.
    match fs::read_to_string(res.certs_file()) {
        Ok(pem) => {
            let count = pem.matches("BEGIN CERTIFICATE").count();
            if count > 50 {
                checks.push(Check {
                    key: "run:tls-certs".into(),
                    ok: true,
                    detail: format!("{count} CA certificates in the bundled bundle"),
                    path: res.certs_file().display().to_string(),
                });
            } else {
                let detail = format!("only {count} certificates in the bundled CA bundle");
                problems.push(format!("run:tls-certs: {detail}"));
                checks.push(Check { key: "run:tls-certs".into(), ok: false, detail, path: res.certs_file().display().to_string() });
            }
        }
        Err(e) => {
            let detail = format!("cannot read the bundled CA bundle: {e}");
            problems.push(format!("run:tls-certs: {detail}"));
            checks.push(Check { key: "run:tls-certs".into(), ok: false, detail, path: res.certs_file().display().to_string() });
        }
    }

    DoctorReport {
        ok: problems.is_empty() && checks.iter().all(|c| c.ok),
        platform: os_name().to_string(),
        resources: res.root.display().to_string(),
        checks,
        problems,
    }
}

fn first_line(text: &str) -> String {
    text.lines().find(|l| !l.trim().is_empty()).unwrap_or("").trim().chars().take(160).collect()
}

/* ------------------------------ the sidecar ------------------------------ */

pub struct Sidecar {
    child: Child,
    stdin: ChildStdin,
    stdout: BufReader<ChildStdout>,
    next_id: u64,
}

impl Sidecar {
    pub fn start(res: &Resources, data: &UserPaths) -> Result<Self, String> {
        let exe = res.sidecar();
        if !exe.is_file() {
            return Err(format!("engine sidecar missing at {}", exe.display()));
        }
        let mut cmd = Command::new(&exe);
        cmd.args(["serve", "--data-dir"])
            .arg(data.root())
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null());
        merge_env(&mut cmd, &child_env(res, data));
        let mut child = cmd.spawn().map_err(|e| format!("cannot start the engine sidecar: {e}"))?;
        let stdin = child.stdin.take().ok_or("the sidecar has no stdin")?;
        let stdout = BufReader::new(child.stdout.take().ok_or("the sidecar has no stdout")?);
        let mut sidecar = Self { child, stdin, stdout, next_id: 1 };
        let reply = sidecar.request(json!({"cmd": "ping"}))?;
        if reply["ok"] != true {
            return Err(format!("the engine sidecar did not answer ping: {reply}"));
        }
        Ok(sidecar)
    }

    pub fn request(&mut self, mut request: Value) -> Result<Value, String> {
        let id = self.next_id;
        self.next_id += 1;
        request["id"] = json!(id);
        let line = serde_json::to_string(&request).map_err(|e| format!("sidecar request: {e}"))?;
        writeln!(self.stdin, "{line}").map_err(|e| format!("sidecar write: {e}"))?;
        self.stdin.flush().map_err(|e| format!("sidecar flush: {e}"))?;
        let mut buf = String::new();
        let n = self.stdout.read_line(&mut buf).map_err(|e| format!("sidecar read: {e}"))?;
        if n == 0 {
            return Err("the engine sidecar closed its output".into());
        }
        let reply: Value = serde_json::from_str(buf.trim()).map_err(|e| format!("sidecar reply is not JSON: {e}"))?;
        if reply["id"] != json!(id) {
            return Err("the engine sidecar answered out of order".into());
        }
        Ok(reply)
    }

    pub fn status_line(&mut self) -> String {
        match self.request(json!({"cmd": "caps"})) {
            Ok(reply) if reply["ok"] == true => format!(
                "up · avante-engine · {} commands · {}",
                reply["result"]["commands"].as_array().map(|a| a.len()).unwrap_or(0),
                reply["result"]["version"].as_str().unwrap_or("?")
            ),
            Ok(reply) => format!("error: {}", reply["error"].as_str().unwrap_or("no answer")),
            Err(e) => format!("error: {e}"),
        }
    }
}

impl Drop for Sidecar {
    fn drop(&mut self) {
        let _ = writeln!(self.stdin, "{}", json!({"cmd": "quit"}));
        let _ = self.stdin.flush();
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

/* ------------------------------ model keys ------------------------------- */

pub type ProviderKeys = BTreeMap<String, Vec<String>>;

fn normalize_keys(value: &Value) -> Vec<String> {
    let list: Vec<Value> = if let Some(arr) = value.as_array() {
        arr.clone()
    } else if let Some(arr) = value.get("keys").and_then(|v| v.as_array()) {
        arr.clone()
    } else {
        vec![value.clone()]
    };
    list.into_iter()
        .filter_map(|v| v.as_str().map(|s| s.trim().to_string()))
        .filter(|s| !s.is_empty())
        .collect()
}

/// Read the FCC key store `{version:1, providers:{ id: [keys] }}`.
pub fn load_fcc_keys(data: &UserPaths) -> ProviderKeys {
    let Ok(Some(text)) = data.read_file("secrets/fcc.json") else { return BTreeMap::new() };
    let Ok(doc) = serde_json::from_str::<Value>(&text) else { return BTreeMap::new() };
    let Some(providers) = doc.get("providers").and_then(|v| v.as_object()) else { return BTreeMap::new() };
    let mut out = BTreeMap::new();
    for (id, value) in providers {
        let keys = normalize_keys(value);
        if !keys.is_empty() {
            out.insert(id.clone(), keys);
        }
    }
    out
}

fn write_private_json(path: &Path, doc: &Value) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("secrets: cannot create {}: {e}", parent.display()))?;
    }
    let body = serde_json::to_string_pretty(doc).map_err(|e| format!("secrets: {e}"))?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, body.as_bytes()).map_err(|e| format!("secrets: cannot write: {e}"))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(&tmp, fs::Permissions::from_mode(0o600));
    }
    fs::rename(&tmp, path).map_err(|e| format!("secrets: cannot save: {e}"))?;
    Ok(())
}

/// Save one model provider key (one per call; an existing key list is replaced
/// only when the same key is added again, so the list stays unique).
pub fn save_fcc_key(data: &UserPaths, provider: &str, key: &str) -> Result<(), String> {
    let id = provider.trim();
    let value = key.trim();
    if id.is_empty() || !id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_') {
        return Err("models: provider id is lowercase letters, digits and underscore".into());
    }
    if value.len() < 4 || value.contains('\n') || value.contains('\r') {
        return Err("models: a key is at least 4 characters on one line".into());
    }
    let path = data.fcc_secrets_file();
    let mut providers: serde_json::Map<String, Value> = match fs::read_to_string(&path) {
        Ok(text) => serde_json::from_str::<Value>(&text)
            .ok()
            .and_then(|doc| doc.get("providers").and_then(|p| p.as_object()).cloned())
            .unwrap_or_default(),
        Err(_) => serde_json::Map::new(),
    };
    let mut keys = providers.get(id).map(normalize_keys).unwrap_or_default();
    if !keys.iter().any(|k| k == value) {
        keys.push(value.to_string());
    }
    providers.insert(id.to_string(), json!(keys));
    write_private_json(&path, &json!({"version": 1, "providers": providers}))
}

fn env_or_secret(fcc: &FccConfig, data: &UserPaths, route: &Route) -> Option<String> {
    if let Ok(value) = std::env::var(&route.key_env) {
        if !value.trim().is_empty() {
            return Some(value.trim().to_string());
        }
    }
    let keys = load_fcc_keys(data);
    keys.get(&route.provider_id)
        .or_else(|| keys.get(&route.key_env))
        .and_then(|list| list.first().cloned())
}

pub fn route_has_key(fcc: &FccConfig, data: &UserPaths, route: &Route) -> bool {
    env_or_secret(fcc, data, route).is_some()
}

/* ---------------------------- FCC / llama.md ----------------------------- */

fn open_log(path: &Path) -> Result<File, String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("logs: cannot create {}: {e}", parent.display()))?;
    }
    OpenOptions::new()
        .create(true)
        .append(true)
        .open(path)
        .map_err(|e| format!("logs: cannot open {}: {e}", path.display()))
}

/// The environment the bundled FCC router runs with, matching
/// `scripts/lib/fcc-runtime.mjs` (loopback, no messaging, free coding order).
pub fn fcc_child_env(res: &Resources, data: &UserPaths, fcc: &FccConfig) -> Vec<(String, String)> {
    let mut envs = child_env(res, data);
    let push = |envs: &mut Vec<(String, String)>, key: &str, value: &str| envs.push((key.to_string(), value.to_string()));
    push(&mut envs, "HOST", &fcc.service.host);
    push(&mut envs, "PORT", &fcc.service.port.to_string());
    push(&mut envs, "FCC_OPEN_BROWSER", "false");
    push(&mut envs, "PROXY_AUTH_ENABLED", "false");
    push(&mut envs, "MESSAGING_PLATFORM", "none");
    push(&mut envs, "VOICE_NOTE_ENABLED", "false");
    push(&mut envs, "LOG_LEVEL", "INFO");
    push(&mut envs, "LOG_RAW_API_PAYLOADS", "false");
    push(&mut envs, "LOG_RAW_SSE_EVENTS", "false");
    let coding: Vec<&Route> = fcc.routes_for("coding").into_iter().filter(|r| r.tier == "free").collect();
    if let Some(lead) = coding.first() {
        push(&mut envs, "MODEL", &lead.fcc_model);
        let rest: Vec<Value> = coding.iter().skip(1).map(|r| json!({"model": r.fcc_model})).collect();
        push(&mut envs, "MODEL_FALLBACKS", &serde_json::to_string(&rest).unwrap_or_else(|_| "[]".into()));
    }
    let keys = load_fcc_keys(data);
    for provider in &fcc.secrets.providers {
        if let Ok(value) = std::env::var(&provider.env) {
            if !value.trim().is_empty() {
                push(&mut envs, &provider.env, value.trim());
                continue;
            }
        }
        if let Some(list) = keys.get(&provider.id) {
            if !list.is_empty() {
                push(&mut envs, &provider.env, &serde_json::to_string(list).unwrap_or_default());
            }
        }
    }
    envs
}

/// Start the bundled FCC router. Does not wait: the Bots tab polls its port.
pub fn start_fcc(res: &Resources, data: &UserPaths, fcc: &FccConfig) -> Result<Child, String> {
    if remote_offline() { return Err("AVA_OFFLINE disables remote FCC".into()); }
    let python = res.python();
    let launcher = res.fcc_launcher();
    if !python.is_file() {
        return Err(format!("bundled FCC python missing at {}", python.display()));
    }
    if !launcher.is_file() {
        return Err(format!("bundled FCC launcher missing at {}", launcher.display()));
    }
    let log = open_log(&data.fcc_log_file())?;
    let log2 = log.try_clone().map_err(|e| format!("fcc log: {e}"))?;
    let mut cmd = Command::new(&python);
    cmd.arg(&launcher)
        .current_dir(data.fcc_home())
        .stdin(Stdio::null())
        .stdout(Stdio::from(log))
        .stderr(Stdio::from(log2));
    merge_env(&mut cmd, &fcc_child_env(res, data, fcc));
    cmd.spawn().map_err(|e| format!("cannot start the bundled FCC router: {e}"))
}

/// A local route exists only while Ava owns the supervised runner.
pub struct LocalRunner {
    child: Option<Child>,
    port: u16,
    key: String,
    _key_file: tempfile::NamedTempFile,
    timeout: Duration,
}

impl LocalRunner {
    pub fn port(&self) -> u16 { self.port }
    pub fn running(&mut self) -> bool { child_running(&mut self.child) }

    pub fn prepare(&mut self, candidates: Vec<String>, user: &str) -> Result<LocalChatCall, String> {
        let required = candidates.last().ok_or("local runner has no required prompt")?;
        if required.len().saturating_add(user.len()) > ava_core::chat::LOCAL_MAX_REQUEST_BYTES
            || candidates.len() > 4
        {
            return Err("local chat request exceeds the local transport size limit with rules and your message intact; nothing was sent".into());
        }
        if !self.running() {
            return Err("local runner stopped; start it in Bots with your GGUF".into());
        }
        Ok(LocalChatCall {
            port: self.port,
            key: self.key.clone(),
            candidates,
            user: user.to_owned(),
            timeout: self.timeout,
        })
    }

    #[cfg(test)]
    pub fn fixture(child: Child, port: u16, key: &str) -> Self {
        Self { child: Some(child), port, key: key.into(), _key_file: tempfile::NamedTempFile::new().unwrap(), timeout: Duration::from_secs(1) }
    }
}
impl Drop for LocalRunner {
    fn drop(&mut self) { stop_child(&mut self.child); }
}

/// Private per-process listener credential. Never return it in errors or
/// place it in command-line arguments. The file is removed on runner drop.
pub fn start_llama(res: &Resources, data: &UserPaths, model: &Path) -> Result<LocalRunner, String> {
    let exe = res.llama_server();
    if !exe.is_file() { return Err("bundled llama-server missing".into()); }
    if !model.is_file() || !model.extension().is_some_and(|ext| ext.eq_ignore_ascii_case("gguf")) {
        return Err("choose an existing local .gguf model file in Bots".into());
    }
    let model = model.canonicalize().map_err(|_| "cannot resolve local GGUF model".to_string())?;
    let listener = std::net::TcpListener::bind((std::net::Ipv4Addr::LOCALHOST, 0))
        .map_err(|_| "cannot allocate local runner port".to_string())?;
    let port = listener.local_addr().map_err(|_| "cannot resolve local runner port".to_string())?.port();
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|_| "cannot create local runner credential".to_string())?;
    let key = bytes.iter().map(|byte| format!("{byte:02x}")).collect::<Vec<_>>().join("");
    let mut key_file = tempfile::NamedTempFile::new_in(data.tmp_dir())
        .map_err(|_| "cannot create local runner credential file".to_string())?;
    writeln!(key_file, "{key}").map_err(|_| "cannot write local runner credential file".to_string())?;
    key_file.flush().map_err(|_| "cannot flush local runner credential file".to_string())?;
    let log = open_log(&data.llama_log_file())?;
    let log2 = log.try_clone().map_err(|_| "cannot open local runner log".to_string())?;
    let mut cmd = Command::new(&exe);
    cmd.arg("-m")
        .arg(model)
        .args(["--host", "127.0.0.1", "--port", &port.to_string(), "--ctx-size", &ava_core::chat::LOCAL_CONTEXT_TOKENS.to_string(), "--parallel", "1", "--no-context-shift", "--alias", "ava-local", "--log-disable"])
        .arg("--api-key-file").arg(key_file.path())
        .current_dir(data.llama_home())
        .stdin(Stdio::null())
        .stdout(Stdio::from(log))
        .stderr(Stdio::from(log2));
    merge_env(&mut cmd, &child_env(res, data));
    drop(listener);
    let child = cmd.spawn().map_err(|_| "cannot start bundled llama-server".to_string())?;
    Ok(LocalRunner { child: Some(child), port, key, _key_file: key_file, timeout: Duration::from_secs(120) })
}

pub struct LocalChatCall {
    port: u16,
    key: String,
    candidates: Vec<String>,
    user: String,
    timeout: Duration,
}

// The pinned b12977 runner reports both the actual slot context and exact
// chat-template-aware input token count. Bound metadata responses and never
// report their raw contents (which could contain model paths or template text).
fn local_metadata(response: reqwest::blocking::Response, why: &str) -> Result<Value, String> {
    let failure = || format!("local runner {why}; no remote fallback");
    if !response.status().is_success() {
        return Err(failure());
    }
    const MAX_META: u64 = 256 * 1024;
    let mut bytes = Vec::new();
    response.take(MAX_META + 1).read_to_end(&mut bytes).map_err(|_| failure())?;
    if bytes.len() as u64 > MAX_META {
        return Err(failure());
    }
    serde_json::from_slice(&bytes).map_err(|_| failure())
}

/// The fixed numeric loopback address never uses proxies or redirects.
/// Verify the runner alias and credential before sharing the prompt.
pub fn perform_local_chat(call: &LocalChatCall) -> Result<String, String> {
    let client = reqwest::blocking::Client::builder()
        .timeout(call.timeout)
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .build().map_err(|_| "local runner client unavailable".to_string())?;
    let url = format!("http://127.0.0.1:{}", call.port);
    let health = client.get(format!("{url}/health")).send()
        .map_err(|_| "local runner unreachable or timed out".to_string())?;
    if !health.status().is_success() { return Err("local runner is not ready; wait and try again".into()); }
    // An unprotected listener is not our runner, even if the port was reused.
    let unauth = client.get(format!("{url}/v1/models")).send()
        .map_err(|_| "local runner identity check failed".to_string())?;
    if unauth.status() != reqwest::StatusCode::UNAUTHORIZED {
        return Err("local runner identity check refused; restart it in Bots".into());
    }
    let models = client.get(format!("{url}/v1/models")).bearer_auth(&call.key).send()
        .map_err(|_| "local runner identity check failed".to_string())?;
    if !models.status().is_success() { return Err("local runner identity check refused".into()); }
    let models: Value = models.json().map_err(|_| "local runner identity response was malformed".to_string())?;
    if !models["data"].as_array().is_some_and(|items| items.iter().any(|item| item["id"].as_str() == Some("ava-local"))) {
        return Err("local runner model alias was not found".into());
    }
    // Only after the protected identity gate. /props reports the actual
    // per-slot limit (which may be smaller than the requested 4096) and
    // /input_tokens applies the same parser/tokenizer as chat completion.
    // b12977 tools/server/server-context.cpp: handle_count_tokens.
    let props = local_metadata(client.get(format!("{url}/props")).bearer_auth(&call.key).send()
        .map_err(|_| "local runner context size unavailable; no remote fallback".to_string())?,
        "context size unavailable")?;
    let ctx = props["default_generation_settings"]["n_ctx"].as_u64()
        .filter(|n| *n > 0)
        .ok_or("local runner context size malformed; no remote fallback")?
        .min(ava_core::chat::LOCAL_CONTEXT_TOKENS as u64);
    let limit = ctx.checked_sub(ava_core::chat::LOCAL_OUTPUT_TOKENS as u64)
        .filter(|n| *n > 0)
        .ok_or("local context budget cannot reserve the full reply; no remote fallback")?;

    let mut accepted = None;
    let mut last_tokens = None;
    for system in &call.candidates {
        let body = serde_json::to_vec(&json!({
            "model": "ava-local", "max_tokens": ava_core::chat::LOCAL_OUTPUT_TOKENS, "stream": false,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": call.user}]
        })).map_err(|_| "local runner request could not be encoded; no remote fallback")?;
        if body.len() > ava_core::chat::LOCAL_MAX_REQUEST_BYTES {
            continue;
        }
        let count = local_metadata(client.post(format!("{url}/v1/chat/completions/input_tokens"))
            .bearer_auth(&call.key).header("content-type", "application/json").body(body.clone()).send()
            .map_err(|_| "local runner token count unavailable; no remote fallback".to_string())?,
            "token count unavailable")?;
        if count["object"].as_str() != Some("response.input_tokens") {
            return Err("local runner token count malformed; no remote fallback".into());
        }
        let tokens = count["input_tokens"].as_u64().filter(|n| *n > 0)
            .ok_or("local runner token count malformed; no remote fallback")?;
        last_tokens = Some(tokens);
        if tokens <= limit {
            accepted = Some(body);
            break;
        }
    }
    let body = accepted.ok_or_else(|| {
        if let Some(tokens) = last_tokens {
            format!("local context budget exceeded ({tokens} input tokens, {limit} available after reply reserve); no generation was sent; no remote fallback")
        } else {
            "local runner request exceeds the transport size limit; no generation was sent; no remote fallback".into()
        }
    })?;
    // Send exactly the counted body once, with the same model/roles/template.
    let response = client.post(format!("{url}/v1/chat/completions"))
        .bearer_auth(&call.key).header("content-type", "application/json").body(body).send()
        .map_err(|_| "local runner completion failed or timed out".to_string())?;
    if !response.status().is_success() {
        return Err(format!("local runner completion HTTP {}", response.status().as_u16()));
    }
    let doc: Value = response.json().map_err(|_| "local runner reply was not JSON".to_string())?;
    let content = doc["choices"][0]["message"]["content"].as_str().unwrap_or("").trim();
    if content.is_empty() { return Err("local runner returned no words".into()); }
    // Explicit installed R448 proof only: compare actual server token usage
    // with the count for the exact request; never print prompt, output or key.
    if R448_PROOF.load(std::sync::atomic::Ordering::SeqCst) {
        let used = doc["usage"]["prompt_tokens"].as_u64();
        let generated = doc["usage"]["completion_tokens"].as_u64();
        if used != last_tokens || !generated.is_some_and(|n| n > 0 && n <= ava_core::chat::LOCAL_OUTPUT_TOKENS as u64) {
            return Err("R-448 real runner token usage did not match preflight".into());
        }
        println!("R-448 actual protected runner: slot={}, input_tokens={}, completion_tokens={}, one counted request", ctx, used.unwrap(), generated.unwrap());
    }
    Ok(content.to_owned())
}

static R448_PROOF: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
#[cfg(target_os = "linux")]
pub(crate) fn enable_real_smoke_receipt() {
    R448_PROOF.store(true, std::sync::atomic::Ordering::SeqCst);
}

pub fn remote_offline() -> bool {
    std::env::var("AVA_OFFLINE").ok().as_deref() == Some("1")
}

pub fn stop_child(slot: &mut Option<Child>) {
    if let Some(mut child) = slot.take() {
        let _ = child.kill();
        let _ = child.wait();
    }
}

pub fn child_running(slot: &mut Option<Child>) -> bool {
    match slot {
        None => false,
        Some(child) => match child.try_wait() {
            Ok(Some(_)) => {
                *slot = None;
                false
            }
            Ok(None) => true,
            Err(_) => false,
        },
    }
}

pub fn port_open(host: &str, port: u16, timeout_ms: u64) -> bool {
    let addr = format!("{host}:{port}");
    let Ok(sock) = addr.parse() else { return false };
    std::net::TcpStream::connect_timeout(&sock, Duration::from_millis(timeout_ms)).is_ok()
}

/* ------------------------------ HTTP calls ------------------------------- */

/// A ready HTTP client that trusts the CA bundle shipped inside the installer.
pub fn http_client(res: &Resources, timeout: Duration) -> Result<reqwest::blocking::Client, String> {
    let pem = fs::read_to_string(res.certs_file()).map_err(|e| format!("cannot read bundled TLS roots: {e}"))?;
    let mut builder = reqwest::blocking::Client::builder()
        .timeout(timeout)
        .user_agent(format!("AvaDesktop/{}", ava_core::VERSION));
    let mut added = 0usize;
    let marker = "-----BEGIN CERTIFICATE-----";
    let end_marker = "-----END CERTIFICATE-----";
    for chunk in pem.split(marker).skip(1) {
        let Some(end_at) = chunk.find(end_marker) else { continue };
        let block = format!("{marker}{}{end_marker}\n", &chunk[..end_at]);
        if let Ok(cert) = reqwest::Certificate::from_pem(block.as_bytes()) {
            builder = builder.add_root_certificate(cert);
            added += 1;
        }
    }
    if added == 0 {
        return Err("the bundled TLS root bundle has no usable certificates".into());
    }
    builder.build().map_err(|e| format!("cannot build the HTTP client: {e}"))
}

#[derive(Clone, Debug)]
pub struct ChatCall {
    pub url: String,
    pub headers: Vec<(String, String)>,
    pub body: Value,
}

/// Build one chat-completions request for a free route. Every route goes to the
/// local FCC router on 127.0.0.1; the free-only guard runs first.
pub fn prepare_chat_call(
    fcc: &FccConfig,
    data: &UserPaths,
    route_id: &str,
    system: &str,
    user: &str,
) -> Result<ChatCall, String> {
    if remote_offline() { return Err("AVA_OFFLINE disables remote FCC".into()); }
    let route = fcc.route(route_id).ok_or_else(|| format!("models: no route named {route_id}"))?;
    route_guard(fcc, route)?;
    env_or_secret(fcc, data, route).ok_or_else(|| {
        format!(
            "no model lane connected ({} needs {}; add it in models → model keys)",
            route.name, route.key_env
        )
    })?;
    let endpoint = fcc
        .endpoints
        .get("chat")
        .cloned()
        .unwrap_or_else(|| "/v1/chat/completions".into());
    let messages = json!([
        {"role": "system", "content": system},
        {"role": "user", "content": user},
    ]);
    Ok(ChatCall {
        url: format!("{}{}", fcc.base_url(), endpoint),
        headers: vec![("content-type".into(), "application/json".into())],
        body: json!({"model": route.fcc_model, "max_tokens": 1200, "stream": false, "messages": messages}),
    })
}

/// Send one prepared call and pull the reply text out of the OpenAI-shaped
/// answer. Errors are short and redacted before they can reach the thread.
pub fn perform_chat_call(call: &ChatCall, res: &Resources) -> Result<String, String> {
    if remote_offline() { return Err("AVA_OFFLINE disables remote FCC".into()); }
    let client = http_client(res, Duration::from_secs(30))?;
    let mut req = client.post(&call.url).json(&call.body);
    for (key, value) in &call.headers {
        if key.eq_ignore_ascii_case("content-type") {
            continue;
        }
        req = req.header(key, value);
    }
    let response = req.send().map_err(|e| format!("model lane unreachable: {}", redact_text(&e.to_string())))?;
    let status = response.status();
    let text = response.text().unwrap_or_default();
    if !status.is_success() {
        let short: String = redact_text(&text.replace('\n', " ")).chars().take(180).collect();
        return Err(format!("model lane HTTP {}: {}", status.as_u16(), short));
    }
    let doc: Value = serde_json::from_str(&text).map_err(|e| format!("model reply is not JSON: {e}"))?;
    let content = doc["choices"][0]["message"]["content"]
        .as_str()
        .or_else(|| doc["choices"][0]["text"].as_str())
        .or_else(|| doc["content"][0]["text"].as_str())
        .map(|s| s.trim().to_string())
        .unwrap_or_default();
    if content.is_empty() {
        let err = doc["error"]["message"].as_str().or_else(|| doc["error"].as_str()).unwrap_or("no content");
        return Err(format!("model returned no words: {}", redact_text(err)));
    }
    Ok(content)
}

/// Send one desktop notification without ever blocking the UI. A machine with
/// no notification daemon (a headless CI container, for example) simply gets
/// nothing: the in-app toast is still shown.
pub fn notify_os(title: &str, body: &str) {
    let title = title.to_string();
    let body = body.to_string();
    std::thread::spawn(move || {
        let _ = notify_rust::Notification::new()
            .appname("Ava")
            .summary(&title)
            .body(&body)
            .show();
    });
}

/* ------------------------------ auto-update ------------------------------ */

#[derive(Clone, Debug, Default)]
pub struct UpdateResult {
    pub ok: bool,
    pub line: String,
    pub downloaded: Option<PathBuf>,
}

/// Check GitHub for the latest release, pick this platform's installer and
/// download it into the user data updates folder. Offline or with no release
/// yet, it returns one plain line and the app carries on.
pub fn check_for_update(res: &Resources, data: &UserPaths, current: &str) -> UpdateResult {
    let public_key = match pinned_update_public_key() {
        Ok(key) => key,
        Err(e) => {
            return UpdateResult { ok: false, line: format!("update check off: {e}; keeping the current build"), downloaded: None }
        }
    };
    let client = match http_client(res, Duration::from_secs(12)) {
        Ok(client) => client,
        Err(e) => return UpdateResult { ok: false, line: format!("update check unavailable: {e}"), downloaded: None },
    };
    let url = "https://api.github.com/repos/shycodelix/avante/releases/latest";
    let response = match client
        .get(url)
        .header("accept", "application/vnd.github+json")
        .send()
    {
        Ok(r) => r,
        Err(e) => {
            return UpdateResult { ok: false, line: format!("offline or unreachable: {}", redact_text(&e.to_string())), downloaded: None }
        }
    };
    if response.status() == reqwest::StatusCode::NOT_FOUND {
        return UpdateResult { ok: true, line: format!("no published release yet (running {current})"), downloaded: None };
    }
    if !response.status().is_success() {
        return UpdateResult {
            ok: false,
            line: format!("update check answered HTTP {}", response.status().as_u16()),
            downloaded: None,
        };
    }
    let release: Release = match response.json() {
        Ok(r) => r,
        Err(e) => return UpdateResult { ok: false, line: format!("release JSON is not valid: {e}"), downloaded: None },
    };
    let latest = release.tag.clone();
    if !is_newer(current, &latest) {
        return UpdateResult { ok: true, line: format!("up to date: {latest} is the newest release"), downloaded: None };
    }
    let Some(asset) = asset_for_platform(&release, os_name()) else {
        return UpdateResult { ok: true, line: format!("update {latest} has no installer for {}", os_name()), downloaded: None };
    };
    let sig_name = format!("{}.minisig", asset.name);
    let Some(sig_asset) = release.assets.iter().find(|a| a.name == sig_name) else {
        return UpdateResult {
            ok: false,
            line: format!("update signature missing: no {sig_name} in release; keeping the current build"),
            downloaded: None,
        };
    };
    let name = asset.name.clone();
    let sig_url = sig_asset.url.clone();
    let dest = data.updates_dir().join(&name);
    let mut resp = match client.get(&asset.url).header("accept", "application/octet-stream").send() {
        Ok(r) => r,
        Err(e) => return UpdateResult { ok: false, line: format!("download failed: {}", redact_text(&e.to_string())), downloaded: None },
    };
    if !resp.status().is_success() {
        return UpdateResult { ok: false, line: format!("download answered HTTP {}", resp.status().as_u16()), downloaded: None };
    }
    if let Some(parent) = dest.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let tmp = dest.with_extension("download");
    let mut file = match File::create(&tmp) {
        Ok(f) => f,
        Err(e) => return UpdateResult { ok: false, line: format!("cannot write the update: {e}"), downloaded: None },
    };
    let mut buf = [0u8; 32 * 1024];
    loop {
        match resp.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => {
                if let Err(e) = file.write_all(&buf[..n]) {
                    return UpdateResult { ok: false, line: format!("cannot write the update: {e}"), downloaded: None };
                }
            }
            Err(e) => return UpdateResult { ok: false, line: format!("download interrupted: {e}"), downloaded: None },
        }
    }
    drop(file);
    let sig_resp = match client.get(&sig_url).header("accept", "application/octet-stream").send() {
        Ok(r) => r,
        Err(e) => {
            let _ = fs::remove_file(&tmp);
            return UpdateResult {
                ok: false,
                line: format!("signature download failed: {}; keeping the current build", redact_text(&e.to_string())),
                downloaded: None,
            };
        }
    };
    if !sig_resp.status().is_success() {
        let _ = fs::remove_file(&tmp);
        return UpdateResult {
            ok: false,
            line: format!("signature download answered HTTP {}; keeping the current build", sig_resp.status().as_u16()),
            downloaded: None,
        };
    }
    let signature = match sig_resp.text() {
        Ok(text) if text.len() <= 16 * 1024 => text,
        Ok(_) => {
            let _ = fs::remove_file(&tmp);
            return UpdateResult { ok: false, line: "update signature file is too large; keeping the current build".into(), downloaded: None };
        }
        Err(e) => {
            let _ = fs::remove_file(&tmp);
            return UpdateResult {
                ok: false,
                line: format!("cannot read signature: {}; keeping the current build", redact_text(&e.to_string())),
                downloaded: None,
            };
        }
    };
    match accept_update(&data.updates_dir(), &name, &latest, &tmp, &signature, &public_key) {
        Ok(dest) => UpdateResult {
            ok: true,
            line: format!("downloaded {latest} ({name}) to the updates folder; run it to install"),
            downloaded: Some(dest),
        },
        Err(e) => {
            let _ = fs::remove_file(&tmp);
            UpdateResult { ok: false, line: format!("update rejected: {e}; keeping the current build"), downloaded: None }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use ava_core::models::load_fcc;

    #[test]
    fn the_install_layout_resolves_every_tool_inside_the_root_when_variables_are_set() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().join("resources");
        fs::create_dir_all(root.join("bin")).unwrap();
        fs::create_dir_all(root.join("fcc/bin")).unwrap();
        fs::create_dir_all(root.join("certs")).unwrap();
        fs::write(root.join("bin/ava-engine-sidecar"), b"x").unwrap();
        fs::write(root.join("bin/ffmpeg"), b"x").unwrap();
        fs::write(root.join("bin/llama-server"), b"x").unwrap();
        fs::write(root.join("fcc/bin/python3.12"), b"x").unwrap();
        fs::write(root.join("certs/cacert.pem"), b"x").unwrap();
        let res = Resources { root: root.clone() };
        for tool in [res.sidecar(), res.ffmpeg(), res.llama_server(), res.python(), res.certs_file()] {
            assert!(tool.starts_with(&root), "{} escaped the install folder", tool.display());
        }
    }

    #[test]
    fn the_fcc_child_environment_carries_only_stored_keys_and_homes_inside_user_data() {
        let dir = tempfile::tempdir().unwrap();
        let data = UserPaths::new(dir.path().join("data"));
        data.ensure().unwrap();
        fs::write(data.fcc_secrets_file(), r#"{"version":1,"providers":{"openrouter":["sk-or-test1234"]}}"#).unwrap();
        let res = Resources { root: dir.path().join("resources") };
        let _ = &res;
        let fcc = load_fcc().unwrap();
        let envs = fcc_child_env(&res, &data, &fcc);
        let map: BTreeMap<String, String> = envs.into_iter().collect();
        let expected_home = data.fcc_home().display().to_string();
        assert_eq!(map.get("HOME").map(|s| s.as_str()), Some(expected_home.as_str()));
        assert_eq!(map.get("OPENROUTER_API_KEY").map(|s| s.as_str()), Some("[\"sk-or-test1234\"]"));
        assert!(!map.get("PATH").unwrap().contains("/usr/bin"));
        let _ = res;
    }

    #[test]
    fn a_model_key_is_written_privately_and_read_back_without_printing() {
        let dir = tempfile::tempdir().unwrap();
        let data = UserPaths::new(dir.path().join("data"));
        data.ensure().unwrap();
        save_fcc_key(&data, "openrouter", "sk-or-test123456").unwrap();
        save_fcc_key(&data, "openrouter", "sk-or-test123456").unwrap();
        let keys = load_fcc_keys(&data);
        assert_eq!(keys.get("openrouter").unwrap()[0], "sk-or-test123456");
        assert_eq!(keys.get("openrouter").unwrap().len(), 1);
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = fs::metadata(data.fcc_secrets_file()).unwrap().permissions().mode() & 0o777;
            assert_eq!(mode, 0o600);
        }
        assert!(save_fcc_key(&data, "Bad Id", "sk-1234567890").is_err());
        assert!(save_fcc_key(&data, "openrouter", "x").is_err());
    }

    #[test]
    fn a_non_free_route_is_refused_and_a_keyed_free_route_builds_a_local_call() {
        let dir = tempfile::tempdir().unwrap();
        let data = UserPaths::new(dir.path().join("data"));
        data.ensure().unwrap();
        let fcc = load_fcc().unwrap();
        let mut paid = fcc.routes[0].clone();
        paid.tier = "paid".into();
        let refused = route_guard(&fcc, &paid).unwrap_err();
        assert!(refused.contains("only free routes are allowed"), "unexpected: {refused}");
        let err = prepare_chat_call(&fcc, &data, "glm-5.3-flash", "sys", "hello").unwrap_err();
        assert!(err.contains("no model lane connected"), "unexpected: {err}");
        save_fcc_key(&data, "openrouter", "sk-or-test123456").unwrap();
        let call = prepare_chat_call(&fcc, &data, "glm-5.3-flash", "sys", "hello").unwrap();
        assert!(call.url.contains("127.0.0.1:8082"));
        assert_eq!(call.body["model"], "open_router/z-ai/glm-5.4");
    }
}

// Fixed installed smoke fixture, not a configurable runner adapter.
#[cfg(target_os = "linux")]
#[path = "local_smoke_fixture.rs"]
pub(crate) mod local_smoke_fixture;
