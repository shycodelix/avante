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

/**
 * Is `revision` on any branch the remote serves? `FETCH_HEAD` answers a narrower
 * question — "on the ref the last fetch happened to touch" — so a pin on a
 * feature branch read as unreachable while the remote served it fine. Any
 * remote-tracking branch is the honest test; `null` means this checkout has no
 * remote refs to ask.
 */
export function onAnyRemoteRef(revision, cwd) {
  try {
    const refs = execFileSync("git", ["for-each-ref", "--count=1", "refs/remotes"], { cwd, encoding: "utf8" });
    if (!refs.trim()) return null;
    const out = execFileSync("git", ["branch", "-r", "--contains", revision], { cwd, encoding: "utf8" });
    return out.trim().length > 0;
  } catch {
    return null;
  }
}

/* ---------- the commit a pin moves to ---------- */

/** The commit a revision names, or `null`. A lookup, not a pin: a short name is fine. */
function revParse(revision, cwd) {
  try {
    return (
      execFileSync("git", ["rev-parse", "--verify", "--quiet", `${revision}^{commit}`], {
        cwd,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim() || null
    );
  } catch {
    return null;
  }
}

/** Every `sha<TAB>ref` the remote advertises now; `null` when it cannot be asked. */
function lsRemoteTips(cwd, remote) {
  try {
    const out = execFileSync("git", ["ls-remote", "--quiet", remote], { cwd, encoding: "utf8" });
    return out
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [sha, ref] = line.split("\t");
        return { sha, ref };
      })
      .filter((entry) => entry.sha && entry.ref);
  } catch {
    return null;
  }
}

