import type { CSSProperties, ReactNode } from "react";

/**
 * Original catalogue drawings for ARCHIVE. Walls, objects and letterforms are
 * drawn with vector paths, rules and repeated strokes. No borrowed imagery.
 */

const INK = "var(--ink)";
const ACCENT = "var(--accent)";
const PAPER = "var(--canvas)";

const MONO: CSSProperties = {
  fontFamily: "var(--font-mono), ui-monospace, monospace",
  fontSize: "10px",
  letterSpacing: "0.11em",
};

const DISPLAY: CSSProperties = {
  fontFamily: "var(--font-display), Georgia, serif",
  fontSize: "30px",
  letterSpacing: "-0.04em",
};

type ArtProps = { className?: string };

function PlateFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <rect x="1" y="1" width="318" height="318" fill="none" stroke={INK} strokeWidth="1" />
      <text x="14" y="22" style={MONO} fill="var(--muted)">
        {label}
      </text>
      <line x1="14" y1="30" x2="304" y2="30" stroke={INK} strokeWidth="1" />
      {children}
    </>
  );
}

/** Measured elevation of the bent-plywood chair, object 04. */
export function ChairStudyArt({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 320 320" role="img" aria-label="Measured line drawing of a bent plywood chair">
      <PlateFrame label="STUDY 04 / CHAIR / 1956">
        <path
          d="M86 74 C86 48 234 48 234 74 L234 158 C234 176 86 176 86 158 Z"
          fill={PAPER}
          stroke={INK}
          strokeWidth="1.5"
        />
        {Array.from({ length: 11 }, (_, i) => (
          <line key={i} x1={98 + i * 12} y1="70" x2={98 + i * 12} y2="158" stroke={INK} strokeWidth="1" opacity="0.22" />
        ))}
        <path d="M78 172 H242 V182 H78 Z" fill={INK} />
        <line x1="92" y1="182" x2="78" y2="284" stroke={INK} strokeWidth="1.5" />
        <line x1="228" y1="182" x2="242" y2="284" stroke={INK} strokeWidth="1.5" />
        <line x1="104" y1="182" x2="98" y2="272" stroke={INK} strokeWidth="1" />
        <line x1="216" y1="182" x2="222" y2="272" stroke={INK} strokeWidth="1" />
        <line x1="90" y1="236" x2="230" y2="236" stroke={INK} strokeWidth="1" />
        <line x1="90" y1="232" x2="90" y2="240" stroke={ACCENT} strokeWidth="2" />
        <line x1="230" y1="232" x2="230" y2="240" stroke={ACCENT} strokeWidth="2" />
        <line x1="34" y1="72" x2="34" y2="284" stroke={INK} strokeWidth="1" />
        <line x1="30" y1="72" x2="38" y2="72" stroke={INK} strokeWidth="1" />
        <line x1="30" y1="284" x2="38" y2="284" stroke={INK} strokeWidth="1" />
        <text x="48" y="54" style={MONO} fill={ACCENT}>
          760 MM
        </text>
        <line x1="48" y1="292" x2="272" y2="292" stroke={INK} strokeWidth="1" />
        {Array.from({ length: 18 }, (_, i) => (
          <line key={i} x1={52 + i * 12} y1="292" x2={58 + i * 12} y2="298" stroke={INK} strokeWidth="1" opacity="0.45" />
        ))}
        <text x="272" y="311" textAnchor="end" style={MONO} fill="var(--muted)">
          PLYWOOD / 1956.04
        </text>
      </PlateFrame>
    </svg>
  );
}

