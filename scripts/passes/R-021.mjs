/* ---------------------------------------------------------------------------
   R-021 — the caption scrim.

   The site's caption sweep samples the pixels under a caption and reports the
   worst contrast on the glyphs. It found one at 1.12:1: a white title over a
   photograph, sitting in the transparent end of the `.shot figcaption`
   gradient. White on white is 1:1, so the only caption that could be read was
   the one over a dark photo.

   The fix is arithmetic, not taste. A plate of `rgba(30, 22, 51, a)` over any
   photograph pixel is at most the plate over white, so the worst case is known
   without seeing the photo: at a = 0.88 the plate resolves to about #39324b even
   on pure white, which is 12.1:1 against #fff. Every caption clears 4.5:1 by
   construction, and the gradient keeps a little depth (0.88 -> 0.96) instead of
   becoming a flat bar.

   `scripts/caption-contrast.mjs` is the sweep's own gate and needs a browser and
   a served build, which this pass cannot stand up in a minute. The pass instead
   adds a test that computes the same number from the stylesheet, so the claim
   "every caption clears 4.5:1" is checked on every run of the site's tests.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { pushWithRebase } from "../lib/git-push.mjs";
import { readToken } from "../lib/git-token.mjs";

const REPO = "https://github.com/shycodelix/shycodelix-site";
const CSS = "app/globals.css";
const TEST = "scripts/test-caption-scrim.mjs";

const OLD_GRADIENT = "background: linear-gradient(transparent, rgba(30, 22, 51, 0.85)); }";
const NEW_GRADIENT =
  "background: linear-gradient(rgba(30, 22, 51, 0.88), rgba(30, 22, 51, 0.96)); }";

export function git(cwd, args, env = process.env) {
  return execFileSync("git", [
    "-c", "credential.helper=!f() { echo username=x-access-token; echo \"password=$PASS_TOKEN\"; }; f",
    ...args,
  ], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...env, PASS_TOKEN: readToken(env) },
  });
}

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
  const dryRun = argv.includes("--check");
  const cwd = mkdtempSync(join(tmpdir(), "R-021-"));
  const branch = "main";
  try {
    git(cwd, ["clone", "--quiet", "--depth", "1", REPO, "site"]);
    const dir = join(cwd, "site");

    const cssPath = join(dir, CSS);
    const css = readFileSync(cssPath, "utf8");
    if (!css.includes(OLD_GRADIENT) && !css.includes(NEW_GRADIENT)) {
      throw new Error(`${CSS}: the .shot figcaption gradient is not where this pass expects it`);
    }
    if (css.includes(OLD_GRADIENT)) {
      writeFileSync(cssPath, css.replace(OLD_GRADIENT, NEW_GRADIENT));
    }
    writeFileSync(join(dir, TEST), SITE_TEST);

    // The number the sweep would measure, computed instead of photographed.
    process.stdout.write(execFileSync(process.execPath, ["--test", TEST], { cwd: dir, encoding: "utf8" }));

    const changed = git(dir, ["status", "--porcelain"]).trim();
    if (!changed) throw new Error("nothing to land: the caption scrim is already the fixed one");
    if (dryRun) {
      process.stdout.write(`R-021 — would land ${changed.split("\n").length} files\n`);
      return { dryRun: true, files: changed.split("\n") };
    }

    git(dir, ["add", "--", CSS, TEST]);
    git(dir, ["-c", "user.name=ava-worker", "-c", "user.email=ava-worker@users.noreply.github.com",
      "commit", "--quiet", "-m", "fix(a11y): the caption scrim clears 4.5:1 over any photo\n\nThe sweep found a caption at 1.12:1: white text in the transparent end of the\nfigcaption gradient. The plate now starts at 0.88, which is 12.1:1 over the\nbrightest pixel a photograph can hold, and a test computes that floor from the\nstylesheet so the claim is checked on every run."]);

    const { attempts } = pushWithRebase({
      gitRun: (args) => git(dir, args),
      branch,
      note: (line) => process.stdout.write(`${line}\n`),
    });
    const sha = git(dir, ["rev-parse", "--short", "HEAD"]).trim();
    process.stdout.write(`R-021 — pushed ${sha} on attempt ${attempts}\n`);
    return { sha, repo: "shycodelix/shycodelix-site", landed: true };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
