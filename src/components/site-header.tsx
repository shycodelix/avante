"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { COMMAND_EVENT } from "@/lib/events";
import { getLenis } from "@/lib/lenis-store";
import type { Availability } from "@/lib/availability";
import type { SocialLink } from "@/lib/types";
import { SocialLinks } from "@/components/social-links";

/** Every destination the site can offer, with the availability flag that gates it. */
const NAV: {
  href: string;
  label: string;
  note: string;
  gate?: keyof Availability;
}[] = [
  { href: "/", label: "Studio", note: "Organisation & work" },
  { href: "/news", label: "News", note: "Reporting and league announcements", gate: "news" },
  { href: "/teams", label: "Teams", note: "Live rosters from VLR.gg", gate: "teams" },
  { href: "/matches", label: "Matches", note: "Live scores, fixtures and results", gate: "matches" },
  { href: "/leagues", label: "Leagues", note: "Standings and season formats", gate: "leagues" },
  { href: "/transfers", label: "Transfers", note: "Signings, reports and rumours", gate: "transfers" },
  { href: "/cosplay", label: "Cosplay", note: "Builds, makers and studio shoots", gate: "cosplay" },
  { href: "/events", label: "Events", note: "LANs, online cups and studio nights", gate: "events" },
  { href: "/gaming-tech", label: "Gaming & tech", note: "Hardware, patches and meta", gate: "gamingTech" },
];

