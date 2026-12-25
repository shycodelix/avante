/**
 * Original vector art for TABLE / NINE. Every frame on the page is drawn here
 * with plain SVG geometry: circles, paths, strokes, dots and repeated texture
 * lines. Nothing is imported from an image library or borrowed from a source.
 */

const C = {
  ink: "#14110f",
  surface: "#1c1815",
  cream: "#f0e7d7",
  muted: "#b2a697",
  rule: "#5a5046",
  wine: "#8e2a22",
  wineLight: "#d36a58",
};

function DotRing({
  cx,
  cy,
  r,
  count,
  size = 2,
  color = C.rule,
}: {
  cx: number;
  cy: number;
  r: number;
  count: number;
  size?: number;
  color?: string;
}) {
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        return (
          <circle
            key={i}
            cx={cx + Math.cos(a) * r}
            cy={cy + Math.sin(a) * r}
            r={size}
            fill={color}
          />
        );
      })}
    </g>
  );
}

function Hatch({
  x,
  y,
  width,
  height,
  gap = 7,
  color = C.rule,
  strokeWidth = 1,
  opacity = 1,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  gap?: number;
  color?: string;
  strokeWidth?: number;
  opacity?: number;
}) {
  const lines = Math.floor((width + height) / gap);
  return (
    <g opacity={opacity}>
      {Array.from({ length: lines }, (_, i) => (
        <line
          key={i}
          x1={x + i * gap}
          y1={y}
          x2={x + i * gap - height}
          y2={y + height}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      ))}
    </g>
  );
}

function PlateBase({ radius = 236 }: { radius?: number }) {
  return (
    <g>
      <circle cx={300} cy={300} r={radius} fill={C.surface} stroke={C.cream} strokeWidth={2} />
      <circle cx={300} cy={300} r={radius - 13} fill="none" stroke={C.rule} strokeWidth={1} />
      <circle
        cx={300}
        cy={300}
        r={radius - 28}
        fill="none"
        stroke={C.muted}
        strokeWidth={1}
        strokeDasharray="2 9"
        opacity={0.7}
      />
      <circle cx={300} cy={300} r={radius - 44} fill="none" stroke={C.rule} strokeWidth={1} />
      <DotRing cx={300} cy={300} r={radius - 20} count={48} size={1.5} color={C.rule} />
      <DotRing cx={300} cy={300} r={radius - 35} count={9} size={4} color={C.wineLight} />
    </g>
  );
}

