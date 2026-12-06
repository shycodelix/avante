/* ---------------------------------------------------------------------------
   pin-guard — a pin is only a pin if git can resolve it.

   A 40-character string is not a commit. The failure this exists for is a lock
   written from a short hash someone completed by hand: it reads as pinned, every
   diff looks right, and the first `cargo fetch` or CI checkout fails somewhere
   else entirely. So every revision this repository writes into a consumer lock,
   a consumer stamp or its own build stamp goes through `assertRevision`, which
   asks git rather than trusting the string.
   --------------------------------------------------------------------------- */

import { execFileSync } from "node:child_process";

const FULL_REVISION = /^[0-9a-f]{40}$/;

/** The commit a revision names, from the checkout's own object database. */
export function resolveCommit(revision, cwd) {
  const text = String(revision ?? "").trim();
  if (!text) return { ok: false, commit: null, reason: "is empty" };
  if (!FULL_REVISION.test(text)) {
    return {
      ok: false,
      commit: null,
      reason: `"${text}" is not a full 40-character sha (a short hash is a guess, not a pin)`,
    };
  }
  try {
    const resolved = execFileSync("git", ["rev-parse", "--verify", "--quiet", `${text}^{commit}`], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (resolved !== text) {
      return { ok: false, commit: null, reason: `${text} resolves to ${resolved}, not to itself` };
    }
    return { ok: true, commit: resolved, reason: null };
  } catch {
    return {
      ok: false,
      commit: null,
      reason: `${text} is not a commit in ${cwd} — fetch it or pin one that exists`,
    };
  }
}

/**
 * Whether a commit is on a ref, or `null` when that ref does not exist here.
 *
 * `null` is not success: a checkout without `origin/master` cannot answer the
 * question, and a caller reporting reachability has to say so rather than pass.
 */
export function onRef(revision, ref, cwd) {
  try {
    execFileSync("git", ["rev-parse", "--verify", "--quiet", ref], { cwd, stdio: "ignore" });
  } catch {
    return null;
  }
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", revision, ref], { cwd, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** Throws unless `revision` is a full sha of a commit this checkout has. */
export function assertRevision(revision, label, { cwd } = {}) {
  const check = resolveCommit(revision, cwd);
  if (!check.ok) throw new Error(`${label}: ${check.reason}`);
  return check.commit;
}

/**
 * Everything a scan needs to say about one pin: does it exist, and is it on the
 * fetched remote. `ref` defaults to the ref this workspace fetches into.
 */
export function describePin(revision, { cwd, ref = "FETCH_HEAD" } = {}) {
  const check = resolveCommit(revision, cwd);
  if (!check.ok) return { revision, ok: false, reason: check.reason, reachable: null };
  return { revision, ok: true, reason: null, reachable: onRef(check.commit, ref, cwd) };
}

/** One line a human can read, for a scan or an error message. */
export function describePinLine(entry) {
  if (!entry.ok) return `unreachable — ${entry.reason}`;
  if (entry.reachable === true) return "on the fetched remote";
  if (entry.reachable === false) return "exists here but is not on the fetched remote";
  return "exists here; reachability not checked (no remote ref)";
}
