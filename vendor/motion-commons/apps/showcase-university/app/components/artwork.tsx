/* Original vector artwork for INSTITUTE. Construction lines, drafting
   instruments, plan drawings and type specimens — all drawn here in SVG. */

type ArtProps = { className?: string };

export function StudioPlate({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 560 560"
      role="img"
      aria-label="Drafting compass over a construction grid with dimension lines"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <path key={`v${i}`} d={`M${i * 80} 0 V560`} className="u-line u-thin u-faint" />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <path key={`h${i}`} d={`M0 ${i * 80} H560`} className="u-line u-thin u-faint" />
      ))}
      <circle cx="280" cy="252" r="176" className="u-line u-dash u-faint" />
      <circle cx="280" cy="252" r="112" className="u-line u-thin u-faint" />
      <path d="M280 80 L202 418 M280 80 L358 418" className="u-band" />
      <path d="M280 80 L202 418 M280 80 L358 418" className="u-band-inner" />
      <circle cx="280" cy="80" r="22" className="u-fill" />
      <circle cx="280" cy="80" r="7" className="u-accent-fill" />
      <path d="M202 418 L188 470 L214 458 Z" className="u-fill" />
      <path d="M358 418 L374 462 L346 454 Z" className="u-fill" />
      <path d="M104 252 H456 M104 246 V258 M456 246 V258" className="u-line u-thin" />
      <text x="280" y="242" textAnchor="middle" className="u-label">
        CONSTRUCTION / 52°
      </text>
      <path d="M280 28 V64 M262 28 H298" className="u-accent-line" />
      <text x="306" y="36" className="u-label u-accent-text">
        ID / 26
      </text>
      <text x="280" y="514" textAnchor="middle" className="u-label">
        COMPASS / GRID / ARGUMENT
      </text>
      <path d="M24 24 H76 M24 24 V76 M536 24 H484 M536 24 V76 M24 536 H76 M24 536 V484 M536 536 H484 M536 536 V484" className="u-line u-thin" />
    </svg>
  );
}

export function FactGlyph({ kind }: { kind: "terms" | "mentors" | "seats" | "intake" }) {
  if (kind === "terms") {
    return (
      <svg className="u-glyph" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M4 7 H28 M4 16 H28 M4 25 H28" className="u-line" />
        <path d="M4 4 V10 M28 13 V19 M4 22 V28" className="u-accent-line" />
      </svg>
    );
  }
  if (kind === "mentors") {
    return (
      <svg className="u-glyph" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="3" y="8" width="11" height="7" className="u-line" />
        <rect x="18" y="8" width="11" height="7" className="u-line" />
        <path d="M8 15 V24 M24 15 V24 M3 27 H29" className="u-line" />
        <circle cx="8" cy="5" r="2" className="u-accent-fill" />
        <circle cx="24" cy="5" r="2" className="u-accent-fill" />
      </svg>
    );
  }
  if (kind === "seats") {
    return (
      <svg className="u-glyph" viewBox="0 0 32 32" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <rect
            key={i}
            x={3 + (i % 4) * 7}
            y={4 + Math.floor(i / 4) * 8}
            width="5"
            height="5"
            className={i === 5 ? "u-accent-fill" : "u-fill"}
          />
        ))}
      </svg>
    );
  }
  return (
    <svg className="u-glyph" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="6" width="26" height="23" className="u-line" />
      <path d="M3 12 H29 M9 3 V9 M23 3 V9" className="u-line" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx={9 + (i % 4) * 5}
          cy={18 + Math.floor(i / 4) * 5}
          r="1.3"
          className="u-accent-fill"
        />
      ))}
    </svg>
  );
}

export function YearTimeline({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 900 150"
      role="img"
      aria-label="Thirty-six week timeline divided into three twelve week terms"
    >
      <rect x="20" y="72" width="273" height="28" className="u-fill" opacity="0.12" />
      <rect x="307" y="72" width="273" height="28" className="u-accent-fill" opacity="0.22" />
      <rect x="594" y="72" width="286" height="28" className="u-fill" opacity="0.18" />
      <path d="M20 86 H880" className="u-line" />
      {Array.from({ length: 37 }, (_, i) => {
        const x = 20 + i * (860 / 36);
        const major = i % 12 === 0;
        return (
          <path
            key={i}
            d={`M${x} ${major ? 68 : 77} V${major ? 104 : 95}`}
            className={major ? "u-accent-line" : "u-line u-thin"}
          />
        );
      })}
      <path d="M20 54 H293 M307 54 H580 M594 54 H880" className="u-line" />
      <text x="156" y="44" textAnchor="middle" className="u-label">
        W01—12
      </text>
      <text x="444" y="44" textAnchor="middle" className="u-label">
        W13—24
      </text>
      <text x="737" y="44" textAnchor="middle" className="u-label">
        W25—36
      </text>
      <text x="20" y="130" className="u-label">
        W01
      </text>
      <text x="450" y="130" textAnchor="middle" className="u-label">
        W18
      </text>
      <text x="880" y="130" textAnchor="end" className="u-label">
        W36
      </text>
    </svg>
  );
}

