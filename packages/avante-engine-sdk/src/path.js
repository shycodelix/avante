/* ---------------------------------------------------------------------------
   d3-path adapter for deterministic Kanda route and outline path data.

   d3/d3-path stays whole in `vendor/d3-path` (ISC, pin
   b9ab34592535861e44ce9db03de4db2c2c9c866a). This adapter validates plain
   commands, copies them before calling the vendor, and returns SVG path text.
   No vendor file is copied into MIT source.
   --------------------------------------------------------------------------- */

import { path, pathRound } from "../../../vendor/d3-path/src/index.js";

export const PATH = Object.freeze({
  repo: "https://github.com/d3/d3-path",
  pin: "b9ab34592535861e44ce9db03de4db2c2c9c866a",
  version: "3.1.1",
  licence: "ISC",
  sourcePath: "vendor/d3-path/src/index.js",
});

const ARITY = Object.freeze({ M: 2, L: 2, Q: 4, C: 6, Z: 0 });

function finite(value, where) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`path: ${where} must be a finite number`);
  }
  return value;
}

/**
 * Build SVG path text from validated commands. Each command is an array
 * `[op, ...numbers]` with op M, L, Q, C or Z. Input is never mutated.
 */
export function tracePath(commands, options = {}) {
  if (!Array.isArray(commands) || commands.length === 0) {
    throw new Error("path: commands must be a non-empty array");
  }
  const digits = options.digits;
  if (digits !== undefined && (!Number.isInteger(digits) || digits < 0 || digits > 15)) {
    throw new Error("path: digits must be an integer from 0 to 15");
  }
  const out = digits === undefined ? path() : pathRound(digits);
  for (let index = 0; index < commands.length; index += 1) {
    const command = commands[index];
    if (!Array.isArray(command) || typeof command[0] !== "string" || !(command[0] in ARITY)) {
      throw new Error(`path: commands[${index}] must start with M, L, Q, C or Z`);
    }
    const op = command[0];
    const args = command.slice(1);
    if (args.length !== ARITY[op]) {
      throw new Error(`path: commands[${index}] ${op} needs ${ARITY[op]} numbers`);
    }
    const values = args.map((value, at) => finite(value, `commands[${index}][${at + 1}]`));
    if (op === "M") out.moveTo(values[0], values[1]);
    else if (op === "L") out.lineTo(values[0], values[1]);
    else if (op === "Q") out.quadraticCurveTo(values[0], values[1], values[2], values[3]);
    else if (op === "C") out.bezierCurveTo(values[0], values[1], values[2], values[3], values[4], values[5]);
    else out.closePath();
  }
  return out.toString();
}
