/**
 * Original vector studies for PIGMENT. Every drawing is built from circles,
 * rules, repeated strokes and type. No images, gradients or borrowed assets.
 */

import type { CSSProperties, ReactNode } from "react";

const INK = "var(--ink)";
const ACCENT = "var(--accent)";
const PAPER = "var(--canvas)";
const PAN = "#cfab8c";

const MONO: CSSProperties = {
  fontFamily: "var(--font-mono), ui-monospace, monospace",
  fontSize: "10px",
  letterSpacing: "0.11em",
};

type ArtProps = { className?: string };

function Frame({ children, label }: { children?: ReactNode; label: string }) {
  return (
    <>
      <rect x="1" y="1" width="478" height="358" fill="none" stroke={INK} strokeWidth="1" />
      <text x="18" y="25" style={MONO} fill="var(--muted)">
        {label}
      </text>
      <path d="M18 34 H460" stroke={INK} strokeWidth="1" />
      {children}
    </>
  );
}

/** Technical study of a single pressed pan, used behind the system introduction. */
export function PanStudyArt({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 480 360"
      role="img"
      aria-label="Technical drawing of a numbered pigment pan with dimension lines"
    >
      <Frame label="FIG. A / PAN 07 / PRESSED" />
      <line x1="228" y1="46" x2="228" y2="330" stroke={INK} strokeWidth="1" strokeDasharray="2 6" />
      <line x1="38" y1="196" x2="438" y2="196" stroke={INK} strokeWidth="1" strokeDasharray="2 6" />
      <circle cx="228" cy="196" r="118" fill="none" stroke={INK} strokeWidth="1.5" />
      <circle cx="228" cy="196" r="104" fill={PAN} stroke={INK} strokeWidth="1" />
      <circle cx="228" cy="196" r="86" fill="none" stroke={INK} strokeWidth="1" opacity="0.35" />
      <circle cx="228" cy="196" r="54" fill="none" stroke={INK} strokeWidth="1" opacity="0.25" />
      <path d="M228 92 A104 104 0 0 1 332 196 L228 196 Z" fill={ACCENT} opacity="0.9" />
      {Array.from({ length: 24 }, (_, i) => (
        <line
          key={i}
          x1="228"
          y1="76"
          x2="228"
          y2={i % 6 === 0 ? "66" : "71"}
          stroke={INK}
          strokeWidth="1"
          transform={`rotate(${i * 15} 228 196)`}
        />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <line
          key={`hatch-${i}`}
          x1="150"
          y1={250 + i * 7}
          x2="306"
          y2={250 + i * 7}
          stroke={INK}
          strokeWidth="1"
          opacity="0.18"
        />
      ))}
      <text x="228" y="203" textAnchor="middle" style={{ ...MONO, fontSize: "14px", fontWeight: 700 }} fill={INK}>
        P-07
      </text>
      <text x="228" y="222" textAnchor="middle" style={MONO} fill={INK}>
        OAT / MATTE
      </text>
      <line x1="94" y1="322" x2="362" y2="322" stroke={INK} strokeWidth="1" />
      <line x1="94" y1="317" x2="94" y2="327" stroke={INK} strokeWidth="1" />
      <line x1="362" y1="317" x2="362" y2="327" stroke={INK} strokeWidth="1" />
      <text x="228" y="337" textAnchor="middle" style={MONO} fill="var(--muted)">
        Ø 58 MM / REFILL PAN
      </text>
      <text x="392" y="60" style={MONO} fill={ACCENT}>
        LOT 02
      </text>
      <text x="392" y="78" style={MONO} fill="var(--muted)">
        24 PANS
      </text>
    </svg>
  );
}