const FOCUSABLE =
  'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])';

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({
  liveCount,
  socials,
  availability,
  canSearch,
}: {
  liveCount: number;
  socials: SocialLink[];
  availability: Availability;
  canSearch: boolean;
}) {
  const pathname = usePathname();

  // A link is shown only while its dataset has verified items. A hub that goes
  // empty overnight loses its nav entry on the next render, rather than leading
  // to an apology page from the main menu.
  const nav = NAV.filter((item) => !item.gate || availability[item.gate]);
  const menuLinks = nav.filter((item) => item.href !== "/");

  // The menu stores which route it was opened on rather than a boolean, so a
  // navigation closes it implicitly: the stored path no longer matches.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const open = menuPath === pathname;
  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Menu is a modal surface: lock the page, trap Tab, close on Escape and give
  // focus back to the control that opened it.
  useEffect(() => {
    if (!open) {
      getLenis()?.start();
      return;
    }

    getLenis()?.stop();
    const panel = panelRef.current;
    const toggle = toggleRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuPath(null);
        return;
      }
      if (event.key !== "Tab" || !panel) return;

      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null,
      );
      if (items.length === 0) return;

      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && active === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      getLenis()?.start();
      toggle?.focus();
    };
  }, [open]);

  const openSearch = () => {
    setMenuPath(null);
    window.dispatchEvent(new CustomEvent(COMMAND_EVENT));
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-bone/10 bg-ink/85 backdrop-blur-md">
        <div className="wrap flex h-16 items-center justify-between gap-4 md:h-[72px]">
          <Link
            href="/"
            className="group flex shrink-0 items-baseline gap-2"
            aria-label="Avante Esports — home"
          >
            <span className="font-display text-[1.4rem] font-extrabold leading-none tracking-[-0.055em] md:text-2xl">
              AVANTE
            </span>
            <span className="mb-[3px] block h-2 w-2 bg-cobalt transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>

          <nav aria-label="Primary" className="hidden items-center lg:flex">
            {nav.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative px-3 py-2 text-[13px] transition-colors",
                    active ? "text-bone" : "text-bone/66 hover:text-bone",
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-3 -bottom-px h-px bg-cobalt" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {canSearch && (
              <button
                type="button"
                onClick={openSearch}
                aria-keyshortcuts="Meta+K Control+K"
                className="flex h-9 items-center gap-2 border border-bone/15 px-2.5 text-[11px] text-bone/70 transition-colors hover:border-bone/40 hover:text-bone"
              >
                <span aria-hidden>⌕</span>
                <span className="hidden sm:inline" aria-hidden>
                  Search
                </span>
                {/* The name comes from content so it always contains the visible
                    label; the sr-only copy keeps it present when the visible
                    word is hidden on narrow screens. */}
                <span className="sr-only">Search the site</span>
                <kbd
                  aria-hidden
                  className="hidden border border-bone/20 px-1 text-[10px] text-bone/70 md:inline"
                >
                  ⌘K
                </kbd>
              </button>
            )}
            <SocialLinks
              links={socials}
              variant="icons"
              className="mr-1 hidden gap-0.5 xl:flex"
            />
            {availability.matches && (
              <Link
                href="/matches"
                className={cn(
                  "hidden items-center gap-2 border px-2.5 py-1.5 text-[11px] transition-colors sm:inline-flex",
                  liveCount > 0
                    ? "border-live/40 text-bone hover:border-live"
                    : "border-bone/15 text-bone/70 hover:border-bone/30 hover:text-bone",
                )}
              >
                <span className="relative flex h-1.5 w-1.5">
                  {liveCount > 0 && (
                    <span className="absolute inset-0 animate-ping rounded-full bg-live opacity-75" />
                  )}
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      liveCount > 0 ? "bg-live" : "bg-bone/50",
                    )}
                  />
                </span>
                {liveCount > 0 ? `${liveCount} on air` : "Off air"}
              </Link>
            )}

            <button
              ref={toggleRef}
              type="button"
              onClick={() => setMenuPath(open ? null : pathname)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="flex h-9 items-center gap-2 border border-bone/15 px-3 text-[12px] text-bone/80 transition-colors hover:border-bone/40 hover:text-bone lg:hidden"
            >
              {open ? "Close" : "Menu"}
              <span className="flex flex-col gap-[3px]" aria-hidden>
                <span
                  className={cn(
                    "block h-px w-3.5 bg-current transition-transform",
                    open && "translate-y-[4px] rotate-45",
                  )}
                />
                <span
                  className={cn(
                    "block h-px w-3.5 bg-current transition-opacity",
                    open && "opacity-0",
                  )}
                />
                <span
                  className={cn(
                    "block h-px w-3.5 bg-current transition-transform",
                    open && "-translate-y-[4px] -rotate-45",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Sibling of the header, not a child: `backdrop-blur` on the header would
          otherwise become the containing block and collapse this fixed overlay. */}
      {open && (
        <div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="menu-panel fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto border-t border-bone/10 bg-ink md:top-[72px] lg:hidden"
          data-lenis-prevent
        >
          <nav aria-label="Hubs" className="wrap flex min-h-full flex-col py-6">
            {canSearch && (
              <button
                type="button"
                onClick={openSearch}
                className="flex items-center justify-between border-b border-bone/10 py-4 text-left"
              >
                <span className="font-display text-2xl tracking-tight text-bone">
                  Search
                </span>
                <span className="text-[11px] text-bone/65">Stories, teams, matches</span>
              </button>
            )}
            <Link
              href="/"
              className="group flex items-baseline justify-between border-b border-bone/10 py-4"
            >
              <span className="font-display text-2xl tracking-tight">Studio</span>
              <span className="text-[11px] text-bone/65">Organisation & work</span>
            </Link>
            {menuLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group border-b border-bone/10 py-4"
              >
                <span className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-2xl tracking-tight text-bone">
                    {link.label}
                  </span>
                  <span className="hidden shrink-0 text-[11px] text-bone/65 sm:block">
                    {link.note}
                  </span>
                </span>
              </Link>
            ))}
            <div className="mt-auto pt-8">
              <SocialLinks
                links={socials}
                variant="text"
                className="text-[11px] text-bone/70"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-bone/10 pt-4 text-[11px] text-bone/65">
                <span>Cebu · Philippines · est. 2019</span>
                <a
                  className="text-bone/81 underline decoration-cobalt decoration-2 underline-offset-4"
                  href="mailto:studio@avante.gg"
                >
                  studio@avante.gg
                </a>
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
