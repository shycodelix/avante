/**
 * Original vector art for NORTH / SOUTH. Postcards, panoramas, the route map,
 * stamps and small icons are all drawn here with plain SVG geometry — shapes,
 * strokes, repeated texture lines and dots. No images are imported or borrowed.
 */

const C = {
  paper: "#f3ead8",
  cream: "#ebe2cd",
  ink: "#171b20",
  muted: "#564f44",
  rule: "#c2b6a0",
  accent: "#1a4f8c",
  stamp: "#b84a2f",
  sky: "#d7e2ec",
};

function Lines({
  x,
  y,
  width,
  count,
  gap = 8,
  color = C.rule,
  strokeWidth = 1,
  opacity = 1,
}: {
  x: number;
  y: number;
  width: number;
  count: number;
  gap?: number;
  color?: string;
  strokeWidth?: number;
  opacity?: number;
}) {
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => (
        <line
          key={i}
          x1={x}
          y1={y + i * gap}
          x2={x + width}
          y2={y + i * gap}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      ))}
    </g>
  );
}

function Dots({
  cx,
  cy,
  r,
  count,
  size = 1.6,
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
          <circle key={i} cx={cx + Math.cos(a) * r} cy={cy + Math.sin(a) * r} r={size} fill={color} />
        );
      })}
    </g>
  );
}

function PostcardFrame() {
  return (
    <g fill="none">
      <rect x={14} y={14} width={452} height={572} stroke={C.ink} strokeWidth={1.5} />
      <rect x={24} y={24} width={432} height={552} stroke={C.rule} strokeWidth={1} strokeDasharray="2 7" />
      <path d="M14 56 L48 56 M14 544 L48 544 M432 14 L432 48 M432 552 L432 586" stroke={C.accent} strokeWidth={2} />
      <Dots cx={240} cy={300} r={196} count={36} size={1} color={C.rule} />
    </g>
  );
}

function StampCorner({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={72} height={82} fill={C.paper} stroke={C.ink} strokeWidth={1.5} strokeDasharray="4 4" />
      <rect x={7} y={7} width={58} height={68} fill="none" stroke={C.rule} strokeWidth={1} />
      <circle cx={36} cy={32} r={16} fill={C.accent} />
      <path d="M10 60 L28 44 L42 56 L54 46 L62 60 Z" fill={C.ink} />
      <Lines x={10} y={68} width={52} count={2} gap={4} color={C.ink} strokeWidth={1} />
      <g fill="none" stroke={C.stamp} strokeWidth={1.5} opacity={0.9}>
        <circle cx={58} cy={18} r={14} strokeDasharray="2 4" />
        <path d="M44 12 Q58 4 70 12" />
      </g>
    </g>
  );
}

