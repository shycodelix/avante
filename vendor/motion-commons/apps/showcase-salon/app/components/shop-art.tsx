/** A measured tool plate: shears, comb and section line. */
export function ToolPlate() {
  return (
    <svg className="tool-plate" viewBox="0 0 320 220" aria-hidden="true" focusable="false">
      <rect className="tp-frame" x="1" y="1" width="318" height="218" />
      <path className="tp-guide" d="M16 188 H304 M16 182 V194 M304 182 V194" />
      <text className="tp-label" x="16" y="176">TOOLS / ONE STANDARD</text>

      <path className="tp-steel" d="M96 28 L212 128 M104 22 L220 122" />
      <circle className="tp-ring" cx="86" cy="22" r="17" />
      <circle className="tp-ring" cx="76" cy="44" r="17" />
      <circle className="tp-pivot" cx="158" cy="83" r="5" />
      <path className="tp-accent" d="M212 128 L232 146 M220 122 L240 138" />

      <path className="tp-comb" d="M44 134 H146 V150 H44 Z" />
      {Array.from({ length: 14 }, (_, i) => (
        <path className="tp-tooth" key={i} d={`M${48 + i * 7} 150 V${182 - (i % 3) * 4}`} />
      ))}
      <path className="tp-accent" d="M146 134 H160 V150 H146 Z" />
      <text className="tp-label tp-label--accent" x="244" y="72">45 MIN</text>
      <text className="tp-label" x="244" y="92">1 CHAIR</text>
    </svg>
  );
}

/** Full hero figure: seated client, stylist shears, mirror axis and cut line. */
export function HeroFigure() {
  return (
    <svg
      className="hero-figure"
      viewBox="0 0 480 560"
      role="img"
      aria-label="Drawn figure in the chair with shears, fringe guide and mirror axis"
    >
      <rect className="hf-frame" x="1" y="1" width="478" height="558" />
      <path className="hf-guide" d="M36 520 H444 M36 514 V526 M444 514 V526" />
      <text className="hf-label hf-label--accent" x="36" y="48">
        FIG. 01 / THE CHAIR
      </text>
      <text className="hf-label" x="36" y="70">
        45 MIN · ONE STYLIST
      </text>

      {/* Mirror wall ticks */}
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} className="hf-tile" d={`M${60 + i * 42} 90 V470`} />
      ))}

      {/* Chair */}
      <path className="hf-chair" d="M156 470 H324 L312 448 H168 Z" />
      <path className="hf-chair" d="M210 448 H270 V412 H210 Z" />
      <path className="hf-chair" d="M184 412 H296 L308 250 H196 Z" />
      <path className="hf-chair" d="M196 250 H308 L294 228 H210 Z" />
      <path className="hf-accent" d="M210 280 H294 M210 320 H294 M210 360 H294" />
      <circle className="hf-ring" cx="240" cy="460" r="8" />

      {/* Head + crop silhouette */}
      <path
        className="hf-face"
        d="M240 148 C188 148 168 198 172 248 C176 298 204 348 240 368 C276 348 304 298 308 248 C312 198 292 148 240 148 Z"
      />
      <path
        className="hf-hair"
        d="M174 250 C168 168 200 128 240 128 C284 128 314 170 308 250 L300 198 H180 Z"
      />
      <path className="hf-fringe" d="M176 198 H304 V236 Q240 248 176 236 Z" />
      <path className="hf-accent" d="M176 236 H304" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path
          className="hf-strand"
          key={i}
          d={`M${186 + i * 18} 140 Q${182 + i * 18} 170 ${184 + i * 18} 198`}
        />
      ))}

      {/* Shears in hand */}
      <path className="hf-steel" d="M340 168 L420 248 M352 158 L432 238" />
      <circle className="hf-ring" cx="332" cy="156" r="14" />
      <circle className="hf-ring" cx="320" cy="176" r="14" />
      <circle className="hf-pivot" cx="380" cy="206" r="4" />
      <path className="hf-accent" d="M420 248 L444 268 M432 238 L456 256" />

      {/* Cut guide */}
      <path className="hf-guide" d="M120 236 H360 M120 230 V242 M360 230 V242" />
      <text className="hf-label" x="120" y="222">
        DRY SECTION / 0°
      </text>
      <text className="hf-label hf-label--accent" x="300" y="500">
        UNIT 11
      </text>
    </svg>
  );
}

/** The cutting chair, hydraulic column and tiled wall behind it. */
export function ChairPlate() {
  return (
    <svg className="chair-plate" viewBox="0 0 900 300" aria-hidden="true" focusable="false">
      <rect className="ch-frame" x="1" y="1" width="898" height="298" />
      <g className="ch-tiles">
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${40 + i * 52} 20 V278`} />
        ))}
        {[70, 130, 190, 250].map((y) => (
          <path key={y} d={`M20 ${y} H880`} />
        ))}
      </g>
      <path className="ch-guide" d="M60 268 H840 M60 262 V274 M840 262 V274" />
      <text className="ch-label ch-label--accent" x="60" y="46">UNIT 11 / THE CHAIR</text>

      <path className="ch-chair" d="M360 268 H520 L506 248 H374 Z" />
      <path className="ch-chair" d="M420 248 H466 V218 H420 Z" />
      <path className="ch-chair" d="M392 218 H500 L512 96 H404 Z" />
      <path className="ch-chair" d="M404 96 H512 L500 78 H416 Z" />
      <path className="ch-chair" d="M500 128 H556 L570 146 H500 Z" />
      <path className="ch-chair" d="M374 248 H344 V226 H374 Z" />
      <path className="ch-accent" d="M404 128 H512 M404 168 H512 M404 208 H512" />
      <path className="ch-accent" d="M432 96 V78 M484 96 V78" />
      <circle className="ch-ring" cx="449" cy="258" r="7" />
      <path className="ch-guide" d="M330 118 H388 M330 112 V124" />
      <text className="ch-label" x="236" y="106">BACKREST</text>
      <path className="ch-guide" d="M570 146 H636 M630 140 V152" />
      <text className="ch-label" x="644" y="150">FOOTREST</text>
      <text className="ch-label" x="700" y="252">45 MIN / 1 STYLIST</text>
    </svg>
  );
}
