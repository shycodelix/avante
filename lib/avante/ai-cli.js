/* ---------------------------------------------------------------------------
   The command layer moved into the SDK. This path is kept so a tool that
   imports `lib/avante/ai-cli` keeps working: the implementation lives in
   `packages/avante-engine-sdk/`, which is the boundary a standalone
   repository would copy.
   --------------------------------------------------------------------------- */

export * from "../../packages/avante-engine-sdk/src/ai-cli.js";