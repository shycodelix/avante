import type { CSSProperties, ReactNode } from "react";

const mono: CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  letterSpacing: "0.1em",
  fill: "var(--ink)",
};

const micro: CSSProperties = { ...mono, fontSize: 11 };

function Frame({ index, children }: { index: number; children: ReactNode }) {
  return (
    <svg
      className={`project-art__svg project-art__svg--${index + 1}`}
      viewBox="0 0 600 420"
      xmlns="http://www.w3.org/2000/svg"
      role="presentation"
    >
      <defs>
        <pattern id={`fw-art-grid-${index}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="var(--ink)" strokeOpacity="0.11" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="600" height="420" fill="var(--paper)" />
      <rect width="600" height="420" fill={`url(#fw-art-grid-${index})`} />
      <rect x="10" y="10" width="580" height="400" fill="none" stroke="var(--ink)" strokeWidth="1.5" />
      <g stroke="var(--ink)" strokeWidth="1">
        <path d="M4 20H20 M12 12V28 M580 20H596 M588 12V28 M4 400H20 M12 392V408 M580 400H596 M588 392V408" />
      </g>
      {children}
    </svg>
  );
}

/** Meridian Freight — forty-one sub-brands on one measured grid. */
function FreightArt() {
  return (
    <Frame index={0}>
      <text x="28" y="40" style={micro}>MERIDIAN FREIGHT / IDENTITY SYSTEM</text>
      <text x="572" y="40" textAnchor="end" style={micro}>41 MARKS / 1 GRID</text>
      <g>
        {Array.from({ length: 40 }, (_, index) => {
          const col = index % 8;
          const row = Math.floor(index / 8);
          const x = 30 + col * 67;
          const y = 58 + row * 62;
          const marked = index === 0 || index === 7 || index === 18 || index === 32;
          return (
            <g key={index}>
              <rect
                x={x}
                y={y}
                width={57}
                height={50}
                fill={marked ? "var(--accent)" : "var(--canvas)"}
                stroke="var(--ink)"
                strokeOpacity="0.85"
                strokeWidth="1"
              />
              <path
                d={`M${x + 12} ${y + 40} L${x + 28} ${y + 12} L${x + 44} ${y + 40} Z`}
                fill={marked ? "var(--paper)" : "var(--ink)"}
                fillOpacity={marked ? 1 : 0.18}
                stroke="var(--ink)"
                strokeWidth="1.5"
              />
              <text
                x={x + 4}
                y={y + 47}
                style={{ ...micro, fontSize: 10, fill: marked ? "var(--paper)" : "var(--ink)" }}
              >
                {String(index + 1).padStart(2, "0")}
              </text>
            </g>
          );
        })}
      </g>
      <path d="M58 83 H192 L259 145 L393 207 L526 269" fill="none" stroke="var(--accent)" strokeWidth="3" />
      <g fill="var(--ink)">
        <circle cx="58" cy="83" r="5" />
        <circle cx="192" cy="83" r="5" />
        <circle cx="259" cy="145" r="5" />
        <circle cx="393" cy="207" r="5" />
        <circle cx="526" cy="269" r="5" />
      </g>
      <rect x="30" y="360" width="540" height="28" fill="var(--ink)" />
      <text x="300" y="379" textAnchor="middle" style={{ ...micro, fill: "var(--paper)" }}>
        12 MARKETS / 380 ASSETS / 14 WEEKS
      </text>
    </Frame>
  );
}

/** Sable Sports — one launch line cut into many formats. */
function SportsArt() {
  return (
    <Frame index={1}>
      <text x="28" y="40" style={micro}>SABLE SPORTS / LAUNCH CAMPAIGN</text>
      <text x="572" y="40" textAnchor="end" style={micro}>240 CUTS / 6 WEEKS</text>

      <rect x="30" y="56" width="300" height="310" fill="var(--accent)" />
      <path d="M30 56 L330 240 L330 272 L30 88 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
      <path d="M30 288 L330 104 L330 136 L30 320 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
      <text x="46" y="330" style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 74, letterSpacing: "-0.06em", fill: "var(--ink)" }}>
        MOVE
      </text>
      <g stroke="var(--ink)" strokeWidth="1">
        <path d="M22 48 H46 M34 36 V60 M314 48 H338 M326 36 V60 M22 374 H46 M34 362 V386 M314 374 H338 M326 362 V386" />
      </g>

      <text x="364" y="82" style={micro}>CROP SET / 3 FORMATS</text>
      {[
        { y: 96, w: 84, h: 84, label: "1:1" },
        { y: 196, w: 110, h: 62, label: "16:9" },
        { y: 274, w: 46, h: 82, label: "9:16" },
      ].map((format) => (
        <g key={format.label} transform={`translate(364 ${format.y})`}>
          <rect width={format.w} height={format.h} fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
          <path d={`M0 ${format.h * 0.55} L${format.w} ${format.h * 0.2} L${format.w} ${format.h * 0.42} L0 ${format.h * 0.77} Z`} fill="var(--accent)" />
          <path d={`M0 ${format.h * 0.8} L${format.w} ${format.h * 0.45} L${format.w} ${format.h * 0.58} L0 ${format.h * 0.93} Z`} fill="var(--ink)" />
          <text x="0" y={format.h + 12} style={{ ...micro, fontSize: 10 }}>{format.label}</text>
        </g>
      ))}

      <g fill="var(--ink)">
        {Array.from({ length: 16 }, (_, index) => (
          <rect key={index} x={30 + index * 18.7} y="50" width="9" height="4" />
        ))}
      </g>
      <path d="M30 384 H570 M30 380 V388 M570 380 V388" stroke="var(--ink)" strokeWidth="1" />
      <text x="300" y="378" textAnchor="middle" style={micro}>FILM / RETAIL / PAID SOCIAL — EVERY CROP SPECIFIED</text>
    </Frame>
  );
}

