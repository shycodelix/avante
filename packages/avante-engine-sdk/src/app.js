/* ---------------------------------------------------------------------------
   app — the desktop/mobile host half of the runtime.

   A Tauri window, a PWA tab and a headless test all speak the same three
   things: a command that may fail, an event that may be missed, and a task that
   may need cancelling. This module is that contract, with no Tauri import: the
   platform's invoke is passed in, so the desktop shell binds `__TAURI__` and a
   browser binds its own fetch, and neither path pulls the other's dependency.

   Nothing here reads `window` at import time, and nothing starts a timer, so
   the module is safe to import from a server render as well as from a window.
   --------------------------------------------------------------------------- */

/**
 * Which host is running. `tauri` needs the injected bridge, not a user agent: a
 * browser with a Tauri-shaped UA is still a browser, while the bridge only
 * exists inside the shell.
 */
export function detectPlatform(scope = globalThis) {
  const bridge = scope && (scope.__TAURI__ || scope.__TAURI_INTERNALS__);
  if (bridge) return "tauri";
  if (scope && typeof scope.document !== "undefined") return "web";
  if (scope && typeof scope.process !== "undefined" && scope.process.versions?.node) return "node";
  return "unknown";
}

/** A cancellation a host and a caller can share, without an AbortController. */
export function createCancellation() {
  const listeners = new Set();
  let cancelled = false;
  return {
    get cancelled() {
      return cancelled;
    },
    cancel(reason) {
      if (cancelled) return false;
      cancelled = true;
      for (const listener of listeners) listener(reason);
      listeners.clear();
      return true;
    },
    onCancel(listener) {
      if (typeof listener !== "function") throw new TypeError("onCancel needs a listener");
      if (cancelled) {
        listener(undefined);
        return () => {};
      }
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/**
 * The host's command bus. Commands are registered, not string-matched at the
 * call site, so an unknown command fails with its name instead of silently
 * resolving to nothing — the failure mode that makes a dead button look alive.
 */
export function createHost(options = {}) {
  const commands = new Map();
  const listeners = new Map();
  const invoke = typeof options.invoke === "function" ? options.invoke : null;

  const emit = (event, payload) => {
    const handlers = listeners.get(event);
    if (!handlers || handlers.size === 0) return 0;
    let delivered = 0;
    for (const handler of [...handlers]) {
      try {
        handler(payload);
        delivered += 1;
      } catch (error) {
        if (typeof options.onError === "function") options.onError(error, event);
        else throw error;
      }
    }
    return delivered;
  };

  return {
    get size() {
      return commands.size;
    },
    /** Register a command handler. Returns an unregister function. */
    command(name, handler) {
      if (!name || typeof handler !== "function") throw new TypeError("a command needs a name and a handler");
      commands.set(name, handler);
      return () => {
        if (commands.get(name) === handler) commands.delete(name);
      };
    },
    on(event, handler) {
      if (typeof handler !== "function") throw new TypeError("on needs a handler");
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(handler);
      return () => listeners.get(event)?.delete(handler);
    },
    emit,
    /**
     * Run a command. A cancel settles the promise with an `AbortError` and the
     * handler sees the same token, so a native side can stop mid-flight.
     */
    async dispatch(name, payload, control = {}) {
      const handler = commands.get(name);
      if (!handler) {
        const error = new Error(`unknown command ${name}`);
        error.name = "UnknownCommandError";
        error.command = name;
        throw error;
      }
      const cancellation = control.cancellation || createCancellation();
      if (cancellation.cancelled) {
        const error = new Error(`command ${name} was cancelled`);
        error.name = "AbortError";
        throw error;
      }
      const off = cancellation.onCancel(() => {});
      try {
        const result = await handler(payload, { cancellation, invoke, emit });
        if (cancellation.cancelled) {
          const error = new Error(`command ${name} was cancelled`);
          error.name = "AbortError";
          throw error;
        }
        return result;
      } finally {
        off();
      }
    },
  };
}

/**
 * Merge an offline cache manifest over what is already stored. Entries with the
 * same digest are one entry, the newest `version` wins per path, and the result
 * is sorted by path so two hosts with the same inputs write the same bytes.
 */
export function mergeOfflineManifest(base, patch) {
  const read = (manifest) => (Array.isArray(manifest?.entries) ? manifest.entries : []);
  const byPath = new Map();
  for (const entry of read(base)) {
    if (entry && typeof entry.path === "string") byPath.set(entry.path, entry);
  }
  for (const entry of read(patch)) {
    if (!entry || typeof entry.path !== "string") continue;
    const existing = byPath.get(entry.path);
    if (!existing) {
      byPath.set(entry.path, entry);
      continue;
    }
    const existingVersion = Number.isFinite(existing.version) ? existing.version : 0;
    const entryVersion = Number.isFinite(entry.version) ? entry.version : 0;
    if (entryVersion >= existingVersion) byPath.set(entry.path, entry);
  }
  const entries = [...byPath.values()]
    .filter((entry) => typeof entry.digest === "string" && entry.digest.length > 0)
    .sort((left, right) => (left.path < right.path ? -1 : left.path > right.path ? 1 : 0));

  const digests = new Map();
  for (const entry of entries) {
    if (!digests.has(entry.digest)) digests.set(entry.digest, []);
    digests.get(entry.digest).push(entry.path);
  }

  return {
    format: "avante.offline",
    version: 1,
    entries,
    /** One fetch per digest: the paths that share it are the reason. */
    deduped: [...digests.entries()]
      .filter(([, paths]) => paths.length > 1)
      .map(([digest, paths]) => ({ digest, paths: [...paths].sort() }))
      .sort((left, right) => (left.digest < right.digest ? -1 : 1)),
    bytes: entries.reduce((total, entry) => total + (Number.isFinite(entry.bytes) ? entry.bytes : 0), 0),
  };
}
