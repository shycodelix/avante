//! Fixed headless installed test of actual bundled runner and normal composer.
use super::*;
use std::path::Path;
use std::net::TcpListener;

const MODEL: &str = "/r448-model/model.gguf";
const HASH: &str = "bda484992f9655d22504b14e57985257fa6a86937c61f957cf99c10a3bcae169";
const ASK: &str = "Write a short greeting.";

fn fixture_matches() -> bool {
    let p = Path::new(MODEL);
    if p.canonicalize().ok().as_deref() != Some(p) ||
        !std::fs::metadata(p).is_ok_and(|m| m.is_file() && m.len() == 105454144) {
        return false;
    }
    std::process::Command::new("/usr/bin/sha256sum").arg(MODEL).output().is_ok_and(|o| {
        o.status.success() && String::from_utf8_lossy(&o.stdout).split_whitespace().next() == Some(HASH)
    })
}

pub(crate) fn allowed(args: &[String], data: &UserPaths, res: &Resources) -> bool {
    let only_loopback = std::fs::read_dir("/sys/class/net").ok().is_some_and(|entries| {
        let entries: Vec<_> = entries.collect();
        entries.len() == 1 && entries[0].as_ref().is_ok_and(|e| e.file_name() == "lo")
    });
    args.len() == 1 && args[0] == "--smoke-local-real"
        && process::remote_offline()
        && std::env::var("AVA_SMOKE_LOCAL_REAL").ok().as_deref() == Some("1")
        && std::env::var_os("AVA_RESOURCE_DIR").is_none()
        && std::env::var_os("AVANTE_RULES_FILE").is_none()
        && std::env::var_os("AVA_DATA_DIR").is_some()
        && data.root() == Path::new("/home/tester/local-real-smoke")
        && !data.root().exists() && !data.root().is_symlink()
        && std::fs::canonicalize("/home/tester").ok().as_deref() == Some(Path::new("/home/tester"))
        && std::env::current_exe().ok().and_then(|p| p.canonicalize().ok()).as_deref()
            == Some(Path::new("/usr/lib/ava-desktop/ava-desktop"))
        && res.root == Path::new("/usr/lib/ava-desktop/resources")
        && only_loopback && fixture_matches()
}

