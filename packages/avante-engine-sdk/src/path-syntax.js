/** Strict, browser-safe lexical check. This is not a filesystem boundary. */
export function isSafeRelativePath(value) {
  if (typeof value !== "string") return false;
  const path = value.replace(/[\\/]+$/, "").trim();
  return !!path && !/^[\\/]/.test(path) &&
    !/^[A-Za-z]:/.test(path) && !path.split(/[\\/]+/).includes("..");
}
