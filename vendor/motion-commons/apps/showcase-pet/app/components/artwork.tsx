/* Original vector artwork for PAW / 03. Every drawing is built from flat
   geometry, rules and repeated strokes — no images, gradients or borrowed art. */

type ArtProps = { className?: string };

export function PawMark({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 360"
      role="img"
      aria-label="Measured line drawing of a paw print with four toes and a pad"
    >
      <circle cx="160" cy="176" r="148" className="art-line art-dash art-faint" />
      <path d="M160 20 V332 M20 176 H300" className="art-line art-faint" />

      {/* Four toes — thin technical outlines matching leash / bowl / bed plates */}
      <ellipse
        cx="58"
        cy="152"
        rx="26"
        ry="36"
        transform="rotate(-28 58 152)"
        className="art-fill"
      />
      <ellipse
        cx="118"
        cy="88"
        rx="25"
        ry="38"
        transform="rotate(-10 118 88)"
        className="art-fill"
      />
      <ellipse
        cx="202"
        cy="88"
        rx="25"
        ry="38"
        transform="rotate(10 202 88)"
        className="art-fill"
      />
      <ellipse
        cx="262"
        cy="152"
        rx="26"
        ry="36"
        transform="rotate(28 262 152)"
        className="art-fill"
      />
      <ellipse
        cx="58"
        cy="152"
        rx="14"
        ry="20"
        transform="rotate(-28 58 152)"
        className="art-line art-thin art-dash"
      />
      <ellipse
        cx="118"
        cy="88"
        rx="13"
        ry="22"
        transform="rotate(-10 118 88)"
        className="art-line art-thin art-dash"
      />
      <ellipse
        cx="202"
        cy="88"
        rx="13"
        ry="22"
        transform="rotate(10 202 88)"
        className="art-line art-thin art-dash"
      />
      <ellipse
        cx="262"
        cy="152"
        rx="14"
        ry="20"
        transform="rotate(28 262 152)"
        className="art-line art-thin art-dash"
      />

      {/* Metacarpal pad — outline + soft fill, accent smile kept as a thin arc */}
      <path
        d="M160 168
           C142 148 118 148 104 166
           C90 184 100 206 118 216
           C96 224 80 248 88 276
           C98 314 128 328 160 328
           C192 328 222 314 232 276
           C240 248 224 224 202 216
           C220 206 230 184 216 166
           C202 148 178 148 160 168 Z"
        className="art-fill"
      />
      <path
        d="M118 214 C132 228 188 228 202 214"
        className="art-line art-thin art-faint"
      />
      <path
        d="M104 268 C118 292 138 304 160 304 C182 304 202 292 216 268"
        className="art-accent-line art-thin"
      />
      <path d="M132 214 C146 222 174 222 188 214" className="art-accent-line art-thin" />

      <path d="M88 340 H232 M88 333 V347 M232 333 V347" className="art-line" />
      <text x="160" y="354" textAnchor="middle" className="art-label">
        PAD / 01 — 42 SIZES
      </text>
      <path d="M242 54 H296 M242 54 V72" className="art-accent-line" />
      <text x="300" y="59" className="art-label art-accent-text">
        03
      </text>
    </svg>
  );
}

