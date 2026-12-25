/**
 * Original illustrations for the three books on the front table.
 * Hand-drawn SVG geometry: linework, flat solids and repeated texture.
 * No images, gradients, filters or borrowed artwork.
 */

type ArtProps = { className?: string };

export function FieldArt() {
  const furrows = Array.from({ length: 9 }, (_, i) => 150 + i * 11);
  const birds = [
    [66, 54],
    [88, 62],
    [104, 48],
  ];
  return (
    <svg viewBox="0 0 320 260" aria-hidden="true" className="cover-art">
      <rect x="0" y="0" width="320" height="260" fill="var(--paper)" />
      {/* low sun with radiating ticks */}
      <circle cx="236" cy="72" r="26" fill="none" stroke="var(--oxblood)" strokeWidth="1.6" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <path
            key={i}
            d={`M${236 + Math.cos(a) * 32} ${72 + Math.sin(a) * 32}L${236 + Math.cos(a) * 40} ${72 + Math.sin(a) * 40}`}
            stroke="var(--oxblood)"
            strokeWidth="1"
          />
        );
      })}
      {/* layered fields */}
      <path d="M0 116H320" stroke="var(--ink)" strokeWidth="1.2" />
      <path d="M0 132C80 124 132 138 208 128C262 121 292 130 320 126V260H0Z" fill="var(--wash)" />
      <g stroke="var(--ink)" strokeWidth="0.6" opacity="0.5">
        {furrows.map((y, i) => (
          <path key={y} d={`M${i % 2 ? 8 : 0} ${y}H320`} />
        ))}
      </g>
      <path d="M0 196C90 184 150 204 220 190C270 180 300 190 320 186V260H0Z" fill="var(--paper-deep)" />
      <g stroke="var(--oxblood)" strokeWidth="0.8" opacity="0.7">
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} d={`M${i * 17} 258l12 -62`} />
        ))}
      </g>
      {/* hedgerow dots */}
      <g fill="var(--ink)" opacity="0.8">
        {Array.from({ length: 30 }, (_, i) => (
          <circle key={i} cx={14 + i * 10} cy={118 - (i % 3) * 4} r={i % 4 === 0 ? 2 : 1.3} />
        ))}
      </g>
      {/* birds */}
      <g stroke="var(--ink)" strokeWidth="1.2" fill="none">
        {birds.map(([x, y], i) => (
          <path key={i} d={`M${x - 8} ${y}l8 -5l8 5`} />
        ))}
      </g>
    </svg>
  );
}

