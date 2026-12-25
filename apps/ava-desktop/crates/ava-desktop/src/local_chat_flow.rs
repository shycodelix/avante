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

const BRIEF: &str = "brief café\r\n- first\n\n  let x = \"✓\";\rnext";
const BRIEF_LF: &str = "brief café\n- first\n\n  let x = \"✓\";\nnext";

fn composer_frame(
    app: &mut AvaApp,
    ctx: &egui::Context,
    outside: &mut String,
    events: Vec<egui::Event>,
    modifiers: egui::Modifiers,
) -> (egui::Rect, egui::Rect) {
    let mut rects = (egui::Rect::NOTHING, egui::Rect::NOTHING);
    let _ = ctx.run(egui::RawInput {
        screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(900.0, 400.0))),
        modifiers,
        events,
        ..Default::default()
    }, |ctx| {
        egui::CentralPanel::default().show(ctx, |ui| {
            rects.0 = ui.add(egui::TextEdit::singleline(outside).desired_width(120.0)).rect;
            rects.1 = ui.available_rect_before_wrap();
            app.ui_composer(ui);
        });
    });
    rects
}

fn click_composer_frame(app: &mut AvaApp, ctx: &egui::Context, outside: &mut String, pos: egui::Pos2) {
    for pressed in [true, false] {
        composer_frame(app, ctx, outside, vec![
            egui::Event::PointerMoved(pos),
            egui::Event::PointerButton { pos, button: egui::PointerButton::Primary, pressed, modifiers: egui::Modifiers::NONE },
        ], egui::Modifiers::NONE);
    }
}

fn enter_composer_frame(app: &mut AvaApp, ctx: &egui::Context, outside: &mut String, modifiers: egui::Modifiers) {
    for pressed in [true, false] {
        composer_frame(app, ctx, outside, vec![egui::Event::Key {
            key: egui::Key::Enter, physical_key: None, pressed, repeat: false, modifiers,
        }], modifiers);
    }
}

fn focus_composer(app: &mut AvaApp, ctx: &egui::Context, outside: &mut String) -> egui::Rect {
    let (other, composer) = composer_frame(app, ctx, outside, vec![], egui::Modifiers::NONE);
    click_composer_frame(app, ctx, outside, composer.min + egui::vec2(20.0, 12.0));
    assert!(ctx.memory(|m| m.focused()).is_some(), "the actual text edit has focus");
    other
}

fn composer_context() -> egui::Context {
    let ctx = egui::Context::default();
    install_fonts(&ctx);
    apply_theme(&ctx);
    ctx
}

#[test]
fn r459_focused_enter_submits_exactly_once() {
    let (_dir, mut app) = test_app();
    let ctx = composer_context();
    let mut outside = String::new();
    focus_composer(&mut app, &ctx, &mut outside);
    composer_frame(&mut app, &ctx, &mut outside, vec![egui::Event::Paste("one question".into())], egui::Modifiers::NONE);
    assert_eq!(app.input, "one question", "actual Paste reaches the composer");
    enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::NONE);
    assert_eq!(app.chat.transcript().len(), 2, "focused Enter records one user turn and one local stopped reply");
    assert_eq!(app.chat.transcript()[0].2, "one question");
    assert!(app.input.is_empty());
    enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::NONE);
    assert_eq!(app.chat.transcript().len(), 2);
}

#[test]
fn r459_structured_paste_shift_enter_and_reopen() {
    let (_dir, mut app) = test_app();
    app.chat.send("old", "2026-12-24", None).unwrap();
    let journal = app.paths.thread_file();
    let prefix = std::fs::read(&journal).unwrap();
    let ctx = composer_context();
    let mut outside = String::new();
    let other = focus_composer(&mut app, &ctx, &mut outside);
    composer_frame(&mut app, &ctx, &mut outside, vec![egui::Event::Paste(BRIEF.into())], egui::Modifiers::NONE);
    assert_eq!(app.input.replace("\r\n", "\n").replace('\r', "\n"), BRIEF_LF, "Paste does not flatten paragraphs");
    enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::SHIFT);
    composer_frame(&mut app, &ctx, &mut outside, vec![egui::Event::Text("end".into())], egui::Modifiers::NONE);
    let expected = format!("{BRIEF_LF}\nend");
    assert_eq!(app.chat.transcript().len(), 2, "Shift+Enter edits rather than sends");
    click_composer_frame(&mut app, &ctx, &mut outside, other.center());
    enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::NONE);
    assert_eq!(app.chat.transcript().len(), 2, "Enter in another widget must not send");
    assert_eq!(app.input.replace("\r\n", "\n").replace('\r', "\n"), expected);
    focus_composer(&mut app, &ctx, &mut outside);
    enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::NONE);
    let turns = app.chat.transcript();
    assert_eq!(turns.len(), 4);
    assert_eq!(turns[2].2, expected);
    assert!(app.input.is_empty());
    let bytes = std::fs::read(&journal).unwrap();
    assert!(bytes.starts_with(&prefix));
    assert_eq!(bytes[prefix.len()..].iter().filter(|&&b| b == b'\n').count(), 2, "one physical JSONL record per turn");
    let reopened = ChatEngine::open_with_rules(app.paths.clone(), None).unwrap();
    assert_eq!(reopened.transcript(), turns);
}

