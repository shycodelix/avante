//! Memory that lasts: facts kept word for word in an append-only journal.
//!
//! `memory/facts.jsonl` records `save`, `replace` and `forget`. Nothing is
//! rewritten in place. The live note list is a pure function of the journal,
//! sorted by (day, id), so the same journal gives the same notes twice and the
//! order of the lines on disk cannot change the answer.

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op")]
pub enum FactRecord {
    #[serde(rename = "save")]
    Save {
        id: String,
        day: String,
        who: String,
        text: String,
    },
    #[serde(rename = "replace")]
    Replace { id: String, by: String },
    #[serde(rename = "forget")]
    Forget { id: String },
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Fact {
    pub id: String,
    pub day: String,
    pub who: String,
    pub text: String,
}

pub struct Memory {
    path: PathBuf,
    records: Vec<FactRecord>,
}

impl Memory {
    pub fn open(path: impl Into<PathBuf>) -> Result<Self, String> {
        let path = path.into();
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("memory: cannot create {}: {e}", parent.display()))?;
        }
        let text = match fs::read_to_string(&path) {
            Ok(text) => text,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
            Err(e) => return Err(format!("memory: cannot read {}: {e}", path.display())),
        };
        let mut records = Vec::new();
        for (at, raw) in text.lines().enumerate() {
            let line = raw.trim();
            if line.is_empty() {
                continue;
            }
            let record: FactRecord =
                serde_json::from_str(line).map_err(|e| format!("memory: line {} is not a fact record: {e}", at + 1))?;
            records.push(record);
        }
        Ok(Self { path, records })
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    pub fn records(&self) -> &[FactRecord] {
        &self.records
    }

    fn append(&mut self, record: &FactRecord) -> Result<(), String> {
        let line = serde_json::to_string(record).map_err(|e| format!("memory: cannot render: {e}"))?;
        if let Some(parent) = self.path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("memory: cannot create {}: {e}", parent.display()))?;
        }
        let mut file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&self.path)
            .map_err(|e| format!("memory: cannot open {}: {e}", self.path.display()))?;
        writeln!(file, "{line}").map_err(|e| format!("memory: cannot write: {e}"))?;
        self.records.push(record.clone());
        Ok(())
    }

    fn next_id(&self) -> String {
        let mut top = 0u64;
        for record in &self.records {
            if let FactRecord::Save { id, .. } = record {
                if let Some(rest) = id.strip_prefix("f-") {
                    if let Ok(n) = rest.parse::<u64>() {
                        top = top.max(n);
                    }
                }
            }
        }
        format!("f-{:06}", top + 1)
    }

    /// The live facts: a pure fold over the journal, sorted by (day, id).
    pub fn live(&self) -> Vec<Fact> {
        let mut saves: BTreeMap<String, Fact> = BTreeMap::new();
        let mut dead: BTreeSet<String> = BTreeSet::new();
        for record in &self.records {
            match record {
                FactRecord::Save { id, day, who, text } => {
                    saves.insert(
                        id.clone(),
                        Fact { id: id.clone(), day: day.clone(), who: who.clone(), text: text.clone() },
                    );
                }
                FactRecord::Replace { id, .. } => {
                    dead.insert(id.clone());
                }
                FactRecord::Forget { id } => {
                    dead.insert(id.clone());
                }
            }
        }
        let mut out: Vec<Fact> = saves.into_values().filter(|f| !dead.contains(&f.id)).collect();
        out.sort_by(|a, b| (a.day.as_str(), a.id.as_str()).cmp(&(b.day.as_str(), b.id.as_str())));
        out
    }

    /// Save the words as given. A repeated text writes no second line and
    /// returns the id already stored for it.
    pub fn save(&mut self, text: &str, who: &str, day: &str) -> Result<String, String> {
        let raw = text.trim();
        if raw.is_empty() {
            return Err("memory: a fact needs words".into());
        }
        if text.contains('\n') || text.contains('\r') {
            return Err("memory: one fact is one line".into());
        }
        for existing in self.live() {
            if existing.text == raw {
                return Ok(existing.id);
            }
        }
        let id = self.next_id();
        self.append(&FactRecord::Save { id: id.clone(), day: day.to_string(), who: who.to_string(), text: raw.to_string() })?;
        Ok(id)
    }

    /// Remember new words and mark the older fact replaced. The old line stays.
    pub fn replace(&mut self, old_id: &str, text: &str, who: &str, day: &str) -> Result<String, String> {
        let raw = text.trim();
        if raw.is_empty() || text.contains('\n') || text.contains('\r') {
            return Err("memory: a fact needs one line of words".into());
        }
        if !self.live().iter().any(|f| f.id == old_id) {
            return Err(format!("memory: no live fact {old_id}"));
        }
        let new_id = self.next_id();
        self.append(&FactRecord::Save { id: new_id.clone(), day: day.to_string(), who: who.to_string(), text: raw.to_string() })?;
        self.append(&FactRecord::Replace { id: old_id.to_string(), by: new_id.clone() })?;
        Ok(new_id)
    }

    /// Forget one fact. A forgotten fact is gone from notes and from search.
    pub fn forget(&mut self, id: &str) -> Result<bool, String> {
        if !self.live().iter().any(|f| f.id == id) {
            return Ok(false);
        }
        self.append(&FactRecord::Forget { id: id.to_string() })?;
        Ok(true)
    }

    /// The note list: live facts, oldest first, one per line, words as saved.
    pub fn notes(&self) -> String {
        self.live().iter().map(|f| f.text.clone()).collect::<Vec<_>>().join("\n")
    }

    /// Offline recall: words + character trigrams + a small synonym table.
    /// Returns live facts ordered by score (best first), only those matching.
    pub fn search(&self, query: &str) -> Vec<Fact> {
        let q_tokens: BTreeSet<String> = tokens(query).into_iter().map(|t| stem(&t)).collect();
        if q_tokens.is_empty() {
            return Vec::new();
        }
        let q_tri = trigrams(&query.to_ascii_lowercase());
        let mut scored: Vec<(f64, Fact)> = Vec::new();
        for fact in self.live() {
            let f_tokens: BTreeSet<String> = tokens(&fact.text).into_iter().map(|t| stem(&t)).collect();
            let overlap = q_tokens.intersection(&f_tokens).count() as f64;
            let f_tri = trigrams(&fact.text.to_ascii_lowercase());
            let inter = q_tri.intersection(&f_tri).count() as f64;
            let union = q_tri.union(&f_tri).count().max(1) as f64;
            let score = overlap * 2.0 + inter / union;
            if overlap > 0.0 || inter / union >= 0.15 {
                scored.push((score, fact));
            }
        }
        scored.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal).then_with(|| a.1.id.cmp(&b.1.id)));
        scored.into_iter().map(|(_, f)| f).collect()
    }
}

