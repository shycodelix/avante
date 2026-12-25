"use client";

/**
 * Original vector artwork. Every line here is drawn by hand in SVG geometry:
 * no images, gradients, filters or borrowed assets are used.
 */

type VisualProps = { className?: string };

export function Chili({ className }: VisualProps) {
  return (
    <svg
      aria-hidden="true"
      className={["ill", "ill--chili", className].filter(Boolean).join(" ")}
      viewBox="0 0 120 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M57 39C55 27 61 16 74 11C81 8 89 9 95 13"
        stroke="var(--cream)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M58 34C45 39 40 54 39 70C38 98 57 143 99 181C92 143 84 111 83 83C82 62 76 43 66 34C63 31 60 31 58 34Z"
        fill="var(--accent)"
        stroke="var(--cream)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M60 40C56 60 58 88 68 116C76 138 86 158 95 174"
        stroke="var(--cream)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M58 34C45 39 40 54 39 70"
        stroke="var(--ink)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="50" cy="83" r="1.7" fill="var(--cream)" opacity="0.8" />
      <circle cx="59" cy="107" r="1.5" fill="var(--cream)" opacity="0.8" />
      <circle cx="71" cy="137" r="1.4" fill="var(--cream)" opacity="0.8" />
      <circle cx="53" cy="66" r="1.2" fill="var(--cream)" opacity="0.8" />
      <path
        d="M74 11C69 17 66 24 66 32"
        stroke="var(--cream)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FermentJar({ className }: VisualProps) {
  return (
    <svg
      aria-hidden="true"
      className={["ill", "ill--jar", className].filter(Boolean).join(" ")}
      viewBox="0 0 220 270"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M44 30H176V50H44V30Z"
        fill="var(--paper)"
        stroke="var(--cream)"
        strokeWidth="2"
      />
      {[56, 68, 80, 92, 104, 116, 128, 140, 152, 164].map((x) => (
        <path key={x} d={`M${x} 32V48`} stroke="var(--cream)" strokeWidth="1" opacity="0.5" />
      ))}
      <path
        d="M52 50H168C168 62 184 66 184 90V232C184 246 174 254 158 254H62C46 254 36 246 36 232V90C36 66 52 62 52 50Z"
        stroke="var(--cream)"
        strokeWidth="2.5"
      />
      <path
        d="M39 132C70 126 92 139 120 133C146 127 163 136 181 130V231C181 244 172 251 158 251H62C48 251 39 244 39 231V132Z"
        fill="var(--accent)"
      />
      <path d="M39 132C70 126 92 139 120 133C146 127 163 136 181 130" stroke="var(--cream)" strokeWidth="1.6" />
      {[
        [64, 194, 7],
        [93, 220, 5],
        [130, 181, 8],
        [153, 215, 5],
        [110, 153, 4],
        [74, 162, 4],
      ].map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} stroke="var(--cream)" strokeWidth="1.4" opacity="0.9" />
      ))}
      <rect x="62" y="158" width="96" height="56" fill="var(--ink)" stroke="var(--cream)" strokeWidth="1.6" />
      <text
        x="110"
        y="180"
        textAnchor="middle"
        fill="var(--cream)"
        fontSize="17"
        letterSpacing="2"
        style={{ fontFamily: "var(--font-display)" }}
      >
        HEAT / 8
      </text>
      <path d="M72 188H148" stroke="var(--cream)" strokeWidth="1" />
      <text
        x="110"
        y="204"
        textAnchor="middle"
        fill="var(--accent)"
        fontSize="12"
        letterSpacing="2"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        DAY 14
      </text>
      <path d="M28 50H20M28 254H20M20 50V254" stroke="var(--cream)" strokeWidth="1" opacity="0.6" />
      <text
        x="14"
        y="154"
        fill="var(--cream)"
        fontSize="10"
        letterSpacing="1"
        opacity="0.7"
        style={{ fontFamily: "var(--font-mono)" }}
        transform="rotate(-90 14 154)"
      >
        14 DAYS
      </text>
    </svg>
  );
}

