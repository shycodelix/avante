//! The sidecar's protocol, driven as a real child process on a temp data
//! folder. No network, no display, no third-party runtime: if this test passes
//! with PATH cleared, the sidecar is self-contained.

use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};

fn bin() -> &'static str {
    env!("CARGO_BIN_EXE_ava-engine-sidecar")
}

#[test]
fn ping_and_caps_answer_the_engine_probe() {
    let ping = Command::new(bin()).arg("ping").env("PATH", "").output().unwrap();
    assert!(ping.status.success());
    let doc: serde_json::Value = serde_json::from_slice(&ping.stdout).unwrap();
    assert_eq!(doc["ok"], true);
    assert_eq!(doc["probe"]["engine"], "avante-engine");
    assert!(doc["probe"]["height_cm"].is_number());

    let caps = Command::new(bin()).arg("caps").env("PATH", "").output().unwrap();
    assert!(caps.status.success());
    let doc: serde_json::Value = serde_json::from_slice(&caps.stdout).unwrap();
    assert_eq!(doc["commands"].as_array().unwrap().len(), 6);
}

#[test]
fn doctor_fails_an_empty_resource_folder_and_names_what_is_missing() {
    let dir = tempfile::tempdir().unwrap();
    let out = Command::new(bin())
        .args(["doctor", "--resources", dir.path().to_str().unwrap()])
        .env("PATH", "")
        .output()
        .unwrap();
    assert!(!out.status.success());
    let doc: serde_json::Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(doc["ok"], false);
    let missing = doc["missing"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|v| v.as_str())
        .collect::<Vec<_>>()
        .join(",");
    assert!(missing.contains("engine-sidecar"));
    assert!(missing.contains("ffmpeg"));
    assert!(missing.contains("fcc-python"));
    assert!(missing.contains("tls-certs"));
}

#[test]
fn serve_keeps_one_thread_and_memory_under_the_data_folder() {
    let dir = tempfile::tempdir().unwrap();
    let data = dir.path().join("userdata");
    let mut child = Command::new(bin())
        .args(["serve", "--data-dir", data.to_str().unwrap()])
        .env("PATH", "")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    {
        let stdin = child.stdin.as_mut().unwrap();
        writeln!(stdin, "{}", r#"{"id":1,"cmd":"ping"}"#).unwrap();
        writeln!(stdin, "{}", r#"{"id":2,"cmd":"chat","text":"hello from the sidecar","now":1797200000}"#).unwrap();
        writeln!(stdin, "{}", r#"{"id":3,"cmd":"remember","text":"the deploy is friday","now":1797200000}"#).unwrap();
        writeln!(stdin, "{}", r#"{"id":4,"cmd":"notes"}"#).unwrap();
        writeln!(stdin, "{}", r#"{"id":5,"cmd":"status"}"#).unwrap();
        writeln!(stdin, "{}", r#"{"id":6,"cmd":"quit"}"#).unwrap();
    }
    let stdout = child.stdout.take().unwrap();
    let lines: Vec<serde_json::Value> = BufReader::new(stdout)
        .lines()
        .map(|l| serde_json::from_str(&l.unwrap()).unwrap())
        .collect();
    assert!(child.wait().unwrap().success());
    assert_eq!(lines.len(), 6);
    assert_eq!(lines[0]["ok"], true);
    assert_eq!(lines[1]["result"]["used_model"], false);
    assert!(lines[1]["result"]["reply"].as_str().unwrap().contains("saved"));
    assert_eq!(lines[2]["result"]["id"], "f-000001");
    assert_eq!(lines[3]["result"]["notes"], "the deploy is friday");
    assert_eq!(lines[4]["result"]["turns"], 2);
    for file in [
        data.join("memory/threads/main.jsonl"),
        data.join("memory/facts.jsonl"),
    ] {
        assert!(file.starts_with(&data), "{} escaped the data folder", file.display());
        assert!(file.is_file(), "{} missing", file.display());
    }
    let text = std::fs::read_to_string(data.join("memory/threads/main.jsonl")).unwrap();
    assert!(text.contains("hello from the sidecar"), "thread did not persist the message");
}
