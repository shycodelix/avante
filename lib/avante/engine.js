/* ---------------------------------------------------------------------------
   The engine moved. This path is kept so every game, the studio and the room
   keep importing `../lib/avante/engine` and nothing had to be rewritten:
   the implementation now lives in `packages/avante-engine-sdk/`, which is the
   boundary a standalone repository would copy.
   --------------------------------------------------------------------------- */

export * from "../../packages/avante-engine-sdk/src/engine.js";
