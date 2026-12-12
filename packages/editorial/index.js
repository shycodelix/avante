/* packages/editorial — type and grid tokens measured from yanxinzhang.com.
   Source of every number: REFERENCE-TOKENS.md (same folder), measured
   2026-12-12. The clamp() wrappers are our adaptation so the 1280px-viewport
   values survive at 390px; the desktop values are the measurements. */

export const TYPE = Object.freeze({
  barLink: Object.freeze({ family: "Outfit", weight: 700, size: "clamp(22px, 2.34vw, 30px)", lineHeight: 2, tracking: "normal", transform: "lowercase" }),
  brand: Object.freeze({ family: "Outfit", weight: 800, size: "clamp(22px, 2.34vw, 30px)", lineHeight: 2, tracking: "0.7px", transform: "lowercase" }),
  heroWord: Object.freeze({ family: "Outfit", weight: 400, size: "clamp(28px, 2.81vw, 36px)", lineHeight: 1, tracking: "normal" }),
  sectionHead: Object.freeze({ family: "Outfit", weight: 600, size: "clamp(64px, 12.97vw, 166px)", lineHeight: 1, tracking: "-0.04em", transform: "lowercase" }),
  pillarWord: Object.freeze({ family: "Outfit", weight: 500, size: "clamp(34px, 3.9vw, 50px)", lineHeight: 0.9, tracking: "normal", transform: "lowercase" }),
  descriptor: Object.freeze({ family: "Outfit", weight: 500, size: "13px", lineHeight: 1.2, tracking: "normal" }),
  workName: Object.freeze({ family: "Outfit", weight: 600, size: "26px", lineHeight: 1, tracking: "normal" }),
  workClient: Object.freeze({ family: "Outfit", weight: 500, size: "13px", lineHeight: 1.2, tracking: "normal" }),
  pillarLead: Object.freeze({ family: "Outfit", weight: 900, size: "13px", lineHeight: 1.2, tracking: "0.1px", color: "rgb(11, 29, 255)" }),
  pillarItem: Object.freeze({ family: "Outfit", weight: 400, size: "13px", lineHeight: 1.2, tracking: "0.1px" }),
  caseTitle: Object.freeze({ family: "Outfit", weight: 400, size: "clamp(48px, 7.81vw, 100px)", lineHeight: 0.94, tracking: "-0.05em" }),
  caseKicker: Object.freeze({ family: "Outfit", weight: 500, size: "13px", lineHeight: 1.1, tracking: "0.1px" }),
  footerStamp: Object.freeze({ family: "Outfit", weight: 900, size: "clamp(120px, 15.6vw, 200px)", lineHeight: 0.9, tracking: "normal", transform: "uppercase" }),
  closing: Object.freeze({ family: "Outfit", weight: 700, size: "clamp(32px, 3.9vw, 50px)", lineHeight: 1, tracking: "-0.02em", transform: "lowercase" }),
});

export const GRID = Object.freeze({
  marginDesktop: 50,
  marginMobile: 24,
  breakpoint: 640,
  barHeight: 64,
  workRowHeight: 418,
});

/* The punctuation, as builders: asterisk heads, space-before-bracket
   numbering, floating parentheticals, broken word rows. */
export const punct = Object.freeze({
  head: (text) => `${text}*`,
  descriptor: (text) => `*${text}`,
  number: (code) => `(${code} )`,
  chip: (code, client) => `(${code})      Client / ${client}`,
});

/* A hero row: words, one of which may carry an inline colon or parenthetical
   mark that gets its own offset and delay (see packages/motion `word`). */
export function heroRow(words) {
  return words.map((word, index) => {
    const mark = /[:()]$/.test(word) ? word.slice(-1) : null;
    return {
      text: mark ? word.slice(0, -1) : word,
      mark,
      index,
      delay: index * 45,
      markDelay: index * 45 + 90,
    };
  });
}

/* Numbered section: lead + items, empty slots kept as design elements. */
export function numberedSection({ code, lead, items = [], slots = 0 }) {
  const list = items.map((item, i) => ({
    code: punct.number(`${code}.${String(i + 1).padStart(2, "0")}`),
    text: item,
  }));
  const empty = Array.from({ length: slots }, (_, i) => ({
    code: punct.number(`${String(Number(code) + 1 + i).padStart(2, "0")}`),
    text: "",
    empty: true,
  }));
  return { lead: punct.number(code), leadText: lead, items: list, empty };
}

/* Case page order, measured: kicker, code chip, client line, paragraph,
   tag chips, media, next link, stamp. */
export const CASE_ORDER = Object.freeze(["kicker", "chip", "client", "paragraph", "tags", "media", "next", "stamp"]);
