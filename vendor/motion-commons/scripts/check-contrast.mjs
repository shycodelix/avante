/** Automated WCAG AA check for the showcase text tokens fixed in #623. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// [file, CSS declaration, foreground, background, minimum ratio]
const checks = [
  ["apps/showcase-juice/app/globals.css", "--accent: #c43e0d;", "#c43e0d", "#f6f1e5", 4.5],
  ["apps/showcase-logistics/app/globals.css", "--accent: #d44100;", "#d44100", "#ffffff", 4.5],
  ["apps/showcase-makeup/app/globals.css", "--accent: #d93c1b;", "#d93c1b", "#ffffff", 4.5],
  ["apps/showcase-marketing/app/globals.css", "--accent: #d13912;", "#d13912", "#fbf7f0", 4.5],
  ["apps/showcase-watch/app/globals.css", "--muted: #747a7f;", "#747a7f", "#08090a", 4.5],
  ["apps/showcase-coffee/app/globals.css", "--muted: #75695a;", "#75695a", "#f3ecdf", 4.5],
  ["apps/showcase-outdoor/app/globals.css", "--muted: #696e66;", "#696e66", "#f3f0e6", 4.5],
  ["apps/showcase-stickers/app/globals.css", "--orange: #c83c00;", "#c83c00", "#f5f2e9", 4.5],
  ["apps/showcase-pet/app/globals.css", "--accent: #bb481a;", "#bb481a", "#f6f0e4", 4.5],
  ["apps/showcase-hotsauce/app/globals.css", "--accent: #ca281d;", "#ca281d", "#f2ead9", 4.5],
  ["apps/showcase-ceramics/app/globals.css", "--terra: #ad542f;", "#ad542f", "#f4f1e9", 4.5],
  ["apps/showcase-designstudio/app/globals.css", "--accent: #0a5af2;", "#0a5af2", "#ebe8e1", 4.5],
  ["apps/showcase-travel/app/globals.css", "--stamp: #b2482e;", "#b2482e", "#f3ead8", 4.5],
  ["apps/showcase-festival/app/globals.css", "--vermilion: #c53624;", "#c53624", "#f3ede1", 4.5],
  ["apps/showcase-fintech/app/globals.css", "--accent: #ce401c;", "#ce401c", "#faf9f6", 4.5],
];

function luminance(hex) {
  const channels = hex.replace("#", "").match(/../g).map((v) => {
    const c = parseInt(v, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function ratio(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const failures = [];
for (const [file, declaration, fg, bg, min] of checks) {
  const css = readFileSync(join(root, file), "utf8");
  if (!css.includes(declaration)) failures.push(`${file}: expected ${declaration}`);
  const actual = ratio(fg, bg);
  if (actual < min) failures.push(`${file}: ${fg} on ${bg} is ${actual.toFixed(2)}:1`);
}

if (failures.length) {
  console.error("Contrast check FAILED:\n" + failures.map((f) => ` - ${f}`).join("\n"));
  process.exit(1);
}
console.log(`Contrast check passed for ${checks.length} showcase text tokens`);
