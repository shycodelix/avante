//! Internal deterministic loopback fixture. Owns all addresses and credential
//! generation; never accepts an external executable/port/key/response.
use super::*;
use std::net::{TcpListener, TcpStream};
use std::thread::JoinHandle;

pub(crate) const QUESTION: &str = "installed local mock question";
const REPLY: &str = r#"{"choices":[{"message":{"content":"protected MOCK reply (not model inference)"}}]}"#;

fn read_request(stream: &mut TcpStream) -> Result<(String, Vec<String>, Vec<u8>), String> {
    stream.set_read_timeout(Some(Duration::from_secs(2))).map_err(|_| "mock timeout setup failed")?;
    // Bound headers and the complete body. No output from either is logged.
    let mut reader = BufReader::new(stream.take(80 * 1024));
    let mut first = String::new();
    reader.read_line(&mut first).map_err(|_| "mock request line unreadable")?;
    let mut headers = Vec::new();
    let mut len = 0usize;
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line).map_err(|_| "mock headers unreadable")? == 0 {
            return Err("mock headers incomplete".into());
        }
        if line == "\r\n" { break; }
        if let Some(n) = line.to_ascii_lowercase().strip_prefix("content-length:") {
            len = n.trim().parse().map_err(|_| "mock invalid content length")?;
        }
        headers.push(line);
    }
    if len > ava_core::chat::LOCAL_MAX_REQUEST_BYTES { return Err("mock request too large".into()); }
    let mut body = vec![0; len];
    reader.read_exact(&mut body).map_err(|_| "mock body incomplete")?;
    Ok((first, headers, body))
}

fn response(stream: &mut TcpStream, status: &str, body: &str) -> Result<(), String> {
    write!(stream, "HTTP/1.1 {status}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len())
        .map_err(|_| "mock response write failed".into())
}

fn accept(listener: &TcpListener, deadline: Instant) -> Result<TcpStream, String> {
    loop {
        match listener.accept() {
            Ok((stream, addr)) if addr.ip().is_loopback() => return Ok(stream),
            Ok(_) => return Err("non-loopback mock connection".into()),
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock && Instant::now() < deadline =>
                std::thread::sleep(Duration::from_millis(5)),
            Err(_) => return Err("mock request missing or timed out".into()),
        }
    }
}

fn serve(listener: TcpListener, key: String, rules: String) -> Result<(), String> {
    let deadline = Instant::now() + Duration::from_secs(10);
    let sequence = [
        ("GET /health ", false, "200 OK", "{}"),
        ("GET /v1/models ", false, "401 Unauthorized", "{}"),
        ("GET /v1/models ", true, "200 OK", r#"{"data":[{"id":"ava-local"}]}"#),
        ("GET /props ", true, "200 OK", r#"{"default_generation_settings":{"n_ctx":4096}}"#),
        ("POST /v1/chat/completions/input_tokens ", true, "200 OK", r#"{"object":"response.input_tokens","input_tokens":2896}"#),
        ("POST /v1/chat/completions ", true, "200 OK", REPLY),
    ];
    let expected_auth = format!("Bearer {key}");
    let mut counted = Vec::new();
    for (step, (method, protected, status, reply)) in sequence.into_iter().enumerate() {
        let mut stream = accept(&listener, deadline)?;
        let (request, headers, body) = read_request(&mut stream)?;
        let auth: Vec<_> = headers.iter().filter(|h| h.to_ascii_lowercase().starts_with("authorization:")).collect();
        if !request.starts_with(method)
            || (if protected { auth.len() != 1 || auth[0].split_once(':').map(|(_, value)| value.trim()) != Some(expected_auth.as_str()) }
                else { !auth.is_empty() })
        {
            return Err(format!("mock readiness/identity/protocol mismatch at step {step}"));
        }
        if step == 4 {
            let doc: Value = serde_json::from_slice(&body).map_err(|_| "mock counted invalid JSON")?;
            let system = doc["messages"][0]["content"].as_str().unwrap_or_default();
            if doc["model"] != "ava-local" || doc["max_tokens"] != 1200 || doc["stream"] != false
                || doc["messages"].as_array().map(Vec::len) != Some(2)
                || doc["messages"][0]["role"] != "system"
                || doc["messages"][1]["role"] != "user" || doc["messages"][1]["content"] != QUESTION
                || rules.is_empty() || !system.contains(&rules)
            { return Err("mock counted body lost required rules/current message or reserve".into()); }
            counted = body;
        } else if step == 5 && body != counted {
            return Err("mock generation did not use exact counted body".into());
        }
        response(&mut stream, status, reply)?;
    }
    // Reject duplicate generation. Deadline remains bounded.
    std::thread::sleep(Duration::from_millis(100));
    if !matches!(listener.accept(), Err(e) if e.kind() == std::io::ErrorKind::WouldBlock) {
        return Err("mock unexpected extra connection".into());
    }
    Ok(())
}

pub(crate) fn start(data: &UserPaths, rules: String) -> Result<(LocalRunner, JoinHandle<Result<(), String>>), String> {
    // No route from the normal UI. Fixed smoke-only loopback/child; keep the
    // production open/start credential and process contract unchanged.
    if !remote_offline() || data.root() != Path::new("/home/tester/local-smoke")
        || std::env::var("AVA_SMOKE_LOCAL_MOCK").ok().as_deref() != Some("1")
    { return Err("local mock guard refused".into()); }
    let listener = TcpListener::bind(("127.0.0.1", 0)).map_err(|_| "mock bind failed")?;
    listener.set_nonblocking(true).map_err(|_| "mock nonblocking failed")?;
    let port = listener.local_addr().map_err(|_| "mock port failed")?.port();
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|_| "mock credential generation failed")?;
    let key = bytes.iter().map(|byte| format!("{byte:02x}")).collect::<Vec<_>>().join("");
    let key_file = tempfile::NamedTempFile::new_in(data.tmp_dir()).map_err(|_| "mock temporary file failed")?;
    // Fixed bounded process stands in for a supervised runner, not llama.cpp.
    let child = Command::new("/bin/sleep").arg("20").stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null())
        .spawn().map_err(|_| "mock child failed")?;
    let server_key = key.clone();
    let runner = LocalRunner { child: Some(child), port, key, _key_file: key_file, timeout: Duration::from_secs(3) };
    // On thread creation failure the runner is dropped and its child stopped.
    let fixture = std::thread::Builder::new().spawn(move || serve(listener, server_key, rules))
        .map_err(|_| "mock thread failed")?;
    Ok((runner, fixture))
}
