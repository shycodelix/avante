/* ---------------------------------------------------------------------------
   The credential a pass uses, read from the environment, never asked for.

   A pass runs inside a workflow, and that job already holds `github.token` with
   Contents: write. Asking Andy for a repo secret when the token is sitting in
   the environment adds a secret for no gain, so `GITHUB_TOKEN` is the last
   fallback and the normal one. Nothing here prints or returns a token to a log.
   --------------------------------------------------------------------------- */

/** The variable names a pass will accept, in the order it prefers them. */
export const TOKEN_ENV = ["GH_PAT", "GH_DISPATCH_TOKEN", "GITHUB_TOKEN"];

/**
 * The first token present, or a throw that names every variable it looked for.
 *
 * The message lists the names, never a value: an error that echoes a secret is
 * how a secret ends up in a log.
 */
export function readToken(env = process.env) {
  for (const name of TOKEN_ENV) {
    const value = env[name];
    if (typeof value === "string" && value.trim()) return value;
  }
  throw new Error(`no token in the environment: set one of ${TOKEN_ENV.join(", ")}`);
}
