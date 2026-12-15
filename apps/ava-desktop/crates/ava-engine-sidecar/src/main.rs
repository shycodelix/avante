//! The bundled Avante engine sidecar.
//!
//! One binary, no runtime: it links the repository's `avante-engine` crate for
//! the deterministic world (terrain height, biome, sector plans) and `ava-core`
//! for the thread, memory and watcher journals. Console modes answer one JSON
//! document; `serve` reads newline-delimited JSON requests on stdin and writes
//! one JSON line per reply.

use ava_core::bundle;
use ava_core::chat::ChatEngine;
use ava_core::paths::UserPaths;
use ava_core::time::day_string;
use avante_engine::{biome_index, height_cm};
use serde_json::{json, Value};
use std::io::{BufRead, Write};
use std::path::PathBuf;

fn os_name() -> &'static str {
    if cfg!(target_os = "windows") {
        "windows"
    } else if cfg!(target_os = "macos") {
        "macos"
    } else {
        "linux"
    }
}

fn default_resources() -> PathBuf {
    if let Ok(dir) = std::env::var("AVA_RESOURCE_DIR") {
        if !dir.trim().is_empty() {
            return PathBuf::from(dir);
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        // Installed layout: <resources>/bin/ava-engine-sidecar
        if let Some(bin_dir) = exe.parent() {
            if let Some(resources) = bin_dir.parent() {
                return resources.to_path_buf();
            }
        }
    }
    // Development checkout: apps/ava-desktop/resources is next to the crate.
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../resources")
}

fn parse_flag(args: &[String], name: &str) -> Option<String> {
    let at = args.iter().position(|a| a == name)?;
    args.get(at + 1).cloned()
}

fn data_paths(args: &[String]) -> UserPaths {
    if let Some(dir) = parse_flag(args, "--data-dir") {
        return UserPaths::new(dir);
    }
    UserPaths::discover()
}

fn engine_probe() -> Value {
    // Deterministic engine answer: same numbers on every machine and OS.
    let height = height_cm(24301, 103.5, -12.25);
    let biome = biome_index(24301, 1, -1);
    json!({
        "engine": "avante-engine",
        "seed": 24301,
        "height_cm": height,
        "biome_index": biome,
    })
}

fn caps_doc() -> Value {
    json!({
        "ok": true,
        "sidecar": "ava-engine-sidecar",
        "version": ava_core::VERSION,
        "engine": "avante-engine",
        "commands": ["engine.caps", "engine.sens", "engine.device", "engine.sector", "engine.yaw", "engine.look"],
        "protocol": ["ping", "caps", "chat", "remember", "notes", "forget", "status", "quit"],
        "probe": engine_probe(),
    })
}

fn ping_doc() -> Value {
    json!({
        "ok": true,
        "sidecar": "ava-engine-sidecar",
        "version": ava_core::VERSION,
        "probe": engine_probe(),
    })
}

fn doctor_doc(resources: &PathBuf) -> Value {
    let problems = bundle::doctor_problems(resources, os_name());
    let report = bundle::verify_bundle(resources, os_name());
    json!({
        "ok": problems.is_empty(),
        "platform": os_name(),
        "resources": resources.display().to_string(),
        "found": report.found.iter().map(|f| json!({"key": f.key, "bytes": f.bytes, "path": f.path.display().to_string()})).collect::<Vec<_>>(),
        "missing": report.missing,
        "problems": problems,
    })
}

fn handle_serve(mut input: impl BufRead, mut output: impl Write, args: &[String]) -> i32 {
    let paths = data_paths(args);
    let mut chat = match ChatEngine::open(paths.clone()) {
        Ok(engine) => engine,
        Err(e) => {
            let _ = writeln!(output, "{}", json!({"ok": false, "error": e}));
            return 1;
        }
    };
    for line in input.lines() {
        let Ok(line) = line else { break };
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let request: Value = match serde_json::from_str(trimmed) {
            Ok(v) => v,
            Err(e) => {
                let _ = writeln!(output, "{}", json!({"ok": false, "error": format!("bad json: {e}")}));
                let _ = output.flush();
                continue;
            }
        };
        let id = request.get("id").cloned().unwrap_or(Value::Null);
        let cmd = request.get("cmd").and_then(|v| v.as_str()).unwrap_or("");
        let reply = match cmd {
            "ping" => json!({"ok": true, "id": id, "result": ping_doc()}),
            "caps" => json!({"ok": true, "id": id, "result": caps_doc()}),
            "status" => json!({
                "ok": true,
                "id": id,
                "result": {
                    "root": paths.root().display().to_string(),
                    "thread": paths.thread_file().display().to_string(),
                    "turns": chat.thread().turns_count(),
                    "notes": chat.memory().live().len(),
                }
            }),
            "chat" => {
                let text = request.get("text").and_then(|v| v.as_str()).unwrap_or("");
                let now = request.get("now").and_then(|v| v.as_u64()).unwrap_or_else(ava_core::time::now_secs);
                let day = day_string(now);
                match chat.send(text, &day, None) {
                    Ok(out) => json!({"ok": true, "id": id, "result": {"reply": out.reply, "user_turn_id": out.user_turn_id, "reply_turn_id": out.reply_turn_id, "used_model": out.used_model}}),
                    Err(e) => json!({"ok": false, "id": id, "error": e}),
                }
            }
            "remember" => {
                let text = request.get("text").and_then(|v| v.as_str()).unwrap_or("");
                let day = day_string(request.get("now").and_then(|v| v.as_u64()).unwrap_or_else(ava_core::time::now_secs));
                match chat.memory_mut().save(text, "user", &day) {
                    Ok(fact_id) => json!({"ok": true, "id": id, "result": {"id": fact_id}}),
                    Err(e) => json!({"ok": false, "id": id, "error": e}),
                }
            }
            "notes" => json!({"ok": true, "id": id, "result": {"notes": chat.memory().notes()}}),
            "forget" => {
                let fact_id = request.get("fact_id").and_then(|v| v.as_str()).unwrap_or("");
                match chat.memory_mut().forget(fact_id) {
                    Ok(forgotten) => json!({"ok": true, "id": id, "result": {"forgotten": forgotten}}),
                    Err(e) => json!({"ok": false, "id": id, "error": e}),
                }
            }
            "quit" | "shutdown" => {
                let _ = writeln!(output, "{}", json!({"ok": true, "id": id, "result": {"bye": true}}));
                let _ = output.flush();
                return 0;
            }
            other => json!({"ok": false, "id": id, "error": format!("unknown command {other}")}),
        };
        let _ = writeln!(output, "{reply}");
        let _ = output.flush();
    }
    0
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let verb = args.first().map(|s| s.as_str()).unwrap_or("ping");
    match verb {
        "--help" | "-h" | "help" => {
            println!("ava-engine-sidecar <ping|caps|doctor|serve|chat|remember|notes> [--data-dir DIR] [--resources DIR] [--json]");
        }
        "--version" | "version" => {
            println!("ava-engine-sidecar {}", ava_core::VERSION);
        }
        "ping" => println!("{}", ping_doc()),
        "caps" => println!("{}", caps_doc()),
        "doctor" => {
            let resources = parse_flag(&args, "--resources").map(PathBuf::from).unwrap_or_else(default_resources);
            let doc = doctor_doc(&resources);
            println!("{doc}");
            if !doc["ok"].as_bool().unwrap_or(false) {
                std::process::exit(2);
            }
        }
        "serve" => {
            let stdin = std::io::stdin();
            let stdout = std::io::stdout();
            let code = handle_serve(stdin.lock(), stdout.lock(), &args);
            std::process::exit(code);
        }
        "chat" => {
            let text = parse_flag(&args, "--text").unwrap_or_default();
            let paths = data_paths(&args);
            match ChatEngine::open(paths).and_then(|mut e| e.send(&text, &day_string(ava_core::time::now_secs()), None)) {
                Ok(out) => println!("{}", json!({"ok": true, "result": {"reply": out.reply, "user_turn_id": out.user_turn_id, "reply_turn_id": out.reply_turn_id}})),
                Err(e) => {
                    println!("{}", json!({"ok": false, "error": e}));
                    std::process::exit(1);
                }
            }
        }
        "remember" => {
            let text = parse_flag(&args, "--text").unwrap_or_default();
            let paths = data_paths(&args);
            let day = day_string(ava_core::time::now_secs());
            let result = paths
                .ensure()
                .map_err(|e| format!("paths: cannot create the data folder: {e}"))
                .and_then(|_| {
                    let mut mem = ava_core::memory::Memory::open(paths.facts_file())?;
                    mem.save(&text, "user", &day)
                });
            match result {
                Ok(id) => println!("{}", json!({"ok": true, "result": {"id": id}})),
                Err(e) => {
                    println!("{}", json!({"ok": false, "error": e}));
                    std::process::exit(1);
                }
            }
        }
        "notes" => {
            let paths = data_paths(&args);
            match ava_core::memory::Memory::open(paths.facts_file()) {
                Ok(mem) => println!("{}", json!({"ok": true, "result": {"notes": mem.notes()}})),
                Err(e) => {
                    println!("{}", json!({"ok": false, "error": e}));
                    std::process::exit(1);
                }
            }
        }
        other => {
            eprintln!("ava-engine-sidecar: unknown command {other}");
            std::process::exit(2);
        }
    }
}
