/* R-331/R-333: adapter for the whole vendored ISC d3-dispatch part.
   No vendor code enters Avante's MIT source tree. */
import { dispatch } from "../../../vendor/d3-dispatch/src/index.js";

export const D3_DISPATCH = Object.freeze({
  repo: "https://github.com/d3/d3-dispatch",
  pin: "3d7d734c26a09a7d97c566808f311201602c7267",
  version: "3.0.2",
  licence: "ISC",
  sourcePath: "vendor/d3-dispatch/src/index.js",
});

/** Create a named-event dispatcher with explicit listener removal. */
export function createDispatcher(types = []) {
  const names = Array.isArray(types) ? types.map(String) : [String(types)];
  const inner = dispatch(...names);
  const nextId = new Map(names.map((name) => [name, 0]));
  const active = new Map(names.map((name) => [name, new Set()]));
  return {
    types: Object.freeze([...names]),
    on(type, callback) {
      const name = String(type);
      if (typeof callback !== "function") throw new Error("dispatch: invalid callback");
      const id = (nextId.get(name) || 0) + 1;
      inner.on(`${name}.${id}`, callback);
      nextId.set(name, id);
      active.get(name).add(id);
      return this;
    },
    off(type) {
      const name = String(type);
      if (!active.has(name)) {
        inner.on(name, null);
        return this;
      }
      for (const id of active.get(name)) inner.on(`${name}.${id}`, null);
      active.get(name).clear();
      return this;
    },
    call(type, ...args) {
      inner.call(String(type), null, ...args);
      return this;
    },
  };
}
