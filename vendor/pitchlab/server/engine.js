/**
 * engine.js — Production PPTX generation engine
 * Uses pptxgenjs with professional design patterns.
 * Each slide type has its own layout function.
 */

import PptxGenJS from "pptxgenjs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Design System ───────────────────────────────────────────────────────────

const FONTS = {
  heading: "Trebuchet MS",
  body: "Calibri",
  mono: "Consolas",
};

function buildTheme(data) {
  const accent = data.accentColor || "#22c55e";
  const isDark = data.theme !== "light";

  return {
    bg: isDark ? "0F172A" : "FFFFFF",
    bgAlt: isDark ? "1E293B" : "F8FAFC",
    text: isDark ? "F1F5F9" : "0F172A",
    textMuted: isDark ? "94A3B8" : "64748B",
    accent: accent.replace("#", ""),
    accentLight: isDark ? "1A3A2A" : "F0FDF4",
    border: isDark ? "334155" : "E2E8F0",
    card: isDark ? "1E293B" : "F8FAFC",
    white: "FFFFFF",
    dark: "0F172A",
  };
}

// ─── Slide Builders ──────────────────────────────────────────────────────────

function addCoverSlide(pres, slide, data, theme) {
  const g = data.gradient || ["#0F172A", "#1E293B"];

  // Full bleed dark background
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: "100%", h: "100%",
    fill: { color: theme.bg },
  });

  // Accent bar left
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: 0.08, h: "100%",
    fill: { color: theme.accent },
  });

  // Large decorative circle (top right)
  slide.addShape(pres.ShapeType.ellipse, {
    x: 7.5, y: -1.5, w: 4, h: 4,
    fill: { color: theme.accent, transparency: 88 },
    line: { color: theme.accent, width: 1, transparency: 70 },
  });

  // Small accent circles
  slide.addShape(pres.ShapeType.ellipse, {
    x: 8.8, y: 3.5, w: 1.2, h: 1.2,
    fill: { color: theme.accent, transparency: 80 },
    line: { color: theme.accent, transparency: 100 },
  });

  // Company name
  slide.addText(data.title || "Company", {
    x: 0.7, y: 1.8, w: 7, h: 1.2,
    fontSize: 52,
    bold: true,
    color: theme.white,
    fontFace: FONTS.heading,
    charSpacing: -1,
  });

  // Accent line under name
  slide.addShape(pres.ShapeType.rect, {
    x: 0.7, y: 3.15, w: 1.5, h: 0.06,
    fill: { color: theme.accent },
  });

  // Tagline
  slide.addText(data.subtitle || "", {
    x: 0.7, y: 3.4, w: 7.5, h: 0.6,
    fontSize: 18,
    color: theme.textMuted,
    fontFace: FONTS.body,
    italic: true,
  });

  // Pitch deck label
  slide.addText("PITCH DECK  •  CONFIDENTIAL", {
    x: 0.7, y: 5.0, w: 5, h: 0.3,
    fontSize: 9,
    color: theme.textMuted,
    fontFace: FONTS.mono,
    charSpacing: 3,
  });
}

function addProblemSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "01");

  // Headline
  slide.addText(data.headline, {
    x: 0.6, y: 1.4, w: 5.5, h: 0.7,
    fontSize: 20,
    bold: true,
    color: theme.text,
    fontFace: FONTS.heading,
  });

  // Problem points with custom bullets
  const points = (data.points || []).slice(0, 3);
  points.forEach((point, i) => {
    // Bullet square
    slide.addShape(pres.ShapeType.rect, {
      x: 0.6, y: 2.25 + i * 0.8, w: 0.12, h: 0.12,
      fill: { color: theme.accent },
    });
    slide.addText(point, {
      x: 0.85, y: 2.18 + i * 0.8, w: 5.2, h: 0.35,
      fontSize: 14,
      color: theme.text,
      fontFace: FONTS.body,
    });
  });

  // Stat callout card (right side)
  if (data.stat) {
    slide.addShape(pres.ShapeType.rect, {
      x: 7.0, y: 1.3, w: 2.7, h: 2.0,
      fill: { color: theme.card },
      line: { color: theme.accent, width: 2 },
      rectRadius: 0.1,
    });
    slide.addText(data.stat.value, {
      x: 7.0, y: 1.5, w: 2.7, h: 0.9,
      fontSize: 42,
      bold: true,
      color: theme.accent,
      fontFace: FONTS.heading,
      align: "center",
    });
    slide.addText(data.stat.label, {
      x: 7.0, y: 2.4, w: 2.7, h: 0.6,
      fontSize: 11,
      color: theme.textMuted,
      fontFace: FONTS.body,
      align: "center",
    });
  }
}

function addSolutionSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "02");

  slide.addText(data.headline, {
    x: 0.6, y: 1.4, w: 9.1, h: 0.7,
    fontSize: 20,
    bold: true,
    color: theme.text,
    fontFace: FONTS.heading,
  });

  const points = (data.points || []).slice(0, 3);
  points.forEach((point, i) => {
    // Numbered circle
    slide.addShape(pres.ShapeType.ellipse, {
      x: 0.55, y: 2.2 + i * 0.85, w: 0.35, h: 0.35,
      fill: { color: theme.accent },
    });
    slide.addText(String(i + 1), {
      x: 0.55, y: 2.2 + i * 0.85, w: 0.35, h: 0.35,
      fontSize: 11,
      bold: true,
      color: theme.white,
      align: "center",
      valign: "middle",
      fontFace: FONTS.heading,
    });
    slide.addText(point, {
      x: 1.05, y: 2.22 + i * 0.85, w: 8.5, h: 0.4,
      fontSize: 14,
      color: theme.text,
      fontFace: FONTS.body,
    });
  });

  if (data.differentiator) {
    slide.addShape(pres.ShapeType.rect, {
      x: 0.55, y: 4.6, w: 9.1, h: 0.65,
      fill: { color: theme.accentLight },
      line: { color: theme.accent, width: 1 },
      rectRadius: 0.05,
    });
    slide.addText(`✦  ${data.differentiator}`, {
      x: 0.8, y: 4.65, w: 8.6, h: 0.55,
      fontSize: 13,
      color: theme.accent,
      bold: true,
      fontFace: FONTS.body,
      italic: true,
    });
  }
}

function addMarketSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "03");

  // Three market circles (TAM SAM SOM)
  const markets = [
    { key: "tam", label: data.tam?.label || "TAM", value: data.tam?.value || "$0", x: 1.2, r: 1.5, opacity: 30 },
    { key: "sam", label: data.sam?.label || "SAM", value: data.sam?.value || "$0", x: 3.8, r: 1.1, opacity: 60 },
    { key: "som", label: data.som?.label || "SOM", value: data.som?.value || "$0", x: 5.8, r: 0.7, opacity: 100 },
  ];

  markets.forEach((m) => {
    slide.addShape(pres.ShapeType.ellipse, {
      x: m.x, y: 1.6, w: m.r * 2, h: m.r * 2,
      fill: { color: theme.accent, transparency: 100 - m.opacity },
      line: { color: theme.accent, width: 1 },
    });
    slide.addText(m.value, {
      x: m.x, y: 1.6 + m.r - 0.35, w: m.r * 2, h: 0.55,
      fontSize: m.r > 1.2 ? 22 : m.r > 0.9 ? 18 : 14,
      bold: true,
      color: theme.text,
      fontFace: FONTS.heading,
      align: "center",
    });
    slide.addText(m.label, {
      x: m.x - 0.3, y: 1.6 + m.r * 2 + 0.15, w: m.r * 2 + 0.6, h: 0.4,
      fontSize: 10,
      color: theme.textMuted,
      fontFace: FONTS.body,
      align: "center",
    });
  });

  // CAGR badge
  if (data.cagr) {
    slide.addShape(pres.ShapeType.rect, {
      x: 7.5, y: 1.8, w: 2.1, h: 0.65,
      fill: { color: theme.accent },
      rectRadius: 0.05,
    });
    slide.addText(data.cagr, {
      x: 7.5, y: 1.85, w: 2.1, h: 0.55,
      fontSize: 12,
      bold: true,
      color: theme.white,
      fontFace: FONTS.heading,
      align: "center",
    });
  }
}

function addProductSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "04");

  slide.addText(data.headline, {
    x: 0.6, y: 1.4, w: 9.1, h: 0.5,
    fontSize: 18,
    bold: true,
    color: theme.text,
    fontFace: FONTS.heading,
  });

  const steps = (data.steps || []).slice(0, 3);
  const cardW = 2.7;
  steps.forEach((step, i) => {
    const cx = 0.55 + i * (cardW + 0.25);

    // Card background
    slide.addShape(pres.ShapeType.rect, {
      x: cx, y: 2.0, w: cardW, h: 2.8,
      fill: { color: theme.card },
      line: { color: theme.border, width: 1 },
      rectRadius: 0.08,
    });

    // Step number
    slide.addShape(pres.ShapeType.ellipse, {
      x: cx + 0.1, y: 2.1, w: 0.55, h: 0.55,
      fill: { color: theme.accent },
    });
    slide.addText(step.step, {
      x: cx + 0.1, y: 2.1, w: 0.55, h: 0.55,
      fontSize: 16,
      bold: true,
      color: theme.white,
      align: "center",
      valign: "middle",
      fontFace: FONTS.heading,
    });

    slide.addText(step.title, {
      x: cx + 0.15, y: 2.8, w: cardW - 0.3, h: 0.45,
      fontSize: 15,
      bold: true,
      color: theme.text,
      fontFace: FONTS.heading,
    });
    slide.addText(step.desc, {
      x: cx + 0.15, y: 3.3, w: cardW - 0.3, h: 1.3,
      fontSize: 12,
      color: theme.textMuted,
      fontFace: FONTS.body,
    });

    // Arrow between cards
    if (i < steps.length - 1) {
      slide.addText("→", {
        x: cx + cardW + 0.02, y: 3.15, w: 0.25, h: 0.4,
        fontSize: 16,
        color: theme.accent,
        align: "center",
        fontFace: FONTS.mono,
      });
    }
  });
}

function addBusinessModelSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "05");

  slide.addText(data.headline, {
    x: 0.6, y: 1.4, w: 9.1, h: 0.5,
    fontSize: 18,
    bold: true,
    color: theme.text,
    fontFace: FONTS.heading,
  });

  const streams = (data.streams || []).slice(0, 3);
  streams.forEach((stream, i) => {
    const y = 2.1 + i * 1.35;

    slide.addShape(pres.ShapeType.rect, {
      x: 0.55, y, w: 9.1, h: 1.1,
      fill: { color: theme.card },
      line: { color: theme.border, width: 1 },
      rectRadius: 0.06,
    });
    // Left accent
    slide.addShape(pres.ShapeType.rect, {
      x: 0.55, y, w: 0.06, h: 1.1,
      fill: { color: theme.accent },
    });

    slide.addText(stream.name, {
      x: 0.85, y: y + 0.1, w: 5.5, h: 0.38,
      fontSize: 15,
      bold: true,
      color: theme.text,
      fontFace: FONTS.heading,
    });
    slide.addText(stream.desc, {
      x: 0.85, y: y + 0.52, w: 6, h: 0.38,
      fontSize: 12,
      color: theme.textMuted,
      fontFace: FONTS.body,
    });

    if (stream.margin) {
      slide.addShape(pres.ShapeType.rect, {
        x: 8.3, y: y + 0.22, w: 1.1, h: 0.65,
        fill: { color: theme.accentLight },
        line: { color: theme.accent, width: 1 },
        rectRadius: 0.05,
      });
      slide.addText(stream.margin, {
        x: 8.3, y: y + 0.22, w: 1.1, h: 0.35,
        fontSize: 16,
        bold: true,
        color: theme.accent,
        fontFace: FONTS.heading,
        align: "center",
        valign: "middle",
      });
      slide.addText("margin", {
        x: 8.3, y: y + 0.55, w: 1.1, h: 0.3,
        fontSize: 9,
        color: theme.textMuted,
        fontFace: FONTS.body,
        align: "center",
      });
    }
  });
}

function addTractionSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "06");

  slide.addText(data.headline, {
    x: 0.6, y: 1.4, w: 9.1, h: 0.5,
    fontSize: 18,
    bold: true,
    color: theme.text,
    fontFace: FONTS.heading,
  });

  const metrics = (data.metrics || []).slice(0, 4);
  const cardW = 2.1;
  metrics.forEach((m, i) => {
    const cx = 0.55 + i * (cardW + 0.27);

    slide.addShape(pres.ShapeType.rect, {
      x: cx, y: 2.1, w: cardW, h: 2.3,
      fill: { color: theme.card },
      line: { color: theme.accent, width: 2 },
      rectRadius: 0.08,
    });

    slide.addText(m.value, {
      x: cx, y: 2.4, w: cardW, h: 0.9,
      fontSize: 36,
      bold: true,
      color: theme.accent,
      fontFace: FONTS.heading,
      align: "center",
    });

    slide.addShape(pres.ShapeType.rect, {
      x: cx + 0.6, y: 3.35, w: cardW - 1.2, h: 0.04,
      fill: { color: theme.border },
    });

    slide.addText(m.label, {
      x: cx + 0.05, y: 3.5, w: cardW - 0.1, h: 0.6,
      fontSize: 11,
      color: theme.textMuted,
      fontFace: FONTS.body,
      align: "center",
    });
  });
}

function addTeamSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "07");

  const members = (data.members || []).slice(0, 3);
  const cardW = members.length <= 2 ? 3.8 : 2.8;
  const startX = members.length <= 2 ? 1.2 : 0.55;

  members.forEach((member, i) => {
    const cx = startX + i * (cardW + 0.3);

    slide.addShape(pres.ShapeType.rect, {
      x: cx, y: 1.5, w: cardW, h: 3.2,
      fill: { color: theme.card },
      line: { color: theme.border, width: 1 },
      rectRadius: 0.1,
    });

    // Avatar circle
    slide.addShape(pres.ShapeType.ellipse, {
      x: cx + cardW / 2 - 0.55, y: 1.7, w: 1.1, h: 1.1,
      fill: { color: theme.accent, transparency: 20 },
      line: { color: theme.accent, width: 2 },
    });

    // Initials
    const initials = member.name.split(" ").map(n => n[0]).join("").slice(0, 2);
    slide.addText(initials, {
      x: cx + cardW / 2 - 0.55, y: 1.7, w: 1.1, h: 1.1,
      fontSize: 24,
      bold: true,
      color: theme.accent,
      fontFace: FONTS.heading,
      align: "center",
      valign: "middle",
    });

    slide.addText(member.name, {
      x: cx + 0.15, y: 2.95, w: cardW - 0.3, h: 0.45,
      fontSize: 15,
      bold: true,
      color: theme.text,
      fontFace: FONTS.heading,
      align: "center",
    });

    slide.addText(member.role, {
      x: cx + 0.15, y: 3.4, w: cardW - 0.3, h: 0.35,
      fontSize: 11,
      color: theme.accent,
      fontFace: FONTS.body,
      align: "center",
      bold: true,
    });

    slide.addText(member.background, {
      x: cx + 0.15, y: 3.85, w: cardW - 0.3, h: 0.6,
      fontSize: 11,
      color: theme.textMuted,
      fontFace: FONTS.body,
      align: "center",
      italic: true,
    });
  });
}

function addAskSlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, "08");

  // Amount + round
  slide.addText(data.amount || "$0", {
    x: 0.6, y: 1.3, w: 4, h: 1.1,
    fontSize: 58,
    bold: true,
    color: theme.accent,
    fontFace: FONTS.heading,
  });
  slide.addText(`${data.round || "Seed"} Round`, {
    x: 0.6, y: 2.4, w: 4, h: 0.4,
    fontSize: 16,
    color: theme.textMuted,
    fontFace: FONTS.body,
    bold: true,
  });

  // Use of funds bars
  const use = (data.use || []).slice(0, 4);
  slide.addText("USE OF FUNDS", {
    x: 5.2, y: 1.35, w: 4.5, h: 0.3,
    fontSize: 9,
    color: theme.textMuted,
    fontFace: FONTS.mono,
    charSpacing: 2,
  });

  use.forEach((u, i) => {
    const y = 1.8 + i * 0.82;
    const barW = 4.4 * (u.percent / 100);

    slide.addText(u.area, {
      x: 5.2, y, w: 3, h: 0.28,
      fontSize: 12,
      color: theme.text,
      fontFace: FONTS.body,
    });
    slide.addText(`${u.percent}%`, {
      x: 9.0, y, w: 0.6, h: 0.28,
      fontSize: 12,
      bold: true,
      color: theme.accent,
      fontFace: FONTS.heading,
      align: "right",
    });
    // Track
    slide.addShape(pres.ShapeType.rect, {
      x: 5.2, y: y + 0.32, w: 4.4, h: 0.2,
      fill: { color: theme.border },
      rectRadius: 0.05,
    });
    // Fill
    slide.addShape(pres.ShapeType.rect, {
      x: 5.2, y: y + 0.32, w: Math.max(0.1, barW), h: 0.2,
      fill: { color: theme.accent },
      rectRadius: 0.05,
    });
  });

  // Milestone
  if (data.milestone) {
    slide.addShape(pres.ShapeType.rect, {
      x: 0.55, y: 4.55, w: 9.1, h: 0.65,
      fill: { color: theme.accentLight },
      line: { color: theme.accent, width: 1 },
      rectRadius: 0.06,
    });
    slide.addText(`◎  Milestone: ${data.milestone}`, {
      x: 0.8, y: 4.62, w: 8.6, h: 0.5,
      fontSize: 13,
      color: theme.accent,
      fontFace: FONTS.body,
      bold: true,
    });
  }
}

