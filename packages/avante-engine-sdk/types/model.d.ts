/** The six roots every Avante scene has, in `Root::all()` order. */
export declare const MODEL_ROOTS: readonly string[];

export interface Signal<T> {
  connect(listener: (value: T) => void): () => boolean;
  fire(value: T): number;
  readonly size: number;
}

/** A typed event whose listeners run in connection order. */
export declare function createSignal<T = unknown>(): Signal<T>;

export interface ModelNode {
  name: string;
  parent: number | null;
}

export interface Added {
  id: number;
  path: string;
}

export interface DataModel {
  root(name: string): number | null;
  child(parent: number, name: string): number | null;
  path(id: number): string | null;
  find(path: string): number | null;
  children(parent: number): number[];
  get(id: number): ModelNode | null;
  onAdded(listener: (event: Added) => void): () => boolean;
  readonly size: number;
}

/** The scene tree: six roots and whatever a script hangs under them. */
export declare function createDataModel(): DataModel;
