import type { ReactNode } from "react";

type ArtProps = { local: number };

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg className="ca-scene" viewBox="0 0 480 420" aria-hidden="true" focusable="false">
      <rect className="ca-frame" x="1" y="1" width="478" height="418" />
      <path className="ca-corner" d="M1 30 H30 M450 1 V30 M479 390 H450 M30 419 V390" />
      {children}
    </svg>
  );
}

/** Dry section: an upright head, a cut line and an open pair of shears. */
export function FringeArt({ local }: ArtProps) {
  const drop = (local - 0.5) * 44;

  return (
    <Frame>
      <path className="ca-head" d="M238 88 C172 88 142 142 142 206 C142 276 184 334 238 354 C292 334 334 276 334 206 C334 142 304 88 238 88 Z" />
      <path className="ca-ear" d="M332 210 q20 -6 17 16 q-5 18 -20 12" />
      <path className="ca-hair-fill" d="M145 196 C142 108 192 76 240 76 C292 76 334 116 333 192 C306 150 280 134 250 136 C210 138 176 164 145 196 Z" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path
          className="ca-strand"
          key={i}
          d={`M${160 + i * 26} ${104 + (i % 2) * 8} L${160 + i * 26} ${150 + (i % 3) * 6 - drop * 0.3}`}
        />
      ))}
      <path className="ca-guide" d="M112 160 H370 M112 154 V166 M370 154 V166" />
      <path className="ca-accent" d={`M154 160 L332 154`} style={{ transform: `translateY(${drop}px) rotate(-3deg)` }} />
      <path className="ca-shear" d={`M380 74 L312 ${150 + drop} M392 82 L326 ${158 + drop}`} />
      <circle className="ca-ring" cx="386" cy="66" r="13" />
      <circle className="ca-ring" cx="400" cy="78" r="13" />
      <path className="ca-accent" d="M72 160 H128 M72 154 V166 M128 154 V166" />
      <text className="ca-label ca-label--accent" x="20" y="146">0° / DRY</text>
      <text className="ca-label" x="356" y="372">01 / FRINGE</text>
    </Frame>
  );
}

/** Layers: internal weight removed on a diagonal, with a thinning shear. */
export function LayersArt({ local }: ArtProps) {
  const travel = (local - 0.5) * 70;

  return (
    <Frame>
      <path className="ca-head" d="M238 88 C172 88 142 142 142 206 C142 276 184 334 238 354 C292 334 334 276 334 206 C334 142 304 88 238 88 Z" />
      <path className="ca-hair-fill" d="M145 200 C140 104 194 72 242 72 C296 72 338 118 335 204 C306 164 278 146 246 150 C206 154 176 176 145 200 Z" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} style={{ transform: `translateX(${travel * (i - 2) * 0.4}px)` }}>
          <path className="ca-layer" d={`M${168 + i * 8} ${108 + i * 22} L${300 - i * 12} ${132 + i * 22}`} />
          <path className="ca-removed" d={`M${168 + i * 8} ${108 + i * 22} L${196 + i * 6} ${130 + i * 22} L${180 + i * 8} ${150 + i * 22} Z`} />
        </g>
      ))}
      <path className="ca-guide" d="M112 118 L368 320 M112 320 L368 118" />
      <text className="ca-label ca-label--accent" x="20" y="112">45° / INTERNAL</text>
      <path className="ca-shear" d={`M${330 + travel * 0.3} ${92 - travel * 0.4} L${248 + travel * 0.3} ${206 - travel * 0.4} M${352 + travel * 0.3} ${108 - travel * 0.4} L${270 + travel * 0.3} ${222 - travel * 0.4}`} />
      <circle className="ca-ring" cx="340" cy="84" r="12" />
      <circle className="ca-ring" cx="360" cy="100" r="12" />
      <path className="ca-accent" d="M96 286 H146 M96 280 V292 M146 280 V292" />
      <text className="ca-label" x="356" y="372">02 / LAYERS</text>
    </Frame>
  );
}

const views = ["FRONT", "SIDE", "BACK"] as const;

/** Mirror check: three drawn views, each crossed by the same check axis. */
export function FinishArt({ local }: ArtProps) {
  const sweep = (local - 0.5) * 96;

  return (
    <Frame>
      <path className="ca-guide" d="M24 62 H456 M24 56 V68 M456 56 V68" />
      <text className="ca-label ca-label--accent" x="24" y="50">3 VIEWS / NO PRODUCT</text>
      {views.map((view, index) => {
        const x = 24 + index * 150;
        return (
          <g key={view}>
            <rect className="ca-panel" x={x} y="84" width="134" height="238" />
            <path className="ca-head" d={`M${x + 67} 112 C${x + 30} 112 ${x + 20} 150 ${x + 20} 194 C${x + 20} 244 ${x + 44} 284 ${x + 67} 298 C${x + 90} 284 ${x + 114} 244 ${x + 114} 194 C${x + 114} 150 ${x + 104} 112 ${x + 67} 112 Z`} />
            {index === 0 && (
              <path className="ca-hair-fill" d={`M${x + 22} 184 C${x + 18} 112 ${x + 48} 92 ${x + 68} 92 C${x + 92} 92 ${x + 118} 116 ${x + 114} 186 C${x + 96} 150 ${x + 74} 142 ${x + 54} 146 C${x + 38} 150 ${x + 30} 164 ${x + 22} 184 Z`} />
            )}
            {index === 1 && (
              <>
                <path className="ca-hair-fill" d={`M${x + 22} 188 C${x + 18} 110 ${x + 48} 90 ${x + 70} 90 C${x + 96} 90 ${x + 118} 122 ${x + 114} 192 C${x + 92} 154 ${x + 52} 154 ${x + 22} 188 Z`} />
                {[0, 1, 2].map((i) => (
                  <path className="ca-layer" key={i} d={`M${x + 34 + i * 10} ${132 + i * 18} L${x + 104 - i * 8} ${148 + i * 18}`} />
                ))}
              </>
            )}
            {index === 2 && (
              <>
                <path className="ca-hair-fill" d={`M${x + 22} 190 C${x + 18} 108 ${x + 48} 88 ${x + 68} 88 C${x + 92} 88 ${x + 118} 116 ${x + 114} 190 L${x + 104} 286 L${x + 32} 286 Z`} />
                <path className="ca-accent" d={`M${x + 32} 286 H${x + 104}`} />
              </>
            )}
            <path className="ca-axis" d={`M${x + 67 + sweep * 0.18} 96 V300`} />
            <text className={`ca-view ${index <= Math.floor(local * 3) ? "is-on" : ""}`} x={x + 67} y="350" textAnchor="middle">
              {view}
            </text>
          </g>
        );
      })}
      <text className="ca-label" x="356" y="372">03 / FINISH</text>
    </Frame>
  );
}
