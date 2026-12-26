#!/usr/bin/env node
/* Pass 38: whole MIT escape-html part, provenance, and artifact HTML wiring.
   The test imports the adapter and the wired artifacts export, so it fails
   before the vendored path exists and passes after the wiring. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { escapeMarkup as cardEscape, renderOgHtml } from "../packages/avante-engine-sdk/src/og-cards.js";
import { escapeHtml } from "../packages/avante-engine-sdk/src/escape-html.js";
import { escapeHtml as panelEscape, renderToolCallCard } from "../packages/avante-engine-sdk/src/panel.js";
import { escapeHtml as artifactEscape, renderArtifactHtml } from "../packages/avante-engine-sdk/src/artifacts.js";
import { slidePatternHtml } from "../packages/avante-engine-sdk/src/web-design-tools.js";
import { readRegistry, verifyRepo } from "./vendor-agents.mjs";

const PIN = "7ac2ea3977fcac3d4c5be8d2a037812820c65f28";
const LICENSE_SHA = "255aa557a1f55224ce522f311629c0bf20854740a67955cefd798fbd1d3d1ded";
const sha256 = (data) => createHash("sha256").update(data).digest("hex");

test("vendored escape-html keeps its MIT license, pin, provenance and whole tree", () => {
  const root = new URL("../vendor/escape-html/", import.meta.url).pathname;
  assert.equal(sha256(readFileSync(`${root}LICENSE`)), LICENSE_SHA);
  const licence = readFileSync(`${root}LICENSE`, "utf8");
  assert.match(licence, /The MIT License/);
  const entry = readRegistry().repos.find((repo) => repo.name === "escape-html");
  assert.ok(entry, "registry entry exists");
  assert.equal(entry.commit, PIN);
  assert.equal(entry.version, "1.0.3");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE");
  assert.equal(entry.files.LICENSE, entry.licenseSha256);
  assert.ok(entry.files["index.js"], "vendored source file is in the manifest");
  assert.ok(entry.files["benchmark/index.js"], "whole upstream tree is in the manifest");
  assert.deepEqual(verifyRepo({ entry }), []);
  const provenance = readFileSync(`${root}AVANTE-PROVENANCE.md`, "utf8");
  for (const needle of [entry.repo, entry.branch, entry.commit, entry.version, entry.licence, entry.licenseSha256, entry.date]) {
    assert.ok(provenance.includes(needle), `provenance names ${needle}`);
  }
});

test("escape-html declares no runtime dependencies or peers", () => {
  const pkg = JSON.parse(readFileSync(new URL("../vendor/escape-html/package.json", import.meta.url), "utf8"));
  assert.equal(pkg.name, "escape-html");
  assert.equal(pkg.version, "1.0.3");
  assert.equal(pkg.license, "MIT");
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.deepEqual(pkg.peerDependencies || {}, {});
});

test("og-cards exports the vendored escaper and preserves the old path's exact mapping", () => {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const old = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => map[char]);
  const values = [
    "",
    null,
    undefined,
    "plain",
    `<script>alert("x")</script> & 'y'`,
    "a & b < c > d \" e ' f",
    0,
    false,
    "读帖 <b>tom & jerry's</b>",
  ];
  for (const value of values) {
    assert.equal(escapeHtml(value), old(value));
    assert.equal(cardEscape(value), old(value));
  }
  assert.equal(cardEscape, escapeHtml, "the OG card path uses the vendored adapter");
  const html = renderOgHtml({ title: '<script>alert("x")</script> & \'y\'' });
  assert.ok(html.includes("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;"));
  assert.ok(!html.includes("<script>"));
});

test("escaping keeps every special character encoded across generated strings", () => {
  const alphabet = "ab<&>\"' /";
  let seed = 0x5eed1234;
  for (let n = 0; n < 250; n += 1) {
    let input = "";
    for (let i = 0; i < 24; i += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      input += alphabet[seed % alphabet.length];
    }
    const escaped = escapeHtml(input);
    assert.equal(escaped.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" })[entity]), input);
  }
});

test("R-501: remaining SDK renderers share the vendored escaper and remove duplicate helpers", () => {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const old = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => map[char]);
  const values = ["", null, undefined, "plain", `<script>alert("x")</script> & 'y'`, "a & b < c > d \" e ' f", 0, false, "读帖 <b>tom & jerry's</b>"];
  for (const value of values) {
    assert.equal(panelEscape(value), old(value));
    assert.equal(artifactEscape(value), old(value));
    assert.equal(panelEscape(value), escapeHtml(value));
    assert.equal(artifactEscape(value), escapeHtml(value));
  }
  assert.equal(panelEscape, escapeHtml, "panel uses the vendored adapter");
  assert.equal(artifactEscape, escapeHtml, "artifacts use the vendored adapter");
  for (const file of ["panel", "artifacts", "web-design-tools"]) {
    const source = readFileSync(new URL(`../packages/avante-engine-sdk/src/${file}.js`, import.meta.url), "utf8");
    assert.match(source, /import \{ escapeHtml \} from "\.\/escape-html\.js";/, `${file} imports the adapter`);
    assert.doesNotMatch(source, /function escapeHtml\s*\(/, `${file} has no duplicate escaper`);
  }
  const card = renderToolCallCard({ id: "x", name: "<b>tool</b>", args: { q: "a&b" }, status: "done", mode: "suggest", startedAt: 0, endedAt: 1, result: "<script>" }, 2);
  assert.ok(card.includes("&lt;b&gt;tool&lt;/b&gt;"));
  assert.ok(!card.includes("<b>tool</b>"));
  assert.ok(card.includes("&lt;script&gt;"));
  const html = renderArtifactHtml("doc", { body: "<script>alert('x')</script> & ok" }, { title: "<img src=x>" });
  assert.ok(html.includes("&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt; &amp; ok"));
  assert.ok(!html.includes("<script>alert"));
  assert.ok(html.includes("&lt;img src=x&gt;"));
  const slide = slidePatternHtml("cover", { kicker: "<b>k</b>", title: "A & B", body: "<i>x</i>", meta: "'m'" });
  assert.ok(slide.includes("&lt;b&gt;k&lt;/b&gt;"));
  assert.ok(slide.includes("A &amp; B"));
  assert.ok(!slide.includes("<b>k</b>"));
});
