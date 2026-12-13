#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   sources — the one definition of "the Rust the module was built from".

   `stamp-avante` writes this digest and `check-avante` recomputes it, so the two
   cannot disagree about what was hashed. Rust that only exists under
   `#[cfg(test)]` is not in the module, so it is stripped before hashing: adding
   a test used to demand a rebuild of a `.wasm` that comes out byte-identical.
   --------------------------------------------------------------------------- */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export const SRC = "crates/avante-engine/src";

export const SOURCES = [
  "Cargo.lock",
  "crates/avante-engine/Cargo.toml",
  "crates/avante-engine/src/lib.rs",
  "crates/avante-engine/src/ecs.rs",
  "crates/avante-engine/src/media.rs",
  "crates/avante-engine/src/physics.rs",
  "crates/avante-engine/src/broadphase.rs",
  "crates/avante-engine/src/vehicle.rs",
  "crates/avante-engine/src/procgen.rs",
  "crates/avante-engine/src/scene.rs",
  "crates/avante-engine/src/world.rs",
  "crates/avante-engine/src/colliders.rs",
  "crates/avante-engine/src/body.rs",
  "crates/avante-engine/src/driving.rs",
  "crates/avante-engine/src/nav.rs",
  "crates/avante-engine/src/anim.rs",
  "crates/avante-engine/src/stream.rs",
  "crates/avante-engine/src/sens.rs",
  "crates/avante-engine/src/model.rs",
  "crates/avante-engine/src/device.rs",
  "crates/avante-engine/src/absorb.rs",
  "crates/avante-engine/src/telegram.rs",
  "crates/avante-engine/src/abi.rs",
  "crates/avante-engine/src/bench_gate.rs",
  "crates/avante-engine/src/bindings.rs",
];

/**
 * The crate's own source files that `SOURCES` does not name.
 *
 * The digest only guards what it is handed, so a module missing from the list
 * is Rust that can change without anything demanding a rebuild: `broadphase.rs`
 * and `procgen.rs` were both added by hand. `check-avante` asks this of the
 * real directory, so the next one cannot be forgotten. `Cargo.lock` is listed
 * for the other direction: a dependency bump moves the module's bytes without
 * changing a line of Rust.
 */
export function unlistedSources(entries) {
  const listed = new Set(SOURCES);
  return entries
    .filter((entry) => entry.endsWith(".rs"))
    .map((entry) => `${SRC}/${entry}`)
    .filter((file) => !listed.has(file))
    .sort();
}

const TEST_ATTRIBUTE = "#[cfg(test)]";

/** Index just past the string or char literal starting at `index`. */
function afterLiteral(source, index) {
  const quote = source[index];
  let i = index + 1;
  while (i < source.length) {
    const char = source[i];
    if (char === "\\") {
      i += 2;
      continue;
    }
    if (char === quote) return i + 1;
    i++;
  }
  return i;
}

/** Whether the `'` at `index` opens a char literal rather than a lifetime. */
function isCharLiteral(source, index) {
  if (source[index + 1] === "\\") return true;
  // `'a'` is a literal; `'static` would need a quote after one character and
  // then a closing quote, which a lifetime never has.
  return source[index + 2] === "'" && source[index + 1] !== "'";
}

/** Index just past the comment starting at `index` (`index` when none starts). */
function afterComment(source, index) {
  if (source.startsWith("//", index)) {
    const end = source.indexOf("\n", index);
    return end < 0 ? source.length : end;
  }
  if (!source.startsWith("/*", index)) return index;
  let depth = 1;
  let i = index + 2;
  while (i < source.length && depth > 0) {
    if (source.startsWith("/*", i)) {
      depth++;
      i += 2;
    } else if (source.startsWith("*/", i)) {
      depth--;
      i += 2;
    } else {
      i++;
    }
  }
  return i;
}

/**
 * Index just past the item whose attributes end at `start`.
 *
 * Braces are counted outside strings, char literals and comments: test modules
 * are full of `"{}"` in format strings, and a raw count would end the item at
 * the wrong place and hash the rest of the file as test code.
 */
function afterItem(source, start) {
  let depth = 0;
  let i = start;
  while (i < source.length) {
    const char = source[i];
    if (char === '"') {
      i = afterLiteral(source, i);
      continue;
    }
    if (char === "'" && isCharLiteral(source, i)) {
      i = afterLiteral(source, i);
      continue;
    }
    if (char === "/") {
      const next = afterComment(source, i);
      if (next !== i) {
        i = next;
        continue;
      }
    }
    if (char === "{") {
      depth++;
      i++;
      continue;
    }
    if (char === "}") {
      if (depth === 0) return i;
      depth--;
      i++;
      if (depth === 0) return i;
      continue;
    }
    if (char === ";" && depth === 0) return i + 1;
    i++;
  }
  return source.length;
}

/** Rust source with every `#[cfg(test)]` item removed. */
export function withoutTests(source) {
  let out = "";
  let i = 0;
  for (;;) {
    const at = source.indexOf(TEST_ATTRIBUTE, i);
    if (at < 0) return out + source.slice(i);
    out += source.slice(i, at);
    let j = at + TEST_ATTRIBUTE.length;
    // Further attributes on the same item belong to it and leave with it.
    for (;;) {
      while (j < source.length && /\s/.test(source[j])) j++;
      const attribute =
        source.startsWith("#[", j) || source.startsWith("#![", j)
          ? source.indexOf("]", j)
          : -1;
      if (attribute < 0) break;
      j = attribute + 1;
    }
    i = afterItem(source, j);
  }
}

/** The digest of the code that compiles into the module. */
export function sourceDigest({ read = readFileSync } = {}) {
  const hash = createHash("sha256");
  for (const file of SOURCES) {
    hash.update(file);
    const text = read(file, "utf8");
    hash.update(file.endsWith(".rs") ? withoutTests(text) : text);
  }
  return hash.digest("hex").slice(0, 16);
}
