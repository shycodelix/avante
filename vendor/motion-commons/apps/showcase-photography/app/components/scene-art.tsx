export type SceneKind = "tide" | "window" | "transit" | "night";

/**
 * Composed tonal photographs for the portfolio — horizon bands, grain,
 * and negative-edge geometry. Flat fills only; no icon stick-figures.
 */
function Grain({ seed = 0, dark = false }: { seed?: number; dark?: boolean }) {
  return (
    <g opacity={dark ? 0.22 : 0.18}>
      {Array.from({ length: 64 }, (_, i) => {
        const x = ((i * 47 + seed * 13) % 390) + 4;
        const y = ((i * 29 + seed * 17) % 270) + 8;
        const w = 1 + (i % 3);
        const h = 1 + ((i + seed) % 4);
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            fill={dark ? "var(--canvas)" : "currentColor"}
            fillOpacity={0.35 + (i % 5) * 0.08}
          />
        );
      })}
    </g>
  );
}

function EdgeMark({ dark = false }: { dark?: boolean }) {
  const fill = dark ? "var(--canvas)" : "currentColor";
  return (
    <>
      <rect x="10" y="10" width="18" height="1.5" fill={fill} fillOpacity="0.55" />
      <rect x="10" y="10" width="1.5" height="18" fill={fill} fillOpacity="0.55" />
      <rect x="372" y="10" width="18" height="1.5" fill={fill} fillOpacity="0.55" />
      <rect x="388.5" y="10" width="1.5" height="18" fill={fill} fillOpacity="0.55" />
      <rect x="10" y="288.5" width="18" height="1.5" fill={fill} fillOpacity="0.55" />
      <rect x="10" y="272" width="1.5" height="18" fill={fill} fillOpacity="0.55" />
      <rect x="372" y="288.5" width="18" height="1.5" fill={fill} fillOpacity="0.55" />
      <rect x="388.5" y="272" width="1.5" height="18" fill={fill} fillOpacity="0.55" />
    </>
  );
}

