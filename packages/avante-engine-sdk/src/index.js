/* ---------------------------------------------------------------------------
   The package's public surface. Two entry points, one barrel: a game that wants
   the core imports `./engine`, a surface that wants tier detection and the
   frame governor imports `./facade`, and anything that just wants "the engine"
   imports this.
   --------------------------------------------------------------------------- */

export * from "./engine.js";
export * from "./facade.js";
