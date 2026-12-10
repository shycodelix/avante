/* The engine worker, reachable by the same `../lib/avante/` path every other
   module uses: `new Worker(new URL("../lib/avante/worker.js", import.meta.url),
   { type: "module" })` serves itself when it starts in a Worker scope. */
export * from "../../packages/avante-engine-sdk/src/worker.js";
