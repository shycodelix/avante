export declare const ABSORB_LINK_COUNT: number;
export declare const PERMISSIVE_ABSORB_LICENCES: readonly string[];
export declare const RESTRICTED_ABSORB_LICENCES: readonly string[];
export declare function isPermissiveAbsorbLicence(spdx: string): boolean;
export declare function validateAbsorbLedger(doc: unknown): Record<string, unknown>;
export declare function copiedRepos(doc: unknown): Map<string, Record<string, unknown>[]>;
export declare function candidateErrors(candidate: unknown): string[];
export declare function validateCandidates(doc: unknown): Record<string, unknown>;