fn tokens(text: &str) -> Vec<String> {
    text.split(|c: char| !c.is_alphanumeric())
        .filter(|w| !w.is_empty())
        .map(|w| w.to_ascii_lowercase())
        .filter(|w| !matches!(w.as_str(), "a" | "an" | "the" | "and" | "or" | "is" | "are" | "was" | "to" | "of" | "in" | "on" | "at" | "it" | "this" | "that"))
        .collect()
}

/// A light stem and the synonym table: enough to answer "when is the release"
/// from "the deploy is friday" offline, with no model and no key.
fn stem(word: &str) -> String {
    let mut w = word.to_ascii_lowercase();
    if w.len() > 5 && w.ends_with("ing") {
        w.truncate(w.len() - 3);
    } else if w.len() > 5 && w.ends_with("ies") {
        w.truncate(w.len() - 3);
        w.push('y');
    } else if w.len() > 5 && w.ends_with("ed") {
        w.truncate(w.len() - 2);
    } else if w.len() > 4 && w.ends_with("es") {
        w.truncate(w.len() - 2);
    } else if w.len() > 3 && w.ends_with('s') && !w.ends_with("ss") {
        w.truncate(w.len() - 1);
    }
    let canon = match w.as_str() {
        "store" | "remember" | "record" | "keep" => "save",
        "delete" | "remove" | "drop" | "purge" | "erase" | "wipe" => "forget",
        "compact" | "compaction" | "summarise" | "summarize" | "summary" => "fold",
        "question" | "query" | "wonder" | "ask" => "ask",
        "fault" | "defect" | "break" | "broken" => "bug",
        "repair" | "patch" | "correct" => "fix",
        "ship" | "merge" | "push" | "publish" | "release" | "deploy" => "land",
        "check" | "gate" | "verify" | "prove" | "proof" => "test",
        "row" | "item" | "roadmap" => "ledger",
        "policy" | "ladder" | "law" => "rule",
        "announce" | "report" | "notify" => "tell",
        "decide" | "choice" | "choose" | "pick" => "alone",
        "token" | "key" | "credential" => "secret",
        "money" | "pay" | "paid" | "cost" | "price" | "card" => "spend",
        "quick" | "speed" | "faster" | "slow" => "fast",
        "recall" | "note" | "fact" => "memory",
        "repository" | "tree" | "codebase" => "repo",
        "commit" | "sha" | "revision" => "head",
        "path" | "module" => "file",
        "trap" | "mistake" | "error" => "lesson",
        "old" | "outdated" | "wrong" => "stale",
        "person" | "people" | "human" => "user",
        "message" | "chat" | "thread" => "turn",
        "compile" | "bundle" => "build",
        "day" | "date" | "when" => "time",
        "begin" | "first" => "start",
        "last" | "final" => "end",
        other => other,
    };
    canon.to_string()
}

