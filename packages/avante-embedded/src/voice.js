/* ---------------------------------------------------------------------------
   The voice — one turn is one reply, never silent, honest about checks, and
   in the person's own language.

   Three rules from the Buffy surface are enforced here, on top of the one
   reply builder (`composeReply` in `ai-cli.js`):

     1. Never silent. An interactive turn always has words: a greeting gets a
        greeting, a task gets an ack and an answer, and an empty body gets the
        one-line ack in the person's language instead of "".
     2. Never claim done without a check. A completion word (done, fixed,
        landed, tests pass…) is allowed only when the turn carries a passing
        check; no check gives an honest "not done yet" line, and a failed check
        is named. A negative phrase ("not done yet") is not a claim.
     3. The person's own language. `detectLanguage()` reads scripts and common
        words (Filipino, Spanish, French, German, Indonesian, Portuguese,
        Chinese, Japanese, Korean, Arabic, Russian, Hindi, Thai, Vietnamese),
        and the prompt carries one line naming that language. The fixed short
        lines exist in the same languages; a language not covered falls back
        to English.

   Pure: no filesystem, no network, no clock.
   --------------------------------------------------------------------------- */

import { ackFor, composeReply, greetingFor, stripMarkup, thanksFor } from "./ai-cli.js";

export const LANGUAGE_NAMES = Object.freeze({
  en: "English",
  tl: "Filipino/Tagalog",
  es: "Spanish",
  fr: "French",
  de: "German",
  id: "Indonesian",
  pt: "Portuguese",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
  ar: "Arabic",
  ru: "Russian",
  hi: "Hindi",
  th: "Thai",
  vi: "Vietnamese",
});

const WORDS = {
  tl: ["ang", "mga", "ako", "ikaw", "siya", "salamat", "po", "opo", "oo", "hindi", "ba", "kumusta", "nang", "pero", "lang", "ito", "iyan", "mo", "ko", "niya", "tayo", "kami", "kayo", "sila", "magandang", "umaga", "hapon", "gabi", "paano", "saan", "bakit", "kailan", "ano", "sino", "gusto", "ayaw", "pwede", "paki"],
  es: ["hola", "gracias", "por", "favor", "que", "como", "estas", "buenos", "dias", "si", "no", "pero", "para", "con", "una", "los", "las", "el", "la", "de", "en", "mi", "tu", "su", "muy", "bien", "quiero", "puedes", "ayuda", "cambiar", "modo", "oscuro"],
  fr: ["bonjour", "merci", "pour", "quoi", "comment", "ça", "va", "oui", "non", "mais", "avec", "une", "les", "des", "le", "la", "de", "du", "mon", "ma", "est", "bien", "veux", "peux", "aider", "mode", "sombre"],
  de: ["hallo", "danke", "bitte", "wie", "geht", "ja", "nein", "aber", "mit", "eine", "der", "die", "das", "und", "ist", "nicht", "ich", "du", "mein", "kannst", "hilfe", "änder", "modus", "dunkel"],
  id: ["halo", "terima", "kasih", "apa", "kabar", "ya", "tidak", "tapi", "dengan", "yang", "dan", "di", "ini", "itu", "saya", "kamu", "bisa", "tolong", "ubah", "mode", "gelap"],
  pt: ["olá", "ola", "obrigado", "obrigada", "por", "favor", "como", "você", "voce", "sim", "não", "nao", "mas", "com", "uma", "um", "os", "as", "de", "do", "da", "em", "eu", "pode", "ajuda", "mudar", "modo", "escuro"],
  vi: ["xin", "chào", "chao", "cảm", "cám", "ơn", "bạn", "ban", "có", "không", "khong", "tôi", "toi", "và", "là", "đổi", "chế", "độ", "tối"],
};

const LETTERS = /[\p{L}]/u;