function CourseComposition({ kind }: { kind: string }) {
  if (kind === "cocktail") {
    return (
      <g>
        <path d="M236 168 L364 168 L338 262 Q300 292 262 262 Z" fill="none" stroke={C.cream} strokeWidth={2} />
        <path d="M300 288 L300 396" stroke={C.cream} strokeWidth={2} />
        <ellipse cx={300} cy={398} rx={46} ry={8} fill="none" stroke={C.cream} strokeWidth={2} />
        <path d="M248 204 Q300 222 352 204 L340 254 Q300 278 260 254 Z" fill={C.wine} opacity={0.88} />
        <path d="M256 214 Q300 230 344 214" fill="none" stroke={C.cream} strokeWidth={1} opacity={0.55} />
        {/* Pear slice garnish */}
        <path d="M348 176 Q372 168 382 188 Q370 210 348 200 Z" fill={C.surface} stroke={C.cream} strokeWidth={1.5} />
        <path d="M356 182 Q368 180 374 190" fill="none" stroke={C.muted} strokeWidth={1} />
        <circle cx={360} cy={188} r={2.5} fill={C.wineLight} />
        {/* Smoked-salt rim ticks */}
        {Array.from({ length: 11 }, (_, i) => (
          <line
            key={i}
            x1={248 + i * 10.5}
            y1={168}
            x2={248 + i * 10.5}
            y2={160}
            stroke={C.cream}
            strokeWidth={1.2}
          />
        ))}
        <DotRing cx={300} cy={422} r={52} count={16} size={2} color={C.rule} />
      </g>
    );
  }

  if (kind === "oyster") {
    return (
      <g>
        {/* Three hinged shells with meat + green apple batons */}
        {[
          { x: 226, y: 268, rot: -18 },
          { x: 320, y: 248, rot: 14 },
          { x: 278, y: 348, rot: -4 },
        ].map((o, i) => (
          <g key={i} transform={`rotate(${o.rot} ${o.x} ${o.y})`}>
            <path
              d={`M${o.x - 52} ${o.y + 4} Q${o.x - 40} ${o.y - 28} ${o.x} ${o.y - 32} Q${o.x + 40} ${o.y - 28} ${o.x + 52} ${o.y + 4} Q${o.x} ${o.y + 30} ${o.x - 52} ${o.y + 4}`}
              fill={C.surface}
              stroke={C.cream}
              strokeWidth={2}
            />
            <path
              d={`M${o.x - 36} ${o.y} Q${o.x} ${o.y - 18} ${o.x + 36} ${o.y} Q${o.x} ${o.y + 16} ${o.x - 36} ${o.y}`}
              fill={C.muted}
              opacity={0.55}
            />
            <ellipse cx={o.x} cy={o.y + 2} rx={22} ry={12} fill={C.cream} opacity={0.85} />
            <path d={`M${o.x - 14} ${o.y} Q${o.x} ${o.y + 8} ${o.x + 14} ${o.y}`} fill="none" stroke={C.rule} strokeWidth={1} />
            {/* Hinge ridges */}
            <path d={`M${o.x - 44} ${o.y - 6} Q${o.x - 20} ${o.y - 22} ${o.x} ${o.y - 24}`} fill="none" stroke={C.rule} strokeWidth={1} />
          </g>
        ))}
        {/* Green apple batons */}
        {[
          { x: 372, y: 292, rot: 28 },
          { x: 390, y: 318, rot: 42 },
          { x: 368, y: 342, rot: 18 },
        ].map((a, i) => (
          <g key={i} transform={`rotate(${a.rot} ${a.x} ${a.y})`}>
            <rect x={a.x - 6} y={a.y - 22} width={12} height={44} fill={C.surface} stroke={C.cream} strokeWidth={1.5} />
            <line x1={a.x} y1={a.y - 18} x2={a.x} y2={a.y + 18} stroke={C.wineLight} strokeWidth={1} />
          </g>
        ))}
        <path d="M188 210 L204 194 M196 222 L218 204" stroke={C.cream} strokeWidth={1.4} />
      </g>
    );
  }

  if (kind === "beet") {
    return (
      <g>
        {/* Cut beet rounds with concentric rings + horseradish cream */}
        {[
          { x: 248, y: 270, r: 52 },
          { x: 348, y: 300, r: 44 },
          { x: 286, y: 368, r: 36 },
        ].map((b, i) => (
          <g key={i}>
            <circle cx={b.x} cy={b.y} r={b.r} fill={C.wine} opacity={0.92} />
            <circle cx={b.x} cy={b.y} r={b.r} fill="none" stroke={C.cream} strokeWidth={2} />
            {[0.72, 0.48, 0.28].map((s) => (
              <circle key={s} cx={b.x} cy={b.y} r={b.r * s} fill="none" stroke={C.cream} strokeWidth={1} opacity={0.7} />
            ))}
            {/* Radial cut lines */}
            {Array.from({ length: 8 }, (_, j) => {
              const a = (j / 8) * Math.PI * 2;
              return (
                <line
                  key={j}
                  x1={b.x + Math.cos(a) * 6}
                  y1={b.y + Math.sin(a) * 6}
                  x2={b.x + Math.cos(a) * (b.r - 8)}
                  y2={b.y + Math.sin(a) * (b.r - 8)}
                  stroke={C.cream}
                  strokeWidth={0.8}
                  opacity={0.45}
                />
              );
            })}
            <circle cx={b.x} cy={b.y} r={5} fill={C.cream} />
          </g>
        ))}
        {/* Horseradish cream quenelle */}
        <path d="M392 224 Q418 232 412 262 Q388 272 378 248 Z" fill={C.cream} stroke={C.rule} strokeWidth={1.5} />
        <path d="M386 236 Q400 242 404 254" fill="none" stroke={C.muted} strokeWidth={1} />
        {/* Microgreen stems */}
        <path d="M198 336 Q184 300 208 278 Q224 304 214 332" fill="none" stroke={C.cream} strokeWidth={1.5} />
        <path d="M204 332 L204 378 M190 352 L218 342" stroke={C.cream} strokeWidth={1} />
      </g>
    );
  }

  if (kind === "bread") {
    return (
      <g>
        {/* Sourdough loaf cross-section */}
        <path
          d="M190 268 Q300 220 410 268 L398 360 Q300 398 202 360 Z"
          fill={C.surface}
          stroke={C.cream}
          strokeWidth={2}
        />
        <path d="M210 278 Q300 242 390 278 L382 348 Q300 378 218 348 Z" fill="none" stroke={C.rule} strokeWidth={1.5} />
        {/* Crumb holes */}
        {[
          [250, 300],
          [290, 288],
          [330, 304],
          [270, 330],
          [318, 336],
          [360, 318],
        ].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={i % 2 ? 8 : 11} ry={i % 2 ? 6 : 8} fill="none" stroke={C.muted} strokeWidth={1} />
        ))}
        {/* Score marks on crust */}
        <path d="M230 256 Q300 238 370 256" fill="none" stroke={C.cream} strokeWidth={1.5} />
        <path d="M246 248 L254 262 M300 236 L300 252 M354 248 L346 262" stroke={C.cream} strokeWidth={1.2} />
        {/* Seaweed butter curl */}
        <path d="M360 214 Q392 206 400 236 Q378 258 352 240 Q360 224 360 214" fill={C.wine} stroke={C.cream} strokeWidth={1.5} />
        <Hatch x={358} y={218} width={36} height={28} gap={5} color={C.cream} strokeWidth={1} opacity={0.65} />
        <path d="M188 220 L214 206 M196 234 L226 220" stroke={C.cream} strokeWidth={1.2} />
      </g>
    );
  }

  if (kind === "duck") {
    return (
      <g>
        {/* Carved breast slices with fat cap + bone */}
        {[
          { x: 236, y: 286, rot: -16 },
          { x: 292, y: 300, rot: -2 },
          { x: 348, y: 314, rot: 14 },
        ].map((s, i) => (
          <g key={i} transform={`rotate(${s.rot} ${s.x} ${s.y})`}>
            <path
              d={`M${s.x - 50} ${s.y + 8} Q${s.x - 40} ${s.y - 22} ${s.x} ${s.y - 28} Q${s.x + 42} ${s.y - 18} ${s.x + 48} ${s.y + 10} Q${s.x} ${s.y + 26} ${s.x - 50} ${s.y + 8}`}
              fill={C.wine}
              opacity={0.9}
            />
            <path
              d={`M${s.x - 50} ${s.y + 8} Q${s.x - 40} ${s.y - 22} ${s.x} ${s.y - 28} Q${s.x + 42} ${s.y - 18} ${s.x + 48} ${s.y + 10} Q${s.x} ${s.y + 26} ${s.x - 50} ${s.y + 8}`}
              fill="none"
              stroke={C.cream}
              strokeWidth={2}
            />
            {/* Fat cap strip */}
            <path
              d={`M${s.x - 44} ${s.y - 10} Q${s.x} ${s.y - 24} ${s.x + 40} ${s.y - 8}`}
              fill="none"
              stroke={C.cream}
              strokeWidth={3}
              opacity={0.7}
            />
            <Hatch x={s.x - 36} y={s.y - 10} width={72} height={28} gap={8} color={C.cream} strokeWidth={1} opacity={0.4} />
          </g>
        ))}
        {/* Turnip rounds */}
        {[
          { x: 232, y: 372 },
          { x: 288, y: 386 },
          { x: 346, y: 374 },
        ].map((t, i) => (
          <g key={i}>
            <circle cx={t.x} cy={t.y} r={20} fill={C.surface} stroke={C.cream} strokeWidth={2} />
            <circle cx={t.x} cy={t.y} r={12} fill="none" stroke={C.muted} strokeWidth={1} />
            <circle cx={t.x} cy={t.y} r={4} fill={C.wineLight} />
          </g>
        ))}
        {/* Black garlic clove */}
        <path d="M394 236 Q418 250 404 278 Q382 268 394 236 Z" fill={C.ink} stroke={C.cream} strokeWidth={1.5} />
        <path d="M400 248 L408 262" stroke={C.muted} strokeWidth={1} />
      </g>
    );
  }

  if (kind === "fish") {
    return (
      <g>
        {/* Turbot fillet with visible flake lines + lemon + capers */}
        <path
          d="M178 300 Q240 248 360 256 Q430 264 422 310 Q400 352 300 358 Q210 352 178 300 Z"
          fill={C.surface}
          stroke={C.cream}
          strokeWidth={2}
        />
        {/* Flake / myomere lines */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M${210 + i * 32} ${292 - i * 2} Q${230 + i * 32} ${310} ${210 + i * 32} ${330 + i}`}
            fill="none"
            stroke={C.muted}
            strokeWidth={1.2}
          />
        ))}
        <path d="M200 292 Q300 270 400 292" fill="none" stroke={C.cream} strokeWidth={1} opacity={0.5} />
        {/* Brown butter pool */}
        <ellipse cx={300} cy={380} rx={78} ry={18} fill={C.wine} opacity={0.55} />
        <ellipse cx={300} cy={380} rx={78} ry={18} fill="none" stroke={C.cream} strokeWidth={1.5} />
        {/* Lemon pith crescent */}
        <path d="M386 328 A36 36 0 0 1 386 384" fill="none" stroke={C.cream} strokeWidth={3} />
        <path d="M386 334 A28 28 0 0 1 386 378" fill="none" stroke={C.wineLight} strokeWidth={1.5} />
        {/* Fried capers */}
        {[
          [248, 372],
          [276, 384],
          [308, 370],
          [338, 386],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={5} fill={C.surface} stroke={C.cream} strokeWidth={1.2} />
        ))}
      </g>
    );
  }

  if (kind === "celeriac") {
    return (
      <g>
        {/* Hay-roasted celeriac halves with cross-hatch flesh */}
        <path
          d="M210 300 Q248 220 300 230 Q300 300 300 370 Q248 380 210 300 Z"
          fill={C.surface}
          stroke={C.cream}
          strokeWidth={2}
        />
        <path
          d="M390 300 Q352 220 300 230 Q300 300 300 370 Q352 380 390 300 Z"
          fill={C.surface}
          stroke={C.cream}
          strokeWidth={2}
        />
        <Hatch x={220} y={250} width={70} height={110} gap={9} color={C.muted} strokeWidth={1} opacity={0.7} />
        <Hatch x={310} y={250} width={70} height={110} gap={9} color={C.muted} strokeWidth={1} opacity={0.7} />
        <path d="M300 236 L300 364" stroke={C.cream} strokeWidth={2} />
        {/* Cracked hazelnuts */}
        {[
          { x: 236, y: 380 },
          { x: 268, y: 392 },
          { x: 332, y: 390 },
          { x: 364, y: 378 },
        ].map((n, i) => (
          <g key={i}>
            <ellipse cx={n.x} cy={n.y} rx={12} ry={9} fill={C.wine} stroke={C.cream} strokeWidth={1.4} />
            <path d={`M${n.x - 6} ${n.y} L${n.x + 6} ${n.y}`} stroke={C.cream} strokeWidth={1} />
          </g>
        ))}
        {/* Hay strands */}
        <path d="M392 240 Q420 260 400 290 M404 236 Q430 258 412 286" fill="none" stroke={C.cream} strokeWidth={1.2} />
      </g>
    );
  }

  if (kind === "cheese") {
    return (
      <g>
        {/* Wedge with rind, paste holes, quince paste cubes */}
        <path d="M208 360 L208 248 L330 220 L330 330 Z" fill={C.surface} stroke={C.cream} strokeWidth={2} />
        <path d="M330 220 L408 258 L408 350 L330 330 Z" fill={C.wine} opacity={0.75} stroke={C.cream} strokeWidth={2} />
        <path d="M208 360 L330 330 L408 350 L292 382 Z" fill={C.surface} stroke={C.cream} strokeWidth={2} />
        {/* Rind edge */}
        <path d="M208 248 L330 220 L408 258" fill="none" stroke={C.wineLight} strokeWidth={3} />
        {/* Paste holes */}
        <circle cx={256} cy={286} r={7} fill="none" stroke={C.rule} strokeWidth={1.5} />
        <circle cx={282} cy={310} r={5} fill="none" stroke={C.rule} strokeWidth={1.5} />
        <circle cx={240} cy={328} r={4} fill="none" stroke={C.rule} strokeWidth={1.5} />
        <circle cx={356} cy={290} r={6} fill="none" stroke={C.cream} strokeWidth={1.5} />
        <circle cx={378} cy={312} r={4} fill="none" stroke={C.cream} strokeWidth={1.5} />
        {/* Quince paste cubes */}
        {[
          { x: 340, y: 372 },
          { x: 372, y: 384 },
          { x: 356, y: 400 },
        ].map((q, i) => (
          <rect key={i} x={q.x - 14} y={q.y - 14} width={28} height={28} fill={C.wineLight} stroke={C.cream} strokeWidth={1.5} opacity={0.9} />
        ))}
        <path d="M224 210 Q300 188 380 210" fill="none" stroke={C.cream} strokeWidth={1.3} />
      </g>
    );
  }

  if (kind === "leek") {
    return (
      <g>
        {/* Charred leek halves — white stem + green leaves */}
        {[
          { x: 248, y: 300, rot: -16 },
          { x: 340, y: 296, rot: 12 },
        ].map((l, i) => (
          <g key={i} transform={`rotate(${l.rot} ${l.x} ${l.y})`}>
            {/* White base */}
            <path
              d={`M${l.x - 18} ${l.y + 10} L${l.x + 18} ${l.y + 10} L${l.x + 22} ${l.y + 78} Q${l.x} ${l.y + 96} ${l.x - 22} ${l.y + 78} Z`}
              fill={C.cream}
              stroke={C.rule}
              strokeWidth={1.5}
              opacity={0.9}
            />
            {/* Green leaves */}
            <path
              d={`M${l.x - 16} ${l.y + 12} L${l.x - 22} ${l.y - 78} L${l.x - 4} ${l.y - 70} L${l.x - 2} ${l.y + 12} Z`}
              fill={C.surface}
              stroke={C.cream}
              strokeWidth={1.5}
            />
            <path
              d={`M${l.x + 2} ${l.y + 12} L${l.x + 4} ${l.y - 74} L${l.x + 22} ${l.y - 68} L${l.x + 16} ${l.y + 12} Z`}
              fill={C.surface}
              stroke={C.cream}
              strokeWidth={1.5}
            />
            <Hatch x={l.x - 20} y={l.y - 70} width={40} height={70} gap={10} color={C.wineLight} strokeWidth={2} opacity={0.7} />
            {/* Char marks */}
            <path d={`M${l.x - 10} ${l.y + 30} L${l.x + 10} ${l.y + 28} M${l.x - 12} ${l.y + 48} L${l.x + 12} ${l.y + 50}`} stroke={C.ink} strokeWidth={1.5} />
          </g>
        ))}
        {/* Pickled mustard seeds */}
        <circle cx={300} cy={384} r={28} fill="none" stroke={C.cream} strokeWidth={1.5} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <circle key={i} cx={300 + Math.cos(a) * 14} cy={384 + Math.sin(a) * 14} r={3.5} fill={C.wineLight} />;
        })}
        <circle cx={300} cy={384} r={3.5} fill={C.wine} />
      </g>
    );
  }

  // Cherry / buckwheat dessert
  return (
    <g>
      {/* Buckwheat bowl */}
      <path d="M198 360 Q210 268 300 250 Q390 268 402 360 Z" fill={C.surface} stroke={C.cream} strokeWidth={2} />
      <Hatch x={224} y={280} width={152} height={70} gap={8} color={C.muted} strokeWidth={1} opacity={0.65} />
      {/* Cultured cream */}
      <path
        d="M252 328 Q278 286 304 314 Q328 282 352 326 Q336 366 300 368 Q266 364 252 328 Z"
        fill={C.cream}
        opacity={0.95}
      />
      <path d="M278 318 Q300 300 322 324 M286 338 Q306 322 324 342" fill="none" stroke={C.rule} strokeWidth={1.3} />
      {/* Sour cherries with stems */}
      {[
        { x: 228, y: 300 },
        { x: 372, y: 292 },
        { x: 340, y: 360 },
        { x: 260, y: 372 },
      ].map((ch, i) => (
        <g key={i}>
          <circle cx={ch.x} cy={ch.y} r={15} fill={C.wine} stroke={C.cream} strokeWidth={1.5} />
          <circle cx={ch.x - 4} cy={ch.y - 4} r={3} fill={C.cream} opacity={0.35} />
          <path
            d={`M${ch.x} ${ch.y - 15} Q${ch.x + 12} ${ch.y - 36} ${ch.x + 24} ${ch.y - 28}`}
            fill="none"
            stroke={C.cream}
            strokeWidth={1.4}
          />
        </g>
      ))}
      <DotRing cx={300} cy={410} r={44} count={18} size={2} color={C.cream} />
    </g>
  );
}

export function CourseArt({ kind, className }: { kind: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="40 40 520 520"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Drawn course plate"
    >
      <PlateBase radius={252} />
      <CourseComposition kind={kind} />
    </svg>
  );
}

function MiniPlate({ kind, x, y, scale }: { kind: string; x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) translate(-300 -300)`}>
      <PlateBase radius={220} />
      <CourseComposition kind={kind} />
    </g>
  );
}

