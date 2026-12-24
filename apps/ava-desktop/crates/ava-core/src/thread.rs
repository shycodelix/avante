//! One thread that never restarts: an append-only JSONL journal.
//!
//! Format (identical to the repository's JS journal, so the CLI's
//! `ava-history.mjs` can read the desktop's file):
//!
//! ```json
//! {"kind":"turn","id":"t-000001","day":"2026-12-15","who":"user","role":"user","text":"hello"}
//! {"kind":"fold","id":"d-000040","day":"2026-12-20","keep":12,"turns":40,"text":"…"}
//! ```
//!
//! Rules (each has a property test):
//! - append-only: existing bytes are a prefix of the file after a write;
//! - a turn id already in the journal is refused, so a retried send writes no
//!   second line;
//! - a fold is a pure function of the turns it covers and its id is `d-<count>`,
//!   so a second fold of the same turns writes nothing;
//! - every original turn stays readable in full after a fold.

use serde::{Deserialize, Serialize};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};

pub const KEEP_TURNS: usize = 12;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind")]
pub enum Entry {
    #[serde(rename = "turn")]
    Turn {
        id: String,
        day: String,
        who: String,
        role: String,
        text: String,
    },
    #[serde(rename = "fold")]
    Fold {
        id: String,
        day: String,
        keep: usize,
        turns: usize,
        text: String,
    },
}

pub struct Thread {
    path: PathBuf,
    entries: Vec<Entry>,
}

fn one_line(field: &str, value: &str) -> Result<(), String> {
    if value.contains('\n') || value.contains('\r') {
        return Err(format!("thread: {field} is one line"));
    }
    Ok(())
}

fn render(entry: &Entry) -> Result<String, String> {
    let line = serde_json::to_string(entry).map_err(|e| format!("thread: cannot render: {e}"))?;
    // serde_json escapes line endings in a text value. The physical journal
    // record still occupies exactly one line.
    one_line("rendered record", &line)?;
    Ok(line)
}

// Escaping is only for the historical prompt representation, never the
// journal or current model request. A quoted JSON record can preserve a brief
// without turning its embedded lines into apparent roles or wrapper tags.
fn history_markup(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for c in value.chars() {
        match c {
            '<' => out.push_str("\\u003c"),
            '>' => out.push_str("\\u003e"),
            '\r' => out.push_str("\\r"),
            '\n' => out.push_str("\\n"),
            '\u{0085}' => out.push_str("\\u0085"),
            '\u{2028}' => out.push_str("\\u2028"),
            '\u{2029}' => out.push_str("\\u2029"),
            _ => out.push(c),
        }
    }
    out
}

fn history_turn(who: &str, role: &str, text: &str) -> String {
    if text.contains(['\r', '\n', '\u{0085}', '\u{2028}', '\u{2029}']) {
        let record = serde_json::json!({"who": who, "role": role, "text": text});
        format!("historical multiline turn (quoted JSON): {}", history_markup(&record.to_string()))
    } else {
        format!("{who}: {text}")
    }
}

