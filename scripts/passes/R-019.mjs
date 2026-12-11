/* ---------------------------------------------------------------------------
   R-019 — the registries are documented, and the document is checked.

   Section 19 asks that adding an integration needs an edit, never a code change.
   That is only true if a reader can find the file and the shape, so this pass
   lands `registry/README.md` and regenerates `docs/SKILLS.md` from the registry.
   The gate is `check:guards`, which now includes `skills-doc --check`, so a stale
   document fails the run instead of shipping.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPO = "https://github.com/shycodelix/avante.git";
const FILES = ["registry/README.md", "docs/SKILLS.md"];
const PUSH_TRIES = 3;

const README = `# The registries

Two files, both data. Nothing in this repo names a skill or an integration in
code, so adding one is an edit here.

## \`registry/skills.json\`

One row per skill: \`name\`, \`when\`, \`keywords\`, \`cost\` (\`cheap\`, \`normal\`,
\`heavy\`), \`applies_to\` (\`chat\`, \`command\`, \`heartbeat\`), \`scope\` (a repo list,
or \`null\` for any repo), and an optional \`group\` when two rows answer the same
question (only the better one is picked).

The router reads it before a pass: at most two skills, cheapest first, narrower
scope wins a tie, and a skill that failed twice is skipped for a day. A pick is
written into the reply as \`skills: name, name\`.

\`docs/SKILLS.md\` is generated from this file: \`node scripts/skills-doc.mjs --write\`.
\`--check\` fails when the two disagree, and \`npm run check:guards\` runs it.

## \`registry/integrations.json\`

One row per integration: \`id\`, \`kind\` (\`bespoke\` or \`mcp\`), \`scopes\`, \`env\`
(variable **names**, never values), \`health\`, \`actions\`, and for an MCP server a
\`command\`.

An MCP server is one row and its command. Add the row, restart nothing, and it
appears in the same list as GitHub and Vercel. \`publicView()\` in
\`packages/avante-engine-sdk/src/integrations.js\` is the only shape that leaves a
process, and it carries a name and a boolean, never a value.
`;

function token() {
  const value = process.env.GH_PAT || process.env.GH_DISPATCH_TOKEN;
  if (!value) throw new Error("no token in the environment: set GH_PAT or GH_DISPATCH_TOKEN");
  return value;
}

function git(cwd, args) {
  return execFileSync(
    "git",
    ["-c", "credential.helper=!f() { echo username=x-access-token; echo \"password=$PASS_TOKEN\"; }; f", ...args],
    { cwd, env: { ...process.env, PASS_TOKEN: token(), GIT_TERMINAL_PROMPT: "0" }, encoding: "utf8" },
  );
}

export default async function pass({ argv = process.argv } = {}) {
  // `--check` runs every gate and stops before the commit: a hand run that
  // proves the pass works without taking the item the worker is meant to land.
  const dryRun = argv.includes("--check");
  const work = mkdtempSync(join(tmpdir(), "ava-R-019-"));
  try {
    git(work, ["clone", "--quiet", REPO, "repo"]);
    const cwd = join(work, "repo");
    const branch = /ref:\s+refs\/heads\/(\S+)\s+HEAD/.exec(
      git(cwd, ["ls-remote", "--symref", "origin", "HEAD"]),
    )?.[1];
    if (!branch) throw new Error("could not read the default branch");

    writeFileSync(join(cwd, "registry", "README.md"), README);
    execFileSync(process.execPath, ["scripts/skills-doc.mjs", "--write"], { cwd, encoding: "utf8" });

    // The gate: the registry validates, the document matches, the router tests pass.
    const gate = execFileSync("npm", ["run", "check:guards"], { cwd, encoding: "utf8", stdio: "pipe" });
    process.stdout.write(gate.split("\n").slice(-3).join("\n") + "\n");

    // `commit -a` stages modified tracked files only. `registry/README.md` is a
    // new file, so `-a` staged nothing and the commit failed with "nothing to
    // commit" — which is how this pass failed in run 48698657127. Stage by name.
    for (const file of FILES) git(cwd, ["add", "--", file]);
    const staged = git(cwd, ["diff", "--cached", "--name-only"]).trim();
    if (!staged) throw new Error(`nothing to land: ${FILES.join(", ")} are already at their generated content`);

    if (dryRun) {
      process.stdout.write(`R-019 — would land ${staged.split("\n").join(", ")}\n`);
      return { dryRun: true, files: staged.split("\n") };
    }

    git(cwd, ["-c", "user.name=ava-worker", "-c", "user.email=ava-worker@users.noreply.github.com",
      "commit", "--quiet", "-m", "docs(skills): the registries are documented, and the doc is checked\n\nAdding a skill or an MCP server is an edit to a JSON row. This says where the\nrows are, what each field means, and how the document is kept honest."]);
    for (const file of FILES) if (!existsSync(join(cwd, file))) throw new Error(`${file} is missing after the pass`);

    for (let attempt = 1; attempt <= PUSH_TRIES; attempt += 1) {
      git(cwd, ["fetch", "--quiet", "origin", branch]);
      try {
        git(cwd, ["rebase", "--quiet", `origin/${branch}`]);
        git(cwd, ["push", "--quiet", "origin", `HEAD:${branch}`]);
        const sha = git(cwd, ["rev-parse", "--short", "HEAD"]).trim();
        process.stdout.write(`R-019 — pushed ${sha}\n`);
        return { sha, repo: "shycodelix/avante", landed: true };
      } catch (error) {
        if (attempt === PUSH_TRIES) {
          const out = [error.stdout, error.stderr].filter(Boolean).join("\n").trim().split("\n").slice(-8).join("\n");
          throw new Error(`could not push after ${PUSH_TRIES} tries\n${out}`);
        }
      }
    }
    throw new Error("unreachable");
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