/** Portrait postcard scenes, one for each destination on the route. */
export function DestinationPostcard({ place, className }: { place: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 480 600"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Drawn postcard of ${place}`}
    >
      <rect width={480} height={600} fill={C.paper} />
      {place === "reykjavik" && (
        <g>
          <rect x={24} y={24} width={432} height={270} fill={C.sky} />
          <Lines x={36} y={52} width={408} count={13} gap={18} color={C.accent} strokeWidth={1} opacity={0.35} />
          <circle cx={376} cy={96} r={30} fill={C.accent} />
          <Dots cx={376} cy={96} r={42} count={12} size={2} color={C.accent} />
          <path d="M24 294 L24 214 L96 152 L146 210 L208 118 L282 224 L336 166 L456 258 L456 294 Z" fill={C.ink} />
          <path d="M208 118 L244 164 L208 158 L180 168 Z" fill={C.paper} />
          <path d="M96 152 L118 184 L82 180 Z" fill={C.paper} />
          <path d="M336 166 L366 204 L326 198 Z" fill={C.paper} />
          <Lines x={196} y={178} width={30} count={5} gap={9} color={C.paper} strokeWidth={1} opacity={0.6} />
          <rect x={24} y={294} width={432} height={210} fill={C.cream} />
          <Lines x={36} y={310} width={408} count={16} gap={12} color={C.accent} strokeWidth={1} opacity={0.55} />
          <path d="M92 396 L132 326 L166 396 Z" fill={C.accent} opacity={0.85} />
          <path d="M132 326 L158 366 L118 366 Z" fill={C.paper} />
          <path d="M300 414 L346 330 L388 414 Z" fill={C.accent} opacity={0.7} />
          <path d="M346 330 L368 376 L326 376 Z" fill={C.paper} />
          <path d="M24 502 Q130 470 240 504 Q356 540 456 500 L456 552 L24 552 Z" fill={C.ink} />
          <Lines x={36} y={510} width={408} count={5} gap={8} color={C.paper} strokeWidth={1} opacity={0.45} />
          <path d="M62 122 q9 -9 18 0 q9 -9 18 0 M342 84 q7 -7 14 0 q7 -7 14 0" fill="none" stroke={C.ink} strokeWidth={2} />
          <PostcardFrame />
          <StampCorner x={358} y={40} />
        </g>
      )}

      {place === "lisbon" && (
        <g>
          <rect x={24} y={24} width={432} height={560} fill={C.cream} />
          <rect x={60} y={70} width={360} height={306} fill={C.paper} stroke={C.ink} strokeWidth={2} />
          {Array.from({ length: 15 }, (_, i) => (
            <g key={i}>
              <rect
                x={82 + (i % 3) * 112}
                y={100 + Math.floor(i / 3) * 54}
                width={64}
                height={38}
                fill={i % 4 === 1 ? C.accent : C.ink}
              />
              <path
                d={`M${82 + (i % 3) * 112} ${100 + Math.floor(i / 3) * 54} q32 -26 64 0`}
                fill="none"
                stroke={C.ink}
                strokeWidth={1.5}
              />
              <path
                d={`M${114 + (i % 3) * 112} ${100 + Math.floor(i / 3) * 54} L${114 + (i % 3) * 112} ${138 + Math.floor(i / 3) * 54}`}
                stroke={C.paper}
                strokeWidth={1}
              />
            </g>
          ))}
          <rect x={24} y={388} width={432} height={74} fill={C.accent} />
          {Array.from({ length: 11 }, (_, i) => (
            <g key={i} transform={`translate(${36 + i * 40} 398)`}>
              <path d="M0 26 L14 0 L28 26 L14 52 Z" fill="none" stroke={C.paper} strokeWidth={1.5} />
              <circle cx={14} cy={26} r={5} fill={C.paper} />
            </g>
          ))}
          <path d="M24 462 L456 462 L456 504 L24 504 Z" fill={C.ink} />
          <rect x={92} y={470} width={292} height={26} fill={C.paper} />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={106 + i * 46} y={474} width={30} height={18} fill={C.accent} />
          ))}
          <circle cx={132} cy={500} r={11} fill={C.ink} stroke={C.paper} strokeWidth={2} />
          <circle cx={350} cy={500} r={11} fill={C.ink} stroke={C.paper} strokeWidth={2} />
          <path d="M60 70 q180 -50 360 0" fill="none" stroke={C.ink} strokeWidth={1.5} strokeDasharray="5 6" />
          <path d="M240 70 L240 44 M214 44 L266 44" stroke={C.ink} strokeWidth={1.5} />
          <rect x={24} y={504} width={432} height={72} fill={C.sky} />
          <Lines x={36} y={516} width={408} count={6} gap={10} color={C.accent} strokeWidth={1} opacity={0.5} />
          <path d="M24 540 Q120 522 216 540 Q320 560 456 532 L456 552 L24 552 Z" fill={C.ink} opacity={0.7} />
          <PostcardFrame />
          <StampCorner x={358} y={40} />
        </g>
      )}

      {place === "kyoto" && (
        <g>
          <rect x={24} y={24} width={432} height={560} fill={C.paper} />
          <circle cx={366} cy={112} r={46} fill={C.accent} />
          <Dots cx={366} cy={112} r={62} count={16} size={2} color={C.accent} />
          <path d="M24 288 L24 210 L110 154 L176 214 L246 138 L326 216 L456 166 L456 288 Z" fill="none" stroke={C.rule} strokeWidth={2} />
          <Lines x={44} y={228} width={392} count={7} gap={10} color={C.rule} strokeWidth={1} opacity={0.7} />
          <rect x={112} y={228} width={256} height={16} fill={C.ink} />
          <rect x={104} y={214} width={272} height={10} fill={C.ink} />
          <rect x={136} y={244} width={22} height={246} fill={C.ink} />
          <rect x={322} y={244} width={22} height={246} fill={C.ink} />
          <rect x={126} y={276} width={228} height={9} fill={C.ink} />
          <rect x={24} y={490} width={432} height={86} fill={C.cream} />
          <Lines x={40} y={506} width={400} count={7} gap={10} color={C.accent} strokeWidth={1} opacity={0.5} />
          {Array.from({ length: 6 }, (_, i) => (
            <ellipse key={i} cx={110 + i * 54} cy={520 + (i % 2) * 22} rx={20} ry={9} fill={C.paper} stroke={C.ink} strokeWidth={1.5} />
          ))}
          {[
            { x: 84, y: 344 },
            { x: 396, y: 344 },
          ].map((l, i) => (
            <g key={i}>
              <rect x={l.x - 10} y={l.y} width={20} height={34} fill={C.ink} />
              <path d={`M${l.x - 16} ${l.y} L${l.x + 16} ${l.y} L${l.x + 10} ${l.y - 12} L${l.x - 10} ${l.y - 12} Z`} fill={C.accent} stroke={C.ink} strokeWidth={1.5} />
              <Lines x={l.x - 8} y={l.y + 6} width={16} count={3} gap={8} color={C.paper} strokeWidth={1} />
            </g>
          ))}
          {[
            { x: 70, y: 146 },
            { x: 420, y: 210 },
            { x: 266, y: 348 },
          ].map((m, i) => (
            <path
              key={i}
              d={`M${m.x} ${m.y} l10 -12 l10 12 l-4 0 l8 12 l-14 -8 l-14 8 l8 -12 Z`}
              fill={i === 1 ? C.accent : C.ink}
              opacity={0.85}
            />
          ))}
          <PostcardFrame />
          <StampCorner x={358} y={40} />
        </g>
      )}
    </svg>
  );
}

