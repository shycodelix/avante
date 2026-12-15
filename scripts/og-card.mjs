#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   og-card — write a 1200×630 server-side OG card as HTML or SVG.

     node scripts/og-card.mjs --title "Avante Engine" --subtitle "One engine" --out card.html
     node scripts/og-card.mjs --title "Avante Engine" --out card.svg --theme light
   --------------------------------------------------------------------------- */

import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { renderOgCard } from "../packages/avante-engine-sdk/src/og-cards.js";

function flagValue(argv, name, fallback = "") {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] ?? fallback : fallback;
}

export function writeOgCard({ out, ...input }) {
  if (!out) throw new Error("og-card needs --out");
  const card = renderOgCard(input);
  const path = resolve(out);
  mkdirSync(dirname(path), { recursive: true });
  const svg = extname(path).toLowerCase() === ".svg";
  writeFileSync(path, svg ? card.svg : card.html);
  return { path, format: svg ? "svg" : "html", width: card.width, height: card.height };
}

function main(argv = process.argv.slice(2)) {
  const out = flagValue(argv, "--out");
  if (!out) {
    console.error("og-card: usage: node scripts/og-card.mjs --title \"...\" --out <card.html|card.svg> [--subtitle \"...\"]");
    return 2;
  }
  try {
    const result = writeOgCard({
      out,
      title: flagValue(argv, "--title", "shycodelix"),
      subtitle: flagValue(argv, "--subtitle", ""),
      kicker: flagValue(argv, "--kicker", "ESPORTS · PRODUCTION · CONTENT"),
      site: flagValue(argv, "--site", "shycodelix.com"),
      accent: flagValue(argv, "--accent", "#FE3C01"),
      theme: flagValue(argv, "--theme", "dark"),
    });
    console.log(`og-card: wrote ${result.path} (${result.width}x${result.height} ${result.format})`);
    return 0;
  } catch (error) {
    console.error(`og-card: ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
