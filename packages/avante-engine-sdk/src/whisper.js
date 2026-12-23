/* ---------------------------------------------------------------------------
   Local whisper captions.

   Pure conversion between whisper's JSON segments and SRT/VTT cues. The worker
   that runs the local binary is `scripts/whisper-worker.mjs`; it never calls a
   paid API and never reads an API key.
   --------------------------------------------------------------------------- */

const finite = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);

export function parseWhisperJson(input) {
  let data = input;
  if (typeof input === "string") {
    try { data = JSON.parse(input); } catch { throw new Error("whisper output is not valid JSON"); }
  }
  const raw = Array.isArray(data) ? data : Array.isArray(data?.segments) ? data.segments : Array.isArray(data?.transcription) ? data.transcription : [];
  const segments = [];
  for (const item of raw) {
    let start, end;
    if (item && Object.hasOwn(item, "offsets")) {
      // whisper.cpp's JSON offsets are integer milliseconds, not seconds.
      const { from, to } = item.offsets ?? {};
      if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < 0 || to <= from) continue;
      start = from / 1000;
      end = to / 1000;
    } else {
      start = Math.max(0, finite(item?.start, 0));
      end = Math.max(start, finite(item?.end, start));
    }
    const text = String(item?.text ?? "").replace(/\s+/g, " ").trim();
    if (text) segments.push({ start, end, text });
  }
  return segments.sort((a, b) => a.start - b.start || a.end - b.end);
}

function splitWords(text, maxChars) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const chunks = [];
  let current = "";
  for (const word of words) {
    if (!current) current = word;
    else if ((current + " " + word).length <= maxChars) current += " " + word;
    else { chunks.push(current); current = word; }
  }
  if (current) chunks.push(current);
  return chunks.length ? chunks : [String(text).trim()];
}

/** Merge overlapping whisper segments in spoken order, keeping the outer time envelope. */
function mergeOverlapping(segments) {
  const merged = [];
  for (const segment of segments) {
    const previous = merged.at(-1);
    if (previous && segment.start < previous.end - 1e-9) {
      previous.end = Math.max(previous.end, segment.end);
      previous.text = `${previous.text} ${segment.text}`.trim();
    } else {
      merged.push({ ...segment });
    }
  }
  return merged;
}

/** One cue keeps the exact valid timing when its millisecond serialization is positive. */
function singleCue(segment, text) {
  if (Math.round(segment.end * 1000) <= Math.round(segment.start * 1000)) return [];
  return [{ start: segment.start, end: segment.end, text }];
}

/**
 * Split long whisper segments into readable cues, keeping starts nondecreasing
 * and every serialized cue at least 1ms long. Tiny spans coalesce instead of
 * inventing time, and overlapping segments merge in spoken order.
 */
export function segmentsToCues(segments, { maxChars = 42, maxDuration = 5 } = {}) {
  const limitChars = Math.max(8, Math.trunc(finite(maxChars, 42)));
  const limitSeconds = Math.max(0.5, finite(maxDuration, 5));
  const cues = [];
  for (const segment of mergeOverlapping(parseWhisperJson(segments))) {
    const duration = segment.end - segment.start;
    const pieces = duration > limitSeconds || segment.text.length > limitChars ? splitWords(segment.text, limitChars) : [segment.text];
    if (pieces.length === 1) {
      cues.push(...singleCue(segment, pieces[0]));
      continue;
    }
    const startMs = Math.ceil(segment.start * 1000 - 1e-6);
    const endMs = Math.floor(segment.end * 1000 + 1e-6);
    const durationMs = endMs - startMs;
    if (durationMs < pieces.length) {
      // There are not enough whole milliseconds for each piece: coalesce them
      // into one cue with the original envelope instead of making zero-length cues.
      cues.push(...singleCue(segment, pieces.join(" ")));
      continue;
    }
    const totalChars = pieces.reduce((sum, piece) => sum + piece.length, 0) || 1;
    let cursor = startMs;
    let cumulative = 0;
    for (let index = 0; index < pieces.length - 1; index += 1) {
      cumulative += pieces[index].length;
      const raw = Math.round(startMs + durationMs * (cumulative / totalChars));
      const minimum = cursor + 1;
      const maximum = endMs - (pieces.length - 1 - index);
      const boundary = Math.max(minimum, Math.min(maximum, raw));
      cues.push({ start: cursor / 1000, end: boundary / 1000, text: pieces[index] });
      cursor = boundary;
    }
    cues.push({ start: cursor / 1000, end: endMs / 1000, text: pieces.at(-1) });
  }
  return cues;
}

function timestamp(seconds, separator) {
  const totalMs = Math.max(0, Math.round(finite(seconds) * 1000));
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}${separator}${String(ms).padStart(3, "0")}`;
}

export function toSrt(cues) {
  return (cues || []).map((cue, index) => `${index + 1}\n${timestamp(cue.start, ",")} --> ${timestamp(cue.end, ",")}\n${String(cue.text || "").trim()}\n`).join("\n");
}

export function toVtt(cues) {
  return `WEBVTT\n\n${(cues || []).map((cue) => `${timestamp(cue.start, ".")} --> ${timestamp(cue.end, ".")}\n${String(cue.text || "").trim()}\n`).join("\n")}`;
}

/** The arguments the worker gives whisper.cpp: local model, local audio, JSON output. */
export function whisperArgs({ model, audio, outputBase }) {
  if (!model || !audio || !outputBase) throw new Error("whisper needs a model, an audio file and an output base");
  // Do not pass -nt: whisper.cpp would suppress timestamp tokens in decoding.
  return ["-m", String(model), "-f", String(audio), "-oj", "-of", String(outputBase)];
}

export function transcriptText(cues) {
  return (cues || []).map((cue) => String(cue.text || "").trim()).filter(Boolean).join("\n");
}