function FrameMarks() {
  return (
    <g stroke={C.rule} strokeWidth={1} fill="none">
      <rect x={12} y={12} width={296} height={356} />
      <path d="M12 40 L40 40 M12 340 L40 340 M280 12 L280 40 M280 340 L280 368" />
      <path d="M20 190 L28 190 M156 20 L156 28 M292 190 L300 190 M156 352 L156 360" />
      <DotRing cx={160} cy={190} r={128} count={28} size={1.2} color={C.rule} />
    </g>
  );
}

export function MovementArt({ kind, className }: { kind: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 380"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Drawn movement plate"
    >
      <FrameMarks />
      {kind === "cocktail" && <MiniPlate kind="cocktail" x={160} y={190} scale={0.42} />}
      {kind === "cold" && (
        <g>
          <MiniPlate kind="oyster" x={160} y={82} scale={0.19} />
          <MiniPlate kind="beet" x={92} y={228} scale={0.19} />
          <MiniPlate kind="bread" x={228} y={228} scale={0.19} />
        </g>
      )}
      {kind === "heat" && (
        <g>
          <MiniPlate kind="duck" x={96} y={108} scale={0.17} />
          <MiniPlate kind="fish" x={224} y={118} scale={0.17} />
          <MiniPlate kind="celeriac" x={160} y={188} scale={0.17} />
          <MiniPlate kind="cheese" x={108} y={278} scale={0.17} />
          <MiniPlate kind="leek" x={220} y={286} scale={0.17} />
        </g>
      )}
      {kind === "sweet" && <MiniPlate kind="cherry" x={160} y={190} scale={0.42} />}
      <g stroke={C.wineLight} strokeWidth={1.5}>
        <path d="M28 348 L84 348 M236 348 L292 348" />
        <path d="M28 344 L28 352 M84 344 L84 352 M236 344 L236 352 M292 344 L292 352" />
      </g>
    </svg>
  );
}