pub(crate) fn run(data: UserPaths, res: Resources) -> Result<(), String> {
    let report = process::doctor(&res, &data);
    if !report.ok { return Err("installed doctor failed".into()); }
    let runner = report.checks.iter().find(|check| check.key == "run:local-runner" && check.ok
        && check.path == "/usr/lib/ava-desktop/resources/bin/llama-server" && !check.detail.trim().is_empty())
        .ok_or("installed runner identity/version check missing")?;
    println!("R-448: manifest-verified installed runner version probe: {}", runner.detail);
    // Open without smoke_text: that forces journal-only behavior. AVA_OFFLINE
    // prevents remote FCC/updater; setup is confined to a fresh test root.
    let mut app = AvaApp::open(data, res, None)?;
    if app.force_offline || app.sidecar.is_none() || app.fcc_child.is_some() || app.update_rx.is_some() {
        return Err("wrong installed startup or remote work started".into());
    }
    let sentinel = TcpListener::bind(("127.0.0.1", 0)).map_err(|_| "cannot bind remote fallback sentinel")?;
    sentinel.set_nonblocking(true).map_err(|_| "cannot set sentinel nonblocking")?;
    app.fcc.service.host = "127.0.0.1".into();
    app.fcc.service.port = sentinel.local_addr().map_err(|_| "cannot determine sentinel port")?.port();
    let saved_settings = app.paths.read_file("settings.json").map_err(|_| "settings read failed")?;
    let selected_model = app.settings.llama_model.clone();
    let original_mode = app.settings.model_mode.clone();
    app.settings.model_mode = "local".into();
    app.settings.llama_model = MODEL.into();
    // Installed builds need not ship a checkout rules file. Give the
    // isolated chat a fixed synthetic required rule, never personal rules.
    let rule_path = app.paths.root().join("real-smoke-rules.md");
    std::fs::write(&rule_path, "You are a helpful assistant. Answer briefly.\n")
        .map_err(|_| "cannot write synthetic smoke rule")?;
    app.chat = ChatEngine::open_with_rules(app.paths.clone(), Some(rule_path))?;
    app.start_llama_now(); // actual Bots controller; installed bundled binary
    let port = app.llama_runner.as_ref().ok_or("bundled runner did not launch")?.port();
    let ready = reqwest::blocking::Client::builder()
        .no_proxy().redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(2)).build().map_err(|_| "readiness client unavailable")?;
    let deadline = Instant::now() + Duration::from_secs(90);
    loop {
        if !app.llama_runner.as_mut().is_some_and(|r| r.running()) {
            return Err("bundled runner exited before readiness".into());
        }
        if ready.get(format!("http://127.0.0.1:{port}/health")).send().is_ok_and(|r| r.status().is_success()) { break; }
        if Instant::now() >= deadline { return Err("bundled runner not ready".into()); }
        std::thread::sleep(Duration::from_millis(100));
    }
    process::enable_real_smoke_receipt(); // only after strict CLI gate, installed runner ready
    let ctx = egui::Context::default();
    let prior = app.chat.transcript();
    app.input = ASK.into();
    app.send_current_input(&ctx); // same controller as Send and Enter
    if app.pending.is_none() || app.chat.transcript().len() != prior.len() + 1 {
        return Err("normal composer did not persist user turn and start worker".into());
    }
    app.input = "duplicate while pending".into();
    app.send_current_input(&ctx);
    if app.chat.transcript().len() != prior.len() + 1 {
        return Err("duplicate send was not suppressed".into());
    }
    let deadline = Instant::now() + Duration::from_secs(150);
    while app.pending.is_some() && Instant::now() < deadline {
        app.poll_background(&ctx);
        std::thread::sleep(Duration::from_millis(10));
    }
    if app.pending.is_some() { return Err("normal composer worker timed out".into()); }
    let transcript = app.chat.transcript();
    if transcript.len() != prior.len() + 2 || transcript[..prior.len()] != prior[..]
        || transcript[prior.len()].2 != ASK
        || transcript[prior.len()+1].0 != "ava"
        || !transcript[prior.len()+1].2.strip_prefix("[local GGUF] ").is_some_and(|s| !s.trim().is_empty()) {
        return Err("expected exactly one attributed real response through normal composer".into());
    }
    // Drop our actual supervised runner through the same stop controller as Bots.
    app.stop_llama_now();
    app.input = "local runner stopped check".into();
    app.send_current_input(&ctx);
    let stopped = app.chat.transcript();
    if app.pending.is_some() || stopped.len() != transcript.len() + 2
        || !stopped.last().is_some_and(|turn| turn.2.contains("local runner stopped") && turn.2.contains("No remote fallback"))
        || app.fcc_child.is_some() || app.update_rx.is_some()
        || !matches!(sentinel.accept(), Err(e) if e.kind() == std::io::ErrorKind::WouldBlock)
        || app.settings.llama_model != MODEL || app.settings.model_mode != "local" {
        return Err("stopped runner was not an honest local error without fallback".into());
    }
    app.settings.model_mode = original_mode;
    app.settings.llama_model = selected_model;
    if app.paths.read_file("settings.json").map_err(|_| "settings reread failed")? != saved_settings {
        return Err("smoke changed persisted model settings".into());
    }
    let disk = std::fs::read_to_string(app.paths.thread_file()).map_err(|_| "cannot read persisted thread")?;
    if !disk.contains(ASK) || !disk.contains("[local GGUF]")
        || !disk.contains("local runner stopped check") || disk.contains("duplicate while pending") {
        return Err("normal composer thread proof missing or duplicate recorded".into());
    }
    println!("R-448: one attributed actual reply; stopped runner no fallback; persisted model settings unchanged");
    println!("R-448: actual installed offline GGUF composer passed (test fixture only)");
    Ok(())
}
