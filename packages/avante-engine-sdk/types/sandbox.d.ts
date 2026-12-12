export declare const SCENE_FORMAT: "avante.space";
export declare const SCENE_VERSION: 1;
export declare const GLTF_MAGIC: 0x46546c67;
export declare const ASSET_LICENSES: readonly string[];
export declare const RULE_KINDS: readonly string[];

export interface SceneProp {
  id: string;
  asset: string;
  at: [number, number, number];
  rotate?: number;
  license?: string;
  [key: string]: unknown;
}
export interface SceneLight {
  id: string;
  at: [number, number, number];
  kind?: "point" | "dir" | "ambient";
  [key: string]: unknown;
}
export interface SceneSpawn {
  id: string;
  at: [number, number, number];
  [key: string]: unknown;
}
export interface SceneTrigger {
  id: string;
  at: [number, number, number];
  radius: number;
  on: string;
  [key: string]: unknown;
}
export interface SceneRule {
  id: string;
  kind: "spawn" | "move" | "interact" | "trigger";
  on: string;
  target?: string;
  prefab?: string;
  to?: [number, number, number];
  [key: string]: unknown;
}
export interface Scene {
  format: "avante.space";
  version: 1;
  name: string;
  props: SceneProp[];
  lights: SceneLight[];
  spawns: SceneSpawn[];
  triggers: SceneTrigger[];
  rules: SceneRule[];
}
export interface AssetEntry {
  id: string;
  license: string;
  magic: number;
  url: string;
  bytes: number;
  [key: string]: unknown;
}

export declare function parseScene(input: unknown): { ok: boolean; errors: string[]; scene: Scene | null };
export declare function saveScene(scene: Scene): string;
export declare function verifyAsset(entry: unknown): { ok: boolean; errors: string[] };
export declare function importFolder(manifest: { entries?: AssetEntry[] }): { accepted: AssetEntry[]; refused: { id: string; errors: string[] }[] };

export interface Bus {
  on(event: string, handler: (payload: Record<string, unknown>) => unknown): () => void;
  emit(event: string, payload?: Record<string, unknown>): unknown[];
  events(): string[];
}
export declare function createBus(): Bus;

export interface World {
  readonly bus: Bus;
  readonly scene: Scene | null;
  load(input: unknown): Scene;
  reload(input: unknown): { ok: boolean; errors?: string[]; delta?: { added: string[]; removed: string[] } };
  step(actors?: { id: string; at: [number, number, number] }[]): Record<string, unknown>[];
  emit(event: string, payload?: Record<string, unknown>): unknown[];
  place(prop: SceneProp): SceneProp;
  snapTo(id: string, options?: { step?: number }): SceneProp;
  rotateBy(id: string, radians: number): SceneProp;
  moveProp(id: string, at: [number, number, number]): SceneProp;
  save(): string;
}
export declare function createWorld(sceneInput?: unknown): World;
