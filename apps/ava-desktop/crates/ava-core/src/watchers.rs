//! Watchers and schedules: an append-only journal and a pure due check.
//!
//! `memory/watchers.jsonl` records `schedule`, `fire` and `stop` lines. A
//! schedule line is never rewritten. A schedule fires at most once per
//! `every_secs` slot (`slot = now / every_secs`), and a `once` schedule writes
//! its own stop line after the fire. Two checks in the same slot write one
//! fire and return nothing the second time.

use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind")]
pub enum WatcherRecord {
    #[serde(rename = "schedule")]
    Schedule {
        id: String,
        label: String,
        prompt: String,
        every_secs: u64,
        once: bool,
        created: u64,
        stopped: bool,
    },
    #[serde(rename = "fire")]
    Fire { id: String, slot: u64, day: String, detail: String },
    #[serde(rename = "stop")]
    Stop { id: String, day: String },
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Schedule {
    pub id: String,
    pub label: String,
    pub prompt: String,
    pub every_secs: u64,
    pub once: bool,
    pub created: u64,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Due {
    pub id: String,
    pub slot: u64,
    pub label: String,
    pub prompt: String,
    pub once: bool,
}

pub struct Watchers {
    path: PathBuf,
    records: Vec<WatcherRecord>,
}

impl Watchers {
    pub fn open(path: impl Into<PathBuf>) -> Result<Self, String> {
        let path = path.into();
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("watchers: cannot create {}: {e}", parent.display()))?;
        }
        let text = match fs::read_to_string(&path) {
            Ok(text) => text,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
            Err(e) => return Err(format!("watchers: cannot read {}: {e}", path.display())),
        };
        let mut records = Vec::new();
        for (at, raw) in text.lines().enumerate() {
            let line = raw.trim();
            if line.is_empty() {
                continue;
            }
            let record: WatcherRecord =
                serde_json::from_str(line).map_err(|e| format!("watchers: line {} is not a watcher record: {e}", at + 1))?;
            records.push(record);
        }
        Ok(Self { path, records })
    }

    pub fn path(&self) -> &Path {
        &self.path
    }
    pub fn records(&self) -> &[WatcherRecord] {
        &self.records
    }

