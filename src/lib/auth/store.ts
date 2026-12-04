/**
 * Reader-profile store.
 *
 * Two backends behind one interface:
 *
 * - **Shared** (`kv.ts`) when `UPSTASH_REDIS_REST_URL` and its token are set.
 *   Every instance reads the same document, so an account made on one is usable
 *   on another and survives a redeploy.
 * - **File** otherwise: a JSON file with an in-memory cache, written through a
 *   temp file + rename. Fine locally; on a container it is lost on redeploy,
 *   which `/status` reports rather than hides.
 *
 * If the filesystem is read-only the file backend keeps working in memory and
 * reports `persistent: false` instead of failing sign-in.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { SessionUser, UserProfile } from "@/lib/types";

import { kvEnabled, kvGet, kvSet } from "@/lib/kv";

const STORE_DIR = process.env.AUTH_STORE_PATH?.trim() || path.join(process.cwd(), ".data");
const STORE_FILE = path.join(STORE_DIR, "users.json");

/** One document holds every profile; it is small and always read whole. */
const KV_KEY = "avante:users:v1";

/**
 * How long a shared read is trusted.
 *
 * A short window rather than a permanent cache: another instance may have just
 * written. A lookup that misses always re-reads once, so a reader who signed up
 * elsewhere can sign in immediately.
 *
 * shortcut: last-write-wins per document, fine for reader profiles — move to a
 * per-user key if two writers ever need to merge.
 */
const KV_TTL_MS = 15_000;

interface StoreFile {
  version: 1;
  users: UserProfile[];
}

/**
 * One cache and one write queue per process, held on `globalThis`.
 *
 * Next bundles each route separately, so a module-level `let cache` gives every
 * route its own copy: a reader created by the signup route would be invisible to
 * the session route, and two copies would overwrite each other's writes. Sharing
 * the slot through `globalThis` keeps a single source of truth.
 */
interface StoreSlot {
  cache?: Map<string, UserProfile>;
  queue: Promise<void>;
  persistent: boolean;
  fetchedAt: number;
}

const scope = globalThis as unknown as { __avanteUserStore?: StoreSlot };
scope.__avanteUserStore ??= { queue: Promise.resolve(), persistent: true, fetchedAt: 0 };
const slot = scope.__avanteUserStore;

function normalise(user: UserProfile): UserProfile {
  const now = new Date().toISOString();
  return {
    ...user,
    favoriteGames: Array.isArray(user.favoriteGames) ? user.favoriteGames : [],
    followedTeams: Array.isArray(user.followedTeams) ? user.followedTeams : [],
    bookmarkedArticles: Array.isArray(user.bookmarkedArticles) ? user.bookmarkedArticles : [],
    createdAt: user.createdAt || now,
    updatedAt: user.updatedAt || user.createdAt || now,
  };
}

/** Rows that do not fit are skipped; one bad entry must not hide the rest. */
function parseStore(raw: string): Map<string, UserProfile> {
  const users = new Map<string, UserProfile>();
  try {
    const parsed = JSON.parse(raw) as Partial<StoreFile>;
    for (const entry of parsed.users ?? []) {
      if (!entry || typeof entry.id !== "string" || typeof entry.email !== "string") continue;
      users.set(entry.id, normalise(entry));
    }
  } catch {
    // Unreadable document: start empty rather than fail every sign-in.
  }
  return users;
}

async function load(force = false): Promise<Map<string, UserProfile>> {
  if (kvEnabled()) {
    const fresh = force || !slot.cache || Date.now() - slot.fetchedAt > KV_TTL_MS;
    if (!fresh && slot.cache) return slot.cache;

    const raw = await kvGet(KV_KEY);
    if (typeof raw === "string" && raw.trim()) {
      slot.cache = parseStore(raw);
      slot.fetchedAt = Date.now();
      return slot.cache;
    }
    // A missing key is an empty store; an unreachable one keeps the last copy.
    if (slot.cache) return slot.cache;
    slot.cache = new Map();
    return slot.cache;
  }

  if (slot.cache) return slot.cache;

  let users = new Map<string, UserProfile>();
  try {
    users = parseStore(await readFile(STORE_FILE, "utf8"));
  } catch {
    // No store yet, or unreadable JSON. Starting empty is safe: ids are stable,
    // so a re-sign-in recreates the same profile row.
  }

  slot.cache = users;
  slot.fetchedAt = Date.now();
  return users;
}

