/* Adapter for the whole MIT is-path-inside part in vendor/is-path-inside. */
import isPathInsideBase from "../../../vendor/is-path-inside/index.js";

/** True when childPath is strictly inside parentPath. Equal paths are not inside. */
export function isPathInside(childPath, parentPath) {
  return isPathInsideBase(String(childPath ?? ""), String(parentPath ?? ""));
}
