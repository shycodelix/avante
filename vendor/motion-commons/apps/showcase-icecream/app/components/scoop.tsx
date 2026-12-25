"use client";

import type { CSSProperties } from "react";

export type ScoopFlavour =
  | "milk"
  | "raspberry"
  | "pistachio"
  | "buttermilk"
  | "chocolate";

const FLAVOUR_FILL: Record<ScoopFlavour, string> = {
  milk: "#fff8ec",
  raspberry: "#c12748",
  pistachio: "#8fa56a",
  buttermilk: "#efe3b8",
  chocolate: "#3a2618",
};

/** Light always from upper-left; inclusions differ per flavour. */
function FlavourInclusions({
  flavour,
  dark,
}: {
  flavour: ScoopFlavour;
  dark: boolean;
}) {
  const ink = "var(--ink)";
  if (flavour === "milk") {
    return (
      <g opacity={0.55}>
        {[
          [48, 52],
          [72, 64],
          [38, 70],
          [86, 48],
          [58, 78],
        ].map(([cx, cy], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={1.4 + (i % 2) * 0.5}
            fill={ink}
            opacity={0.35}
          />
        ))}
      </g>
    );
  }
  if (flavour === "raspberry") {
    return (
      <g>
        {[
          [44, 48],
          [68, 58],
          [52, 72],
          [80, 44],
          [36, 62],
          [74, 76],
          [58, 40],
        ].map(([cx, cy], i) => (
          <ellipse
            key={i}
            cx={cx}
            cy={cy}
            rx={2.2}
            ry={1.6}
            fill={dark ? "rgba(244,239,227,0.35)" : "#8a1a32"}
            stroke={ink}
            strokeWidth={0.6}
            opacity={0.85}
          />
        ))}
      </g>
    );
  }
  if (flavour === "pistachio") {
    return (
      <g>
        {[
          [42, 50, -18],
          [70, 44, 22],
          [56, 68, -8],
          [84, 62, 35],
          [34, 66, 12],
        ].map(([cx, cy, rot], i) => (
          <ellipse
            key={i}
            cx={cx}
            cy={cy}
            rx={5}
            ry={2.4}
            fill="#d8c48a"
            stroke={ink}
            strokeWidth={0.75}
            transform={`rotate(${rot} ${cx} ${cy})`}
          />
        ))}
      </g>
    );
  }
  if (flavour === "buttermilk") {
    return (
      <g fill="none" stroke={ink} strokeWidth={1} opacity={0.28}>
        <path d="M30 56 C48 48 72 68 94 52" />
        <path d="M28 70 C50 62 70 82 96 66" />
        <path d="M36 44 C54 54 74 40 90 50" />
      </g>
    );
  }
  return (
    <g>
      {[
        [46, 50],
        [66, 62],
        [40, 72],
        [78, 48],
        [58, 40],
        [84, 70],
      ].map(([cx, cy], i) => (
        <rect
          key={i}
          x={cx - 3}
          y={cy - 2}
          width={6}
          height={4}
          rx={0.8}
          fill="#1a120c"
          stroke={dark ? "rgba(244,239,227,0.25)" : ink}
          strokeWidth={0.7}
          transform={`rotate(${i * 18} ${cx} ${cy})`}
        />
      ))}
    </g>
  );
}

/** Filled SVG scoop with ripples, drips, flavour inclusions, and a shared light direction. */
export function Scoop({
  flavour = "milk",
  className,
  style,
}: {
  flavour?: ScoopFlavour;
  className?: string;
  style?: CSSProperties;
}) {
  const fill = FLAVOUR_FILL[flavour];
  const dark = flavour === "chocolate" || flavour === "raspberry";
  const shade = dark ? "rgba(0,0,0,0.22)" : "rgba(19,18,16,0.12)";
  const gloss = dark ? "rgba(244,239,227,0.32)" : "rgba(255,255,255,0.62)";

  return (
    <span
      aria-hidden="true"
      className={["scoop", `scoop--${flavour}`, className].filter(Boolean).join(" ")}
      style={style}
    >
      <svg viewBox="0 0 120 130" focusable="false" role="presentation">
        {/* Body */}
        <ellipse cx="60" cy="56" rx="52" ry="48" fill={fill} stroke="var(--ink)" strokeWidth="1.5" />
        {/* Right/bottom shade — light from upper-left */}
        <path
          d="M78 28 C102 38 108 62 96 86 C86 102 68 108 52 104 C72 96 88 78 90 56 C92 42 88 32 78 28 Z"
          fill={shade}
        />
        {/* Surface ripples */}
        <path
          d="M22 50 Q46 42 60 52 Q74 62 98 48"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1"
          opacity="0.22"
        />
        <path
          d="M26 64 Q48 56 62 66 Q78 76 96 60"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1"
          opacity="0.18"
        />
        <path
          d="M30 76 Q52 70 64 78 Q80 88 94 74"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="0.9"
          opacity="0.14"
        />
        <FlavourInclusions flavour={flavour} dark={dark} />
        {/* Drips */}
        <path
          d="M28 78 C34 94 38 108 36 118 C42 108 48 96 52 82"
          fill={fill}
          stroke="var(--ink)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M64 86 C68 100 70 112 68 122 C74 112 78 102 80 90"
          fill={fill}
          stroke="var(--ink)"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M88 80 C92 92 94 104 92 114 C97 104 100 94 102 84"
          fill={fill}
          stroke="var(--ink)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        {/* Upper-left gloss */}
        <ellipse cx="40" cy="36" rx="14" ry="9" fill={gloss} />
        <ellipse cx="52" cy="30" rx="5" ry="3" fill={gloss} opacity={0.55} />
      </svg>
    </span>
  );
}
