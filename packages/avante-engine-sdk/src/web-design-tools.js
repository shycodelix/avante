/* ---------------------------------------------------------------------------
   Web design and creative-tool site tools for Shy's site, the Desktop OS and
   Ava's design and artifact tools.

   Independent Avante code; no vendor file is copied here. Seven sites with an
   official permissive repository stay whole under vendor/<id>. Eleven sites
   with no free/open-source code are recorded as idea-only design notes. The
   controls are original: dial/knob maths, a small ASCII studio, animated
   background presets, a 24px icon grid and slide patterns.

   Motion policy: motion stays on everywhere. No reduced-motion media query and
   no off switch are emitted.
   --------------------------------------------------------------------------- */

export const MOTION_POLICY = "Motion stays on everywhere; no reduced-motion media query and no off switch.";
export const NO_CODE_COMMIT = "0".repeat(40);

export const DESIGN_SITES = Object.freeze([
  Object.freeze({ id: "ascii-magic", link: 92, site: "ascii-magic.com/ascii", url: "https://www.ascii-magic.com/ascii", status: "vendored", licence: "MIT", repo: "kailashsr38/ascii-magic-art", commit: "b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1", partId: "ascii-magic-art", idea: "Animated ASCII pieces, look ramps and a terminal player; editor and Pro modes stay out." }),
  Object.freeze({ id: "backgrounds-supply", link: 93, site: "backgrounds.supply/tools/animated", url: "https://backgrounds.supply/tools/animated-background", status: "idea-only", licence: "NOASSERTION", repo: "backgrounds.supply/tools/animated-background", commit: NO_CODE_COMMIT, partId: null, idea: "Preset-based animated background picker with copyable HTML/script/React embed panel and saved, shuffle and inspire controls." }),
  Object.freeze({ id: "whirrls", link: 94, site: "whirrls.com", url: "https://www.whirrls.com/", status: "idea-only", licence: "NOASSERTION", repo: "whirrls.com", commit: NO_CODE_COMMIT, partId: null, idea: "Long auto-scrolling wordmark marquee and sticker grid for a playful editorial section; the paid illustration pack is not copied." }),
  Object.freeze({ id: "profiles-gallery", link: 95, site: "profiles.gallery", url: "https://profiles.gallery/", status: "idea-only", licence: "NOASSERTION", repo: "profiles.gallery", commit: NO_CODE_COMMIT, partId: null, idea: "Gallery view modes (compact, names, saved), sort and shuffle, density and light/dark toggles, logo/banner copy and a sponsor slot." }),
  Object.freeze({ id: "designbookmark", link: 96, site: "designbookmark.com", url: "https://designbookmark.com/", status: "idea-only", licence: "NOASSERTION", repo: "designbookmark.com", commit: NO_CODE_COMMIT, partId: null, idea: "Free/Freemium/Paid filter chips and motion component cards with prompt and code previews; no component code is copied." }),
  Object.freeze({ id: "neaticons", link: 97, site: "neaticons.com", url: "https://neaticons.com/", status: "idea-only", licence: "NOASSERTION", repo: "neaticons.com", commit: NO_CODE_COMMIT, partId: null, idea: "One 24px icon grid with style switcher and one-click SVG copy; the paid icons are not copied." }),
  Object.freeze({ id: "shotreel", link: 98, site: "shotreel.app", url: "https://shotreel.app/", status: "idea-only", licence: "NOASSERTION", repo: "shotreel.app", commit: NO_CODE_COMMIT, partId: null, idea: "Template-first motion with seamless loops, fixed aspect presets (16:9, 4:3, 1:1, 4:5, 3:4, 9:16), loop length and fps pickers." }),
  Object.freeze({ id: "refero", link: 99, site: "refero.design", url: "https://refero.design/", status: "vendored", licence: "MIT", repo: "referodesign/refero_skill", commit: "89174b88275f271584e65c6ee121252de818e5a8", partId: "refero-skill", idea: "Research-first design methodology and references; the paid screen library and MCP stay out." }),
  Object.freeze({ id: "vibrant", link: 100, site: "vibrant.design", url: "https://vibrant.design/", status: "vendored", licence: "MIT", repo: "aceternity/vibrant-plugin", commit: "50b78da6c4b901f02e4ced165dd889cbbe9a1b4a", partId: "vibrant-plugin", idea: "Section-based inspiration taxonomy and design/build notes for agent handoff; gallery content stays out." }),
  Object.freeze({ id: "inspicado", link: 101, site: "inspicado.com", url: "https://inspicado.com/", status: "vendored", licence: "MIT", repo: "inspicado/skills", commit: "5349506e7fae2178a90ee6159a7d957cc962a792", partId: "inspicado-skills", idea: "Read-only design research skill and URL-addressable pattern pages; the hosted MCP is not called." }),
  Object.freeze({ id: "readymag", link: 102, site: "readymag.com", url: "https://readymag.com/", status: "idea-only", licence: "NOASSERTION", repo: "readymag/readymag.github.io", commit: "4b34ae173f3d74c2392edbd580231c8201f5d462", partId: null, idea: "Free-form canvas with separate desktop/tablet/mobile layouts, customizable grids, scroll effects and a template gallery; public org repo has no licence file." }),
  Object.freeze({ id: "sceneries", link: 103, site: "sceneries.ai", url: "https://www.sceneries.ai/", status: "idea-only", licence: "NOASSERTION", repo: "sceneries.ai", commit: NO_CODE_COMMIT, partId: null, idea: "Search by hex colour, mood and model; palette copy-all; prompt shown beside the generated image; licence badges." }),
  Object.freeze({ id: "premotio", link: 104, site: "premotio.com", url: "https://premotio.com/", status: "idea-only", licence: "NOASSERTION", repo: "premotio.com", commit: NO_CODE_COMMIT, partId: null, idea: "Scroll-to-open editor, guest local mode, preset hover preview, aspect ratio/fps pickers and export format matrix." }),
  Object.freeze({ id: "dotforge", link: 105, site: "dotforge.vercel.app", url: "https://dotforge.vercel.app/", status: "idea-only", licence: "NOASSERTION", repo: "dotforge.vercel.app", commit: NO_CODE_COMMIT, partId: null, idea: "Collapsible control groups, defaults reset, Inspire randomise, saved presets, embed HTML export and dither pattern selector." }),
  Object.freeze({ id: "toolcraft", link: 106, site: "toolcraft.sh", url: "https://toolcraft.sh/", status: "vendored", licence: "MIT", repo: "pixel-point/toolcraft", commit: "1c9e240c3487d9d8f70765d785f85b473235fb92", partId: "toolcraft", idea: "Starter kit with canvas, toolbars, layers, timeline, pickers and export workflows; used as a whole part, not copied." }),
  Object.freeze({ id: "dialkit", link: 107, site: "dialkit.dev", url: "https://dialkit.dev/", status: "vendored", licence: "MIT", repo: "joshpuckett/dialkit", commit: "cb3eddeca28f1116dafeec4dab97700f37f13d07", partId: "dialkit", idea: "Dev-only control panel: sliders, toggles, XY pads, spring/easing editors and timeline; independent dial controls here." }),
  Object.freeze({ id: "slidshift", link: 108, site: "slidshift.com", url: "https://slidshift.com/", status: "idea-only", licence: "NOASSERTION", repo: "slidshift.com", commit: NO_CODE_COMMIT, partId: null, idea: "Clipboard-first copy slide flow, 45-category slide gallery and read-only MCP tool shape (search_slides, get_slide, fill_slide, search_decks, get_deck)." }),
  Object.freeze({ id: "ideogram", link: 109, site: "ideogram.ai", url: "https://ideogram.ai/", status: "vendored", licence: "Apache-2.0", repo: "ideogram-oss/ideogram4", commit: "990fe1c4e950bb9e9dc90e01c0ad98ba434f83c2", partId: "ideogram4", idea: "Apache-2.0 inference code and prompting/layout docs; non-commercial weights are not in the repo and are not used." }),
]);

