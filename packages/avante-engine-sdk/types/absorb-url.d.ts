export interface SourceNote {
  kind: "source-note";
  url: string;
  title: string;
  text: string;
  licence: string;
  commit: string;
  adopted: false;
}

export declare function sourceNote(input?: { url?: string; title?: string; text?: string; licence?: string; commit?: string }): SourceNote;
export declare function textOf(html: string): string;
export declare function absorbUrl(
  url: string,
  options: { fetchText: (url: string) => Promise<string>; title?: string; licence?: string; commit?: string },
): Promise<{ note: SourceNote; record: unknown }>;
export declare function absorbJob(
  sources?: { id?: string; url: string; licence: string; commit?: string; title?: string }[],
  options?: { fetchText?: (url: string) => Promise<string>; verify?: object | null; propose?: ((notes: SourceNote[]) => string) | null },
): Promise<{ notes: SourceNote[]; refused: { id: string; reason: string }[]; patch: string; gate: unknown }>;
export { absorbRecord, noticeEntry, verifyBeforeClose, licenseAccepted } from "./ai-cli.js";