/** Application study: a flat pan, a thin pigment film and a flat brush. */
export function BrushPanArt({ progress, className }: ArtProps & { progress: number }) {
  const film = 18 + progress * 118;
  const brushShift = progress * 26;

  return (
    <svg
      className={className}
      viewBox="0 0 480 360"
      role="img"
      aria-label="Drawing of a brush laying a thin film of pigment into a pan"
    >
      <Frame label="FIG. B / BASE / THIN LAYER" />
      <defs>
        <clipPath id="pigment-pan-clip">
          <circle cx="152" cy="196" r="86" />
        </clipPath>
      </defs>
      <circle cx="152" cy="196" r="88" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <circle cx="152" cy="196" r="78" fill="none" stroke={INK} strokeWidth="1" opacity="0.4" />
      <g clipPath="url(#pigment-pan-clip)">
        <rect x="66" y="110" width={film} height="172" fill={PAN} />
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1="66"
            y1={120 + i * 13}
            x2={66 + film}
            y2={120 + i * 13}
            stroke={INK}
            strokeWidth="1"
            opacity="0.22"
          />
        ))}
      </g>
      <line x1={66 + film} y1="110" x2={66 + film} y2="282" stroke={ACCENT} strokeWidth="2" />
      <text x="152" y="312" textAnchor="middle" style={MONO} fill="var(--muted)">
        PAN / 01 OF 06
      </text>

      <g transform={`translate(${328 + brushShift}, 96) rotate(-14 16 100)`}>
        <rect x="4" y="0" width="24" height="132" fill={INK} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={7 + i * 3} y1="4" x2={7 + i * 3} y2="128" stroke={PAPER} strokeWidth="1" opacity="0.55" />
        ))}
        <rect x="0" y="132" width="32" height="34" fill="none" stroke={INK} strokeWidth="1.5" />
        <line x1="4" y1="140" x2="28" y2="140" stroke={ACCENT} strokeWidth="2" />
        <line x1="4" y1="158" x2="28" y2="158" stroke={INK} strokeWidth="1" />
        {Array.from({ length: 11 }, (_, i) => (
          <line
            key={`bristle-${i}`}
            x1={2 + i * 2.8}
            y1="166"
            x2={2 + i * 2.8}
            y2={204 + (i % 3) * 6}
            stroke={INK}
            strokeWidth="1"
          />
        ))}
      </g>

      <line x1="248" y1="128" x2="300" y2="128" stroke={INK} strokeWidth="1" />
      <line x1="248" y1="124" x2="248" y2="132" stroke={INK} strokeWidth="1" />
      <line x1="300" y1="124" x2="300" y2="132" stroke={INK} strokeWidth="1" />
      <text x="274" y="118" textAnchor="middle" style={MONO} fill={ACCENT}>
        02 PASSES
      </text>
      <line x1="248" y1="288" x2="448" y2="288" stroke={INK} strokeWidth="1" />
      <text x="448" y="306" textAnchor="end" style={MONO} fill="var(--muted)">
        FLAT BRUSH / 12 MM
      </text>
    </svg>
  );
}

const PANS = [
  "#f2e6d9", "#eee0cc", "#ead4bd", "#e5c9ad", "#dfc0a2", "#d7b394",
  "#cfab8c", "#c7a080", "#be9474", "#b58967", "#aa7b5a", "#9f6e4e",
  "#906145", "#81543c", "#724835", "#603c2f", "#3c2926", "#ca9081",
  "#c67b71", "#cd6b52", "#de411f", "#a94d38", "#6e3b4b", "#522c3b",
];

/** All twenty-four pans, drawn as a numbered contact sheet. */
export function PansArt({ progress, className }: ArtProps & { progress: number }) {
  const active = Math.round(progress * (PANS.length - 1));

  return (
    <svg
      className={className}
      viewBox="0 0 480 360"
      role="img"
      aria-label="Contact sheet of twenty-four numbered pigment pans"
    >
      <Frame label="FIG. C / COLOUR / 24 PANS" />
      {PANS.map((hex, i) => {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const cx = 56 + col * 74;
        const cy = 84 + row * 70;
        const isActive = i === active;
        return (
          <g key={hex}>
            <circle cx={cx} cy={cy} r="24" fill={hex} stroke={INK} strokeWidth="1" />
            <circle cx={cx} cy={cy} r="17" fill="none" stroke={INK} strokeWidth="1" opacity="0.28" />
            {isActive && <circle cx={cx} cy={cy} r="29" fill="none" stroke={ACCENT} strokeWidth="2" />}
            <text x={cx} y={cy + 4} textAnchor="middle" style={{ ...MONO, fontSize: "9px" }} fill={INK}>
              {String(i + 1).padStart(2, "0")}
            </text>
          </g>
        );
      })}
      <line x1="32" y1="326" x2="448" y2="326" stroke={INK} strokeWidth="1" />
      <line x1="32" y1="322" x2="32" y2="330" stroke={INK} strokeWidth="1" />
      <line x1="448" y1="322" x2="448" y2="330" stroke={INK} strokeWidth="1" />
      <text x="32" y="344" style={MONO} fill="var(--muted)">
        01 / SHEER
      </text>
      <text x="448" y="344" textAnchor="end" style={MONO} fill="var(--muted)">
        24 / INTENSE
      </text>
      <text x="240" y="344" textAnchor="middle" style={MONO} fill={ACCENT}>
        READING {String(active + 1).padStart(2, "0")}
      </text>
    </svg>
  );
}

