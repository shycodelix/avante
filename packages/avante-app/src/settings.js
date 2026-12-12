/* ---------------------------------------------------------------------------
   The settings store — crash-safe by construction.

   One flat settings object, persisted whole under one key, with the previous
   good value kept beside it. A crash mid-write (or a truncated row on load)
   falls back to the last value that parsed and validated, so the shell always
   boots with settings a person can read. Storage is injected (`getItem` /
   `setItem`), so the same store runs over localStorage in a browser, a file in
   Tauri, and a Map in a test — no DOM, no Tauri, no dependency.
   --------------------------------------------------------------------------- */

/** The storage key every shell writes under. Versioned: v1 is the first shape. */
export const SETTINGS_KEY = "avante.settings.v1";
export const SETTINGS_BACKUP_KEY = "avante.settings.v1.backup";

/** A minimal storage over a Map — the shape localStorage/IndexedDB/files share. */
export function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    map,
  };
}

function parseRow(raw) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * A crash-safe settings store over an injected storage.
 *
 * `save()` writes the new value to the backup key first, then the main key —
 * so at every instant at least one of the two holds a complete, valid value.
 * `load()` reads main, falls back to backup, falls back to defaults. A
 * `validate(settings)` hook may reject a shape; a rejected main falls back the
 * same way, so a bad write can never brick the next boot.
 */
export function createSettingsStore({ storage = memoryStorage(), defaults = {}, validate = null, key = SETTINGS_KEY, backupKey = SETTINGS_BACKUP_KEY } = {}) {
  let current = { ...defaults };
  const listeners = new Set();

  const acceptable = (value) => {
    if (!value) return false;
    if (!validate) return true;
    try { return validate(value) !== false; } catch { return false; }
  };

  const store = {
    get() {
      return { ...current };
    },
    getKey(name) {
      return current[name];
    },
    /** Merge a patch, persist crash-safely, and notify. Returns the changed keys. */
    set(patch = {}) {
      const next = { ...current, ...(patch || {}) };
      if (!acceptable(next)) return [];
      const changed = Object.keys(next).filter((name) => !Object.is(current[name], next[name]));
      if (!changed.length) return [];
      current = next;
      store.save();
      for (const listener of [...listeners]) listener(store.get(), changed);
      return changed;
    },
    save() {
      const text = JSON.stringify(current);
      try {
        // Backup first: the previous good value survives a crash mid-main-write.
        const previous = storage.getItem(key);
        if (previous) storage.setItem(backupKey, previous);
        storage.setItem(key, text);
      } catch {
        /* a refused store is not a reason to lose the session settings */
      }
      return store;
    },
    /**
     * Load and return where the values came from: "main", "backup" or
     * "defaults". The answer is the crash-safety proof a test can assert.
     */
    load() {
      const main = parseRow(safeGet(storage, key));
      if (acceptable(main)) {
        current = { ...defaults, ...main };
        return "main";
      }
      const backup = parseRow(safeGet(storage, backupKey));
      if (acceptable(backup)) {
        current = { ...defaults, ...backup };
        return "backup";
      }
      current = { ...defaults };
      return "defaults";
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset() {
      current = { ...defaults };
      try {
        storage.removeItem(key);
        storage.removeItem(backupKey);
      } catch { /* nothing to remove is fine */ }
      return store;
    },
  };

  store.load();
  return store;
}

function safeGet(storage, key) {
  try { return storage.getItem(key); } catch { return null; }
}