/** Alphabet poster: type, rules, columns and registration marks. */
export function PosterStudyArt({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 320 320" role="img" aria-label="Alphabet poster study with type and registration marks">
      <PlateFrame label="STUDY 09 / POSTER / 1968">
        <rect x="52" y="48" width="216" height="232" fill={PAPER} stroke={INK} strokeWidth="1.5" />
        <text x="68" y="164" style={{ ...DISPLAY, fontSize: "104px" }} fill={INK}>
          Aa
        </text>
        <line x1="52" y1="178" x2="268" y2="178" stroke={INK} strokeWidth="1" />
        <line x1="52" y1="210" x2="268" y2="210" stroke={INK} strokeWidth="1" />
        {Array.from({ length: 4 }, (_, i) => (
          <g key={i}>
            <line x1="66" y1={188 + i * 6} x2={252 - i * 9} y2={188 + i * 6} stroke={INK} strokeWidth="1" opacity="0.6" />
            <line x1="66" y1={220 + i * 6} x2={236 - i * 11} y2={220 + i * 6} stroke={INK} strokeWidth="1" opacity="0.6" />
          </g>
        ))}
        <rect x="52" y="248" width="72" height="14" fill={ACCENT} />
        {[52, 268].map((x) => (
          <g key={x}>
            <line x1={x} y1="34" x2={x} y2="44" stroke={INK} strokeWidth="1" />
            <line x1={x} y1="284" x2={x} y2="294" stroke={INK} strokeWidth="1" />
          </g>
        ))}
        <line x1="38" y1="48" x2="48" y2="48" stroke={INK} strokeWidth="1" />
        <line x1="272" y1="48" x2="282" y2="48" stroke={INK} strokeWidth="1" />
        <text x="272" y="309" textAnchor="end" style={MONO} fill="var(--muted)">
          SCREENPRINT / 1968.09
        </text>
      </PlateFrame>
    </svg>
  );
}

/** Exploded modular packaging kit with fold lines and part numbers. */
export function SystemStudyArt({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 320 320" role="img" aria-label="Exploded drawing of a modular packaging kit">
      <PlateFrame label="STUDY 12 / SYSTEM / 1974">
        <g transform="translate(58 52)">
          <path d="M0 44 L54 12 L108 44 L54 76 Z" fill={PAPER} stroke={INK} strokeWidth="1.5" />
          <path d="M0 44 V148 L54 180 V76 Z" fill={PAPER} stroke={INK} strokeWidth="1.5" />
          <path d="M108 44 V148 L54 180 V76 Z" fill={PAPER} stroke={INK} strokeWidth="1.5" />
          <line x1="54" y1="76" x2="54" y2="180" stroke={INK} strokeWidth="1" strokeDasharray="4 4" />
          <line x1="0" y1="96" x2="54" y2="128" stroke={INK} strokeWidth="1" strokeDasharray="4 4" />
          <line x1="108" y1="96" x2="54" y2="128" stroke={INK} strokeWidth="1" strokeDasharray="4 4" />
          <path d="M54 12 V76" stroke={ACCENT} strokeWidth="2" />
          <text x="54" y="8" textAnchor="middle" style={{ ...MONO, fontSize: "9px" }} fill={ACCENT}>
            FOLD 01
          </text>
        </g>
        <g transform="translate(20 236)">
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={i * 23}
              y="0"
              width="21"
              height="21"
              fill={i === 4 ? ACCENT : PAPER}
              stroke={INK}
              strokeWidth="1"
            />
          ))}
        </g>
        <line x1="20" y1="228" x2="296" y2="228" stroke={INK} strokeWidth="1" />
        <text x="20" y="222" style={MONO} fill="var(--muted)">
          12 MODULES / BOARD 1.5 MM
        </text>
        <text x="296" y="310" textAnchor="end" style={MONO} fill="var(--muted)">
          PACKAGING / 1974.12
        </text>
      </PlateFrame>
    </svg>
  );
}