impl Thread {
    /// Open or create a journal. A missing file is an empty thread.
    pub fn open(path: impl Into<PathBuf>) -> Result<Self, String> {
        let path = path.into();
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("thread: cannot create {}: {e}", parent.display()))?;
        }
        let text = match fs::read_to_string(&path) {
            Ok(text) => text,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
            Err(e) => return Err(format!("thread: cannot read {}: {e}", path.display())),
        };
        let entries = parse_journal(&text)?;
        Ok(Self { path, entries })
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    pub fn entries(&self) -> &[Entry] {
        &self.entries
    }

    pub fn turns_count(&self) -> usize {
        self.entries.iter().filter(|e| matches!(e, Entry::Turn { .. })).count()
    }

    pub fn last_turn_id(&self) -> u64 {
        let mut top = 0u64;
        for entry in &self.entries {
            if let Entry::Turn { id, .. } = entry {
                if let Some(rest) = id.strip_prefix("t-") {
                    if let Ok(n) = rest.parse::<u64>() {
                        top = top.max(n);
                    }
                }
            }
        }
        top
    }

    pub fn has_turn(&self, id: &str) -> bool {
        self.entries
            .iter()
            .any(|e| matches!(e, Entry::Turn { id: existing, .. } if existing == id))
    }

    /// Append one turn with the next id.
    pub fn append_turn(&mut self, who: &str, role: &str, day: &str, text: &str) -> Result<String, String> {
        let id = format!("t-{:06}", self.last_turn_id() + 1);
        self.append_turn_with_id(&id, who, role, day, text)?;
        Ok(id)
    }

    /// Append one turn with an explicit id. A duplicate id is refused before
    /// anything is written.
    pub fn append_turn_with_id(
        &mut self,
        id: &str,
        who: &str,
        role: &str,
        day: &str,
        text: &str,
    ) -> Result<(), String> {
        if id.trim().is_empty() {
            return Err("thread: a turn needs an id".into());
        }
        if text.trim().is_empty() {
            return Err("thread: a turn needs words".into());
        }
        for (field, value) in [("id", id), ("who", who), ("role", role), ("day", day)] {
            one_line(field, value)?;
        }
        // A native user brief may contain normalized LF inside the escaped
        // JSON text. Metadata and assistant/watch turns remain one-line fields.
        if role != "user" {
            one_line("text", text)?;
        } else if text.contains('\r') {
            return Err("thread: user text must use LF line endings".into());
        }
        if self.has_turn(id) {
            return Err(format!("thread: turn {id} is already in the journal"));
        }
        let entry = Entry::Turn {
            id: id.to_string(),
            day: day.to_string(),
            who: who.to_string(),
            role: role.to_string(),
            text: text.to_string(),
        };
        self.append(&entry)
    }

    fn append(&mut self, entry: &Entry) -> Result<(), String> {
        let line = render(entry)?;
        let needs_newline = match fs::metadata(&self.path) {
            Ok(meta) if meta.len() > 0 => {
                let bytes = fs::read(&self.path).map_err(|e| format!("thread: cannot read {}: {e}", self.path.display()))?;
                !bytes.ends_with(b"\n")
            }
            _ => false,
        };
        if let Some(parent) = self.path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("thread: cannot create {}: {e}", parent.display()))?;
        }
        let mut file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&self.path)
            .map_err(|e| format!("thread: cannot open {}: {e}", self.path.display()))?;
        if needs_newline {
            file.write_all(b"\n").map_err(|e| format!("thread: cannot write: {e}"))?;
        }
        writeln!(file, "{line}").map_err(|e| format!("thread: cannot write: {e}"))?;
        self.entries.push(entry.clone());
        Ok(())
    }

    /// The latest fold summary, if a fold happened.
    pub fn latest_fold(&self) -> Option<&str> {
        self.entries.iter().rev().find_map(|e| match e {
            Entry::Fold { text, .. } => Some(text.as_str()),
            _ => None,
        })
    }

    /// The latest turns, oldest first, at most `limit`. Folds are appended to
    /// the journal after the turns they summarise, so the kept turns always
    /// live before the fold line and must be read from the whole journal.
    pub fn recent_turns(&self, limit: usize) -> Vec<&Entry> {
        let mut turns: Vec<&Entry> = self
            .entries
            .iter()
            .filter(|e| matches!(e, Entry::Turn { .. }))
            .collect();
        if turns.len() > limit {
            turns = turns.split_off(turns.len() - limit);
        }
        turns
    }

    /// The prompt view: latest fold (when there is one) plus the last `keep`
    /// turns, each once, oldest first.
    pub fn prompt_lines(&self, keep: usize) -> Vec<String> {
        let mut out = Vec::new();
        if let Some(fold) = self.latest_fold() {
            out.push(format!("earlier turns (summary): {}", history_markup(fold)));
        }
        for entry in self.recent_turns(keep) {
            if let Entry::Turn { who, role, text, .. } = entry {
                out.push(history_turn(who, role, text));
            }
        }
        out
    }

    /// Fold the turns older than `keep` into one deterministic summary line.
    /// Returns true when a new fold line was written. Running it again with no
    /// new turns writes nothing.
    pub fn fold_if_needed(&mut self, keep: usize, day: &str) -> Result<bool, String> {
        let turns: Vec<&Entry> = self
            .entries
            .iter()
            .filter(|e| matches!(e, Entry::Turn { .. }))
            .collect();
        if turns.len() <= keep {
            return Ok(false);
        }
        let covered = turns.len();
        let fold_id = format!("d-{covered:06}");
        if self.entries.iter().any(|e| matches!(e, Entry::Fold { id, .. } if id == &fold_id)) {
            return Ok(false);
        }
        let older = &turns[..covered - keep];
        let summary = summarize(older);
        self.append(&Entry::Fold {
            id: fold_id,
            day: day.to_string(),
            keep,
            turns: covered,
            text: summary,
        })?;
        Ok(true)
    }
}

/// Every record in a journal, in file order. Blank lines are skipped.
pub fn parse_journal(text: &str) -> Result<Vec<Entry>, String> {
    let mut out = Vec::new();
    for (at, raw) in text.lines().enumerate() {
        let line = raw.trim();
        if line.is_empty() {
            continue;
        }
        let entry: Entry = serde_json::from_str(line).map_err(|e| format!("thread: line {} is not a journal record: {e}", at + 1))?;
        out.push(entry);
    }
    Ok(out)
}

