/** Original vector plate: the 05:30 worktable, five buckets, and the cut-to-build window. */
const buckets = [
  { x: 250, name: "RANUNCULUS", tone: "accent" },
  { x: 410, name: "HELLEBORE", tone: "paper" },
  { x: 570, name: "TULIP", tone: "ink" },
  { x: 730, name: "ASTER", tone: "outline" },
  { x: 890, name: "EUCALYPTUS", tone: "paper" },
] as const;

function MiniBloom({ x, y, tone }: { x: number; y: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`part-art__bloom part-art__bloom--${tone}`}>
      {Array.from({ length: 6 }, (_, index) => (
        <path
          key={index}
          className="part-art__petal"
          d="M 0 -3 C -6 -9, -5 -18, 0 -21 C 5 -18, 6 -9, 0 -3 Z"
          transform={`rotate(${index * 60})`}
        />
      ))}
      <circle className="part-art__core" r="4.5" />
    </g>
  );
}

export function ParticularsArt() {
  return (
    <figure className="part-art">
      <svg viewBox="0 0 1140 290" role="img" aria-label="Worktable with five buckets cut at half past five">
        {Array.from({ length: 28 }, (_, index) => (
          <line
            key={index}
            className="part-art__faint"
            x1={index * 42}
            y1="24"
            x2={index * 42}
            y2="262"
          />
        ))}

        <line className="part-art__rule" x1="0" y1="264" x2="1140" y2="264" />
        <line className="part-art__rule" x1="0" y1="270" x2="1140" y2="270" />
        <line className="part-art__rule" x1="170" y1="264" x2="170" y2="284" />
        <line className="part-art__rule" x1="970" y1="264" x2="970" y2="284" />

        <g className="part-art__clock">
          <circle className="part-art__ring" cx="86" cy="120" r="58" />
          <circle className="part-art__ring" cx="86" cy="120" r="50" />
          {Array.from({ length: 12 }, (_, index) => {
            const angle = (Math.PI * 2 * index) / 12 - Math.PI / 2;
            const inner = index % 3 === 0 ? 40 : 44;
            return (
              <line
                key={index}
                className="part-art__rule"
                x1={86 + Math.cos(angle) * inner}
                y1={120 + Math.sin(angle) * inner}
                x2={86 + Math.cos(angle) * 48}
                y2={120 + Math.sin(angle) * 48}
              />
            );
          })}
          <line className="part-art__hand" x1="86" y1="120" x2="112" y2="158" />
          <line className="part-art__hand" x1="86" y1="120" x2="86" y2="166" />
          <circle className="part-art__core" cx="86" cy="120" r="4" />
        </g>

        <line className="part-art__rule" x1="250" y1="42" x2="1000" y2="42" />
        <line className="part-art__rule" x1="250" y1="34" x2="250" y2="50" />
        <line className="part-art__rule" x1="1000" y1="34" x2="1000" y2="50" />

        {buckets.map((bucket, index) => {
          const top = 186 - (index % 2) * 10;
          return (
            <g key={bucket.name}>
              <path
                className="part-art__bucket"
                d={`M ${bucket.x} ${top} L ${bucket.x + 112} ${top} L ${bucket.x + 98} 262 L ${bucket.x + 14} 262 Z`}
              />
              <line
                className="part-art__water"
                x1={bucket.x + 8}
                y1={top + 22}
                x2={bucket.x + 104}
                y2={top + 22}
              />
              {[0, 1, 2].map((stem) => {
                const sx = bucket.x + 32 + stem * 24;
                const sy = top + 22;
                const bend = (stem - 1) * 9;
                const bloomY = sy - 62 - (stem % 2) * 14;
                return (
                  <g key={stem}>
                    <path
                      className="part-art__stem"
                      d={`M ${sx} ${sy} C ${sx + bend} ${sy - 30}, ${sx - bend} ${bloomY + 26}, ${sx} ${bloomY}`}
                    />
                    <path
                      className="part-art__leaf"
                      d={`M ${sx} ${sy - 26} C ${sx - 16} ${sy - 32}, ${sx - 20} ${sy - 44}, ${sx - 16} ${sy - 52} C ${sx - 4} ${sy - 46}, ${sx} ${sy - 36}, ${sx} ${sy - 26} Z`}
                    />
                    <MiniBloom x={sx} y={bloomY} tone={bucket.tone} />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div className="part-art__labels" aria-hidden="true">
        <span>05:30 / CUT</span>
        {buckets.map((bucket, index) => (
          <span key={bucket.name}>
            {String(index + 1).padStart(2, "0")} / {bucket.name}
          </span>
        ))}
      </div>
      <figcaption>Fig. 05 — The morning table. Cut at 05:30, built by 07:00, out by 09:00.</figcaption>
    </figure>
  );
}
