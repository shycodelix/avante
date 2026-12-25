import type { CSSProperties } from "react";

type Kind = "citrus" | "ginger" | "green";

type ProduceProps = {
  kind: Kind;
  className?: string;
  style?: CSSProperties;
};

/**
 * Blend produce drawn in the same technical line weight as the press diagram:
 * 2px ink strokes, registration marks, and one flat fill colour each.
 */
export function Produce({ kind, className, style }: ProduceProps) {
  return (
    <div
      className={["produce", `produce--${kind}`, className].filter(Boolean).join(" ")}
      style={style}
      aria-hidden="true"
    >
      <svg
        className="produce__svg"
        viewBox="0 0 200 200"
        xmlns="http://www.w3.org/2000/svg"
        role="presentation"
      >
        <g stroke="var(--ink)" strokeWidth="1" fill="none">
          <path d="M12 18 H24 M18 12 V24 M176 18 H188 M182 12 V24" />
          <path d="M12 182 H24 M18 176 V188 M176 182 H188 M182 176 V188" />
        </g>

        {kind === "citrus" && (
          <g stroke="var(--ink)" strokeWidth="2" fill="none">
            <circle cx="100" cy="100" r="62" fill="var(--accent)" />
            {Array.from({ length: 8 }, (_, index) => (
              <path
                key={index}
                d="M100 100 L100 44"
                transform={`rotate(${index * 45} 100 100)`}
                strokeWidth="1.5"
              />
            ))}
            <circle cx="100" cy="100" r="8" fill="var(--cream)" />
            <circle cx="100" cy="100" r="62" />
            <path d="M38 100 H162 M100 38 V162" strokeWidth="1" strokeOpacity="0.35" />
          </g>
        )}

        {kind === "ginger" && (
          <g stroke="var(--ink)" strokeWidth="2" fill="none">
            {/* Cross-section rhizome: one flat fill, press-diagram line weight. */}
            <ellipse cx="100" cy="102" rx="68" ry="46" fill="var(--accent)" />
            <ellipse cx="100" cy="102" rx="68" ry="46" />
            <ellipse cx="100" cy="102" rx="38" ry="24" fill="var(--cream)" strokeWidth="1.5" />
            <circle cx="100" cy="102" r="10" fill="var(--paper)" />
            <circle cx="100" cy="102" r="10" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <path
                key={deg}
                d="M100 102 L100 58"
                transform={`rotate(${deg} 100 102)`}
                strokeWidth="1.25"
                strokeOpacity="0.55"
              />
            ))}
            <path d="M32 102 H168" strokeWidth="1" strokeOpacity="0.35" />
            <path d="M42 148 H158 M42 144 V152 M158 144 V152" strokeWidth="1" />
            <text
              x="100"
              y="174"
              textAnchor="middle"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 9,
                letterSpacing: "0.1em",
                fill: "var(--ink)",
              }}
            >
              RHIZOME / CROSS-CUT
            </text>
          </g>
        )}

        {kind === "green" && (
          <g stroke="var(--ink)" strokeWidth="2" fill="none">
            {/* Cucumber section: flat fill + seed ring, same register marks as citrus. */}
            <ellipse cx="100" cy="96" rx="70" ry="54" fill="#c5d4a8" />
            <ellipse cx="100" cy="96" rx="70" ry="54" />
            <ellipse cx="100" cy="96" rx="42" ry="30" fill="var(--cream)" strokeWidth="1.5" />
            {[
              [100, 78],
              [118, 90],
              [118, 108],
              [100, 118],
              [82, 108],
              [82, 90],
            ].map(([cx, cy], index) => (
              <ellipse
                key={index}
                cx={cx}
                cy={cy}
                rx="5"
                ry="3.5"
                fill="var(--accent)"
                stroke="var(--ink)"
                strokeWidth="1.25"
                transform={`rotate(${index * 30} ${cx} ${cy})`}
              />
            ))}
            <path d="M30 96 H170 M100 42 V150" strokeWidth="1" strokeOpacity="0.3" />
            <path d="M42 160 H158 M42 156 V164 M158 156 V164" strokeWidth="1" />
            <text
              x="100"
              y="180"
              textAnchor="middle"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 9,
                letterSpacing: "0.1em",
                fill: "var(--ink)",
              }}
            >
              CUCUMBER / SECTION
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
