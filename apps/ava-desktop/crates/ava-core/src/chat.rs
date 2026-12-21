//! The chat engine: one endless thread with memory, offline first.
//!
//! A turn is always saved before a model is asked. When no model lane is
//! connected (the clean-machine case) the user turn and an honest Ava reply are
//! both written to the journal, so sending a message still works with no
//! network, no key and no model. When a transport is supplied, the prompt is
//! the latest fold + recent turns + the live memory notes; any failure leaves
//! the message saved and reports one short, redacted line.

use crate::apps::redact_text;
use crate::memory::Memory;
use crate::paths::UserPaths;
use crate::thread::{Entry, Thread, KEEP_TURNS};
use std::fs;
use std::path::{Path, PathBuf};

pub const OFFLINE_LINE: &str = "saved to your thread and memory. no model lane is connected yet — add a key in settings when online and i'll answer with a model.";

pub struct ChatEngine {
    paths: UserPaths,
    thread: Thread,
    memory: Memory,
    rules_path: Option<PathBuf>,
}

#[derive(Clone, Debug)]
pub struct ChatReply {
    pub user_turn_id: String,
    pub reply_turn_id: String,
    pub reply: String,
    pub used_model: bool,
}

fn discover_rules_file() -> Option<PathBuf> {
    if let Ok(file) = std::env::var("AVANTE_RULES_FILE") {
        let path = PathBuf::from(file);
        if path.is_file() {
            return Some(path);
        }
    }
    let cwd = std::env::current_dir().ok()?;
    for dir in cwd.ancestors() {
        let path = dir.join("docs/andrew-rules.md");
        if path.is_file() {
            return Some(path);
        }
    }
    None
}

fn append_rule_file(path: &Path, rule: &str, day: &str) -> Result<bool, String> {
    let clean = rule.split_whitespace().collect::<Vec<_>>().join(" ");
    if clean.is_empty() {
        return Err("rules: a learned rule needs words".into());
    }
    if redact_text(&clean) != clean {
        return Err("rules: a learned rule cannot hold a secret".into());
    }
    let text = fs::read_to_string(path).unwrap_or_else(|_| "# Andrew's rules and preferences\n".into());
    let folded = clean.to_lowercase();
    for line in text.lines() {
        if let Some(body) = line.trim().strip_prefix("- ") {
            let core = body.split(" (").next().unwrap_or(body).trim().to_lowercase();
            if core == folded {
                return Ok(false);
            }
        }
    }
    let new_line = format!("- {clean} (remember, {day})");
    let lines: Vec<String> = text.lines().map(|line| line.to_string()).collect();
    let heading = lines.iter().position(|line| line.trim() == "## Learned rules");
    let next = match heading {
        Some(head) => {
            let end = lines[head + 1..]
                .iter()
                .position(|line| line.trim_start().starts_with("## "))
                .map(|i| head + 1 + i)
                .unwrap_or(lines.len());
            let mut out = lines[..end].to_vec();
            while out.last().map(|line| line.trim().is_empty()).unwrap_or(false) {
                out.pop();
            }
            out.push(new_line);
            if end < lines.len() {
                out.push(String::new());
                out.extend(lines[end..].iter().cloned());
            }
            out
        }
        None => {
            let mut out = lines.clone();
            while out.last().map(|line| line.trim().is_empty()).unwrap_or(false) {
                out.pop();
            }
            if !out.is_empty() {
                out.push(String::new());
            }
            out.push("## Learned rules".into());
            out.push(new_line);
            out
        }
    };
    fs::write(path, format!("{}\n", next.join("\n"))).map_err(|e| format!("rules: cannot write {}: {e}", path.display()))?;
    Ok(true)
}

// Exact, local help only. Never treat instructions, filenames or history as commands.
pub fn export_help(text: &str) -> Option<&'static str> {
    let query = text.trim().trim_end_matches(['?', '.']).to_ascii_lowercase();
    let words: Vec<_> = query.split_whitespace().collect();
    let mut intent = words.as_slice();
    if let ["how", "do" | "can", "i", rest @ ..] | ["how", "to", rest @ ..] = intent {
        intent = rest;
    }
    if let [rest @ .., "in", "ava", "desktop"] = intent {
        intent = rest;
    }
    match intent {
        ["/help", "export", "cut"] | ["export", "the", "selected", "cut"]
        | ["export", "selected", "cut"] | ["export", "one", "local", "cut"] => {}
        ["export", "cut", id] if id.parse::<u32>().is_ok_and(|n| n > 0) => {}
        _ => return None,
    }
    Some("Open Export cut in Ava Desktop. Drop a local H.264/AAC MP4 or enter its full path. Use Add cut, select the cut, and set In and Out in source seconds. Choose a new name and click Export MP4. The 9:16 file goes in Ava’s exports folder. Wait for Completed. This help message starts no export.")
}

