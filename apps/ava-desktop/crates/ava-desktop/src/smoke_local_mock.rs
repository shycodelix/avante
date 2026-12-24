//! Fixed headless installed test of the normal composer, not model inference.
use super::*;
use std::path::Path;
use std::net::TcpListener;

pub(crate) fn allowed(args: &[String], data: &UserPaths, res: &Resources) -> bool {
    let only_loopback = std::fs::read_dir("/sys/class/net").ok().is_some_and(|entries| {
        let entries: Vec<_> = entries.collect();
        entries.len() == 1 && entries[0].as_ref().is_ok_and(|e| e.file_name() == "lo")
    });
    args.len() == 1 && args[0] == "--smoke-local-mock"
        && process::remote_offline()
        && std::env::var("AVA_SMOKE_LOCAL_MOCK").ok().as_deref() == Some("1")
        && std::env::var_os("AVA_RESOURCE_DIR").is_none()
        && std::env::var_os("AVANTE_RULES_FILE").is_none()
        && std::env::var_os("AVA_DATA_DIR").is_some()
        && data.root() == Path::new("/home/tester/local-smoke")
        && !data.root().exists() && !data.root().is_symlink()
        && std::fs::canonicalize("/home/tester").ok().as_deref() == Some(Path::new("/home/tester"))
        && std::env::current_exe().ok().and_then(|p| p.canonicalize().ok()).as_deref()
            == Some(Path::new("/usr/lib/ava-desktop/ava-desktop"))
        && res.root == Path::new("/usr/lib/ava-desktop/resources")
        && only_loopback
}

pub(crate) fn run(data: UserPaths, res: Resources) -> Result<(), String> {
    let report = process::doctor(&res, &data);
    if !report.ok { return Err("installed doctor failed".into()); }
    let runner = report.checks.iter().find(|check| check.key == "run:local-runner" && check.ok
        && check.path == "/usr/lib/ava-desktop/resources/bin/llama-server" && !check.detail.trim().is_empty())
        .ok_or("installed runner identity/version check missing")?;
    println!("R-439: manifest-verified installed runner version probe: {}", runner.detail);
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
    // Installed builds need not ship a checkout rules file. Give the
    // isolated chat a fixed synthetic required rule, never personal rules.
    let rule_path = app.paths.root().join("mock-rules.md");
    std::fs::write(&rule_path, "Synthetic local smoke rule: preserve this required sentence.\n")
        .map_err(|_| "cannot write synthetic smoke rule")?;
    app.chat = ChatEngine::open_with_rules(app.paths.clone(), Some(rule_path))?;
    let rules = ava_core::apps::redact_text(app.chat.rules_text().trim());
    let (runner, fixture) = process::local_smoke_fixture::start(&app.paths, rules)?;
    app.llama_runner = Some(runner);
    let ctx = egui::Context::default();
    let prior = app.chat.transcript();
    app.input = process::local_smoke_fixture::QUESTION.into();
    app.send_current_input(&ctx); // same controller as Send and Enter
    if app.pending.is_none() || app.chat.transcript().len() != prior.len() + 1 {
        return Err("normal composer did not persist user turn and start worker".into());
    }
    app.input = "duplicate while pending".into();
    app.send_current_input(&ctx);
    if app.chat.transcript().len() != prior.len() + 1 {
        return Err("duplicate send was not suppressed".into());
    }
    let deadline = Instant::now() + Duration::from_secs(15);
    while app.pending.is_some() && Instant::now() < deadline {
        app.poll_background(&ctx);
        std::thread::sleep(Duration::from_millis(10));
    }
    if app.pending.is_some() { return Err("normal composer worker timed out".into()); }
    fixture.join().map_err(|_| "mock fixture thread panicked")??;
    let transcript = app.chat.transcript();
    if transcript.len() != prior.len() + 2 || transcript[..prior.len()] != prior[..]
        || transcript[prior.len()].2 != process::local_smoke_fixture::QUESTION
        || transcript[prior.len()+1].0 != "ava"
        || transcript[prior.len()+1].2 != "[local GGUF] protected MOCK reply (not model inference)" {
        return Err("expected exactly one attributed mock response through normal composer".into());
    }
    // Drop our supervised fixture through the same stop controller as Bots.
    app.stop_llama_now();
    app.input = "local runner stopped check".into();
    app.send_current_input(&ctx);
    let stopped = app.chat.transcript();
    if app.pending.is_some() || stopped.len() != transcript.len() + 2
        || !stopped.last().is_some_and(|turn| turn.2.contains("local runner stopped") && turn.2.contains("No remote fallback"))
        || app.fcc_child.is_some() || app.update_rx.is_some()
        || !matches!(sentinel.accept(), Err(e) if e.kind() == std::io::ErrorKind::WouldBlock)
        || app.settings.llama_model != selected_model || app.settings.model_mode != "local" {
        return Err("stopped runner was not an honest local error without fallback".into());
    }
    app.settings.model_mode = original_mode;
    if app.paths.read_file("settings.json").map_err(|_| "settings reread failed")? != saved_settings {
        return Err("smoke changed persisted model settings".into());
    }
    let disk = std::fs::read_to_string(app.paths.thread_file()).map_err(|_| "cannot read persisted thread")?;
    if !disk.contains(process::local_smoke_fixture::QUESTION) || !disk.contains("protected MOCK reply (not model inference)")
        || !disk.contains("local runner stopped check") || disk.contains("duplicate while pending") {
        return Err("normal composer thread proof missing or duplicate recorded".into());
    }
    println!("R-439: mocked token count and byte-identical counted request matched one mock completion; stopped runner no fallback; persisted model settings unchanged");
    println!("R-439: installed protected MOCK composer passed; no real GGUF inference");
    Ok(())
}
