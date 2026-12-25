/* R-340/R-342: adapter for the whole vendored ISC tinyqueue part.
   No vendor code enters Avante's MIT source tree. */
import TinyQueue from "../../../vendor/tinyqueue/index.js";

export const TINYQUEUE = Object.freeze({
  repo: "https://github.com/mourner/tinyqueue",
  pin: "6f4349d466d79c6ccd3d243f26356efd65ac5b05",
  version: "3.0.0",
  licence: "ISC",
  sourcePath: "vendor/tinyqueue/index.js",
});

/**
 * Create a deterministic min-priority queue.
 * Lower numbers come out first; equal priorities keep insertion order (FIFO).
 */
export function createPriorityQueue() {
  let sequence = 0;
  const inner = new TinyQueue([], (left, right) => {
    if (left.priority !== right.priority) return left.priority - right.priority;
    return left.sequence - right.sequence;
  });

  return {
    push(item, priority = 0) {
      if (typeof priority !== "number" || !Number.isFinite(priority)) {
        throw new Error("tinyqueue: priority must be a finite number");
      }
      inner.push({ item, priority, sequence });
      sequence += 1;
      return this;
    },
    pop() {
      const top = inner.pop();
      return top ? top.item : undefined;
    },
    peek() {
      const top = inner.peek();
      return top ? top.item : undefined;
    },
    clear() {
      while (inner.length > 0) inner.pop();
      return this;
    },
    get length() {
      return inner.length;
    },
    get size() {
      return inner.length;
    },
  };
}