export function BlueprintRoom({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 600"
      role="img"
      aria-label="Plan drawing of the studio and critique room with desks and dimension lines"
    >
      {/* Rooms — line only, no wash blocks under type */}
      <rect x="70" y="70" width="560" height="450" className="u-line" />
      <rect x="640" y="70" width="490" height="450" className="u-line" />
      <path d="M640 70 V520" className="u-accent-line" />
      <path d="M70 380 H630 M70 210 H630" className="u-line u-thin" />
      {/* Twelve desks as outlined plan symbols */}
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <rect
            x={100 + (i % 6) * 85}
            y={i < 6 ? 120 : 410}
            width="64"
            height="42"
            className={i === 2 ? "u-accent-line" : "u-line"}
          />
          <path
            d={`M${112 + (i % 6) * 85} ${i < 6 ? 141 : 431} h40`}
            className="u-line u-thin"
          />
        </g>
      ))}
      {/* Critique table */}
      <rect x="720" y="200" width="320" height="180" className="u-line" />
      <rect x="760" y="240" width="240" height="16" className="u-line" />
      <path d="M760 280 H940 M760 310 H970" className="u-line u-thin" />
      <path d="M70 560 H1130 M70 554 V566 M1130 554 V566" className="u-line u-thin" />
      <text x="600" y="590" textAnchor="middle" className="u-label">
        ONE STUDIO / ONE CRITIQUE ROOM
      </text>
      <text x="92" y="100" className="u-label">
        DESKS / 12
      </text>
      <text x="700" y="100" className="u-label u-accent-text">
        CRITIQUE / THURSDAY
      </text>
    </svg>
  );
}

export function WeeksStrip({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 1000 110"
      role="img"
      aria-label="A ruled ribbon marking weeks one through thirty-six"
    >
      {Array.from({ length: 37 }, (_, i) => {
        const x = 12 + i * (976 / 36);
        const major = i % 12 === 0;
        return (
          <path
            key={i}
            d={`M${x} ${major ? 22 : 36} V${major ? 82 : 68}`}
            className={major ? "u-accent-line" : "u-line u-thin"}
          />
        );
      })}
      <path d="M12 52 H988" className="u-line u-thin u-faint" />
      <text x="12" y="104" className="u-label">
        WEEK 01
      </text>
      <text x="500" y="104" textAnchor="middle" className="u-label">
        WEEK 18
      </text>
      <text x="988" y="104" textAnchor="end" className="u-label">
        WEEK 36
      </text>
    </svg>
  );
}

export function GridMarks({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 300 200" aria-hidden="true">
      <path d="M12 138 H288 M12 46 H288 M72 20 V180 M228 20 V180" className="u-line u-thin" />
      <path d="M12 138 H288" className="u-accent-line" />
      {[72, 150, 228].map((x) => (
        <circle key={x} cx={x} cy="138" r="4" className="u-accent-fill" />
      ))}
      <path d="M12 162 H288 M12 156 V168 M288 156 V168" className="u-line u-thin" />
      <text x="150" y="186" textAnchor="middle" className="u-label">
        BASELINE / GRID G—04
      </text>
    </svg>
  );
}

export function BriefStamp({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 160 160" aria-hidden="true">
      <circle cx="80" cy="80" r="66" className="u-line" />
      <circle cx="80" cy="80" r="52" className="u-line u-thin u-dash" />
      <path d="M80 12 V148 M12 80 H148" className="u-line u-thin" />
      <text x="80" y="96" textAnchor="middle" className="u-stamp-text">
        07
      </text>
      <text x="80" y="124" textAnchor="middle" className="u-label">
        LIVE BRIEF
      </text>
    </svg>
  );
}

export function ThesisSeal({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 160 160" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <path
          key={i}
          d="M80 12 L80 28"
          transform={`rotate(${i * 15} 80 80)`}
          className="u-line u-thin"
        />
      ))}
      <circle cx="80" cy="80" r="52" className="u-line" />
      <path d="M80 44 V116 M44 80 H116" className="u-accent-line" />
      <text x="80" y="90" textAnchor="middle" className="u-stamp-text">
        36
      </text>
    </svg>
  );
}

export function ProspectusStamp({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 300 120" aria-hidden="true">
      <rect x="8" y="8" width="284" height="104" className="u-line" />
      <path d="M8 42 H292 M8 84 H292 M110 42 V112" className="u-line u-thin" />
      <text x="28" y="34" className="u-label u-accent-text">
        PROSPECTUS / 26
      </text>
      <text x="28" y="72" className="u-stamp-text">
        12 SEATS
      </text>
      <text x="28" y="104" className="u-label">
        ROLLING REVIEW
      </text>
      <text x="132" y="64" className="u-label">
        THREE TERMS
      </text>
      <text x="132" y="96" className="u-label">
        ONE COHORT
      </text>
    </svg>
  );
}
