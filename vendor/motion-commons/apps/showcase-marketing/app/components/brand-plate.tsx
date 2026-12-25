import type { CSSProperties } from "react";

const mono: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  letterSpacing: "0.1em",
  fill: "var(--ink)",
};

const micro: CSSProperties = { ...mono, fontSize: 11 };

/** Original identity-system plate used as the hero's kinetic visual. */
export function BrandPlate() {
  return (
    <svg
      className="brand-plate__svg"
      viewBox="0 0 520 520"
      xmlns="http://www.w3.org/2000/svg"
      role="presentation"
    >
      <defs>
        <pattern id="fw-grid" width="26" height="26" patternUnits="userSpaceOnUse">
          <path d="M26 0H0V26" fill="none" stroke="var(--ink)" strokeOpacity="0.12" strokeWidth="1" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="520" height="520" fill="var(--paper)" />
      <rect x="0" y="0" width="520" height="520" fill="url(#fw-grid)" />
      <rect x="26" y="26" width="468" height="468" fill="none" stroke="var(--ink)" strokeWidth="2" />
      <g stroke="var(--ink)" strokeWidth="1">
        <path d="M14 20H38 M26 8V32 M482 20H506 M494 8V32 M14 500H38 M26 488V512 M482 500H506 M494 488V512" />
      </g>

      <text x="40" y="52" style={micro}>FIELDWORK / SYSTEM PLATE 01</text>
      <text x="480" y="52" textAnchor="end" style={micro}>EST. 2014 — 06 STUDIOS</text>

      {/* registration target and measured rings */}
      <g fill="none" stroke="var(--ink)" strokeWidth="1.5">
        <circle cx="250" cy="160" r="96" />
        <circle cx="250" cy="160" r="64" strokeOpacity="0.55" />
        <circle cx="250" cy="160" r="32" strokeOpacity="0.35" />
        <path d="M250 48 V272 M138 160 H362" strokeOpacity="0.45" />
        {Array.from({ length: 12 }, (_, index) => {
          const angle = (index * Math.PI) / 6;
          const x1 = 250 + Math.cos(angle) * 96;
          const y1 = 160 + Math.sin(angle) * 96;
          const x2 = 250 + Math.cos(angle) * 108;
          const y2 = 160 + Math.sin(angle) * 108;
          return <path key={index} d={`M${x1} ${y1} L${x2} ${y2}`} />;
        })}
      </g>
      <circle cx="250" cy="160" r="9" fill="var(--accent)" />
      <path d="M250 160 L330 96" stroke="var(--accent)" strokeWidth="3" />
      <text x="350" y="92" style={micro}>01 / GRID</text>

      {/* type specimen */}
      <text x="352" y="188" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 58, fill: "var(--ink)" }}>
        Aa
      </text>
      <path d="M348 200 H488" stroke="var(--ink)" strokeWidth="1" />
      <text x="352" y="222" style={micro}>DISPLAY / 3 WEIGHTS</text>
      <text x="40" y="222" style={micro}>SYNE — INTER — PLX MONO</text>

      {/* vermilion kinetic band */}
      <rect x="26" y="290" width="468" height="104" fill="var(--accent)" />
      <text
        x="48"
        y="368"
        style={{
          fontFamily: "var(--font-display)",
          fontWeight: 800,
          fontSize: 66,
          letterSpacing: "-0.05em",
          fill: "var(--paper)",
        }}
      >
        MOVE
      </text>
      <text x="472" y="312" textAnchor="end" style={{ ...micro, fill: "var(--paper)" }}>
        ONE LINE / MANY FORMATS
      </text>
      <g fill="var(--paper)">
        {Array.from({ length: 10 }, (_, index) => (
          <rect key={index} x={292 + index * 18} y="336" width="10" height="10" opacity={index % 2 ? 0.5 : 1} />
        ))}
      </g>

      {/* storyboard: a mark travelling along the band */}
      <text x="40" y="432" style={micro}>TIMED IN 240 MS STEPS</text>
      <g>
        {[0, 1, 2].map((index) => (
          <g key={index} transform={`translate(${40 + index * 84} 442)`}>
            <rect width="72" height="40" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x={8 + index * 18} y="12" width="16" height="16" fill="var(--accent)" />
            <text x="72" y="52" textAnchor="end" style={{ ...micro, fontSize: 10 }}>
              {index === 0 ? "00:00" : index === 1 ? "00:12" : "00:24"}
            </text>
          </g>
        ))}
      </g>
      <path d="M300 462 H480 M300 458 V466 M480 458 V466" stroke="var(--ink)" strokeWidth="1" />
      <text x="390" y="454" textAnchor="middle" style={{ ...micro, fontSize: 10 }}>
        8 COLUMN GRID / 24 PX BASE
      </text>
      <text x="480" y="492" textAnchor="end" style={micro}>FW — 2026</text>
    </svg>
  );
}
