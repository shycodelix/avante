export interface OutwardGuard {
  needsYes: boolean;
  rung: "alone" | "tell" | "ask";
  rule: string;
  text: string;
  gap?: boolean;
}

export declare const ASK_KINDS: readonly string[];
export declare function guardOutward(action?: Record<string, unknown>, options?: { table?: unknown }): OutwardGuard;
export declare function requireOutward(action?: Record<string, unknown>, options?: { table?: unknown; yes?: string | boolean }): OutwardGuard & {
  ok: boolean;
  confirmed?: boolean;
  error?: { code: string; message: string };
};
export declare function clickNeedsYes(options?: { selector?: string; label?: string }): { needsYes: boolean; term: string };
export declare function cardInText(text?: string): { refused: boolean; message: string };
export declare function scrubSecrets(text?: string, secrets?: string[]): { text: string; changed: boolean; leaked: string[] };
export declare function safeReply(reply?: string, secrets?: string[]): string;
export declare function safeLog(entry: unknown, secrets?: string[]): string;
export declare function secretShaped(text?: string): boolean;
export declare function screenText(value: unknown): { untrusted: true; text: unknown; injection: { detected: boolean; patterns: string[] }; notices: string[] };
export declare function untrustedBlock(label: string, text: unknown, options?: { cap?: number }): string;
