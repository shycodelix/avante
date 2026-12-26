/* Shared skill root boundary: normalize separators with vendored normalize-path, check absolute paths with vendored path-is-absolute, then check inside with vendored is-path-inside. */
import { resolve } from "node:path";
import normalizePathBase from "../../../vendor/normalize-path/index.js";
import pathIsAbsoluteBase from "../../../vendor/path-is-absolute/index.js";
import { isPathInside } from "./is-path-inside.js";

/** True when a relative path is non-empty, not absolute and has no parent traversal segment. */
export function isSafeRelativePath(value) {
  const path = normalizePathBase(String(value ?? "")).trim();
  if (!path) return false;
  if (pathIsAbsoluteBase.posix(path) || pathIsAbsoluteBase.win32(path)) return false;
  return !/^[A-Za-z]:/.test(path) && !path.split("/").includes("..");
}

/** Resolve a relative path under root; null when it escapes, is absolute or equals the root. */
export function resolveWithinRoot(root, target) {
  if (!isSafeRelativePath(target)) return null;
  const base = resolve(String(root ?? ""));
  const full = resolve(base, normalizePathBase(String(target ?? "")).trim());
  return full !== base && isPathInside(full, base) ? full : null;
}
