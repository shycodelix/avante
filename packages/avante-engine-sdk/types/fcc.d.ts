export type FccEndpoint = "messages" | "chat" | "responses" | "gemini";
export type FccTask = "coding" | "quick" | "default" | "hard";

export interface FccRoute {
  id: string;
  name: string;
  use: string;
  hint: string;
  providerId: string;
  keyEnv: string;
  policyRole: string;
  policyModel: string;
  fccModel: string;
  note?: string;
}

export interface FccLocalProvider {
  id: string;
  name: string;
  baseUrl: string;
  modelsPath: string;
  kind: string;
  fccPrefix: string;
  fccEnv?: string;
  fccEnvValue?: string;
  hint: string;
}

export interface FccSecretProvider {
  id: string;
  name: string;
  env: string;
  url?: string;
  baseUrlEnv?: string;
  connect: string;
}

export interface FccApinexConfig {
  id: string;
  name: string;
  baseUrl: string;
  baseUrlEnv: string;
  keyEnv: string;
  freePrefix: "free/";
  requestsPerMinute: number;
  allowanceCacheMs: number;
  statusPath: string;
  models: string[];
}

export interface FccConfig {
  version: number;
  note?: string;
  vendor: { path: string; repo: string; commit: string; licence: string; licenceSha256: string };
  service: {
    host: string;
    port: number;
    healthPath: string;
    modelsPath: string;
    startCommand: string;
    stopCommand: string;
    installCommand: string;
  };
  endpoints: Record<FccEndpoint, string>;
  apinex: FccApinexConfig;
  routes: FccRoute[];
  fallbackOrder: Record<FccTask, string[]>;
  limits: {
    rateLimit: number;
    rateWindowMs: number;
    maxConcurrency: number;
    maxAttemptsPerModel: number;
    retryDelayMs: number;
    requestTimeoutMs: number;
  };
  localProviders: FccLocalProvider[];
  secrets: { store: string; providers: FccSecretProvider[] };
}

export interface FccTransportRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
  responseType?: "json" | "text";
}

export interface FccTransportResponse {
  status: number;
  headers?: Record<string, string>;
  json?: unknown;
  text?: string;
  error?: string;
}

export interface FccAttempt {
  route: string;
  model: string;
  provider?: string;
  status?: number;
  ok?: boolean;
  error?: string;
  line?: string;
}

export interface FccTurnResult {
  ok: boolean;
  code?: string;
  text?: string;
  model?: string | null;
  requestedModel?: string;
  route?: string;
  lane?: string;
  endpoint?: FccEndpoint;
  endpointUrl?: string;
  usage?: unknown;
  attempts: FccAttempt[];
  skipped?: FccAttempt[];
  fallbackLine?: string;
  line: string;
  connect?: FccSecretProvider | null;
}

export interface FccApinexStatus {
  up: boolean;
  key: boolean;
  keys: number;
  status: number;
  model: string | null;
  route: string | null;
  baseUrl: string;
  allowance: number | string | null;
  rateLimited: boolean;
  cacheMs: number;
  enabled?: boolean;
  enableEnv?: string;
  connect?: string;
  line: string;
}

export interface FccPickerModel {
  id: string;
  name: string;
  hint: string;
  route?: string;
  fccModel?: string;
  policyModel?: string;
  where: "router" | "apinex" | "local";
  available: boolean;
  local?: boolean;
  line: string;
}

export interface FccPicker {
  router: { up: boolean; line: string; models: unknown[] };
  apinex: FccApinexStatus;
  providers: { id: string; name: string; keys: number; line: string }[];
  models: FccPickerModel[];
  local: { id: string; name: string; baseUrl: string; up: boolean; models: FccPickerModel[]; line: string }[];
  localModels: FccPickerModel[];
  lines: string[];
}

export interface FccClient {
  config: FccConfig;
  health(): Promise<{ ok: boolean; status: number; line: string }>;
  listRouterModels(): Promise<{ ok: boolean; status: number; models: { id: string; name: string; provider: string; providerModel: string | null }[]; line: string }>;
  discoverLocal(): Promise<FccPicker["local"]>;
  apinexStatus(input?: { task?: FccTask | null }): Promise<FccApinexStatus>;
  picker(): Promise<FccPicker>;
  turn(input?: {
    prompt?: string;
    messages?: { role: string; content: string }[] | null;
    system?: string;
    task?: FccTask | null;
    endpoint?: FccEndpoint;
    model?: string | null;
    maxTokens?: number;
  }): Promise<FccTurnResult>;
  limiter: { run<T>(fn: () => Promise<T>): Promise<T>; stats(): { active: number; waiting: number; starts: number } };
  secretLeaks(text: string): string[];
}

export declare const FCC_ENDPOINTS: readonly FccEndpoint[];
export declare const FCC_TASKS: readonly FccTask[];
export declare const FCC_ROUTE_HINTS: readonly string[];

export declare function validateFccConfig(doc: FccConfig): FccConfig;
export declare function classifyFccTask(prompt: string): FccTask;
export declare function fccRouteCandidates(config: FccConfig, input?: { task?: FccTask; prompt?: string; env?: Record<string, string | undefined> }): FccRoute[];
export declare function fccProviderFor(config: FccConfig, route: FccRoute): FccSecretProvider | null;
export declare function fccSecretMap(secrets: Record<string, string | string[] | { keys?: string[] }>): Record<string, string[]>;
export declare function fccKeysFor(secrets: Record<string, unknown>, route: FccRoute): string[];
export declare function fccSecretValues(secrets: Record<string, unknown>): string[];
export declare function fccMissingKeyLine(config: FccConfig, route: FccRoute): string;
export declare function fccRouterDownLine(config: FccConfig): string;
export declare function fccBaseUrl(config: FccConfig): string;
export declare function fccApinexBaseUrl(config: FccConfig, env?: Record<string, string | undefined>): string;
export declare function fccApinexEnabled(config: FccConfig, env?: Record<string, string | undefined>): boolean;
export declare function fccApinexGuard(config: FccConfig, model: string): { ok: true; model: string } | { ok: false; code: "non_free_model"; model: string; line: string };
export declare function fccApinexStatusLine(status: Partial<FccApinexStatus>): string;
export declare function fccEndpointRequest(config: FccConfig, input: {
  endpoint?: FccEndpoint;
  model: string;
  prompt?: string;
  messages?: { role: string; content: string }[] | null;
  system?: string;
  maxTokens?: number;
  stream?: boolean;
}): FccTransportRequest & { endpoint: FccEndpoint };
export declare function fccParseResponse(endpoint: FccEndpoint, response: FccTransportResponse): { text: string; model: string | null; usage: unknown };
export declare function fccReportLine(result: FccTurnResult): string;
export declare function createFccLimiter(input?: {
  rateLimit?: number;
  rateWindowMs?: number;
  maxConcurrency?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}): { run<T>(fn: () => Promise<T>): Promise<T>; stats(): { active: number; waiting: number; starts: number } };
export declare function createFccClient(input: {
  config: FccConfig;
  secrets?: Record<string, unknown>;
  env?: Record<string, string | undefined>;
  transport?: ((request: FccTransportRequest) => Promise<FccTransportResponse>) | null;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number | null;
}): FccClient;
