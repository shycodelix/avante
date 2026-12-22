export type SleeveKind = "half-light" | "low-room" | "tape-hiss";

/** Original two-colour silkscreen marks for the three sleeves — filled geometry. */
export function SleeveArt({ kind }: { kind: SleeveKind }) {
  if (kind === "half-light") {
    return (
      <svg
        className="sleeve-svg"
        viewBox="0 0 320 360"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Silkscreen mark: an orange record disc with fine grooves, a cream centre label and registration marks"
      >
        <circle cx="160" cy="176" r="122" fill="var(--accent)" />
        {Array.from({ length: 14 }, (_, i) => (
          <circle
            key={`groove-${i}`}
            cx="160"
            cy="176"
            r={58 + i * 4.5}
            fill="none"
            stroke="var(--paper)"
            strokeOpacity={i % 3 === 0 ? 0.55 : 0.22}
            strokeWidth="0.9"
          />
        ))}
        <circle cx="160" cy="176" r="44" fill="var(--paper)" />
        <circle cx="160" cy="176" r="5" fill="var(--accent)" />
        <rect
          x="-40"
          y="148"
          width="400"
          height="14"
          fill="var(--paper)"
          transform="rotate(-18 160 176)"
        />
        <g stroke="var(--accent)" strokeWidth="1.4" fill="none">
          <path d="M22 22 h22 M33 11 v22" />
          <path d="M298 22 h-22 M287 11 v22" />
          <path d="M22 338 h22 M33 327 v22" />
          <path d="M298 338 h-22 M287 327 v22" />
        </g>
      </svg>
    );
  }

  if (kind === "low-room") {
    return (
      <svg
        className="sleeve-svg"
        viewBox="0 0 320 360"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Silkscreen mark: a low room drawn as stacked bands, a window of light and sound arcs"
      >
        {Array.from({ length: 9 }, (_, i) => (
          <rect
            key={`band-${i}`}
            x="20"
            y={40 + i * 30}
            width="280"
            height={i === 5 ? 6 : 2}
            fill="currentColor"
            fillOpacity={0.2 + (i % 3) * 0.1}
          />
        ))}
        <rect x="56" y="74" width="96" height="96" fill="var(--accent)" fillOpacity="0.18" />
        <rect x="56" y="74" width="96" height="96" fill="none" stroke="var(--accent)" strokeWidth="3" />
        <rect x="102" y="74" width="3" height="96" fill="var(--accent)" />
        <rect x="56" y="120" width="96" height="3" fill="var(--accent)" />
        <rect x="152" y="170" width="94" height="84" fill="var(--accent)" fillOpacity="0.2" />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={`arc-${i}`}
            d={`M${188 - i * 10} ${214 - i * 8} q ${24 + i * 8} ${-18 - i * 4} ${48 + i * 16} 0`}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.4"
          />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <circle key={`dot-${i}`} cx={200 + i * 14} cy="286" r="3.5" fill="currentColor" />
        ))}
        <g stroke="currentColor" strokeWidth="1.2" fill="none" strokeOpacity="0.7">
          <path d="M22 22 h22 M33 11 v22" />
          <path d="M298 22 h-22 M287 11 v22" />
          <path d="M22 338 h22 M33 327 v22" />
          <path d="M298 338 h-22 M287 327 v22" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      className="sleeve-svg"
      viewBox="0 0 320 360"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Silkscreen mark: a tape reel, a waveform of bars and a baseline with registration ticks"
    >
      <circle cx="160" cy="126" r="78" fill="var(--paper)" fillOpacity="0.14" />
      <circle cx="160" cy="126" r="76" fill="none" stroke="var(--paper)" strokeWidth="3" />
      <circle cx="160" cy="126" r="26" fill="var(--paper)" fillOpacity="0.2" stroke="var(--paper)" strokeWidth="3" />
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <rect
            key={`spoke-${i}`}
            x={160 + Math.cos(a) * 28 - 1.5}
            y={126 + Math.sin(a) * 28}
            width="3"
            height="46"
            fill="var(--paper)"
            transform={`rotate(${(a * 180) / Math.PI + 90} ${160 + Math.cos(a) * 28} ${126 + Math.sin(a) * 28})`}
          />
        );
      })}
      <rect x="20" y="246" width="280" height="3" fill="var(--paper)" />
      {Array.from({ length: 17 }, (_, i) => {
        const h = 14 + ((i * 13 + (i % 4) * 9) % 62);
        return (
          <rect
            key={`bar-${i}`}
            x={26 + i * 16}
            y={248 - h / 2}
            width="9"
            height={h}
            fill="var(--paper)"
          />
        );
      })}
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={`tick-${i}`}
          x={27 + i * 38}
          y="268"
          width="2"
          height={i % 2 === 0 ? 14 : 8}
          fill="var(--paper)"
        />
      ))}
      <g stroke="var(--paper)" strokeWidth="1.2" fill="none">
        <path d="M22 22 h22 M33 11 v22" />
        <path d="M298 22 h-22 M287 11 v22" />
        <path d="M22 338 h22 M33 327 v22" />
        <path d="M298 338 h-22 M287 327 v22" />
      </g>
    </svg>
  );
}