impl ChatEngine {
    pub fn open(paths: UserPaths) -> Result<Self, String> {
        Self::open_with_rules(paths, discover_rules_file())
    }

    /// Open with an explicit rules file (tests pass a temp file; the app
    /// discovers `docs/andrew-rules.md` from the repo or AVANTE_RULES_FILE).
    pub fn open_with_rules(paths: UserPaths, rules_path: Option<PathBuf>) -> Result<Self, String> {
        paths.ensure().map_err(|e| format!("chat: cannot create the data folder: {e}"))?;
        let thread = Thread::open(paths.thread_file())?;
        let memory = Memory::open(paths.facts_file())?;
        Ok(Self { paths, thread, memory, rules_path })
    }

    /// Read the rules file fresh on every turn, so a new `/remember` rule is
    /// seen on the next turn without a restart.
    pub fn rules_text(&self) -> String {
        self.rules_path
            .as_ref()
            .and_then(|path| fs::read_to_string(path).ok())
            .unwrap_or_default()
    }

    pub fn paths(&self) -> &UserPaths {
        &self.paths
    }
    pub fn thread(&self) -> &Thread {
        &self.thread
    }
    pub fn memory(&self) -> &Memory {
        &self.memory
    }
    pub fn memory_mut(&mut self) -> &mut Memory {
        &mut self.memory
    }

    /// The prompt every turn carries: rules first, then notes, then the thread.
    pub fn system_prompt(&self) -> String {
        let mut out = String::from("you are ava: short, warm, direct, one endless thread with memory.\n");
        let rules = self.rules_text();
        if !rules.trim().is_empty() {
            out.push_str("<andrew-rules>\n");
            out.push_str(&redact_text(rules.trim()));
            out.push_str("\n</andrew-rules>\n");
        }
        let notes = self.memory.notes();
        if !notes.is_empty() {
            out.push_str("<ava-notes>\n");
            out.push_str(&notes);
            out.push_str("\n</ava-notes>\n");
        }
        let lines = self.thread.prompt_lines(KEEP_TURNS);
        if !lines.is_empty() {
            out.push_str("<ava-thread>\n");
            out.push_str(&lines.join("\n"));
            out.push_str("\n</ava-thread>\n");
        }
        out
    }

