/* ---------------------------------------------------------------------------
   The push that loses a race, and the one that never wins.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import test from "node:test";

import { PUSH_TRIES, pushWithRebase } from "./lib/git-push.mjs";

test("a rejected push is rebased and retried, then succeeds", () => {
  const calls = [];
  let pushes = 0;
  const gitRun = (args) => {
    calls.push(args[0]);
    if (args[0] === "push") {
      pushes += 1;
      if (pushes === 1) {
        const error = new Error("Command failed: git push");
        error.stderr = "! [rejected] master -> master (non-fast-forward)";
        throw error;
      }
    }
  };
  const out = pushWithRebase({ gitRun, branch: "master", sleep: () => {} });
  assert.equal(out.pushed, true);
  assert.equal(out.attempts, 2);
  assert.ok(calls.includes("rebase"), "the retry rebases before it pushes again");
  assert.ok(calls.filter((name) => name === "fetch").length >= 2, "it re-reads the remote first");
});

test("when every try is refused, git's own text comes out whole", () => {
  const gitRun = (args) => {
    if (args[0] === "push") {
      const error = new Error("Command failed: git push");
      error.stderr = "! [remote rejected] master (protected branch hook declined)";
      throw error;
    }
  };
  assert.throws(
    () => pushWithRebase({ gitRun, branch: "master", sleep: () => {} }),
    (error) => {
      assert.match(error.message, /refused 3 times/);
      assert.match(error.message, /protected branch hook declined/);
      return true;
    },
  );
  assert.equal(PUSH_TRIES, 3);
});

test("a rebase left half done is aborted before the next try", () => {
  const calls = [];
  let aborted = 0;
  const gitRun = (args) => {
    calls.push(args.join(" "));
    if (args[0] === "rebase" && args[1] === "--abort") {
      aborted += 1;
      return;
    }
    if (args[0] === "push") throw new Error("rejected");
  };
  assert.throws(() => pushWithRebase({ gitRun, branch: "main", sleep: () => {} }));
  assert.ok(aborted >= 2, `aborts: ${aborted}`);
});
