/* ---------------------------------------------------------------------------
   R-010 — the esports live stats block, landed in `shycodelix/avanteesports`.

   A pass runs unattended, so it is written to be safe by default:

   - the target repo is cloned fresh, and its head is read before anything else;
   - the patch is applied with `git apply`, which refuses a tree it does not
     match instead of half-applying one;
   - every gate must pass before the commit exists: `npm ci`, typecheck, eslint
     on the touched files, and `npm run build`. A page nobody built is a page
     nobody checked;
   - a failed gate pushes nothing and throws, so the worker releases the claim
     and writes the reason;
   - the push rebases onto the target's head first, because the same race that
     hit `engine.yml` will hit a pass;
   - the token comes from the environment and goes to git through a credential
     helper, never through argv, and is never printed or written to a file.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const REPO = "https://github.com/shycodelix/avanteesports.git";
const PATCH = "patches/esports-live-stats/0001/live-stats.patch";
const TOUCHED = ["src/components/live-stats.tsx", "src/lib/esports/summary.ts", "src/app/matches/page.tsx"];

/** How many times a rejected push is retried after a rebase. */
const PUSH_TRIES = 3;

function token() {
  const value = process.env.GH_PAT || process.env.GH_DISPATCH_TOKEN;
  if (!value) throw new Error("no token in the environment: set GH_PAT or GH_DISPATCH_TOKEN");
  return value;
}

/** A git invocation that never sees the token in its arguments. */
function git(cwd, args, env) {
  return execFileSync(
    "git",
    ["-c", `credential.helper=!f() { echo username=x-access-token; echo "password=$PASS_TOKEN"; }; f`, ...args],
    { cwd, env: { ...env, PASS_TOKEN: token(), GIT_TERMINAL_PROMPT: "0" }, encoding: "utf8" },
  );
}

function npm(cwd, args) {
  // `--no-audit --no-fund` keeps the log short; nothing here installs a licence.
  return execFileSync("npm", args, { cwd, encoding: "utf8", env: process.env, stdio: "pipe" });
}

function gate(cwd, env, label, fn) {
  process.stdout.write(`R-010 — ${label}\n`);
  try {
    fn();
  } catch (error) {
    // The gate output is the reason the claim will carry, so keep its tail.
    const out = [error.stdout, error.stderr].filter(Boolean).join("\n").trim().split("\n").slice(-25).join("\n");
    throw new Error(`${label} failed\n${out}`);
  }
}

export default async function pass({ root }) {
  const work = mkdtempSync(join(tmpdir(), "ava-R-010-"));
  const env = { ...process.env };
  try {
    git(work, ["clone", "--quiet", REPO, "site"], { ...env, PASS_TOKEN: token() });
    const cwd = join(work, "site");
    const before = git(cwd, ["rev-parse", "HEAD"], env).trim();
    // Read the default branch instead of assuming it: this repo is `main`, and a
    // pass that guesses `master` fails only after the expensive gates have run.
    const symref = git(cwd, ["ls-remote", "--symref", "origin", "HEAD"], env);
    const branch = /ref:\s+refs\/heads\/(\S+)\s+HEAD/.exec(symref)?.[1];
    if (!branch) throw new Error("could not read the target repo's default branch");
    process.stdout.write(`R-010 — default branch ${branch}\n`);
    process.stdout.write(`R-010 — target head ${before.slice(0, 7)}\n`);

    gate(cwd, env, "git apply", () => {
      execFileSync("git", ["apply", "--index", resolve(root, PATCH)], { cwd, encoding: "utf8" });
    });

    gate(cwd, env, "npm ci", () => npm(cwd, ["ci", "--no-audit", "--no-fund"]));
    gate(cwd, env, "npm run typecheck", () => npm(cwd, ["run", "typecheck"]));
    gate(cwd, env, "eslint", () => execFileSync("npx", ["eslint", ...TOUCHED], { cwd, encoding: "utf8" }));
    // The build is the gate that would have caught a page that does not render.
    gate(cwd, env, "npm run build", () => npm(cwd, ["run", "build"]));

    // A build writes into the tree; only the patch may be committed.
    git(cwd, ["reset", "--quiet"], env);
    for (const file of TOUCHED) git(cwd, ["add", "--", file], env);
    const staged = git(cwd, ["diff", "--cached", "--name-only"], env).trim();
    if (!staged) throw new Error("the patch applied but staged no change");

    git(cwd, ["-c", "user.name=ava-worker", "-c", "user.email=ava-worker@users.noreply.github.com",
      "commit", "--quiet", "-m",
      "feat(matches): a live stats block that counts provider rows\n\n" +
      "Counts, one feed row per provider and the best records from completed\n" +
      "matches. A board with no data says so instead of printing zeros."], env);

    for (let attempt = 1; attempt <= PUSH_TRIES; attempt += 1) {
      // Read the head again: another push may have landed while the gate ran.
      git(cwd, ["fetch", "--quiet", "origin", branch], env);
      try {
        git(cwd, ["rebase", "--quiet", `origin/${branch}`], env);
        git(cwd, ["push", "--quiet", "origin", `HEAD:${branch}`], env);
        const sha = git(cwd, ["rev-parse", "--short", "HEAD"], env).trim();
        process.stdout.write(`R-010 — pushed ${sha} to avanteesports\n`);
        return { sha, repo: "shycodelix/avanteesports", landed: true };
      } catch (error) {
        if (attempt === PUSH_TRIES) {
          const out = [error.stdout, error.stderr].filter(Boolean).join("\n").trim().split("\n").slice(-10).join("\n");
          throw new Error(`could not push after ${PUSH_TRIES} tries\n${out}`);
        }
        process.stdout.write(`R-010 — push ${attempt} rejected, rebasing and retrying\n`);
      }
    }
    throw new Error("unreachable");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