    /// Send one message and record both turns. `transport` receives the system
    /// prompt and the user's message; without one the turn is answered by the
    /// offline line and still written.
    pub fn send(
        &mut self,
        text: &str,
        day: &str,
        mut transport: Option<&mut dyn FnMut(&str, &str) -> Result<String, String>>,
    ) -> Result<ChatReply, String> {
        let trimmed = text.trim();
        if trimmed.is_empty() {
            return Err("chat: a message needs words".into());
        }
        if trimmed.contains('\n') || trimmed.contains('\r') {
            return Err("chat: one message is one line".into());
        }
        if let Some(guide) = export_help(trimmed) {
            self.thread.append_turn("user", "user", day, trimmed)?;
            return self.append_ava_reply(guide, day, false);
        }
        // Rules and memory commands work offline and are still visible in the thread.
        if trimmed == "/rules" || trimmed.starts_with("/rules ") {
            let rules = self.rules_text();
            let user_id = self.thread.append_turn("user", "user", day, trimmed)?;
            let reply = if rules.trim().is_empty() {
                "no rules file yet".to_string()
            } else {
                redact_text(rules.trim())
            };
            let journal_reply = reply.replace("\r\n", " ").replace(['\r', '\n'], " ");
            let reply_id = self.thread.append_turn("ava", "assistant", day, &journal_reply)?;
            return Ok(ChatReply { user_turn_id: user_id, reply_turn_id: reply_id, reply, used_model: false });
        }
        if let Some(rest) = trimmed.strip_prefix("/remember ").or_else(|| trimmed.strip_prefix("remember: ")) {
            let rule = rest.trim();
            let user_id = self.thread.append_turn("user", "user", day, trimmed)?;
            if rule.is_empty() || redact_text(rule).as_str() != rule {
                let reply = if rule.is_empty() {
                    "rules: a learned rule needs words".to_string()
                } else {
                    "rules: a learned rule cannot hold a secret".to_string()
                };
                let reply_id = self.thread.append_turn("ava", "assistant", day, &reply)?;
                return Ok(ChatReply { user_turn_id: user_id, reply_turn_id: reply_id, reply, used_model: false });
            }
            let id = self.memory.save(rule, "user", day)?;
            let reply = match self.rules_path.clone() {
                Some(path) => match append_rule_file(&path, rule, day) {
                    Ok(true) => format!("added rule to docs/andrew-rules.md: {rule}"),
                    Ok(false) => format!("rule already in docs/andrew-rules.md: {rule}"),
                    Err(e) => e,
                },
                None => format!("saved as {id}: {rule}"),
            };
            let reply_id = self.thread.append_turn("ava", "assistant", day, &reply)?;
            return Ok(ChatReply { user_turn_id: user_id, reply_turn_id: reply_id, reply, used_model: false });
        }
        if let Some(rest) = trimmed.strip_prefix("/forget ") {
            let id = rest.trim();
            let forgotten = self.memory.forget(id)?;
            let user_id = self.thread.append_turn("user", "user", day, trimmed)?;
            let reply = if forgotten { format!("forgot {id}") } else { format!("no live fact {id}") };
            let reply_id = self.thread.append_turn("ava", "assistant", day, &reply)?;
            return Ok(ChatReply { user_turn_id: user_id, reply_turn_id: reply_id, reply, used_model: false });
        }
        let prompt = self.system_prompt();
        let user_id = self.thread.append_turn("user", "user", day, trimmed)?;
        let mut failure: Option<String> = None;
        let mut model_reply: Option<String> = None;
        let mut used_model = false;
        if let Some(call) = transport.as_mut() {
            match call(&prompt, trimmed) {
                Ok(reply) if !reply.trim().is_empty() => {
                    let flat = reply.replace(['\n', '\r'], " ");
                    model_reply = Some(redact_text(flat.trim()));
                    used_model = true;
                }
                Ok(_) => failure = Some("the model returned no words".into()),
                Err(e) => failure = Some(redact_text(&e.replace(['\n', '\r'], " "))),
            }
        }
        let reply = match model_reply {
            Some(reply) => reply,
            None => match failure {
                Some(why) => format!("saved to your thread. no model answer this turn ({why}); your message is kept and the thread still works offline."),
                None => OFFLINE_LINE.to_string(),
            },
        };
        let reply_id = self.thread.append_turn("ava", "assistant", day, &reply)?;
        Ok(ChatReply { user_turn_id: user_id, reply_turn_id: reply_id, reply, used_model })
    }

    /// Read the journal for display: `(who, role, text)` oldest first.
    pub fn transcript(&self) -> Vec<(String, String, String)> {
        self.thread
            .entries()
            .iter()
            .filter_map(|e| match e {
                Entry::Turn { who, role, text, .. } => Some((who.clone(), role.clone(), text.clone())),
                _ => None,
            })
            .collect()
    }

    /// Append a user turn now and return the prompt to send with a model call.
    /// Used by the GUI's background transport so the window stays responsive.
    pub fn append_user(&mut self, text: &str, day: &str) -> Result<(String, String), String> {
        let trimmed = text.trim();
        if trimmed.is_empty() {
            return Err("chat: a message needs words".into());
        }
        if trimmed.contains('\n') || trimmed.contains('\r') {
            return Err("chat: one message is one line".into());
        }
        let prompt = self.system_prompt();
        let id = self.thread.append_turn("user", "user", day, trimmed)?;
        Ok((id, prompt))
    }

    /// Append Ava's reply for a turn started with `append_user`.
    pub fn append_ava_reply(&mut self, reply: &str, day: &str, used_model: bool) -> Result<ChatReply, String> {
        let flat = reply.trim().replace(['\n', '\r'], " ");
        let text = if flat.is_empty() {
            "saved to your thread. no model answer this turn; your message is kept and the thread still works offline.".to_string()
        } else {
            redact_text(&flat)
        };
        let reply_id = self.thread.append_turn("ava", "assistant", day, &text)?;
        let user_turn_id = self
            .thread
            .entries()
            .iter()
            .rev()
            .find_map(|e| match e {
                Entry::Turn { id, role, .. } if role == "user" => Some(id.clone()),
                _ => None,
            })
            .unwrap_or_default();
        Ok(ChatReply { user_turn_id, reply_turn_id: reply_id, reply: text, used_model })
    }