#[test]
fn r459_rejected_preacceptance_keeps_the_draft() {
    let (_dir, mut app) = test_app();
    app.chat = ChatEngine::open_with_rules(app.paths.clone(), None).unwrap();
    // A directory at the journal path guarantees a pre-acceptance write failure
    // without relying on permissions of the runner's operating system.
    std::fs::create_dir_all(app.paths.thread_file()).unwrap();
    app.input = "retry this draft".into();
    app.send_current_input(&egui::Context::default());
    assert_eq!(app.input, "retry this draft");
    assert!(app.chat.transcript().is_empty());
    assert!(app.pending.is_none());
}

#[test]
fn r459_pending_and_repeat_enter_do_not_send_the_next_draft() {
    let (_dir, mut app) = test_app();
    let ctx = composer_context();
    let mut outside = String::new();
    let (tx, rx) = mpsc::channel();
    app.pending = Some(PendingChat { rx, day: "2026-12-24".into(), route_name: "fixture".into() });
    focus_composer(&mut app, &ctx, &mut outside);
    composer_frame(&mut app, &ctx, &mut outside, vec![egui::Event::Paste("next draft".into())], egui::Modifiers::NONE);
    let enter = |pressed| egui::Event::Key {
        key: egui::Key::Enter, physical_key: None, pressed, repeat: false, modifiers: egui::Modifiers::NONE,
    };
    composer_frame(&mut app, &ctx, &mut outside, vec![enter(true)], egui::Modifiers::NONE);
    assert_eq!(app.input, "next draft");
    assert!(app.chat.transcript().is_empty());
    // Reply finishes while the key is held: a repeat press must not send.
    app.pending.take();
    drop(tx);
    composer_frame(&mut app, &ctx, &mut outside, vec![enter(true)], egui::Modifiers::NONE);
    composer_frame(&mut app, &ctx, &mut outside, vec![enter(false)], egui::Modifiers::NONE);
    assert_eq!(app.input, "next draft");
    assert!(app.chat.transcript().is_empty());
    enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::NONE);
    assert_eq!(app.chat.transcript().len(), 2);
    assert_eq!(app.chat.transcript()[0].2, "next draft");
}