export type BottleVariant =
  | "garden"
  | "smoked"
  | "citrus"
  | "ferment"
  | "green"
  | "bird"
  | "ghost"
  | "reaper";

export type BottleProps = VisualProps & {
  name?: string;
  shu?: string;
  lot?: string;
  variant?: BottleVariant;
};

const BOTTLE_PALETTE: Record<
  BottleVariant,
  { body: string; neck: string; label: string; mark: string; motif: "leaf" | "smoke" | "slice" | "jar" | "pod" | "eye" | "ghost" | "flame" }
> = {
  garden: { body: "#c45a2c", neck: "#a8461c", label: "#1a1612", mark: "#f0c56a", motif: "leaf" },
  smoked: { body: "#6b2e1f", neck: "#4a1f14", label: "#0f0d0b", mark: "#d4a878", motif: "smoke" },
  citrus: { body: "#e07a28", neck: "#c45f12", label: "#1a1612", mark: "#f5e6a8", motif: "slice" },
  ferment: { body: "#b8321a", neck: "#8f2412", label: "#120e0c", mark: "#f2d2a0", motif: "jar" },
  green: { body: "#4f7a3a", neck: "#3a5c2a", label: "#12140f", mark: "#d7e4b8", motif: "pod" },
  bird: { body: "#d4482a", neck: "#a83218", label: "#140e0c", mark: "#f0c8a0", motif: "eye" },
  ghost: { body: "#3a2a28", neck: "#261a18", label: "#0c0a09", mark: "#c8b8a8", motif: "ghost" },
  reaper: { body: "#8a120c", neck: "#5c0c08", label: "#0a0807", mark: "#ef5a3c", motif: "flame" },
};

