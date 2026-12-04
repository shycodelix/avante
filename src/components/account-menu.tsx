"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

import { EmailAuthForm } from "@/components/email-auth-form";
import { useHydrated } from "@/lib/use-hydrated";
import { registerDismissLayer } from "@/lib/dismiss-stack";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { useReturnFocus } from "@/lib/use-return-focus";
import { TeamBadge } from "@/components/team-badge";
import { titles, teamById } from "@/data/catalogue";
import { providerName } from "@/lib/account";
import { cn } from "@/lib/cn";
import { getLenis } from "@/lib/lenis-store";
import { DISCORD_INVITE } from "@/lib/site";
import type { AuthMethods, SessionUser, Team, TitleId } from "@/lib/types";

interface SessionPayload {
  authenticated: boolean;
  user: SessionUser | null;
  methods: AuthMethods;
}

const OAUTH_LABEL = {
  google: "Continue with Google",
  apple: "Continue with Apple",
} as const;

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "A"
  );
}

function followedTeam(teamId: string): Team {
  const known = teamById.get(teamId);
  if (known) return known;
  return {
    id: teamId,
    name: teamId,
    short: teamId.slice(0, 3).toUpperCase(),
    titleId: "valorant",
    region: "Global",
    accent: "#6b7280",
  };
}

/**
 * Sign-in trigger and profile drawer.
 *
 * Email and password is the built-in method; Google and Apple are extra buttons
 * that appear when their credentials are configured. Session state is read from
 * `/api/auth/session` on the client rather than from a cookie on the server, so
 * the newsroom keeps its static cache.
 */
