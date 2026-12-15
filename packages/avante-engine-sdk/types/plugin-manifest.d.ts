export declare const PLUGIN_MANIFEST_PATHS: readonly string[];
export declare const PLUGIN_MANIFEST_VERSION: number;
export declare const FREE_PLUGIN_LICENCES: readonly string[];
export declare function pluginManifestErrors(manifest: unknown): string[];
export declare function validatePluginManifest(manifest: unknown): Record<string, unknown>;
export declare function manifestFromRuntimePlugin(descriptor: Record<string, unknown>): Record<string, unknown>;
export declare function manifestSummaryLine(manifest: unknown): string;