/** Which language the person wrote in, by script first and then common words. */
export function detectLanguage(text = "") {
  const body = String(text ?? "");
  if (!body.trim()) return { code: "en", name: LANGUAGE_NAMES.en, by: "empty" };
  const counts = { zh: 0, ja: 0, ko: 0, ar: 0, ru: 0, hi: 0, th: 0 };
  for (const ch of body) {
    const code = ch.codePointAt(0);
    if (code >= 0x3040 && code <= 0x30ff) counts.ja += 1;
    else if (code >= 0x4e00 && code <= 0x9fff) counts.zh += 1;
    else if (code >= 0xac00 && code <= 0xd7af) counts.ko += 1;
    else if (code >= 0x0600 && code <= 0x06ff) counts.ar += 1;
    else if (code >= 0x0400 && code <= 0x04ff) counts.ru += 1;
    else if (code >= 0x0900 && code <= 0x097f) counts.hi += 1;
    else if (code >= 0x0e00 && code <= 0x0e7f) counts.th += 1;
  }
  if (counts.ja >= 2) return { code: "ja", name: LANGUAGE_NAMES.ja, by: "script" };
  if (counts.ko >= 2) return { code: "ko", name: LANGUAGE_NAMES.ko, by: "script" };
  if (counts.ar >= 2) return { code: "ar", name: LANGUAGE_NAMES.ar, by: "script" };
  if (counts.ru >= 2) return { code: "ru", name: LANGUAGE_NAMES.ru, by: "script" };
  if (counts.hi >= 2) return { code: "hi", name: LANGUAGE_NAMES.hi, by: "script" };
  if (counts.th >= 2) return { code: "th", name: LANGUAGE_NAMES.th, by: "script" };
  if (counts.zh >= 2) return { code: "zh", name: LANGUAGE_NAMES.zh, by: "script" };

  const words = body.toLowerCase().split(/[^\p{L}]+/u).filter((word) => word && LETTERS.test(word));
  let best = { code: "en", score: 0 };
  for (const [code, list] of Object.entries(WORDS)) {
    const set = new Set(list);
    let score = 0;
    for (const word of words) if (set.has(word)) score += 1;
    if (score > best.score) best = { code, score };
  }
  if (best.score >= 2 || (best.score === 1 && words.length <= 3)) {
    return { code: best.code, name: LANGUAGE_NAMES[best.code], by: "words" };
  }
  return { code: "en", name: LANGUAGE_NAMES.en, by: "default" };
}

/** The one line a prompt carries so the model answers in the same language. */
export function languageLine(text = "") {
  const language = detectLanguage(text);
  if (language.code === "en") return "Reply in the person's own language: English, short and plain, like a friend.";
  return `Reply in the person's own language: ${language.name}. The person wrote in ${language.name}; keep it short and plain.`;
}

