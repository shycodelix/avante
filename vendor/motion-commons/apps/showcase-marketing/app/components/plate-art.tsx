import type { ReactNode } from "react";

const mono = {
  fontFamily: "var(--font-mono)",
  fontSize: 10,
  letterSpacing: "0.1em",
  fill: "var(--ink)",
} as const;

const micro = { ...mono, fontSize: 8 } as const;

function Sheet({ index, children }: { index: number; children: ReactNode }) {
  return (
    <svg
      className={`plate-art__svg plate-art__svg--${index + 1}`}
      viewBox="0 0 420 420"
      xmlns="http://www.w3.org/2000/svg"
      role="presentation"
    >
      <defs>
        <pattern id={`fw-plate-grid-${index}`} width="21" height="21" patternUnits="userSpaceOnUse">
          <path d="M21 0H0V21" fill="none" stroke="var(--ink)" strokeOpacity="0.12" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="420" height="420" fill="var(--paper)" />
      <rect width="420" height="420" fill={`url(#fw-plate-grid-${index})`} />
      <g stroke="var(--ink)" strokeWidth="1">
        <path d="M10 16H28 M19 7V25 M392 16H410 M401 7V25 M10 404H28 M19 395V413 M392 404H410 M401 395V413" />
      </g>
      {children}
    </svg>
  );
}

/** Type specimen with real metric lines and an eight-column grid. */
export function IdentityGridArt() {
  return (
    <Sheet index={0}>
      <text x="22" y="34" style={micro}>TYPE SPECIMEN / SYNE</text>
      <text x="398" y="34" textAnchor="end" style={micro}>8 COL / 4 WEIGHTS</text>

      <g stroke="var(--ink)" strokeOpacity="0.45" strokeWidth="1">
        {Array.from({ length: 8 }, (_, index) => (
          <path key={index} d={`M${22 + index * 47} 48 V340`} />
        ))}
      </g>

      <g stroke="var(--ink)" strokeWidth="1">
        <path d="M22 108 H398 M22 148 H398 M22 252 H398 M22 286 H398" strokeOpacity="0.7" />
        <path d="M22 108 V286" strokeOpacity="0.4" />
      </g>
      <text x="398" y="104" textAnchor="end" style={{ ...micro, fontSize: 7 }}>ASCENDER</text>
      <text x="398" y="144" textAnchor="end" style={{ ...micro, fontSize: 7 }}>CAP HEIGHT</text>
      <text x="398" y="248" textAnchor="end" style={{ ...micro, fontSize: 7 }}>BASELINE</text>
      <text x="398" y="282" textAnchor="end" style={{ ...micro, fontSize: 7 }}>DESCENDER</text>

      <rect x="22" y="158" width="188" height="108" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="1" />
      <text x="34" y="250" style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 168, letterSpacing: "-0.08em", fill: "var(--ink)" }}>
        Aa
      </text>

      <rect x="22" y="318" width="376" height="74" fill="var(--ink)" />
      <text x="34" y="348" style={{ ...micro, fill: "var(--paper)" }}>ABCDEFGHIJKLMNOPQRSTUVWXYZ</text>
      <text x="34" y="368" style={{ ...micro, fill: "var(--paper)" }}>LIGHT / REGULAR / BOLD / BLACK</text>
      <g fill="var(--accent)">
        <rect x="34" y="378" width="46" height="6" />
        <rect x="88" y="378" width="46" height="6" opacity="0.7" />
        <rect x="142" y="378" width="46" height="6" opacity="0.45" />
        <rect x="196" y="378" width="46" height="6" opacity="0.25" />
      </g>
      <text x="386" y="386" textAnchor="end" style={{ ...micro, fill: "var(--paper)" }}>24 PX BASE</text>
    </Sheet>
  );
}