/** Overhead table setting used as the single memorable hero visual. */
export function TableSettingArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 620 620"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Overhead drawing of a set table with plate, glass and cutlery"
    >
      <defs>
        <pattern id="linen" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1={0} y1={0} x2={0} y2={10} stroke={C.rule} strokeWidth={0.7} opacity={0.55} />
        </pattern>
      </defs>
      <rect x={16} y={16} width={588} height={588} fill="url(#linen)" stroke={C.rule} strokeWidth={1} />
      <g stroke={C.rule} strokeWidth={1} fill="none">
        <path d="M16 54 L52 54 M16 566 L52 566 M568 16 L568 52 M568 568 L568 604" />
        <path d="M60 60 L60 100 M60 60 L100 60 M560 60 L520 60 M560 60 L560 100 M60 560 L100 560 M60 560 L60 520 M560 560 L520 560 M560 560 L560 520" />
      </g>

      <circle cx={310} cy={318} r={230} fill={C.surface} stroke={C.cream} strokeWidth={2.5} />
      <circle cx={310} cy={318} r={214} fill="none" stroke={C.rule} strokeWidth={1} />
      <circle cx={310} cy={318} r={196} fill="none" stroke={C.muted} strokeWidth={1} strokeDasharray="2 10" opacity={0.7} />
      <DotRing cx={310} cy={318} r={205} count={54} size={1.6} color={C.rule} />
      <DotRing cx={310} cy={318} r={176} count={9} size={5} color={C.wineLight} />
      <circle cx={310} cy={318} r={130} fill="none" stroke={C.rule} strokeWidth={1} />
      <Hatch x={250} y={286} width={120} height={64} gap={9} color={C.rule} strokeWidth={1} opacity={0.5} />

      <g stroke={C.cream} strokeWidth={2} fill="none">
        <path d="M104 172 L104 456" />
        <path d="M84 172 L84 232 M94 172 L94 232 M114 172 L114 232 M124 172 L124 232" />
        <path d="M84 232 Q104 246 124 232" />
      </g>
      <g stroke={C.cream} strokeWidth={2} fill="none">
        <path d="M516 172 L516 456" />
        <path d="M516 172 Q496 192 496 272 Q516 292 536 272 Q536 192 516 172 Z" />
      </g>

      <g stroke={C.cream} strokeWidth={2} fill="none">
        <path d="M470 72 L546 72 L530 148 Q508 168 486 148 Z" />
        <path d="M508 166 L508 226" />
        <ellipse cx={508} cy={230} rx={30} ry={6} />
        <path d="M482 112 Q508 124 534 112 L527 144 Q508 158 489 144 Z" fill={C.wine} opacity={0.85} />
        <DotRing cx={508} cy={128} r={10} count={6} size={1.5} color={C.cream} />
      </g>

      <g stroke={C.cream} strokeWidth={1.5} fill="none">
        <path d="M62 490 L164 462 L196 552 L94 580 Z" />
        <path d="M94 462 L128 552 M164 462 L130 552 M62 490 L164 520 M94 580 L196 550" />
        <path d="M128 552 L128 576" stroke={C.wineLight} strokeWidth={2} />
      </g>

      <g stroke={C.cream} strokeWidth={2} fill="none">
        <path d="M96 82 L156 82 L168 156 Q126 178 84 156 Z" />
        <path d="M120 82 L120 66 L148 66 L148 82" />
        <path d="M92 124 Q126 138 160 124" stroke={C.rule} strokeWidth={1} />
        <DotRing cx={126} cy={140} r={14} count={9} size={1.5} color={C.muted} />
      </g>

      <g stroke={C.wineLight} strokeWidth={1.2} fill="none">
        <path d="M16 596 L604 596 M16 590 L16 602 M604 590 L604 602" />
        <path d="M236 596 L236 608 M310 596 L310 608 M384 596 L384 608" />
      </g>
    </svg>
  );
}

