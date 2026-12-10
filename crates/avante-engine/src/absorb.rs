//! The absorption gate, in std Rust.
//!
//! `@avante/absorb` is the pipeline that brings outside work in — `Inspect →
//! License → Distill → Verify` — and its policy lives with the agent layer
//! because Buffy is the one who runs it. The SDK's `ai-cli.js` carries the
//! table; this half mirrors it so a native Buffy session and a browser session
//! refuse the same sources and close on the same evidence. Like `telegram.rs`
//! there is deliberately no dependency here: a gate that cannot compile into a
//! dependency-free wasm module cannot gate anything.
//!
//! Refusals are errors, not reviews: a copyleft source, an unattributed module
//! or a short SHA is the pipeline refusing to proceed, exactly as the JS half
//! throws.

/// The four stages, in order. The last one is the gate that closes a session.
pub const ABSORB_STAGES: [&str; 4] = ["inspect", "license", "distill", "verify"];

/// `avante absorb <target> <source>` — the three things can be absorbed.
pub const ABSORB_TARGETS: [&str; 3] = ["repo", "agent", "app"];

/// Licences that may be absorbed. Anything else is a refusal, not a review.
pub const PERMISSIVE_LICENSES: [&str; 6] = [
    "MIT",
    "Apache-2.0",
    "BSD-2-Clause",
    "BSD-3-Clause",
    "ISC",
    "CC0-1.0",
];

/// The licence the notice line names. Trimmed, so a ledger's `" MIT "` reads.
pub fn license_accepted(id: &str) -> bool {
    let id = id.trim();
    PERMISSIVE_LICENSES.contains(&id)
}

/// The provenance record every absorbed module carries: where it came from, at
/// which commit, under which licence, and where its notice line went. A missing
/// licence or commit is a refusal, not a default — an unattributed module is
/// the one thing this pipeline must never produce.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AbsorbRecord {
    pub source: String,
    pub kind: String,
    pub license: String,
    pub commit: String,
    pub url: String,
    pub notice: &'static str,
    /// Each stage starts unmarked; the session marks them as it walks.
    pub stages: Vec<(&'static str, bool)>,
}

pub fn absorb_record(
    source: &str,
    kind: &str,
    license: &str,
    commit: &str,
    url: &str,
) -> Result<AbsorbRecord, String> {
    let name = source.trim();
    if name.is_empty() {
        return Err("absorb: a source is required".to_string());
    }
    let id = license.trim();
    if !license_accepted(id) {
        return Err(format!(
            "absorb: {name} is {} — not on the permissive list, refused",
            if id.is_empty() { "unlicensed" } else { id }
        ));
    }
    let sha = commit.trim();
    if sha.len() != 40 || !sha.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Err(format!(
            "absorb: {name} needs a full 40-character upstream commit"
        ));
    }
    Ok(AbsorbRecord {
        source: name.to_string(),
        kind: kind.to_string(),
        license: id.to_string(),
        commit: sha.to_ascii_lowercase(),
        url: if url.is_empty() { name.to_string() } else { url.to_string() },
        notice: "THIRD_PARTY_NOTICES.md",
        stages: ABSORB_STAGES.iter().map(|stage| (*stage, false)).collect(),
    })
}

/// The line `THIRD_PARTY_NOTICES.md` gains for an absorbed module.
pub fn notice_entry(record: &AbsorbRecord) -> String {
    format!(
        "- {} — {} — upstream {} @ {}",
        record.source, record.license, record.url, record.commit
    )
}

/// Buffy's VerifyBeforeClose gate. Four checks and two counts, and every one of
/// them has to be true before a session closes: the golden fixtures ran, the
/// Rust and the declarations both compile, and the two rules the briefs keep
/// repeating are zero — no primitive-block fallback where a real asset belongs,
/// and no graphical asset scaled down from its native resolution.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct VerifyGate {
    pub golden: bool,
    pub cargo: bool,
    pub tsc: bool,
    pub primitive_blocks: usize,
    pub downscales: usize,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct VerifyResult {
    pub ok: bool,
    pub reasons: Vec<String>,
}

pub fn verify_before_close(gate: &VerifyGate) -> VerifyResult {
    let mut reasons = Vec::new();
    if !gate.golden {
        reasons.push("the golden fixtures did not run".to_string());
    }
    if !gate.cargo {
        reasons.push("the Rust target did not compile".to_string());
    }
    if !gate.tsc {
        reasons.push("the declarations did not typecheck".to_string());
    }
    if gate.primitive_blocks > 0 {
        reasons.push(format!("{} primitive-block fallback(s)", gate.primitive_blocks));
    }
    if gate.downscales > 0 {
        reasons.push(format!("{} downscaled asset(s)", gate.downscales));
    }
    VerifyResult { ok: reasons.is_empty(), reasons }
}

