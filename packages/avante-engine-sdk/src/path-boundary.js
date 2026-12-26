/* Shared skill root boundary: normalize separators with vendored normalize-path, check absolute paths with vendored path-is-absolute, then check inside with vendored is-path-inside. */
import { resolve } from "node:path";
import normalizePathBase from "../../../vendor/normalize-path/index.js";
import pathIsAbsoluteBase from "../../../vendor/path-is-absolute/index.js";
import { isPathInside } from "./is-path-inside.js";

import { isSafeRelativePath } from "./path-syntax.js";
export { isSafeRelativePath };

/** Resolve a relative path under root; null when it escapes, is absolute or equals the root. */
export function resolveWithinRoot(root, target) {
  if (!isSafeRelativePath(target)) return null;
  const path = normalizePathBase(target).trim();
  if (pathIsAbsoluteBase.posix(path) || pathIsAbsoluteBase.win32(path)) return null;
  const base = resolve(String(root ?? ""));
  const full = resolve(base, path);
  return full !== base && isPathInside(full, base) ? full : null;
}
