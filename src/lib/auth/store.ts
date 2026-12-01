/**
 * Reader-profile store.
 *
 * A JSON file with an in-memory read cache. That is the whole database: this
 * site has no server to run a real one on, and a profile is a handful of ids.
 * Writes are serialised and land through a temp file + rename, so a crash mid
 * write cannot truncate the store. If the filesystem is read-only (a container
 * without a mounted volume) the store keeps working in memory and reports
 * `persistent: false` rather than failing sign-in.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { SessionUser, UserProfile } from "@/lib/types";

const STORE_DIR = process.env.AUTH_STORE_PATH?.trim() || path.join(process.cwd(), ".data");
const STORE_FILE = path.join(STORE_DIR, "users.json");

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
}

const scope = globalThis as unknown as { __avanteUserStore?: StoreSlot };
scope.__avanteUserStore ??= { queue: Promise.resolve(), persistent: true };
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

async function load(): Promise<Map<string, UserProfile>> {
  if (slot.cache) return slot.cache;

  const users = new Map<string, UserProfile>();
  try {
    const raw = await readFile(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreFile>;
    for (const entry of parsed.users ?? []) {
      if (!entry || typeof entry.id !== "string" || typeof entry.email !== "string") continue;
      users.set(entry.id, normalise(entry));
    }
  } catch {
    // No store yet, or unreadable JSON. Starting empty is safe: ids are stable,
    // so a re-sign-in recreates the same profile row.
  }

  slot.cache = users;
  return users;
}

async function persist(users: Map<string, UserProfile>): Promise<void> {
  slot.queue = slot.queue.then(async () => {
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


export async function getUser(id: string): Promise<UserProfile | undefined> {
  return (await load()).get(id);
}

export async function findUserByEmail(email: string): Promise<UserProfile | undefined> {
  const needle = email.trim().toLowerCase();
  for (const user of (await load()).values()) {
    if (user.email.toLowerCase() === needle) return user;
  }
  return undefined;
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
  for (const user of (await load()).values()) {
    if (user.passwordHash && user.email.toLowerCase() === needle) return user;
  }
  return undefined;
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

export async function accountStoreHealth(): Promise<{ persistent: boolean; users: number }> {
  const users = await load();
  return { persistent: slot.persistent, users: users.size };
}
