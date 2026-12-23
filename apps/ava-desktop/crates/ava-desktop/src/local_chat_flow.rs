// The normal Send/Enter composer entry point, without a live model or provider.
use super::*;

fn test_app() -> (tempfile::TempDir, AvaApp) {
    let dir = tempfile::tempdir().unwrap();
    let data = UserPaths::new(dir.path().join("Ava data"));
    let mut app = AvaApp::open(data, Resources::discover(), Some(String::new())).unwrap();
    // Construct offline so no provider or updater starts during the test, then
    // exercise the regular composer. No routes exist for a remote fallback.
    app.force_offline = false;
    app.fcc.routes.clear();
    app.settings.model_mode = "local".into();
    (dir, app)
}

#[test]
fn selected_local_runner_stopped_saves_message_and_reports_local_error() {
    let (_dir, mut app) = test_app();
    app.input = "local question".into();
    app.send_current_input(&egui::Context::default());
    assert!(app.pending.is_none());
    let transcript = app.chat.transcript();
    assert_eq!(transcript.len(), 2);
    assert_eq!(transcript[0].2, "local question");
    assert_eq!(transcript[1].0, "ava");
    assert!(transcript[1].2.contains("local runner"), "{:?}", transcript);
    assert!(!transcript[1].2.contains("add a key"), "{:?}", transcript);
}

#[cfg(unix)]
mod loopback {
    use super::*;
    use std::io::{BufRead, BufReader, Read, Write};
    use std::net::{TcpListener, TcpStream};
    use std::process::Command;

    #[derive(Clone, Copy)]
    enum Reply { Good, Unready, Empty, Timeout, Redirect, Unprotected }

    fn read_request(stream: &mut TcpStream) -> (String, Vec<String>, String) {
        stream.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
        let mut reader = BufReader::new(stream);
        let mut first = String::new();
        reader.read_line(&mut first).unwrap();
        let mut headers = Vec::new();
        let mut len = 0usize;
        loop {
            let mut line = String::new();
            if reader.read_line(&mut line).unwrap() == 0 || line == "\r\n" { break; }
            let lower = line.to_ascii_lowercase();
            if let Some(n) = lower.strip_prefix("content-length:") {
                len = n.trim().parse().unwrap();
            }
            headers.push(line);
        }
        let mut body = vec![0; len];
        reader.read_exact(&mut body).unwrap();
        (first, headers, String::from_utf8(body).unwrap())
    }

    fn response(stream: &mut TcpStream, status: &str, body: &str, headers: &str) {
        let _ = write!(stream, "HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n{headers}\r\n{body}", body.len());
    }

