/* ---------------------------------------------------------------------------
   Publishing a consumer change as a patch set.

   A pass that runs here holds `avante`'s token and nothing else. Run 48704459589
   proved what that means: `git push` to `shycodelix-site` answers

       remote: Permission to shycodelix/shycodelix-site.git denied to github-actions[bot]

   so a pass can never write a consumer repo, and asking for a secret to fix that
   is asking for a secret the route does not need. The route the last three site
   changes landed on is the right one, and this is it, in one place:

     1. read the consumer (a shallow clone, never written to remotes);
     2. make the change and run the gate there;
     3. cut `patches/<name>/000N/<slug>.patch` and a README into this repo;
     4. prove the patch on a clean tree of the same head with `git apply --check`;
     5. commit and push **this** repo only.

   Success therefore means "the patch set is published and proven against head X".
   The row is marked `[x]` by whoever lands it, with the consumer's own commit.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { pushWithRebase } from "./git-push.mjs";
import { readToken } from "./git-token.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Git in a clone, with the token attached as an env value, never in a URL. */
export function git(cwd, args, env = process.env) {
  return execFileSync("git", [
    "-c",
    "credential.helper=!f() { echo username=x-access-token; echo \"password=$PASS_TOKEN\"; }; f",
    ...args,
  ], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    // A patch that carries share cards is megabytes of base85: the default 1 MB
    // limit kills the diff of a set with a few PNGs in it.
    maxBuffer: 256 * 1024 * 1024,
    env: { ...env, PASS_TOKEN: readToken(env) },
  });
}

/**
 * Publish one patch set.
 *
 * `write(dir)` edits the clone. `gate(dir)` runs the checks and throws on a
 * failure, and it runs **before** a patch file exists: a failed gate publishes
 * nothing and the pass exits non-zero.
 */
export function publishPatchSet({
  name,
  slug,
  consumer,
  write,
  gate = () => {},
  readme,
  root = ROOT,
  // This repository's default branch. A pass that pushed to `main` here would
  // create a second branch and land nothing.
  branch = "master",
  note = (line) => process.stdout.write(`${line}\n`),
  seq = "0001",
  dry = false,
  // Patch files from this repository that this one builds on, applied in order
  // before `write`. A two-commit change is two patch sets, and the second one
  // only applies on top of the first.
  prior = [],
  // Paths the gate creates but the change does not own: a build's output is not
  // part of a source change, and staging it would put a whole `out/` in the diff.
  exclude = [],
}) {
  const cwd = mkdtempSync(join(tmpdir(), `${name}-`));
  try {
    git(cwd, ["clone", "--quiet", "--depth", "1", `https://github.com/${consumer}`, "consumer"]);
    const dir = join(cwd, "consumer");
    const head = git(dir, ["rev-parse", "--short", "HEAD"]).trim();

    for (const patchFile of prior) git(dir, ["apply", join(root, patchFile)]);
    let base = head;
    if (prior.length) {
      // The base this patch is cut against is head + the patches before it, so
      // the proof below resets to that, not to head.
      git(dir, ["add", "-A"]);
      git(dir, ["-c", "user.name=ava-worker", "-c", "user.email=ava-worker@users.noreply.github.com",
        "commit", "--quiet", "-m", `base for ${name} ${seq}`]);
      base = git(dir, ["rev-parse", "HEAD"]).trim();
    }

    write(dir);
    gate(dir);

    // Stage so a new file is in the diff: `git diff` alone never shows untracked.
    git(dir, ["add", "-A", "--", ".", ...exclude.map((path) => `:(exclude)${path}`)]);
    const files = git(dir, ["diff", "--cached", "--name-only"]).trim().split("\n").filter(Boolean);
    if (!files.length) throw new Error(`${name}: the change produced no diff in ${consumer} at ${head}`);
    // `--binary` because a share card is a PNG: without it the diff carries
    // "Binary files differ" and the patch applies to a tree with no card in it.
    const patch = git(dir, ["diff", "--cached", "--binary", "--no-color"]);

    const out = join(root, "patches", name, seq);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, `${slug}.patch`), patch);

    // The proof: the patch applies to a clean tree of the same base.
    git(dir, ["reset", "--hard", "--quiet", base]);
    git(dir, ["clean", "-fdq"]);
    git(dir, ["apply", "--check", join(out, `${slug}.patch`)]);
    // And it is the whole change: applying it to the clean tree, then diffing,
    // must reproduce the same patch text.
    git(dir, ["apply", join(out, `${slug}.patch`)]);
    git(dir, ["add", "-A"]);
    const replayed = git(dir, ["diff", "--cached", "--binary", "--no-color"]);
    if (replayed !== patch) throw new Error(`${name}: the patch does not replay to itself on ${head}`);
    git(dir, ["reset", "--hard", "--quiet", base]);

    writeFileSync(join(out, "README.md"), readme({ consumer, head, files, slug, seq }));

    if (dry) {
      // `--check`: every gate and the apply proof run; nothing is committed.
      note(`${name} — would publish patches/${name}/${seq}/${slug}.patch`);
      note(`${name} — checked against ${consumer} at ${head}`);
      note(`${name} — files: ${files.join(", ")}`);
      return { dry: true, patch: `patches/${name}/${seq}/${slug}.patch`, consumer, consumerHead: head, files };
    }

    git(root, ["add", "--", `patches/${name}/${seq}`]);
    const staged = git(root, ["diff", "--cached", "--name-only"]).trim();
    if (!staged) {
      note(`${name}: the patch set is unchanged, nothing to publish`);
    } else {
      git(root, ["-c", "user.name=ava-worker", "-c", "user.email=ava-worker@users.noreply.github.com",
        "commit", "--quiet", "-m", `patches: publish ${name} ${seq} for ${consumer} at ${head}`]);
    }

    const { attempts } = pushWithRebase({ gitRun: (args) => git(root, args), branch, note });
    const sha = git(root, ["rev-parse", "--short", "HEAD"]).trim();

    note(`${name} — published ${sha} on attempt ${attempts}`);
    note(`${name} — patch: patches/${name}/${seq}/${slug}.patch`);
    note(`${name} — checked against ${consumer} at ${head}`);
    note(`${name} — files: ${files.join(", ")}`);

    return {
      sha,
      repo: "shycodelix/avante",
      landed: true,
      published: true,
      patch: `patches/${name}/${seq}/${slug}.patch`,
      consumer,
      consumerHead: head,
      files,
    };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

/** The text a patch set's README always carries, so a reader knows what it is. */
export function baseReadme({ title, body }) {
  return ({ consumer, head, files, slug, seq }) => `# ${seq} — ${title}

Consumer: \`${consumer}\` at **\`${head}\`**. Patch: \`${slug}.patch\`.
Files: ${files.map((f) => `\`${f}\``).join(", ")}.

${body}

## How this was checked

- \`git apply --check\` on a clean tree of \`${head}\` — ok.
- The patch replays to itself: apply, diff, compare — identical.
- A failed gate publishes nothing and the pass exits non-zero.

This pass publishes a patch set into \`shycodelix/avante\`. It does not push to the
consumer: its token has no rights there (run \`48704459589\`). The item is marked
\`[x]\` by whoever lands the patch, with the consumer's own commit as the proof.
`;
}
