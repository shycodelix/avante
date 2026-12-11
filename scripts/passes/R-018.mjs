/* ---------------------------------------------------------------------------
   R-018 — the site's lint was shallow.

   R-011 landed nine core rules and reported 0 findings. That number was about
   nine rules: the rules that find an unused binding, an undefined name, a
   shadowed one, a loose `==`, a `var` or a `let` that never changes were never
   on. Turning them on, with the globals the site actually runs with, finds
   **327** in the site's own source at `d424e57` — 620 more sit in vendored
   third-party skill assets and wasm-bindgen output, which this pass leaves
   alone because the next vendor or build would overwrite an edit.

   Two commits, in order, as the item says:

     0001  the config: the six rules, the globals, and two exemptions, each with
           its reason written down (the JSX blind spot, and the generated and
           vendored trees).
     0002  the findings: every one of the 327 fixed or removed, so `eslint .`
           exits 0 with the six rules on. The worst of them was real code, not
           style — `components/Tetris.js` read `canvas` in the key handler,
           where that name lives inside the draw effect, so the first keypress
           threw a ReferenceError.

   The gate is `npm ci`, `eslint .`, `npm test` (475) and `npm run build:export`,
   run in the clone before anything is cut. A failed gate publishes nothing.

   It publishes; it never pushes to the site. Run 48704459589 is why.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { copyFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { ROOT, baseReadme, publishPatchSet } from "../lib/publish-patch.mjs";

const CONSUMER = "shycodelix/shycodelix-site";
const CONFIG = join(ROOT, "scripts/passes/data/site-eslint-config.js");
const FIX = join(ROOT, "scripts/passes/data/site-lint-fix.patch");
const ESLINT = "eslint@9.39.2";

const EXPECTED = {
  "no-unused-vars": ["error"],
  "no-undef": ["error"],
  "no-shadow": ["error"],
  eqeqeq: ["error"],
  "no-var": ["error"],
  "prefer-const": ["error"],
};

/** Run a command in the clone, with its output on stdout, and throw on a failure. */
function run(dir, command, args) {
  process.stdout.write(execFileSync(command, args, { cwd: dir, encoding: "utf8" }));
}

/** eslint's own resolver, so the check is what the config does, not what it says. */
function printConfig(dir, file) {
  return JSON.parse(
    execFileSync("npx", ["--yes", ESLINT, "--print-config", file], {
      cwd: dir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    }),
  );
}

