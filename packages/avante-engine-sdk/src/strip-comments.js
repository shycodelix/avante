/* Adapter for the whole MIT jonschlinkert/strip-comments part in vendor/strip-comments.
   No vendor code is copied into MIT source. */
import stripCommentsBase from "../../../vendor/strip-comments/index.js";

// CSS unquoted url(...) contents are word tokens, not JS-style comment
// spans. Decline compatibility before scanning the contents; quoted URL
// strings still follow the ordinary quoted-string path.
function unquotedUrlAt(text, index) {
  if (text.slice(index, index + 3).toLowerCase() !== "url" ||
      /[A-Za-z0-9_-]/.test(text[index - 1] ?? "")) return false;
  let i = index + 3;
  while (i < text.length && /\s/.test(text[i])) i += 1;
  if (text[i] !== "(") return false;
  i += 1;
  while (i < text.length && /\s/.test(text[i])) i += 1;
  return text[i] !== "'" && text[i] !== '"';
}

// Preserve the previous motion scanner's ordinary JS/CSS grammar: // and
// non-nested /* ... */ comments, with quoted and escaped string text untouched.
// It is a compatibility masker for lint input, not a general language parser.
function retainSource(text, positional) {
  let out = "";
  let i = 0;
  let quote = null;
  let quoteStart = -1;
  let emptyQuoteEnd = -1;
  let needsCompatibility = false;
  while (i < text.length) {
    const ch = text[i];
    const next = text[i + 1] ?? "";
    if (quote) {
      // An uncertain quoted token is not proof to override the pinned parser.
      if (/[\r\n\u2028\u2029]/.test(ch)) return null;
      out += ch;
      if (ch === "\\" && i + 1 < text.length) {
        out += text[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) {
        if (!positional) {
          const literal = text.slice(quoteStart + 1, i);
          if (literal.length === 0) emptyQuoteEnd = i + 1;
          else {
            if (emptyQuoteEnd >= 0 && /^\s*\+\s*$/.test(text.slice(emptyQuoteEnd, quoteStart)) &&
                /\/[/*]/.test(literal)) needsCompatibility = true;
            emptyQuoteEnd = -1;
          }
        }
        quote = null;
      }
      i += 1;
      continue;
    }
    // Regex/division, template syntax, markup-like tokens and unquoted
    // escapes are outside the compatibility grammar; keep vendor behavior.
    if (ch === "`" || ch === "\\" || (ch === "<" && /[A-Za-z/!?]/.test(next)) ||
        (ch === "/" && next !== "/" && next !== "*") ||
        ((ch === "u" || ch === "U") && unquotedUrlAt(text, i))) return null;
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      quoteStart = i;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === "/" && (next === "/" || next === "*")) {
      const start = i;
      // Unquoted URL-like schemes are ambiguous in our mixed JS/CSS input.
      if (next === "/" && text[start - 1] === ":") return null;
      i += 2;
      if (next === "/") {
        while (i < text.length && text[i] !== "\n" &&
          (positional || !/[\r\u2028\u2029]/.test(text[i]))) {
          if (positional && ((text[i] === "\r" && text[i + 1] !== "\n") ||
              /[\u2028\u2029]/.test(text[i]))) return null;
          i += 1;
        }
      } else {
        while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
        if (i < text.length) i += 2;
        else return null;
      }
      const removed = text.slice(start, i);
      if (positional) {
        out += removed.replace(/[^\n]/g, " ");
      } else if (next === "*") {
        if (removed === "/**/" || removed.slice(2, -2).includes("/*")) needsCompatibility = true;
        const newlines = removed.match(/\n/g)?.length ?? 0;
        if (newlines) out += "\n".repeat(newlines);
        else if (start > 0 && i < text.length && /\S/.test(text[start - 1]) && /\S/.test(text[i])) {
          needsCompatibility = true;
          out += " ";
        }
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return !quote && (positional || needsCompatibility) ? out : null;
}

/** Restore motion's UTF-16/LF masking contract in supported ordinary grammar.
 * Ambiguous input keeps the current pinned parser output and finding behavior. */
export function stripCommentsPreservingSource(source) {
  const text = String(source);
  return retainSource(text, true) ?? stripCommentsVendor(text);
}

/** Keep exact pinned vendor behavior for callers whose validation already depends on it. */
export function stripCommentsVendor(source) {
  return stripCommentsBase(String(source), { preserveNewlines: true });
}

/** Repair specific ordinary compact-source divergences; otherwise keep the pinned parser. */
export function stripComments(source) {
  const text = String(source);
  const compatible = retainSource(text, false);
  // Only complete, unambiguous ordinary input with a known compatibility
  // case (empty/non-nested comments, comment token boundaries or empty-string
  // adjacency) can use the local result. It is not a general parser.
  if (compatible === null) return stripCommentsVendor(text);
  try {
    const stripped = stripCommentsVendor(text);
    if (stripped === compatible) return stripped;
  } catch {
    // The local grammar above proved this compatibility case.
  }
  return compatible;
}
