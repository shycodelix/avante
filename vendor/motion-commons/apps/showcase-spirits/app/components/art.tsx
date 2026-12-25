import type { CSSProperties } from "react";

/* Original vector artwork for DISTIL / 03: a copper pot still, a staved cask
   and three drawn bottles. Only flat solids, 1px rules and repeated texture. */

const ivory = "#eae5d9";
const canvas = "#0a0a09";
const panel = "#10100e";
const rule = "#37352f";
const brass = "#b08d55";
const copper = "#8a6538";

const mono: CSSProperties = {
  fontFamily: "var(--font-mono), monospace",
  fontSize: "12px",
  letterSpacing: "0.12em",
};

const plate: CSSProperties = {
  fontFamily: "var(--font-display), Georgia, serif",
  fontSize: "22px",
  fontWeight: 600,
  letterSpacing: "-0.02em",
};

export function CopperStill() {
  const rivets = Array.from({ length: 11 }, (_, i) => 200 + i * 16);
  return (
    <svg className="still__svg" viewBox="0 0 640 300" role="img" aria-label="Copper pot still with a swan neck, condenser worm, thermometer and a wash charge">
      <g stroke={ivory} strokeWidth="1" fill="none" opacity="0.8">
        <path d="M12 12h24M12 12v24M628 12h-24M628 12v24M12 288h24M12 288v-24M628 288h-24M628 288v-24" />
      </g>
      <text x="12" y="46" style={mono} fill={brass}>FIG. 01 / POT STILL</text>
      <text x="628" y="46" textAnchor="end" style={mono} fill={ivory}>120 L / TWO RUNS A WEEK</text>

      {/* Swan neck and lyne arm */}
      <g stroke={ivory} strokeWidth="2" fill="none">
        <path d="M262 126V64q0-18 18-18h116q20 0 20 20v56" />
        <path d="M272 126V70q0-10 10-10h112q12 0 12 12v52" strokeWidth="1" opacity="0.55" />
        <path d="M404 92h58q18 0 18 18v46" />
        <path d="M404 102h50q10 0 10 10v44" strokeWidth="1" opacity="0.55" />
      </g>

      {/* Pot body with riveted dome */}
      <g stroke={ivory} strokeWidth="2" fill="none">
        <path
          d="M180 154q82-62 164 0v88q0 26-26 26H206q-26 0-26-26z"
          fill={panel}
        />
        <path d="M180 154q82-62 164 0" stroke={brass} strokeWidth="3" />
        <path d="M190 178h144M190 186h144" strokeWidth="1" opacity="0.5" />
        <path d="M206 268v14M318 268v14" />
        {rivets.map((x) => (
          <circle key={x} cx={x} cy={154 - 26 * Math.sin(((x - 180) / 164) * Math.PI)} r="2" fill={brass} stroke="none" />
        ))}
      </g>
      {/* Wash charge and hatch texture */}
      <path d="M182 214h160v42q0 12-12 12H194q-12 0-12-12z" fill={copper} opacity="0.55" />
      <g stroke={ivory} strokeWidth="1" opacity="0.35">
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d={`M${196 + i * 15} 216l10 50`} />
        ))}
        <path d="M182 214h160" stroke={brass} strokeWidth="2" />
      </g>

      {/* Thermometer */}
      <g stroke={ivory} strokeWidth="1.5" fill="none">
        <rect x="198" y="128" width="12" height="38" fill={canvas} />
        <path d="M204 160v-22" stroke={brass} strokeWidth="3" />
        {Array.from({ length: 4 }, (_, i) => (
          <path key={i} d={`M210 ${134 + i * 8}h6`} />
        ))}
      </g>

      {/* Condenser tub with a worm coil */}
      <g stroke={ivory} strokeWidth="2" fill="none">
        <rect x="446" y="168" width="164" height="92" fill={panel} />
        <path d="M446 194h164" strokeWidth="1" />
        <path d="M450 210q20-18 40 0t40 0 40 0 40 0" stroke={brass} strokeWidth="2" />
        <path d="M450 226q20-18 40 0t40 0 40 0 40 0" stroke={brass} strokeWidth="2" />
        <path d="M450 242q20-18 40 0t40 0 40 0 40 0" stroke={brass} strokeWidth="2" />
        <path d="M610 182v-28h-26" />
      </g>
      <g style={mono} fill={ivory}>
        <text x="186" y="294">WASH / 40%</text>
        <text x="446" y="294">COLD CONDENSER</text>
        <text x="320" y="106" textAnchor="middle" fill={brass}>SWAN NECK</text>
      </g>
      <g stroke={brass} strokeWidth="1" fill="none">
        <path d="M100 268h60M100 262v12M160 262v12" />
        <path d="M100 268l8-4v8zM160 268l-8-4v8z" fill={brass} />
      </g>
      <text x="130" y="262" textAnchor="middle" style={mono} fill={brass}>1.8 M</text>
    </svg>
  );
}

