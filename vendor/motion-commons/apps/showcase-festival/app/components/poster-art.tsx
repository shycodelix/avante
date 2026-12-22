/**
 * Three original risograph posters for the headliners. Two inks (vermilion
 * and cobalt) over warm paper, with halftone dot patterns drawn as SVG
 * geometry. Nothing is loaded from outside the app.
 */

type PosterArtProps = { variant: 0 | 1 | 2 };

const BARS = [26, 44, 18, 62, 38, 80, 54, 30, 70, 46, 22, 58, 34, 74, 42, 28, 64, 36];

export function PosterArt({ variant }: PosterArtProps) {
  const dots = `hf-dots-${variant}`;
  const hatch = `hf-hatch-${variant}`;

  return (
    <svg
      className="poster-art"
      viewBox="0 0 400 440"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        variant === 0
          ? "Poster of concentric sound waves above a bar waveform"
          : variant === 1
            ? "Poster of four turntables in a striped warehouse"
            : "Poster of a low sun over a pier and rippling water"
      }
    >
      <defs>
        <pattern id={dots} width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2.4" fill="currentColor" opacity="0.42" />
        </pattern>
        <pattern
          id={hatch}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="10" stroke="currentColor" strokeWidth="1.4" />
        </pattern>
      </defs>

      <rect x="0" y="0" width="400" height="440" fill="var(--paper)" />
      <rect
        x="10"
        y="10"
        width="380"
        height="420"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2"
      />

      {variant === 0 && (
        <g>
          <g style={{ color: "var(--vermilion)" }}>
            <circle cx="200" cy="168" r="118" fill={`url(#${dots})`} />
            <circle
              cx="200"
              cy="168"
              r="118"
              fill="none"
              stroke="var(--vermilion)"
              strokeWidth="3"
            />
          </g>
          {[96, 74, 52, 30].map((r) => (
            <circle
              key={r}
              cx="200"
              cy="168"
              r={r}
              fill="none"
              stroke="var(--cobalt)"
              strokeWidth="2"
            />
          ))}
          <line x1="200" y1="34" x2="200" y2="302" stroke="var(--ink)" strokeWidth="2" />
          <line x1="66" y1="168" x2="334" y2="168" stroke="var(--ink)" strokeWidth="2" />
          <line x1="40" y1="330" x2="360" y2="330" stroke="var(--ink)" strokeWidth="2" />
          {BARS.map((height, i) => (
            <rect
              key={i}
              x={44 + i * 17.3}
              y={330 - height}
              width="9"
              height={height}
              fill={i % 3 === 0 ? "var(--cobalt)" : "var(--vermilion)"}
            />
          ))}
          <rect x="30" y="30" width="92" height="26" fill="var(--vermilion)" />
          <text className="poster-art__tag" x="39" y="48">
            MAIN / LIVE
          </text>
        </g>
      )}

      {variant === 1 && (
        <g>
          <g style={{ color: "var(--cobalt)" }}>
            <rect x="24" y="30" width="352" height="300" fill={`url(#${hatch})`} opacity="0.28" />
          </g>
          <rect
            x="86"
            y="62"
            width="228"
            height="228"
            fill="none"
            stroke="var(--vermilion)"
            strokeWidth="3"
            transform="rotate(45 200 176)"
          />
          {[
            [112, 124],
            [258, 124],
            [112, 232],
            [258, 232],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle
                cx={cx}
                cy={cy}
                r="42"
                fill="var(--paper)"
                stroke="var(--ink)"
                strokeWidth="2"
              />
              <circle cx={cx} cy={cy} r="26" fill="none" stroke="var(--cobalt)" strokeWidth="2" />
              <circle cx={cx} cy={cy} r="7" fill="var(--vermilion)" />
              <line
                x1={cx + 18}
                y1={cy - 34}
                x2={cx + 30}
                y2={cy + 8}
                stroke="var(--ink)"
                strokeWidth="3"
              />
            </g>
          ))}
          <line x1="200" y1="92" x2="200" y2="264" stroke="var(--ink)" strokeWidth="2" />
          <line x1="96" y1="178" x2="304" y2="178" stroke="var(--ink)" strokeWidth="2" />
          <line x1="40" y1="346" x2="360" y2="346" stroke="var(--ink)" strokeWidth="2" />
          <rect x="30" y="30" width="122" height="26" fill="var(--vermilion)" />
          <text className="poster-art__tag" x="39" y="48">
            CONCRETE / 4 DECKS
          </text>
        </g>
      )}

      {variant === 2 && (
        <g>
          <g style={{ color: "var(--vermilion)" }}>
            <circle cx="268" cy="132" r="72" fill={`url(#${dots})`} />
            <circle cx="268" cy="132" r="72" fill="none" stroke="var(--vermilion)" strokeWidth="3" />
          </g>
          {[176, 196, 216, 236, 256, 276].map((y) => (
            <line
              key={y}
              x1="30"
              y1={y}
              x2="370"
              y2={y}
              stroke="var(--cobalt)"
              strokeWidth={y === 216 ? 3 : 1.5}
            />
          ))}
          {[70, 126, 182, 238, 294, 350].map((x) => (
            <g key={x}>
              <rect x={x} y="216" width="13" height="112" fill="var(--ink)" />
              <rect x={x - 6} y="216" width="25" height="9" fill="var(--vermilion)" />
            </g>
          ))}
          <line x1="30" y1="328" x2="370" y2="328" stroke="var(--ink)" strokeWidth="3" />
          {[0, 1, 2, 3].map((row) => (
            <path
              key={row}
              d={`M30 ${344 + row * 20} q 28 -9 56 0 t 56 0 t 56 0 t 56 0 t 56 0 t 56 0`}
              fill="none"
              stroke={row % 2 === 0 ? "var(--cobalt)" : "var(--ink)"}
              strokeWidth="1.6"
            />
          ))}
          <rect x="30" y="30" width="126" height="26" fill="var(--vermilion)" />
          <text className="poster-art__tag" x="39" y="48">
            PIER / SUNSET
          </text>
        </g>
      )}
    </svg>
  );
}