export function SceneArt({ kind }: { kind: SceneKind }) {
  if (kind === "tide") {
    return (
      <svg
        className="scene scene--tide"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="Salt flats at first light: low horizon, tidal channels, distant figure as a tonal mass"
      >
        <rect width="400" height="300" fill="var(--canvas)" />
        {/* Sky tonal bands */}
        <rect x="0" y="0" width="400" height="128" fill="currentColor" fillOpacity="0.045" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect
            key={`sky-${i}`}
            x="0"
            y={12 + i * 14}
            width="400"
            height={10 - i}
            fill="currentColor"
            fillOpacity={0.03 + i * 0.012}
          />
        ))}
        {/* Soft solar disc as a tonal plate, not a clip-art sun */}
        <ellipse cx="286" cy="64" rx="54" ry="22" fill="var(--accent)" fillOpacity="0.2" />
        <ellipse cx="286" cy="64" rx="34" ry="14" fill="var(--accent)" fillOpacity="0.55" />
        <rect x="0" y="128" width="400" height="3" fill="currentColor" fillOpacity="0.85" />
        {/* Mud flats */}
        <path
          d="M0 131 L60 126 L140 132 L220 124 L300 131 L370 125 L400 128 V300 H0 Z"
          fill="currentColor"
          fillOpacity="0.08"
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={`channel-${i}`}
            d={`M-10 ${158 + i * 24} C 90 ${148 + i * 24}, 200 ${168 + i * 24}, 410 ${152 + i * 24} L410 ${162 + i * 24} C 200 ${178 + i * 24}, 90 ${158 + i * 24}, -10 ${168 + i * 24} Z`}
            fill="currentColor"
            fillOpacity={0.06 + i * 0.035}
          />
        ))}
        {/* Distant walker as a dark tonal mass on the mud */}
        <ellipse cx="118" cy="168" rx="9" ry="3.5" fill="currentColor" fillOpacity="0.35" />
        <path
          d="M114 152 C116 146 120 146 122 152 L124 170 C120 172 116 172 112 170 Z"
          fill="currentColor"
          fillOpacity="0.7"
        />
        <rect x="16" y="278" width="120" height="2" fill="var(--accent)" fillOpacity="0.7" />
        <Grain seed={2} />
        <EdgeMark />
        <text
          x="16"
          y="270"
          fontSize="8"
          fontFamily="var(--font-mono)"
          letterSpacing="1.6"
          fill="currentColor"
          fillOpacity="0.7"
        >
          06:14 · ISO 100 · F11 · 1/125
        </text>
      </svg>
    );
  }

  if (kind === "window") {
    return (
      <svg
        className="scene scene--window"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="North window lighting an empty room: four panes, a chair, a vase, light on floorboards"
      >
        <rect width="400" height="300" fill="var(--canvas)" />
        <rect x="0" y="0" width="400" height="212" fill="currentColor" fillOpacity="0.03" />
        <rect x="0" y="212" width="400" height="88" fill="currentColor" fillOpacity="0.06" />
        <rect
          x="58"
          y="20"
          width="184"
          height="180"
          fill="currentColor"
          fillOpacity="0.07"
          stroke="currentColor"
          strokeWidth="2"
        />
        {[0, 1, 2].map((i) => (
          <rect key={`mullion-v-${i}`} x={104 + i * 46} y="20" width="2" height="180" fill="currentColor" />
        ))}
        <rect x="58" y="68" width="184" height="2" fill="currentColor" />
        <rect x="58" y="132" width="184" height="2" fill="currentColor" />
        {/* Pane luminance */}
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={`pane-${i}`}
            x={62 + (i % 2) * 90}
            y={24 + Math.floor(i / 2) * 66}
            width="84"
            height={i < 2 ? 40 : 64}
            fill="currentColor"
            fillOpacity={0.04 + (i % 2) * 0.03}
          />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <path
            key={`beam-${i}`}
            d={`M${78 + i * 40} 200 L${162 + i * 42} 300 L${198 + i * 42} 300 L${104 + i * 40} 200 Z`}
            fill="currentColor"
            fillOpacity="0.055"
          />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={`board-${i}`}
            x={-40 + i * 58}
            y="212"
            width="2"
            height="88"
            fill="currentColor"
            fillOpacity="0.18"
            transform={`skewX(-28)`}
          />
        ))}
        {/* Chair as block volumes */}
        <g fill="currentColor">
          <rect x="284" y="150" width="40" height="58" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.5" />
          <rect x="278" y="148" width="52" height="4" />
          <rect x="286" y="174" width="36" height="3" fillOpacity="0.45" />
          <rect x="284" y="208" width="4" height="28" />
          <rect x="318" y="208" width="4" height="28" />
        </g>
        <g fill="var(--accent)">
          <path d="M346 194 L368 194 L362 218 L352 218 Z" fillOpacity="0.85" />
          <rect x="354" y="164" width="3" height="30" fillOpacity="0.75" />
          <ellipse cx="348" cy="162" rx="9" ry="14" fillOpacity="0.45" />
          <ellipse cx="366" cy="160" rx="8" ry="16" fillOpacity="0.35" />
        </g>
        <Grain seed={5} />
        <EdgeMark />
        <text
          x="16"
          y="270"
          fontSize="8"
          fontFamily="var(--font-mono)"
          letterSpacing="1.6"
          fill="currentColor"
          fillOpacity="0.7"
        >
          09:02 · ISO 200 · F8 · 1/60
        </text>
      </svg>
    );
  }

  if (kind === "transit") {
    return (
      <svg
        className="scene scene--transit"
        viewBox="0 0 400 300"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="Night bus on an empty Lisbon street with lamps and light trails"
      >
        <rect width="400" height="300" fill="#101010" />
        {/* Building façade as tonal slabs */}
        <rect x="0" y="0" width="400" height="210" fill="var(--canvas)" fillOpacity="0.04" />
        <rect x="24" y="36" width="120" height="170" fill="var(--canvas)" fillOpacity="0.06" />
        <rect x="160" y="20" width="96" height="186" fill="var(--canvas)" fillOpacity="0.05" />
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={`win-${i}`}
            x={40 + (i % 2) * 48}
            y={58 + Math.floor(i / 2) * 56}
            width="28"
            height="36"
            fill="var(--accent)"
            fillOpacity={0.08 + (i % 2) * 0.05}
          />
        ))}
        {/* Bus as a long tonal mass with window strip — not a cartoon coach */}
        <g>
          <rect x="48" y="148" width="248" height="58" fill="var(--canvas)" fillOpacity="0.14" />
          <rect x="48" y="148" width="248" height="14" fill="var(--canvas)" fillOpacity="0.22" />
          <rect x="56" y="166" width="52" height="22" fill="var(--canvas)" fillOpacity="0.1" stroke="var(--canvas)" strokeWidth="1" />
          <rect x="118" y="166" width="52" height="22" fill="var(--canvas)" fillOpacity="0.1" stroke="var(--canvas)" strokeWidth="1" />
          <rect x="180" y="166" width="52" height="22" fill="var(--canvas)" fillOpacity="0.1" stroke="var(--canvas)" strokeWidth="1" />
          <rect x="248" y="158" width="36" height="30" fill="var(--accent)" fillOpacity="0.85" />
          <ellipse cx="92" cy="210" rx="16" ry="16" fill="none" stroke="var(--canvas)" strokeWidth="1.5" />
          <ellipse cx="248" cy="210" rx="16" ry="16" fill="none" stroke="var(--canvas)" strokeWidth="1.5" />
          <ellipse cx="92" cy="210" rx="5" ry="5" fill="var(--canvas)" fillOpacity="0.45" />
          <ellipse cx="248" cy="210" rx="5" ry="5" fill="var(--canvas)" fillOpacity="0.45" />
        </g>
        {/* Street lamps with falloff plates */}
        {[0, 1, 2].map((i) => (
          <g key={`lamp-${i}`}>
            <rect x={312 + i * 28} y="48" width="2" height="158" fill="var(--canvas)" fillOpacity="0.5" />
            <rect x={306 + i * 28} y="44" width="14" height="8" fill="var(--canvas)" fillOpacity="0.35" />
            <ellipse cx={313 + i * 28} cy="62" rx="10" ry="6" fill="var(--accent)" fillOpacity="0.55" />
            <path
              d={`M${304 + i * 28} 64 L${286 + i * 26} 210 L${340 + i * 26} 210 L${322 + i * 28} 64 Z`}
              fill="var(--accent)"
              fillOpacity="0.06"
            />
          </g>
        ))}
        <rect x="0" y="216" width="400" height="4" fill="var(--accent)" fillOpacity="0.45" />
        <rect x="0" y="232" width="400" height="2" fill="var(--canvas)" fillOpacity="0.22" />
        <rect x="0" y="250" width="400" height="3" fill="var(--accent)" fillOpacity="0.28" />
        <Grain seed={9} dark />
        <EdgeMark dark />
        <text
          x="16"
          y="270"
          fontSize="8"
          fontFamily="var(--font-mono)"
          letterSpacing="1.6"
          fill="var(--canvas)"
          fillOpacity="0.7"
        >
          23:58 · ISO 800 · F2.8 · 1/15
        </text>
      </svg>
    );
  }

  return (
    <svg
      className="scene scene--night"
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Empty Berlin platform at night: train front, converging edges, overhead signage"
    >
      <rect width="400" height="300" fill="#101010" />
      <rect x="0" y="54" width="400" height="2" fill="var(--canvas)" fillOpacity="0.3" />
      <rect x="0" y="146" width="400" height="3" fill="var(--canvas)" fillOpacity="0.4" />
      <path d="M36 300 L168 148 L232 148 L364 300 Z" fill="var(--canvas)" fillOpacity="0.05" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect
          key={`tie-${i}`}
          x={50 + i * 16}
          y={270 - i * 14}
          width={300 - i * 32}
          height="2"
          fill="var(--canvas)"
          fillOpacity="0.16"
        />
      ))}
      {/* Train head as stacked tonal planes */}
      <g fill="var(--canvas)">
        <rect x="140" y="70" width="120" height="96" fillOpacity="0.09" stroke="var(--canvas)" strokeWidth="1.5" />
        <path d="M134 70 L148 52 L252 52 L266 70 Z" fillOpacity="0.16" />
        <rect x="140" y="108" width="120" height="2" />
        <ellipse cx="168" cy="134" rx="12" ry="12" fill="var(--accent)" fillOpacity="0.9" />
        <ellipse cx="232" cy="134" rx="12" ry="12" fill="var(--accent)" fillOpacity="0.9" />
        <rect x="198" y="70" width="2" height="38" />
        <rect x="52" y="26" width="96" height="28" fillOpacity="0.1" stroke="var(--canvas)" strokeWidth="1.2" />
        <rect x="66" y="36" width="68" height="4" fill="var(--accent)" />
      </g>
      {/* Waiting figure as a soft silhouette mass */}
      <g fill="var(--canvas)">
        <ellipse cx="314" cy="198" rx="11" ry="8" fillOpacity="0.55" />
        <path
          d="M304 206 C306 220 308 248 310 268 L318 268 C320 248 322 220 324 206 Z"
          fillOpacity="0.5"
        />
        <rect x="298" y="268" width="32" height="2" fillOpacity="0.35" />
      </g>
      {[0, 1, 2].map((i) => (
        <rect
          key={`rail-${i}`}
          x={194 + i * 8}
          y="148"
          width="2"
          height="152"
          fill="var(--canvas)"
          fillOpacity="0.2"
          transform={`skewX(${(i - 1) * 8})`}
        />
      ))}
      <Grain seed={11} dark />
      <EdgeMark dark />
      <text
        x="16"
        y="270"
        fontSize="8"
        fontFamily="var(--font-mono)"
        letterSpacing="1.6"
        fill="var(--canvas)"
        fillOpacity="0.7"
      >
        01:15 · ISO 1600 · F4 · 8 SEC
      </text>
    </svg>
  );
}