/** Floor plan of the three galleries, used beside the introduction. */
export function FloorPlanArt({ className }: ArtProps) {
  const rooms = [
    { x: 26, y: 26, w: 196, h: 130, n: "01", name: "FORMS" },
    { x: 222, y: 26, w: 232, h: 130, n: "02", name: "SIGNS" },
    { x: 26, y: 156, w: 428, h: 138, n: "03", name: "SYSTEMS" },
  ];

  return (
    <svg className={className} viewBox="0 0 520 330" role="img" aria-label="Floor plan of the three ARCHIVE galleries">
      <rect x="1" y="1" width="518" height="328" fill="none" stroke={INK} strokeWidth="1" />
      <text x="16" y="22" style={MONO} fill="var(--muted)">
        LEVEL 00 / COLLECTION FLOOR
      </text>
      <line x1="16" y1="30" x2="504" y2="30" stroke={INK} strokeWidth="1" />
      {rooms.map((room) => (
        <g key={room.n}>
          <rect x={room.x} y={room.y} width={room.w} height={room.h} fill="none" stroke={INK} strokeWidth="1.5" />
          <text x={room.x + 12} y={room.y + 28} style={{ ...MONO, fontSize: "11px", fontWeight: 700 }} fill={ACCENT}>
            {room.n}
          </text>
          <text x={room.x + 12} y={room.y + 48} style={MONO} fill={INK}>
            {room.name}
          </text>
          {Array.from({ length: 5 }, (_, i) => (
            <g key={i}>
              <rect x={room.x + 12 + i * 28} y={room.y + 66} width="16" height="16" fill="none" stroke={INK} strokeWidth="1" />
              <line x1={room.x + 14 + i * 28} y1={room.y + 68} x2={room.x + 26 + i * 28} y2={room.y + 80} stroke={INK} strokeWidth="1" opacity="0.5" />
            </g>
          ))}
        </g>
      ))}
      <path d="M222 66 A40 40 0 0 1 262 106" fill="none" stroke={ACCENT} strokeWidth="1.5" />
      <path d="M116 156 A34 34 0 0 1 150 190" fill="none" stroke={ACCENT} strokeWidth="1.5" />
      <path d="M340 156 A34 34 0 0 0 374 190" fill="none" stroke={ACCENT} strokeWidth="1.5" />
      <line x1="16" y1="308" x2="136" y2="308" stroke={INK} strokeWidth="1" />
      <line x1="16" y1="304" x2="16" y2="312" stroke={INK} strokeWidth="1" />
      <line x1="136" y1="304" x2="136" y2="312" stroke={INK} strokeWidth="1" />
      <text x="76" y="325" textAnchor="middle" style={MONO} fill="var(--muted)">
        0 — 10 M
      </text>
      <text x="504" y="325" textAnchor="end" style={MONO} fill={ACCENT}>
        N ↑
      </text>
    </svg>
  );
}

/** Small room glyph used in the hero statistics row. */
export function StatGlyph({ kind, className }: ArtProps & { kind: "rooms" | "objects" | "rotation" | "hours" }) {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
      {kind === "rooms" && (
        <>
          <rect x="4" y="4" width="32" height="32" fill="none" stroke={INK} strokeWidth="1.5" />
          <line x1="4" y1="20" x2="24" y2="20" stroke={INK} strokeWidth="1.5" />
          <line x1="24" y1="4" x2="24" y2="20" stroke={INK} strokeWidth="1.5" />
          <line x1="24" y1="20" x2="36" y2="20" stroke={ACCENT} strokeWidth="2" />
        </>
      )}
      {kind === "objects" && (
        <>
          <rect x="5" y="5" width="12" height="12" fill="none" stroke={INK} strokeWidth="1.5" />
          <circle cx="27" cy="11" r="6" fill="none" stroke={INK} strokeWidth="1.5" />
          <path d="M5 35 L17 21 L29 35 Z" fill="none" stroke={INK} strokeWidth="1.5" />
          <circle cx="34" cy="30" r="3" fill={ACCENT} />
        </>
      )}
      {kind === "rotation" && (
        <>
          <circle cx="20" cy="20" r="14" fill="none" stroke={INK} strokeWidth="1.5" />
          <path d="M20 6 A14 14 0 0 1 34 20" fill="none" stroke={ACCENT} strokeWidth="2" />
          <line x1="20" y1="20" x2="20" y2="11" stroke={INK} strokeWidth="1.5" />
          <line x1="20" y1="20" x2="28" y2="24" stroke={INK} strokeWidth="1.5" />
        </>
      )}
      {kind === "hours" && (
        <>
          <rect x="5" y="8" width="30" height="26" fill="none" stroke={INK} strokeWidth="1.5" />
          <line x1="5" y1="16" x2="35" y2="16" stroke={INK} strokeWidth="1.5" />
          {Array.from({ length: 4 }, (_, i) => (
            <line key={i} x1={11 + i * 6} y1="8" x2={11 + i * 6} y2="13" stroke={INK} strokeWidth="1" />
          ))}
          <rect x="9" y="22" width="8" height="8" fill={ACCENT} />
        </>
      )}
    </svg>
  );
}
