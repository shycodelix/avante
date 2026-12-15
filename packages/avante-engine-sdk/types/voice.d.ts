export interface VoiceLanguage {
  code: string;
  name: string;
  by?: string;
}

export interface VoiceCheck {
  ran: boolean;
  ok: boolean;
  command: string;
  result: string;
}

export interface CheckEvidence {
  ran: number;
  passed: number;
  failed: number;
  ok: boolean;
  items: { command: string; ok: boolean; result: string }[];
  failedItems: { command: string; ok: boolean; result: string }[];
  line: string;
}

export declare const LANGUAGE_NAMES: Record<string, string>;
export declare function detectLanguage(text?: string): VoiceLanguage;
export declare function languageLine(text?: string): string;
export declare function localLine(kind: "ack" | "onIt" | "checking" | "nothing" | "notChecked" | "checkFailed", text?: string): string;
export declare function checkEvidence(checks?: unknown): CheckEvidence;
export declare function claimsDone(text?: string): boolean;
export declare function guardClaim(options?: { reply?: string; checks?: unknown; language?: VoiceLanguage | null; prompt?: string }): {
  allowed: boolean;
  claimed: boolean;
  evidence: CheckEvidence;
  reply: string;
};
export declare function voiceReply(options?: { prompt?: string; ack?: string; body?: string; quip?: string; checks?: unknown; language?: VoiceLanguage | null }): {
  reply: string;
  language: { code: string; name: string };
  claim: { claimed: boolean; allowed: boolean };
  check: CheckEvidence;
  silent: false;
  replies: 1;
};
export declare function voiceSystemRules(personText?: string): string[];
