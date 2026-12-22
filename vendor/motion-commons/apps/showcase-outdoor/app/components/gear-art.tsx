/**
 * Filled technical drawings for the three FIELD plates.
 * Flat solids, rules and type only — no gradients, glow or borrowed assets.
 */

import type { CSSProperties } from "react";

const INK = "var(--ink)";
const ACCENT = "var(--accent)";
const PAPER = "var(--canvas)";
const PLATE = "var(--plate)";
const SURFACE = "var(--surface)";

const MONO: CSSProperties = {
  fontFamily: "var(--font-mono), ui-monospace, monospace",
  fontSize: "10px",
  letterSpacing: "0.12em",
};

type ArtProps = { className?: string };

/** Plate 01 — 40 L framed pack, front elevation. */
export function PackArt({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 420"
      role="img"
      aria-label="Technical drawing of a 40 litre framed backpack"
    >
      <rect x="1" y="1" width="358" height="418" fill={PLATE} stroke={INK} strokeWidth="1" />
      <text x="18" y="28" style={MONO} fill="var(--muted)">
        FIG. 01 / PACK / 40 L
      </text>
      <line x1="18" y1="38" x2="342" y2="38" stroke={INK} strokeWidth="1" />

      {/* Lid */}
      <path
        d="M118 78 H242 L252 108 H108 Z"
        fill={SURFACE}
        stroke={INK}
        strokeWidth="1.5"
      />
      <rect x="168" y="88" width="24" height="10" fill={ACCENT} />

      {/* Body */}
      <path
        d="M108 108 H252 L268 320 H92 Z"
        fill={INK}
        stroke={INK}
        strokeWidth="1.5"
      />
      {Array.from({ length: 9 }, (_, i) => (
        <line
          key={i}
          x1={118 + i * 14}
          y1="120"
          x2={118 + i * 14}
          y2="300"
          stroke={PAPER}
          strokeWidth="1"
          opacity="0.18"
        />
      ))}

      {/* Shoulder straps */}
      <path d="M128 118 V250 L142 258 V126 Z" fill={SURFACE} stroke={INK} strokeWidth="1" />
      <path d="M218 126 V258 L232 250 V118 Z" fill={SURFACE} stroke={INK} strokeWidth="1" />
      <rect x="130" y="168" width="12" height="8" fill={ACCENT} />
      <rect x="218" y="168" width="12" height="8" fill={ACCENT} />

      {/* Hip belt */}
      <rect x="96" y="292" width="168" height="18" fill={SURFACE} stroke={INK} strokeWidth="1" />
      <rect x="168" y="296" width="24" height="10" fill={ACCENT} />

      {/* Frame rails */}
      <line x1="104" y1="108" x2="98" y2="340" stroke={INK} strokeWidth="2" />
      <line x1="256" y1="108" x2="262" y2="340" stroke={INK} strokeWidth="2" />

      {/* Dimension */}
      <line x1="286" y1="108" x2="286" y2="320" stroke={INK} strokeWidth="1" />
      <line x1="280" y1="108" x2="292" y2="108" stroke={INK} strokeWidth="1" />
      <line x1="280" y1="320" x2="292" y2="320" stroke={INK} strokeWidth="1" />
      <text x="300" y="220" style={MONO} fill={ACCENT}>
        620 MM
      </text>

      <text x="18" y="380" style={MONO} fill={INK}>
        1,280 G · FRAMED BACK
      </text>
      <text x="342" y="400" textAnchor="end" style={MONO} fill="var(--muted)">
        LOAD TO HIPS
      </text>
    </svg>
  );
}

/** Plate 02 — two-person shelter, side elevation. */
export function ShelterArt({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 420"
      role="img"
      aria-label="Technical drawing of a two-person shelter"
    >
      <rect x="1" y="1" width="358" height="418" fill={PLATE} stroke={INK} strokeWidth="1" />
      <text x="18" y="28" style={MONO} fill="var(--muted)">
        FIG. 02 / SHELTER / 2-PERSON
      </text>
      <line x1="18" y1="38" x2="342" y2="38" stroke={INK} strokeWidth="1" />

      {/* Ground line */}
      <line x1="28" y1="300" x2="332" y2="300" stroke={INK} strokeWidth="1.5" />
      {Array.from({ length: 18 }, (_, i) => (
        <line
          key={i}
          x1={32 + i * 16}
          y1="300"
          x2={40 + i * 16}
          y2="310"
          stroke={INK}
          strokeWidth="1"
          opacity="0.4"
        />
      ))}

      {/* Fly */}
      <path d="M48 300 L180 96 L312 300 Z" fill={INK} stroke={INK} strokeWidth="1.5" />
      {/* Door panel */}
      <path d="M148 188 L180 118 L212 188 L180 300 Z" fill={SURFACE} stroke={INK} strokeWidth="1" />
      {/* Guy lines */}
      <line x1="48" y1="300" x2="28" y2="248" stroke={ACCENT} strokeWidth="1.5" />
      <line x1="312" y1="300" x2="332" y2="248" stroke={ACCENT} strokeWidth="1.5" />
      <circle cx="28" cy="248" r="4" fill={ACCENT} />
      <circle cx="332" cy="248" r="4" fill={ACCENT} />

      {/* Ridge pole mark */}
      <line x1="180" y1="96" x2="180" y2="300" stroke={PAPER} strokeWidth="1" opacity="0.35" strokeDasharray="4 5" />

      <text x="180" y="84" textAnchor="middle" style={MONO} fill={ACCENT}>
        RIDGE
      </text>
      <line x1="48" y1="320" x2="312" y2="320" stroke={INK} strokeWidth="1" />
      <line x1="48" y1="316" x2="48" y2="324" stroke={INK} strokeWidth="1" />
      <line x1="312" y1="316" x2="312" y2="324" stroke={INK} strokeWidth="1" />
      <text x="180" y="340" textAnchor="middle" style={MONO} fill="var(--muted)">
        2.4 M FOOTPRINT
      </text>

      <text x="18" y="380" style={MONO} fill={INK}>
        1,420 G · PITCH &lt; 4 MIN
      </text>
      <text x="342" y="400" textAnchor="end" style={MONO} fill="var(--muted)">
        210D RIPSTOP FLY
      </text>
    </svg>
  );
}

