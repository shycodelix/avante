import type { ShowcaseEntry } from "./showcase-data";

type Palette = { accent: string; fg: string; bg: string };

/**
 * Unique hero crop per showcase — recognisable product/motif art keyed by
 * the site's own slug. No shared house/bottle pictograms across cards.
 */
function SiteArt({ slug, p }: { slug: string; p: Palette }) {
  const { accent, fg, bg } = p;

  switch (slug) {
    case "marketing": // FIELDWORK — brand compass
      return (
        <g>
          <circle cx="200" cy="150" r="108" fill="none" stroke={fg} strokeWidth="10" />
          <circle cx="200" cy="150" r="72" fill="none" stroke={accent} strokeWidth="3" />
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M200 42 L200 68" stroke={i % 2 ? accent : fg} strokeWidth={i % 2 ? 4 : 6} transform={`rotate(${i * 45} 200 150)`} />
          ))}
          <path d="M200 150 L200 58 L214 150 Z" fill={accent} />
          <path d="M200 150 L200 242 L186 150 Z" fill={fg} opacity="0.85" />
          <circle cx="200" cy="150" r="12" fill={bg} stroke={fg} strokeWidth="3" />
        </g>
      );
    case "pen": // NIB — fountain pen
      return (
        <g>
          <path d="M200 18 L248 70 L200 290 L152 70 Z" fill={accent} />
          <path d="M200 290 L200 110" stroke={bg} strokeWidth="3" />
          <ellipse cx="200" cy="96" rx="18" ry="14" fill={bg} />
          <path d="M168 54 L232 54" stroke={fg} strokeWidth="4" />
          <rect x="176" y="290" width="48" height="22" fill={fg} />
          <path d="M140 200 L260 200 M150 230 L250 230" stroke={bg} strokeWidth="2" opacity="0.55" />
        </g>
      );
    case "clothing": // FORM & SEAM — pattern marker
      return (
        <g>
          <path d="M110 40 L200 20 L290 40 L270 280 L130 280 Z" fill="none" stroke={fg} strokeWidth="3" />
          <path d="M150 80 L250 80 L240 220 L160 220 Z" fill={accent} opacity="0.9" />
          <path d="M170 120 L230 120 M180 160 L220 160 M175 200 L225 200" stroke={bg} strokeWidth="2" />
          {[[120, 60], [280, 60], [130, 260], [270, 260]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill={accent} />
          ))}
          <path d="M200 20 L200 280" stroke={fg} strokeWidth="1.5" strokeDasharray="6 6" opacity="0.5" />
        </g>
      );
    case "stickers": // PACK OF TEN — die-cut stickers
      return (
        <g>
          <circle cx="120" cy="100" r="52" fill={accent} />
          <rect x="190" y="55" width="96" height="96" rx="18" fill={fg} opacity="0.9" />
          <path d="M90 190 L170 170 L190 250 L110 270 Z" fill={accent} opacity="0.75" />
          <ellipse cx="270" cy="220" rx="70" ry="48" fill={fg} opacity="0.55" />
          <text x="100" y="108" fill={bg} style={{ fontFamily: "var(--font-display), sans-serif" }} fontSize="28" fontWeight="700">01</text>
          <text x="212" y="115" fill={bg} style={{ fontFamily: "var(--font-display), sans-serif" }} fontSize="28" fontWeight="700">02</text>
        </g>
      );
    case "architecture": // AXIS — building section
      return (
        <g>
          <path d="M40 250 L360 250" stroke={fg} strokeWidth="2" />
          <rect x="70" y="90" width="28" height="160" fill={fg} opacity="0.85" />
          <rect x="302" y="90" width="28" height="160" fill={fg} opacity="0.85" />
          <path d="M98 110 H302" stroke={fg} strokeWidth="3" />
          <path d="M120 110 V250 M160 110 V250 M200 110 V250 M240 110 V250 M280 110 V250" stroke={fg} strokeWidth="1.5" opacity="0.45" />
          <rect x="150" y="140" width="100" height="70" fill={accent} />
          <path d="M70 90 L200 40 L330 90" fill="none" stroke={accent} strokeWidth="4" />
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d={`M${80 + i * 24} 250 l-8 12`} stroke={fg} strokeWidth="1" opacity="0.4" />
          ))}
        </g>
      );
    case "coffee": // SLOW BURN — roast curve + bean
      return (
        <g>
          <path d="M40 240 H360" stroke={fg} strokeWidth="2" opacity="0.5" />
          <path d="M50 220 C120 210 140 80 220 70 C300 60 320 150 350 160" fill="none" stroke={accent} strokeWidth="6" />
          <ellipse cx="200" cy="200" rx="70" ry="48" fill={fg} />
          <path d="M200 160 Q220 200 200 240 Q180 200 200 160" fill="none" stroke={bg} strokeWidth="3" />
          <circle cx="220" cy="70" r="8" fill={accent} />
        </g>
      );
    case "sneaker": // GROUNDWORK — sneaker side
      return (
        <g>
          <path d="M40 190 C80 150 140 140 200 155 C280 175 330 160 360 150 L350 210 C300 230 200 240 90 220 Z" fill={fg} />
          <path d="M70 185 C120 170 180 175 240 190" fill="none" stroke={accent} strokeWidth="5" />
          <path d="M100 210 H300" stroke={bg} strokeWidth="4" />
          <rect x="60" y="120" width="70" height="50" fill={accent} />
          <path d="M60 145 H130 M75 120 V170" stroke={bg} strokeWidth="2" />
        </g>
      );
    case "festival": // FREQUENCY — EQ bars
      return (
        <g>
          {Array.from({ length: 14 }, (_, i) => {
            const h = 40 + Math.abs(Math.sin(i * 0.9 + 0.3)) * 170;
            return (
              <rect
                key={i}
                x={36 + i * 24}
                y={250 - h}
                width="14"
                height={h}
                fill={i % 3 === 0 ? accent : fg}
                opacity={i % 3 === 0 ? 1 : 0.8}
              />
            );
          })}
          <path d="M30 250 H370" stroke={fg} strokeWidth="2" />
        </g>
      );
    case "realestate": // PLAN — site plan (not a generic house)
      return (
        <g>
          <rect x="50" y="40" width="300" height="220" fill="none" stroke={fg} strokeWidth="3" />
          <path d="M50 120 H350 M180 40 V260 M260 120 V260" stroke={fg} strokeWidth="2" />
          <rect x="70" y="55" width="90" height="50" fill={accent} />
          <rect x="200" y="150" width="60" height="80" fill={fg} opacity="0.25" />
          <circle cx="300" cy="80" r="22" fill="none" stroke={accent} strokeWidth="3" />
          <path d="M70 200 L110 200 L110 230" fill="none" stroke={accent} strokeWidth="4" />
        </g>
      );
    case "restaurant": // TABLE NINE — plate + cutlery
      return (
        <g>
          <circle cx="200" cy="150" r="110" fill="none" stroke={fg} strokeWidth="8" />
          <circle cx="200" cy="150" r="78" fill={accent} opacity="0.9" />
          <circle cx="200" cy="150" r="36" fill={bg} opacity="0.35" />
          <path d="M40 80 L55 220 M48 80 L48 220" stroke={fg} strokeWidth="4" />
          <path d="M350 90 Q370 150 350 210" fill="none" stroke={fg} strokeWidth="5" />
          <path d="M335 150 H365" stroke={fg} strokeWidth="3" />
        </g>
      );
    case "perfume": // NOIR — flacon + scent pyramid tiers (not a bottle twin of DISTIL)
      return (
        <g>
          <path d="M110 250 L200 70 L290 250 Z" fill="none" stroke={fg} strokeWidth="3" />
          <path d="M140 210 H260" stroke={accent} strokeWidth="8" />
          <path d="M155 170 H245" stroke={accent} strokeWidth="8" />
          <path d="M170 130 H230" stroke={accent} strokeWidth="8" />
          <rect x="186" y="48" width="28" height="22" fill={fg} />
          <circle cx="200" cy="40" r="8" fill={accent} />
          <path d="M200 70 V48" stroke={fg} strokeWidth="3" />
          <path d="M90 260 H310" stroke={fg} strokeWidth="2" opacity="0.45" />
        </g>
      );
    case "skincare": // SKIN — jar + dropper
      return (
        <g>
          <rect x="120" y="100" width="160" height="140" rx="12" fill={fg} opacity="0.9" />
          <rect x="130" y="70" width="140" height="36" fill={accent} />
          <ellipse cx="200" cy="100" rx="80" ry="14" fill={bg} opacity="0.2" />
          <path d="M300 40 V110" stroke={fg} strokeWidth="4" />
          <circle cx="300" cy="128" r="16" fill={accent} />
          <path d="M150 160 H250 M160 190 H240" stroke={bg} strokeWidth="3" opacity="0.5" />
        </g>
      );
    case "fintech": // LEDGER — columns
      return (
        <g>
          {Array.from({ length: 5 }, (_, row) =>
            Array.from({ length: 4 }, (_, col) => (
              <rect
                key={`${row}-${col}`}
                x={50 + col * 80}
                y={40 + row * 42}
                width="70"
                height="32"
                fill={row === 2 && col === 1 ? accent : fg}
                opacity={row === 2 && col === 1 ? 1 : 0.12 + ((row + col) % 3) * 0.08}
              />
            )),
          )}
          <path d="M40 36 H360 M40 260 H360" stroke={fg} strokeWidth="2" />
        </g>
      );
    case "travel": // NORTH SOUTH — route pins
      return (
        <g>
          {Array.from({ length: 6 }, (_, y) =>
            Array.from({ length: 10 }, (_, x) => (
              <circle key={`${x}-${y}`} cx={40 + x * 36} cy={50 + y * 36} r="1.5" fill={fg} opacity="0.28" />
            )),
          )}
          <path d="M50 220 L120 140 L190 180 L280 70 L350 120" fill="none" stroke={accent} strokeWidth="8" strokeLinejoin="round" />
          {[[120, 140], [190, 180], [280, 70]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="12" fill={bg} stroke={fg} strokeWidth="3" />
              <circle cx={x} cy={y} r="4" fill={accent} />
            </g>
          ))}
        </g>
      );
    case "eyewear": // FRAME — glasses
      return (
        <g>
          <circle cx="130" cy="150" r="70" fill="none" stroke={fg} strokeWidth="10" />
          <circle cx="270" cy="150" r="70" fill="none" stroke={fg} strokeWidth="10" />
          <path d="M200 150 H200" stroke={fg} strokeWidth="8" />
          <path d="M160 150 H240" stroke={accent} strokeWidth="8" />
          <path d="M60 140 L30 120 M340 140 L370 120" stroke={fg} strokeWidth="8" />
          <circle cx="130" cy="150" r="28" fill={accent} opacity="0.35" />
        </g>
      );
    case "headphones": // AURAL — cans
      return (
        <g>
          <path d="M90 160 Q90 50 200 40 Q310 50 310 160" fill="none" stroke={fg} strokeWidth="14" />
          <rect x="55" y="150" width="55" height="90" rx="16" fill={accent} />
          <rect x="290" y="150" width="55" height="90" rx="16" fill={accent} />
          <rect x="68" y="165" width="30" height="60" rx="8" fill={bg} opacity="0.35" />
          <rect x="302" y="165" width="30" height="60" rx="8" fill={bg} opacity="0.35" />
          <path d="M200 40 V70" stroke={fg} strokeWidth="6" />
        </g>
      );
    case "furniture": // JOIN — chair / tenon
      return (
        <g>
          <path d="M100 120 H300 V160 H100 Z" fill={fg} />
          <path d="M120 160 V260 M280 160 V260" stroke={fg} strokeWidth="10" />
          <path d="M100 120 L100 70 H180" fill="none" stroke={accent} strokeWidth="10" />
          <rect x="170" y="175" width="60" height="28" fill={accent} />
          <path d="M80 260 H320" stroke={fg} strokeWidth="2" opacity="0.4" />
        </g>
      );
    case "skate": // CURB — deck
      return (
        <g>
          <path d="M40 160 Q80 110 200 120 Q320 130 360 100 L350 180 Q280 210 200 200 Q100 190 50 220 Z" fill={fg} />
          <circle cx="120" cy="200" r="28" fill="none" stroke={accent} strokeWidth="8" />
          <circle cx="280" cy="190" r="28" fill="none" stroke={accent} strokeWidth="8" />
          <path d="M150 140 H250" stroke={accent} strokeWidth="6" />
          <rect x="185" y="125" width="30" height="40" fill={bg} opacity="0.3" />
        </g>
      );
    case "watch": // MERIDIAN — movement
      return (
        <g>
          <circle cx="200" cy="150" r="118" fill="none" stroke={fg} strokeWidth="12" />
          <circle cx="200" cy="150" r="90" fill="none" stroke={accent} strokeWidth="3" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M200 48 L200 62" stroke={i % 3 ? fg : accent} strokeWidth={i % 3 ? 3 : 5} transform={`rotate(${i * 30} 200 150)`} />
          ))}
          <path d="M200 150 L200 70" stroke={fg} strokeWidth="5" />
          <path d="M200 150 L260 170" stroke={accent} strokeWidth="4" />
          <circle cx="200" cy="150" r="10" fill={accent} />
        </g>
      );
    case "car": // VOLT — EV silhouette
      return (
        <g>
          <path d="M40 180 L90 180 L120 120 H260 L310 180 H360 V210 H40 Z" fill={fg} />
          <path d="M130 120 L150 160 H250 L270 120" fill={bg} opacity="0.25" />
          <circle cx="110" cy="210" r="32" fill={bg} stroke={accent} strokeWidth="8" />
          <circle cx="300" cy="210" r="32" fill={bg} stroke={accent} strokeWidth="8" />
          <rect x="200" y="145" width="40" height="18" fill={accent} />
        </g>
      );
    case "bakery": // CRUMB — loaf
      return (
        <g>
          <path d="M70 180 Q70 90 200 70 Q330 90 330 180 Q330 240 200 250 Q70 240 70 180 Z" fill={accent} />
          <path d="M110 120 Q140 100 170 120 M190 105 Q220 85 250 110 M260 120 Q290 105 310 130" fill="none" stroke={bg} strokeWidth="4" />
          <path d="M90 200 H310" stroke={bg} strokeWidth="2" opacity="0.4" />
        </g>
      );
    case "jewelry": // AUREL — ring
      return (
        <g>
          <ellipse cx="200" cy="180" rx="100" ry="36" fill="none" stroke={fg} strokeWidth="14" />
          <ellipse cx="200" cy="180" rx="70" ry="22" fill="none" stroke={bg} strokeWidth="4" opacity="0.4" />
          <path d="M170 70 L200 20 L230 70 L215 110 L185 110 Z" fill={accent} />
          <path d="M185 110 L200 150 L215 110" fill={fg} opacity="0.85" />
        </g>
      );
    case "gaming": // PIXEL FORGE — controller
      return (
        <g>
          <path d="M80 120 H320 Q360 120 360 170 V200 Q360 240 300 240 H100 Q40 240 40 190 V170 Q40 120 80 120 Z" fill={fg} />
          <circle cx="120" cy="175" r="28" fill={accent} />
          <path d="M108 175 H132 M120 163 V187" stroke={bg} strokeWidth="4" />
          <circle cx="270" cy="160" r="10" fill={accent} />
          <circle cx="295" cy="180" r="10" fill={accent} />
          <circle cx="245" cy="180" r="10" fill={bg} opacity="0.4" />
          <circle cx="270" cy="200" r="10" fill={bg} opacity="0.4" />
        </g>
      );
    case "photography": // STILL HERE — viewfinder
      return (
        <g>
          {["M40 70 L40 40 L80 40", "M320 40 L360 40 L360 70", "M360 230 L360 260 L320 260", "M80 260 L40 260 L40 230"].map((d) => (
            <path key={d} d={d} fill="none" stroke={fg} strokeWidth="7" />
          ))}
          <circle cx="200" cy="150" r="70" fill="none" stroke={accent} strokeWidth="6" />
          <circle cx="200" cy="150" r="24" fill={accent} />
          <rect x="150" y="100" width="100" height="100" fill="none" stroke={fg} strokeWidth="2" opacity="0.35" />
        </g>
      );
    case "record": // SIDE A — vinyl
      return (
        <g>
          <circle cx="200" cy="150" r="120" fill={fg} />
          <circle cx="200" cy="150" r="100" fill="none" stroke={bg} strokeWidth="1" opacity="0.3" />
          <circle cx="200" cy="150" r="70" fill="none" stroke={bg} strokeWidth="1" opacity="0.3" />
          <circle cx="200" cy="150" r="36" fill={accent} />
          <circle cx="200" cy="150" r="10" fill={bg} />
          <path d="M200 30 L200 54" stroke={accent} strokeWidth="4" />
        </g>
      );
    case "fitness": // REP — weight plate
      return (
        <g>
          <circle cx="200" cy="150" r="110" fill={fg} />
          <circle cx="200" cy="150" r="70" fill={bg} />
          <circle cx="200" cy="150" r="28" fill={accent} />
          <path d="M90 150 H140 M260 150 H310" stroke={accent} strokeWidth="14" />
          <path d="M200 80 V120 M200 180 V220" stroke={fg} strokeWidth="6" opacity="0.4" />
        </g>
      );
    case "designstudio": // GRID — modules
      return (
        <g>
          {Array.from({ length: 3 }, (_, row) =>
            Array.from({ length: 4 }, (_, col) => (
              <rect
                key={`${row}-${col}`}
                x={48 + col * 80}
                y={40 + row * 80}
                width="64"
                height="64"
                fill={row === 1 && col === 2 ? accent : "none"}
                stroke={fg}
                strokeWidth="3"
              />
            )),
          )}
        </g>
      );
    case "magazine": // SECTION — spread
      return (
        <g>
          <rect x="40" y="40" width="150" height="220" fill={fg} opacity="0.9" />
          <rect x="210" y="40" width="150" height="220" fill={fg} opacity="0.55" />
          <rect x="55" y="60" width="120" height="16" fill={accent} />
          <path d="M55 100 H175 M55 120 H160 M55 140 H170" stroke={bg} strokeWidth="3" opacity="0.5" />
          <rect x="225" y="70" width="120" height="80" fill={accent} opacity="0.85" />
          <path d="M225 180 H345 M225 200 H320" stroke={bg} strokeWidth="3" opacity="0.45" />
        </g>
      );
    case "florist": // STEM — bloom
      return (
        <g>
          <path d="M200 280 C190 200 210 140 200 80" fill="none" stroke={fg} strokeWidth="6" />
          <path d="M200 160 C150 140 140 90 200 70 C260 90 250 140 200 160 Z" fill={accent} />
          <path d="M200 160 C170 180 160 220 200 210 C240 220 230 180 200 160 Z" fill={fg} opacity="0.7" />
          <path d="M200 200 C140 210 120 250 160 260" fill="none" stroke={accent} strokeWidth="4" />
          <circle cx="200" cy="120" r="12" fill={bg} />
        </g>
      );
    case "juice": // PULP — press bottle (distinct from perfume)
      return (
        <g>
          <path d="M160 40 H240 V80 L255 110 V270 H145 V110 L160 80 Z" fill={accent} />
          <rect x="145" y="140" width="110" height="70" fill={bg} opacity="0.3" />
          <circle cx="200" cy="175" r="28" fill={fg} opacity="0.85" />
          <path d="M175 175 H225 M200 150 V200" stroke={bg} strokeWidth="3" />
          <rect x="175" y="20" width="50" height="24" fill={fg} />
        </g>
      );
    case "tea": // STEEP — cup
      return (
        <g>
          <path d="M100 90 H280 V200 Q280 250 200 260 Q120 250 120 200 Z" fill={fg} opacity="0.9" />
          <path d="M280 120 Q340 130 340 170 Q340 210 280 210" fill="none" stroke={accent} strokeWidth="10" />
          <ellipse cx="200" cy="90" rx="90" ry="18" fill={accent} />
          <path d="M140 140 H260 M150 175 H250" stroke={bg} strokeWidth="3" opacity="0.4" />
          <path d="M90 270 H310" stroke={fg} strokeWidth="4" />
        </g>
      );
    case "bookstore": // MARGIN — open book
      return (
        <g>
          <path d="M200 60 L60 90 V240 L200 210 Z" fill={fg} opacity="0.9" />
          <path d="M200 60 L340 90 V240 L200 210 Z" fill={fg} opacity="0.55" />
          <path d="M200 60 V210" stroke={accent} strokeWidth="4" />
          <path d="M90 120 H170 M90 150 H160 M90 180 H165" stroke={bg} strokeWidth="2" opacity="0.5" />
          <path d="M230 120 H310 M235 150 H305" stroke={bg} strokeWidth="2" opacity="0.45" />
        </g>
      );
    case "brewery": // YEAST — can
      return (
        <g>
          <rect x="140" y="50" width="120" height="200" rx="16" fill={fg} />
          <rect x="140" y="50" width="120" height="40" fill={accent} />
          <ellipse cx="200" cy="50" rx="60" ry="12" fill={bg} opacity="0.25" />
          <path d="M165 120 H235 M170 155 H230 M175 190 H225" stroke={bg} strokeWidth="3" opacity="0.45" />
          <circle cx="200" cy="230" r="14" fill={accent} />
        </g>
      );
    case "spirits": // DISTIL — pot still + oak cask (distinct from NOIR pyramid)
      return (
        <g>
          <path d="M70 210 Q70 120 140 110 Q210 120 210 210 Z" fill={accent} />
          <path d="M140 110 V58 Q140 40 168 40 H230 Q255 40 255 68 V150" fill="none" stroke={fg} strokeWidth="8" />
          <rect x="240" y="150" width="90" height="90" rx="6" fill={fg} opacity="0.9" />
          <path d="M250 178 H320 M250 206 H320" stroke={accent} strokeWidth="5" />
          <ellipse cx="285" cy="150" rx="45" ry="14" fill={bg} opacity="0.35" />
          <circle cx="140" cy="160" r="10" fill={bg} />
          <path d="M60 230 H220" stroke={fg} strokeWidth="3" opacity="0.5" />
          <text x="255" y="212" style={{ fontFamily: "var(--font-mono), monospace" }} fontSize="14" fill={bg} opacity="0.8">
            08
          </text>
        </g>
      );
    case "backpack": // CARRY — pack
      return (
        <g>
          <path d="M120 70 H280 V250 Q280 270 200 275 Q120 270 120 250 Z" fill={fg} />
          <path d="M140 70 V40 H260 V70" fill="none" stroke={accent} strokeWidth="8" />
          <rect x="145" y="110" width="110" height="70" fill={accent} />
          <path d="M160 200 H240" stroke={bg} strokeWidth="4" opacity="0.4" />
          <path d="M120 120 Q90 140 95 200" fill="none" stroke={fg} strokeWidth="6" />
          <path d="M280 120 Q310 140 305 200" fill="none" stroke={fg} strokeWidth="6" />
        </g>
      );
    case "running": // TEMPO — route + shoe mark
      return (
        <g>
          <path d="M40 220 L100 160 L160 190 L240 80 L320 130 L360 100" fill="none" stroke={accent} strokeWidth="8" strokeLinejoin="round" />
          <circle cx="240" cy="80" r="14" fill={fg} />
          <path d="M80 240 H200 Q240 240 250 210 L280 180" fill="none" stroke={fg} strokeWidth="10" />
          <path d="M70 230 H180" stroke={bg} strokeWidth="4" opacity="0.4" />
        </g>
      );
    case "interior": // ROOM — lamp + sofa block
      return (
        <g>
          <path d="M40 240 H360" stroke={fg} strokeWidth="3" />
          <rect x="80" y="160" width="180" height="80" fill={fg} opacity="0.85" />
          <rect x="100" y="140" width="60" height="20" fill={accent} />
          <path d="M300 240 V100" stroke={fg} strokeWidth="6" />
          <path d="M260 100 H340 L320 140 H280 Z" fill={accent} />
          <rect x="200" y="180" width="40" height="40" fill={bg} opacity="0.3" />
        </g>
      );
    case "cybersecurity": // LOCK — shield lock
      return (
        <g>
          <path d="M200 30 L330 80 L310 190 L200 270 L90 190 L70 80 Z" fill={accent} />
          <path d="M200 70 L290 105 L278 180 L200 235 L122 180 L110 105 Z" fill={bg} opacity="0.2" />
          <rect x="170" y="130" width="60" height="50" rx="6" fill={fg} />
          <path d="M180 130 V110 Q180 90 200 90 Q220 90 220 110 V130" fill="none" stroke={fg} strokeWidth="6" />
        </g>
      );
    case "film": // FRAME 24 — film strip
      return (
        <g>
          <rect x="60" y="60" width="280" height="180" fill={fg} />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={`l${i}`} x="72" y={72 + i * 28} width="16" height="16" fill={bg} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={`r${i}`} x="312" y={72 + i * 28} width="16" height="16" fill={bg} />
          ))}
          <rect x="110" y="90" width="180" height="120" fill={accent} />
          <path d="M130 150 H270 M200 110 V190" stroke={bg} strokeWidth="3" opacity="0.45" />
        </g>
      );
    case "makeup": // PIGMENT — palette
      return (
        <g>
          <ellipse cx="200" cy="160" rx="140" ry="100" fill={fg} opacity="0.9" />
          {[[140, 130], [200, 110], [260, 130], [170, 180], [230, 180]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="28" fill={i === 2 ? accent : bg} opacity={i === 2 ? 1 : 0.25 + i * 0.08} stroke={fg} strokeWidth="2" />
          ))}
        </g>
      );
    case "salon": // CUT — shears
      return (
        <g>
          <circle cx="130" cy="90" r="36" fill="none" stroke={fg} strokeWidth="8" />
          <circle cx="130" cy="210" r="36" fill="none" stroke={fg} strokeWidth="8" />
          <path d="M155 110 L320 70" stroke={accent} strokeWidth="10" />
          <path d="M155 190 L320 230" stroke={accent} strokeWidth="10" />
          <circle cx="155" cy="150" r="12" fill={fg} />
          <path d="M155 150 L200 150" stroke={fg} strokeWidth="6" />
        </g>
      );
    case "pet": // PAW
      return (
        <g>
          <ellipse cx="200" cy="190" rx="70" ry="60" fill={accent} />
          <circle cx="130" cy="110" r="28" fill={fg} />
          <circle cx="200" cy="85" r="30" fill={fg} />
          <circle cx="270" cy="110" r="28" fill={fg} />
          <circle cx="155" cy="145" r="22" fill={fg} opacity="0.85" />
        </g>
      );
    case "baby": // SMALL — onesie
      return (
        <g>
          <path d="M140 80 H260 L280 140 V240 H120 V140 Z" fill={fg} />
          <path d="M140 80 Q200 50 260 80" fill={accent} />
          <path d="M120 140 L80 180 M280 140 L320 180" stroke={fg} strokeWidth="14" />
          <circle cx="170" cy="160" r="8" fill={accent} />
          <circle cx="230" cy="160" r="8" fill={accent} />
          <path d="M160 220 H240" stroke={bg} strokeWidth="4" opacity="0.4" />
        </g>
      );
    case "candle": // WICK — flame + jar
      return (
        <g>
          <rect x="130" y="140" width="140" height="120" fill={fg} opacity="0.9" />
          <path d="M200 140 V100" stroke={fg} strokeWidth="4" />
          <path d="M200 40 C230 80 220 110 200 130 C180 110 170 80 200 40 Z" fill={accent} />
          <ellipse cx="200" cy="140" rx="70" ry="12" fill={bg} opacity="0.25" />
          <path d="M150 180 H250" stroke={bg} strokeWidth="3" opacity="0.4" />
        </g>
      );
    case "ceramics": // CLAY — vessel
      return (
        <g>
          <path d="M140 60 H260 L280 100 V120 Q320 180 280 250 H120 Q80 180 120 120 V100 Z" fill={accent} />
          <ellipse cx="200" cy="60" rx="60" ry="14" fill={fg} />
          <path d="M150 140 H250 M160 190 H240" stroke={bg} strokeWidth="3" opacity="0.45" />
          <path d="M120 250 H280" stroke={fg} strokeWidth="4" />
        </g>
      );
    case "plant": // LEAF plant — pot + leaf
      return (
        <g>
          <path d="M130 180 H270 L250 270 H150 Z" fill={fg} />
          <path d="M200 180 C200 180 120 120 110 70 C180 80 200 140 200 180 Z" fill={accent} />
          <path d="M200 180 C200 180 280 110 300 60 C230 80 200 140 200 180 Z" fill={accent} opacity="0.75" />
          <path d="M200 180 V100" stroke={bg} strokeWidth="3" />
        </g>
      );
    case "chocolate": // CACAO — bar
      return (
        <g>
          <rect x="70" y="70" width="260" height="160" fill={fg} />
          {Array.from({ length: 2 }, (_, row) =>
            Array.from({ length: 3 }, (_, col) => (
              <rect
                key={`${row}-${col}`}
                x={90 + col * 75}
                y={90 + row * 60}
                width="60"
                height="48"
                fill={row === 0 && col === 1 ? accent : bg}
                opacity={row === 0 && col === 1 ? 1 : 0.2}
                stroke={fg}
                strokeWidth="2"
              />
            )),
          )}
        </g>
      );
    case "icecream": // COLD — scoops
      return (
        <g>
          <circle cx="200" cy="70" r="42" fill={accent} />
          <circle cx="165" cy="110" r="40" fill={fg} opacity="0.9" />
          <circle cx="235" cy="110" r="40" fill={fg} opacity="0.7" />
          <path d="M145 140 L200 280 L255 140 Z" fill={accent} opacity="0.85" />
          <path d="M165 180 H235 M175 210 H225" stroke={bg} strokeWidth="3" opacity="0.4" />
        </g>
      );
    case "hotsauce": // HEAT — bottle + flame
      return (
        <g>
          <rect x="175" y="30" width="50" height="30" fill={fg} />
          <path d="M185 60 V90 Q160 110 160 150 V260 H240 V150 Q240 110 215 90 V60 Z" fill={accent} />
          <path d="M200 140 C220 160 215 190 200 200 C185 190 180 160 200 140 Z" fill={bg} opacity="0.35" />
          <path d="M280 80 C310 120 300 160 280 180 C260 160 250 120 280 80 Z" fill={fg} />
        </g>
      );
    case "camera": // LENS — body + glass
      return (
        <g>
          <rect x="60" y="80" width="220" height="150" rx="12" fill={fg} />
          <circle cx="180" cy="155" r="55" fill="none" stroke={accent} strokeWidth="10" />
          <circle cx="180" cy="155" r="28" fill={accent} opacity="0.5" />
          <rect x="280" y="100" width="60" height="40" fill={accent} />
          <circle cx="90" cy="110" r="10" fill={bg} />
        </g>
      );
    case "smarthome": // HABITAT — rooms mesh
      return (
        <g>
          <rect x="60" y="70" width="280" height="180" fill="none" stroke={fg} strokeWidth="4" />
          <path d="M200 70 V250 M60 160 H340" stroke={fg} strokeWidth="3" />
          <rect x="80" y="90" width="50" height="50" fill={accent} />
          <circle cx="280" cy="200" r="22" fill={accent} />
          <path d="M105 115 L280 200" stroke={accent} strokeWidth="3" strokeDasharray="6 6" />
          <rect x="220" y="90" width="90" height="40" fill={fg} opacity="0.25" />
        </g>
      );
    case "museum": // ARCHIVE — framed piece
      return (
        <g>
          <rect x="70" y="40" width="260" height="220" fill="none" stroke={fg} strokeWidth="10" />
          <rect x="95" y="65" width="210" height="170" fill={fg} opacity="0.15" />
          <path d="M120 200 L180 110 L240 170 L280 90" fill="none" stroke={accent} strokeWidth="6" />
          <circle cx="180" cy="110" r="8" fill={accent} />
          <circle cx="280" cy="90" r="8" fill={fg} />
        </g>
      );
    case "university": // INSTITUTE — columns
      return (
        <g>
          <path d="M60 100 H340 L300 70 H100 Z" fill={accent} />
          {[110, 160, 210, 260].map((x) => (
            <rect key={x} x={x} y="100" width="28" height="130" fill={fg} />
          ))}
          <rect x="80" y="230" width="240" height="24" fill={fg} />
          <path d="M200 40 L230 70 H170 Z" fill={fg} />
        </g>
      );
    case "bicycle": // SPOKE — wheel
      return (
        <g>
          <circle cx="200" cy="150" r="110" fill="none" stroke={fg} strokeWidth="10" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M200 150 L200 48" stroke={i % 2 ? accent : fg} strokeWidth={i % 2 ? 2 : 3} transform={`rotate(${i * 30} 200 150)`} />
          ))}
          <circle cx="200" cy="150" r="18" fill={accent} />
          <path d="M40 250 H360" stroke={fg} strokeWidth="2" opacity="0.35" />
        </g>
      );
    case "outdoor": // FIELD — peak + pack
      return (
        <g>
          <path d="M40 220 L140 80 L200 150 L260 60 L360 220 Z" fill={fg} opacity="0.9" />
          <path d="M140 80 L170 120 L200 150 L230 100 L260 60" fill={accent} />
          <path d="M160 220 H240 V270 H160 Z" fill={fg} />
          <path d="M170 220 V200 H230 V220" fill="none" stroke={accent} strokeWidth="6" />
        </g>
      );
    case "logistics": // ROUTE — map + truck
      return (
        <g>
          <path d="M40 80 L120 80 L160 140 L280 100 L360 160" fill="none" stroke={accent} strokeWidth="8" />
          {[[120, 80], [160, 140], [280, 100]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="10" fill={fg} />
          ))}
          <rect x="80" y="190" width="140" height="50" fill={fg} />
          <rect x="220" y="205" width="60" height="35" fill={accent} />
          <circle cx="110" cy="250" r="16" fill={bg} stroke={fg} strokeWidth="4" />
          <circle cx="250" cy="250" r="16" fill={bg} stroke={fg} strokeWidth="4" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="200" cy="150" r="90" fill={accent} />
          <rect x="140" y="100" width="120" height="100" fill={fg} opacity="0.3" />
        </g>
      );
  }
}

