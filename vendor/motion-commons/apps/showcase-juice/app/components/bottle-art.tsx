import type { CSSProperties } from "react";

type BottleArtProps = {
  number: string;
  name: string;
  subtitle: string;
  kind: "citrus" | "ginger" | "green";
  tone: "orange" | "paper" | "ink";
};

const mono: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  letterSpacing: "0.08em",
  fill: "var(--ink)",
};

const micro: CSSProperties = { ...mono, fontSize: 10 };

const display: CSSProperties = {
  fontFamily: "var(--font-display)",
  fontSize: 15,
  letterSpacing: "-0.04em",
};

/** Original vector bottle label drawing — solid shapes and hard strokes only. */
export function BottleArt({ number, name, subtitle, kind, tone }: BottleArtProps) {
  const gridId = `juice-grid-${number}`;
  const clipId = `juice-bottle-${number}`;
  const ingredients = subtitle.split(" · ");

  return (
    <svg
      className={`bottle-art bottle-art--${tone}`}
      viewBox="0 0 300 410"
      preserveAspectRatio="xMidYMid meet"
      xmlns="http://www.w3.org/2000/svg"
      role="presentation"
    >
      <defs>
        <pattern id={gridId} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0 H0 V24" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" />
        </pattern>
        <clipPath id={clipId}>
          <path d="M104 100 Q104 76 136 74 L164 74 Q196 76 196 100 V338 Q196 350 184 350 H116 Q104 350 104 338 Z" />
        </clipPath>
      </defs>

      <rect width="300" height="400" fill={`url(#${gridId})`} />
      <g stroke="var(--ink)" strokeWidth="1">
        <path d="M12 18 H24 M18 12 V24 M276 18 H288 M282 12 V24" />
        <path d="M12 376 H24 M18 370 V382 M276 376 H288 M282 370 V382" />
      </g>
      <text
        x="150"
        y="166"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-display)", fontSize: 150, fill: "var(--ink)", opacity: 0.05 }}
      >
        {number}
      </text>
      <text x="150" y="30" textAnchor="middle" style={micro}>
        BOTTLED WITHIN THE HOUR
      </text>

      {/* vertical dimension */}
      <path d="M42 74 V350 M38 74 H46 M38 350 H46" stroke="var(--ink)" strokeWidth="1" />
      <text
        x="30"
        y="212"
        textAnchor="middle"
        transform="rotate(-90 30 212)"
        style={micro}
      >
        300 ML / ONE SERVING
      </text>

      {/* cap and neck */}
      <rect x="128" y="42" width="44" height="16" fill="var(--ink)" />
      <g stroke="var(--cream)" strokeWidth="1">
        {Array.from({ length: 7 }, (_, index) => (
          <path key={index} d={`M${133 + index * 6} 42 V58`} />
        ))}
      </g>
      <rect x="136" y="58" width="28" height="18" fill="var(--fill)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M136 64 H164" stroke="var(--ink)" strokeWidth="1" />

      {/* body, liquid and glass highlights */}
      <path
        d="M104 100 Q104 76 136 74 L164 74 Q196 76 196 100 V338 Q196 350 184 350 H116 Q104 350 104 338 Z"
        fill="var(--fill)"
        stroke="var(--ink)"
        strokeWidth="2"
      />
      <g clipPath={`url(#${clipId})`}>
        <path d="M118 80 V350 M182 80 V350" stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="2" />
        <path d="M104 124 H196 M104 332 H196" stroke="var(--ink)" strokeOpacity="0.4" strokeWidth="1" />
      </g>

      {/* paper label with a drawing of the blend's produce */}
      <rect x="116" y="138" width="68" height="124" fill="var(--label)" stroke="var(--ink)" strokeWidth="2" />
      <g fill="var(--label-ink)" stroke="var(--label-ink)">
        {kind === "citrus" && (
          <g transform="translate(150 188)" fill="none" strokeWidth="2">
            <circle r="18" />
            {Array.from({ length: 8 }, (_, index) => (
              <path
                key={index}
                d="M0 0 L0 -15"
                strokeWidth="1.5"
                transform={`rotate(${index * 45})`}
              />
            ))}
            <circle r="3" fill="currentColor" stroke="none" />
          </g>
        )}
        {kind === "ginger" && (
          <g transform="translate(150 188)" fill="none" strokeWidth="2">
            <path d="M-22 8 C-28 -4 -14 -18 -2 -12 C4 -24 18 -16 20 -4 C30 -2 28 14 14 16 C4 24 -14 22 -22 8 Z" />
            <path d="M-10 -4 C-4 -10 6 -8 10 0" strokeWidth="1.5" />
            <path d="M2 8 C8 4 16 8 18 14" strokeWidth="1.5" />
          </g>
        )}
        {kind === "green" && (
          <g transform="translate(150 188)" fill="none" strokeWidth="2">
            <path d="M0 -22 V20" />
            <path d="M0 -10 C-18 -18 -24 -2 -10 4 C-2 8 0 -2 0 -10 Z" />
            <path d="M0 2 C18 -6 24 10 10 14 C2 16 0 8 0 2 Z" />
            <path d="M0 12 C-12 18 -8 28 0 22 Z" />
          </g>
        )}
      </g>
      <text x="150" y="158" textAnchor="middle" style={{ ...micro, fill: "var(--label-ink)" }}>
        PULP / {number}
      </text>
      <text x="150" y="232" textAnchor="middle" style={{ ...display, fill: "var(--label-ink)" }}>
        {name}
      </text>
      <text x="150" y="246" textAnchor="middle" style={{ ...micro, fill: "var(--label-ink)" }}>
        {ingredients[0]}
      </text>
      {ingredients.slice(1).map((line, index) => (
        <text
          key={line}
          x="150"
          y={257 + index * 10}
          textAnchor="middle"
          style={{ ...micro, fill: "var(--label-ink)" }}
        >
          {line}
        </text>
      ))}
      <g stroke="var(--label-ink)" strokeWidth="1">
        {Array.from({ length: 11 }, (_, index) => (
          <path key={index} d={`M${124 + index * 4} 274 V286`} />
        ))}
      </g>
      <text x="150" y="296" textAnchor="middle" style={{ ...micro, fill: "var(--label-ink)" }}>
        100% FRUIT
      </text>

      {/* cap-date stamp and bottom dimension */}
      <circle cx="222" cy="80" r="19" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
      <text x="222" y="84" textAnchor="middle" style={mono}>48H</text>
      <path d="M104 366 H196 M104 362 V370 M196 362 V370" stroke="var(--ink)" strokeWidth="1" />
      <text x="150" y="362" textAnchor="middle" style={micro}>300 ML</text>
      <text x="256" y="350" textAnchor="end" style={micro}>DATE ON CAP</text>
    </svg>
  );
}