export function NightArt() {
  const windows = [
    [40, 96], [58, 96], [76, 96],
    [40, 122], [58, 122], [76, 122],
    [178, 88], [196, 88], [214, 88], [232, 88],
    [178, 114], [196, 114], [214, 114], [232, 114],
    [178, 140], [196, 140], [214, 140], [232, 140],
    [266, 106], [284, 106],
  ];
  return (
    <svg viewBox="0 0 320 260" aria-hidden="true" className="cover-art">
      <rect x="0" y="0" width="320" height="260" fill="var(--ink)" />
      {/* moon */}
      <circle cx="250" cy="58" r="22" fill="none" stroke="var(--paper)" strokeWidth="1.4" />
      <g fill="var(--paper)" opacity="0.55">
        <circle cx="244" cy="52" r="2" />
        <circle cx="256" cy="62" r="1.5" />
        <circle cx="246" cy="66" r="1.2" />
      </g>
      {/* skyline blocks */}
      <g stroke="var(--paper)" strokeWidth="1.2" fill="var(--ink)">
        <path d="M24 80H96V212H24Z" />
        <path d="M162 68H248V212H162Z" />
        <path d="M256 96H304V212H256Z" />
      </g>
      {/* windows, lit and dark */}
      <g>
        {windows.map(([x, y], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width="10"
            height="14"
            fill={i % 3 === 0 ? "var(--oxblood)" : i % 3 === 1 ? "var(--paper)" : "var(--ink)"}
            stroke="var(--paper)"
            strokeWidth="0.7"
            opacity={i % 3 === 2 ? 0.55 : 1}
          />
        ))}
      </g>
      {/* roof antenna, chimney */}
      <g stroke="var(--paper)" strokeWidth="1" fill="none">
        <path d="M204 68V44M196 50H212" />
        <path d="M56 80V64H66V80" />
      </g>
      {/* street and lamp */}
      <path d="M0 212H320" stroke="var(--paper)" strokeWidth="1.2" />
      <g stroke="var(--paper)" strokeWidth="1" fill="none">
        <path d="M128 212V158H150" />
        <circle cx="150" cy="160" r="5" fill="var(--oxblood)" />
      </g>
      <g stroke="var(--paper)" strokeWidth="0.6" opacity="0.4">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${i * 24} 212v12`} />
        ))}
      </g>
    </svg>
  );
}

export function IndexArt() {
  const cells = [
    "BUTTON", "KEY", "TICKET", "HANDLE",
    "CLIP", "MATCH", "PIN", "THIMBLE",
  ];
  return (
    <svg viewBox="0 0 320 260" aria-hidden="true" className="cover-art">
      <rect x="0" y="0" width="320" height="260" fill="var(--paper)" />
      {/* catalogue grid */}
      <g stroke="var(--ink)" strokeWidth="0.9" fill="none">
        {cells.map((_, i) => (
          <rect key={i} x={14 + (i % 4) * 74} y={18 + Math.floor(i / 4) * 104} width="66" height="94" />
        ))}
      </g>
      {/* object 1: button */}
      <g transform="translate(47 62)" stroke="var(--ink)" strokeWidth="1.1" fill="none">
        <circle r="17" />
        <circle r="11" />
        {[[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.7" fill="var(--ink)" />
        ))}
      </g>
      {/* object 2: key */}
      <g transform="translate(121 62)" stroke="var(--oxblood)" strokeWidth="1.4" fill="none">
        <circle cx="-14" cy="0" r="9" />
        <path d="M-5 0H20M14 0V9M20 0V7" />
      </g>
      {/* object 3: ticket */}
      <g transform="translate(195 62)" stroke="var(--ink)" strokeWidth="1.1" fill="none">
        <path d="M-24 -14H24V14H-24Z" />
        <path d="M-24 -14a6 6 0 0 0 0 12a6 6 0 0 0 0 12M24 -14a6 6 0 0 1 0 12a6 6 0 0 1 0 12" />
        <path d="M-8 -14V14" strokeDasharray="3 3" />
      </g>
      {/* object 4: drawer handle */}
      <g transform="translate(269 62)" stroke="var(--ink)" strokeWidth="1.2" fill="none">
        <path d="M-20 8V-6a6 6 0 0 1 6 -6h28a6 6 0 0 1 6 6v14" />
        <path d="M-24 8H-16M16 8H24" />
      </g>
      {/* object 5: paperclip */}
      <g transform="translate(47 166)" stroke="var(--oxblood)" strokeWidth="1.4" fill="none">
        <path d="M-8 -18v26a8 8 0 0 0 16 0v-30a5 5 0 0 0 -10 0v24" />
      </g>
      {/* object 6: matchbox */}
      <g transform="translate(121 166)" stroke="var(--ink)" strokeWidth="1.1" fill="none">
        <path d="M-22 -10H22V10H-22Z" />
        <path d="M-22 -10l22 20M22 -10L-22 10" strokeWidth="0.5" />
        <path d="M-14 -10v20" />
      </g>
      {/* object 7: pin */}
      <g transform="translate(195 166)" stroke="var(--ink)" strokeWidth="1.2" fill="none">
        <circle cy="-10" r="5" />
        <path d="M0 -5V18" />
      </g>
      {/* object 8: thimble */}
      <g transform="translate(269 166)" stroke="var(--ink)" strokeWidth="1.1" fill="none">
        <path d="M-12 14L-9 -10h18l3 24Z" />
        {[-6, 0, 6].map((x, i) => (
          <circle key={i} cx={x} cy={-4} r="1.3" fill="var(--ink)" />
        ))}
      </g>
      <g fill="var(--oxblood)" fontSize="8" fontFamily="var(--font-plex-mono)" letterSpacing="0.5">
        {cells.map((label, i) => (
          <text key={label} x={20 + (i % 4) * 74} y={106 + Math.floor(i / 4) * 104}>
            {String(i + 1).padStart(2, "0")} {label}
          </text>
        ))}
      </g>
    </svg>
  );
}

export function CoverArt({ kind }: { kind: "field" | "night" | "index" }) {
  if (kind === "field") return <FieldArt />;
  if (kind === "night") return <NightArt />;
  return <IndexArt />;
}

export function SpineMark({ kind }: { kind: "fiction" | "poetry" | "nonfiction" }) {
  if (kind === "fiction") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" className="spine__mark-svg">
        <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M16 6v20M9 11l7 5l7 -5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M16 26l-3 -4h6z" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "poetry") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true" className="spine__mark-svg">
        <circle cx="16" cy="16" r="5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <path
              key={i}
              d={`M${16 + Math.cos(a) * 8} ${16 + Math.sin(a) * 8}L${16 + Math.cos(a) * 13} ${16 + Math.sin(a) * 13}`}
              stroke="currentColor"
              strokeWidth="1"
            />
          );
        })}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="spine__mark-svg">
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <rect x="5" y="5" width="9" height="9" />
        <rect x="18" y="5" width="9" height="9" />
        <rect x="5" y="18" width="9" height="9" />
        <rect x="18" y="18" width="9" height="9" />
      </g>
      <path d="M9 18v5M18 9h5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