async function persist(users: Map<string, UserProfile>): Promise<void> {
  // The queue is a sequel, not a result: one failed write must not cancel the
  // next. A chain left rejected would refuse every later write for the life of
  // the process, so one transient store fault would silently stop saving
  // profiles — the failure mode `persistent: false` is meant to report.
  const next = slot.queue.catch(() => undefined);

  if (kvEnabled()) {
    slot.queue = next.then(async () => {
      try {
        const body: StoreFile = { version: 1, users: [...users.values()] };
        const ok = await kvSet(KV_KEY, JSON.stringify(body));
        slot.persistent = ok;
        if (ok) slot.fetchedAt = Date.now();
      } catch {
        // A profile that cannot be serialised, or a call that throws rather
        // than returning `false`, is reported rather than fatal to the queue.
        slot.persistent = false;
      }
    });
    return slot.queue;
  }

  slot.queue = next.then(async () => {
    try {
      await mkdir(STORE_DIR, { recursive: true });
      const temp = `${STORE_FILE}.${process.pid}.tmp`;
      const body: StoreFile = { version: 1, users: [...users.values()] };
      await writeFile(temp, JSON.stringify(body, null, 2), "utf8");
      await rename(temp, STORE_FILE);
      slot.persistent = true;
    } catch {
      slot.persistent = false;
    }
  });
  return slot.queue;
}



/** A miss re-reads once: another instance may have written since the last read. */
async function lookup(
  find: (users: Map<string, UserProfile>) => UserProfile | undefined,
): Promise<UserProfile | undefined> {
  return find(await load()) ?? find(await load(true));
}

export async function getUser(id: string): Promise<UserProfile | undefined> {
  return lookup((users) => users.get(id));
}

export async function findUserByEmail(email: string): Promise<UserProfile | undefined> {
  const needle = email.trim().toLowerCase();
  return lookup((users) => {
    for (const user of users.values()) {
      if (user.email.toLowerCase() === needle) return user;
    }
    return undefined;
  });
}

export interface UpsertInput {
  provider: UserProfile["provider"];
  providerAccountId: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

/**
 * Create or refresh the profile behind a provider account.
 *
 * A returning reader keeps their favourites, follows and bookmarks; only the
 * details the provider owns are overwritten.
 */
export async function upsertUser(input: UpsertInput): Promise<UserProfile> {
  const users = await load();
  const id = `${input.provider}:${input.providerAccountId}`;
  const now = new Date().toISOString();
  const existing = users.get(id);

  if (existing) {
    const updated: UserProfile = {
      ...existing,
      email: input.email || existing.email,
      name: input.name || existing.name,
      avatarUrl: input.avatarUrl ?? existing.avatarUrl,
      updatedAt: now,
    };
    users.set(id, updated);
    await persist(users);
    return updated;
  }

  const created: UserProfile = {
    id,
    email: input.email,
    name: input.name,
    avatarUrl: input.avatarUrl,
    provider: input.provider,
    favoriteGames: [],
    followedTeams: [],
    bookmarkedArticles: [],
    createdAt: now,
    updatedAt: now,
  };
  users.set(id, created);
  await persist(users);
  return created;
}

export type UserPatch = Partial<
  Pick<UserProfile, "favoriteGames" | "followedTeams" | "bookmarkedArticles" | "name" | "avatarUrl">
>;

export interface EmailSignupInput {
  email: string;
  name: string;
  passwordHash: string;
}

/**
 * Create an email/password account.
 *
 * The id is derived from the address, so a second signup for the same email can
 * never produce a second row — the route refuses it before this is called.
 */
export async function createEmailUser(input: EmailSignupInput): Promise<UserProfile> {
  const users = await load();
  const now = new Date().toISOString();
  const digest = createHash("sha256").update(input.email.toLowerCase()).digest("hex");
  const id = `email:${digest.slice(0, 24)}`;

  const created: UserProfile = {
    id,
    email: input.email,
    name: input.name,
    provider: "email",
    passwordHash: input.passwordHash,
    favoriteGames: [],
    followedTeams: [],
    bookmarkedArticles: [],
    createdAt: now,
    updatedAt: now,
  };

  users.set(id, created);
  await persist(users);
  return created;
}

/** The email account for an address, if one has a password set. */
export async function findLocalUserByEmail(email: string): Promise<UserProfile | undefined> {
  const needle = email.trim().toLowerCase();
  return lookup((users) => {
    for (const user of users.values()) {
      if (user.passwordHash && user.email.toLowerCase() === needle) return user;
    }
    return undefined;
  });
}

export async function updateUser(id: string, patch: UserPatch): Promise<UserProfile | undefined> {
  const users = await load();
  const existing = users.get(id);
  if (!existing) return undefined;

  const updated: UserProfile = {
    ...existing,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  users.set(id, updated);
  await persist(users);
  return updated;
}

/** Strip everything the browser has no business knowing (there is nothing today). */
export function toSessionUser(user: UserProfile): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    provider: user.provider,
    favoriteGames: user.favoriteGames,
    followedTeams: user.followedTeams,
    bookmarkedArticles: user.bookmarkedArticles,
    createdAt: user.createdAt,
  };
}

export type StoreBackend = "shared" | "file";

export async function accountStoreHealth(): Promise<{
  persistent: boolean;
  users: number;
  backend: StoreBackend;
}> {
  const users = await load();
  return {
    persistent: slot.persistent,
    users: users.size,
    backend: kvEnabled() ? "shared" : "file",
  };
}