/** Diagram of the counter, twelve tables and forty-two seats. */
export function RoomPlanArt({ className }: { className?: string }) {
  const tables = Array.from({ length: 12 }, (_, i) => ({
    x: 84 + (i % 4) * 128,
    y: 152 + Math.floor(i / 4) * 96,
  }));

  return (
    <svg
      className={className}
      viewBox="0 0 560 440"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Floor plan of the forty-two seat room"
    >
      <rect x={20} y={20} width={520} height={400} fill="none" stroke={C.cream} strokeWidth={2} />
      <g stroke={C.rule} strokeWidth={1}>
        {Array.from({ length: 11 }, (_, i) => (
          <line key={i} x1={40 + i * 48} y1={20} x2={40 + i * 48} y2={420} opacity={0.35} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={20} y1={40 + i * 48} x2={540} y2={40 + i * 48} opacity={0.35} />
        ))}
      </g>

      <rect x={188} y={36} width={184} height={34} fill={C.wine} opacity={0.75} />
      <path d="M188 53 L372 53" stroke={C.cream} strokeWidth={1} strokeDasharray="3 7" />
      <rect x={140} y={78} width={280} height={20} fill="none" stroke={C.cream} strokeWidth={1.5} />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={154 + i * 23} cy={74} r={6} fill={C.surface} stroke={C.cream} strokeWidth={1.5} />
      ))}

      {tables.map((t, i) => (
        <g key={i}>
          <circle cx={t.x} cy={t.y} r={22} fill={C.surface} stroke={C.cream} strokeWidth={1.5} />
          <circle cx={t.x} cy={t.y} r={12} fill="none" stroke={C.rule} strokeWidth={1} />
          <circle cx={t.x - 30} cy={t.y} r={6} fill={C.rule} />
          <circle cx={t.x + 30} cy={t.y} r={6} fill={C.rule} />
          {i % 2 === 0 && <circle cx={t.x} cy={t.y - 30} r={6} fill={C.rule} />}
        </g>
      ))}

      <path d="M20 334 L20 390" stroke={C.ink} strokeWidth={6} />
      <path d="M20 336 A56 56 0 0 1 76 390" fill="none" stroke={C.wineLight} strokeWidth={1.5} strokeDasharray="4 5" />

      <g stroke={C.wineLight} strokeWidth={1} fill="none">
        <path d="M20 428 L540 428 M20 422 L20 434 M540 422 L540 434" />
        <path d="M548 20 L548 420 M542 20 L554 20 M542 420 L554 420" />
      </g>
      <DotRing cx={280} cy={220} r={188} count={32} size={1.3} color={C.rule} />
    </svg>
  );
}

