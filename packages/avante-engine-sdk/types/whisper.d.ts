export interface WhisperCue { start: number; end: number; text: string; }
export declare function parseWhisperJson(input: unknown): WhisperCue[];
export declare function segmentsToCues(segments: unknown, options?: { maxChars?: number; maxDuration?: number }): WhisperCue[];
export declare function toSrt(cues: WhisperCue[]): string;
export declare function toVtt(cues: WhisperCue[]): string;
export declare function whisperArgs(input: { model: string; audio: string; outputBase: string }): string[];
export declare function transcriptText(cues: WhisperCue[]): string;
