/**
 * Original vector artwork: a measured section through a retained brick hall.
 * Every line is hand-drawn SVG geometry — no images, gradients or borrowed art.
 */
export function HeroPlate() {
  const mortar = Array.from({ length: 14 }, (_, i) => 128 + i * 14);
  const groundHatch = Array.from({ length: 38 }, (_, i) => 108 + i * 13);
  const gridX = Array.from({ length: 12 }, (_, i) => 48 + i * 46);
  const gridY = Array.from({ length: 8 }, (_, i) => 48 + i * 46);

  return (
    <svg
      className="hero-plate__svg"
      viewBox="0 0 600 420"
      role="img"
      aria-label="Measured section drawing of a brick hall with retained walls and new roof lights"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0" y="0" width="600" height="420" fill="var(--ink)" />

      {/* sheet grid */}
      <g stroke="var(--concrete)" strokeWidth="0.6" opacity="0.12">
        {gridX.map((x) => (
          <path key={`gx${x}`} d={`M${x} 1V419`} />
        ))}
        {gridY.map((y) => (
          <path key={`gy${y}`} d={`M1 ${y}H599`} />
        ))}
      </g>

      {/* sheet frame + registration corners */}
      <rect x="1" y="1" width="598" height="418" fill="none" stroke="var(--concrete)" strokeWidth="1.2" />
      <g stroke="var(--amber)" strokeWidth="1.4">
        <path d="M1 18V1H18" />
        <path d="M582 1H599V18" />
        <path d="M599 402V419H582" />
        <path d="M18 419H1V402" />
      </g>

      {/* ground datum + hatch */}
      <path d="M70 330H530" stroke="var(--concrete)" strokeWidth="1.4" />
      <g stroke="var(--concrete)" strokeWidth="0.8" opacity="0.42">
        {groundHatch.map((x) => (
          <path key={`h${x}`} d={`M${x} 330l-9 9`} />
        ))}
      </g>

      {/* retained brick walls */}
      <g>
        <rect x="120" y="122" width="24" height="208" fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="1.4" />
        <rect x="456" y="122" width="24" height="208" fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="1.4" />
        <g stroke="var(--concrete)" strokeWidth="0.7" opacity="0.5">
          {mortar.map((y) => (
            <g key={`m${y}`}>
              <path d={`M120 ${y}H144`} />
              <path d={`M456 ${y}H480`} />
            </g>
          ))}
        </g>
      </g>

      {/* pitched roof with new roof lights */}
      <path d="M110 122L300 68L490 122" fill="none" stroke="var(--concrete)" strokeWidth="1.6" />
      <path d="M118 118L300 66L482 118" fill="none" stroke="var(--concrete)" strokeWidth="0.7" opacity="0.55" />
      <g stroke="var(--amber)" strokeWidth="1.3" fill="none">
        <path d="M222 94l30 -9l14 16l-30 9z" />
        <path d="M334 85l30 9l-14 16l-30 -9z" />
        <path d="M237 89l14 16" />
        <path d="M349 94l-14 16" />
      </g>

      {/* retained floor slab + new inset volume */}
      <path d="M144 296H456V304H144Z" fill="var(--ink-2)" stroke="var(--concrete)" strokeWidth="1.2" />
      <path d="M186 304V330" stroke="var(--concrete)" strokeWidth="0.9" opacity="0.6" />
      <path d="M414 304V330" stroke="var(--concrete)" strokeWidth="0.9" opacity="0.6" />

      {/* door opening */}
      <path d="M214 304V246a24 24 0 0 1 48 0v58" fill="none" stroke="var(--amber)" strokeWidth="1.4" />
      <path d="M224 304V248a14 14 0 0 1 28 0v56" fill="none" stroke="var(--concrete)" strokeWidth="0.8" opacity="0.6" />

      {/* dimension line, horizontal */}
      <g stroke="var(--concrete)" strokeWidth="0.9">
        <path d="M120 44V54M480 44V54M120 49H480" />
        <path d="M120 49l8 -3v6zM480 49l-8 -3v6z" fill="var(--concrete)" />
      </g>
      <text x="300" y="42" textAnchor="middle" fill="var(--amber)" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="1.2">
        18.40 M
      </text>

      {/* dimension line, vertical */}
      <g stroke="var(--concrete)" strokeWidth="0.9">
        <path d="M88 122H98M88 330H98M93 122V330" />
        <path d="M93 122l-3 8h6zM93 330l-3 -8h6z" fill="var(--concrete)" />
      </g>
      <text x="84" y="232" textAnchor="middle" fill="var(--amber)" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="1" transform="rotate(-90 84 232)">
        +7.80
      </text>

      {/* scale bar */}
      <g transform="translate(430 372)">
        <path d="M0 0H120" stroke="var(--concrete)" strokeWidth="1" />
        {[0, 24, 48, 72, 96, 120].map((x, i) => (
          <rect
            key={`s${x}`}
            x={x}
            y="-5"
            width="24"
            height="10"
            fill={i % 2 === 0 ? "var(--concrete)" : "none"}
            stroke="var(--concrete)"
            strokeWidth="0.9"
          />
        ))}
        <text x="0" y="22" fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" opacity="0.8">0</text>
        <text x="108" y="22" fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" opacity="0.8">4 M</text>
      </g>

      {/* labels */}
      <g fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="0.8" opacity="0.85">
        <text x="30" y="110">SECTION AA</text>
        <text x="30" y="352">EXISTING BRICK / 1912</text>
        <text x="300" y="58" textAnchor="middle">RETAINED FABRIC</text>
        <text x="472" y="290">NEW INSERT</text>
      </g>
      <g fill="var(--amber)" fontSize="11" fontFamily="var(--font-mono)" letterSpacing="0.8">
        <text x="292" y="80">NEW ROOF LIGHT</text>
        <text x="150" y="320">±0.00</text>
      </g>

      {/* north mark */}
      <g transform="translate(552 44)" stroke="var(--concrete)" strokeWidth="1" fill="none">
        <circle r="13" opacity="0.7" />
        <path d="M0 -9L4 6L0 2L-4 6Z" fill="var(--amber)" stroke="none" />
        <text x="0" y="-17" textAnchor="middle" fill="var(--concrete)" fontSize="11" fontFamily="var(--font-mono)" stroke="none">N</text>
      </g>
    </svg>
  );
}
