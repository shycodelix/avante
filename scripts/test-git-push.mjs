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

/* The bug that made three green rebuilds look red: the branch moved between
   this job's rebase and its push. The retry must read the branch again and
   replay onto it, and the log must say which attempt it is on. */
test("a push that lands mid-run does not fail the job", () => {
  const notes = [];
  // The remote, and the commit this job has replayed onto: two heads that can
  // disagree for one instant, which is the whole bug.
  let remote = "r1";
  let originMaster = "r1"; // what refs/remotes/origin/master says right now
  let integrated = "r1";
  let landed = false;
  const gitRun = (args) => {
    if (args[0] === "fetch") {
      originMaster = remote;
      return;
    }
    if (args[0] === "rebase") {
      if (args[1] !== "--abort") integrated = originMaster;
      return;
    }
    if (args[0] === "push") {
      if (integrated !== remote) {
        const error = new Error("Command failed: git push");
        error.stderr = "! [rejected] master -> master (non-fast-forward)";
        throw error;
      }
    }
  };
  const out = pushWithRebase({
    gitRun,
    branch: "master",
    note: (line) => notes.push(line),
    sleep: () => {},
    // The other writer's push lands between this job's fetch and its push.
    afterFetch: () => {
      if (landed) return;
      landed = true;
      remote = "r2";
    },
  });
  assert.equal(out.pushed, true);
  assert.equal(out.attempts, 2, "the second attempt carries it");
  assert.match(notes[0], /push attempt 1 of 3/, "the first line names the attempt before it tries");
  assert.match(notes[1], /push attempt 1 of 3 failed \(the branch moved under us\)/);
  assert.match(notes[2], /push attempt 2 of 3/);
});

test("a push that works first time still says which attempt it is", () => {
  const notes = [];
  const out = pushWithRebase({ gitRun: () => {}, branch: "master", note: (line) => notes.push(line) });
  assert.equal(out.attempts, 1);
  assert.equal(notes.length, 1);
  assert.match(notes[0], /push attempt 1 of 3: fetch, rebase onto origin\/master, push/);
});