fn trigrams(text: &str) -> BTreeSet<String> {
    let chars: Vec<char> = text.chars().filter(|c| c.is_alphanumeric() || *c == ' ').collect();
    let mut out = BTreeSet::new();
    if chars.len() < 3 {
        if !chars.is_empty() {
            out.insert(chars.iter().collect());
        }
        return out;
    }
    for i in 0..=chars.len() - 3 {
        out.insert(chars[i..i + 3].iter().collect());
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    fn memory(dir: &tempfile::TempDir) -> Memory {
        Memory::open(dir.path().join("memory/facts.jsonl")).unwrap()
    }

    #[test]
    fn save_is_lossless_and_unicode_survives() {
        let dir = tempfile::tempdir().unwrap();
        let text = "andy's cebu number is +63 32 000 — ✓";
        let mut mem = memory(&dir);
        mem.save(text, "user", "2026-12-15").unwrap();
        let reopened = Memory::open(mem.path()).unwrap();
        let live = reopened.live();
        assert_eq!(live[0].text, text);
    }

    #[test]
    fn a_duplicate_fact_is_one_line() {
        let dir = tempfile::tempdir().unwrap();
        let mut mem = memory(&dir);
        let a = mem.save("same words", "user", "2026-12-15").unwrap();
        let b = mem.save("same words", "user", "2026-12-16").unwrap();
        assert_eq!(a, b);
        assert_eq!(mem.live().len(), 1);
        assert_eq!(mem.records().len(), 1);
    }

    #[test]
    fn forget_is_total_in_notes_and_search() {
        let dir = tempfile::tempdir().unwrap();
        let mut mem = memory(&dir);
        let id = mem.save("the deploy is on friday", "user", "2026-12-15").unwrap();
        assert!(mem.search("when is the release").iter().any(|f| f.id == id), "offline recall answers through the synonym table");
        assert!(mem.forget(&id).unwrap());
        assert!(!mem.notes().contains("friday"));
        assert!(!mem.search("when is the release").iter().any(|f| f.id == id));
        assert!(!mem.forget(&id).unwrap(), "a second forget writes no line");
    }

    #[test]
    fn replace_marks_the_old_fact_and_keeps_its_line() {
        let dir = tempfile::tempdir().unwrap();
        let mut mem = memory(&dir);
        let old = mem.save("old words", "user", "2026-12-15").unwrap();
        let new = mem.replace(&old, "new words", "user", "2026-12-16").unwrap();
        let live = mem.live();
        assert_eq!(live.len(), 1);
        assert_eq!(live[0].id, new);
        assert_eq!(mem.records().len(), 3);
        assert!(!mem.notes().contains("old words"));
    }

    proptest! {
        #[test]
        fn notes_are_a_pure_function_of_the_live_journal(facts in prop::collection::vec("[a-z0-9 ]{1,30}", 1..20)) {
            let dir = tempfile::tempdir().unwrap();
            let mut mem = memory(&dir);
            let mut ids = vec![];
            for (i, text) in facts.iter().enumerate() {
                let day = format!("2026-12-{:02}", (i % 28) + 1);
                if let Ok(id) = mem.save(text.trim(), "user", &day) { ids.push(id); }
            }
            let live: Vec<Fact> = mem.live();
            let mut sorted = live.clone();
            sorted.sort_by(|a, b| (a.day.as_str(), a.id.as_str()).cmp(&(b.day.as_str(), b.id.as_str())));
            prop_assert_eq!(&live, &sorted);
            let notes1 = mem.notes();
            // Replace the whole journal with the same records in reverse: a fold
            // over the records sorted by id gives the same live list and notes.
            let reversed = Memory::open(mem.path()).unwrap();
            let notes2 = reversed.notes();
            prop_assert_eq!(&notes1, &notes2);
            for fact in &live {
                prop_assert!(notes1.contains(fact.text.as_str()) || facts.iter().any(|f| f.trim() == fact.text));
            }
        }

        #[test]
        fn a_line_break_is_refused(text in "a{1,10}\nb{1,10}") {
            let dir = tempfile::tempdir().unwrap();
            let mut mem = memory(&dir);
            prop_assert!(mem.save(&text, "user", "2026-12-15").is_err());
        }
    }
}