export const WEB_DESIGN_PART_IDS = Object.freeze(["ascii-magic-art", "refero-skill", "vibrant-plugin", "inspicado-skills", "toolcraft", "dialkit", "ideogram4"]);

export const WEB_DESIGN_PARTS = Object.freeze([
  Object.freeze({ id: "ascii-magic-art", name: "ASCII Magic Art", repo: "kailashsr38/ascii-magic-art", commit: "b324cb0c60b38cadbf02659b1d3d9d6af2d0a4e1", folder: "vendor/ascii-magic-art", licence: "MIT", keyEnvs: Object.freeze([]), capabilities: Object.freeze(["ascii-studio", "ascii-pieces", "look-ramps", "terminal-player", "web-component"]), summary: "MIT ASCII art pieces, look ramps, terminal player and <ascii-art> web component." }),
  Object.freeze({ id: "refero-skill", name: "Refero Skill", repo: "referodesign/refero_skill", commit: "89174b88275f271584e65c6ee121252de818e5a8", folder: "vendor/refero-skill", licence: "MIT", keyEnvs: Object.freeze([]), capabilities: Object.freeze(["design-research", "ui-references", "agent-skill"]), summary: "Research-first design skill and references for AI agents; no paid screen library or MCP is used." }),
  Object.freeze({ id: "vibrant-plugin", name: "Vibrant Plugin", repo: "aceternity/vibrant-plugin", commit: "50b78da6c4b901f02e4ced165dd889cbbe9a1b4a", folder: "vendor/vibrant-plugin", licence: "MIT", keyEnvs: Object.freeze([]), capabilities: Object.freeze(["design-inspiration", "section-patterns", "build-notes", "agent-plugin"]), summary: "Plugin and skills for section design inspiration and build notes; gallery content is not copied." }),
  Object.freeze({ id: "inspicado-skills", name: "Inspicado Skills", repo: "inspicado/skills", commit: "5349506e7fae2178a90ee6159a7d957cc962a792", folder: "vendor/inspicado-skills", licence: "MIT", keyEnvs: Object.freeze([]), capabilities: Object.freeze(["design-research", "product-patterns", "read-only-mcp-docs"]), summary: "Product design research skill and MCP references; no account or hosted call is needed." }),
  Object.freeze({ id: "toolcraft", name: "Toolcraft", repo: "pixel-point/toolcraft", commit: "1c9e240c3487d9d8f70765d785f85b473235fb92", folder: "vendor/toolcraft", licence: "MIT", keyEnvs: Object.freeze([]), capabilities: Object.freeze(["design-tools", "canvas", "toolbar", "layers", "timeline", "export"]), summary: "Open-source starter kit and UI library for custom design apps; whole tree, build skipped here." }),
  Object.freeze({ id: "dialkit", name: "DialKit", repo: "joshpuckett/dialkit", commit: "cb3eddeca28f1116dafeec4dab97700f37f13d07", folder: "vendor/dialkit", licence: "MIT", keyEnvs: Object.freeze([]), capabilities: Object.freeze(["dial", "knob", "slider", "spring", "easing", "timeline"]), summary: "Live knob, slider, spring and timeline control panel; independent Avante dial code only." }),
  Object.freeze({ id: "ideogram4", name: "Ideogram 4", repo: "ideogram-oss/ideogram4", commit: "990fe1c4e950bb9e9dc90e01c0ad98ba434f83c2", folder: "vendor/ideogram4", licence: "Apache-2.0", keyEnvs: Object.freeze([]), capabilities: Object.freeze(["text-to-image", "text-rendering", "layout-controls", "prompting-docs"]), summary: "Apache-2.0 inference code and prompting docs; non-commercial weights are not shipped or used." }),
]);

