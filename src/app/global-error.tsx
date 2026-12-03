"use client";

import { useEffect } from "react";

/**
 * The boundary above the root layout.
 *
 * `error.tsx` catches a failed segment and keeps the shell around it. A throw in
 * the layout itself — the header's board read, the theme script, a provider
 * payload the shell cannot survive — replaces the document, and Next renders
 * this instead. Nothing may depend on the layout here: `globals.css` is imported
 * by the layout, so tokens and Tailwind classes are not guaranteed, which is why
 * every rule below is inline and the palette is written out.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: "#0a0c0d",
          color: "#f1ede3",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
          WebkitFontSmoothing: "antialiased",
        }}
      >
        <main style={{ maxWidth: "44rem", margin: "0 auto", padding: "6rem 1.5rem 4rem" }}>
          <p
            style={{
              margin: 0,
              fontSize: 11,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#9c978b",
            }}
          >
            Avante Esports
          </p>

          <h1
            style={{
              margin: "1.1rem 0 0",
              fontSize: "clamp(2rem, 6vw, 3rem)",
              lineHeight: 1.02,
              letterSpacing: "-0.045em",
              fontWeight: 800,
            }}
          >
            The site could not start
          </h1>

          <p style={{ margin: "1.25rem 0 0", fontSize: 15, lineHeight: 1.65, color: "#d6d0c1" }}>
            Something failed before the page rendered, which is usually an upstream
            source rather than this page. Try again first — most provider faults are
            momentary.
            {error.digest ? ` Reference ${error.digest}.` : ""}
          </p>

          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "2rem",
              padding: "0.6rem 1.1rem",
              fontSize: 13,
              color: "#f1ede3",
              background: "transparent",
              border: "1px solid #3a4245",
              cursor: "pointer",
              font: "inherit",
            }}
          >
            Try again
          </button>

          <p style={{ margin: "2.25rem 0 0", fontSize: 12, lineHeight: 1.7, color: "#9c978b" }}>
            If it keeps happening, write to{" "}
            <a href="mailto:avanteesports@gmail.com" style={{ color: "#cbb776" }}>
              avanteesports@gmail.com
            </a>{" "}
            or ask in the{" "}
            <a href="https://discord.gg/YjEVdVfAjc" style={{ color: "#cbb776" }}>
              Discord
            </a>
            .
          </p>
        </main>
      </body>
    </html>
  );
}
