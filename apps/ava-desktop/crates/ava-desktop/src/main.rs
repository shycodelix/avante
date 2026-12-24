mod export;
mod app;
mod process;

use ava_core::paths::UserPaths;
use std::io::Write;
use std::sync::atomic::AtomicBool;
use std::sync::Arc;
use std::time::Instant;

fn print_json(value: &impl serde::Serialize) {
    match serde_json::to_string_pretty(value) {
        Ok(text) => println!("{text}"),
        Err(e) => eprintln!("ava-desktop: cannot print JSON: {e}"),
    }
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let data = UserPaths::discover();
    let res = process::Resources::discover();

    if args.iter().any(|a| a == "--help" || a == "-h") {
        println!("ava-desktop {} — Ava for the desktop", ava_core::VERSION);
        println!("usage: ava-desktop [--doctor] [--smoke-chat <text>] [--smoke-export <cancel|complete>] [--version]");
        println!("  --doctor            check every bundled runtime and exit with JSON");
        println!("  --smoke-chat TEXT   launch, send one message through the composer, print the result and exit");
        println!("  --smoke-export PHASE  offline fixture-only installed export diagnostic (cancel or complete)");
        #[cfg(target_os = "linux")]
        println!("  --smoke-local-mock  isolated installed Linux diagnostic; protected MOCK only, no model");
        #[cfg(target_os = "linux")]
        println!("  --smoke-local-real  isolated installed Linux diagnostic; exact licensed test fixture required");
        return;
    }
    if args.iter().any(|a| a == "--version") {
        println!("ava-desktop {} ({})", ava_core::VERSION, process::os_name());
        return;
    }

    let export_smoke = if args.iter().any(|a| a == "--smoke-export") {
        if args.len() != 2 || args[0] != "--smoke-export" || !matches!(args[1].as_str(), "cancel" | "complete") ||
            std::env::var("AVA_OFFLINE").ok().as_deref() != Some("1") ||
            std::env::var("AVA_SMOKE_EXPORT").ok().as_deref() != Some("1") ||
            std::env::var_os("AVA_DATA_DIR").is_none() || std::env::var_os("AVA_RESOURCE_DIR").is_some() ||
            !data.root().is_absolute() || data.root().is_symlink() ||
            data.root().file_name().and_then(|s| s.to_str()) != Some("export-smoke") ||
            !data.root().join("fixture.mp4").is_file()
        {
            eprintln!("smoke-export: use an explicit isolated export-smoke data folder with fixture.mp4, offline mode and installed resources");
            std::process::exit(2);
        }
        Some(args[1].as_str())
    } else { None };

    let local_mock = args.iter().any(|a| a == "--smoke-local-mock");
    if local_mock {
        #[cfg(not(target_os = "linux"))]
        {
            eprintln!("smoke-local-mock: installed Linux diagnostic only");
            std::process::exit(2);
        }
        #[cfg(target_os = "linux")]
        {
            if !app::smoke_local_mock::allowed(&args, &data, &res) {
                eprintln!("smoke-local-mock: requires isolated fresh fixture data, installed resources and offline loopback-only namespace");
                std::process::exit(2);
            }
        }
    }

    let local_real = args.iter().any(|a| a == "--smoke-local-real");
    if local_real {
        #[cfg(not(target_os = "linux"))]
        {
            eprintln!("smoke-local-real: installed Linux diagnostic only");
            std::process::exit(2);
        }
        #[cfg(target_os = "linux")]
        {
            if !app::smoke_local_real::allowed(&args, &data, &res) {
                eprintln!("smoke-local-real: requires isolated fresh fixture data, installed resources and offline loopback-only namespace");
                std::process::exit(2);
            }
        }
    }

    if let Err(e) = data.ensure() {
        eprintln!("ava-desktop: cannot create the user data folder: {e}");
        std::process::exit(1);
    }
    // Keep any library cache or temp file inside the user data folder too.
    std::env::set_var("TMPDIR", data.tmp_dir());
    std::env::set_var("TMP", data.tmp_dir());
    std::env::set_var("TEMP", data.tmp_dir());
    std::env::set_var("XDG_CACHE_HOME", data.cache_dir());
    std::env::set_var("XDG_CONFIG_HOME", data.root().join("config"));
    std::env::set_var("XDG_DATA_HOME", data.root().join("share"));
    std::env::set_var("MESA_SHADER_CACHE_DIR", data.cache_dir().join("mesa"));
    std::env::set_var("__GL_SHADER_DISK_CACHE_PATH", data.cache_dir().join("gl"));

    if args.iter().any(|a| a == "--doctor") {
        let report = process::doctor(&res, &data);
        print_json(&report);
        std::process::exit(if report.ok { 0 } else { 2 });
    }

    #[cfg(target_os = "linux")]
    if local_mock {
        if let Err(e) = app::smoke_local_mock::run(data, res) {
            eprintln!("R-439 local mock smoke: {e}");
            std::process::exit(1);
        }
        return;
    }

    #[cfg(target_os = "linux")]
    if local_real {
        if let Err(e) = app::smoke_local_real::run(data, res) {
            eprintln!("R-448 local real smoke: {e}");
            std::process::exit(1);
        }
        return;
    }

    if let Some(phase) = export_smoke {
        if let Err(e) = app::smoke_export::run(data, res, phase) {
            eprintln!("R-384 export smoke: {e}");
            std::process::exit(1);
        }
        return;
    }

    let smoke_text = args
        .iter()
        .position(|a| a == "--smoke-chat")
        .and_then(|at| args.get(at + 1))
        .cloned();
    if smoke_text.is_some() {
        let report = process::doctor(&res, &data);
        if !report.ok {
            eprintln!("smoke: doctor failed: {}", report.problems.join(" | "));
            println!("smoke: failed before launch: {}", report.problems.join(" | "));
            let _ = std::io::stdout().flush();
            std::process::exit(1);
        }
        println!("smoke: doctor ok ({} checks)", report.checks.len());
    }

    let started = Instant::now();
    let mut app = match app::AvaApp::open(data, res, smoke_text.clone()) {
        Ok(app) => app,
        Err(e) => {
            eprintln!("ava-desktop: {e}");
            std::process::exit(1);
        }
    };
    app.started_at = started;
    let smoke_ok = Arc::new(AtomicBool::new(false));
    app.smoke_ok = Some(smoke_ok.clone());
    let icon = app::icon_data();

    #[allow(unused_mut)]
    let mut options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_title("Ava")
            .with_inner_size(egui::vec2(1120.0, 760.0))
            .with_min_inner_size(egui::vec2(840.0, 560.0))
            .with_icon(Arc::new(icon))
            .with_app_id("com.shycodelix.ava"),
        persist_window: false,
        ..Default::default()
    };
    #[cfg(feature = "wgpu-render")]
    {
        options.renderer = eframe::Renderer::Wgpu;
    }
    let run = eframe::run_native(
        "Ava",
        options,
        Box::new(move |cc| Ok(Box::new(app.attach(cc)))),
    );
    if let Err(e) = run {
        eprintln!("ava-desktop: window failed: {e}");
        std::process::exit(1);
    }
    if smoke_text.is_some() && !smoke_ok.load(std::sync::atomic::Ordering::SeqCst) {
        eprintln!("smoke: app closed before the smoke message was sent");
        std::process::exit(1);
    }
}
