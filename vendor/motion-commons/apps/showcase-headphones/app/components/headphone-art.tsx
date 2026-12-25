/** Product illustration — filled cup, hinge, cushion, headband. No stock outline. */

export function HeadphoneHeroArt() {
  return (
    <svg
      className="hp-svg"
      viewBox="0 0 360 360"
      role="img"
      aria-label="AURAL 9 closed-back headphone"
    >
      <defs>
        <clipPath id="cup-left">
          <rect x="28" y="168" width="86" height="118" rx="18" />
        </clipPath>
        <clipPath id="cup-right">
          <rect x="246" y="168" width="86" height="118" rx="18" />
        </clipPath>
      </defs>

      {/* Headband outer + inner rail */}
      <path
        className="hp-svg__band"
        d="M 72 168 C 72 58, 288 58, 288 168"
        fill="none"
        strokeWidth="22"
        strokeLinecap="round"
      />
      <path
        className="hp-svg__band-inner"
        d="M 86 168 C 86 78, 274 78, 274 168"
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <rect className="hp-svg__crown" x="148" y="46" width="64" height="14" rx="3" />
      <rect className="hp-svg__crown-mark" x="166" y="50" width="28" height="6" rx="1" />

      {/* Left yoke / hinge */}
      <path className="hp-svg__yoke" d="M 72 168 L 72 198 L 58 214" fill="none" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="hp-svg__pivot" cx="58" cy="214" r="9" />
      <circle className="hp-svg__pivot-core" cx="58" cy="214" r="3.5" />

      {/* Right yoke / hinge */}
      <path className="hp-svg__yoke" d="M 288 168 L 288 198 L 302 214" fill="none" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <circle className="hp-svg__pivot" cx="302" cy="214" r="9" />
      <circle className="hp-svg__pivot-core" cx="302" cy="214" r="3.5" />

      {/* Left cup shell */}
      <rect className="hp-svg__cup" x="28" y="168" width="86" height="118" rx="18" />
      <rect className="hp-svg__cup-face" x="38" y="180" width="66" height="94" rx="14" />
      <g clipPath="url(#cup-left)">
        <ellipse className="hp-svg__driver" cx="71" cy="228" rx="22" ry="22" />
        <ellipse className="hp-svg__driver-ring" cx="71" cy="228" rx="14" ry="14" />
        <circle className="hp-svg__dome" cx="71" cy="228" r="5" />
      </g>
      {/* Left cushion */}
      <path
        className="hp-svg__pad"
        d="M 52 188 C 42 188, 36 198, 36 214 C 36 248, 44 268, 71 268 C 98 268, 106 248, 106 214 C 106 198, 100 188, 90 188 C 82 200, 60 200, 52 188 Z"
      />
      <path
        className="hp-svg__pad-edge"
        d="M 48 204 C 48 244, 56 256, 71 256 C 86 256, 94 244, 94 204"
        fill="none"
        strokeWidth="3"
      />

      {/* Right cup shell */}
      <rect className="hp-svg__cup" x="246" y="168" width="86" height="118" rx="18" />
      <rect className="hp-svg__cup-face" x="256" y="180" width="66" height="94" rx="14" />
      <g clipPath="url(#cup-right)">
        <ellipse className="hp-svg__driver" cx="289" cy="228" rx="22" ry="22" />
        <ellipse className="hp-svg__driver-ring" cx="289" cy="228" rx="14" ry="14" />
        <circle className="hp-svg__dome" cx="289" cy="228" r="5" />
      </g>
      <path
        className="hp-svg__pad"
        d="M 270 188 C 260 188, 254 198, 254 214 C 254 248, 262 268, 289 268 C 316 268, 324 248, 324 214 C 324 198, 318 188, 308 188 C 300 200, 278 200, 270 188 Z"
      />
      <path
        className="hp-svg__pad-edge"
        d="M 266 204 C 266 244, 274 256, 289 256 C 304 256, 312 244, 312 204"
        fill="none"
        strokeWidth="3"
      />

      {/* Cable stub */}
      <path className="hp-svg__cable" d="M 71 286 C 71 310, 90 318, 110 318" fill="none" strokeWidth="4" strokeLinecap="round" />
      <circle className="hp-svg__jack" cx="114" cy="318" r="5" />

      <text className="hp-svg__stamp" x="180" y="340" textAnchor="middle">
        FIG. 09 — CLOSED BACK / 250 G
      </text>
    </svg>
  );
}

export function ChamberLayerArt({ layer }: { layer: 0 | 1 | 2 }) {
  if (layer === 0) {
    return (
      <svg className="layer-svg" viewBox="0 0 280 180" aria-hidden="true">
        <rect className="layer-svg__frame" x="6" y="10" width="268" height="160" rx="6" />
        <path className="layer-svg__shell" d="M 28 34 H 252 V 146 H 28 Z" />
        <path className="layer-svg__shell-thick" d="M 28 34 H 252 V 52 H 46 V 128 H 252 V 146 H 28 Z" />
        <line className="layer-svg__rule" x1="28" y1="90" x2="252" y2="90" />
        <text className="layer-svg__label" x="54" y="78">1.2 mm ALUMINIUM</text>
        <text className="layer-svg__label" x="54" y="112">ONE SEAM · NO BRACE</text>
      </svg>
    );
  }

  if (layer === 1) {
    return (
      <svg className="layer-svg" viewBox="0 0 280 180" aria-hidden="true">
        <rect className="layer-svg__frame" x="6" y="10" width="268" height="160" rx="6" />
        <ellipse className="layer-svg__chamber" cx="140" cy="90" rx="92" ry="56" />
        <ellipse className="layer-svg__chamber-inner" cx="140" cy="90" rx="60" ry="34" />
        <circle className="layer-svg__driver-dot" cx="140" cy="90" r="18" />
        <circle className="layer-svg__driver-core" cx="140" cy="90" r="7" />
        <text className="layer-svg__label" x="20" y="36">SEALED REAR</text>
        <text className="layer-svg__label" x="140" y="158" textAnchor="middle">DECAY 14 ms @ 1 kHz</text>
      </svg>
    );
  }

  return (
    <svg className="layer-svg" viewBox="0 0 280 180" aria-hidden="true">
      <rect className="layer-svg__frame" x="6" y="10" width="268" height="160" rx="6" />
      <path
        className="layer-svg__pad-body"
        d="M 62 40 C 36 40, 22 62, 22 88 C 22 128, 50 152, 140 152 C 230 152, 258 128, 258 88 C 258 62, 244 40, 218 40 C 194 70, 86 70, 62 40 Z"
      />
      <path
        className="layer-svg__pad-hole"
        d="M 88 72 C 88 118, 110 128, 140 128 C 170 128, 192 118, 192 72 C 172 88, 108 88, 88 72 Z"
      />
      <text className="layer-svg__label" x="20" y="36">18 mm FOAM</text>
      <text className="layer-svg__label" x="150" y="36">FLAT LEATHER FACE</text>
    </svg>
  );
}