/** Launch poster with crop set and film perforations. */
export function CampaignArt() {
  return (
    <Sheet index={1}>
      <text x="22" y="34" style={micro}>CAMPAIGN / SABLE SPORTS</text>
      <text x="398" y="34" textAnchor="end" style={micro}>240 CUTS</text>

      <rect x="22" y="56" width="376" height="214" fill="var(--accent)" />
      <path d="M22 56 L398 176 L398 204 L22 84 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1" />
      <path d="M22 230 L398 110 L398 138 L22 258 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1" />
      <text x="34" y="252" style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 72, letterSpacing: "-0.06em", fill: "var(--ink)" }}>
        MOVE
      </text>
      <g stroke="var(--ink)" strokeWidth="1">
        <path d="M14 48 H36 M25 37 V59 M384 48 H406 M395 37 V59 M14 278 H36 M25 267 V289 M384 278 H406 M395 267 V289" />
      </g>
      <g fill="var(--ink)">
        {Array.from({ length: 12 }, (_, index) => (
          <rect key={index} x={22 + index * 31.3} y="56" width="12" height="5" />
        ))}
      </g>

      <text x="22" y="308" style={micro}>CROP SET / FILM · RETAIL · PAID</text>
      {[
        { x: 22, w: 76, h: 64, label: "1:1" },
        { x: 122, w: 100, h: 64, label: "16:9" },
        { x: 246, w: 38, h: 64, label: "9:16" },
        { x: 310, w: 88, h: 64, label: "POSTER" },
      ].map((format) => (
        <g key={format.label} transform={`translate(${format.x} 330)`}>
          <rect width={format.w} height={format.h} fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
          <path d={`M0 ${format.h * 0.55} L${format.w} ${format.h * 0.22} L${format.w} ${format.h * 0.42} L0 ${format.h * 0.75} Z`} fill="var(--accent)" />
          <path d={`M0 ${format.h * 0.8} L${format.w} ${format.h * 0.47} L${format.w} ${format.h * 0.6} L0 ${format.h * 0.93} Z`} fill="var(--ink)" />
          <text x="0" y={format.h + 12} style={{ ...micro, fontSize: 7 }}>{format.label}</text>
        </g>
      ))}
    </Sheet>
  );
}

/** Storyboard and timing curve for the documented transition library. */
export function MotionArt() {
  return (
    <Sheet index={2}>
      <text x="22" y="34" style={micro}>MOTION KIT / NORTHLINE BANK</text>
      <text x="398" y="34" textAnchor="end" style={micro}>18 TRANSITIONS</text>

      <g stroke="var(--ink)" strokeOpacity="0.5" strokeWidth="1">
        <path d="M38 62 V216 M38 216 H398 M38 136 H398 M38 88 H398 M148 62 V216 M258 62 V216 M368 62 V216" />
      </g>
      <path d="M38 216 C 156 216, 196 74, 398 74" fill="none" stroke="var(--accent)" strokeWidth="3" />
      <g fill="var(--accent)">
        <circle cx="38" cy="216" r="4" />
        <circle cx="258" cy="102" r="4" />
        <circle cx="398" cy="74" r="4" />
      </g>
      <text x="48" y="80" style={micro}>EASE-OUT / 240 MS</text>
      <text x="30" y="230" style={{ ...micro, fontSize: 7 }}>0</text>
      <text x="250" y="230" style={{ ...micro, fontSize: 7 }}>120</text>
      <text x="386" y="230" style={{ ...micro, fontSize: 7 }}>240</text>

      <g>
        {[0, 1, 2, 3].map((index) => (
          <g key={index} transform={`translate(${22 + index * 100} 250)`}>
            <rect width="88" height="56" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x={8 + index * 17} y="18" width="18" height="18" fill="var(--accent)" />
            <text x="84" y="52" textAnchor="end" style={{ ...micro, fontSize: 7 }}>{index * 80} MS</text>
          </g>
        ))}
      </g>
      <path d="M22 330 H398 M22 326 V334 M398 326 V334" stroke="var(--ink)" strokeWidth="1" />
      <text x="210" y="324" textAnchor="middle" style={micro}>ONE TIMING SCALE / SHIPPED AS CODE</text>
      <text x="22" y="368" style={micro}>4 PRODUCTS · 1 LIBRARY · DOCUMENTED</text>
      <g fill="var(--accent)">
        {Array.from({ length: 8 }, (_, index) => (
          <rect key={index} x={22 + index * 12} y="378" width="8" height="8" opacity={1 - index * 0.11} />
        ))}
      </g>
    </Sheet>
  );
}

export const plateArt = [IdentityGridArt, CampaignArt, MotionArt];
