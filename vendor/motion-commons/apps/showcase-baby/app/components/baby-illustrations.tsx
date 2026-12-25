/**
 * Original garment drawings for SMALL / 01.
 *
 * All geometry is written here: shapes, seams, snaps, topstitching, rib bands
 * and dimension lines. No photographs, traced images, emoji or borrowed art.
 */

type Stage = "newborn" | "moving" | "walking";

const STITCH = "4 4";

function TextureLines({ y0, y1, x0, x1 }: { y0: number; y1: number; x0: number; x1: number }) {
  return (
    <g className="ill-texture" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => {
        const y = y0 + ((y1 - y0) * i) / 6;
        return (
          <line
            key={i}
            x1={x0 + (i % 2 ? 8 : 0)}
            y1={y}
            x2={x1 - (i % 2 ? 0 : 8)}
            y2={y - 5}
          />
        );
      })}
    </g>
  );
}

function Snap({ cx, cy, r = 4 }: { cx: number; cy: number; r?: number }) {
  return (
    <g className="ill-snap-group">
      <circle className="ill-snap" cx={cx} cy={cy} r={r} />
      <circle className="ill-snap-core" cx={cx} cy={cy} r={r * 0.35} />
    </g>
  );
}

function RibBand({ x, y, w, rows = 4 }: { x: number; y: number; w: number; rows?: number }) {
  return (
    <g className="cloth-rib-band">
      <rect className="cloth-rib-fill" x={x} y={y} width={w} height={rows * 5 + 2} />
      {Array.from({ length: rows }, (_, i) => (
        <line
          key={i}
          className="cloth-rib"
          x1={x + 2}
          y1={y + 3 + i * 5}
          x2={x + w - 2}
          y2={y + 3 + i * 5}
        />
      ))}
    </g>
  );
}

/* Hero mark: a folded stack of cloth with a woven size label. */

export function FoldedClothArt() {
  return (
    <svg
      className="ill ill-baby"
      viewBox="0 0 320 340"
      role="img"
      aria-label="A folded stack of organic cotton cloth with a size label"
    >
      <rect className="cloth-fold" x="52" y="218" width="216" height="74" rx="6" />
      <rect className="cloth-shadow" x="60" y="226" width="200" height="14" />
      <rect className="cloth-fold" x="48" y="148" width="224" height="78" rx="6" />
      <rect className="cloth-shadow" x="56" y="156" width="208" height="14" />
      <rect className="cloth-fold" x="44" y="76" width="232" height="80" rx="6" />
      <path className="cloth-crease" d="M 44 118 Q 160 138 276 118" fill="none" />
      <path
        className="cloth-stitch"
        d="M 56 88 H 264 M 56 146 H 264 M 60 216 H 260"
        fill="none"
        strokeDasharray={STITCH}
      />
      <rect className="cloth-label" x="128" y="88" width="64" height="30" />
      <text className="ill-label" x="160" y="107" textAnchor="middle">
        01
      </text>
      <text className="ill-label" x="160" y="158" textAnchor="middle">
        GOTS COTTON
      </text>
      <text className="ill-label-small" x="160" y="230" textAnchor="middle">
        190 GSM · INTERLOCK
      </text>
      <line className="ill-dim" x1="20" y1="76" x2="20" y2="292" />
      <line className="ill-dim" x1="14" y1="76" x2="26" y2="76" />
      <line className="ill-dim" x1="14" y1="292" x2="26" y2="292" />
      <text className="ill-label-small" x="8" y="190" transform="rotate(-90 8 190)">
        FOLDED
      </text>
    </svg>
  );
}

/* Pinned stage: the same garment cut at three lengths — readable technical flat. */

