/* ---------------------------------------------------------------------------
   A pass has a credential without anyone adding a secret.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";

import { TOKEN_ENV, readToken } from "./lib/git-token.mjs";

test("the workflow's own token is enough for a pass", () => {
  // The job already carries `github.token`; this is the case that failed in run
  // 48699760998 with "no token in the environment".
  assert.equal(readToken({ GITHUB_TOKEN: "ghs_workflow" }), "ghs_workflow");
});

test("a pat still wins when one is set, and an empty value is not a token", () => {
  assert.equal(readToken({ GH_PAT: "pat", GITHUB_TOKEN: "ghs" }), "pat");
  assert.equal(readToken({ GH_PAT: "", GH_DISPATCH_TOKEN: "   ", GITHUB_TOKEN: "ghs" }), "ghs");
  assert.equal(readToken({ GH_DISPATCH_TOKEN: "dispatch" }), "dispatch");
});

test("no token names every variable it looked for, and never a value", () => {
  assert.throws(
    () => readToken({}),
    (error) => {
      for (const name of TOKEN_ENV) assert.ok(error.message.includes(name), `the error omits ${name}`);
      return true;
    },
  );
});
