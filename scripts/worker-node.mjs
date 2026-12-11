import { parentPort } from "node:worker_threads";
import { readFileSync } from "node:fs";
import { serve } from "../packages/avante-engine-sdk/src/worker.js";

/* A worker_threads host for the engine worker core: the same module a browser
   loads, with a fetch that reads the committed module off disk and answers with
   the `application/wasm` type a real server sends, so the streaming path is the
   path under test. `WASM_TYPE=""` hides the type and takes the fallback. */
const bytes = readFileSync(new URL("../public/avante/avante_engine.wasm", import.meta.url));
const type = process.env.WASM_TYPE === "" ? "application/octet-stream" : "application/wasm";

serve({
  post: (message, transfer) => parentPort.postMessage(message, transfer || []),
  on: (handler) => parentPort.on("message", (message) => handler(message)),
  fetchImpl: async () =>
    new Response(new Uint8Array(bytes), { status: 200, headers: { "content-type": type } }),
});