const LINES = {
  en: { onIt: "on it", checking: "one sec, checking that", nothing: "i have nothing to add yet.", notChecked: "not done yet: no check ran. i will run the check and report what it says.", checkFailed: "not done yet: the check failed." },
  tl: { onIt: "sige", checking: "sandali, titingnan ko", nothing: "wala pa akong masasabi.", notChecked: "hindi pa tapos: wala pang check na tumakbo. patatakbuhin ko at sasabihin ang resulta.", checkFailed: "hindi pa tapos: pumalya ang check." },
  es: { onIt: "va", checking: "un momento, lo compruebo", nothing: "no tengo nada que añadir todavía.", notChecked: "aún no está hecho: no ha corrido ninguna comprobación. la ejecuto y te digo qué salió.", checkFailed: "aún no está hecho: la comprobación falló." },
  fr: { onIt: "d'accord", checking: "un instant, je vérifie", nothing: "je n'ai rien à ajouter pour le moment.", notChecked: "pas encore terminé : aucune vérification n'a tourné. je la lance et je te dis ce qu'elle dit.", checkFailed: "pas encore terminé : la vérification a échoué." },
  de: { onIt: "okay", checking: "einen Moment, ich prüfe das", nothing: "ich habe noch nichts hinzuzufügen.", notChecked: "noch nicht fertig: es lief keine Prüfung. ich starte sie und sage dir das Ergebnis.", checkFailed: "noch nicht fertig: die Prüfung ist fehlgeschlagen." },
  id: { onIt: "siap", checking: "sebentar, saya cek", nothing: "belum ada yang perlu ditambahkan.", notChecked: "belum selesai: belum ada pemeriksaan yang jalan. saya jalankan dan kasih tahu hasilnya.", checkFailed: "belum selesai: pemeriksaan gagal." },
  pt: { onIt: "certo", checking: "um momento, vou verificar", nothing: "não tenho nada a acrescentar por agora.", notChecked: "ainda não está feito: nenhuma verificação correu. vou correr e digo o que deu.", checkFailed: "ainda não está feito: a verificação falhou." },
  zh: { onIt: "好的", checking: "稍等，我查一下", nothing: "暂时没有要补充的。", notChecked: "还没完成：还没跑检查。我跑一下再告诉你结果。", checkFailed: "还没完成：检查没通过。" },
  ja: { onIt: "了解", checking: "ちょっと確認します", nothing: "今は付け足すことはありません。", notChecked: "まだ完了していません: チェックが走っていません。実行して結果を伝えます。", checkFailed: "まだ完了していません: チェックに失敗しました。" },
  ko: { onIt: "알겠어요", checking: "잠깐 확인해 볼게요", nothing: "지금은 덧붙일 말이 없어요.", notChecked: "아직 끝나지 않았어요: 검사를 안 돌렸어요. 돌리고 결과를 알려줄게요.", checkFailed: "아직 끝나지 않았어요: 검사가 실패했어요." },
  ar: { onIt: "حسناً", checking: "لحظة، أتحقق من ذلك", nothing: "لا شيء لأضيفه الآن.", notChecked: "لم يكتمل بعد: لم يجرِ أي تحقق. سأشغّله وأخبرك بالنتيجة.", checkFailed: "لم يكتمل بعد: فشل التحقق." },
  ru: { onIt: "хорошо", checking: "секунду, проверяю", nothing: "пока нечего добавить.", notChecked: "ещё не готово: проверка не запускалась. запущу и скажу результат.", checkFailed: "ещё не готово: проверка не прошла." },
  hi: { onIt: "ठीक है", checking: "एक सेकंड, जाँच रहा हूँ", nothing: "अभी कुछ जोड़ने को नहीं है।", notChecked: "अभी पूरा नहीं हुआ: कोई जाँच नहीं चली। मैं चलाकर बताता हूँ।", checkFailed: "अभी पूरा नहीं हुआ: जाँच विफल रही।" },
  th: { onIt: "ได้เลย", checking: "เดี๋ยวขอตรวจสอบก่อน", nothing: "ยังไม่มีอะไรจะเพิ่มเติม", notChecked: "ยังไม่เสร็จ: ยังไม่ได้รันการตรวจสอบ เดี๋ยวรันแล้วบอกผล", checkFailed: "ยังไม่เสร็จ: การตรวจสอบไม่ผ่าน" },
  vi: { onIt: "được", checking: "đợi chút, để tôi kiểm tra", nothing: "hiện chưa có gì để thêm.", notChecked: "chưa xong: chưa có kiểm tra nào chạy. tôi sẽ chạy và báo kết quả.", checkFailed: "chưa xong: kiểm tra đã thất bại." },
};

function linesFor(code) {
  return LINES[code] || LINES.en;
}

/** A short line in the person's language, for callers that need words fast. */
export function localLine(kind, text = "") {
  const language = detectLanguage(text);
  const lines = linesFor(language.code);
  if (kind === "ack") {
    if (greetingFor(text) || thanksFor(text)) return "";
    const asked = String(text).trim();
    const question = /[?？]$/.test(asked) || /^(is|are|was|were|do|does|did|can|could|what|why|how|where|when|who)\b/i.test(asked) || /\b(what|why|how|where|when|who|is|are|do|does|did|can|could|would|should|que|qué|como|cómo|cuando|cuándo|donde|dónde|quien|quién|por que|por qué|cual|cuál|es|está|esta|son|puedes|pode|qual|onde|quando|comment|pourquoi|quoi|est|wie|was|warum|wer|apa|bagaimana|kenapa|dimana|kapan|siapa|ano|paano|saan|bakit|kailan|sino)\b/i.test(asked);
    return question ? lines.checking : lines.onIt;
  }
  return lines[kind] || lines.nothing;
}

/* ------------------------------------------------------------ the check --- */

