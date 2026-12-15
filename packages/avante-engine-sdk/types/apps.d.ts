export type AppAuthKind = "oauth" | "api_key" | "pat";
export type AppToolKind = "list" | "read" | "write";

export interface AppConnectStep {
  command: string;
  url?: string;
}

export interface AppTool {
  id: string;
  kind: AppToolKind;
  title: string;
  confirm?: boolean;
}

export interface AppEntry {
  id: string;
  name: string;
  auth: AppAuthKind;
  scopes: string[];
  connect: AppConnectStep;
  readTools: AppTool[];
  writeTools: AppTool[];
}

export interface AppsRegistry {
  version: number;
  note?: string;
  apps: AppEntry[];
}

export interface AppError {
  code: string;
  message: string;
  status?: number;
  retryable?: boolean;
  connect?: { app: string; command: string; url: string };
  rateLimit?: RateLimitInfo;
}

export interface RateLimitInfo {
  remaining: number | null;
  resetAt: string | null;
  retryAfterMs: number | null;
  delayMs: number;
  attempts?: number;
  retried?: boolean;
}

export interface AppResult<T = unknown> {
  ok: boolean;
  app: string;
  tool: string;
  kind: string;
  data?: T;
  untrusted?: boolean;
  notices?: string[];
  injection?: { detected: boolean; patterns: string[] };
  meta?: { status?: number; attempts?: number; retried?: boolean; rateLimit?: RateLimitInfo | null; confirmationId?: string };
  error?: AppError;
  confirmation?: WriteConfirmation;
}

export interface WriteConfirmation {
  id: string;
  app: string;
  tool: string;
  binding: string;
  summary?: string;
  preview?: string;
  phrase?: string;
  by?: string;
  at?: string;
}

export interface AppStatusRow {
  id: string;
  name: string;
  auth: AppAuthKind;
  scopes: string[];
  connected: boolean;
  state: "ready" | "missing" | "expired";
  readOnly: boolean;
  reads: string[];
  writes: string[];
  connect: AppConnectStep;
  line: string;
}

export interface SecretStore {
  get(appId: string): unknown | Promise<unknown>;
  list?(): Record<string, unknown> | Promise<Record<string, unknown>>;
}

export interface JournalStore {
  read(): string;
  append(line: string): void;
}

export interface TransportRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
  responseType: "json" | "text" | "binary";
}

export interface TransportResponse {
  status: number;
  headers?: Record<string, string>;
  json?: unknown;
  text?: string;
  base64?: string;
  contentType?: string;
}

export interface AppsRuntime {
  readonly registry: AppsRegistry;
  list(): AppEntry[];
  tools(appId: string): AppTool[];
  status(): Promise<AppStatusRow[]>;
  promptBlock(): Promise<string>;
  prepareWrite(appId: string, toolId: string, args?: Record<string, unknown>): Promise<AppResult>;
  recordYes(id: string, options?: { by?: string; phrase?: string; at?: number }): Promise<{ ok: boolean; already?: boolean; confirmation?: WriteConfirmation; error?: AppError }>;
  run(appId: string, toolId: string, args?: Record<string, unknown>, options?: { confirmationId?: string; yes?: string; by?: string }): Promise<AppResult>;
  downloadToWorkspace(result: AppResult, args?: Record<string, unknown>): Promise<AppResult>;
}

export declare const APP_AUTH_KINDS: readonly AppAuthKind[];
export declare const APP_TOOL_KINDS: readonly AppToolKind[];
export declare const APP_JOURNAL_KINDS: readonly string[];
export declare const NEEDS_YES: string;

export declare function validateAppsRegistry(doc: AppsRegistry): AppsRegistry;
export declare function findApp(doc: AppsRegistry, appId: string): AppEntry | null;
export declare function toolsOf(app: AppEntry | null): AppTool[];
export declare function findTool(doc: AppsRegistry, appId: string, toolId: string): { app: AppEntry | null; tool: AppTool | null };
export declare function appStatus(app: AppEntry, input?: { connected?: boolean; expired?: boolean }): string;
export declare function connectStep(app: AppEntry): string;
export declare function redactText(value: unknown, secrets?: string[]): string;
export declare function redactValue<T>(value: T, secrets?: string[]): T;
export declare function secretLeaks(text: string, secrets?: string[]): string[];
export declare function scanInjection(value: unknown): { detected: boolean; patterns: string[] };
export declare function isClearYes(phrase: string): boolean;
export declare function isExpired(secret: unknown, now?: number): boolean;
export declare function fingerprint(value: unknown): string;
export declare function stableStringify(value: unknown): string;
export declare function parseAppJournal(text?: string): { events: Record<string, unknown>[]; requests: Map<string, Record<string, unknown>>; yes: Map<string, Record<string, unknown>>; used: Set<string> };
export declare function appendAppEvent(text?: string, event?: Record<string, unknown>): string;
export declare function rateLimitInfo(response: TransportResponse, now?: number): RateLimitInfo;

export declare function createApps(options: {
  registry: AppsRegistry;
  secretStore?: SecretStore | null;
  store?: JournalStore | null;
  transport?: ((request: TransportRequest) => Promise<TransportResponse>) | null;
  workspace?: { write(name: string, base64: string): string | Promise<string> } | null;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}): AppsRuntime;