export function OnesieArt({ stage }: { stage: Stage }) {
  const hem = stage === "newborn" ? 292 : stage === "moving" ? 318 : 342;
  const patch = stage !== "newborn";
  const measure = stage === "newborn" ? "50 CM" : stage === "moving" ? "68 CM" : "86 CM";
  const sleeveDrop = stage === "newborn" ? 0 : stage === "moving" ? 6 : 12;
  /* Crop tight to the garment so newborn fills the same ~40vh frame as later stages. */
  const viewBox =
    stage === "newborn"
      ? "68 74 284 260"
      : stage === "moving"
        ? "58 70 304 280"
        : "48 66 324 310";

  return (
    <svg
      className="ill ill-baby ill-onesie"
      viewBox={viewBox}
      role="img"
      aria-label={`Technical drawing of the ${stage} onesie with seams, snaps and topstitching`}
    >
      {/* Outer silhouette */}
      <path
        className="cloth-fold"
        d={`
          M 148 96
          L 252 96
          L 274 ${134 + sleeveDrop}
          L 318 ${168 + sleeveDrop}
          L 292 ${196 + sleeveDrop}
          L 262 ${168 + sleeveDrop}
          L 268 236
          L 258 ${hem}
          L 222 ${hem}
          L 200 ${hem - 58}
          L 178 ${hem}
          L 142 ${hem}
          L 132 236
          L 138 ${168 + sleeveDrop}
          L 108 ${196 + sleeveDrop}
          L 82 ${168 + sleeveDrop}
          L 126 ${134 + sleeveDrop}
          Z
        `}
      />
      <TextureLines y0={150} y1={230} x0={148} x1={252} />

      {/* Neck rib + opening */}
      <RibBand x={161} y={86} w={78} rows={3} />
      <ellipse className="cloth-cut" cx="200" cy="100" rx="36" ry="12" />

      {/* Shoulder placket with snaps */}
      <path className="cloth-crease" d="M 148 102 L 174 94 L 180 128 L 146 134 Z" fill="none" />
      <path
        className="cloth-stitch"
        d="M 152 104 L 172 98 M 154 116 L 174 110 M 156 128 L 176 122"
        fill="none"
        strokeDasharray="3 3"
      />
      <Snap cx={162} cy={106} />
      <Snap cx={162} cy={120} />

      {/* Shoulder + armhole seams */}
      <path
        className="cloth-seam"
        d={`M 148 100 L 138 ${168 + sleeveDrop} M 252 100 L 262 ${168 + sleeveDrop}`}
        fill="none"
      />
      <path
        className="cloth-stitch"
        d={`M 140 ${174 + sleeveDrop} L 260 ${174 + sleeveDrop}`}
        fill="none"
        strokeDasharray={STITCH}
      />
      <path
        className="cloth-seam"
        d={`M 108 ${196 + sleeveDrop} L 82 ${168 + sleeveDrop} M 318 ${168 + sleeveDrop} L 292 ${196 + sleeveDrop}`}
        fill="none"
      />

      {/* Sleeve cuff ribs */}
      <RibBand x={86} y={188 + sleeveDrop} w={28} rows={3} />
      <RibBand x={286} y={188 + sleeveDrop} w={28} rows={3} />

      {/* Side seams + centre snap placket */}
      <path
        className="cloth-seam"
        d={`M 132 236 L 142 ${hem - 14} M 268 236 L 258 ${hem - 14}`}
        fill="none"
      />
      <path
        className="cloth-stitch"
        d={`M 200 132 L 200 ${hem - 62}`}
        fill="none"
        strokeDasharray={STITCH}
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <Snap key={i} cx={200} cy={146 + i * 22} r={3.8} />
      ))}

      {/* Knee patches (moving + walking) */}
      {patch && (
        <g>
          <rect className="cloth-patch" x="148" y={hem - 88} width="40" height="38" rx="8" />
          <rect className="cloth-patch" x="212" y={hem - 88} width="40" height="38" rx="8" />
          <path
            className="cloth-stitch"
            d={`M 152 ${hem - 84} H 184 M 216 ${hem - 84} H 248 M 152 ${hem - 70} H 184 M 216 ${hem - 70} H 248`}
            fill="none"
            strokeDasharray="3 3"
          />
        </g>
      )}

      {/* Gusset + leg openings with rib + snaps */}
      <path
        className="cloth-seam"
        d={`M 200 ${hem - 58} L 178 ${hem} M 200 ${hem - 58} L 222 ${hem}`}
        fill="none"
      />
      <RibBand x={142} y={hem - 22} w={36} rows={3} />
      <RibBand x={222} y={hem - 22} w={36} rows={3} />
      {[148, 162, 176, 224, 238, 252].map((x) => (
        <Snap key={x} cx={x} cy={hem - 4} r={2.8} />
      ))}

      <text className="ill-label" x="200" y="214" textAnchor="middle">
        SMALL / 01
      </text>
      <line className="ill-dim" x1="332" y1="96" x2="332" y2={hem} />
      <line className="ill-dim" x1="326" y1="96" x2="338" y2="96" />
      <line className="ill-dim" x1="326" y1={hem} x2="338" y2={hem} />
      <text className="ill-label" x="318" y={(96 + hem) / 2} textAnchor="end">
        {measure}
      </text>
      {/* Chest width tick */}
      <line className="ill-dim" x1="148" y1="176" x2="252" y2="176" />
      <line className="ill-dim" x1="148" y1="170" x2="148" y2="182" />
      <line className="ill-dim" x1="252" y1="170" x2="252" y2="182" />
      <text className="ill-label-small" x="200" y="168" textAnchor="middle">
        {stage === "newborn" ? "42 CM" : stage === "moving" ? "48 CM" : "52 CM"} CHEST
      </text>
      <text className="ill-label-small" x="80" y={hem + 28}>
        ONE NECKLINE · ONE SNAP PITCH · THREE LENGTHS
      </text>
    </svg>
  );
}