/** Fetch one ref into `FETCH_HEAD`; `false` when the remote will not serve it. */
function fetchRef(cwd, remote, ref) {
  try {
    execFileSync("git", ["fetch", "--quiet", "--no-tags", remote, ref], { cwd, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/**
 * The commit `value` names on `remote`, asked of the remote.
 *
 * A tracking ref is a cache. This workspace fetched with no refspec, so
 * `origin/master` still named a commit the default branch had left sixty
 * commits behind, and a release cut from it moved every consumer backwards.
 * `--at` therefore lists the remote's refs and fetches the answer, and a name
 * the remote does not serve is a refusal rather than a silent fall-back.
 */
export function resolveRemoteTarget(value, { cwd, remote = "origin" } = {}) {
  const text = String(value ?? "").trim();
  if (!text) return { ok: false, commit: null, reason: "is empty", fresh: false };
  const tips = lsRemoteTips(cwd, remote);
  if (tips === null) return { ok: false, commit: null, reason: `${remote} cannot be reached`, fresh: false };

  if (FULL_REVISION.test(text)) {
    // `ls-remote` lists tips only, so an older commit is absent from it and the
    // remote is asked for the object itself. A remote that refuses a bare sha
    // is ordinary; the full fetch is the fallback, and the object is the answer.
    if (!fetchRevision(cwd, remote, text) && !fetchRemote(cwd, remote)) {
      return { ok: false, commit: null, reason: `${remote} refused to serve ${text}`, fresh: false };
    }
    if (!revParse(text, cwd)) {
      return { ok: false, commit: null, reason: `${remote} does not serve ${text}`, fresh: false };
    }
    const tip = tips.find((entry) => entry.sha === text);
    return { ok: true, commit: text, reason: null, fresh: true, ref: tip?.ref ?? null };
  }

  const wanted = text.startsWith("refs/") ? [text] : [`refs/heads/${text}`, `refs/tags/${text}`, text];
  const tip = wanted.map((ref) => tips.find((entry) => entry.ref === ref)).find(Boolean) ?? null;
  if (!tip) return { ok: false, commit: null, reason: `${remote} has no ${text}`, fresh: false };
  if (!fetchRef(cwd, remote, tip.ref)) {
    return { ok: false, commit: null, reason: `${remote} refused to fetch ${tip.ref}`, fresh: false };
  }
  const commit = revParse("FETCH_HEAD", cwd);
  if (!commit) {
    return { ok: false, commit: null, reason: `${remote} served ${tip.ref} without a commit`, fresh: false };
  }
  return { ok: true, commit, reason: null, fresh: true, ref: tip.ref };
}

/** When a commit was made, as ISO 8601; `null` when it cannot be read. */
export function commitDate(revision, cwd) {
  try {
    return (
      execFileSync("git", ["log", "-1", "--format=%cI", `${revision}^{commit}`], { cwd, encoding: "utf8" }).trim() ||
      null
    );
  } catch {
    return null;
  }
}

/**
 * Why moving a pin to `target` would go backwards, or `null` when it would not.
 *
 * A pin records a commit, and a commit the pinned one already contains is older
 * by definition: the family once took an engine sixty commits behind the
 * default branch because `--at` was read from a stale ref, and nothing
 * objected. This is the objection — both commits and both dates, so a person
 * can see which way the clock runs.
 */
export function backwardsPin(target, pin, cwd) {
  if (!target || !pin || target === pin) return null;
  try {
    execFileSync("git", ["merge-base", "--is-ancestor", target, pin], { cwd, stdio: "ignore" });
  } catch {
    return null;
  }
  let commits = null;
  try {
    const count = Number(
      execFileSync("git", ["rev-list", "--count", `${target}..${pin}`], { cwd, encoding: "utf8" }).trim(),
    );
    if (Number.isFinite(count)) commits = count;
  } catch {
    commits = null;
  }
  return { target, pin, commits, targetDate: commitDate(target, cwd), pinDate: commitDate(pin, cwd) };
}

/**
 * The default answer to "can a consumer fetch this?": a cached remote branch
 * first, then — only when asked to refresh — the commit itself, because GitHub
 * serves any sha reachable from a ref.
 */
function defaultReachable(commit, cwd, remote, refresh) {
  const any = onAnyRemoteRef(commit, cwd);
  if (any === true) return true;
  if (any === null) return onRef(commit, "FETCH_HEAD", cwd);
  if (refresh && fetchRevision(cwd, remote, commit)) return true;
  return false;
}

/** Throws unless `revision` is a full sha of a commit this checkout has. */
export function assertRevision(revision, label, { cwd } = {}) {
  const check = resolveCommit(revision, cwd);
  if (!check.ok) throw new Error(`${label}: ${check.reason}`);
  return check.commit;
}

/** Fetch `remote` into this checkout; `false` when it cannot be reached. */
function fetchRemote(cwd, remote) {
  try {
    execFileSync("git", ["fetch", "--quiet", "--prune", remote], { cwd, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/**
 * Fetch one commit by sha; `false` when the remote refuses it.
 *
 * A pin to a commit this checkout has never fetched is not the same failure as
 * an invented sha: the object is missing, not wrong. Asking for that object is
 * cheaper than fetching every branch, and the answer says which case it is.
 * Remotes may refuse a sha they do not advertise (GitHub accepts a reachable
 * one), so a refusal proves nothing on its own — the caller still checks.
 */
function fetchRevision(cwd, remote, revision) {
  try {
    execFileSync("git", ["fetch", "--quiet", "--no-tags", remote, revision], { cwd, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/**
 * Everything a scan needs to say about one pin: does it exist, and is it on the
 * fetched remote. `ref` defaults to the ref this workspace fetches into.
 *
 * `refresh` turns a miss into a question rather than a verdict. The ref is a
 * cache: pin a commit this workspace has just pushed and `FETCH_HEAD` still
 * names the commit before it, so a scan that never fetches calls a pin
 * unreachable for a revision the remote has served for hours. Fetching once and
 * asking again separates "the cache was behind" from "the remote does not have
 * it", and `stale` says which one happened.
 */
export function describePin(revision, { cwd, ref = null, remote = "origin", refresh = false } = {}) {
  const text = String(revision ?? "").trim();
  let fetched = null;
  let check = resolveCommit(text, cwd);
  if (!check.ok && refresh && FULL_REVISION.test(text)) {
    // One object first: cheaper than every branch. A remote that will not serve
    // a bare sha is common (a non-tip sha is refused by default), so the full
    // fetch stays as the fallback, and `fetched` says which one found it.
    if (fetched === null) fetched = fetchRevision(cwd, remote, text) ? "sha" : null;
    if (fetched === null) fetched = fetchRemote(cwd, remote) ? "refs" : null;
    if (fetched !== null) check = resolveCommit(text, cwd);
  }
  if (!check.ok) {
    return { revision, ok: false, reason: check.reason, reachable: null, stale: false, fetched: null };
  }
  const reachable = ref === null ? defaultReachable(check.commit, cwd, remote, refresh) : onRef(check.commit, ref, cwd);
  if (reachable === true || !refresh) {
    return { revision, ok: true, reason: null, reachable, stale: false, fetched };
  }
  if (!fetchRemote(cwd, remote)) {
    return { revision, ok: true, reason: null, reachable, stale: false, fetched, fetchFailed: true };
  }
  const after = ref === null ? defaultReachable(check.commit, cwd, remote, true) : onRef(check.commit, ref, cwd);
  return { revision, ok: true, reason: null, reachable: after, stale: after === true, fetched };
}

/** One line a human can read, for a scan or an error message. */
export function describePinLine(entry) {
  if (!entry.ok) return `unreachable — ${entry.reason}`;
  if (entry.fetched === "sha") return "was not in this checkout; fetched the commit itself";
  if (entry.fetched === "refs") return "was not in this checkout; fetched the remote for it";
  if (entry.reachable === true && entry.stale) {
    return "on the fetched remote after fetching (the cached ref was stale)";
  }
  if (entry.reachable === true) return "on the fetched remote";
  if (entry.reachable === false && entry.fetchFailed) {
    return "exists here; the remote refused a fetch, so reachability is unknown";
  }
  if (entry.reachable === false) return "exists here but the remote does not serve it";
  return "exists here; reachability not checked (no remote ref)";
}