    fn append(&mut self, record: &WatcherRecord) -> Result<(), String> {
        let line = serde_json::to_string(record).map_err(|e| format!("watchers: cannot render: {e}"))?;
        if let Some(parent) = self.path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("watchers: cannot create {}: {e}", parent.display()))?;
        }
        let mut file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&self.path)
            .map_err(|e| format!("watchers: cannot open {}: {e}", self.path.display()))?;
        writeln!(file, "{line}").map_err(|e| format!("watchers: cannot write: {e}"))?;
        self.records.push(record.clone());
        Ok(())
    }

    fn ids(&self) -> BTreeSet<String> {
        self.records
            .iter()
            .filter_map(|r| match r {
                WatcherRecord::Schedule { id, .. } => Some(id.clone()),
                _ => None,
            })
            .collect()
    }

    fn next_id(&self) -> String {
        let mut top = 0u64;
        for record in &self.records {
            if let WatcherRecord::Schedule { id, .. } = record {
                if let Some(rest) = id.strip_prefix("w-") {
                    if let Ok(n) = rest.parse::<u64>() {
                        top = top.max(n);
                    }
                }
            }
        }
        format!("w-{:06}", top + 1)
    }

    pub fn add_schedule(&mut self, label: &str, prompt: &str, every_secs: u64, once: bool, now: u64) -> Result<String, String> {
        if prompt.trim().is_empty() {
            return Err("watchers: a watcher needs a prompt".into());
        }
        if label.trim().is_empty() {
            return Err("watchers: a watcher needs a label".into());
        }
        if every_secs == 0 {
            return Err("watchers: the schedule needs a positive interval".into());
        }
        if prompt.contains('\n') || prompt.contains('\r') || label.contains('\n') || label.contains('\r') {
            return Err("watchers: one watcher is one line".into());
        }
        let id = self.next_id();
        self.append(&WatcherRecord::Schedule {
            id: id.clone(),
            label: label.trim().to_string(),
            prompt: prompt.trim().to_string(),
            every_secs,
            once,
            created: now,
            stopped: false,
        })?;
        Ok(id)
    }

    /// Stop one watcher. Returns true when it was live.
    pub fn stop(&mut self, id: &str, day: &str) -> Result<bool, String> {
        if !self.active().iter().any(|s| s.id == id) {
            return Ok(false);
        }
        self.append(&WatcherRecord::Stop { id: id.to_string(), day: day.to_string() })?;
        Ok(true)
    }

    /// The schedules that are still live: no stop line and not a once watcher
    /// that already fired.
    pub fn active(&self) -> Vec<Schedule> {
        let stopped: BTreeSet<&str> = self
            .records
            .iter()
            .filter_map(|r| match r {
                WatcherRecord::Stop { id, .. } => Some(id.as_str()),
                _ => None,
            })
            .collect();
        let fired_once: BTreeSet<&str> = self
            .records
            .iter()
            .filter_map(|r| match r {
                WatcherRecord::Fire { id, .. } => Some(id.as_str()),
                _ => None,
            })
            .collect();
        self.records
            .iter()
            .filter_map(|r| match r {
                WatcherRecord::Schedule { id, label, prompt, every_secs, once, created, .. } => {
                    if stopped.contains(id.as_str()) || (*once && fired_once.contains(id.as_str())) {
                        None
                    } else {
                        Some(Schedule {
                            id: id.clone(),
                            label: label.clone(),
                            prompt: prompt.clone(),
                            every_secs: *every_secs,
                            once: *once,
                            created: *created,
                        })
                    }
                }
                _ => None,
            })
            .collect()
    }

    fn fired_slots(&self) -> BTreeSet<(String, u64)> {
        self.records
            .iter()
            .filter_map(|r| match r {
                WatcherRecord::Fire { id, slot, .. } => Some((id.clone(), *slot)),
                _ => None,
            })
            .collect()
    }

    /// Which active schedules are due now, without writing anything.
    pub fn due(&self, now: u64) -> Vec<Due> {
        let fired = self.fired_slots();
        let mut out = Vec::new();
        for s in self.active() {
            let slot = now / s.every_secs;
            let created_slot = s.created / s.every_secs;
            if slot <= created_slot {
                continue;
            }
            if fired.contains(&(s.id.clone(), slot)) {
                continue;
            }
            out.push(Due { id: s.id, slot, label: s.label, prompt: s.prompt, once: s.once });
        }
        out
    }

    /// Record a due fire. Returns true only when a new fire line was written.
    pub fn record_fire(&mut self, due: &Due, day: &str, detail: &str) -> Result<bool, String> {
        if self.fired_slots().contains(&(due.id.clone(), due.slot)) {
            return Ok(false);
        }
        let detail: String = detail.chars().take(300).collect();
        self.append(&WatcherRecord::Fire {
            id: due.id.clone(),
            slot: due.slot,
            day: day.to_string(),
            detail: detail.replace(['\n', '\r'], " "),
        })?;
        if due.once {
            self.append(&WatcherRecord::Stop { id: due.id.clone(), day: day.to_string() })?;
        }
        Ok(true)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    fn watchers(dir: &tempfile::TempDir) -> Watchers {
        Watchers::open(dir.path().join("memory/watchers.jsonl")).unwrap()
    }

    #[test]
    fn a_schedule_fires_once_per_slot_even_if_checked_twice() {
        let dir = tempfile::tempdir().unwrap();
        let mut w = watchers(&dir);
        let id = w.add_schedule("morning look", "say what moved", 60, false, 0).unwrap();
        let due = w.due(60);
        assert_eq!(due.len(), 1);
        assert_eq!(due[0].id, id);
        assert!(w.record_fire(&due[0], "2026-12-15", "fired").unwrap());
        assert!(w.due(60).is_empty(), "the same slot never fires twice");
        assert!(!w.record_fire(&due[0], "2026-12-15", "again").unwrap());
        assert_eq!(w.records().iter().filter(|r| matches!(r, WatcherRecord::Fire { .. })).count(), 1);
        assert_eq!(w.due(61).len(), 0);
        assert_eq!(w.due(120).len(), 1, "the next slot fires");
    }

    #[test]
    fn a_stopped_watcher_never_fires_and_the_line_stays() {
        let dir = tempfile::tempdir().unwrap();
        let mut w = watchers(&dir);
        let id = w.add_schedule("watch", "check it", 60, false, 0).unwrap();
        assert!(w.stop(&id, "2026-12-15").unwrap());
        assert!(w.due(60).is_empty());
        assert!(w.active().is_empty());
        let reopened = Watchers::open(w.path()).unwrap();
        assert!(reopened.due(60).is_empty());
        assert!(reopened.records().iter().any(|r| matches!(r, WatcherRecord::Stop { .. })));
    }

    #[test]
    fn a_once_watcher_stops_itself_after_one_fire() {
        let dir = tempfile::tempdir().unwrap();
        let mut w = watchers(&dir);
        w.add_schedule("one shot", "tell me", 60, true, 0).unwrap();
        let due = w.due(60);
        assert_eq!(due.len(), 1);
        w.record_fire(&due[0], "2026-12-15", "done").unwrap();
        assert!(w.active().is_empty());
        assert!(w.due(120).is_empty());
        assert!(w.records().iter().any(|r| matches!(r, WatcherRecord::Stop { .. })));
    }

    proptest! {
        #[test]
        fn two_checks_in_one_slot_are_one_fire(now in 1u64..1_000_000, every in 1u64..10_000) {
            let dir = tempfile::tempdir().unwrap();
            let mut w = watchers(&dir);
            w.add_schedule("s", "p", every, false, 0).unwrap();
            let first = w.due(now);
            let second = w.due(now);
            prop_assert_eq!(&first, &second);
            for due in &first {
                prop_assert!(w.record_fire(due, "day", "d").unwrap());
            }
            let third = w.due(now);
            prop_assert!(third.is_empty(), "a due item inside the same slot came back");
            let fires = w.records().iter().filter(|r| matches!(r, WatcherRecord::Fire { .. })).count();
            prop_assert!(fires <= 1);
        }
    }
}