/** Northline Bank — transitions timed on one scale. */
function BankArt() {
  return (
    <Frame index={2}>
      <text x="28" y="40" style={micro}>NORTHLINE BANK / MOTION KIT</text>
      <text x="572" y="40" textAnchor="end" style={micro}>18 TRANSITIONS / 1 SCALE</text>

      <g stroke="var(--ink)" strokeWidth="1" strokeOpacity="0.6">
        <path d="M60 60 V300 M60 300 H560 M60 220 H560 M60 140 H560 M190 60 V300 M320 60 V300 M450 60 V300" />
      </g>
      <path d="M60 300 C 210 300, 250 80, 560 80" fill="none" stroke="var(--accent)" strokeWidth="3" />
      <g fill="var(--accent)">
        <circle cx="60" cy="300" r="5" />
        <circle cx="320" cy="142" r="5" />
        <circle cx="560" cy="80" r="5" />
      </g>
      <text x="70" y="76" style={micro}>EASE-OUT / 240 MS</text>
      <text x="52" y="316" style={{ ...micro, fontSize: 10 }}>0</text>
      <text x="310" y="316" style={{ ...micro, fontSize: 10 }}>120</text>
      <text x="550" y="316" style={{ ...micro, fontSize: 10 }}>240</text>

      <g>
        {[0, 1, 2, 3].map((index) => (
          <g key={index} transform={`translate(${60 + index * 128} 330)`}>
            <rect width="108" height="48" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x={10 + index * 22} y="14" width="20" height="20" fill="var(--accent)" />
            <text x="104" y="44" textAnchor="end" style={{ ...micro, fontSize: 10 }}>
              {index * 80} MS
            </text>
          </g>
        ))}
      </g>
      <path d="M60 394 H572 M60 390 V398 M572 390 V398" stroke="var(--ink)" strokeWidth="1" />
      <text x="316" y="388" textAnchor="middle" style={micro}>4 PRODUCTS / 1 SHARED MOTION LIBRARY</text>
    </Frame>
  );
}

const art = [FreightArt, SportsArt, BankArt];

/** Composed, project-specific artwork for the pinned engagements stage. */
export function ProjectArt({ index }: { index: number }) {
  const Art = art[index] ?? FreightArt;
  return <Art />;
}