/* Plate 01 — wrap shirt */

export function WrapShirtArt() {
  return (
    <svg
      className="ill ill-baby"
      viewBox="20 40 360 400"
      role="img"
      aria-label="Wrap shirt drawing with flat opening, shoulder snaps and side tie"
    >
      <path
        className="cloth-fold"
        d="M 132 88 L 268 88 L 318 128 L 344 176 L 308 198 L 278 154 L 284 348 L 116 348 L 122 154 L 92 198 L 56 176 L 82 128 Z"
      />
      <TextureLines y0={150} y1={310} x0={130} x1={270} />
      <RibBand x={158} y={78} w={84} rows={3} />
      <ellipse className="cloth-cut" cx="200" cy="92" rx="40" ry="12" />
      <path className="cloth-seam" d="M 132 94 L 122 154 M 268 94 L 278 154" fill="none" />
      <path className="cloth-seam" d="M 200 106 L 200 346" fill="none" />
      <path
        className="cloth-crease"
        d="M 200 106 L 148 148 L 160 300 L 200 346 Z"
        fill="none"
      />
      <path
        className="cloth-stitch"
        d="M 126 342 H 274 M 96 184 H 130 M 270 184 H 304"
        fill="none"
        strokeDasharray={STITCH}
      />
      <Snap cx={160} cy={210} />
      <Snap cx={160} cy={244} />
      <Snap cx={160} cy={278} />
      <path className="ill-accent-line" d="M 116 248 L 284 248" />
      <path className="ill-accent-line" d="M 284 248 q 24 14 0 28" fill="none" />
      <circle className="ill-snap" cx="284" cy="262" r="3.5" />
      <text className="ill-label" x="200" y="196" textAnchor="middle">
        190 GSM
      </text>
      <text className="ill-label-small" x="200" y="388" textAnchor="middle">
        WRAP OPENING · FLATLOCKED SEAMS
      </text>
      <line className="ill-dim" x1="116" y1="420" x2="284" y2="420" />
      <line className="ill-dim" x1="116" y1="414" x2="116" y2="426" />
      <line className="ill-dim" x1="284" y1="414" x2="284" y2="426" />
      <text className="ill-label-small" x="200" y="412" textAnchor="middle">
        01 / CHEST
      </text>
    </svg>
  );
}