/// The fold summary: a pure function of the turns it covers. Open questions,
/// decision lines, check lines and commit-like tokens are kept once, in order.
pub fn summarize(entries: &[&Entry]) -> String {
    let mut questions: Vec<String> = Vec::new();
    let mut decisions: Vec<String> = Vec::new();
    let mut checks: Vec<String> = Vec::new();
    let mut shas: Vec<String> = Vec::new();
    let push_once = |list: &mut Vec<String>, item: String| {
        if !item.is_empty() && !list.iter().any(|x| x == &item) {
            list.push(item);
        }
    };
    for entry in entries {
        let Entry::Turn { text, .. } = entry else { continue };
        for raw in text.split_inclusive(['.', '!', '?', '\n']) {
            let raw_trimmed = raw.trim();
            if raw_trimmed.is_empty() {
                continue;
            }
            let is_question = raw_trimmed.ends_with('?');
            let s = raw_trimmed.trim_end_matches(['.', '!', '?', '\n']).trim();
            if s.is_empty() {
                continue;
            }
            if is_question {
                push_once(&mut questions, format!("{s}?"));
            }
            let lower = s.to_ascii_lowercase();
            if lower.contains("decision") || lower.starts_with("decide") || lower.starts_with("we chose") {
                push_once(&mut decisions, s.to_string());
            }
            if lower.contains("check") || lower.contains("test") || lower.contains("passed") || lower.contains("failed") {
                push_once(&mut checks, s.to_string());
            }
            for word in s.split_whitespace() {
                let w = word.trim_matches(|c: char| !c.is_ascii_hexdigit());
                if w.len() >= 7 && w.len() <= 40 && w.chars().all(|c| c.is_ascii_hexdigit()) && w.chars().any(|c| c.is_ascii_digit()) {
                    push_once(&mut shas, w.to_string());
                }
            }
        }
    }
    let mut parts = Vec::new();
    if !questions.is_empty() {
        parts.push(format!("open: {}", questions.join("; ")));
    }
    if !decisions.is_empty() {
        parts.push(format!("decisions: {}", decisions.join("; ")));
    }
    if !checks.is_empty() {
        parts.push(format!("checks: {}", checks.join("; ")));
    }
    if !shas.is_empty() {
        parts.push(format!("commits: {}", shas.join(", ")));
    }
    if parts.is_empty() {
        parts.push(format!("{} earlier turns folded", entries.len()));
    }
    parts.join(" | ")
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    fn journal(dir: &tempfile::TempDir) -> Thread {
        Thread::open(dir.path().join("memory/threads/main.jsonl")).unwrap()
    }

    #[test]
    fn a_thread_survives_a_restart_with_every_turn_word_for_word() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("memory/threads/main.jsonl");
        {
            let mut thread = Thread::open(&path).unwrap();
            thread.append_turn("user", "user", "2026-12-15", "hello our — unicode ✓").unwrap();
            thread.append_turn("ava", "assistant", "2026-12-15", "hi").unwrap();
        }
        let thread = Thread::open(&path).unwrap();
        assert_eq!(thread.turns_count(), 2);
        match &thread.entries()[0] {
            Entry::Turn { text, .. } => assert_eq!(text, "hello our — unicode ✓"),
            _ => panic!("expected a turn"),
        }
    }

    #[test]
    fn a_duplicate_turn_is_refused_and_writes_nothing() {
        let dir = tempfile::tempdir().unwrap();
        let mut thread = journal(&dir);
        thread.append_turn_with_id("t-000001", "user", "user", "2026-12-15", "once").unwrap();
        let before = fs::read_to_string(thread.path()).unwrap();
        assert!(thread.append_turn_with_id("t-000001", "user", "user", "2026-12-15", "twice").is_err());
        assert_eq!(fs::read_to_string(thread.path()).unwrap(), before);
    }

    #[test]
    fn a_fold_is_idempotent_and_keeps_every_original_turn() {
        let dir = tempfile::tempdir().unwrap();
        let mut thread = journal(&dir);
        for i in 1..=20 {
            let role = if i % 2 == 0 { "assistant" } else { "user" };
            let who = if role == "user" { "user" } else { "ava" };
            let text = match i {
                3 => "is the deploy on friday?",
                7 => "decision: we keep the sidecar bundled",
                11 => "check passed 3/3 on commit abc1234def",
                _ => "turn words",
            };
            thread.append_turn(who, role, "2026-12-15", text).unwrap();
        }
        let before_turns = thread.turns_count();
        let before_bytes = fs::read_to_string(thread.path()).unwrap();
        assert!(thread.fold_if_needed(KEEP_TURNS, "2026-12-15").unwrap());
        let after_bytes = fs::read_to_string(thread.path()).unwrap();
        assert!(after_bytes.starts_with(&before_bytes), "the journal is append-only");
        let lines = thread.prompt_lines(KEEP_TURNS);
        assert!(lines[0].contains("friday"), "fold keeps the open question: {}", lines[0]);
        assert!(lines[0].contains("decision: we keep the sidecar bundled"), "fold keeps the decision: {}", lines[0]);
        assert!(lines.iter().any(|line| line.contains("abc1234def")), "every original turn stays readable");
        assert_eq!(thread.turns_count(), before_turns, "no original turn left the file");
        let entries_after_first = thread.entries().len();
        assert!(!thread.fold_if_needed(KEEP_TURNS, "2026-12-15").unwrap(), "a second fold writes nothing");
        assert_eq!(thread.entries().len(), entries_after_first);
        let parsed = parse_journal(&after_bytes).unwrap();
        assert_eq!(parsed.iter().filter(|e| matches!(e, Entry::Turn { .. })).count(), before_turns);
    }

    #[test]
    fn a_fold_is_a_pure_function_of_the_turns_it_covers() {
        let mk = |text: &str| Entry::Turn {
            id: "t-000001".into(),
            day: "2026-12-15".into(),
            who: "user".into(),
            role: "user".into(),
            text: text.into(),
        };
        let a = mk("is it done? decision: ship the bundled app check passed");
        let b = mk("is it done? decision: ship the bundled app check passed");
        let refs_a = vec![&a];
        let refs_b = vec![&b];
        assert_eq!(summarize(&refs_a), summarize(&refs_b));
    }

    #[test]
    fn r459_user_brief_matches_shared_jsonl_fixture() {
        let dir = tempfile::tempdir().unwrap();
        let mut t = journal(&dir);
        let expected = include_str!("../tests/fixtures/r459-thread.jsonl");
        let prior = expected.lines().next().unwrap().to_string() + "\n";
        t.append_turn("user", "user", "2026-12-24", "old turn").unwrap();
        assert_eq!(fs::read_to_string(t.path()).unwrap(), prior);
        t.append_turn("user", "user", "2026-12-24", "brief café\n- first\n\n  let x = \"✓\";\nnext").unwrap();
        assert_eq!(fs::read_to_string(t.path()).unwrap(), expected);
        let reopened = Thread::open(t.path()).unwrap();
        assert_eq!(reopened.entries(), t.entries());
    }

    #[test]
    fn non_user_newlines_and_noncanonical_metadata_still_refused() {
        let dir = tempfile::tempdir().unwrap();
        let mut thread = journal(&dir);
        assert!(thread.append_turn("ava", "assistant", "2026-12-15", "one\ntwo").is_err());
        assert!(thread.append_turn("user", "user", "2026-12-15", "one\rtwo").is_err());
        assert!(thread.append_turn("user\nother", "user", "2026-12-15", "one").is_err());
        assert!(thread.append_turn_with_id("t-1\n2", "user", "user", "2026-12-15", "one").is_err());
        assert!(thread.append_turn("user", "user", "2026-12-15\n", "one").is_err());
        assert!(thread.append_turn("user", "user\n", "2026-12-15", "one").is_err());
        assert_eq!(thread.turns_count(), 0);
    }

    proptest! {
        #[test]
        fn append_is_lossless_and_the_old_bytes_are_a_prefix(messages in prop::collection::vec("[ -~]{0,39}[!-~]", 1..12)) {
            let dir = tempfile::tempdir().unwrap();
            let mut thread = journal(&dir);
            let mut previous = String::new();
            for (i, text) in messages.iter().enumerate() {
                let role = if i % 2 == 0 { "user" } else { "assistant" };
                let who = if role == "user" { "user" } else { "ava" };
                thread.append_turn(who, role, "2026-12-15", text).unwrap();
                let now = fs::read_to_string(thread.path()).unwrap();
                prop_assert!(now.starts_with(&previous), "append rewrote an earlier line");
                previous = now;
            }
            let reopened = Thread::open(thread.path()).unwrap();
            let texts: Vec<&str> = reopened.entries().iter().filter_map(|e| match e { Entry::Turn { text, .. } => Some(text.as_str()), _ => None }).collect();
            prop_assert_eq!(texts, messages.iter().map(|s| s.as_str()).collect::<Vec<_>>());
        }
    }
}