/** Wide panoramas used as the stacked, pinned destination scenes. */
export function DestinationPanorama({ place, className }: { place: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 360"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Drawn panorama of ${place}`}
    >
      <rect width={1200} height={360} fill={C.paper} />
      {place === "reykjavik" && (
        <g>
          <rect width={1200} height={196} fill={C.sky} />
          <Lines x={20} y={30} width={1160} count={9} gap={18} color={C.accent} strokeWidth={1} opacity={0.35} />
          <circle cx={980} cy={62} r={34} fill={C.accent} />
          <path d="M0 196 L0 116 L132 48 L226 132 L348 34 L486 152 L612 78 L760 168 L900 92 L1044 174 L1200 108 L1200 196 Z" fill={C.ink} />
          <path d="M348 34 L396 92 L348 84 L308 96 Z M132 48 L168 100 L106 94 Z" fill={C.paper} />
          <rect y={196} width={1200} height={164} fill={C.cream} />
          <Lines x={20} y={214} width={1160} count={13} gap={12} color={C.accent} strokeWidth={1} opacity={0.5} />
          <path d="M170 316 L232 214 L286 316 Z M840 322 L902 220 L964 322 Z" fill={C.accent} opacity={0.8} />
          <path d="M232 214 L266 274 L200 274 Z M902 220 L936 280 L870 280 Z" fill={C.paper} />
          <path d="M0 330 Q300 306 600 332 Q900 358 1200 322 L1200 360 L0 360 Z" fill={C.ink} />
          <Lines x={20} y={336} width={1160} count={4} gap={7} color={C.paper} strokeWidth={1} opacity={0.5} />
        </g>
      )}
      {place === "lisbon" && (
        <g>
          <rect width={1200} height={360} fill={C.cream} />
          <path d="M0 232 L0 84 Q300 40 600 84 Q900 128 1200 72 L1200 232 Z" fill={C.paper} stroke={C.ink} strokeWidth={2} />
          {Array.from({ length: 24 }, (_, i) => (
            <g key={i}>
              <rect x={26 + i * 48} y={106 + (i % 2) * 8} width={30} height={44} fill={i % 5 === 2 ? C.accent : C.ink} />
              <path d={`M${26 + i * 48} ${106 + (i % 2) * 8} q15 -18 30 0`} fill="none" stroke={C.ink} strokeWidth={1.5} />
            </g>
          ))}
          <rect y={232} width={1200} height={52} fill={C.accent} />
          {Array.from({ length: 30 }, (_, i) => (
            <path key={i} d={`M${i * 40 + 4} 282 L${i * 40 + 24} 238 L${i * 40 + 44} 282 L${i * 40 + 24} 326 Z`} fill="none" stroke={C.paper} strokeWidth={1.3} />
          ))}
          <rect y={288} width={1200} height={36} fill={C.ink} />
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={30 + i * 100} y={296} width={64} height={20} fill={C.accent} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx={70 + i * 200} cy={326} r={12} fill={C.ink} stroke={C.paper} strokeWidth={2} />
          ))}
          <rect y={324} width={1200} height={36} fill={C.sky} />
          <Lines x={20} y={330} width={1160} count={4} gap={8} color={C.accent} strokeWidth={1} opacity={0.6} />
        </g>
      )}
      {place === "kyoto" && (
        <g>
          <rect width={1200} height={360} fill={C.paper} />
          <circle cx={180} cy={82} r={44} fill={C.accent} />
          <Dots cx={180} cy={82} r={62} count={14} size={2} color={C.accent} />
          <path d="M0 236 L0 150 L180 82 L330 154 L500 96 L680 170 L860 104 L1030 170 L1200 120 L1200 236 Z" fill="none" stroke={C.rule} strokeWidth={2} />
          <Lines x={20} y={182} width={1160} count={6} gap={10} color={C.rule} strokeWidth={1} opacity={0.8} />
          <rect x={430} y={152} width={340} height={20} fill={C.ink} />
          <rect x={414} y={136} width={372} height={12} fill={C.ink} />
          <rect x={462} y={172} width={26} height={164} fill={C.ink} />
          <rect x={712} y={172} width={26} height={164} fill={C.ink} />
          <rect x={448} y={212} width={304} height={11} fill={C.ink} />
          <rect y={336} width={1200} height={24} fill={C.cream} />
          <Lines x={20} y={300} width={1160} count={5} gap={9} color={C.accent} strokeWidth={1} opacity={0.55} />
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${40 + i * 84} ${298} l10 -12 l10 12 l-4 0 l8 12 l-14 -8 l-14 8 l8 -12 Z`} fill={i % 3 === 0 ? C.accent : C.ink} opacity={0.8} />
          ))}
          <circle cx={1030} cy={268} r={22} fill={C.accent} stroke={C.ink} strokeWidth={2} />
          <Lines x={1022} y={262} width={16} count={3} gap={7} color={C.paper} strokeWidth={1} />
        </g>
      )}
      <g stroke={C.ink} strokeWidth={1} fill="none" opacity={0.6}>
        <rect x={14} y={14} width={1172} height={332} />
        <path d="M14 46 L52 46 M14 314 L52 314 M1148 14 L1148 52 M1148 308 L1148 346" />
      </g>
    </svg>
  );
}

/** Route map with a graticule, landmasses, pins and a scroll-drawn spine. */
export function RouteMapArt({ progress, className }: { progress: number; className?: string }) {
  const p = Math.min(1, Math.max(0, progress));
  return (
    <svg
      className={className}
      viewBox="0 0 1200 340"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Map of the route from Reykjavik through Lisbon to Kyoto"
    >
      <rect width={1200} height={340} fill={C.paper} />
      <g stroke={C.rule} strokeWidth={1} strokeDasharray="2 9" opacity={0.8}>
        {Array.from({ length: 13 }, (_, i) => (
          <line key={`v${i}`} x1={40 + i * 96} y1={16} x2={40 + i * 96} y2={324} />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <line key={`h${i}`} x1={16} y1={40 + i * 66} x2={1184} y2={40 + i * 66} />
        ))}
      </g>

      {/* Recognisable coastlines: Iceland, Iberia, Japan — not abstract blobs */}
      <g fill={C.cream} stroke={C.rule} strokeWidth={1.5}>
        {/* Iceland — lobed island with fjords on the north and west */}
        <path d="M78 118 C92 96 118 86 148 84 C176 82 198 90 214 104 C232 98 248 108 252 124 C248 142 236 152 214 158 C198 168 176 172 152 168 C128 174 104 164 90 148 C78 138 72 128 78 118 Z" />
        <path d="M118 92 C126 86 138 88 144 96 M168 88 C176 82 188 86 192 96 M210 118 C218 112 228 118 226 128" fill="none" stroke={C.rule} strokeWidth={1} opacity={0.7} />
        {/* Iberian peninsula — Spain/Portugal silhouette pointing southwest */}
        <path d="M268 168 C292 152 318 148 348 152 C378 148 404 158 422 176 C436 194 440 218 432 242 C420 268 396 286 368 290 C340 296 312 286 292 268 C274 250 262 228 258 204 C254 186 258 176 268 168 Z" />
        <path d="M286 210 C300 198 318 204 322 220 M350 176 C362 168 378 174 384 190 M400 230 C412 222 424 232 418 248" fill="none" stroke={C.accent} strokeWidth={1} opacity={0.5} />
        {/* Japan archipelago — Honshu arc with Hokkaido and Kyushu hints */}
        <path d="M780 96 C804 78 836 74 868 82 C900 78 936 90 962 108 C948 128 920 138 892 134 C864 142 834 136 812 120 C792 112 780 106 780 96 Z" />
        <path d="M900 134 C928 128 958 140 978 162 C994 184 1002 214 988 236 C968 252 940 248 920 232 C900 214 888 186 892 162 C894 148 896 140 900 134 Z" />
        <path d="M968 248 C986 242 1010 252 1024 272 C1032 290 1024 308 1002 312 C980 314 960 300 954 280 C950 262 956 252 968 248 Z" />
        <path d="M1048 118 C1072 108 1100 116 1116 136 C1124 154 1112 172 1090 176 C1068 178 1048 164 1044 144 C1042 130 1044 122 1048 118 Z" />
      </g>
      <g fill="none" stroke={C.accent} strokeWidth={1} opacity={0.45}>
        <path d="M96 120 C130 100 170 98 210 118 M290 190 C330 170 380 178 418 210 M820 112 C880 100 940 120 980 170 M990 210 C1020 230 1040 270 1010 300" />
      </g>

      {/* route: base dashed line, accent line drawn by scroll */}
      <path
        d="M158 126 Q250 250 340 228 Q620 170 960 176"
        fill="none"
        stroke={C.rule}
        strokeWidth={3}
        strokeDasharray="6 10"
      />
      <path
        d="M158 126 Q250 250 340 228 Q620 170 960 176"
        fill="none"
        stroke={C.accent}
        strokeWidth={4}
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={100 * (1 - p)}
      />

      {[
        { x: 158, y: 126 },
        { x: 340, y: 228 },
        { x: 960, y: 176 },
      ].map((pin, i) => (
        <g key={i}>
          <circle cx={pin.x} cy={pin.y} r={17} fill={C.paper} stroke={C.ink} strokeWidth={2} />
          <circle cx={pin.x} cy={pin.y} r={7} fill={i / 2 <= p ? C.accent : C.paper} stroke={C.accent} strokeWidth={2} />
          <path d={`M${pin.x} ${pin.y - 17} L${pin.x} ${pin.y - 34} L${pin.x + 44} ${pin.y - 34}`} fill="none" stroke={C.ink} strokeWidth={1} />
          <Dots cx={pin.x} cy={pin.y} r={25} count={16} size={1.4} color={C.rule} />
        </g>
      ))}

      {/* compass rose and scale bar */}
      <g transform="translate(1122 58)" stroke={C.ink} strokeWidth={1.5} fill="none">
        <circle r={26} />
        <circle r={18} strokeDasharray="2 5" />
        <path d="M0 -32 L0 32 M-32 0 L32 0" />
        <path d="M0 -26 L7 -4 L0 0 L-7 -4 Z" fill={C.accent} />
      </g>
      <g transform="translate(60 302)" stroke={C.ink} strokeWidth={1.5}>
        <path d="M0 0 L120 0 M0 -6 L0 6 M60 -5 L60 5 M120 -6 L120 6" fill="none" />
        <rect x={0} y={-3} width={60} height={6} fill={C.accent} />
      </g>
      <g stroke={C.ink} strokeWidth={1} fill="none" opacity={0.7}>
        <path d="M16 16 L56 16 M16 16 L16 56 M1184 16 L1144 16 M1184 16 L1184 56 M16 324 L56 324 M16 324 L16 284 M1184 324 L1144 324 M1184 324 L1184 284" />
      </g>
    </svg>
  );
}

/** Perforated postage stamp with a cancellation mark. */
export function StampArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 220"
      role="img"
      aria-label="NORTH / SOUTH postage stamp"
    >
      <rect x={12} y={12} width={196} height={196} fill={C.paper} stroke={C.ink} strokeWidth={2} strokeDasharray="5 6" />
      <rect x={24} y={24} width={172} height={172} fill={C.cream} stroke={C.rule} strokeWidth={1} />
      <circle cx={110} cy={92} r={38} fill={C.accent} />
      <path d="M46 154 L86 112 L116 142 L148 118 L176 150 Z" fill={C.ink} />
      <Lines x={46} y={160} width={130} count={4} gap={8} color={C.ink} strokeWidth={1} />
      <g fill="none" stroke={C.accent} strokeWidth={2} opacity={0.85}>
        <circle cx={170} cy={58} r={26} strokeDasharray="3 5" />
        <path d="M142 46 Q170 30 196 48 M140 58 Q170 42 198 60 M142 70 Q170 54 196 72" />
      </g>
      <Dots cx={110} cy={110} r={96} count={28} size={1.5} color={C.rule} />
    </svg>
  );
}

/** Stack of three postcards with an airmail border, used in the hero. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 520 600"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Three drawn postcards with a postage stamp"
    >
      <g transform="rotate(-9 260 300)">
        <rect x={92} y={74} width={336} height={430} fill={C.ink} />
        <rect x={100} y={82} width={320} height={414} fill={C.cream} />
        <path d="M100 94 L420 94 M100 106 L420 106 M100 472 L420 472 M100 484 L420 484" stroke={C.accent} strokeWidth={5} strokeDasharray="16 12" />
        <circle cx={260} cy={270} r={70} fill={C.accent} opacity={0.9} />
        <path d="M110 380 L180 300 L238 356 L310 286 L410 372 L410 462 L110 462 Z" fill={C.sky} />
        <Lines x={120} y={396} width={280} count={6} gap={10} color={C.accent} strokeWidth={1.5} />
      </g>
      <g transform="rotate(5 260 300)">
        <rect x={72} y={104} width={336} height={430} fill={C.ink} />
        <rect x={80} y={112} width={320} height={414} fill={C.paper} />
        <path d="M80 124 L400 124 M80 136 L400 136 M80 502 L400 502 M80 514 L400 514" stroke={C.accent} strokeWidth={5} strokeDasharray="16 12" />
        <g fill={C.ink}>
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={108 + (i % 4) * 74} y={172 + Math.floor(i / 4) * 62} width={48} height={40} />
          ))}
        </g>
        <rect x={80} y={372} width={320} height={52} fill={C.accent} />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${88 + i * 40} 424 L${108 + i * 40} 378 L${128 + i * 40} 424 Z`} fill="none" stroke={C.paper} strokeWidth={1.5} />
        ))}
        <rect x={80} y={424} width={320} height={102} fill={C.sky} />
        <Lines x={92} y={436} width={296} count={7} gap={11} color={C.accent} strokeWidth={1.5} />
      </g>
      <g transform="rotate(-2 260 300)">
        <rect x={88} y={122} width={344} height={430} fill={C.ink} />
        <rect x={96} y={130} width={328} height={414} fill={C.paper} />
        <path d="M96 142 L424 142 M96 154 L424 154 M96 520 L424 520 M96 532 L424 532" stroke={C.accent} strokeWidth={5} strokeDasharray="16 12" />
        <circle cx={356} cy={206} r={34} fill={C.accent} />
        <path d="M96 306 L424 306" stroke={C.rule} strokeWidth={1.5} strokeDasharray="3 7" />
        <rect x={174} y={232} width={172} height={14} fill={C.ink} />
        <rect x={164} y={218} width={192} height={9} fill={C.ink} />
        <rect x={190} y={246} width={18} height={220} fill={C.ink} />
        <rect x={314} y={246} width={18} height={220} fill={C.ink} />
        <path d="M96 466 Q160 442 224 466 Q300 492 424 454 L424 544 L96 544 Z" fill={C.sky} />
        <Lines x={108} y={478} width={304} count={6} gap={10} color={C.accent} strokeWidth={1.5} />
      </g>
      <g transform="translate(372 402) scale(0.62)">
        <rect x={0} y={0} width={196} height={196} fill={C.paper} stroke={C.ink} strokeWidth={3} strokeDasharray="6 7" />
        <rect x={14} y={14} width={168} height={168} fill={C.cream} stroke={C.rule} strokeWidth={2} />
        <circle cx={98} cy={78} r={34} fill={C.accent} />
        <path d="M28 150 L74 102 L108 134 L142 108 L168 148 Z" fill={C.ink} />
        <g fill="none" stroke={C.accent} strokeWidth={3} opacity={0.9}>
          <circle cx={150} cy={50} r={24} strokeDasharray="3 6" />
          <path d="M124 42 Q150 26 174 42 M124 54 Q150 38 176 54" />
        </g>
      </g>
    </svg>
  );
}