export function LeashArt({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 420 420"
      role="img"
      aria-label="Leash drawing with a padded handle, double-stitched webbing and a swivel clasp"
    >
      <circle cx="210" cy="210" r="178" className="art-line art-dash art-faint" />
      <path d="M24 210 H396 M210 22 V398" className="art-line art-faint" />

      {/* Padded grip — filled, with stitch rows and foam channels */}
      <rect x="78" y="36" width="138" height="198" rx="52" className="art-fill" />
      <rect x="92" y="50" width="110" height="170" rx="42" className="art-line art-dash" />
      <path
        d="M118 86 H184 M118 106 H184 M118 126 H184 M118 146 H184 M118 166 H184 M118 186 H184"
        className="art-line art-thin"
      />
      <path d="M106 70 V218 M174 70 V218" className="art-accent-line art-thin" />

      {/* Double-stitched webbing arc */}
      <path d="M148 232 C148 300 196 338 274 342" className="art-band" />
      <path d="M148 232 C148 300 196 338 274 342" className="art-stitch" />
      <path
        d="M160 236 C160 292 200 324 268 330"
        className="art-line art-thin art-faint"
      />

      {/* Swivel clasp + barrel + gate */}
      <g transform="translate(286 340) rotate(18)">
        <circle cx="0" cy="0" r="22" className="art-fill" />
        <circle cx="0" cy="0" r="10" className="art-line" />
        <circle cx="0" cy="0" r="4" className="art-accent-fill" />
        <rect x="-12" y="20" width="24" height="48" rx="7" className="art-fill" />
        <path d="M-10 30 H10 M-10 42 H10 M-10 54 H10" className="art-line art-thin" />
        <path
          d="M-10 68 C-20 84 -12 102 0 108 C12 102 20 84 10 68"
          className="art-fill"
        />
        <path d="M0 68 V106 M10 78 L-2 94" className="art-accent-line" />
      </g>

      <path d="M48 68 H118 M48 68 V90" className="art-line art-thin" />
      <text x="20" y="64" className="art-label">
        PADDED GRIP
      </text>
      <path d="M308 248 H378 M378 248 V268" className="art-line art-thin" />
      <text x="308" y="242" className="art-label">
        120 KG CLASP
      </text>
      <path d="M40 376 H380 M40 369 V383 M380 369 V383" className="art-line art-thin" />
      <text x="210" y="398" textAnchor="middle" className="art-label">
        1.8 M WEBBING / DOUBLE STITCH
      </text>
    </svg>
  );
}

export function BowlArt({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 420 420"
      role="img"
      aria-label="Stoneware bowl with a visible water line seated on a dotted cork ring"
    >
      <circle cx="210" cy="206" r="176" className="art-line art-dash art-faint" />
      <path d="M26 206 H394 M210 22 V390" className="art-line art-faint" />

      {/* Cork base ring with texture dots */}
      <ellipse cx="210" cy="302" rx="138" ry="28" className="art-fill" />
      {Array.from({ length: 20 }, (_, i) => (
        <circle
          key={i}
          cx={86 + i * 13.2}
          cy={302 + (i % 2 === 0 ? -6 : 7)}
          r="1.8"
          className="art-accent-fill"
        />
      ))}

      {/* Bowl body + rim */}
      <path
        d="M58 168 C64 258 124 312 210 312 C296 312 356 258 362 168 Z"
        className="art-fill"
      />
      <ellipse cx="210" cy="168" rx="152" ry="40" className="art-fill" />
      <ellipse cx="210" cy="172" rx="128" ry="28" className="art-line" />
      <ellipse cx="210" cy="168" rx="152" ry="40" className="art-line" />

      {/* Water line */}
      <path
        d="M98 180 C128 196 168 204 210 204 C252 204 292 196 322 180"
        className="art-accent-line"
      />
      <path
        d="M118 188 C146 200 176 206 210 206 C244 206 274 200 302 188"
        className="art-line art-thin art-dash"
      />

      <path d="M70 150 C90 112 140 92 210 92" className="art-line art-thin" />
      <text x="210" y="78" textAnchor="middle" className="art-label">
        MATT STONEWARE
      </text>
      <path d="M52 348 H368 M52 341 V355 M368 341 V355" className="art-line art-thin" />
      <text x="210" y="370" textAnchor="middle" className="art-label">
        Ø 240 MM / CORK BASE
      </text>
    </svg>
  );
}

