//! The Telegram bridge's pure half, in std Rust.
//!
//! `@avanteenginebot` answers through two transports — `teloxide` long-polling
//! for a desktop, and a serverless webhook on the site — but what the two share
//! is fixed here and in the SDK's `ai-cli.js`, the same way `sens.rs` and
//! `device.rs` mirror `physics-input.js`: one contract, two ports, tests on
//! both. There is deliberately no dependency here and no HTTP: a transport
//! needs a live token and a network, and neither belongs in a module the raw
//! wasm build has to stay dependency-free for.
//!
//! The SDK half carries the command *table*; this half carries the answer
//! helpers a transport calls with already-parsed text.

/// Telegram's hard message ceiling. Nothing sends a longer single message.
pub const TELEGRAM_LIMIT: usize = 4000;

/// The window a transport waits before answering: messages posted faster than
/// this read as one prompt, because Telegram splits a long paste into several
/// updates. Both transports share the constant so a paste never merges on one
/// transport and splits on the other.
pub const COALESCE_MS: u64 = 750;

/// Messages that arrived inside the coalesce window, as one prompt: trimmed,
/// blanks dropped, joined with a newline — the text one message with hard
/// breaks would have carried.
pub fn coalesce_texts<'a, I>(texts: I) -> String
where
    I: IntoIterator<Item = &'a str>,
{
    texts
        .into_iter()
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .collect::<Vec<_>>()
        .join("\n")
}

/// The session a chat's turns live under, mirrored in the desktop rail.
pub fn session_key(chat_id: i64) -> String {
    format!("tg:{chat_id}")
}

/// The environment name the chat allowlist is read from. Never a committed list.
pub const ALLOWLIST_ENV: &str = "TELEGRAM_ALLOWED_CHAT_IDS";

/// `TELEGRAM_ALLOWED_CHAT_IDS` as a list: trimmed, no empties, in the order given.
pub fn allowlist(value: &str) -> Vec<i64> {
    value
        .split(',')
        .filter_map(|entry| entry.trim().parse::<i64>().ok())
        .collect()
}

/// Fail closed. An empty allowlist is a bot that answers nobody, not a bot that
/// answers everybody — an unset env must never read as "allow all".
pub fn chat_allowed(list: &[i64], chat_id: i64) -> bool {
    !list.is_empty() && list.contains(&chat_id)
}

/// A chat message is a command only when it starts with `/`; a sentence is a
/// prompt, which is a different thing from an unknown command, exactly as the
/// SDK's `parseTelegramCommand` decides.
#[derive(Debug, PartialEq, Eq)]
pub struct Command {
    pub name: String,
    pub arg: String,
}

pub fn parse_command(input: &str) -> Option<Command> {
    let text = input.trim();
    let body = text.strip_prefix('/')?;
    let (name, arg) = match body.find(char::is_whitespace) {
        Some(at) => (&body[..at], body[at..].trim()),
        None => (body, ""),
    };
    if name.is_empty() {
        return None;
    }
    Some(Command {
        name: resolve_command(name),
        arg: arg.to_string(),
    })
}

/// Command aliases, resolved before a command is looked up: Ava is the
/// manager's name, and `/buffy` is the old name that still answers. The SDK
/// half carries the same map as `MANAGER_ALIASES`; an alias never hides the
/// command it points at.
pub const COMMAND_ALIASES: &[(&str, &str)] = &[("buffy", "ava")];

/// The command a name resolves to, alias applied.
pub fn resolve_command(name: &str) -> String {
    let lowered = name.trim().to_ascii_lowercase();
    for (alias, target) in COMMAND_ALIASES {
        if lowered == *alias {
            return (*target).to_string();
        }
    }
    lowered
}

/// The pure reference for the webhook's secret check. Node's `timingSafeEqual`
/// is the authoritative one on a Node host; this is the comparison both
/// transports agree on, written to run the same number of steps whether the
/// secret matches or not.
pub fn verify_secret(expected: &str, provided: &str) -> bool {
    let left = expected.as_bytes();
    let right = provided.as_bytes();
    let mut diff = (left.len() ^ right.len()) as u32;
    let span = left.len().max(right.len());
    for at in 0..span {
        let a = left.get(at).copied().unwrap_or(0) as u32;
        let b = right.get(at).copied().unwrap_or(0) as u32;
        diff |= a ^ b;
    }
    diff == 0 && span > 0
}

