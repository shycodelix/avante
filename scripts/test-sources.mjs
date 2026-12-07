#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   The source digest decides whether the committed module is current, so the
   stripper it depends on is tested like code, not trusted like a regex.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { test } from "node:test";

import { unlistedSources, withoutTests } from "./sources.mjs";

test("a source the list does not name is reported", () => {
  // `SOURCES` is typed out by hand, so a new module is Rust that can change
  // without a rebuild until someone remembers it: `broadphase.rs` and
  // `procgen.rs` were both added that way. The check asks this of the real
  // directory, and this is the function it asks with.
  assert.deepEqual(unlistedSources(["lib.rs", "grid.rs", "Cargo.toml"]), [
    "crates/avante-engine/src/grid.rs",
  ]);
  assert.deepEqual(unlistedSources(["lib.rs", "physics.rs"]), []);
});

test("a test module leaves nothing behind", () => {
  const source = [
    "pub fn live() -> u32 { 1 }",
    "",
    "#[cfg(test)]",
    "mod tests {",
    "    use super::*;",
    "",
    "    #[test]",
    "    fn names_a_sector() {",
    '        let label = format!("sector ({}, {})", 1, 2);',
    "        assert!(label.contains('('));",
    "    }",
    "}",
    "",
    "pub fn also_live() -> u32 { 2 }",
    "",
  ].join("\n");
  const kept = withoutTests(source);
  assert.doesNotMatch(kept, /mod tests/);
  assert.doesNotMatch(kept, /names_a_sector/);
  // A format string full of braces must not end the item early and swallow the
  // code that follows it — that is the failure this scanner exists to avoid.
  assert.match(kept, /pub fn also_live\(\) -> u32 \{ 2 \}/);
  assert.match(kept, /pub fn live\(\) -> u32 \{ 1 \}/);
});

test("stacked attributes on a test helper go with it", () => {
  const source = [
    "const LIVE: u32 = 1;",
    "#[cfg(test)]",
    "#[allow(dead_code)]",
    "fn helper() -> u32 { LIVE }",
    "const AFTER: u32 = 2;",
  ].join("\n");
  const kept = withoutTests(source);
  assert.doesNotMatch(kept, /helper/);
  assert.match(kept, /const AFTER: u32 = 2;/);
});

test("a lifetime is not a char literal", () => {
  // `'static` must not be read as the start of a quoted literal, or the scan
  // would run to the next apostrophe and decide the item never ended.
  const source = [
    "pub fn name() -> &'static str { \"biome\" }",
    "#[cfg(test)]",
    "mod tests {",
    "    const CH: char = 'x';",
    "}",
    "pub fn tail() -> &'static str { \"end\" }",
  ].join("\n");
  const kept = withoutTests(source);
  assert.match(kept, /pub fn name\(\) -> &'static str \{ "biome" \}/);
  assert.match(kept, /pub fn tail\(\) -> &'static str \{ "end" \}/);
  assert.doesNotMatch(kept, /CH: char/);
});

test("braces in comments do not shift the scan", () => {
  const source = [
    "#[cfg(test)]",
    "mod tests {",
    "    // a stray } in a comment",
    "    /* and { in a block comment */",
    "    #[test]",
    "    fn one() {}",
    "}",
    "pub fn after() {}",
  ].join("\n");
  const kept = withoutTests(source);
  assert.doesNotMatch(kept, /mod tests/);
  assert.match(kept, /pub fn after\(\) \{\}/);
});

test("source without tests is returned unchanged", () => {
  const source = "pub fn only() -> u32 { 7 }\n";
  assert.equal(withoutTests(source), source);
});
