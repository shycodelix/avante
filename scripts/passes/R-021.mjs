/* ---------------------------------------------------------------------------
   R-021 — the caption scrim.

   The site's caption sweep samples the pixels under a caption and reports the
   worst contrast on the glyphs. It found one at 1.12:1: a white title over a
   photograph, sitting in the transparent end of the `.shot figcaption`
   gradient. White on white is 1:1, so that caption was unreadable.

   The fix is arithmetic, not taste. A plate of `rgba(30, 22, 51, a)` over any
   photograph pixel is at most the plate over white, so the worst case is known
   without seeing the photo: at a = 0.88 the plate resolves to about #39324b even
   on pure white, which is 12.1:1 against #fff. Every caption clears 4.5:1 by
   construction, and the gradient keeps a little depth (0.88 -> 0.96).

   This pass publishes a patch set. It does not push to the site: its token has
   no rights there (run 48704459589, 403).
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const CSS = "app/globals.css";
const TEST = "scripts/test-caption-scrim.mjs";

const OLD_GRADIENT = "background: linear-gradient(transparent, rgba(30, 22, 51, 0.85)); }";
const NEW_GRADIENT =
  "background: linear-gradient(rgba(30, 22, 51, 0.88), rgba(30, 22, 51, 0.96)); }";

const SITE_TEST = `/**
 * Every caption clears 4.5:1, by arithmetic rather than by a photograph.
 *
 * A caption plate is \`rgba(base, a)\` under white text. The worst background it
 * can sit on is the brightest pixel a photograph can hold, which is white, so
 * the worst case is the plate composited over #fff — no screenshot needed.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const CSS = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

const lin = (k) => {
  const c = k / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => {
  const [hi, lo] = L(a) >= L(b) ? [L(a), L(b)] : [L(b), L(a)];
  return (hi + 0.05) / (lo + 0.05);
};

test("the caption scrim clears 4.5:1 over the brightest pixel a photo can hold", () => {
  const rule = CSS.match(/\\.shot figcaption \\{[^}]*\\}/);
  assert.ok(rule, "the caption rule is where this test expects it");
  const stops = [...rule[0].matchAll(/rgba\\((\\d+), (\\d+), (\\d+), ([\\d.]+)\\)/g)];
  assert.ok(stops.length >= 1, "the scrim is a column of rgba stops");
  for (const stop of stops) {
    const [, r, g, b, alpha] = stop;
    const a = Number(alpha);
    // The plate over pure white: the brightest background a caption can sit on.
    const over = [r, g, b].map((channel) => a * Number(channel) + (1 - a) * 255);
    const ratio = contrast([255, 255, 255], over);
    assert.ok(
      ratio >= 4.5,
      \`a stop at alpha \${a} is \${ratio.toFixed(2)}:1 over white, under the 4.5:1 floor\`,
    );
  }
});
`;

export default async function pass({ argv = process.argv } = {}) {
  return publishPatchSet({
    name: "caption-scrim",
    slug: "caption-scrim",
    consumer: "shycodelix/shycodelix-site",
    dry: argv.includes("--check"),
    write(dir) {
      const cssPath = join(dir, CSS);
      const css = readFileSync(cssPath, "utf8");
      if (!css.includes(OLD_GRADIENT) && !css.includes(NEW_GRADIENT)) {
        throw new Error(`${CSS}: the .shot figcaption gradient is not where this pass expects it`);
      }
      if (css.includes(OLD_GRADIENT)) writeFileSync(cssPath, css.replace(OLD_GRADIENT, NEW_GRADIENT));
      writeFileSync(join(dir, TEST), SITE_TEST);
    },
    gate(dir) {
      // The number the sweep would measure, computed from the stylesheet.
      process.stdout.write(
        execFileSync(process.execPath, ["--test", TEST], { cwd: dir, encoding: "utf8" }),
      );
    },
    readme: baseReadme({
      title: "the caption scrim",
      body: `The sweep found a caption at 1.12:1: white text in the transparent end of
the \`.shot figcaption\` gradient. The plate now starts at 0.88, which is 12.1:1
over the brightest pixel a photograph can hold, and \`${TEST}\` computes that
floor from the stylesheet on every run of the site's tests.

The browser sweep itself (\`scripts/caption-contrast.mjs\`) is the check that
proves it on real pixels, and it runs in the site's own CI.`,
    }),
  });
}
