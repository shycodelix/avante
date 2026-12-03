"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { cn } from "@/lib/cn";
import type { SessionUser } from "@/lib/types";

type Mode = "signin" | "signup";

const INPUT =
  "mt-1 block w-full border border-bone/15 bg-ink-3/50 px-3 py-2 text-[13px] text-bone placeholder:text-bone/25 transition-colors focus:border-cobalt focus:outline-none";

/**
 * Email and password sign-in / sign-up.
 *
 * Both actions live in one control so a reader never has to guess which of two
 * pages they are on. When rendered inside the header drawer the parent takes the
 * returned profile; on the account page the route is simply refreshed.
 */
export function EmailAuthForm({
  onSignedIn,
  defaultMode = "signin",
}: {
  onSignedIn?: (user: SessionUser) => void;
  defaultMode?: Mode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const signup = mode === "signup";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(undefined);

    try {
      const response = await fetch(`/api/auth/email/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signup ? { email, name, password } : { email, password }),
        signal: AbortSignal.timeout(15_000),
      });
      const payload = (await response.json()) as { user?: SessionUser; error?: string };

      if (!response.ok || !payload.user) {
        setError(payload.error ?? "That did not work. Try again.");
        setPassword("");
        return;
      }

      setPassword("");
      if (onSignedIn) onSignedIn(payload.user);
      else router.refresh();
    } catch {
      setError("The connection dropped. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Email account"
        className="flex gap-1 border border-bone/15 p-1"
      >
        {(["signin", "signup"] as Mode[]).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => {
              setMode(value);
              setError(undefined);
            }}
            className={cn(
              "flex-1 px-2 py-1.5 text-[11px] transition-colors",
              mode === value
                ? "bg-bone text-ink"
                : "text-bone/55 hover:text-bone",
            )}
          >
            {value === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 space-y-3">
        {signup && (
          <label className="block">
            <span className="text-[10px] uppercase tracking-[0.12em] text-bone/35">Name</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              placeholder="Optional"
              maxLength={60}
              className={INPUT}
            />
          </label>
        )}

        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.12em] text-bone/35">Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            className={INPUT}
          />
        </label>

        <label className="block">
          <span className="text-[10px] uppercase tracking-[0.12em] text-bone/35">
            Password
          </span>
          <span className="relative block">
            <input
              type={reveal ? "text" : "password"}
              required
              minLength={8}
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder={signup ? "At least 8 characters" : "Your password"}
              className={cn(INPUT, "pr-14")}
            />
            <button
              type="button"
              onClick={() => setReveal((value) => !value)}
              aria-pressed={reveal}
              className="absolute inset-y-0 right-2 flex items-center text-[10px] text-bone/40 transition-colors hover:text-bone"
            >
              {reveal ? "Hide" : "Show"}
            </button>
          </span>
        </label>

        {error && (
          <p
            role="alert"
            className="border border-live/40 bg-live/10 px-2.5 py-1.5 text-[11px] leading-relaxed text-bone/85"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full border border-cobalt bg-cobalt px-3 py-2 text-[12px] font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Working…" : signup ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-3 text-[10px] leading-relaxed text-bone/30">
        {signup
          ? "8 characters minimum. No verification email is sent yet, and nothing here is used for marketing."
          : "No password reset yet — ask the desk at avanteesports@gmail.com and we will sort it out."}
      </p>
    </div>
  );
}