/** Two finish swatches with hatch direction and reflection lines. */
export function FinishArt({ progress, className }: ArtProps & { progress: number }) {
  return (
    <svg
      className={className}
      viewBox="0 0 480 360"
      role="img"
      aria-label="Comparison drawing of matte and satin finishes"
    >
      <Frame label="FIG. D / FINISH / 02 OPTIONS" />
      <rect x="44" y="70" width="166" height="210" fill={INK} stroke={INK} strokeWidth="1" />
      {Array.from({ length: 15 }, (_, i) => (
        <line key={i} x1="52" y1={82 + i * 13} x2="202" y2={82 + i * 13} stroke={PAPER} strokeWidth="1" opacity="0.3" />
      ))}
      <text x="127" y="304" textAnchor="middle" style={MONO} fill={INK}>
        MATTE / FLAT
      </text>

      <rect x="270" y="70" width="166" height="210" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      {Array.from({ length: 8 }, (_, i) => (
        <line
          key={i}
          x1="280"
          y1={96 + i * 22}
          x2={280 + 32 + progress * (90 + i * 5)}
          y2={96 + i * 22}
          stroke={ACCENT}
          strokeWidth="2"
        />
      ))}
      {Array.from({ length: 15 }, (_, i) => (
        <line key={`hatch-${i}`} x1="278" y1={82 + i * 13} x2="428" y2={82 + i * 13} stroke={INK} strokeWidth="1" opacity="0.12" />
      ))}
      <text x="353" y="304" textAnchor="middle" style={MONO} fill={INK}>
        SATIN / LOW LIGHT
      </text>
      <text x="240" y="336" textAnchor="middle" style={MONO} fill="var(--muted)">
        NO GLITTER / NO FILTER
      </text>
    </svg>
  );
}

/** Product plate 01 — the refillable aluminium compact. */
export function CompactSvg({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 320 290" role="img" aria-label="Open refillable compact with mirror and numbered pan">
      <line x1="14" y1="14" x2="306" y2="14" stroke={INK} strokeWidth="1" />
      <text x="14" y="34" style={MONO} fill="var(--muted)">
        OBJ. 01 / SHELL
      </text>
      <circle cx="122" cy="126" r="76" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <circle cx="122" cy="126" r="62" fill="none" stroke={INK} strokeWidth="1" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1="70" y1={90 + i * 9} x2="174" y2={70 + i * 9} stroke={INK} strokeWidth="1" opacity="0.2" />
      ))}
      <line x1="14" y1="92" x2="64" y2="106" stroke={INK} strokeWidth="1" />
      <text x="14" y="88" style={{ ...MONO, fontSize: "9px" }} fill={ACCENT}>
        MIRROR
      </text>
      <rect x="182" y="120" width="44" height="9" fill={PAPER} stroke={INK} strokeWidth="1" />
      <circle cx="214" cy="188" r="76" fill={PAN} stroke={INK} strokeWidth="1.5" />
      <circle cx="214" cy="188" r="58" fill="none" stroke={INK} strokeWidth="1" opacity="0.55" />
      <text x="214" y="198" textAnchor="middle" style={{ ...MONO, fontSize: "30px", fontWeight: 700 }} fill={INK}>
        07
      </text>
      {Array.from({ length: 16 }, (_, i) => (
        <line
          key={i}
          x1="214"
          y1="122"
          x2="214"
          y2={i % 4 === 0 ? "128" : "132"}
          stroke={INK}
          strokeWidth="1"
          transform={`rotate(${i * 22.5} 214 188)`}
        />
      ))}
      <line x1="14" y1="278" x2="306" y2="278" stroke={INK} strokeWidth="1" />
      <line x1="138" y1="270" x2="138" y2="286" stroke={INK} strokeWidth="1" />
      <line x1="290" y1="270" x2="290" y2="286" stroke={INK} strokeWidth="1" />
      <text x="14" y="262" style={MONO} fill={ACCENT}>
        ALUMINIUM / 4.2 G
      </text>
    </svg>
  );
}