    fn exercise(reply: Reply) -> (String, usize) {
        let (_dir, mut app) = test_app();
        // The listener is an in-process fake; a child stands in for the
        // supervised runner so the real composer capability checks run.
        let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        listener.set_nonblocking(true).unwrap();
        let port = listener.local_addr().unwrap().port();
        let child = Command::new("sh").args(["-c", "exec sleep 15"]).spawn().unwrap();
        app.llama_runner = Some(process::LocalRunner::fixture(child, port, "test-only-credential"));
        let server = std::thread::spawn(move || {
            let until = Instant::now() + Duration::from_secs(6);
            let mut posts = 0;
            loop {
                let mut stream = match listener.accept() {
                    Ok((stream, _)) => stream,
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock && Instant::now() < until => {
                        std::thread::sleep(Duration::from_millis(5));
                        continue;
                    }
                    Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => break,
                    Err(e) => panic!("{e}"),
                };
                let (first, headers, body) = read_request(&mut stream);
                let auth = headers.iter().any(|h| h.eq_ignore_ascii_case("authorization: Bearer test-only-credential\r\n"));
                if first.starts_with("GET /health ") {
                    match reply {
                        Reply::Unready => { response(&mut stream, "503 Service Unavailable", "{}", ""); break; }
                        Reply::Redirect => { response(&mut stream, "302 Found", "", "Location: http://127.0.0.1:1/forbidden\r\n"); break; }
                        _ => response(&mut stream, "200 OK", "{}", ""),
                    }
                } else if first.starts_with("GET /v1/models ") {
                    if matches!(reply, Reply::Unprotected) {
                        response(&mut stream, "200 OK", "{}", "");
                        break;
                    }
                    if auth {
                        response(&mut stream, "200 OK", r#"{"data":[{"id":"ava-local"}]}"#, "");
                    } else {
                        response(&mut stream, "401 Unauthorized", "{}", "");
                    }
                } else if first.starts_with("POST /v1/chat/completions ") {
                    assert!(auth);
                    posts += 1;
                    let doc: serde_json::Value = serde_json::from_str(&body).unwrap();
                    assert_eq!(doc["model"], "ava-local");
                    assert_eq!(doc["messages"][1]["content"], "local question");
                    assert_eq!(doc["stream"], false);
                    match reply {
                        Reply::Good => response(&mut stream, "200 OK", r#"{"choices":[{"message":{"content":"local answer"}}]}"#, ""),
                        Reply::Empty => response(&mut stream, "200 OK", r#"{"choices":[{"message":{"content":" "}}]}"#, ""),
                        Reply::Timeout => std::thread::sleep(Duration::from_millis(1400)),
                        _ => panic!("unready/unowned runner received prompt"),
                    }
                    break;
                } else {
                    panic!("unexpected request: {first}");
                }
            }
            posts
        });
        let ctx = egui::Context::default();
        app.input = "local question".into();
        app.send_current_input(&ctx);
        assert_eq!(app.chat.transcript().len(), 1, "user turn saved before worker reply");
        assert!(app.pending.is_some(), "normal composer stays responsive");
        app.input = "another question".into();
        app.send_current_input(&ctx);
        assert_eq!(app.chat.transcript().len(), 1, "pending blocks duplicate send");
        let deadline = Instant::now() + Duration::from_secs(6);
        while app.pending.is_some() && Instant::now() < deadline {
            app.poll_background(&ctx);
            std::thread::sleep(Duration::from_millis(5));
        }
        assert!(app.pending.is_none(), "worker returned within deadline");
        assert!(app.fcc_child.is_none(), "never started remote router");
        let transcript = app.chat.transcript();
        assert_eq!(transcript.len(), 2);
        assert_eq!(transcript[1].0, "ava");
        (transcript[1].2.clone(), server.join().unwrap())
    }

    #[test]
    fn actual_offline_env_keeps_keyed_fcc_disabled_and_local_composer_usable() {
        // A separate test process avoids changing the environment of parallel
        // tests; the same fixture exercises the real Send/Enter path there.
        const CHILD: &str = "AVA_TEST_OFFLINE_CHILD_R381";
        if std::env::var_os(CHILD).is_none() {
            let output = Command::new(std::env::current_exe().unwrap())
                .arg("app::local_chat_flow::loopback::actual_offline_env_keeps_keyed_fcc_disabled_and_local_composer_usable")
                .arg("--exact")
                .arg("--nocapture")
                .env(CHILD, "1")
                .env("AVA_OFFLINE", "1")
                .env("OPENROUTER_API_KEY", "synthetic-test-only-key")
                .output().unwrap();
            let stdout = String::from_utf8_lossy(&output.stdout);
            assert!(output.status.success() && stdout.contains("1 passed"), "subprocess: {stdout}\n{}", String::from_utf8_lossy(&output.stderr));
            return;
        }
        assert!(process::remote_offline());
        let (_dir, mut app) = test_app();
        app.fcc = load_fcc().unwrap();
        let route = app.fcc.routes.iter().find(|r| r.tier == "free" && r.provider_id == "openrouter").unwrap().clone();
        process::save_fcc_key(&app.paths, &route.provider_id, "synthetic-test-only-key").unwrap();
        app.settings.model_mode = "manual".into();
        app.settings.manual_route = route.id.clone();
        assert!(process::route_has_key(&app.fcc, &app.paths, &route));
        let sentinel = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        sentinel.set_nonblocking(true).unwrap();
        let port = sentinel.local_addr().unwrap().port();
        app.fcc.service.port = port;
        app.fcc.service.host = "127.0.0.1".into();
        let ctx = egui::Context::default();
        app.input = "keyed remote question".into();
        app.send_current_input(&ctx);
        assert!(app.pending.is_none());
        assert_eq!(app.chat.transcript().len(), 2);
        assert!(app.chat.transcript()[1].2.contains("AVA_OFFLINE disables remote FCC"));
        app.start_fcc_now();
        assert!(app.fcc_child.is_none());
        assert!(process::prepare_chat_call(&app.fcc, &app.paths, &route.id, "system", "user").err().unwrap().contains("AVA_OFFLINE"));
        let call = process::ChatCall {
            url: format!("http://127.0.0.1:{port}/v1/chat/completions"),
            headers: vec![],
            body: serde_json::json!({}),
        };
        assert!(process::perform_chat_call(&call, &app.res).unwrap_err().contains("AVA_OFFLINE"));
        assert!(matches!(sentinel.accept(), Err(e) if e.kind() == std::io::ErrorKind::WouldBlock), "offline guard must not connect");
        let (reply, posts) = exercise(Reply::Good);
        assert_eq!(posts, 1);
        assert_eq!(reply, "[local GGUF] local answer");
    }

    #[test]
    fn selected_local_composer_one_attributed_completion() {
        let (reply, posts) = exercise(Reply::Good);
        assert_eq!(posts, 1);
        assert_eq!(reply, "[local GGUF] local answer");
    }

    #[test]
    fn selected_local_composer_rejects_unready_redirect_and_unprotected_listener() {
        for (case, message) in [(Reply::Unready, "not ready"), (Reply::Redirect, "not ready"), (Reply::Unprotected, "identity check refused")] {
            let (reply, posts) = exercise(case);
            assert_eq!(posts, 0);
            assert!(reply.contains(message), "{reply}");
        }
    }

    #[test]
    fn selected_local_composer_empty_or_timed_out_has_no_fallback() {
        for (case, message) in [(Reply::Empty, "no words"), (Reply::Timeout, "timed out")] {
            let (reply, posts) = exercise(case);
            assert_eq!(posts, 1);
            assert!(reply.contains(message), "{reply}");
            assert!(!reply.contains("local answer"));
        }
    }
}

#[test]
fn local_choice_preserves_local_commands_and_forced_offline_smoke() {
    let (_dir, mut app) = test_app();
    let ctx = egui::Context::default();
    app.input = "/help export cut".into();
    app.send_current_input(&ctx);
    assert!(app.chat.transcript().last().unwrap().2.contains("Export MP4"));
    assert!(app.pending.is_none());
    app.force_offline = true;
    app.input = "offline smoke".into();
    app.send_current_input(&ctx);
    assert!(app.chat.transcript().last().unwrap().2.contains("saved to your thread"));
    assert!(app.pending.is_none());
}