    /// Append an Ava turn from something that is not a reply to a user message,
    /// such as a watcher wake. The words are flattened to one line.
    pub fn append_watch_turn(&mut self, text: &str, day: &str) -> Result<(), String> {
        let flat = text.trim().replace(['\n', '\r'], " ");
        if flat.is_empty() {
            return Ok(());
        }
        self.thread.append_turn("ava", "assistant", day, &flat)?;
        Ok(())
    }

    /// Fold the thread when it has grown past `keep`, returning whether a new
    /// fold line was written.
    pub fn compact(&mut self, keep: usize, day: &str) -> Result<bool, String> {
        self.thread.fold_if_needed(keep, day)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::paths::UserPaths;
    use std::fs;

    fn engine(dir: &tempfile::TempDir) -> ChatEngine {
        let paths = UserPaths::new(dir.path().join("data"));
        ChatEngine::open_with_rules(paths, None).unwrap()
    }

    #[test]
    fn export_help_is_scoped_to_a_single_local_cut() {
        for query in ["/help export cut", "How can I export the selected cut in Ava Desktop?",
                      "Export cut 2", "How to export one local cut?"] {
            let guide = export_help(query).unwrap();
            assert!(guide.contains("In and Out") && guide.contains("Export MP4"));
        }
        for query in ["hello", "/rules", "export chat", "cut the video", "export cut 2 to Telegram",
                      "/edit trim 1-4", "export cut 0", "export cut 2; run", "export all cuts",
                      "export cut 2 https://example.org", "how do I export the selected cut in Premiere?"] {
            assert_eq!(export_help(query), None, "{query}");
        }
    }

    #[test]
    fn export_reference_is_local_and_leaves_unrelated_turns_alone() {
        let dir = tempfile::tempdir().unwrap();
        let mut chat = engine(&dir);
        let prompt = chat.system_prompt();
        let mut ordinary = |context: &str, text: &str| {
            assert_eq!(context, prompt);
            assert_eq!(text, "export my notes");
            Ok("ordinary answer".to_owned())
        };
        let normal = chat.send("export my notes", "2026-12-21", Some(&mut ordinary)).unwrap();
        assert!(normal.used_model);
        assert_eq!(normal.reply, "ordinary answer");
        let mut forbidden = |_: &str, _: &str| panic!("help must never call a model");
        let help = chat.send("How do I export cut 2?", "2026-12-21", Some(&mut forbidden)).unwrap();
        assert!(!help.used_model && help.reply.contains("Export MP4"));
        assert_eq!(chat.send("hello", "2026-12-21", None).unwrap().reply, OFFLINE_LINE);
        assert!(!chat.paths().root().join("exports").exists());
    }

    #[test]
    fn a_message_offline_is_saved_and_answered_honestly() {
        let dir = tempfile::tempdir().unwrap();
        let mut chat = engine(&dir);
        let reply = chat.send("hello ava", "2026-12-15", None).unwrap();
        assert!(!reply.used_model);
        assert!(reply.reply.contains("saved to your thread"));
        assert_eq!(chat.transcript().len(), 2);
        let reopened = engine(&dir);
        let turns = reopened.transcript();
        assert_eq!(turns[0].2, "hello ava");
        assert!(turns[1].2.contains("no model lane is connected"));
    }

    #[test]
    fn memory_notes_reach_the_prompt_and_a_forgotten_fact_never_does() {
        let dir = tempfile::tempdir().unwrap();
        let mut chat = engine(&dir);
        let id = chat.memory_mut().save("the deploy is friday", "user", "2026-12-15").unwrap();
        let prompt = chat.system_prompt();
        assert!(prompt.contains("the deploy is friday"));
        chat.send(&format!("/forget {id}"), "2026-12-15", None).unwrap();
        assert!(!chat.system_prompt().contains("the deploy is friday"));
        let reopened = engine(&dir);
        assert!(!reopened.system_prompt().contains("the deploy is friday"));
    }

    #[test]
    fn a_transport_reply_is_recorded_and_a_failure_keeps_the_turn() {
        let dir = tempfile::tempdir().unwrap();
        let mut chat = engine(&dir);
        let mut good = |_system: &str, user: &str| -> Result<String, String> { Ok(format!("echo: {user}")) };
        let reply = chat.send("ping", "2026-12-15", Some(&mut good)).unwrap();
        assert_eq!(reply.reply, "echo: ping");
        assert!(reply.used_model);
        let mut bad = |_system: &str, _user: &str| -> Result<String, String> { Err("router down".into()) };
        let failed = chat.send("still here", "2026-12-15", Some(&mut bad)).unwrap();
        assert!(failed.reply.contains("router down"));
        assert_eq!(chat.transcript().len(), 4);
    }

    #[test]
    fn the_system_prompt_carries_recent_turns_and_the_notes_block() {
        let dir = tempfile::tempdir().unwrap();
        let mut chat = engine(&dir);
        chat.send("/remember my name is andy", "2026-12-15", None).unwrap();
        let prompt = chat.system_prompt();
        assert!(prompt.contains("<ava-notes>") && prompt.contains("my name is andy"));
        assert!(prompt.contains("/remember my name is andy"));
    }

    #[test]
    fn rules_file_reaches_prompt_and_remember_appends_it_without_secrets() {
        let dir = tempfile::tempdir().unwrap();
        let rules = dir.path().join("andrew-rules.md");
        fs::write(&rules, "# Andrew's rules\n\n## Rules\n- SENTINEL-RULE-ekin-2026: keep close.\n").unwrap();
        let mut chat = ChatEngine::open_with_rules(UserPaths::new(dir.path().join("data")), Some(rules.clone())).unwrap();
        let prompt = chat.system_prompt();
        assert!(prompt.contains("<andrew-rules>") && prompt.contains("SENTINEL-RULE-ekin-2026"));
        let shown = chat.send("/rules", "2026-12-17", None).unwrap();
        assert!(shown.reply.contains("SENTINEL-RULE-ekin-2026"));
        let added = chat.send("/remember keep replies short", "2026-12-17", None).unwrap();
        assert!(added.reply.contains("added rule"));
        let after = fs::read_to_string(&rules).unwrap();
        assert!(after.contains("- keep replies short (remember, 2026-12-17)"));
        assert!(chat.system_prompt().contains("keep replies short"));
        let before = fs::read_to_string(&rules).unwrap();
        let refused = chat.send("/remember ghp_abcdefghijklmnop1234", "2026-12-17", None).unwrap();
        assert!(refused.reply.contains("secret"));
        assert_eq!(fs::read_to_string(&rules).unwrap(), before);
    }

    #[test]
    fn rules_reply_is_redacted_and_survives_reopen_as_one_line() {
        for newline in ["\n", "\r\n", "\r"] {
            let dir = tempfile::tempdir().unwrap();
            let rules = dir.path().join("andrew-rules.md");
            let paths = UserPaths::new(dir.path().join("data"));
            let token = "ghp_abcdefghijklmnop1234";
            let source = format!("# Rules{newline}- First rule{newline}- {token}{newline}");
            fs::write(&rules, &source).unwrap();
            let mut chat = ChatEngine::open_with_rules(paths, Some(rules.clone())).unwrap();
            let mut no_model = |_: &str, _: &str| -> Result<String, String> {
                panic!("local rules command must not call the model")
            };

            let reply = chat.send("/rules", "2026-12-17", Some(&mut no_model)).unwrap();
            assert!(!reply.used_model);
            assert_eq!(reply.reply, format!("# Rules{newline}- First rule{newline}- [redacted]"));
            let journal = fs::read_to_string(chat.thread().path()).unwrap();
            assert_eq!(journal.lines().count(), 2);
            assert!(!journal.contains(token));
            drop(chat);

            let reopened = engine(&dir);
            assert_eq!(reopened.transcript(), [
                ("user".into(), "user".into(), "/rules".into()),
                ("ava".into(), "assistant".into(), "# Rules - First rule - [redacted]".into()),
            ]);
            assert_eq!(fs::read_to_string(&rules).unwrap(), source);
        }
    }

    #[test]
    fn all_writes_stay_inside_the_user_data_folder() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().join("data");
        {
            let mut chat = ChatEngine::open_with_rules(UserPaths::new(&root), None).unwrap();
            chat.send("a message", "2026-12-15", None).unwrap();
            chat.memory_mut().save("a fact", "user", "2026-12-15").unwrap();
            chat.compact(1, "2026-12-15").unwrap();
        }
        let mut files = Vec::new();
        fn walk(dir: &std::path::Path, out: &mut Vec<std::path::PathBuf>) {
            for entry in fs::read_dir(dir).unwrap() {
                let entry = entry.unwrap();
                if entry.path().is_dir() {
                    walk(&entry.path(), out);
                } else {
                    out.push(entry.path());
                }
            }
        }
        walk(dir.path(), &mut files);
        assert!(!files.is_empty());
        for file in files {
            assert!(file.starts_with(&root), "{} escaped the data folder", file.display());
        }
    }
}
