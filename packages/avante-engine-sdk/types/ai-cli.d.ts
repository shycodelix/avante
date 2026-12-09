/* ---------------------------------------------------------------------------
   The command and schema layer's declarations: the same registry the CLI
   holds, typed for a TypeScript surface that offers the commands in a UI.
   --------------------------------------------------------------------------- */

export type ParamKind = "string" | "number" | "bool";

export interface Param {
  name: string;
  kind: ParamKind;
  required: boolean;
  /** The documented default as a string, or `null` when there is none. */
  default: string | null;
}

export interface CommandSchema {
  id: string;
  summary: string;
  usage: string;
  params: Param[];
}

export interface ValidArgs {
  [name: string]: string | number | boolean;
}

export type Validation =
  | { ok: true; args: ValidArgs }
  | { ok: false; errors: string[] };

export declare const COMMANDS: CommandSchema[];
export declare function cliName(id: string): string;
export declare function commandById(id: string): CommandSchema | null;
export declare function validateArgs(id: string, args?: Record<string, unknown>): Validation;
export declare function renderHelp(id?: string): string;