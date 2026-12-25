import type { CSSProperties } from "react";

export type LeafTone = "ink" | "accent" | "pale";

/** Six original leaf silhouettes with petiole, midrib and curved lateral veins. */
export type LeafShape = "oval" | "lance" | "split" | "heart" | "striped" | "round";

type LeafProps = {
  tone?: LeafTone;
  shape?: LeafShape;
  className?: string;
  style?: CSSProperties;
  /** When true, draw a curved petiole stub under the blade. */
  withPetiole?: boolean;
};

const fills: Record<LeafTone, string> = {
  ink: "var(--ink)",
  accent: "var(--accent)",
  pale: "var(--canvas)",
};

/** Blade outlines — species-distinct silhouettes with venation-ready asymmetry. */
const blades: Record<LeafShape, string> = {
  oval:
    "M50 20 C66 28 86 54 88 96 C90 132 72 156 50 168 C28 156 10 132 12 96 C14 54 34 28 50 20 Z",
  lance:
    "M50 14 C58 36 68 78 64 118 C60 146 54 162 50 172 C46 162 40 146 36 118 C32 78 42 36 50 14 Z",
  split:
    "M50 18 C70 26 92 48 94 78 C96 96 84 108 74 112 C88 118 96 136 90 152 C84 164 66 168 50 170 C34 168 16 164 10 152 C4 136 12 118 26 112 C16 108 4 96 6 78 C8 48 30 26 50 18 Z",
  heart:
    "M50 38 C40 16 10 22 14 56 C18 88 36 124 50 170 C64 124 82 88 86 56 C90 22 60 16 50 38 Z",
  striped:
    "M50 12 C56 40 60 90 58 140 L58 168 L42 168 L42 140 C40 90 44 40 50 12 Z",
  round:
    "M50 22 C78 22 94 48 92 90 C90 128 74 158 50 170 C26 158 10 128 8 90 C6 48 22 22 50 22 Z",
};

const reach: Record<LeafShape, number> = {
  oval: 24,
  lance: 11,
  split: 26,
  heart: 22,
  striped: 6,
  round: 28,
};

function LeafVeins({ shape }: { shape: LeafShape }) {
  if (shape === "striped") {
    return (
      <g className="leaf__veins">
        {[32, 48, 64, 80, 96, 112, 128, 144, 158].map((y) => (
          <path key={y} d={`M41 ${y} Q50 ${y - 1} 59 ${y}`} />
        ))}
      </g>
    );
  }

  const width = reach[shape];

  return (
    <g className="leaf__veins">
      {[0, 1, 2, 3, 4, 5, 6].map((index) => {
        const y = 42 + index * 16;
        const span = width * (1 - Math.abs(index - 2.8) / 7.2);
        const lift = 5 + (index % 2) * 3;
        return (
          <g key={index}>
            <path d={`M50 ${y + 5} Q ${50 + span * 0.45} ${y - lift * 0.15} ${50 + span} ${y - lift}`} />
            <path d={`M50 ${y + 5} Q ${50 - span * 0.45} ${y - lift * 0.15} ${50 - span} ${y - lift}`} />
          </g>
        );
      })}
      {shape === "split" && (
        <>
          <path d="M86 66 Q70 72 62 86" />
          <path d="M14 90 Q30 96 38 112" />
          <path d="M82 122 Q68 126 58 138" />
          <path d="M72 50 Q62 56 54 68" />
          <path d="M28 54 Q38 60 46 72" />
        </>
      )}
      {shape === "heart" && (
        <>
          <path d="M36 70 Q42 88 48 110" />
          <path d="M64 70 Q58 88 52 110" />
        </>
      )}
    </g>
  );
}

/** A flat, hand-drawn SVG leaf: petiole, silhouette, midrib and curved veins. */
export function Leaf({
  tone = "accent",
  shape = "oval",
  className,
  style,
  withPetiole = true,
}: LeafProps) {
  return (
    <svg
      className={["leaf", `leaf--${tone}`, `leaf--${shape}`, className].filter(Boolean).join(" ")}
      style={{ "--leaf-fill": fills[tone], ...style } as CSSProperties}
      viewBox="0 0 100 188"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      {withPetiole ? (
        <path
          className="leaf__petiole"
          d="M50 186 C48 172 47 158 50 146"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : null}
      <path className="leaf__blade" d={blades[shape]} fill="var(--leaf-fill)" />
      <path className="leaf__rib" d="M50 28 C51 70 51 120 50 160" />
      <LeafVeins shape={shape} />
    </svg>
  );
}
