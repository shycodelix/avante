export declare const META_TOKEN_ENVS: readonly string[];
export declare const CREATOR_PART_IDS: readonly string[];

export interface CreatorPart {
  id: string;
  name: string;
  repo: string;
  commit: string;
  folder: string;
  licence: string;
  needsToken: boolean;
  capabilities: readonly string[];
  summary: string;
}

export declare const CREATOR_PARTS: readonly CreatorPart[];

export interface CreatorPartStatus {
  id: string;
  loaded: true;
  ready: boolean;
  needsToken: boolean;
  line: string;
}

export interface CreatorDiscoveryResult extends CreatorPartStatus {
  part: CreatorPart;
}

export declare function findMetaToken(env?: Record<string, string | undefined> | null): { key: string; value: string } | null;
export declare function hasMetaToken(env?: Record<string, string | undefined> | null): boolean;
export declare function creatorTokenLine(partId: string, env?: Record<string, string | undefined> | null): string;
export declare function creatorPartStatus(env?: Record<string, string | undefined> | null): CreatorPartStatus[];
export declare function creatorStatusLines(env?: Record<string, string | undefined> | null): string[];
export declare function discoverCreatorParts(query?: string, env?: Record<string, string | undefined> | null): CreatorDiscoveryResult[];