const DONE_CLAIM = /(?:\b(?:done|fixed|finished|landed|shipped|completed|resolved|all green|tests? (?:pass|passed|green)|verified|it works|working now|deployed|built|ready|hecho|lista|listo|terminado|arreglado|fait|terminé|fini|fertig|gemacht|selesai|beres|feito|pronto|готово|сделано|xong)\b|完成|完了|できた|완료|끝났|تم|خلص|हो गया|पूरा|เสร็จ)/i;
const NOT_CLAIM = /(?:\b(?:not|never|isn't|is not|aren't|are not|wasn't|was not|won't|will not|haven't|hasn't|didn't|doesn't|has not|have not|did not)\s+(?:yet\s+)?(?:done|fixed|finished|landed|shipped|completed|resolved|verified|green|passing|working|ready)\b|\bno\s+(?:está|esta)\s+(?:hecho|listo|terminado)|\bn['’]est pas\s+(?:fait|terminé)|\bnicht\s+(?:fertig|gemacht)|\bbelum\s+selesai|\bnão\s+(?:está|esta)\s+(?:feito|pronto)|не\s+готово|还没有完成|还没完成|まだ完了していません|아직\s+끝나지)/gi;

/** Read the turn's check results into one evidence record. */
export function checkEvidence(checks = []) {
  const list = Array.isArray(checks) ? checks : checks ? [checks] : [];
  const items = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const ran = entry.ran === true || entry.ran !== false && (entry.ok !== undefined || entry.passed !== undefined || entry.status !== undefined || entry.exitCode !== undefined);
    if (!ran) continue;
    const ok = entry.ok === true || entry.passed === true || entry.status === "pass" || entry.status === "passed" || entry.status === "ok" || entry.exitCode === 0;
    items.push({
      command: String(entry.command || entry.name || "check").replace(/\s+/g, " ").trim().slice(0, 120),
      ok,
      result: String(entry.result || entry.summary || (entry.exitCode !== undefined ? `exit ${entry.exitCode}` : ok ? "pass" : "fail")).replace(/\s+/g, " ").trim().slice(0, 160),
    });
  }
  const passed = items.filter((item) => item.ok).length;
  const failed = items.filter((item) => !item.ok);
  return {
    ran: items.length,
    passed,
    failed: failed.length,
    ok: items.length > 0 && failed.length === 0,
    items,
    failedItems: failed,
    line: items.length ? `checked: ${items.map((item) => `${item.command} (${item.ok ? "pass" : "fail"})`).join("; ")}` : "",
  };
}

/** True when the text claims the work is done, false for a plain negative. */
export function claimsDone(text = "") {
  const stripped = String(text ?? "").replace(NOT_CLAIM, " ");
  return DONE_CLAIM.test(stripped);
}

/** Guard one reply against an unchecked completion claim. */
export function guardClaim({ reply = "", checks = [], language = null, prompt = "" } = {}) {
  const code = language?.code || detectLanguage(prompt).code;
  const lines = linesFor(code);
  const evidence = checkEvidence(checks);
  const claimed = claimsDone(reply);
  if (!claimed) return { allowed: true, claimed: false, evidence, reply: String(reply || "") };
  if (evidence.ok) {
    const text = String(reply);
    const withLine = /(?:^|\n)checked:\s/.test(text) ? text : `${text}\n\n${evidence.line}`;
    return { allowed: true, claimed: true, evidence, reply: withLine };
  }
  const detail = evidence.failedItems[0];
  const honesty = detail
    ? `${lines.checkFailed} (${detail.command}: ${detail.result})`
    : lines.notChecked;
  return { allowed: false, claimed: true, evidence, reply: honesty };
}

/**
 * The one reply for a turn: never silent, one message, honest about checks and
 * in the person's language.
 *
 * `checks` is a check result or a list of them:
 *   { ran: true, ok: true, command: "node --test scripts/test-ava-voice.mjs", result: "6 passed" }
 * A claim without a passing check is replaced by an honest line; a passing
 * check adds `checked: <command> (pass)` so the done claim always carries its
 * proof.
 */
export function voiceReply({ prompt = "", ack = "", body = "", quip = "", checks = [], language = null } = {}) {
  const lang = language && language.code ? language : detectLanguage(prompt);
  const lines = linesFor(lang.code);
  const asked = String(prompt ?? "").trim();
  const fallbackAck = greetingFor(asked) || thanksFor(asked)
    ? ""
    : ack || (lines.onIt || ackFor(asked)) || ackFor(asked);
  let reply = composeReply({ ack: fallbackAck, body: stripMarkup(body), quip, prompt: asked });
  if (!String(reply || "").trim()) reply = fallbackAck || lines.nothing;
  const guarded = guardClaim({ reply, checks, language: lang, prompt: asked });
  const evidence = guarded.evidence;
  return {
    reply: guarded.reply,
    language: { code: lang.code, name: lang.name || LANGUAGE_NAMES[lang.code] || "English" },
    claim: { claimed: guarded.claimed, allowed: guarded.allowed },
    check: evidence,
    silent: false,
    replies: 1,
  };
}

/** The three voice rules as prompt lines, with the person's language named. */
export function voiceSystemRules(personText = "") {
  return [
    languageLine(personText),
    "One turn is one reply and never silent: if there is nothing to add, say so in one line.",
    "Never claim something is done, fixed, landed or passing unless a check ran in this turn and its result is in the reply.",
  ];
}
