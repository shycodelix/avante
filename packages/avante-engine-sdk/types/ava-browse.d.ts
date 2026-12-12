export interface BrowseLink {
  text: string;
  href: string;
}

export interface BrowseRead {
  url: string;
  title: string;
  text: string;
  links: BrowseLink[];
  readOnly: boolean;
}

export interface KnowledgeNote {
  kind: "knowledge-note";
  source: string;
  title: string;
  date: string;
  text: string;
  readOnly: boolean;
}

export declare const BROWSE_DEFAULT_TIMEOUT_MS: number;
export declare const BROWSE_DEFAULT_PAGE_BUDGET: number;

export declare function isReadOnlyUrl(url: string): boolean;
export declare function isReadOnlyPage(input?: { url?: string; title?: string; text?: string }): boolean;

export interface BrowseTool {
  readonly pagesRead: number;
  readonly readOnly: boolean;
  open(url: string, options?: { timeout?: number }): Promise<{ url: string; title: string; readOnly: boolean; pagesRead: number }>;
  read(options?: { timeout?: number }): Promise<BrowseRead>;
  click(selector: string, options?: { timeout?: number }): Promise<{ clicked: string }>;
  type(selector: string, text: string, options?: { timeout?: number }): Promise<{ typed: string }>;
  screenshot(path: string, options?: { timeout?: number }): Promise<{ file: string }>;
  eval(js: string, options?: { timeout?: number }): Promise<{ value: unknown }>;
}

export declare function createBrowseTool(options: {
  pageLike: unknown;
  timeoutMs?: number;
  pageBudget?: number;
}): BrowseTool;

export declare function knowledgeNote(input?: {
  url?: string;
  title?: string;
  text?: string;
  read?: BrowseRead | null;
  date?: string;
}): KnowledgeNote;
