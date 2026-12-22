import type { CSSProperties } from "react";

type Tone = "paper" | "ink" | "accent" | "outline";

const toneFill: Record<Tone, string> = {
  paper: "var(--paper)",
  ink: "var(--ink)",
  accent: "var(--accent)",
  outline: "transparent",
};

type FlowerProps = {
  tone?: Tone;
  petals?: number;
  className?: string;
  style?: CSSProperties;
};

/**
 * A vector bloom. Each petal is a shaped path with its own centre vein, set on a
 * consistent 100-unit grid, and the disc is stippled rather than a flat circle.
 */
export function Flower({ tone = "paper", petals = 6, className, style }: FlowerProps) {
  return (
    <div
      className={["flower", `flower--${tone}`, className].filter(Boolean).join(" ")}
      style={{ "--tone-fill": toneFill[tone], ...style } as CSSProperties}
      aria-hidden="true"
    >
      <svg className="flower__svg" viewBox="0 0 100 100">
        {Array.from({ length: petals }, (_, index) => {
          const angle = (360 / petals) * index;
          const tip = 5 + (index % 3) * 2;
          const petal = `M 50 55 C 36 43, 33 ${tip + 13}, 50 ${tip} C 67 ${tip + 13}, 64 43, 50 55 Z`;
          const vein = `M 50 51 Q ${49 - (index % 2) * 2} ${tip + 20} 50 ${tip + 5}`;
          return (
            <g key={index} transform={`rotate(${angle} 50 50)`}>
              <path className="flower__petal" d={petal} />
              <path className="flower__vein" d={vein} />
            </g>
          );
        })}
        <circle className="flower__halo" cx="50" cy="50" r="12.5" />
        <circle className="flower__core" cx="50" cy="50" r="8.5" />
        {Array.from({ length: 10 }, (_, index) => {
          const angle = (Math.PI * 2 * index) / 10;
          return (
            <circle
              key={index}
              className="flower__seed"
              cx={50 + Math.cos(angle) * 4.6}
              cy={50 + Math.sin(angle) * 4.6}
              r="1"
            />
          );
        })}
      </svg>
    </div>
  );
}

type StemProps = {
  bend?: number;
  leaves?: boolean;
};

/** A gently curved stem with two veined leaves, drawn on the same 40 × 100 grid. */
export function Stem({ bend = 8, leaves = true }: StemProps) {
  const stem = `M 20 100 C ${20 + bend} 74, ${20 - bend} 44, 20 2`;
  return (
    <svg
      className="stem__svg"
      viewBox="0 0 40 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="stem__line" d={stem} />
      {leaves && (
        <>
          <path className="stem__leaf" d="M 19 70 C 6 66, 2 54, 4 44 C 15 47, 21 57, 19 70 Z" />
          <path className="stem__leaf-vein" d="M 18 68 L 5 46" />
          <path className="stem__leaf" d="M 21 84 C 34 79, 38 67, 36 57 C 25 61, 19 71, 21 84 Z" />
          <path className="stem__leaf-vein" d="M 22 82 L 35 59" />
        </>
      )}
    </svg>
  );
}