/// Split a reply into sendable chunks on the boundaries a reader would break
/// on: a blank line, then a line, then hard, in that order. A single token
/// longer than the limit is hard-split rather than dropped — a code answer
/// that lost its tail is worse than a mid-identifier break.
pub fn chunk_reply(text: &str, limit: usize) -> Vec<String> {
    let ceiling = limit.max(1);
    if text.len() <= ceiling {
        return if text.is_empty() { Vec::new() } else { vec![text.to_string()] };
    }
    let mut chunks: Vec<String> = Vec::new();
    let mut current = String::new();
    let paragraphs: Vec<&str> = text.split("\n\n").collect();
    for paragraph in paragraphs {
        if current.chars().count() + paragraph.chars().count() + 2 <= ceiling {
            if !current.is_empty() {
                current.push_str("\n\n");
            }
            current.push_str(paragraph);
            continue;
        }
        if !current.is_empty() {
            chunks.push(std::mem::take(&mut current));
        }
        if paragraph.chars().count() <= ceiling {
            current.push_str(paragraph);
            continue;
        }
        for line in paragraph.split('\n') {
            let would = current.chars().count() + line.chars().count() + 1;
            if would <= ceiling {
                if !current.is_empty() {
                    current.push('\n');
                }
                current.push_str(line);
                continue;
            }
            if !current.is_empty() {
                chunks.push(std::mem::take(&mut current));
            }
            // A line longer than the ceiling is hard-split, never dropped.
            let mut taken = 0;
            let mut hard = String::new();
            for piece in line.chars() {
                if taken == ceiling {
                    chunks.push(std::mem::take(&mut hard));
                    taken = 0;
                }
                hard.push(piece);
                taken += 1;
            }
            if !hard.is_empty() {
                current = hard;
            }
        }
    }
    if !current.is_empty() {
        chunks.push(current);
    }
    chunks.retain(|chunk| !chunk.is_empty());
    chunks
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_allowlist_is_fail_closed() {
        assert!(!chat_allowed(&[], 42), "an unset env allows nobody");
        assert!(chat_allowed(&[42], 42));
        assert!(!chat_allowed(&[42], 43));
        assert_eq!(allowlist(" 1, 2,,3 "), vec![1, 2, 3]);
    }

    #[test]
    fn the_secret_check_runs_full_length() {
        let long = "a".repeat(64);
        assert!(verify_secret(&long, &long));
        assert!(!verify_secret(&long, &long[..63]));
        assert!(!verify_secret("x", ""), "an empty provided secret is refused");
        assert!(!verify_secret("", "x"));
    }

    #[test]
    fn a_sentence_is_a_prompt_and_a_slash_is_a_command() {
        assert!(parse_command("fix the bench").is_none());
        let buffy = parse_command("/buffy fix the bench").unwrap();
        assert_eq!(buffy.name, "ava", "the old name resolves to the new one");
        assert_eq!(buffy.arg, "fix the bench");
        assert_eq!(parse_command("/STATUS").unwrap().name, "status");
        assert_eq!(parse_command("/clear").unwrap().arg, "");
    }

    #[test]
    fn an_alias_is_the_command_it_points_at() {
        assert_eq!(resolve_command("Buffy"), "ava", "/buffy is /ava, on both transports");
        assert_eq!(resolve_command("status"), "status", "a command without an alias passes through");
        let old = parse_command("/buffy fix the bench").unwrap();
        assert_eq!(old.name, "ava");
        assert_eq!(old.arg, "fix the bench", "the alias keeps the argument with it");
        assert_eq!(parse_command("/ava").unwrap().name, "ava");
    }

    #[test]
    fn a_short_reply_is_one_chunk_and_a_long_one_breaks_on_blank_lines() {
        assert_eq!(chunk_reply("hello", TELEGRAM_LIMIT), vec!["hello"]);
        assert!(chunk_reply("", TELEGRAM_LIMIT).is_empty());

        let one = "a\n\nb";
        assert_eq!(chunk_reply(one, 1), vec!["a", "b"], "a blank line is the first boundary");
        let long_line = "x".repeat(10);
        let chunks = chunk_reply(&long_line, 4);
        assert_eq!(chunks.join(""), long_line, "nothing is dropped, not even a hard split");
        assert!(chunks.iter().all(|chunk| chunk.chars().count() <= 4));
    }

    #[test]
    fn the_session_key_matches_the_rail() {
        assert_eq!(session_key(-100_200), "tg:-100200");
    }

    #[test]
    fn a_paste_split_across_updates_reads_as_one_prompt() {
        assert_eq!(COALESCE_MS, 750);
        assert_eq!(coalesce_texts(["line one", "line two"]), "line one\nline two");
        assert_eq!(coalesce_texts(["  spaced  ", "", "  "]), "spaced", "blank updates are dropped, not joined");
        assert_eq!(coalesce_texts(Vec::<&str>::new()), "", "an empty window is an empty prompt, never a crash");
    }
}