export const DESIGN_CONTROLS = Object.freeze(["dial", "ascii", "background", "icons", "slides"]);

function clean(value) {
  try {
    return typeof value === "string" && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function finite(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

export function designSite(siteId) {
  return DESIGN_SITES.find((site) => site.id === siteId || site.site === siteId) || null;
}

export function designNotes() {
  return DESIGN_SITES.filter((site) => site.status === "idea-only").map((site) => ({ id: site.id, site: site.site, licence: site.licence, idea: site.idea }));
}

export function designSiteLine(siteId) {
  const site = designSite(siteId);
  if (!site) return `${String(siteId)}: unknown design site`;
  if (site.status === "vendored") return `${site.id}: vendored ${site.repo}@${site.commit.slice(0, 12)} (${site.licence}); local and free`;
  return `${site.id}: idea only, no code; ${site.idea}`.replace(/\s+/g, " ");
}

/** One plain line for a part; all web-design parts need no key. Never throws. */
export function webDesignPartLine(partId) {
  const part = WEB_DESIGN_PARTS.find((item) => item.id === partId);
  if (!part) return `${String(partId)}: unknown web design part`;
  return `${part.id}: ready; no key needed`;
}

export function webDesignPartStatus() {
  return WEB_DESIGN_PARTS.map((part) => ({
    id: part.id,
    loaded: true,
    ready: true,
    keyNeeded: false,
    keyPresent: false,
    line: webDesignPartLine(part.id),
  }));
}

export function webDesignStatusLines() {
  return webDesignPartStatus().map((item) => item.line);
}

/* --- Dial / knob controls (independent maths) ----------------------------- */

export function dialAngle(value, { min = 0, max = 100 } = {}) {
  if (!finite(min) || !finite(max) || min >= max) throw new Error("dial needs min < max");
  const v = finite(value) ? Math.min(max, Math.max(min, value)) : min;
  return round2(-135 + ((v - min) / (max - min)) * 270);
}

function snapDial(value, min, max, step) {
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = min + Math.round((clamped - min) / step) * step;
  return round2(Math.min(max, Math.max(min, snapped)));
}

export function dialErrors(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) return ["dial config must be an object"];
  const faults = [];
  const min = config.min ?? 0;
  const max = config.max ?? 100;
  const step = config.step ?? 1;
  if (!finite(config.value)) faults.push("dial value must be a number");
  if (!finite(min) || !finite(max) || min >= max) faults.push("dial needs min < max");
  if (!finite(step) || step <= 0) faults.push("dial step must be positive");
  return faults;
}

export function normalizeDial(config = {}) {
  const faults = dialErrors(config);
  if (faults.length) throw new Error(faults.join("; "));
  const min = config.min ?? 0;
  const max = config.max ?? 100;
  const step = config.step ?? 1;
  const value = snapDial(config.value, min, max, step);
  return {
    id: clean(config.id) || "dial",
    label: clean(config.label) || "Dial",
    unit: clean(config.unit) || "",
    min,
    max,
    step,
    value,
    angle: dialAngle(value, { min, max }),
  };
}

export function dialStep(value, config = {}, direction = 1) {
  const faults = dialErrors({ ...config, value: finite(value) ? value : 0 });
  if (faults.length) throw new Error(faults.join("; "));
  if (!finite(value)) throw new Error("dial value must be a number");
  if (direction !== 1 && direction !== -1) throw new Error("dial step direction must be 1 or -1");
  const min = config.min ?? 0;
  const max = config.max ?? 100;
  const step = config.step ?? 1;
  return snapDial(snapDial(value, min, max, step) + direction * step, min, max, step);
}

export function dialFromPointer({ x, y, cx = 0, cy = 0, config = {} } = {}) {
  for (const [name, point] of Object.entries({ x, y, cx, cy })) {
    if (!finite(point)) throw new Error(`dial pointer ${name} must be a number`);
  }
  const min = config.min ?? 0;
  const max = config.max ?? 100;
  const step = config.step ?? 1;
  if (!finite(min) || !finite(max) || min >= max) throw new Error("dial needs min < max");
  if (!finite(step) || step <= 0) throw new Error("dial step must be positive");
  let angle = (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
  if (angle > 180) angle -= 360;
  const clamped = Math.min(135, Math.max(-135, angle));
  const value = min + ((clamped + 135) / 270) * (max - min);
  return snapDial(value, min, max, step);
}

/* --- ASCII studio (independent 3x5 font) ---------------------------------- */

const ASCII_FONT = Object.freeze({
  A: ["010", "101", "111", "101", "101"], B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"], D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"], F: ["111", "100", "110", "100", "100"],
  G: ["011", "100", "101", "101", "011"], H: ["101", "101", "111", "101", "101"],
  I: ["111", "010", "010", "010", "111"], J: ["001", "001", "001", "101", "010"],
  K: ["101", "101", "110", "101", "101"], L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"], N: ["101", "111", "111", "111", "101"],
  O: ["010", "101", "101", "101", "010"], P: ["110", "101", "110", "100", "100"],
  Q: ["010", "101", "101", "111", "011"], R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"], T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "111"], V: ["101", "101", "101", "101", "010"],
  W: ["101", "101", "111", "111", "101"], X: ["101", "101", "010", "101", "101"],
  Y: ["101", "101", "010", "010", "010"], Z: ["111", "001", "010", "100", "111"],
  0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "010"],
  2: ["111", "001", "111", "100", "111"], 3: ["111", "001", "011", "001", "111"],
  4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"], 9: ["111", "101", "111", "001", "111"],
  " ": ["000", "000", "000", "000", "000"], "!": ["010", "010", "010", "000", "010"],
  "?": ["111", "001", "010", "000", "010"], ".": ["000", "000", "000", "000", "010"],
  "-": ["000", "000", "111", "000", "000"], ":": ["000", "010", "000", "010", "000"],
});

export function textToAscii(text, { ramp = " .:-=+*#%@", invert = false, maxChars = 40 } = {}) {
  if (typeof text !== "string") throw new Error("text must be a string");
  if (typeof ramp !== "string" || ramp.length < 2 || /[\r\n]/.test(ramp)) throw new Error("ramp must be at least two characters on one line");
  if (!Number.isInteger(maxChars) || maxChars < 1 || maxChars > 80) throw new Error("maxChars must be an integer from 1 to 80");
  const chars = [...text.trim().toUpperCase()];
  if (chars.length === 0) throw new Error("text is required");
  if (chars.length > maxChars) throw new Error(`text must be ${maxChars} characters or fewer`);
  const rows = ["", "", "", "", ""];
  for (const char of chars) {
    const glyph = ASCII_FONT[char] || ASCII_FONT["?"];
    for (let row = 0; row < 5; row += 1) {
      let segment = "";
      for (const bit of glyph[row]) {
        const on = bit === "1";
        const useOn = invert ? !on : on;
        segment += useOn ? ramp[ramp.length - 1] : ramp[0];
      }
      rows[row] += `${rows[row] ? " " : ""}${segment}`;
    }
  }
  return rows.join("\n");
}

export function asciiStudioHtml(text, options = {}) {
  return `<pre class="wd-ascii" aria-label="ASCII art">${escapeHtml(textToAscii(text, options))}</pre>`;
}

/* --- Animated background presets (motion always on) ----------------------- */

export const ANIMATED_BACKGROUNDS = Object.freeze([
  Object.freeze({ id: "aurora-orange", name: "Aurora Orange", duration: 14 }),
  Object.freeze({ id: "grid-drift", name: "Grid Drift", duration: 10 }),
  Object.freeze({ id: "halftone-sweep", name: "Halftone Sweep", duration: 12 }),
  Object.freeze({ id: "orange-scan", name: "Orange Scan", duration: 8 }),
]);

const BACKGROUND_CSS = {
  "aurora-orange": ".wd-bg-aurora-orange{background:radial-gradient(circle at 20% 20%,#ff5a00 0,transparent 45%),radial-gradient(circle at 80% 70%,#ffffff 0,transparent 35%),#0b0b0b;background-size:180% 180%;animation:wd-aurora DURATION ease-in-out infinite alternate}@keyframes wd-aurora{0%{background-position:0% 0%}100%{background-position:100% 100%}}",
  "grid-drift": ".wd-bg-grid-drift{background-color:#0b0b0b;background-image:linear-gradient(#ff5a00 1px,transparent 1px),linear-gradient(90deg,#ffffff 1px,transparent 1px);background-size:48px 48px;animation:wd-grid DURATION linear infinite}@keyframes wd-grid{0%{background-position:0 0}100%{background-position:48px 48px}}",
  "halftone-sweep": ".wd-bg-halftone-sweep{background-color:#ffffff;background-image:radial-gradient(#ff5a00 1.6px,transparent 1.7px),radial-gradient(#0b0b0b 1.2px,transparent 1.3px);background-size:22px 22px,44px 44px;animation:wd-halftone DURATION linear infinite}@keyframes wd-halftone{0%{background-position:0 0,0 0}100%{background-position:22px 44px,44px 22px}}",
  "orange-scan": ".wd-bg-orange-scan{background:linear-gradient(110deg,#0b0b0b 0%,#0b0b0b 35%,#ff5a00 50%,#ffffff 55%,#ff5a00 60%,#0b0b0b 75%,#0b0b0b 100%);background-size:300% 100%;animation:wd-scan DURATION linear infinite}@keyframes wd-scan{0%{background-position:100% 0}100%{background-position:0 0}}",
};

export function animatedBackgroundCss(id, { duration = null } = {}) {
  const preset = ANIMATED_BACKGROUNDS.find((item) => item.id === id);
  if (!preset) throw new Error("unknown animated background");
  const seconds = duration ?? preset.duration;
  if (!finite(seconds) || seconds < 2 || seconds > 120) throw new Error("background duration must be a number from 2 to 120");
  return BACKGROUND_CSS[id].replaceAll("DURATION", `${seconds}s`);
}

export function animatedBackgroundHtml(id) {
  const css = animatedBackgroundCss(id);
  return `<style>${css}</style><div class="wd-bg-${escapeHtml(id)}" role="img" aria-label="${escapeHtml(id)} animated background"></div>`;
}

/* --- 24px icon grid (own geometry, 8 icons) ------------------------------- */

export const ICON_SET = Object.freeze([
  Object.freeze({ id: "spark", name: "Spark", body: '<path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/>' }),
  Object.freeze({ id: "dial", name: "Dial", body: '<circle cx="12" cy="12" r="8"/><path d="M12 12l4-4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>' }),
  Object.freeze({ id: "slide", name: "Slide", body: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h6M7 11h10"/>' }),
  Object.freeze({ id: "grid", name: "Grid", body: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' }),
  Object.freeze({ id: "wave", name: "Wave", body: '<path d="M2 12c3-7 5 7 8 0s5-7 8 0 4 7 4 7"/>' }),
  Object.freeze({ id: "play", name: "Play", body: '<path d="M8 5l11 7-11 7z"/>' }),
  Object.freeze({ id: "stack", name: "Stack", body: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>' }),
  Object.freeze({ id: "eye", name: "Eye", body: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>' }),
]);

export function iconSvg(id, { size = 24, title = "" } = {}) {
  const icon = ICON_SET.find((item) => item.id === id);
  if (!icon) throw new Error("unknown icon");
  if (!Number.isInteger(size) || size < 16 || size > 96) throw new Error("icon size must be an integer from 16 to 96");
  const label = clean(title);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${label ? ` role="img" aria-label="${escapeHtml(label)}"` : ' aria-hidden="true"'}>${icon.body}</svg>`;
}

export function iconGridHtml({ selected = "spark" } = {}) {
  const active = ICON_SET.some((icon) => icon.id === selected) ? selected : "spark";
  return `<div class="wd-icon-grid" role="list" aria-label="Icon set">${ICON_SET.map((icon) => `<button type="button" class="wd-icon${icon.id === active ? " is-active" : ""}" data-icon="${icon.id}" role="listitem" aria-pressed="${icon.id === active}">${iconSvg(icon.id, { title: icon.name })}<span>${escapeHtml(icon.name)}</span></button>`).join("")}</div>`;
}

/* --- Slide patterns (motion always on) ------------------------------------ */

export const SLIDE_PATTERNS = Object.freeze([
  Object.freeze({ id: "cover", name: "Cover", slots: Object.freeze(["kicker", "title", "subtitle", "meta"]), columns: 1 }),
  Object.freeze({ id: "split-proof", name: "Split proof", slots: Object.freeze(["title", "proof", "posts"]), columns: 2 }),
  Object.freeze({ id: "tier-cards", name: "Tier cards", slots: Object.freeze(["title", "tiers"]), columns: 3 }),
  Object.freeze({ id: "timeline", name: "Timeline", slots: Object.freeze(["title", "weeks"]), columns: 1 }),
  Object.freeze({ id: "next-step", name: "Next step", slots: Object.freeze(["title", "action", "meta"]), columns: 1 }),
]);

export function slidePatternHtml(patternId, content = {}) {
  const pattern = SLIDE_PATTERNS.find((item) => item.id === patternId);
  if (!pattern) throw new Error("unknown slide pattern");
  const title = clean(content.title) || pattern.name;
  const kicker = clean(content.kicker) || "Glitch / Shy";
  const body = clean(content.body) || "Creator proof, package tiers and one next step.";
  const meta = clean(content.meta) || "Black / white / orange — motion on";
  return `<article class="wd-slide wd-slide-${pattern.id}" data-pattern="${pattern.id}" data-columns="${pattern.columns}"><span class="wd-kicker">${escapeHtml(kicker)}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(body)}</p><span class="wd-meta">${escapeHtml(meta)}</span></article>`;
}

/** Self-contained Desktop OS controls page; motion stays on everywhere. */
export function renderDesktopControlsHtml({ dialConfig = {}, asciiText = "GLITCH", background = "aurora-orange" } = {}) {
  const dial = normalizeDial({ id: "producer", label: "Producer dial", min: 0, max: 100, step: 1, value: 64, ...dialConfig });
  const backgroundId = ANIMATED_BACKGROUNDS.some((item) => item.id === background) ? background : "aurora-orange";
  const allBackgroundCss = ANIMATED_BACKGROUNDS.map((item) => BACKGROUND_CSS[item.id].replaceAll("DURATION", `${item.duration}s`)).join("\n");
  const backgroundCards = ANIMATED_BACKGROUNDS.map((item) => `<div class="wd-bg-card"><div class="wd-preview wd-bg-${item.id}" role="img" aria-label="${item.id} animated background"></div><p>${escapeHtml(item.name)}${item.id === backgroundId ? " — selected" : ""} — animation stays on.</p></div>`).join("");
  const ascii = textToAscii(asciiText);
  const slides = SLIDE_PATTERNS.map((pattern) => slidePatternHtml(pattern.id, { title: `${pattern.name} pattern`, body: "Motion stays on." })).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Avante Desktop OS — web design controls</title>
<style>
:root{--ink:#0b0b0b;--paper:#ffffff;--orange:#ff5a00}
*{box-sizing:border-box}
body{margin:0;background:var(--ink);color:var(--paper);font-family:Arial,Helvetica,sans-serif;line-height:1.45;padding:32px}
h1{font-size:40px;letter-spacing:-.03em;margin:0 0 8px}
h2{font-size:22px;margin:0 0 14px}
p{margin:0 0 12px}
.wd-shell{max-width:1100px;margin:0 auto;display:grid;gap:28px}
.wd-panel{border:2px solid var(--orange);padding:22px;background:#111111}
.wd-preview{height:140px;border:1px solid var(--paper);margin-bottom:10px}
.wd-bg-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
${allBackgroundCss}
.wd-dial-wrap{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.wd-dial-dial{width:132px;height:132px;border-radius:50%;border:4px solid var(--paper);position:relative;background:conic-gradient(from 225deg,var(--orange) 0 75%,var(--ink) 75%);animation:wd-dial-pulse 3s ease-in-out infinite alternate}
.wd-dial-dial::after{content:"";position:absolute;left:50%;top:14px;width:4px;height:48px;margin-left:-2px;background:var(--paper);transform-origin:50% 52px;transform:rotate(${dial.angle}deg)}
.wd-dial-input{width:min(420px,100%);accent-color:var(--orange)}
@keyframes wd-dial-pulse{0%{box-shadow:0 0 0 0 rgba(255,90,0,.25)}100%{box-shadow:0 0 0 14px rgba(255,90,0,0)}}
.wd-ascii{margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:14px;line-height:1.15;color:var(--orange);white-space:pre;overflow:auto;animation:wd-ascii-in .8s ease-out both}
@keyframes wd-ascii-in{from{opacity:.4;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
.wd-icon-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px}
.wd-icon{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px;border:1px solid var(--paper);background:var(--ink);color:var(--paper);cursor:pointer;transition:transform .18s ease,border-color .18s ease}
.wd-icon:hover,.wd-icon:focus-visible{transform:translateY(-3px);border-color:var(--orange);outline:2px solid var(--orange);outline-offset:2px}
.wd-icon.is-active{background:var(--orange);color:var(--ink);border-color:var(--orange)}
.wd-icon span{font-size:12px}
.wd-slides{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
.wd-slide{border:2px solid var(--orange);padding:18px;background:var(--paper);color:var(--ink);animation:wd-slide-rise .55s ease-out both}
.wd-slide h3{margin:8px 0;font-size:20px}
.wd-slide p{margin:0 0 8px;font-size:14px}
.wd-kicker{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--orange);font-weight:700}
.wd-meta{font-size:12px;color:#555555}
@keyframes wd-slide-rise{from{opacity:.35;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
</style>
</head>
<body>
<main class="wd-shell">
<h1>Desktop OS controls</h1>
<p>${escapeHtml(MOTION_POLICY)}</p>
<section class="wd-panel" data-control="background">
<h2>Animated backgrounds</h2>
<div class="wd-bg-row">${backgroundCards}</div>
</section>
<section class="wd-panel" data-control="dial">
<h2>${escapeHtml(dial.label)}</h2>
<div class="wd-dial-wrap">
<div class="wd-dial-dial" style="--wd-angle:${dial.angle}deg" aria-hidden="true"></div>
<label>${escapeHtml(dial.label)} <input class="wd-dial-input" type="range" min="${dial.min}" max="${dial.max}" step="${dial.step}" value="${dial.value}" aria-label="${escapeHtml(dial.label)}"></label>
</div>
<p>Value ${dial.value}${escapeHtml(dial.unit)} · angle ${dial.angle}°</p>
</section>
<section class="wd-panel" data-control="ascii">
<h2>ASCII studio</h2>
<pre class="wd-ascii" aria-label="ASCII art">${escapeHtml(ascii)}</pre>
</section>
<section class="wd-panel" data-control="icons">
<h2>24px icon set</h2>
${iconGridHtml()}
</section>
<section class="wd-panel" data-control="slides">
<h2>Slide patterns</h2>
<div class="wd-slides">${slides}</div>
</section>
</main>
</body>
</html>
`;
}