export function BedArt({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 420 420"
      role="img"
      aria-label="Quilted bed with piping, stitched seams and a zip detail"
    >
      <circle cx="210" cy="210" r="178" className="art-line art-dash art-faint" />
      <path d="M24 210 H396 M210 22 V398" className="art-line art-faint" />

      {/* Outer shell */}
      <path
        d="M36 248 C36 172 110 128 210 128 C310 128 384 172 384 248 V280
           C384 304 360 320 328 320 H92 C60 320 36 304 36 280 Z"
        className="art-fill"
      />
      {/* Inner cushion */}
      <path
        d="M56 250 C56 186 124 150 210 150 C296 150 364 186 364 250 V276
           C364 294 346 304 322 304 H98 C74 304 56 294 56 276 Z"
        className="art-line"
      />
      {/* Quilt grid + cross stitches */}
      <path
        d="M210 152 V302 M130 162 L130 302 M290 162 L290 302
           M72 214 H348 M82 246 H338 M90 278 H330"
        className="art-line art-thin art-dash"
      />
      {[
        [130, 214],
        [210, 214],
        [290, 214],
        [130, 246],
        [210, 246],
        [290, 246],
      ].map(([x, y]) => (
        <path
          key={`${x}-${y}`}
          d={`M${x - 5} ${y} H${x + 5} M${x} ${y - 5} V${y + 5}`}
          className="art-accent-line art-thin"
        />
      ))}

      {/* Zip rail along the front edge */}
      <path d="M96 310 H324" className="art-accent-line" />
      {Array.from({ length: 18 }, (_, i) => (
        <path key={i} d={`M${102 + i * 12.5} 304 V316`} className="art-line art-thin" />
      ))}
      <rect x="198" y="300" width="24" height="18" rx="3" className="art-fill" />
      <path d="M202 309 H218" className="art-accent-line art-thin" />

      <path d="M56 108 H158 M158 108 V136" className="art-line art-thin" />
      <text x="28" y="102" className="art-label">
        ZIP-OFF COVER
      </text>
      <path d="M46 356 H374 M46 349 V363 M374 349 V363" className="art-line art-thin" />
      <text x="210" y="378" textAnchor="middle" className="art-label">
        200 WASH CYCLES / 3 FOOTPRINTS
      </text>
    </svg>
  );
}