/** Small route sketch for the approach section. */
export function CompassArt({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 240"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Sketch of a three-stop route"
    >
      <rect x={12} y={12} width={296} height={216} fill="none" stroke={C.ink} strokeWidth={1.5} />
      <g stroke={C.rule} strokeWidth={1} strokeDasharray="2 7">
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={24 + i * 46} y1={12} x2={24 + i * 46} y2={228} />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <line key={i} x1={12} y1={32 + i * 46} x2={308} y2={32 + i * 46} />
        ))}
      </g>
      <path d="M58 172 Q96 226 132 194 Q210 132 262 84" fill="none" stroke={C.rule} strokeWidth={2} strokeDasharray="5 8" />
      <path d="M58 172 Q96 226 132 194 Q210 132 262 84" fill="none" stroke={C.accent} strokeWidth={3} pathLength={100} strokeDasharray="100" strokeDashoffset={22} />
      {[
        { x: 58, y: 172 },
        { x: 132, y: 194 },
        { x: 262, y: 84 },
      ].map((pin, i) => (
        <g key={i}>
          <circle cx={pin.x} cy={pin.y} r={11} fill={C.paper} stroke={C.ink} strokeWidth={2} />
          <circle cx={pin.x} cy={pin.y} r={4} fill={C.accent} />
          <Dots cx={pin.x} cy={pin.y} r={18} count={10} size={1.2} color={C.rule} />
        </g>
      ))}
      <g transform="translate(258 186)" stroke={C.ink} strokeWidth={1.5} fill="none">
        <circle r={20} />
        <path d="M0 -26 L0 26 M-26 0 L26 0" />
        <path d="M0 -20 L6 -3 L0 0 L-6 -3 Z" fill={C.accent} />
      </g>
      <path d="M24 222 L120 222 M24 218 L24 226 M120 218 L120 226" stroke={C.ink} strokeWidth={1.5} fill="none" />
    </svg>
  );
}