export default async function pass({ argv = process.argv } = {}) {
  const dry = argv.includes("--check");

  const config = await publishPatchSet({
    name: "site-lint-rules",
    slug: "site-lint-config",
    seq: "0001",
    consumer: CONSUMER,
    dry,
    write(dir) {
      copyFileSync(CONFIG, join(dir, "eslint.config.js"));
    },
    gate(dir) {
      // The config commit cannot be lint-clean on its own: that is what the
      // second commit is for. What this proves is that the six rules are on, and
      // that the JSX exemption is the narrow one, resolved by eslint itself.
      for (const [file, expect] of [
        ["components/Desktop.js", { vars: true }],
        ["lib/llm/router.js", { vars: false }],
        ["scripts/test-worker.mjs", { vars: false }],
      ]) {
        const resolved = printConfig(dir, file);
        for (const rule of Object.keys(EXPECTED)) {
          const setting = resolved.rules[rule];
          const value = Array.isArray(setting) ? setting[0] : setting;
          // `--print-config` answers a severity number, not the word.
          if (value !== "error" && value !== 2) {
            throw new Error(`${file}: ${rule} resolves to ${String(setting)}, not error`);
          }
        }
        const unused = resolved.rules["no-unused-vars"];
        const exempt = Array.isArray(unused) && unused[1]?.varsIgnorePattern === "^[A-Z]";
        if (exempt !== expect.vars) {
          throw new Error(`${file}: the JSX exemption is ${exempt ? "on" : "off"}, and the config says ${expect.vars ? "on" : "off"}`);
        }
        process.stdout.write(`${file}: six rules on, JSX exemption ${exempt ? "on" : "off"}\n`);
      }
    },
    readme: baseReadme({
      title: "the six lint rules the site was not running",
      body: `R-011's "0 findings" was nine core rules, not zero faults. This commit turns
on the six that find one — \`no-unused-vars\`, \`no-undef\`, \`no-shadow\`,
\`eqeqeq\`, \`no-var\`, \`prefer-const\` — and declares the globals they need
(browser, worker, a Playwright page callback and Node) as data in the config, so
no package is added.

Two exemptions, each with its reason in the file:

- \`.claude/**\`, \`.codex/**\` (vendored third-party skill assets) and
  \`public/wasm/**\`, \`public/avante/pkg/**\` (wasm-bindgen and Binaryen output) are
  ignored: this repo does not own those bytes.
- In \`app/\` and \`components/\` the core \`no-unused-vars\` is blind to
  \`<Component />\`, so capitalised vars and args are exempt there. There is no
  \`eslint-plugin-react\` because that would be a new dependency.

This commit on its own leaves findings — the next patch set fixes them.`,
    }),
  });

  const fix = await publishPatchSet({
    name: "site-lint-rules",
    slug: "site-lint-fix",
    seq: "0002",
    consumer: CONSUMER,
    dry,
    prior: [config.patch],
    // The gate builds the site, and `out/` is tracked here, so the build would
    // otherwise put every regenerated chunk in the diff. The rest of a build's
    // output (`.next`, `node_modules`) is already gitignored.
    exclude: ["out"],
    write(dir) {
      // The fix is a diff, not a second copy of 42 files: it is applied to the
      // tree the config commit just made, so the two patches read in order.
      process.stdout.write(execFileSync("git", ["apply", FIX], { cwd: dir, encoding: "utf8" }));
    },
    gate(dir) {
      run(dir, "npm", ["ci", "--no-audit", "--no-fund"]);
      run(dir, "npx", ["--yes", ESLINT, "."]);
      run(dir, "npm", ["test"]);
      run(dir, "npm", ["run", "build:export"]);
      const report = readFileSync(join(dir, "eslint.config.js"), "utf8");
      if (!report.includes("no-shadow")) throw new Error("the config in the clone is not the one this gate expects");
    },
    readme: baseReadme({
      title: "every finding the six rules made, gone",
      body: `327 findings in the site's own source, fixed rather than silenced: no file
joins an ignore list, and no rule is turned down to \`warn\`.

The ones worth naming:

- **\`components/Tetris.js\` — a real bug.** The key handler called
  \`isTopWindow(canvas)\`, and \`canvas\` is declared inside the draw effect, so the
  first keypress threw a ReferenceError. It reads \`canvasRef.current\` now.
- **Dead code, removed.** \`labelTexture\` in \`render3d.js\`, \`cityBackdrop\` in
  \`creator-room/scene.js\`, \`fromLinear\` in \`lib/color.js\`, \`GLUE_URL\` in the
  engine's \`engine.js\`, an unused \`wasm\` cache in the tools worker, and a
  \`statusRequests\` counter no test read.
- **22 shadowed names renamed.** A loop's \`key\` under the gate list's \`key\`, a
  \`size\` vector under the module's own, a \`query\` media query under the search
  box's state, a \`handoff\` parameter under the component's \`handoff\` prop.
- **Eleven \`!=\` left alone on purpose.** Every one was \`x != null\`, which reads
  both \`null\` and \`undefined\`; \`eqeqeq\` runs with \`{ null: "ignore" }\` and says so
  in the config. No other comparison is loose.

Proof, run in this clone before the patch was cut: \`eslint .\` exit 0 with all six
rules on, \`npm test\` 475/475, \`npm run build:export\` green.`,
    }),
  });

  return {
    ...fix,
    patches: [config.patch, fix.patch],
    findings: 327,
  };
}
