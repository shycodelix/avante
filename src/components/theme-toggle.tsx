"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

export type Theme = "dark" | "light";

/** The key the pre-paint script in the root layout reads. */
export const THEME_STORAGE_KEY = "avante-theme";

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

/**
 * Dark / light switch for the whole site.
 *
 * The theme is set on `<html data-theme>` and the tokens in `globals.css` do the
 * repainting, so no component carries a second colour for light mode. The choice
 * is remembered, the system preference is the starting point, and the root layout
 * runs the same lookup before paint so a reader never sees a dark flash.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === "light" ? "light" : "dark");
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    apply(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private mode: the choice lasts this session only.
    }
  }

  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={theme === "light"}
      className={cn(
        "flex h-11 w-11 shrink-0 items-center justify-center border border-bone/15 text-bone/60 transition-colors hover:border-bone/40 hover:text-bone sm:h-9 sm:w-9",
        className,
      )}
    >
      <span className="sr-only">{label}</span>
      {theme === "dark" ? (
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6" />
        </svg>
      )}
    </button>
  );
}
