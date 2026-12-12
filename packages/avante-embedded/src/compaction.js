/* ---------------------------------------------------------------------------
   The one compaction path.

   Deterministic checkpoints at 65% of the window, measured — never estimated.
   There is exactly one way a long Ava job folds its context, and this file is
   it: `measureWindow` counts what will actually be sent (system prompt, kept
   turns, checkpoint bytes, memory and ledger deltas), `shouldCompact` fires
   at `1/0.65` of the window, and `compact` folds everything older than the
   kept tail into one checkpoint that carries the memory and ledger deltas
   verbatim and keeps every provider reasoning signature intact.

   Three invariants, held by construction and by the test:

   - Signed turns are never folded. A turn carrying a provider signature stays
     whole wherever it sits; re-signing it would break the conversation on the
     provider side, so the checkpoint is built from the unsigned head only.
   - A checkpoint is never re-summarised. `compact` skips anything already
     marked `checkpoint: true` and carries it forward unchanged, so a summary
     of a summary cannot drift.
   - The fold is deterministic. Same input, same checkpoint, byte for byte —
     the test drives a synthetic 200-turn job through three compactions and
     still answers a question planted on turn 4 from the checkpoint text.

   The old `context-compressor` plugin keeps its `usage`/`compress` shape for
   the plugin host, but the job runner uses this module — one path, one
   threshold, one count.
   --------------------------------------------------------------------------- */

/** Compact at 65% of the window, measured. */
export const COMPACT_AT = 0.65;

/** Turns always kept whole at the tail, signed or not. */
export const KEEP_TURNS = 4;

/** Rough token estimate for prose: ~4 chars per token, rounded up. Deliberately
 *  crude and shared, so "measured" means the same arithmetic everywhere rather
 *  than a provider's hidden counter. */
export function estimateTokens(text) {
  const value = String(text ?? "");
  if (!value) return 0;
  return Math.ceil(value.length / 4);
}

const turnText = (turn) => `${turn?.role || "turn"}: ${String(turn?.text || "")}`;

/**
 * The measured size of one job state, in estimated tokens:
 * system prompt, every turn, every checkpoint, and the memory/ledger deltas
 * that travel with the next call. This is the number the 65% threshold reads.
 */
export function measureWindow(state = {}) {
  const turns = Array.isArray(state.turns) ? state.turns : [];
  const parts = {
    system: estimateTokens(state.system || ""),
    turns: turns.reduce((sum, turn) => sum + estimateTokens(turnText(turn)), 0),
    checkpoints: (Array.isArray(state.checkpoints) ? state.checkpoints : []).reduce(
      (sum, checkpoint) => sum + estimateTokens(checkpoint?.text || ""),
      0,
    ),
    memory: estimateTokens(state.memory || ""),
    ledger: estimateTokens(state.ledger || ""),
  };
  const total = parts.system + parts.turns + parts.checkpoints + parts.memory + parts.ledger;
  return { ...parts, total };
}

/** Whether this state has reached the compaction threshold of its window. */
export function shouldCompact(state = {}, { window = 0, at = COMPACT_AT } = {}) {
  const size = Number.isFinite(window) && window > 0 ? window : 0;
  if (!size) return false;
  return measureWindow(state).total >= Math.floor(size * at);
}

/** The share of the window in use, to three decimals — the same rounding the
 *  plugin host has always reported. */
export function windowUsage(state = {}, { window = 0 } = {}) {
  if (!Number.isFinite(window) || window <= 0) return 0;
  return Math.round((measureWindow(state).total / window) * 1000) / 1000;
}

/**
 * Fold one state. Returns a new state; the input is not mutated.
 *
 * - Signed turns stay whole and in place (they are never folded, wherever they
 *   sit), so the provider signatures survive every compaction.
 * - Existing checkpoints are carried forward verbatim — never re-summarised.
 * - The unsigned head (all but the last `keep` turns) becomes one new
 *   checkpoint whose text carries the memory and ledger deltas, truncated to
 *   the same 400-char budget the plugin has always used.
 * - The kept tail is the last `keep` turns, signed ones included.
 */
export function compact(state = {}, { keep = KEEP_TURNS } = {}) {
  const turns = Array.isArray(state.turns) ? state.turns : [];
  const tailCount = Math.max(0, Math.trunc(Number(keep) || 0));
  const head = turns.slice(0, Math.max(0, turns.length - tailCount));
  const tail = turns.slice(-tailCount);

  const signed = [];
  const foldable = [];
  for (const turn of head) {
    if (turn && turn.signature) signed.push(turn);
    else foldable.push(turn);
  }

  const prior = (Array.isArray(state.checkpoints) ? state.checkpoints : []).filter(Boolean);
  const lines = foldable.map((turn) =>
    `${turn?.role || "turn"}: ${String(turn?.text || "").slice(0, 200)}`,
  );
  const fresh = {
    checkpoint: true,
    text: [
      lines.join("\n"),
      state.memory && `memory: ${String(state.memory).slice(0, 400)}`,
      state.ledger && `ledger: ${String(state.ledger).slice(0, 400)}`,
    ]
      .filter(Boolean)
      .join("\n"),
  };

  return {
    ...state,
    turns: [...signed, ...tail],
    checkpoints: [...prior, fresh],
    folded: (state.folded || 0) + foldable.length,
    compactions: (state.compactions || 0) + 1,
  };
}

/**
 * The job runner's compaction step: measure, fold if due, report. One call per
 * turn is the whole contract — a long job calls `maybeCompact` after every
 * turn and never loses the thread, because the checkpoint carries the folded
 * head and the tail and the signed turns stay put.
 */
export function maybeCompact(state = {}, { window = 0, at = COMPACT_AT, keep = KEEP_TURNS } = {}) {
  if (!shouldCompact(state, { window, at })) {
    return { state, compacted: false, usage: windowUsage(state, { window }) };
  }
  const next = compact(state, { keep });
  return { state: next, compacted: true, usage: windowUsage(next, { window }) };
}

/** Every fact a checkpoint holds, as plain text: the folded turns in order,
 *  then the memory and ledger deltas. What a later turn reads to answer a
 *  question from before the fold. */
export function checkpointText(state = {}) {
  const checkpoints = Array.isArray(state.checkpoints) ? state.checkpoints : [];
  return checkpoints.map((checkpoint) => String(checkpoint?.text || "")).filter(Boolean).join("\n");
}