/** Product plate 02 — six pressed formulas with distinct hatch densities. */
export function FormulaSvg({ className }: ArtProps) {
  const names = ["SHEER", "BUILD", "MATTE", "SATIN", "GLOW", "COVER"];

  return (
    <svg className={className} viewBox="0 0 320 290" role="img" aria-label="Six formula pans labelled by job">
      <line x1="14" y1="14" x2="306" y2="14" stroke={INK} strokeWidth="1" />
      <text x="14" y="34" style={MONO} fill="var(--muted)">
        OBJ. 02 / FORMULAS
      </text>
      {names.map((name, i) => {
        const cx = 70 + (i % 3) * 90;
        const cy = 84 + Math.floor(i / 3) * 112;
        const density = 4 + i * 3;
        return (
          <g key={name}>
            <circle cx={cx} cy={cy} r="38" fill={PAPER} stroke={INK} strokeWidth="1.5" />
            <g clipPath={`url(#formula-clip-${i})`}>
              {Array.from({ length: density }, (_, n) => (
                <line
                  key={n}
                  x1={cx - 38}
                  y1={cy - 36 + (n * 72) / density}
                  x2={cx + 38}
                  y2={cy - 36 + (n * 72) / density}
                  stroke={i === 3 ? ACCENT : INK}
                  strokeWidth="1"
                  opacity={i === 2 ? 0.7 : 0.32}
                />
              ))}
            </g>
            <defs>
              <clipPath id={`formula-clip-${i}`}>
                <circle cx={cx} cy={cy} r="36" />
              </clipPath>
            </defs>
            <text x={cx} y={cy + 4} textAnchor="middle" style={{ ...MONO, fontSize: "10px", fontWeight: 700 }} fill={INK}>
              {String(i + 1).padStart(2, "0")}
            </text>
            <text x={cx} y={cy + 60} textAnchor="middle" style={{ ...MONO, fontSize: "9px" }} fill={i === 3 ? ACCENT : "var(--muted)"}>
              {name}
            </text>
          </g>
        );
      })}
      <line x1="14" y1="278" x2="306" y2="278" stroke={INK} strokeWidth="1" />
      <text x="14" y="268" style={MONO} fill="var(--muted)">
        LOT 02 / TALC-FREE BASE
      </text>
    </svg>
  );
}

/** Product plate 03 — the two finishes at swatch scale. */
export function FinishPlateSvg({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 320 290" role="img" aria-label="Matte and satin swatch comparison">
      <line x1="14" y1="14" x2="306" y2="14" stroke={INK} strokeWidth="1" />
      <text x="14" y="34" style={MONO} fill="var(--muted)">
        OBJ. 03 / SURFACE
      </text>
      <rect x="30" y="56" width="116" height="186" fill={INK} stroke={INK} strokeWidth="1" />
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1="38" y1={66 + i * 12} x2="138" y2={66 + i * 12} stroke={PAPER} strokeWidth="1" opacity="0.28" />
      ))}
      <text x="88" y="264" textAnchor="middle" style={MONO} fill={INK}>
        MATTE
      </text>
      <rect x="174" y="56" width="116" height="186" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      {Array.from({ length: 14 }, (_, i) => (
        <line key={i} x1="182" y1={66 + i * 12} x2="282" y2={66 + i * 12} stroke={INK} strokeWidth="1" opacity="0.14" />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <line key={`light-${i}`} x1="182" y1={78 + i * 30} x2={182 + 56 + i * 8} y2={78 + i * 30} stroke={ACCENT} strokeWidth="2" />
      ))}
      <text x="232" y="264" textAnchor="middle" style={MONO} fill={INK}>
        SATIN
      </text>
      <line x1="14" y1="278" x2="306" y2="278" stroke={INK} strokeWidth="1" />
      <text x="14" y="268" style={MONO} fill={ACCENT}>
        NO GLITTER / 02 FINISHES
      </text>
    </svg>
  );
}

/** Flat shade card shown with the closing call to action. */
export function ShadeCardSvg({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 520 190" role="img" aria-label="Flat shade card showing all twenty-four numbered pans">
      <rect x="1" y="1" width="518" height="188" fill="none" stroke={INK} strokeWidth="1" />
      <text x="16" y="22" style={MONO} fill="var(--muted)">
        SHADE CARD / 01 — 24 / LOT 02
      </text>
      <line x1="16" y1="30" x2="504" y2="30" stroke={INK} strokeWidth="1" />
      {PANS.map((hex, i) => {
        const col = i % 12;
        const row = Math.floor(i / 12);
        const x = 16 + col * 41;
        const y = 44 + row * 58;
        return (
          <g key={hex}>
            <rect x={x} y={y} width="36" height="36" fill={hex} stroke={INK} strokeWidth="1" />
            <text x={x + 18} y={y + 23} textAnchor="middle" style={{ ...MONO, fontSize: "9px" }} fill={INK}>
              {String(i + 1).padStart(2, "0")}
            </text>
          </g>
        );
      })}
      <line x1="16" y1="170" x2="504" y2="170" stroke={INK} strokeWidth="1" />
      <text x="16" y="184" style={MONO} fill="var(--muted)">
        MAILED FLAT / BOTH FINISHES
      </text>
      <text x="504" y="184" textAnchor="end" style={MONO} fill={ACCENT}>
        KEEP THE SHELL
      </text>
    </svg>
  );
}