/** Small line icons for the particulars list. */
export function FactIcon({ kind, className }: { kind: string; className?: string }) {
  if (kind === "trips") {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <rect x={4} y={7} width={32} height={28} fill="none" stroke={C.ink} strokeWidth={1.5} />
        <path d="M4 15 L36 15" stroke={C.ink} strokeWidth={1.5} />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={10 + (i % 4) * 7} cy={22 + Math.floor(i / 4) * 6} r={1.8} fill={i === 11 ? C.accent : C.muted} />
        ))}
      </svg>
    );
  }
  if (kind === "people") {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <circle cx={20} cy={20} r={15} fill="none" stroke={C.ink} strokeWidth={1.5} />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return <circle key={i} cx={20 + Math.cos(a) * 9} cy={20 + Math.sin(a) * 9} r={2.2} fill={C.accent} />;
        })}
      </svg>
    );
  }
  if (kind === "dates") {
    return (
      <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
        <path d="M6 30 L6 8 L20 20 L34 8 L34 30 Z" fill="none" stroke={C.ink} strokeWidth={1.5} />
        <path d="M6 8 L34 8" stroke={C.accent} strokeWidth={2} />
        <Lines x={10} y={24} width={20} count={3} gap={4} color={C.muted} strokeWidth={1} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx={15} cy={15} r={9} fill="none" stroke={C.ink} strokeWidth={1.5} />
      <path d="M21 21 L35 35 M29 29 L33 25" fill="none" stroke={C.accent} strokeWidth={2} />
      <Dots cx={15} cy={15} r={4} count={6} size={1.2} color={C.muted} />
    </svg>
  );
}

/** Tiny perforated seat mark used on each departure row. */
export function SeatStamp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <rect x={2} y={2} width={24} height={24} fill="none" stroke={C.ink} strokeWidth={1} strokeDasharray="2 3" />
      <circle cx={14} cy={14} r={8} fill="none" stroke={C.accent} strokeWidth={1.5} />
      <path d="M10 16 L10 9 M18 16 L18 9 M10 13 L18 13" stroke={C.accent} strokeWidth={1.5} />
      <path d="M12 15 L12 20 M16 15 L16 20" stroke={C.ink} strokeWidth={1.5} />
    </svg>
  );
}