/// The four stages as the checklist a Buffy session walks, with the stage that
/// closes it. A repo or agent port names the Rust core; an app absorption names
/// what it discards.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AbsorbStage {
    pub stage: &'static str,
    pub ask: String,
}

pub fn absorb_plan(source: &str, kind: &str) -> (String, String, Vec<AbsorbStage>) {
    let name = source;
    let distill = if kind == "app" {
        "port the patterns, discard the framework".to_string()
    } else {
        "port the compute-heavy paths into the Rust core with typed bindings".to_string()
    };
    (
        name.to_string(),
        kind.to_string(),
        vec![
            AbsorbStage {
                stage: "inspect",
                ask: format!("read {name}'s architecture and name the parts worth porting"),
            },
            AbsorbStage {
                stage: "license",
                ask: "find the licence and the upstream commit; refuse anything not permissive".to_string(),
            },
            AbsorbStage { stage: "distill", ask: distill },
            AbsorbStage {
                stage: "verify",
                ask: "run VerifyBeforeClose: goldens, cargo, tsc, zero primitive blocks, zero downscales".to_string(),
            },
        ],
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    const SHA: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

    #[test]
    fn the_gate_walks_four_stages_and_the_fourth_closes() {
        assert_eq!(ABSORB_STAGES, ["inspect", "license", "distill", "verify"]);
        assert_eq!(ABSORB_TARGETS, ["repo", "agent", "app"]);
        let (source, kind, stages) = absorb_plan("anomalyco/rune", "agent");
        assert_eq!(source, "anomalyco/rune");
        assert_eq!(kind, "agent");
        assert_eq!(stages.len(), 4);
        assert_eq!(stages[3].stage, "verify");
        assert!(stages[2].ask.contains("Rust core"));
        let (_, _, app) = absorb_plan("a tool", "app");
        assert!(app[2].ask.contains("discard the framework"));
    }

    #[test]
    fn a_permissive_licence_is_accepted_and_a_copyleft_one_refused() {
        for id in PERMISSIVE_LICENSES {
            assert!(license_accepted(id), "{id} is on the list");
        }
        assert!(!license_accepted("GPL-3.0"), "a copyleft source is refused, not reviewed");
        assert!(license_accepted(" MIT "), "a ledger's spacing reads");
    }

    #[test]
    fn a_record_closes_only_on_evidence_and_refuses_the_rest() {
        let record = absorb_record("anomalyco/rune", "agent", "MIT", SHA, "").unwrap();
        assert_eq!(record.stages.len(), 4);
        assert_eq!(record.notice, "THIRD_PARTY_NOTICES.md");
        assert_eq!(
            notice_entry(&record),
            format!("- anomalyco/rune — MIT — upstream anomalyco/rune @ {SHA}")
        );
        assert!(absorb_record("x", "repo", "GPL-3.0", SHA, "").is_err());
        assert!(absorb_record("x", "repo", "MIT", "short", "").is_err());
        assert!(absorb_record("", "repo", "MIT", SHA, "").is_err());
        // An uppercase SHA is accepted and normalised, the way git reports one.
        let upper = SHA.to_ascii_uppercase();
        assert!(absorb_record("x", "repo", "ISC", &upper, "").is_ok());
    }

    #[test]
    fn verify_before_close_is_a_gate_not_a_warning() {
        let clean = verify_before_close(&VerifyGate {
            golden: true,
            cargo: true,
            tsc: true,
            primitive_blocks: 0,
            downscales: 0,
        });
        assert_eq!(clean, VerifyResult { ok: true, reasons: Vec::new() });
        let dirty = verify_before_close(&VerifyGate {
            golden: false,
            cargo: true,
            tsc: false,
            primitive_blocks: 2,
            downscales: 1,
        });
        assert!(!dirty.ok);
        let joined = dirty.reasons.join(" | ");
        assert!(joined.contains("the golden fixtures did not run"));
        assert!(joined.contains("the declarations did not typecheck"));
        assert!(joined.contains("2 primitive-block fallback(s)"));
        assert!(joined.contains("1 downscaled asset(s)"));
    }
}
