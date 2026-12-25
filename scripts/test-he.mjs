#!/usr/bin/env node
/* R-497 (pass 68): the whole vendored MIT he part decodes entities in feed text. */
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeHtmlEntities } from "../packages/avante-engine-sdk/src/he.js";
import { parseFeed, stripTags } from "../packages/feed/index.js";
import { decode, encode } from "../vendor/he/src/he.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");
const read = (...parts) => readFileSync(join(root, ...parts), "utf8");

test("R-497 absorb: he is whole at the pinned MIT commit and licence", () => {
  const registry = JSON.parse(read("registry", "vendor-repos.json"));
  const entry = registry.repos.find((repo) => repo.name === "he");
  assert.ok(entry, "registry entry missing");
  assert.equal(entry.repo, "https://github.com/mathiasbynens/he");
  assert.equal(entry.branch, "main");
  assert.equal(entry.commit, "ab02411089036b31ddc6ec20def9a8712be41622");
  assert.equal(entry.version, "2.0.0");
  assert.equal(entry.licence, "MIT");
  assert.equal(entry.licenseFile, "LICENSE-MIT.txt");
  assert.equal(entry.licenseSha256, "483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a");
  assert.equal(entry.folder, "vendor/he");
  assert.equal(entry.count, 40);
  assert.equal(entry.bytes, 529431);
  assert.equal(Object.keys(entry.files).length, 40);
  for (const [name, digest] of Object.entries(entry.files)) {
    const file = join(root, "vendor", "he", name);
    assert.ok(existsSync(file), `${name} missing`);
    assert.equal(sha256(readFileSync(file)), digest, `${name} hash mismatch`);
  }
  const licenceBytes = readFileSync(join(root, "vendor", "he", "LICENSE-MIT.txt"));
  assert.equal(sha256(licenceBytes), entry.licenseSha256);
  assert.match(licenceBytes.toString("utf8"), /Copyright Mathias Bynens/);
  const pkg = JSON.parse(read("vendor", "he", "package.json"));
  assert.equal(pkg.name, "he");
  assert.equal(pkg.version, "2.0.0");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  const provenance = read("vendor", "he", "AVANTE-PROVENANCE.md");
  assert.match(provenance, /ab02411089036b31ddc6ec20def9a8712be41622/);
  assert.match(provenance, /483acb265f182907d1caf6cff9c16c96f31325ed23792832cc5d8b12d5f88c8a/);
  assert.match(provenance, /2026-12-25/);
  const licences = JSON.parse(read("licenses.json"));
  const licenceEntry = licences.entries.find((item) => item.id === "he");
  assert.ok(licenceEntry, "licenses.json entry missing");
  assert.equal(licenceEntry.licence, "MIT");
  assert.deepEqual(licenceEntry.paths, ["vendor/he/"]);
});

test("R-497 property: old entities and named/numeric references decode; unknown stay literal", () => {
  for (const [input, expected] of [
    ["Tom &amp; Jerry &lt;3 &gt; &quot;ok&quot; &#39;yes&#39; &apos;y&apos;", `Tom & Jerry <3 > "ok" 'yes' 'y'`],
    ["it&rsquo;s &#8217; &mdash; &hellip; &copy; &euro; &eacute;", "it’s ’ — … © € é"],
    ["&#x1F600; &#128512;", "😀 😀"],
    ["&bogus; AT&T", "&bogus; AT&T"],
    ["&amp;lt;", "&lt;"],
    ["a&nbsp;b", "a\u00a0b"],
    ["caf&eacute; &#233;", "café é"],
  ]) {
    assert.equal(decodeHtmlEntities(input), expected);
    assert.equal(decodeHtmlEntities(input), decode(input));
  }
  assert.equal(decodeHtmlEntities(null), "");

  let state = 20261226;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const alphabet = ["a", "Z", " ", "<", ">", "&", "\"", "'", "é", "😀", "\n", "&amp;", "&#8217;", "&rsquo;", "&#x1F600;"];
  for (let round = 0; round < 100; round += 1) {
    let sample = "";
    const length = 1 + Math.floor(random() * 16);
    for (let i = 0; i < length; i += 1) sample += alphabet[Math.floor(random() * alphabet.length)];
    assert.equal(decodeHtmlEntities(encode(sample)), sample, `round trip ${JSON.stringify(sample)}`);
  }
});

test("R-497 call sites: feed parsing uses the adapter and decodes full references", () => {
  const feedSource = read("packages", "feed", "index.js");
  assert.match(feedSource, /import \{ decodeHtmlEntities \} from "\.\.\/avante-engine-sdk\/src\/he\.js";/);
  assert.doesNotMatch(feedSource, /\.replace\(\/&amp;\/g, "&"\)/);

  const rss = `<rss><channel><item><title>It&rsquo;s &#8217; &mdash; &copy; &bogus; &amp;lt;</title><link>https://example.com/a</link><description>Hello&nbsp;world &#x1F600;</description></item></channel></rss>`;
  const [row] = parseFeed(rss, { source: "s", fetchedAt: "x" });
  assert.equal(row.title, "It’s ’ — © &bogus; &lt;");
  assert.equal(row.summary, "Hello world 😀");

  const old = parseFeed(`<item><title>Hello &amp; bye &lt;3&gt; &quot;ok&quot; &#39;yes&#39; &apos;y&apos;</title><link>https://example.com/b</link></item>`, { source: "s", fetchedAt: "x" });
  assert.equal(old[0].title, `Hello & bye <3> "ok" 'yes' 'y'`);

  const [atom] = parseFeed(`<entry><title>Atom &mdash; &#x2014;</title><link href="https://example.com/c"/><summary>caf&eacute; &#233;</summary></entry>`, { source: "s", fetchedAt: "x" });
  assert.equal(atom.title, "Atom — —");
  assert.equal(atom.summary, "café é");
  assert.equal(stripTags("<b>A</b>&nbsp; B"), "A B");
});