export function CaskArt({
  level = 1,
  id = "house",
  compact = false,
}: {
  level?: number;
  id?: string;
  compact?: boolean;
}) {
  const staves = [48, 76, 104, 132, 160, 188, 216];
  const shape = "M22 42q108-30 216 0v100q-108 30-216 0z";
  return (
    <svg className="cask__svg" viewBox="0 0 260 180" role="img" aria-label="Oak cask with staves, three hoops and a bung, labelled cask 08">
      <defs>
        <clipPath id={`cask-clip-${id}`}>
          <path d={shape} />
        </clipPath>
      </defs>
      <path d={shape} fill={panel} stroke={ivory} strokeWidth="2" />
      <g clipPath={`url(#cask-clip-${id})`}>
        <rect x="0" y={142 - level * 100} width="260" height={level * 100} fill={copper} opacity="0.6" />
        {staves.map((x) => (
          <path key={x} d={`M${x} 24q-8 66 0 138`} stroke={ivory} strokeWidth="1" opacity="0.5" fill="none" />
        ))}
        <path d="M22 74q108-24 216 0M22 112q108 24 216 0" stroke={brass} strokeWidth="5" fill="none" />
        <path d="M22 42q108-30 216 0M22 142q108 30 216 0" stroke={brass} strokeWidth="3" fill="none" />
      </g>
      <circle cx="130" cy="36" r="6" fill={brass} stroke={ivory} strokeWidth="1" />
      <text x="130" y="106" textAnchor="middle" style={plate} fill={ivory}>08</text>
      {!compact && (
        <g style={mono} fill={brass}>
          <text x="22" y="172">FIRST FILL / 8 YEARS</text>
          <text x="238" y="172" textAnchor="end">2017 → 2025</text>
        </g>
      )}
    </svg>
  );
}

export type BottleVariant = 0 | 1 | 2;

export function BottleArt({ variant }: { variant: BottleVariant }) {
  const marks = Array.from({ length: 9 }, (_, i) => 60 + i * 9);
  return (
    <svg className="bottle__svg" viewBox="0 0 200 320" role="img" aria-label={`Numbered bottle ${variant + 1}, filled at 46 percent ABV`}>
      <g stroke={ivory} strokeWidth="2" fill="none">
        <rect x="86" y="14" width="28" height="62" fill={panel} />
        <path d="M86 76q0 14-14 24l-18 14h94l-18-14q-14-10-14-24" fill={panel} />
        <path d="M54 114h92v182q0 16-16 16H70q-16 0-16-16z" fill={panel} />
        <rect x="84" y="6" width="32" height="18" fill={brass} stroke={ivory} />
        <path d="M92 6v18M108 6v18" strokeWidth="1" opacity="0.5" />
      </g>
      <path d="M56 160h88v136q0 16-16 16H72q-16 0-16-16z" fill={copper} opacity="0.28" />
      <path d="M56 160h88" stroke={brass} strokeWidth="2" />
      <path d="M66 124v180" stroke={ivory} strokeWidth="1" opacity="0.4" />

      {/* Paper label with a drawn motif that differs per expression */}
      <rect x="60" y="170" width="80" height="94" fill={canvas} stroke={brass} strokeWidth="1.5" />
      <text x="100" y="192" textAnchor="middle" style={mono} fill={brass}>DISTIL / 03</text>
      <text x="100" y="232" textAnchor="middle" style={{ ...plate, fontSize: "34px" }} fill={ivory}>
        {`0${variant + 1}`}
      </text>
      {variant === 0 && (
        <g stroke={brass} strokeWidth="1" fill="none">
          {[68, 78, 88, 98, 108, 118, 128].map((x) => (
            <path key={x} d={`M${x} 240v18`} />
          ))}
        </g>
      )}
      {variant === 1 && (
        <g stroke={brass} strokeWidth="1" fill="none">
          <path d="M70 252h60" />
          {marks.map((x, i) => (
            <path key={x} d={`M${x} 252v${i % 2 === 0 ? -8 : -4}`} />
          ))}
        </g>
      )}
      {variant === 2 && (
        <g stroke={brass} strokeWidth="1" fill="none">
          <path d="M88 258q12-14 24 0v-18H88zM100 240v-12h12" />
          <path d="M112 228h10v10" />
        </g>
      )}
      <text x="100" y="280" textAnchor="middle" style={mono} fill={brass}>46% / 700 ML</text>
      <path d="M54 312h92" stroke={ivory} strokeWidth="1" />
    </svg>
  );
}

export function CutMark() {
  return (
    <svg className="cutmark__svg" viewBox="0 0 90 60" aria-hidden="true">
      <g stroke={brass} strokeWidth="1" fill="none">
        <path d="M4 30h82M8 24v12M82 24v12" />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${12 + i * 8} 30v${i % 2 === 0 ? -8 : -4}`} />
        ))}
        <path d="M45 8v36" strokeWidth="2" />
      </g>
      <text x="45" y="8" textAnchor="middle" style={mono} fill={brass}>46</text>
    </svg>
  );
}