/** Service clock with twelve ticks and a hand driven by scroll progress. */
export function ClockArt({ progress, className }: { progress: number; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" role="img" aria-label="Service clock">
      <circle cx={50} cy={50} r={47} fill={C.surface} stroke={C.cream} strokeWidth={1.5} />
      <circle cx={50} cy={50} r={39} fill="none" stroke={C.rule} strokeWidth={1} />
      <g stroke={C.cream} strokeWidth={1}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
          const inner = i % 3 === 0 ? 33 : 37;
          return (
            <line
              key={i}
              x1={50 + Math.cos(a) * inner}
              y1={50 + Math.sin(a) * inner}
              x2={50 + Math.cos(a) * 43}
              y2={50 + Math.sin(a) * 43}
            />
          );
        })}
      </g>
      <g transform={`rotate(${-125 + 360 * progress} 50 50)`}>
        <path d="M50 50 L50 17" stroke={C.wineLight} strokeWidth={2.5} />
        <path d="M50 50 L50 62" stroke={C.muted} strokeWidth={2} />
      </g>
      <circle cx={50} cy={50} r={4} fill={C.wineLight} />
      <DotRing cx={50} cy={50} r={45} count={24} size={1} color={C.rule} />
    </svg>
  );
}

/** Small plate-and-cutlery mark used to close the page. */
export function ClosingMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" role="img" aria-label="Plate and cutlery mark">
      <circle cx={100} cy={100} r={78} fill="none" stroke={C.rule} strokeWidth={1} />
      <circle cx={100} cy={100} r={64} fill="none" stroke={C.cream} strokeWidth={2} />
      <DotRing cx={100} cy={100} r={71} count={30} size={1.6} color={C.rule} />
      <path d="M44 40 L44 160 M36 40 L36 78 M52 40 L52 78" stroke={C.cream} strokeWidth={1.5} fill="none" />
      <path d="M156 40 L156 160 M156 40 Q144 60 144 104 Q156 116 168 104 Q168 60 156 40 Z" stroke={C.cream} strokeWidth={1.5} fill="none" />
      <circle cx={100} cy={100} r={30} fill={C.wine} opacity={0.8} />
      <DotRing cx={100} cy={100} r={14} count={9} size={2} color={C.cream} />
    </svg>
  );
}
