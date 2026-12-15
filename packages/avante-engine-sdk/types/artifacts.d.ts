export type ArtifactKind = "doc" | "slides" | "sheet" | "dashboard" | "whiteboard" | "design" | "image";
export type ArtifactToolKind = "list" | "read" | "write";

export interface ArtifactTool {
  id: string;
  kind: ArtifactToolKind;
  title: string;
  confirm?: boolean;
}

export interface ArtifactData {
  body?: string;
  pages?: { id: string; title: string; text: string; images: ArtifactImage[] }[];
  tabs?: { name: string; cells: Record<string, string | number> }[];
  blocks?: {
    id: string;
    title: string;
    source: { format: "csv" | "json"; text?: string; rows?: unknown[] };
    chart: { type: "bar" | "line" | "pie"; x: string; y: string };
    table: boolean;
  }[];
  elements?: {
    id: string;
    type: "shape" | "text" | "line" | "image";
    shape: string;
    x: number;
    y: number;
    w: number;
    h: number;
    text: string;
    color: string;
    fill: string;
    src: string;
    alt: string;
    points: { x?: number; y?: number }[];
  }[];
  images: ArtifactImage[];
}

export interface ArtifactImage {
  id: string;
  sourceType: "file" | "url";
  src: string;
  original: string;
  alt: string;
  addedRevision: number;
  file?: string;
}

export interface ArtifactExport {
  format: string;
  filename: string;
  content: string;
  encoding: "utf8" | "latin1";
}

export declare const ARTIFACT_KINDS: readonly ArtifactKind[];
export declare const ARTIFACT_FORMATS: Record<ArtifactKind, readonly string[]>;
export declare const ARTIFACT_TOOLS: readonly ArtifactTool[];
export declare const ARTIFACT_MAX_BYTES: number;
export declare const ARTIFACT_MAX_IMAGE_BYTES: number;

export declare function artifactTool(toolId: string): ArtifactTool | null;
export declare function escapeHtml(value: unknown): string;
export declare function parseCsv(text: string): string[][];
export declare function toCsv(rows: unknown[][]): string;
export declare function parseSource(source: { format?: string; text?: string; rows?: unknown[] }): {
  format: string; columns: string[]; rows: string[][]; records: Record<string, unknown>[];
};
export declare function colToIndex(letters: string): number;
export declare function indexToCol(index: number): string;
export declare function parseCellRef(ref: string): { col: number; row: number };
export declare function cellName(col: number, row: number): string;
export declare function evaluateFormula(expr: string, cells: Record<string, unknown>, seen?: Set<string>): string | number;
export declare function computeTab(tab: { name: string; cells: Record<string, unknown> }): { name: string; cells: Record<string, string | number> };
export declare function readRange(tab: { name: string; cells: Record<string, unknown> }, range: string): { tab: string; range: string; rows: (string | number)[][] };
export declare function normalizeArtifactData(kind: ArtifactKind, input: unknown): ArtifactData;
export declare function applyArtifactOps(kind: ArtifactKind, inputData: unknown, ops: Record<string, unknown>[]): ArtifactData;
export declare function parseMarkdownSections(body: string): { headings: { level: number; text: string }[]; sections: { heading: string; level: number; text: string }[] };
export declare function readArtifactView(kind: ArtifactKind, data: ArtifactData): Record<string, unknown>;
export declare function buildPdf(pages: ({ text?: string; size?: number } | string)[][]): string;
export declare function extractPdfText(pdf: string): string;
export declare function exportArtifact(kind: ArtifactKind, inputData: unknown, format?: string | null, options?: { tab?: string; block?: string }): ArtifactExport;
export declare function renderArtifactHtml(kind: ArtifactKind, data: ArtifactData, options?: { title?: string; editUrl?: string }): string;
export declare function renderEditHtml(kind: ArtifactKind, data: ArtifactData, options?: { title?: string }): string;