export function AccountMenu({ next = "/account" }: { next?: string }) {
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string>();
  /**
   * The trigger sits inside the header, which carries `backdrop-blur`. A
   * `backdrop-filter` makes that element the containing block for `fixed`
   * children, so the dialog is portalled to `document.body` instead.
   */
  const mounted = useHydrated();

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", {
      cache: "no-store",
      signal: AbortSignal.timeout(6_000),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: SessionPayload | null) => {
        if (active && payload) setSession(payload);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open) {
      getLenis()?.start();
      return;
    }
    getLenis()?.stop();
    return () => {
      getLenis()?.start();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    return registerDismissLayer(() => setOpen(false));
  }, [open]);

  const trigger = useRef<HTMLButtonElement>(null);
  useReturnFocus(open, trigger);

  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(open, panel);

  const user = session?.user ?? null;
  const methods = session?.methods;
  /** Only methods that are switched on appear; a parked provider is not advertised. */
  const oauthProviders = (["google", "apple"] as const).filter(
    (provider) => methods?.[provider],
  );

  function handleSignedIn(nextUser: SessionUser) {
    setSession((current) => ({
      authenticated: true,
      user: nextUser,
      methods: current?.methods ?? { email: true, google: false, apple: false },
    }));
    setNote(undefined);
  }

  async function patch(body: Record<string, unknown>) {
    setPending(true);
    setNote(undefined);
    try {
      const response = await fetch("/api/account/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(12_000),
      });
      const payload = (await response.json()) as { user?: SessionUser; error?: string };
      if (!response.ok || !payload.user) {
        setNote(payload.error ?? "That could not be saved.");
        return;
      }
      setSession((current) =>
        current ? { ...current, user: payload.user ?? current.user } : current,
      );
    } catch {
      setNote("The connection dropped. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    setPending(true);
    setNote(undefined);
    try {
      const response = await fetch("/api/auth/signout", {
        method: "POST",
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) {
        setNote("Could not sign out. Try again.");
        return;
      }
      setSession((current) =>
        current ? { ...current, authenticated: false, user: null } : current,
      );
      setOpen(false);
    } catch {
      setNote("The connection dropped. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {/* Announces the state change when the drawer swaps from form to profile. */}
      <p aria-live="polite" className="sr-only">
        {user ? `Signed in as ${user.name}` : "Not signed in"}
      </p>
      <button
        type="button"
        ref={trigger}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={user ? `Account — ${user.name}` : "Sign in or create an account"}
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center border px-0 text-[11px] transition-colors sm:h-9 sm:w-auto sm:justify-start sm:gap-2 sm:px-2.5",
          user
            ? "border-bone/30 text-bone hover:border-cobalt"
            : "border-bone/15 text-bone/60 hover:border-bone/40 hover:text-bone",
        )}
      >
        {user ? (
          <span className="flex h-5 w-5 items-center justify-center bg-cobalt text-[9px] font-bold text-ink">
            {initials(user.name)}
          </span>
        ) : (
          <>
            <span className="hidden h-1.5 w-1.5 rounded-full border border-current sm:block" aria-hidden />
            <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c.8-3.8 3.1-5.8 7-5.8s6.2 2 7 5.8" />
            </svg>
          </>
        )}
        <span className="hidden sm:inline">{user ? user.name.split(" ")[0] : "Sign in"}</span>
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={user ? "Your account" : "Sign in"}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto overscroll-contain bg-ink/90 px-4 py-6 sm:py-10"
                data-lenis-prevent
                onClick={(event) => {
                  if (event.target === event.currentTarget) setOpen(false);
                }}
              >
                <motion.div
                  ref={panel}
                  tabIndex={-1}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-md border border-bone/15 bg-ink-2 p-6 shadow-2xl outline-none sm:p-7"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
                        {user ? "Account" : "Avante reader account"}
                      </p>
                      <h2 className="mt-2 font-display text-2xl tracking-[-0.03em] text-bone">
                        {user ? user.name : "Sign in or create an account"}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="shrink-0 border border-bone/15 px-2 py-1 text-[11px] text-bone/60 transition-colors hover:border-bone/40 hover:text-bone"
                    >
                      Close
                    </button>
                  </div>

                  {user ? (
                    <div className="mt-6 space-y-6">
                      <div className="flex items-center gap-3 border-b border-bone/10 pb-4">
                        <span className="flex h-9 w-9 items-center justify-center bg-cobalt text-[11px] font-bold text-ink">
                          {initials(user.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] text-bone">{user.email}</p>
                          <p className="text-[11px] text-bone/40">
                            Signed in with {providerName(user.provider)}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
                          Your titles
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {titles.slice(0, 10).map((title) => {
                            const active = user.favoriteGames.includes(title.id as TitleId);
                            return (
                              <button
                                key={title.id}
                                type="button"
                                disabled={pending}
                                aria-pressed={active}
                                onClick={() =>
                                  patch({ action: "toggle-favorite", titleId: title.id })
                                }
                                className={cn(
                                  "border px-2 py-1 text-[11px] transition-colors disabled:opacity-50",
                                  active
                                    ? "border-cobalt bg-cobalt/20 text-bone"
                                    : "border-bone/15 text-bone/55 hover:border-bone/40 hover:text-bone",
                                )}
                              >
                                {title.short}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
                          Following · {user.followedTeams.length}
                        </p>
                        {user.followedTeams.length === 0 ? (
                          <p className="mt-2 text-[12px] text-bone/45">
                            No teams yet. Follow one from the matches board.
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-1.5">
                            {user.followedTeams.map((teamId) => {
                              const team = followedTeam(teamId);
                              return (
                                <li
                                  key={teamId}
                                  className="flex items-center justify-between gap-3 text-[12px]"
                                >
                                  <span className="flex min-w-0 items-center gap-2 text-bone/70">
                                    <TeamBadge team={team} size="sm" />
                                    <span className="truncate">{team.name}</span>
                                  </span>
                                  <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() => patch({ action: "toggle-follow", teamId })}
                                    className="shrink-0 text-[11px] text-bone/40 transition-colors hover:text-live"
                                  >
                                    Unfollow
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-bone/10 pt-4">
                        <p className="text-[11px] text-bone/40">
                          {user.bookmarkedArticles.length} saved{" "}
                          {user.bookmarkedArticles.length === 1 ? "story" : "stories"}
                        </p>
                        <button
                          type="button"
                          onClick={signOut}
                          disabled={pending}
                          className="border border-bone/15 px-2.5 py-1 text-[11px] text-bone/60 transition-colors hover:border-live/50 hover:text-bone disabled:opacity-50"
                        >
                          Sign out
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6">
                      {methods?.email === false ? (
                        <p className="border border-dashed border-bone/20 px-3 py-3 text-[11px] leading-relaxed text-bone/40">
                          Accounts are switched off on this deployment (
                          <code className="text-bone/60">AUTH_ACCOUNTS=0</code>).
                        </p>
                      ) : (
                        <EmailAuthForm onSignedIn={handleSignedIn} />
                      )}

                      {oauthProviders.length > 0 && (
                        <>
                          <div className="my-5 flex items-center gap-3">
                            <span className="h-px flex-1 bg-bone/10" aria-hidden />
                            <span className="text-[10px] uppercase tracking-[0.12em] text-bone/25">
                              or
                            </span>
                            <span className="h-px flex-1 bg-bone/10" aria-hidden />
                          </div>

                          <div className="space-y-2">
                            {oauthProviders.map((provider) => (
                              <a
                                key={provider}
                                href={`/api/auth/signin/${provider}?next=${encodeURIComponent(next)}`}
                                className="flex items-center justify-center border border-bone/25 px-3 py-2.5 text-[12px] text-bone transition-colors hover:border-cobalt hover:bg-cobalt/10"
                              >
                                {OAUTH_LABEL[provider]}
                              </a>
                            ))}
                          </div>
                        </>
                      )}

                      <p className="mt-4 text-[10px] leading-relaxed text-bone/30">
                        Reading never requires an account. Your email is used for sign-in
                        and nothing else. Trouble signing in? Email{" "}
                        <a
                          href="mailto:avanteesports@gmail.com"
                          className="text-bone/50 underline decoration-bone/20 underline-offset-4"
                        >
                          avanteesports@gmail.com
                        </a>{" "}
                        or open a ticket in the{" "}
                        <a
                          href={DISCORD_INVITE}
                          className="text-bone/50 underline decoration-bone/20 underline-offset-4"
                        >
                          Avante Discord
                        </a>
                        .
                      </p>
                    </div>
                  )}

                  {note && <p className="mt-4 text-[11px] text-live/90">{note}</p>}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