/** A single labelled bottle. Colour + motif change per blend so the shelf reads as eight distinct sauces. */
export function SauceBottle({
  className,
  name = "REAPER",
  shu = "1,000,000",
  lot = "LOT 08",
  variant = "reaper",
}: BottleProps) {
  const palette = BOTTLE_PALETTE[variant];

  return (
    <svg
      aria-hidden="true"
      className={["ill", "ill--bottle", `ill--bottle-${variant}`, className].filter(Boolean).join(" ")}
      viewBox="0 0 160 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M60 10H100V38H60V10Z" fill="var(--cream)" stroke="var(--ink)" strokeWidth="2" />
      {[66, 72, 78, 84, 90, 96].map((x) => (
        <path key={x} d={`M${x} 13V35`} stroke="var(--ink)" strokeWidth="1.4" opacity="0.6" />
      ))}
      <path d="M62 38H98V70H62V38Z" fill={palette.neck} stroke="var(--cream)" strokeWidth="2" />
      <path d="M60 66H100" stroke="var(--cream)" strokeWidth="2" />
      <path
        d="M62 68H98C98 84 130 88 134 112C138 134 138 270 138 292C138 306 128 312 112 312H48C32 312 22 306 22 292C22 270 22 134 26 112C30 88 62 84 62 68Z"
        fill={palette.body}
        stroke="var(--cream)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M35 122C31 156 30 244 31 288" stroke="var(--cream)" strokeWidth="1.6" opacity="0.65" />
      <path d="M126 120C130 156 131 244 130 288" stroke="var(--ink)" strokeWidth="1.6" opacity="0.45" />
      <rect x="30" y="148" width="100" height="112" fill={palette.label} stroke="var(--cream)" strokeWidth="1.8" />
      <text
        x="80"
        y="172"
        textAnchor="middle"
        fill="var(--cream)"
        fontSize="21"
        letterSpacing="1"
        style={{ fontFamily: "var(--font-display)" }}
      >
        HEAT / 8
      </text>
      <path d="M40 180H120" stroke="var(--cream)" strokeWidth="1.2" />
      <text
        x="80"
        y="199"
        textAnchor="middle"
        fill="var(--cream)"
        fontSize="12"
        letterSpacing="2"
        style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}
      >
        {name}
      </text>
      <text
        x="80"
        y="224"
        textAnchor="middle"
        fill={palette.mark}
        fontSize="19"
        letterSpacing="0.5"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {shu}
      </text>
      <text
        x="80"
        y="240"
        textAnchor="middle"
        fill="var(--cream)"
        fontSize="9"
        letterSpacing="2"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        SCOVILLE / LAB MEASURED
      </text>
      <path d="M40 246H120" stroke="var(--cream)" strokeWidth="1" opacity="0.7" />
      <text
        x="80"
        y="255"
        textAnchor="middle"
        fill="var(--cream)"
        fontSize="9"
        letterSpacing="1.5"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {lot} · 50 ML · NO EXTRACTS
      </text>

      {/* Distinct motif under the label so each bottle reads as a different sauce. */}
      <g transform="translate(80 278)" stroke={palette.mark} fill="none" strokeWidth="1.4">
        {palette.motif === "leaf" && (
          <>
            <path d="M0 -8 C-10 -2 -10 8 0 12 C10 8 10 -2 0 -8 Z" fill={palette.mark} opacity="0.85" />
            <path d="M0 -6 V10" stroke="var(--cream)" />
          </>
        )}
        {palette.motif === "smoke" && (
          <>
            <path d="M-12 6 C-8 -4 -2 -2 0 4 C2 -2 8 -4 12 6" />
            <path d="M-8 10 C-4 2 0 4 2 10 C4 4 8 2 10 10" opacity="0.7" />
          </>
        )}
        {palette.motif === "slice" && (
          <>
            <circle r="10" fill={palette.mark} opacity="0.9" />
            {[0, 45, 90, 135].map((deg) => (
              <path key={deg} d="M0 0 L0 -10" transform={`rotate(${deg})`} stroke="var(--cream)" strokeWidth="1.2" />
            ))}
          </>
        )}
        {palette.motif === "jar" && (
          <>
            <rect x="-10" y="-8" width="20" height="16" rx="2" fill={palette.mark} opacity="0.85" />
            <path d="M-8 -8 V-12 H8 V-8" stroke="var(--cream)" />
            <path d="M-6 0 H6" stroke="var(--cream)" strokeWidth="1" />
          </>
        )}
        {palette.motif === "pod" && (
          <>
            <path d="M-2 -12 C-14 -4 -12 10 0 12 C12 10 14 -4 2 -12 C0 -14 -2 -14 -2 -12 Z" fill={palette.mark} opacity="0.9" />
            <path d="M0 -10 V8" stroke="var(--cream)" />
          </>
        )}
        {palette.motif === "eye" && (
          <>
            <ellipse cx="0" cy="0" rx="12" ry="7" fill={palette.mark} opacity="0.9" />
            <circle r="3.5" fill="var(--ink)" />
            <circle cx="-1" cy="-1" r="1.2" fill="var(--cream)" />
          </>
        )}
        {palette.motif === "ghost" && (
          <>
            <path d="M-10 8 V-2 C-10 -12 10 -12 10 -2 V8 L5 4 L0 8 L-5 4 Z" fill={palette.mark} opacity="0.85" />
            <circle cx="-4" cy="-2" r="1.5" fill="var(--ink)" />
            <circle cx="4" cy="-2" r="1.5" fill="var(--ink)" />
          </>
        )}
        {palette.motif === "flame" && (
          <>
            <path d="M0 10 C-10 2 -8 -8 0 -12 C8 -8 10 2 0 10 Z" fill={palette.mark} />
            <path d="M0 6 C-4 0 -2 -6 0 -8 C2 -6 4 0 0 6 Z" fill="var(--cream)" opacity="0.55" />
          </>
        )}
      </g>
      <path d="M22 292H138" stroke="var(--cream)" strokeWidth="1" opacity="0.55" />
    </svg>
  );
}