#[test]
fn r459_explicit_send_rejects_multiline_commands_and_accepts_a_single_line() {
    let (_dir, mut app) = test_app();
    app.chat = ChatEngine::open_with_rules(app.paths.clone(), None).unwrap();
    let ctx = composer_context();
    let mut outside = String::new();
    focus_composer(&mut app, &ctx, &mut outside);
    composer_frame(&mut app, &ctx, &mut outside, vec![egui::Event::Paste("/remember one\ntwo".into())], egui::Modifiers::NONE);
    enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::NONE);
    assert!(app.chat.transcript().is_empty());
    assert!(app.chat.memory().notes().is_empty());
    assert_eq!(app.input, "/remember one\ntwo");
    app.input = "ordinary send".into();
    let (_, composer) = composer_frame(&mut app, &ctx, &mut outside, vec![], egui::Modifiers::NONE);
    click_composer_frame(&mut app, &ctx, &mut outside, egui::pos2(composer.max.x - 42.0, composer.min.y + 16.0));
    assert_eq!(app.chat.transcript().len(), 2, "the actual Send button records a turn");
    assert_eq!(app.chat.transcript()[0].2, "ordinary send");
    assert!(app.input.is_empty());
    app.input = "/remember one rule".into();
    app.send_current_input(&ctx);
    assert_eq!(app.chat.transcript().len(), 4);
    assert!(app.chat.memory().notes().contains("one rule"));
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
    enum Reply { Good, Structured, Unready, Empty, Timeout, Redirect, Unprotected, TrimContext, Oversize, SmallSlot, BadCount, ZeroCount, CountUnavailable, BadProps }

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
        // Use the actual checked-in default rules, not a short test-only rule.
        // This reproduces the default 5683-byte rule file that R389 rejected
        // before any protected loopback call. No model weights are involved.
        let rule_path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../../../docs/andrew-rules.md");
        app.chat = ava_core::chat::ChatEngine::open_with_rules(app.paths.clone(), Some(rule_path)).unwrap();
        let rules = ava_core::apps::redact_text(app.chat.rules_text().trim());
        assert!(rules.contains("## Tools and licences"), "real project rules fixture");
        if matches!(reply, Reply::TrimContext) {
            app.chat.memory_mut().save("local question relevant café note", "user", "2026-12-23").unwrap();
            app.chat.memory_mut().save(&format!("optional oversized note {}", "界".repeat(1000)), "user", "2026-12-23").unwrap();
            app.chat.send(&format!("optional oversized old turn {}", "🌱".repeat(750)), "2026-12-23", None).unwrap();
            app.chat.send("most recent thread turn", "2026-12-23", None).unwrap();
        }
        let ask = if matches!(reply, Reply::Structured) { BRIEF_LF } else { "local question" };
        let prior = app.chat.transcript();
        let notes_before = app.chat.memory().notes();
        let prior_len = prior.len();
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
            let mut counts = 0;
            let mut identity_verified = false;
            let mut counted_body = None;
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
                        identity_verified = true;
                        response(&mut stream, "200 OK", r#"{"data":[{"id":"ava-local"}]}"#, "");
                    } else {
                        response(&mut stream, "401 Unauthorized", "{}", "");
                    }
                } else if first.starts_with("GET /props ") {
                    assert!(auth && identity_verified);
                    if matches!(reply, Reply::BadProps) {
                        response(&mut stream, "200 OK", r#"{"default_generation_settings":{"n_ctx":"4096"}}"#, "");
                        break;
                    }
                    let size = if matches!(reply, Reply::SmallSlot) { 2000 } else { 4096 };
                    response(&mut stream, "200 OK", &format!(r#"{{"default_generation_settings":{{"n_ctx":{size}}}}}"#), "");
                } else if first.starts_with("POST /v1/chat/completions/input_tokens ") {
                    assert!(auth && identity_verified);
                    counts += 1;
                    let doc: serde_json::Value = serde_json::from_str(&body).unwrap();
                    let system = doc["messages"][0]["content"].as_str().unwrap();
                    assert!(system.contains(&rules), "all required rules are present");
                    assert_eq!(doc["messages"][1]["content"], ask);
                    assert_eq!(doc["max_tokens"], 1200);
                    assert_eq!(doc["messages"].as_array().unwrap().len(), 2);
                    assert_eq!(doc["stream"], false);
                    if matches!(reply, Reply::BadCount) {
                        response(&mut stream, "200 OK", r#"{"object":"response.input_tokens","input_tokens":"2000"}"#, "");
                        break;
                    }
                    if matches!(reply, Reply::ZeroCount) {
                        response(&mut stream, "200 OK", r#"{"object":"response.input_tokens","input_tokens":0}"#, "");
                        break;
                    }
                    if matches!(reply, Reply::CountUnavailable) {
                        response(&mut stream, "404 Not Found", "{}", "");
                        break;
                    }
                    // Values stand in for the selected model's exact token count;
                    // the ordinary rules are large in bytes but exactly fit the
                    // 4096 - 1200 input-token boundary in the Good fixture.
                    let n = match reply {
                        Reply::Good | Reply::Structured => 2896,
                        Reply::Oversize => 2897,
                        Reply::SmallSlot => 1000,
                        Reply::TrimContext if system.contains("optional oversized") => 3000,
                        _ => 2500,
                    };
                    counted_body = Some(body);
                    response(&mut stream, "200 OK", &format!(r#"{{"object":"response.input_tokens","input_tokens":{n}}}"#), "");
                    if matches!(reply, Reply::Oversize | Reply::SmallSlot) { break; }
                } else if first.starts_with("POST /v1/chat/completions ") {
                    assert!(auth && identity_verified);
                    assert_eq!(counted_body.as_deref(), Some(body.as_str()), "generate only the exact previously counted body");

                    posts += 1;
                    let doc: serde_json::Value = serde_json::from_str(&body).unwrap();
                    assert_eq!(doc["model"], "ava-local");
                    assert_eq!(doc["messages"][1]["content"], ask);
                    assert_eq!(doc["stream"], false);
                    if matches!(reply, Reply::TrimContext) {
                        let system = doc["messages"][0]["content"].as_str().unwrap();
                        assert!(system.contains("local question relevant café note"));
                        assert!(system.contains("most recent thread turn"));
                        assert!(!system.contains("optional oversized"));
                        assert!(counts >= 2 && counts <= 4, "bounded re-count after dropping optional context");
                    } else {
                        assert_eq!(counts, 1);
                    }
                    match reply {
                        Reply::Good | Reply::Structured | Reply::TrimContext => response(&mut stream, "200 OK", r#"{"choices":[{"message":{"content":"local answer"}}]}"#, ""),
                        Reply::Empty => response(&mut stream, "200 OK", r#"{"choices":[{"message":{"content":" "}}]}"#, ""),
                        Reply::Timeout => std::thread::sleep(Duration::from_millis(1400)),
                        _ => panic!("unready/unowned runner received prompt"),
                    }
                    break;
                } else {
                    panic!("unexpected request: {first}");
                }
            }
            if posts == 0 {
                // A refused preflight must not even open a generation connection.
                std::thread::sleep(Duration::from_millis(75));
                assert!(matches!(listener.accept(), Err(e) if e.kind() == std::io::ErrorKind::WouldBlock));
            }
            posts
        });
        let ctx = if matches!(reply, Reply::Structured) { composer_context() } else { egui::Context::default() };
        if matches!(reply, Reply::Structured) {
            let mut outside = String::new();
            focus_composer(&mut app, &ctx, &mut outside);
            composer_frame(&mut app, &ctx, &mut outside, vec![egui::Event::Paste(BRIEF.into())], egui::Modifiers::NONE);
            enter_composer_frame(&mut app, &ctx, &mut outside, egui::Modifiers::NONE);
        } else {
            app.input = ask.into();
            app.send_current_input(&ctx);
        }
        assert_eq!(app.chat.transcript().len(), prior_len + 1, "user turn saved before worker reply");
        assert_eq!(app.chat.transcript()[prior_len].2, ask);
        assert!(app.input.is_empty());
        assert!(app.pending.is_some(), "normal composer stays responsive");
        app.input = "another question".into();
        app.send_current_input(&ctx);
        assert_eq!(app.chat.transcript().len(), prior_len + 1, "pending blocks duplicate send");
        assert_eq!(app.input, "another question", "pending retains the next draft");
        let deadline = Instant::now() + Duration::from_secs(6);
        while app.pending.is_some() && Instant::now() < deadline {
            app.poll_background(&ctx);
            std::thread::sleep(Duration::from_millis(5));
        }
        assert!(app.pending.is_none(), "worker returned within deadline");
        assert!(app.fcc_child.is_none(), "never started remote router");
        let transcript = app.chat.transcript();
        assert_eq!(transcript.len(), prior_len + 2);
        assert_eq!(&transcript[..prior_len], prior.as_slice(), "existing transcript stays intact");
        assert_eq!(app.chat.memory().notes(), notes_before, "stored notes stay intact");
        assert_eq!(transcript[prior_len + 1].0, "ava");
        (transcript[prior_len + 1].2.clone(), server.join().unwrap())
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
    fn r459_structured_composer_counts_and_sends_same_request_once() {
        let (reply, posts) = exercise(Reply::Structured);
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
    fn selected_local_composer_recounts_trimmed_context_without_losing_rules_or_history() {
        let (reply, posts) = exercise(Reply::TrimContext);
        assert_eq!(posts, 1);
        assert_eq!(reply, "[local GGUF] local answer");
    }

    #[test]
    fn selected_local_composer_refuses_actual_token_overflow_and_smaller_slots() {
        for case in [Reply::Oversize, Reply::SmallSlot] {
            let (reply, posts) = exercise(case);
            assert_eq!(posts, 0);
            assert!(reply.contains("local context budget") && reply.contains("no remote fallback"), "{reply}");
        }
    }

    #[test]
    fn selected_local_composer_refuses_unavailable_or_malformed_token_preflight() {
        for case in [Reply::BadCount, Reply::ZeroCount, Reply::CountUnavailable, Reply::BadProps] {
            let (reply, posts) = exercise(case);
            assert_eq!(posts, 0);
            assert!(reply.contains("local runner") && reply.contains("no remote fallback"), "{reply}");
        }
    }

    #[test]
    fn selected_local_composer_refuses_transport_cap_before_contacting_runner() {
        let (dir, mut app) = test_app();
        let rule_path = dir.path().join("huge-rules.md");
        std::fs::write(&rule_path, "x".repeat(ava_core::chat::LOCAL_MAX_REQUEST_BYTES)).unwrap();
        app.chat = ava_core::chat::ChatEngine::open_with_rules(app.paths.clone(), Some(rule_path)).unwrap();
        let sentinel = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        sentinel.set_nonblocking(true).unwrap();
        let child = Command::new("sh").args(["-c", "exec sleep 15"]).spawn().unwrap();
        app.llama_runner = Some(process::LocalRunner::fixture(child, sentinel.local_addr().unwrap().port(), "test-only-credential"));
        app.input = "local question".into();
        app.send_current_input(&egui::Context::default());
        assert!(app.pending.is_none());
        assert!(app.fcc_child.is_none());
        assert_eq!(app.chat.transcript().len(), 2);
        assert_eq!(app.chat.transcript()[0].2, "local question");
        assert!(app.chat.transcript()[1].2.contains("local transport size limit"));
        assert!(matches!(sentinel.accept(), Err(e) if e.kind() == std::io::ErrorKind::WouldBlock));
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
