"use client";

import { ImageReveal } from "@motion-commons/motion";

const cases = [
  {
    number: "01",
    discipline: "IDENTITY / 2024",
    title: "A language for the water.",
    caption:
      "Maritime research institute. One wordmark, two alphabets, 42 signage types, tested on a moving deck.",
    art: "mark",
    direction: "up" as const,
  },
  {
    number: "02",
    discipline: "EDITORIAL / 2023",
    title: "280 pages, one argument.",
    caption:
      "Annual index for a design foundation. Fourteen contributors, one running footer, no chapter openings.",
    art: "index",
    direction: "right" as const,
  },
  {
    number: "03",
    discipline: "ENVIRONMENT / 2025",
    title: "Eleven rooms, three languages.",
    caption:
      "Exhibition wayfinding in a former print hall. Drawn at full scale and checked on site over sixty days.",
    art: "route",
    direction: "up" as const,
  },
];

/** Filled plates drawn from the delivered work — mark, page, floor. */
function PlateArt({ kind }: { kind: string }) {
  if (kind === "mark") {
    return (
      <svg className="art-svg" viewBox="0 0 320 360" role="img" aria-label="Maritime wordmark specimen">
        <rect width="320" height="360" fill="var(--sheet)" />
        <g fill="none" stroke="var(--ink)" strokeWidth="1">
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M24 ${40 + i * 36}h272`} opacity="0.12" />
          ))}
        </g>
        <circle cx="64" cy="72" r="22" fill="var(--accent)" />
        <path
          d="M52 72c4-10 12-16 20-16 6 0 10 4 12 10"
          fill="none"
          stroke="var(--sheet)"
          strokeWidth="2.5"
        />
        <text
          x="100"
          y="80"
          fill="var(--ink)"
          fontFamily="var(--font-display)"
          fontSize="36"
          fontWeight="700"
          letterSpacing="-1.5"
        >
          HAV / LAB
        </text>
        <rect x="24" y="120" width="272" height="4" fill="var(--accent)" />
        <g fill="var(--ink)">
          {["DECK A", "DECK B", "HOLD", "BRIDGE", "QUAY", "LAB", "DOCK", "PORT"].map(
            (label, i) => (
              <g key={label}>
                <rect
                  x={24 + (i % 4) * 70}
                  y={150 + Math.floor(i / 4) * 70}
                  width="60"
                  height="52"
                  fill={i === 2 || i === 5 ? "var(--accent)" : "var(--chip)"}
                />
                <text
                  x={54 + (i % 4) * 70}
                  y={180 + Math.floor(i / 4) * 70}
                  textAnchor="middle"
                  fill={i === 2 || i === 5 ? "var(--sheet)" : "var(--ink)"}
                  fontFamily="var(--font-mono)"
                  fontSize="9"
                  letterSpacing="1"
                >
                  {label}
                </text>
              </g>
            ),
          )}
        </g>
        <text
          x="24"
          y="330"
          fill="var(--muted)"
          fontFamily="var(--font-mono)"
          fontSize="10"
          letterSpacing="1.2"
        >
          MARK / TWO ALPHABETS / 42 TYPES
        </text>
      </svg>
    );
  }

  if (kind === "index") {
    return (
      <svg className="art-svg" viewBox="0 0 320 360" role="img" aria-label="Editorial page specimen">
        <rect width="320" height="360" fill="var(--sheet)" />
        <rect x="18" y="18" width="284" height="324" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
        <text
          x="32"
          y="48"
          fill="var(--accent)"
          fontFamily="var(--font-mono)"
          fontSize="11"
          letterSpacing="1.4"
        >
          INDEX / 2023
        </text>
        <text
          x="32"
          y="110"
          fill="var(--ink)"
          fontFamily="var(--font-display)"
          fontSize="64"
          fontWeight="700"
          letterSpacing="-3"
        >
          280
        </text>
        <text
          x="32"
          y="136"
          fill="var(--muted)"
          fontFamily="var(--font-mono)"
          fontSize="10"
          letterSpacing="1.2"
        >
          PAGES / ONE ARGUMENT
        </text>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect
            key={i}
            x="32"
            y={160 + i * 16}
            width={i === 3 ? 200 : 220 - (i % 3) * 28}
            height={i === 3 ? 3 : 1.5}
            fill={i === 3 ? "var(--accent)" : "var(--chip)"}
          />
        ))}
        <rect x="32" y="310" width="80" height="18" fill="var(--ink)" />
        <text
          x="72"
          y="323"
          textAnchor="middle"
          fill="var(--sheet)"
          fontFamily="var(--font-mono)"
          fontSize="9"
          letterSpacing="1"
        >
          VOL. XIV
        </text>
      </svg>
    );
  }

  return (
    <svg className="art-svg" viewBox="0 0 320 360" role="img" aria-label="Exhibition floor route">
      <rect width="320" height="360" fill="var(--sheet)" />
      <text
        x="24"
        y="32"
        fill="var(--muted)"
        fontFamily="var(--font-mono)"
        fontSize="10"
        letterSpacing="1.2"
      >
        HALL / 11 ROOMS / 3 LANGUAGES
      </text>
      {[
        [24, 52],
        [104, 52],
        [184, 52],
        [264, 52],
        [24, 132],
        [104, 132],
        [184, 132],
        [264, 132],
        [24, 212],
        [104, 212],
        [184, 212],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect
            x={x}
            y={y}
            width="64"
            height="64"
            fill={i === 7 ? "var(--accent)" : "var(--chip)"}
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <text
            x={x + 32}
            y={y + 36}
            textAnchor="middle"
            fill={i === 7 ? "var(--sheet)" : "var(--ink)"}
            fontFamily="var(--font-mono)"
            fontSize="12"
            fontWeight="600"
          >
            {String(i + 1).padStart(2, "0")}
          </text>
        </g>
      ))}
      <path
        d="M56 84h160v80H136v80"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M136 244l-8-6v12z" fill="var(--accent)" />
      <text
        x="24"
        y="330"
        fill="var(--ink)"
        fontFamily="var(--font-display)"
        fontSize="22"
        fontWeight="700"
        letterSpacing="-0.5"
      >
        ROOM 08 OPEN
      </text>
    </svg>
  );
}

/** Case-study plates with filled SVG evidence of the delivered work. */
export function CasePlates() {
  return (
    <div className="cases__grid">
      {cases.map((item) => (
        <article className="case" key={item.number}>
          <div className="case__head">
            <span>CASE {item.number}</span>
            <span>{item.discipline}</span>
          </div>

          <ImageReveal className="case__window" direction={item.direction} duration={1000}>
            <div className="case__sheet">
              <div className="art">
                <PlateArt kind={item.art} />
              </div>
            </div>
          </ImageReveal>

          <div className="case__foot">
            <h3>{item.title}</h3>
            <p>{item.caption}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
