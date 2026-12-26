/* Shared skill root boundary: normalize separators with vendored normalize-path, then check with vendored is-path-inside. */
import { resolve } from "node:path";
import normalizePathBase from "../../../vendor/normalize-path/index.js";
import { isPathInside } from "./is-path-inside.js";

/** True when a relative path is non-empty, not absolute and has no parent traversal segment. */
export function isSafeRelativePath(value) {
  const path = normalizePathBase(String(value ?? "")).trim();
  return Boolean(path) && !path.startsWith("/") && !/^[A-Za-z]:\//.test(path) && !path.split("/").includes("..");
}

/** Resolve a relative path under root; null when it escapes, is absolute or equals the root. */
export function resolveWithinRoot(root, target) {
  if (!isSafeRelativePath(target)) return null;
  const base = resolve(String(root ?? ""));
  const full = resolve(base, normalizePathBase(String(target ?? "")).trim());
  return full !== base && isPathInside(full, base) ? full : null;
}
