/* ---------------------------------------------------------------------------
   Pushing a pass's commit without losing a race.

   `engine.yml`'s rebuild commit fires on nearly every push to `master`, so a pass
   that clones, gates for two minutes and then pushes will sometimes be behind by
   one commit. That is not a failure of the work; it is a fast-forward that needs
   a fetch, a rebase and one more try.

   This is the one place that logic lives, so every pass behaves the same way and
   the refusal text is never swallowed.
   --------------------------------------------------------------------------- */

/** How many times a rejected push is retried after a rebase. */
export const PUSH_TRIES = 3;

/**
 * Fetch, rebase onto the remote branch, push. Retry, then fail with git's words.
 *
 * `gitRun(args)` must be the caller's git with credentials already attached.
 * Nothing here prints a token: git's own output never carries one, because the
 * credential helper answers on stdin, not in the URL.
 */
export function pushWithRebase({ gitRun, branch, tries = PUSH_TRIES, note = () => {}, sleep = () => {} }) {
  let last = "";
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    try {
      // The refspec is explicit and forced on purpose: a plain `git fetch origin
      // master` sometimes leaves `origin/master` at its old commit, so the rebase
      // below becomes a no-op and the push is refused while the work looks clean.
      gitRun(["fetch", "--quiet", "origin", `${branch}:refs/remotes/origin/${branch}`, "--force"]);
      // A previous attempt may have left a rebase half done; start clean.
      try {
        gitRun(["rebase", "--abort"]);
      } catch {
        /* no rebase in progress, which is the normal case */
      }
      gitRun(["rebase", "--quiet", `origin/${branch}`]);
      gitRun(["push", "--quiet", "origin", `HEAD:${branch}`]);
      return { pushed: true, attempts: attempt };
    } catch (error) {
      const text = [error?.stdout, error?.stderr, error?.message]
        .filter(Boolean)
        .join("\n")
        .trim();
      last = text || String(error);
      note(`push attempt ${attempt} of ${tries} failed:\n${last}`);
      // Leave a rebase half done and the next attempt only fails harder.
      try {
        gitRun(["rebase", "--abort"]);
      } catch {
        /* nothing to abort */
      }
      if (attempt < tries) sleep(attempt * 5000);
    }
  }
  // Git's own refusal, whole: a pass that fails says why, not "push failed".
  throw new Error(`push to ${branch} was refused ${tries} times\n${last}`);
}
