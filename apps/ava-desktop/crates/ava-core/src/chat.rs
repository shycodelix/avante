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

pub const OFFLINE_LINE: &str = "saved to your thread and memory. no model lane is connected yet — add a key in settings when online and i'll answer with a model.";

pub struct ChatEngine {
    paths: UserPaths,
    thread: Thread,
    memory: Memory,
}

#[derive(Clone, Debug)]
pub struct ChatReply {
    pub user_turn_id: String,
    pub reply_turn_id: String,
    pub reply: String,
    pub used_model: bool,
}

impl ChatEngine {
    pub fn open(paths: UserPaths) -> Result<Self, String> {
        paths.ensure().map_err(|e| format!("chat: cannot create the data folder: {e}"))?;
        let thread = Thread::open(paths.thread_file())?;
        let memory = Memory::open(paths.facts_file())?;
        Ok(Self { paths, thread, memory })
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

    /// The prompt every turn carries: notes first, then the thread view.
    pub fn system_prompt(&self) -> String {
        let mut out = String::from("you are ava: short, warm, direct, one endless thread with memory.\n");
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
        // Memory commands work offline and are still visible in the thread.
        if let Some(rest) = trimmed.strip_prefix("/remember ").or_else(|| trimmed.strip_prefix("remember: ")) {
            let id = self.memory.save(rest.trim(), "user", day)?;
            let user_id = self.thread.append_turn("user", "user", day, trimmed)?;
            let reply = format!("saved as {id}: {}", rest.trim());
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
        ChatEngine::open(paths).unwrap()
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
    fn all_writes_stay_inside_the_user_data_folder() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().join("data");
        {
            let mut chat = ChatEngine::open(UserPaths::new(&root)).unwrap();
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