/* Plate 02 — footed trouser */

export function TrouserArt() {
  return (
    <svg
      className="ill ill-baby"
      viewBox="20 50 360 390"
      role="img"
      aria-label="Footed trouser drawing with gusset, reinforced knees and integrated feet"
    >
      <path
        className="cloth-fold"
        d="M 124 92 L 276 92 L 290 172 L 282 262 L 288 352 Q 288 388 252 392 L 216 392 Q 208 348 200 318 Q 192 348 184 392 L 148 392 Q 112 388 112 352 L 118 262 L 110 172 Z"
      />
      <TextureLines y0={140} y1={290} x0={132} x1={268} />
      <RibBand x={124} y={92} w={152} rows={4} />
      <path className="cloth-stitch" d="M 124 118 H 276" fill="none" strokeDasharray={STITCH} />
      <path className="cloth-seam" d="M 200 148 L 184 210 L 200 242 L 216 210 Z" fill="none" />
      <path className="cloth-seam" d="M 118 262 L 112 352 M 282 262 L 288 352" fill="none" />
      <rect className="cloth-patch" x="130" y="244" width="48" height="44" rx="10" />
      <rect className="cloth-patch" x="222" y="244" width="48" height="44" rx="10" />
      <path
        className="cloth-stitch"
        d="M 134 250 H 174 M 134 266 H 174 M 226 250 H 266 M 226 266 H 266"
        fill="none"
        strokeDasharray="3 3"
      />
      <path
        className="cloth-crease"
        d="M 148 340 Q 166 356 184 340 M 216 340 Q 234 356 252 340"
        fill="none"
      />
      <path
        className="cloth-stitch"
        d="M 128 364 Q 166 380 180 364 M 220 364 Q 234 380 272 364"
        fill="none"
        strokeDasharray="3 3"
      />
      <text className="ill-label" x="200" y="180" textAnchor="middle">
        GUSSET 02
      </text>
      <text className="ill-label-small" x="200" y="432" textAnchor="middle">
        REINFORCED KNEES · 2×2 RIB ANKLE
      </text>
    </svg>
  );
}

/* Plate 03 — sleep sack */

export function SleepSackArt() {
  return (
    <svg
      className="ill ill-baby"
      viewBox="0 0 400 460"
      role="img"
      aria-label="Sleep sack drawing with two-way zip, quilt lines and a woven label"
    >
      <path
        className="cloth-fold"
        d="M 132 88 Q 200 64 268 88 L 298 170 L 316 378 Q 200 404 84 378 L 102 170 Z"
      />
      <TextureLines y0={180} y1={350} x0={118} x1={282} />
      <RibBand x={152} y={78} w={96} rows={3} />
      <path className="cloth-cut" d="M 132 88 Q 200 64 268 88" fill="none" />
      <path className="cloth-seam" d="M 132 88 L 102 170 M 268 88 L 298 170" fill="none" />
      <path
        className="cloth-stitch"
        d="M 120 120 H 280 M 112 156 H 288"
        fill="none"
        strokeDasharray={STITCH}
      />
      {[190, 228, 266, 304, 342].map((y) => (
        <path
          key={y}
          className="cloth-seam"
          d={`M ${108 + (y - 190) * 0.04} ${y} H ${292 - (y - 190) * 0.04}`}
          fill="none"
        />
      ))}
      <path className="ill-accent-line" d="M 200 100 L 200 386" />
      {[130, 170, 210, 250, 290, 330].map((y) => (
        <rect key={y} className="cloth-zip-tooth" x="196" y={y} width="8" height="6" rx="1" />
      ))}
      <rect className="cloth-patch" x="192" y="204" width="16" height="28" rx="2" />
      <Snap cx={200} cy={348} />
      <rect className="cloth-label" x="220" y="126" width="52" height="24" />
      <text className="ill-label-small" x="246" y="142" textAnchor="middle">
        2.5 TOG
      </text>
      <text className="ill-label-small" x="200" y="432" textAnchor="middle">
        TWO-WAY ZIP · ORGANIC COTTON FILL
      </text>
    </svg>
  );
}

