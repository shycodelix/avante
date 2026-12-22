"use client";

import { useId, type CSSProperties, type ReactNode } from "react";

/**
 * Every drawing in this app is drawn from scratch in SVG: no borrowed art,
 * images or icon sets. The same geometry is reused between the hero, the
 * pinned studies and the three plates; only the palette and annotations change.
 */

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);

const lightPalette = {
  "--d-bg": "var(--canvas)",
  "--d-line": "var(--ink)",
  "--d-accent": "var(--ink)",
  "--d-red": "var(--red)",
  "--d-rule": "var(--rule)",
  "--d-fill": "#e8e3d7",
} as CSSProperties;

const darkPalette = {
  "--d-bg": "var(--ink)",
  "--d-line": "var(--paper)",
  "--d-accent": "var(--brass)",
  "--d-red": "var(--red-bright)",
  "--d-rule": "rgba(244, 240, 230, 0.22)",
  "--d-fill": "#22201b",
} as CSSProperties;

function DotGrid({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="1.5" r="0.8" fill="var(--d-rule)" />
      </pattern>
    </defs>
  );
}

function Reg({ x, y }: { x: number; y: number }) {
  return (
    <g className="draw-reg">
      <circle cx={x} cy={y} r="6" />
      <path d={`M${x - 12} ${y}h6 M${x + 6} ${y}h6 M${x} ${y - 12}v6 M${x} ${y + 6}v6`} />
    </g>
  );
}