/** Plate 03 — repair roll, open plan. */
export function RepairArt({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 420"
      role="img"
      aria-label="Technical drawing of an open repair roll with patches and tools"
    >
      <rect x="1" y="1" width="358" height="418" fill={PLATE} stroke={INK} strokeWidth="1" />
      <text x="18" y="28" style={MONO} fill="var(--muted)">
        FIG. 03 / REPAIR ROLL
      </text>
      <line x1="18" y1="38" x2="342" y2="38" stroke={INK} strokeWidth="1" />

      {/* Unrolled fabric */}
      <rect x="40" y="70" width="280" height="200" fill={SURFACE} stroke={INK} strokeWidth="1.5" />
      <rect x="40" y="70" width="36" height="200" fill={INK} />
      <rect x="284" y="70" width="36" height="200" fill={INK} />

      {/* Strap */}
      <rect x="168" y="58" width="24" height="224" fill={ACCENT} />
      <rect x="164" y="150" width="32" height="14" fill={PAPER} stroke={INK} strokeWidth="1" />

      {/* Patches */}
      <rect x="92" y="96" width="48" height="48" fill={PAPER} stroke={INK} strokeWidth="1" />
      <rect x="152" y="96" width="48" height="48" fill={PAPER} stroke={INK} strokeWidth="1" />
      <rect x="212" y="96" width="48" height="48" fill={ACCENT} stroke={INK} strokeWidth="1" />
      {Array.from({ length: 4 }, (_, i) => (
        <line
          key={i}
          x1={98 + i * 10}
          y1="102"
          x2={98 + i * 10}
          y2="138"
          stroke={INK}
          strokeWidth="1"
          opacity="0.35"
        />
      ))}

      {/* Needle + thread */}
      <line x1="92" y1="180" x2="260" y2="180" stroke={INK} strokeWidth="1.5" />
      <circle cx="92" cy="180" r="5" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M260 180 L274 172 L274 188 Z" fill={INK} />

      {/* Buckle */}
      <rect x="92" y="208" width="56" height="28" fill="none" stroke={INK} strokeWidth="1.5" />
      <rect x="104" y="216" width="32" height="12" fill={ACCENT} />
      <text x="164" y="228" style={MONO} fill="var(--muted)">
        SPARE BUCKLE
      </text>

      {/* Cord coil */}
      <circle cx="260" cy="222" r="22" fill="none" stroke={INK} strokeWidth="1.5" />
      <circle cx="260" cy="222" r="14" fill="none" stroke={INK} strokeWidth="1" />
      <circle cx="260" cy="222" r="6" fill={ACCENT} />

      <text x="18" y="320" style={MONO} fill={INK}>
        PATCHES · NEEDLE · CORD · BUCKLE
      </text>
      <line x1="18" y1="340" x2="342" y2="340" stroke={INK} strokeWidth="1" />
      <text x="18" y="380" style={MONO} fill={INK}>
        84 G · FIELD REPAIR
      </text>
      <text x="342" y="400" textAnchor="end" style={MONO} fill="var(--muted)">
        FREE PARTS FOR LIFE
      </text>
    </svg>
  );
}

const KIT_ICONS = {
  Carry: (
    <>
      <path d="M6 8 H18 L20 28 H4 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M9 8 V5 H15 V8" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </>
  ),
  Shelter: (
    <>
      <path d="M3 20 L12 4 L21 20 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 4 V20" stroke="currentColor" strokeWidth="1" opacity="0.5" />
    </>
  ),
  Sleep: (
    <>
      <rect x="3" y="10" width="18" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="14" r="2" fill="currentColor" />
    </>
  ),
  Camp: (
    <>
      <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7 V12 L16 14" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </>
  ),
  Care: (
    <>
      <rect x="5" y="6" width="14" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="8" y1="18" x2="16" y2="22" stroke="currentColor" strokeWidth="1.5" />
      <rect x="9" y="9" width="6" height="5" fill="currentColor" />
    </>
  ),
} as const;

export type KitGroup = keyof typeof KIT_ICONS;

/** Compact 24×24 glyph for each kit group in the twelve-piece list. */
export function KitIcon({ group, className }: { group: KitGroup; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {KIT_ICONS[group]}
    </svg>
  );
}
