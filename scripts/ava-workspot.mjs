#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   ava-workspot — one handoff plan in one file.

     node scripts/ava-workspot.mjs new shop-card --goal "ship the shop card" \
       --piece "write the card|ava-chat|packages/avante-engine-sdk/src/cards.js"
     node scripts/ava-workspot.mjs add shop-card \\
       --piece "wire the shop CLI|ava-chat|scripts/ava-shop.mjs"
     node scripts/ava-workspot.mjs show shop-card
     node scripts/ava-workspot.mjs handoff shop-card p1 codex "workspot://codex/p1"
     node scripts/ava-workspot.mjs done shop-card p1
     node scripts/ava-workspot.mjs next shop-card
     node scripts/ava-workspot.mjs check

   The plan is `memory/workspots/<name>.md`; no line outside a changed piece
   row is rewritten. Pure logic in `src/workspots.js`, this is the file wrapper.
   --------------------------------------------------------------------------- */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  PIECE_MARKS, WORKSPOT_PLAN_DIR, addWorkspotPiece, buildWorkspotPlan, checkWorkspotPlan, handoffPiece, markPieceDone, nextPiece,
  parseWorkspotPlan, pieceCompletionWake, pieceProgress, planProgress, planSlug,
} from "../packages/avante-engine-sdk/src/workspots.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function fileOf(root, name) {
  return join(root, WORKSPOT_PLAN_DIR, `${planSlug(name)}.md`);
}

function read(file) {
  if (!existsSync(file)) throw new Error(`no workspot plan at ${file}`);
  return readFileSync(file, "utf8");
}

function write(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text, "utf8");
}

function arg(argv, name, fallback = "") {
  const at = argv.indexOf(`--${name}`);
  if (at < 0) return fallback;
  const next = argv[at + 1];
  return next && !next.startsWith("--") ? next : fallback;
}

function pieceOf(raw) {
  const [title, workspot, where] = String(raw || "").split("|").map((part) => part.trim());
  return { title, workspot, where };
}

export function workspotCli(argv = process.argv.slice(2), { root = ROOT, stdout = console.log, stderr = console.error } = {}) {
  const [verb = "help", name = "", ...rest] = argv;
  if (verb === "help") {
    stdout("usage: ava-workspot new <name> --goal \"…\" --piece \"title|workspot|where\" | add <name> --piece \"…\" | show <name> | handoff <name> <id> <workspot> [where] | done <name> <id> | complete <name> <id> <outcome> | next <name> | check");
    return 0;
  }
  if (verb === "check") {
    const dir = join(root, WORKSPOT_PLAN_DIR);
    if (!existsSync(dir)) {
      stdout("ava-workspot: no plans yet");
      return 0;
    }
    let bad = 0;
    let total = 0;
    for (const entry of readdirSync(dir).filter((file) => file.endsWith(".md"))) {
      total += 1;
      const problems = checkWorkspotPlan(readFileSync(join(dir, entry), "utf8"));
      if (problems.length) {
        bad += 1;
        for (const problem of problems) stderr(`${entry}: ${problem}`);
      }
    }
    if (bad) return 1;
    stdout(`ava-workspot: ${total} plan(s) well-formed`);
    return 0;
  }
  if (verb === "new") {
    const goal = arg(argv, "goal");
    const pieceArgs = [];
    for (let i = 0; i < argv.length; i += 1) if (argv[i] === "--piece" && argv[i + 1]) pieceArgs.push(pieceOf(argv[i + 1]));
    if (!name || !goal || !pieceArgs.length) {
      stderr('usage: ava-workspot new <name> --goal "…" --piece "title|workspot|where"');
      return 2;
    }
    const file = fileOf(root, name);
    write(file, buildWorkspotPlan({ goal, pieces: pieceArgs, created: new Date().toISOString() }));
    stdout(`wrote ${file}`);
    return 0;
  }
  if (verb === "add") {
    const raw = arg(argv, "piece");
    if (!name || !raw) {
      stderr('usage: ava-workspot add <name> --piece "title|workspot|where"');
      return 2;
    }
    const file = fileOf(root, name);
    write(file, addWorkspotPiece(read(file), pieceOf(raw)));
    stdout(`added to ${name}`);
    return 0;
  }
  if (verb === "show") {
    const text = read(fileOf(root, name));
    const plan = parseWorkspotPlan(text);
    stdout(`${plan.goal} — ${planProgress(text)}`);
    for (const piece of plan.pieces) stdout(`${PIECE_MARKS[piece.state]} ${piece.id} · ${piece.title} · ${piece.workspot} · ${piece.where}`);
    return 0;
  }
  if (verb === "handoff") {
    const [id = "", workspot = "", where = ""] = rest;
    if (!name || !id || !workspot) {
      stderr("usage: ava-workspot handoff <name> <piece-id> <workspot> [where]");
      return 2;
    }
    const file = fileOf(root, name);
    const out = handoffPiece(read(file), id, { workspot, where });
    write(file, out.text);
    stdout(`${id} assigned to ${workspot}; saved locally (no worker started)`);
    return 0;
  }
  if (verb === "complete") {
    const [id, outcome] = rest;
    const file = fileOf(root, name);
    const result = pieceCompletionWake({ plan: read(file), pieceId: id, outcome });
    write(file, result.text);
    stdout(result.wake);
    return 0;
  }
  if (verb === "done") {
    const [id = ""] = rest;
    if (!name || !id) {
      stderr("usage: ava-workspot done <name> <piece-id>");
      return 2;
    }
    const file = fileOf(root, name);
    const text = markPieceDone(read(file), id);
    write(file, text);
    const next = nextPiece(text);
    stdout(`${id} done; ${pieceProgress(next)}`);
    return 0;
  }
  if (verb === "next") {
    const piece = nextPiece(read(fileOf(root, name)));
    stdout(piece ? `${pieceProgress(piece)} · ${piece.workspot} · ${piece.where}` : "every piece is done");
    return 0;
  }
  stderr(`ava-workspot: no command ${verb}`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    process.exitCode = workspotCli();
  } catch (error) {
    console.error(`ava-workspot: ${error?.message || error}`);
    process.exitCode = 1;
  }
}