function HMeasure({
  x1,
  x2,
  y,
  label,
  below = false,
}: {
  x1: number;
  x2: number;
  y: number;
  label: string;
  below?: boolean;
}) {
  const textY = below ? y + 17 : y - 9;
  return (
    <g className="draw-measure">
      <path d={`M${x1} ${y - 5}v10 M${x2} ${y - 5}v10 M${x1} ${y}H${x2}`} />
      <path d={`M${x1} ${y}l6 -3v6z M${x2} ${y}l-6 -3v6z`} className="draw-measure__arrow" />
      <text x={(x1 + x2) / 2} y={textY} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function VMeasure({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  const mid = (y1 + y2) / 2;
  return (
    <g className="draw-measure">
      <path d={`M${x - 5} ${y1}h10 M${x - 5} ${y2}h10 M${x} ${y1}V${y2}`} />
      <path d={`M${x} ${y1}l-3 6h6z M${x} ${y2}l-3 -6h6z`} className="draw-measure__arrow" />
      <text
        x={x + 11}
        y={mid}
        textAnchor="middle"
        transform={`rotate(90 ${x + 11} ${mid})`}
      >
        {label}
      </text>
    </g>
  );
}

function Leader({
  x1,
  y1,
  x2,
  y2,
  label,
  anchor = "start",
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  anchor?: "start" | "end" | "middle";
}) {
  return (
    <g className="draw-leader">
      <path d={`M${x1} ${y1}L${x2} ${y2}`} />
      <circle cx={x1} cy={y1} r="2.2" />
      <text x={x2 + (anchor === "end" ? -5 : 5)} y={y2 + 4} textAnchor={anchor}>
        {label}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

/** progress 0 = capped at rest, 1 = cap lifted. One eased rotation only — no orientation jumps. */
export function HeroPen({ progress }: { progress: number }) {
  const t = easeOut(clamp01(progress));
  const angle = -10 - 16 * t;
  const lift = t;
  const capTransform = `translate(${-48 * lift} ${-128 * lift}) rotate(${-10 * lift} 150 260)`;

  return (
    <svg
      className="hero-pen"
      viewBox="0 0 720 520"
      role="img"
      aria-label="Technical drawing of the NIB 01 fountain pen. As you scroll the cap lifts on a single eased rotation."
      style={lightPalette}
    >
      <DotGrid id="hero-dots" />
      <rect width="720" height="520" fill="url(#hero-dots)" />
      <Reg x={26} y={26} />
      <Reg x={694} y={26} />
      <Reg x={26} y={494} />
      <Reg x={694} y={494} />
      <text className="draw-text draw-text--label" x="30" y="58">
        FIG. 01 — NIB / 01
      </text>
      <text className="draw-text draw-text--label" x="690" y="58" textAnchor="end">
        PROFILE / SCALE 1:1
      </text>

      <g transform={`rotate(${angle.toFixed(2)} 360 260)`}>
        <path className="draw-center" d="M36 260H650" />

        {/* Barrel, threads and grip. */}
        <path
          d="M250 236h336c24 0 38 11 38 24s-14 24-38 24H250Z"
          fill="var(--d-fill)"
          stroke="var(--ink)"
          strokeWidth="2"
        />
        <path d="M268 245h314" className="draw-highlight" />
        <path d="M268 275h316" className="draw-contour" />
        <rect x="246" y="236" width="10" height="48" fill="var(--brass)" stroke="var(--ink)" strokeWidth="1" />
        <path d="M249 237v46 M252 237v46" stroke="var(--ink)" strokeWidth="0.6" opacity="0.6" />
        <rect x="602" y="239" width="4" height="42" fill="var(--brass)" opacity="0.8" />
        <path
          d="M168 248c22-2 50-8 82-12v48c-32-4-60-10-82-12Z"
          fill="var(--ink)"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
        {Array.from({ length: 9 }, (_, index) => {
          const x = 180 + index * 7;
          return <path key={x} d={`M${x} ${249 - index * 1.2}v${22 + index * 2.4}`} className="draw-hatch" />;
        })}

        {/* Nib stays in profile — rotation is on the whole pen only. */}
        <path
          d="M52 260c26-5 66-13 104-14l12 2v24l-12 2c-38-1-78-9-104-14Z"
          fill="var(--brass)"
          stroke="var(--ink)"
          strokeWidth="2"
        />
        <path d="M52 260h94" stroke="var(--ink)" strokeWidth="1.7" />
        <circle cx="146" cy="260" r="5.5" fill="var(--canvas)" stroke="var(--ink)" strokeWidth="1.5" />
        <path d="M47 256l9 4-9 4Z" fill="var(--ink)" />
        <path d="M74 250c22-5 46-10 68-11 M74 270c22 5 46 10 68 11" className="draw-engrave" />

        {/* Cap — painted last so it covers the nib at rest, then lifts clear. */}
        <g transform={capTransform}>
          <path
            d="M44 260c0-22 16-32 44-32h142c12 0 20 11 20 32s-8 32-20 32H88c-28 0-44-10-44-32Z"
            fill="var(--ink)"
            stroke="var(--ink)"
            strokeWidth="2"
          />
          <path d="M48 245c6-10 18-14 38-14h140" className="draw-highlight" />
          <rect x="214" y="228" width="14" height="64" fill="var(--red)" />
          <path d="M216 230v60 M220 230v60 M225 230v60" stroke="var(--brass)" strokeWidth="0.7" />
          <path
            d="M84 224h116c6 0 10 4 10 8v5H84Z"
            fill="var(--brass)"
            stroke="var(--ink)"
            strokeWidth="1"
          />
          <circle cx="56" cy="260" r="4" fill="var(--brass)" />
          <text className="draw-text draw-text--sm" x="132" y="266" textAnchor="middle" fill="var(--brass)">
            NIB / 01
          </text>
        </g>

        <HMeasure x1={52} x2={168} y={188} label="21 MM NIB" />
        <VMeasure x={222} y1={214} y2={306} label="BALANCE 41 MM" />
        <path className="draw-center" d="M222 210v100" />
        <circle cx="222" cy="260" r="10" className="draw-balance" />
        <HMeasure x1={50} x2={626} y={356} label="138 MM CAPPED" />
        <Leader x1={252} y1={282} x2={300} y2={392} label="BRASS THREADS" />
      </g>

      <text className="draw-text draw-text--label" x="30" y="496">
        01 / CAP — BARREL — SECTION — NIB
      </text>
      <text className="draw-text draw-text--label" x="690" y="496" textAnchor="end">
        ALL DIMENSIONS IN MILLIMETRES
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Dark technical plates                                               */
/* ------------------------------------------------------------------ */

function PlateFrame({ children, viewBox, className }: {
  children: ReactNode;
  viewBox: string;
  className?: string;
}) {
  const id = `dots-${useId().replace(/:/g, "")}`;
  const [, , width, height] = viewBox.split(" ").map(Number);
  return (
    <svg
      className={["plate-drawing", className].filter(Boolean).join(" ")}
      viewBox={viewBox}
      style={darkPalette}
      aria-hidden="true"
    >
      <DotGrid id={id} />
      <rect width={width} height={height} fill={`url(#${id})`} />
      <rect x="8" y="8" width={width - 16} height={height - 16} className="draw-frame" />
      {children}
    </svg>
  );
}

/** Plate 01 — uncapped body with the posted cap drawn above it. */
export function SideDrawing() {
  return (
    <PlateFrame viewBox="0 0 520 300" className="plate-drawing--side">
      <path className="draw-center" d="M34 150H474" />
      <path
        d="M34 150c26-5 56-11 86-14h16v28h-16c-30-3-60-9-86-14Z"
        fill="var(--brass)"
        stroke="var(--d-line)"
        strokeWidth="1.5"
      />
      <path d="M34 150h84" stroke="var(--d-bg)" strokeWidth="1.2" />
      <circle cx="118" cy="150" r="4" fill="var(--d-bg)" stroke="var(--d-line)" strokeWidth="1" />
      <path
        d="M136 136c22 0 42-4 62-8v44c-20-4-40-8-62-8Z"
        fill="var(--d-fill)"
        stroke="var(--d-line)"
        strokeWidth="1.5"
      />
      {Array.from({ length: 7 }, (_, index) => {
        const x = 148 + index * 7;
        return <path key={x} d={`M${x} 138v24`} className="draw-hatch" />;
      })}
      <rect x="196" y="128" width="9" height="44" fill="var(--brass)" />
      <path
        d="M205 128h225c22 0 36 10 36 22s-14 22-36 22H205Z"
        fill="var(--d-fill)"
        stroke="var(--d-line)"
        strokeWidth="1.5"
      />
      <path d="M220 136h206" className="draw-highlight" />
      <rect x="450" y="132" width="4" height="36" fill="var(--brass)" opacity="0.7" />

      <path
        d="M300 82c0-12 10-18 26-18h126c12 0 18 8 18 18s-6 18-18 18H326c-16 0-26-6-26-18Z"
        fill="var(--d-fill)"
        stroke="var(--d-line)"
        strokeWidth="1.5"
      />
      <rect x="440" y="64" width="12" height="36" fill="var(--red)" />
      <path d="M330 58h110" stroke="var(--brass)" strokeWidth="3" />
      <Leader x1={360} y1={58} x2={300} y2={44} label="CAP / BRASS CLIP" />
      <Leader x1={120} y1={150} x2={96} y2={208} label="14K NIB" anchor="end" />
      <Leader x1={202} y1={150} x2={188} y2={208} label="BRASS THREAD" anchor="end" />
      <Leader x1={330} y1={128} x2={300} y2={208} label="CAST ACRYLIC" anchor="end" />
      <HMeasure x1={34} x2={466} y={244} label="138 MM CAPPED" />
      <HMeasure x1={34} x2={474} y={276} label="149 MM POSTED" />
    </PlateFrame>
  );
}

/** Plate 02 — nib, top view, with caliper dimensions. */
export function NibDrawing() {
  return (
    <PlateFrame viewBox="0 0 420 330" className="plate-drawing--nib">
      <path
        d="M210 288 150 124c-6-28 16-50 60-50s66 22 60 50Z"
        fill="var(--brass)"
        stroke="var(--d-line)"
        strokeWidth="1.6"
      />
      <path d="M210 282 162 122 M210 282 258 122" className="draw-tine" />
      <path d="M210 284V152" stroke="var(--d-bg)" strokeWidth="2.2" />
      <circle cx="210" cy="148" r="6" fill="var(--d-bg)" stroke="var(--d-line)" strokeWidth="1.5" />
      <path d="M204 284l6 8 6-8Z" fill="var(--d-line)" />
      <path d="M180 122c10-8 20-12 30-12 M240 122c-10-8-20-12-30-12" className="draw-engrave" />
      <HMeasure x1={150} x2={270} y={50} label="21 MM WRITING FACE" />
      <VMeasure x={312} y1={74} y2={288} label="31 MM NIB" />
      <Leader x1={160} y1={112} x2={44} y2={116} label="12° SHOULDER" />
      <Leader x1={210} y1={148} x2={44} y2={184} label="BREATHER HOLE" />
      <Leader x1={210} y1={290} x2={286} y2={310} label="0.6 MM IRIDIUM POINT" />
      {Array.from({ length: 6 }, (_, index) => {
        const y = 196 + index * 14;
        return <path key={y} d={`M${178 - index * 4} ${y}h-8 M${242 + index * 4} ${y}h8`} className="draw-hatch" />;
      })}
    </PlateFrame>
  );
}

/** Plate 03 — feed section: channel, fins and reservoir. */
export function FeedDrawing() {
  return (
    <PlateFrame viewBox="0 0 420 330" className="plate-drawing--feed">
      <rect x="38" y="130" width="44" height="96" rx="9" fill="var(--d-fill)" stroke="var(--d-line)" strokeWidth="1.5" />
      <rect x="42" y="166" width="36" height="56" fill="var(--brass)" opacity="0.45" />
      <path d="M48 144v14 M72 144v14" className="draw-hatch" />
      <Leader x1={60} y1={130} x2={38} y2={112} label="CONVERTER / 1.1 ML" />
      <path
        d="M62 116 236 104v90L62 206Z"
        fill="var(--d-fill)"
        stroke="var(--d-line)"
        strokeWidth="1.5"
      />
      <path d="M78 132 224 122 M78 190l146-8" className="draw-highlight" />
      <path
        d="M176 148c44 4 106 28 150 50l-136-48 14-18Z"
        fill="var(--brass)"
        stroke="var(--d-line)"
        strokeWidth="1.3"
      />
      <circle cx="306" cy="184" r="5" fill="var(--d-bg)" stroke="var(--d-line)" strokeWidth="1.2" />
      <Leader x1={306} y1={184} x2={410} y2={160} label="BREATHER HOLE" anchor="end" />
      <path d="M92 196 316 200l4 24-228-4Z" fill="var(--d-fill)" stroke="var(--d-line)" strokeWidth="1.5" />
      {Array.from({ length: 12 }, (_, index) => {
        const x = 100 + index * 18;
        return <path key={x} d={`M${x} 220 ${x - 5} 250`} className="draw-fin" />;
      })}
      <path d="M100 206h222" stroke="var(--brass)" strokeWidth="3" />
      <path d="M148 202l8 4-8 4 M216 202l8 4-8 4 M284 202l8 4-8 4" fill="var(--brass)" />
      <VMeasure x={354} y1={200} y2={224} label="3.2 MM FEED" />
      <HMeasure x1={100} x2={322} y={276} label="0.25 MM INK CHANNEL" />
      <Leader x1={200} y1={236} x2={140} y2={306} label="HAND-CUT EBONITE FINS" />
    </PlateFrame>
  );
}

/** Pinned step 03 — the ruler and the 41 mm balance point. */
export function BalanceDrawing() {
  return (
    <PlateFrame viewBox="0 0 520 300" className="plate-drawing--balance">
      <path className="draw-center" d="M40 132H468" />
      <path d="M40 132 118 122h14v20h-14Z" fill="var(--brass)" stroke="var(--d-line)" strokeWidth="1.4" />
      <path d="M132 122 196 116v32l-64-6Z" fill="var(--d-fill)" stroke="var(--d-line)" strokeWidth="1.4" />
      <path
        d="M196 116h242c20 0 30 8 30 16s-10 16-30 16H196Z"
        fill="var(--d-fill)"
        stroke="var(--d-line)"
        strokeWidth="1.5"
      />
      <path d="M214 124h216" className="draw-highlight" />
      {Array.from({ length: 10 }, (_, index) => {
        const x = 226 + index * 22;
        return <path key={x} d={`M${x} 118l14 28`} className="draw-hatch" />;
      })}

      <path className="draw-ruler" d="M40 206h428" />
      {Array.from({ length: 14 }, (_, index) => {
        const x = 40 + index * 31;
        const major = index % 2 === 0;
        return (
          <g key={x}>
            <path d={`M${x} 206v${major ? 12 : 6}`} className="draw-tick" />
            {major && index < 14 ? (
              <text className="draw-text draw-text--sm" x={x} y={230} textAnchor="middle">
                {index * 10}
              </text>
            ) : null}
          </g>
        );
      })}

      <path className="draw-balance" d="M167 92v122" />
      <circle cx="167" cy="132" r="11" className="draw-balance" />
      <path className="draw-balance" d="M152 132h30 M167 117v30" />
      <text className="draw-text draw-text--label" x="167" y="84" textAnchor="middle" fill="var(--d-red)">
        BALANCE / 41 MM
      </text>
      <text className="draw-text draw-text--sm" x="206" y="104">
        27 G POSTED
      </text>
      <HMeasure x1={40} x2={167} y={264} label="41 MM FROM TIP" />
      <text className="draw-text draw-text--label" x="480" y="264" textAnchor="end">
        MASS CENTRE / FIRST THIRD OF THE GRIP
      </text>
    </PlateFrame>
  );
}

/** Small nib mark used beside the specification heading. */
export function PenMark() {
  return (
    <svg className="pen-mark" viewBox="0 0 64 64" role="img" aria-label="Nib 01 seal">
      <circle cx="32" cy="32" r="30" fill="none" stroke="var(--brass)" strokeWidth="1" />
      <path d="M32 52 20 20c-2-6 4-9 12-9s14 3 12 9Z" fill="var(--brass)" stroke="var(--ink)" strokeWidth="1.2" />
      <path d="M32 51V24" stroke="var(--ink)" strokeWidth="1.3" />
      <circle cx="32" cy="23" r="2.6" fill="var(--ink)" />
      <path d="M26 29h12" stroke="var(--ink)" strokeWidth="0.8" />
    </svg>
  );
}