/* Plate 04 — folded blanket */

export function BlanketArt() {
  return (
    <svg
      className="ill ill-baby"
      viewBox="0 0 400 460"
      role="img"
      aria-label="Folded blanket drawing with bound edge, quilt grid and woven label"
    >
      <rect className="cloth-fold" x="66" y="124" width="268" height="220" rx="3" />
      <rect className="cloth-shadow" x="74" y="132" width="252" height="204" />
      <path className="cloth-fold" d="M 74 132 L 200 132 L 200 210 L 74 210 Z" />
      <path className="cloth-crease" d="M 74 210 H 326" fill="none" />
      <path
        className="cloth-stitch"
        d="M 80 138 H 320 M 80 332 H 320 M 80 138 V 332 M 320 138 V 332"
        fill="none"
        strokeDasharray={STITCH}
      />
      {Array.from({ length: 7 }, (_, i) => (
        <line key={`v${i}`} className="cloth-seam" x1={104 + i * 32} y1="218" x2={104 + i * 32} y2="328" />
      ))}
      {Array.from({ length: 3 }, (_, i) => (
        <line key={`h${i}`} className="cloth-seam" x1="80" y1={244 + i * 28} x2="320" y2={244 + i * 28} />
      ))}
      <rect className="cloth-label" x="240" y="286" width="60" height="26" />
      <text className="ill-label-small" x="270" y="303" textAnchor="middle">
        SMALL / 01
      </text>
      <text className="ill-label" x="200" y="178" textAnchor="middle">
        70 × 90
      </text>
      <text className="ill-label-small" x="200" y="386" textAnchor="middle">
        BOUND EDGE · ONE LAYER OF JERSEY
      </text>
      <line className="ill-dim" x1="66" y1="418" x2="334" y2="418" />
      <line className="ill-dim" x1="66" y1="412" x2="66" y2="424" />
      <line className="ill-dim" x1="334" y1="412" x2="334" y2="424" />
      <text className="ill-label-small" x="200" y="410" textAnchor="middle">
        90 CM
      </text>
    </svg>
  );
}

/* Closing: a bolt of cloth with its certification stamp. */

export function FabricBoltArt() {
  return (
    <svg
      className="ill ill-baby"
      viewBox="0 0 320 260"
      role="img"
      aria-label="A rolled bolt of organic cotton with a certification stamp"
    >
      <rect className="cloth-fold" x="52" y="70" width="216" height="120" rx="8" />
      <path className="cloth-crease" d="M 52 106 H 268 M 52 154 H 268" fill="none" />
      <ellipse className="cloth-cut" cx="52" cy="130" rx="24" ry="60" />
      <path className="cloth-seam" d="M 52 76 Q 34 130 52 184 M 52 90 Q 40 130 52 170" fill="none" />
      <path
        className="cloth-stitch"
        d="M 76 82 H 258 M 76 178 H 258"
        fill="none"
        strokeDasharray={STITCH}
      />
      <circle className="ill-stamp" cx="232" cy="130" r="30" />
      <text className="ill-label-small" x="232" y="126" textAnchor="middle">
        GOTS
      </text>
      <text className="ill-label-small" x="232" y="140" textAnchor="middle">
        190 GSM
      </text>
      <text className="ill-label-small" x="160" y="226" textAnchor="middle">
        KNITTED AND SEWN IN PORTO
      </text>
    </svg>
  );
}