/** Compact morning-route plan that fills the scrubbed walk readout. */
export function RouteMapArt({ className, progress = 0 }: ArtProps & { progress?: number }) {
  const p = Math.min(1, Math.max(0, progress));
  const route =
    "M80 160 C180 150 260 140 340 120 S480 80 560 95 S700 140 820 155 S960 160 1120 150";
  const marks = [
    { x: 80, y: 160, t: "0 M" },
    { x: 340, y: 120, t: "460" },
    { x: 560, y: 95, t: "920" },
    { x: 820, y: 155, t: "1380" },
    { x: 1120, y: 150, t: "1840" },
  ];
  const tipIndex = Math.min(marks.length - 1, Math.floor(p * (marks.length - 1) + 0.001));
  const tipNext = Math.min(marks.length - 1, tipIndex + 1);
  const local = p * (marks.length - 1) - tipIndex;
  const tipX = marks[tipIndex].x + (marks[tipNext].x - marks[tipIndex].x) * local;
  const tipY = marks[tipIndex].y + (marks[tipNext].y - marks[tipIndex].y) * local;

  return (
    <svg
      className={className}
      viewBox="0 0 1200 220"
      role="img"
      aria-label="Morning route plan from harbour to park to home"
    >
      <rect x="1" y="1" width="1198" height="218" fill="none" className="art-line art-thin" />
      <text x="24" y="32" className="art-label art-accent-text">
        ROUTE PLAN / 1.84 KM · 06:40
      </text>
      <path d="M24 44 H360" className="art-line art-thin" />

      <rect x="60" y="70" width="160" height="90" className="art-fill" opacity="0.35" />
      <text x="140" y="120" textAnchor="middle" className="art-label">
        HARBOUR
      </text>
      <ellipse cx="640" cy="120" rx="110" ry="48" className="art-fill" opacity="0.28" />
      <text x="640" y="124" textAnchor="middle" className="art-label">
        PARK
      </text>
      <path d="M860 70 V180" className="art-accent-line art-thin" />
      <text x="872" y="100" className="art-label">
        CANAL
      </text>
      <rect x="1020" y="78" width="120" height="80" className="art-fill" opacity="0.4" />
      <text x="1080" y="124" textAnchor="middle" className="art-label">
        HOME
      </text>

      <path d={route} fill="none" className="art-line art-dash art-faint" />
      <path
        d={route}
        fill="none"
        className="art-accent-line"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
      <circle cx={tipX} cy={tipY} r="8" className="art-accent-fill" />
      <circle cx={tipX} cy={tipY} r="14" className="art-line art-thin" />

      {marks.map((mark) => (
        <g key={mark.t}>
          <circle cx={mark.x} cy={mark.y} r="4" className="art-fill" />
          <text x={mark.x} y={mark.y + 28} textAnchor="middle" className="art-label">
            {mark.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function ConstructionSheet({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 240"
      role="img"
      aria-label="Construction sheet: stitched seam, clasp cross-section and cork base texture"
    >
      <path d="M400 0 V240 M800 0 V240" className="art-line art-thin" />
      <text x="28" y="40" className="art-label art-accent-text">
        DETAIL 01 / SEAM
      </text>
      <path d="M60 96 H340 M60 128 H340 M60 160 H340" className="art-line" />
      <path d="M60 96 H340 M60 160 H340" className="art-line art-dash" />
      <path d="M95 84 V172 M155 84 V172 M215 84 V172 M275 84 V172" className="art-line art-thin" />
      <path d="M60 194 H340 M60 188 V200 M340 188 V200" className="art-line art-thin" />
      <text x="200" y="218" textAnchor="middle" className="art-label">
        DOUBLE NEEDLE / 6 MM
      </text>

      <text x="428" y="40" className="art-label art-accent-text">
        DETAIL 02 / HARDWARE
      </text>
      <circle cx="560" cy="130" r="52" className="art-fill" />
      <circle cx="560" cy="130" r="26" className="art-line" />
      <circle cx="560" cy="130" r="8" className="art-accent-fill" />
      <rect x="548" y="180" width="24" height="30" rx="6" className="art-fill" />
      <path d="M548 190 H572 M548 200 H572" className="art-line art-thin" />
      <path d="M644 92 H772 M644 92 V166" className="art-line art-thin" />
      <text x="644" y="82" className="art-label">
        SWIVEL BARREL
      </text>
      <path d="M644 168 H772 M644 168 V244" className="art-line art-thin" />
      <text x="644" y="188" className="art-label">
        120 KG STATIC LOAD
      </text>

      <text x="828" y="40" className="art-label art-accent-text">
        DETAIL 03 / BASE
      </text>
      <ellipse cx="1000" cy="140" rx="140" ry="42" className="art-fill" />
      <ellipse cx="1000" cy="132" rx="112" ry="30" className="art-line" />
      {Array.from({ length: 20 }, (_, i) => (
        <circle
          key={i}
          cx={890 + i * 11.5}
          cy={140 + (i % 2 === 0 ? -8 : 9)}
          r="2.2"
          className="art-accent-fill"
        />
      ))}
      <path d="M860 208 H1140 M860 202 V214 M1140 202 V214" className="art-line art-thin" />
      <text x="1000" y="232" textAnchor="middle" className="art-label">
        CORK / REPLACEABLE RING
      </text>
    </svg>
  );
}

export function ConstructionSheetStack({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 660"
      role="img"
      aria-label="Construction detail drawings stacked for narrow screens"
    >
      <text x="12" y="28" className="art-label art-accent-text">
        DETAIL 01 / SEAM
      </text>
      <path d="M12 70 H348 M12 100 H348 M12 130 H348" className="art-line" />
      <path d="M12 70 H348 M12 130 H348" className="art-line art-dash" />
      <path d="M50 58 V142 M120 58 V142 M190 58 V142 M260 58 V142" className="art-line art-thin" />
      <path d="M12 160 H348 M12 154 V166 M348 154 V166" className="art-line art-thin" />
      <text x="180" y="182" textAnchor="middle" className="art-label">
        DOUBLE NEEDLE / 6 MM
      </text>

      <text x="12" y="240" className="art-label art-accent-text">
        DETAIL 02 / HARDWARE
      </text>
      <circle cx="100" cy="330" r="52" className="art-fill" />
      <circle cx="100" cy="330" r="26" className="art-line" />
      <circle cx="100" cy="330" r="8" className="art-accent-fill" />
      <rect x="88" y="380" width="24" height="30" rx="6" className="art-fill" />
      <path d="M190 300 H344 M190 300 V380" className="art-line art-thin" />
      <text x="190" y="290" className="art-label">
        SWIVEL BARREL
      </text>
      <path d="M190 396 H344 M190 396 V476" className="art-line art-thin" />
      <text x="190" y="386" className="art-label">
        120 KG STATIC
      </text>

      <text x="12" y="522" className="art-label art-accent-text">
        DETAIL 03 / BASE
      </text>
      <ellipse cx="180" cy="584" rx="130" ry="36" className="art-fill" />
      <ellipse cx="180" cy="576" rx="104" ry="26" className="art-line" />
      {Array.from({ length: 16 }, (_, i) => (
        <circle
          key={i}
          cx={82 + i * 13}
          cy={584 + (i % 2 === 0 ? -7 : 8)}
          r="2"
          className="art-accent-fill"
        />
      ))}
      <text x="180" y="644" textAnchor="middle" className="art-label">
        CORK / REPLACEABLE RING
      </text>
    </svg>
  );
}

export function FieldNotesStack({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 820"
      role="img"
      aria-label="Four field drawings stacked for narrow screens"
    >
      <text x="12" y="28" className="art-label art-accent-text">
        A / THE ROUTE
      </text>
      <path d="M22 128 C88 128 100 72 168 72 C236 72 240 108 336 34" className="art-line" />
      <path d="M22 128 C88 128 100 72 168 72 C236 72 240 108 336 34" className="art-line art-dash" />
      {[
        [22, 128],
        [168, 72],
        [336, 34],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="7" className="art-fill" />
      ))}
      <path d="M22 166 H336 M22 160 V172 M336 160 V172" className="art-line art-thin" />
      <text x="180" y="190" textAnchor="middle" className="art-label">
        1.84 KM / 06:40
      </text>

      <text x="12" y="248" className="art-label art-accent-text">
        B / THE STITCH
      </text>
      <path d="M22 300 H338 M22 334 H338 M22 368 H338" className="art-line" />
      <path d="M22 300 H338 M22 368 H338" className="art-line art-dash" />
      <path d="M60 288 V380 M135 288 V380 M210 288 V380 M285 288 V380" className="art-line art-thin" />
      <path d="M22 406 H338 M22 400 V412 M338 400 V412" className="art-line art-thin" />
      <text x="180" y="430" textAnchor="middle" className="art-label">
        WEBBING / 2 NEEDLES
      </text>

      <text x="12" y="488" className="art-label art-accent-text">
        C / THE CLASP
      </text>
      <circle cx="100" cy="564" r="50" className="art-fill" />
      <circle cx="100" cy="564" r="24" className="art-line" />
      <rect x="88" y="612" width="24" height="40" rx="6" className="art-fill" />
      <path d="M88 654 C80 674 90 692 100 698 C110 692 120 674 112 654" className="art-fill" />
      <path d="M100 612 V696" className="art-accent-line" />
      <text x="196" y="556" className="art-label">
        SWIVEL BARREL
      </text>
      <path d="M196 552 H340 M196 552 V672" className="art-line art-thin" />
      <text x="196" y="638" className="art-label">
        120 KG STATIC
      </text>

      <text x="12" y="724" className="art-label art-accent-text">
        D / THE BASE
      </text>
      <ellipse cx="180" cy="770" rx="130" ry="30" className="art-fill" />
      <ellipse cx="180" cy="762" rx="104" ry="22" className="art-line" />
      {Array.from({ length: 16 }, (_, i) => (
        <circle
          key={i}
          cx={82 + i * 13}
          cy={770 + (i % 2 === 0 ? -6 : 7)}
          r="2"
          className="art-accent-fill"
        />
      ))}
      <text x="180" y="812" textAnchor="middle" className="art-label">
        CORK / NON-SLIP
      </text>
    </svg>
  );
}

export function FieldNotes({ className }: ArtProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 300"
      role="img"
      aria-label="Four field drawings: the morning route, double stitching, a swivel clasp and a cork base"
    >
      <path d="M300 0 V300 M600 0 V300 M900 0 V300" className="art-line art-thin" />
      <text x="28" y="38" className="art-label art-accent-text">
        A / THE ROUTE
      </text>
      <path
        d="M38 236 C96 236 110 154 166 154 C222 154 224 206 266 100"
        className="art-line"
      />
      <path
        d="M38 236 C96 236 110 154 166 154 C222 154 224 206 266 100"
        className="art-line art-dash"
      />
      {[
        [38, 236],
        [166, 154],
        [266, 100],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="8" className="art-fill" />
      ))}
      <path d="M38 264 H266 M38 258 V270 M266 258 V270" className="art-line art-thin" />
      <text x="152" y="282" textAnchor="middle" className="art-label">
        1.84 KM / 06:40
      </text>

      <text x="328" y="38" className="art-label art-accent-text">
        B / THE STITCH
      </text>
      <path d="M328 112 H572 M328 148 H572 M328 184 H572" className="art-line" />
      <path
        d="M328 112 H572 M328 148 H572 M328 184 H572"
        className="art-line art-dash"
      />
      <path d="M350 102 V194 M420 102 V194 M490 102 V194 M552 102 V194" className="art-line art-thin" />
      <text x="450" y="226" textAnchor="middle" className="art-label">
        WEBBING / 2 NEEDLES
      </text>
      <path d="M328 250 H572 M328 244 V256 M572 244 V256" className="art-line art-thin" />
      <text x="450" y="270" textAnchor="middle" className="art-label">
        42 SIZE CUTS
      </text>

      <text x="628" y="38" className="art-label art-accent-text">
        C / THE CLASP
      </text>
      <circle cx="748" cy="150" r="44" className="art-fill" />
      <circle cx="748" cy="150" r="22" className="art-line" />
      <rect x="734" y="190" width="28" height="52" rx="8" className="art-fill" />
      <path d="M730 250 C722 272 734 294 748 300 C762 294 774 272 766 250" className="art-fill" />
      <path d="M748 188 V296" className="art-accent-line" />
      <text x="900" y="146" textAnchor="end" className="art-label">
        SWIVEL BARREL
      </text>
      <path d="M830 140 H880 M830 140 V124" className="art-line art-thin" />
      <text x="900" y="222" textAnchor="end" className="art-label">
        120 KG STATIC
      </text>
      <path d="M830 216 H880 M830 216 V200" className="art-line art-thin" />

      <text x="928" y="38" className="art-label art-accent-text">
        D / THE BASE
      </text>
      <ellipse cx="1050" cy="168" rx="112" ry="30" className="art-fill" />
      <ellipse cx="1050" cy="160" rx="88" ry="20" className="art-line" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle
          key={i}
          cx={968 + i * 12.5}
          cy={168 + (i % 2 === 0 ? -6 : 7)}
          r="2"
          className="art-accent-fill"
        />
      ))}
      <path d="M938 232 H1162 M938 226 V238 M1162 226 V238" className="art-line art-thin" />
      <text x="1050" y="256" textAnchor="middle" className="art-label">
        CORK / NON-SLIP
      </text>
      <text x="1050" y="280" textAnchor="middle" className="art-label">
        REPLACEABLE
      </text>
    </svg>
  );
}