function HeroCrop({ entry, bg, fg }: { entry: ShowcaseEntry; bg: string; fg: string }) {
  const seed = Number.parseInt(entry.number, 10) || 1;
  const layout = seed % 4;
  const brand = entry.brand.length > 14 ? `${entry.brand.slice(0, 12)}…` : entry.brand;
  const slug = entry.href.replace("/showcase/", "");
  const palette = { accent: entry.accent, fg, bg };
  const art = <SiteArt slug={slug} p={palette} />;

  if (layout === 0) {
    return (
      <g>
        <rect x="0" y="0" width="200" height="300" fill={entry.accent} />
        <text
          x="28"
          y="250"
          transform="rotate(-90 28 250)"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
          fontSize="40"
          fontWeight="700"
          letterSpacing="-1.5"
          fill={bg}
        >
          {brand}
        </text>
        <g transform="translate(30 8) scale(0.92)">{art}</g>
      </g>
    );
  }

  if (layout === 1) {
    return (
      <g>
        {art}
        <rect x="0" y="214" width="400" height="86" fill={fg} opacity="0.92" />
        <text
          x="20"
          y="270"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
          fontSize="34"
          fontWeight="700"
          letterSpacing="-1"
          fill={bg}
        >
          {brand}
        </text>
      </g>
    );
  }

  if (layout === 2) {
    return (
      <g>
        <g transform="translate(-60 -30) scale(1.2)">{art}</g>
        <rect x="250" y="0" width="150" height="300" fill={entry.accent} />
        <text
          x="275"
          y="40"
          style={{ fontFamily: "var(--font-mono), monospace" }}
          fontSize="14"
          letterSpacing="2"
          fill={bg}
        >
          {entry.number}
        </text>
        <text
          x="325"
          y="230"
          transform="rotate(-90 325 230)"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
          fontSize="26"
          fontWeight="700"
          fill={bg}
        >
          {brand}
        </text>
      </g>
    );
  }

  return (
    <g>
      <circle cx="200" cy="140" r="150" fill={entry.accent} opacity="0.18" />
      <g transform={`rotate(${(seed % 9) - 4} 200 150) scale(0.95) translate(8 0)`}>{art}</g>
      <path
        d="M16 16 H80 M16 16 V80 M384 16 H320 M384 16 V80 M16 284 H80 M16 284 V220 M384 284 H320 M384 284 V220"
        stroke={fg}
        strokeWidth="2"
        opacity="0.45"
      />
      <text
        x="24"
        y="278"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
        fontSize="28"
        fontWeight="700"
        fill={fg}
      >
        {brand}
      </text>
    </g>
  );
}

export function ShowcaseThumb({
  entry,
  idSuffix = "",
}: {
  entry: ShowcaseEntry;
  idSuffix?: string;
}) {
  const dark = entry.theme === "dark";
  const bg = dark ? "#121214" : "#f2efe9";
  const fg = dark ? "#e8e3d9" : "#101012";
  const clipId = `thumb-clip-${entry.number}${idSuffix}`;

  return (
    <svg
      className="showcase__thumb"
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${entry.brand} — ${entry.descriptor} hero crop`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x="0" y="0" width="400" height="300" />
        </clipPath>
      </defs>
      <rect width="400" height="300" fill={bg} />
      <g clipPath={`url(#${clipId})`}>
        <HeroCrop entry={entry} bg={bg} fg={fg} />
      </g>
      <text
        x="26"
        y="36"
        style={{ fontFamily: "var(--font-mono), monospace" }}
        fontSize="11"
        letterSpacing="2"
        fill={fg}
        opacity="0.7"
      >
        {entry.number} / {entry.category.toUpperCase()}
      </text>
      <rect x="346" y="258" width="40" height="14" fill={entry.accent} />
    </svg>
  );
}