function addVisionSlide(pres, slide, data, theme) {
  // Dark, full-bleed closing slide
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: "100%", h: "100%",
    fill: { color: theme.bg },
  });

  // Accent bar left
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: 0.08, h: "100%",
    fill: { color: theme.accent },
  });

  // Large decorative circle
  slide.addShape(pres.ShapeType.ellipse, {
    x: -0.5, y: 2.5, w: 5, h: 5,
    fill: { color: theme.accent, transparency: 92 },
    line: { color: theme.accent, transparency: 100 },
  });

  slide.addText(data.title, {
    x: 0.7, y: 0.8, w: 9, h: 0.5,
    fontSize: 12,
    color: theme.accent,
    fontFace: FONTS.mono,
    charSpacing: 3,
    bold: true,
  });

  slide.addText(data.headline, {
    x: 0.7, y: 1.5, w: 9.0, h: 0.9,
    fontSize: 36,
    bold: true,
    color: theme.white,
    fontFace: FONTS.heading,
  });

  if (data.statement) {
    slide.addText(data.statement, {
      x: 0.7, y: 2.6, w: 7.5, h: 1.5,
      fontSize: 16,
      color: theme.textMuted,
      fontFace: FONTS.body,
      italic: true,
    });
  }

  if (data.cta) {
    slide.addShape(pres.ShapeType.rect, {
      x: 0.7, y: 4.35, w: 3.5, h: 0.7,
      fill: { color: theme.accent },
      rectRadius: 0.06,
    });
    slide.addText(data.cta, {
      x: 0.7, y: 4.35, w: 3.5, h: 0.7,
      fontSize: 14,
      bold: true,
      color: theme.white,
      fontFace: FONTS.heading,
      align: "center",
      valign: "middle",
    });
  }

  // Slide number
  slide.addText("FIN", {
    x: 8.5, y: 5.0, w: 1.2, h: 0.3,
    fontSize: 9,
    color: theme.textMuted,
    fontFace: FONTS.mono,
    charSpacing: 2,
    align: "right",
  });
}

// ─── Shared Slide Base ───────────────────────────────────────────────────────

function addSlideBase(pres, slide, theme, title, number) {
  // Background
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: "100%", h: "100%",
    fill: { color: theme.bg },
  });

  // Top accent line
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: "100%", h: 0.06,
    fill: { color: theme.accent },
  });

  // Slide number (top right)
  slide.addText(`${number}`, {
    x: 8.8, y: 0.15, w: 0.8, h: 0.5,
    fontSize: 11,
    color: theme.accent,
    fontFace: FONTS.mono,
    align: "right",
    bold: true,
  });

  // Slide title
  slide.addText(title || "", {
    x: 0.6, y: 0.2, w: 7.5, h: 0.8,
    fontSize: 28,
    bold: true,
    color: theme.text,
    fontFace: FONTS.heading,
  });

  // Bottom divider
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 5.4, w: "100%", h: 0.04,
    fill: { color: theme.border },
  });

  // Footer
  slide.addText("CONFIDENTIAL — DO NOT DISTRIBUTE", {
    x: 0.5, y: 5.45, w: 5, h: 0.25,
    fontSize: 7,
    color: theme.textMuted,
    fontFace: FONTS.mono,
    charSpacing: 1,
  });
}

// ─── Route Map ───────────────────────────────────────────────────────────────

const SLIDE_BUILDERS = {
  cover: addCoverSlide,
  problem: addProblemSlide,
  solution: addSolutionSlide,
  market: addMarketSlide,
  product: addProductSlide,
  businessModel: addBusinessModelSlide,
  traction: addTractionSlide,
  team: addTeamSlide,
  ask: addAskSlide,
  vision: addVisionSlide,
};

// ─── Main Export ─────────────────────────────────────────────────────────────

export default async function generateDeck(data) {
  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_16x9";
  pres.author = "DeckForge";
  pres.company = data.companyName || "DeckForge";
  pres.subject = "Pitch Deck";
  pres.title = `${data.companyName || "Company"} — Pitch Deck`;

  const theme = buildTheme(data);

  (data.slides || []).forEach((slideData) => {
    const slide = pres.addSlide();
    const builder = SLIDE_BUILDERS[slideData.type];
    if (builder) {
      builder(pres, slide, slideData, theme);
    } else {
      // Generic fallback slide
      addSlideBase(pres, slide, theme, slideData.title || "Slide", "—");
    }
  });

  const fileName = `deck-${Date.now()}.pptx`;
  const filePath = path.join(__dirname, "output", fileName);
  await pres.writeFile({ fileName: filePath });

  return { filePath, fileName };
}
