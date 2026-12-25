"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";

const loaves = [
  {
    id: "01",
    name: "Country boule",
    weight: "900 G",
    art: "boule" as const,
    note: "Blind quarter, open crumb, a crust that crackles for an hour after the bake.",
  },
  {
    id: "02",
    name: "Seeded batard",
    weight: "780 G",
    art: "batard" as const,
    note: "Linseed and sunflower soaked overnight, folded in at the second turn.",
  },
  {
    id: "03",
    name: "Tin loaf",
    weight: "650 G",
    art: "tin" as const,
    note: "Baked covered, then uncovered. Built for toast and a soft, even crumb.",
  },
];

function FlourDust() {
  const spots = [
    [42, 38], [68, 52], [118, 44], [156, 58], [188, 40],
    [54, 96], [92, 110], [140, 98], [172, 118], [78, 148],
    [124, 162], [164, 150], [48, 172], [196, 88], [108, 72],
    [60, 64], [176, 70], [132, 130],
  ];
  return (
    <g fill="#f2ecdf" opacity="0.6">
      {spots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={i % 3 === 0 ? 2.2 : 1.35} />
      ))}
    </g>
  );
}

function CrumbHoles(
  holes: Array<[number, number, number]>,
  fill = "#c9a66e",
) {
  return (
    <>
      {holes.map(([cx, cy, r], i) => (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx={r}
          ry={r * 0.68}
          fill={fill}
          stroke="#8f4a2a"
          strokeWidth="0.55"
        />
      ))}
    </>
  );
}

function BouleArt() {
  return (
    <svg className="loaf-svg" viewBox="0 0 240 280" fill="none" aria-hidden="true">
      <rect width="240" height="280" fill="#e8dfcc" />
      <ellipse cx="120" cy="168" rx="86" ry="18" fill="#d4c4a8" opacity="0.55" />

      {/* whole loaf with layered crust */}
      <ellipse cx="120" cy="118" rx="78" ry="62" fill="#7a3f22" stroke="#201c17" strokeWidth="1.6" />
      <ellipse cx="120" cy="114" rx="70" ry="54" fill="#8f4a2a" stroke="#201c17" strokeWidth="1" />
      <ellipse cx="120" cy="110" rx="62" ry="46" fill="#a35730" />

      {/* blistered crust texture */}
      <g fill="#6e361c" opacity="0.35">
        {[
          [78, 100], [96, 88], [148, 86], [166, 102], [88, 130], [152, 128], [120, 96],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i % 2 ? 3.2 : 2.2} />
        ))}
      </g>

      {/* scored cross bloom + ear */}
      <path d="M68 102c20-24 46-38 52-40 6 2 32 16 52 40" stroke="#e5cca3" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M120 64c-3 30-3 56 0 84" stroke="#f2ecdf" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M86 86c12 10 24 16 34 18M154 86c-12 10-24 16-34 18" stroke="#c97a4a" strokeWidth="1.6" />
      <path d="M74 94c16-20 38-30 46-30" stroke="#f2ecdf" strokeWidth="1.8" opacity="0.8" />
      {/* secondary score rings */}
      <path d="M90 128c10 8 20 12 30 12s20-4 30-12" stroke="#c97a4a" strokeWidth="1.2" opacity="0.7" />

      <FlourDust />

      {/* crumb cross-section */}
      <g transform="translate(18,188)">
        <rect x="0" y="0" width="204" height="72" fill="#f2ecdf" stroke="#201c17" strokeWidth="1" />
        <text x="10" y="16" fill="#a5361f" style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: "0.14em" }}>
          CRUMB / CROSS-SECTION
        </text>
        <ellipse cx="102" cy="46" rx="78" ry="18" fill="#e5cca3" stroke="#201c17" />
        <ellipse cx="102" cy="46" rx="68" ry="12" fill="#dcc7a5" />
        {CrumbHoles([
          [70, 42, 5], [88, 48, 7], [108, 40, 6], [126, 50, 5], [142, 44, 8],
          [84, 38, 3], [118, 52, 4], [132, 38, 3], [96, 44, 4], [150, 50, 3],
        ])} 
        <path d="M28 46h148" stroke="#8f4a2a" strokeWidth="1.2" opacity="0.45" />
      </g>
    </svg>
  );
}

function BatardArt() {
  return (
    <svg className="loaf-svg" viewBox="0 0 240 280" fill="none" aria-hidden="true">
      <rect width="240" height="280" fill="#e8dfcc" />
      <ellipse cx="120" cy="158" rx="96" ry="14" fill="#d4c4a8" opacity="0.5" />

      <ellipse cx="120" cy="108" rx="96" ry="48" fill="#7f4224" stroke="#201c17" strokeWidth="1.6" transform="rotate(-8 120 108)" />
      <ellipse cx="120" cy="104" rx="86" ry="38" fill="#9a5530" stroke="#201c17" strokeWidth="1" transform="rotate(-8 120 104)" />
      <ellipse cx="120" cy="100" rx="74" ry="30" fill="#b26538" transform="rotate(-8 120 100)" opacity="0.9" />

      {/* single ear score with lift */}
      <path
        d="M48 118c28-18 56-28 88-30 30-2 52 4 70 16"
        stroke="#e5cca3"
        strokeWidth="3.6"
        strokeLinecap="round"
        transform="rotate(-8 120 108)"
      />
      <path
        d="M56 112c24-10 50-16 78-16"
        stroke="#f2ecdf"
        strokeWidth="1.6"
        opacity="0.7"
        transform="rotate(-8 120 108)"
      />
      <path
        d="M64 128c30-8 60-10 90-6"
        stroke="#c97a4a"
        strokeWidth="1.3"
        opacity="0.65"
        transform="rotate(-8 120 108)"
      />

      {/* seeds */}
      <g fill="#5c2e14">
        {[
          [70, 96], [92, 88], [118, 84], [146, 90], [168, 100],
          [80, 120], [108, 126], [138, 118], [160, 128], [96, 108],
          [128, 108], [150, 112], [84, 104],
        ].map(([cx, cy], i) => (
          <ellipse key={i} cx={cx} cy={cy} rx="3.5" ry="1.55" transform={`rotate(${i * 17} ${cx} ${cy})`} />
        ))}
      </g>
      <FlourDust />

      <g transform="translate(18,188)">
        <rect x="0" y="0" width="204" height="72" fill="#f2ecdf" stroke="#201c17" strokeWidth="1" />
        <text x="10" y="16" fill="#a5361f" style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: "0.14em" }}>
          CRUMB / SEEDED
        </text>
        <ellipse cx="102" cy="46" rx="82" ry="16" fill="#e5cca3" stroke="#201c17" />
        {CrumbHoles([
          [60, 44, 4], [78, 50, 6], [98, 42, 5], [118, 48, 7], [138, 44, 5], [156, 50, 4],
        ])} 
        <g fill="#5c2e14">
          <ellipse cx="72" cy="40" rx="2.5" ry="1.2" />
          <ellipse cx="110" cy="52" rx="2.5" ry="1.2" />
          <ellipse cx="144" cy="42" rx="2.5" ry="1.2" />
        </g>
      </g>
    </svg>
  );
}

function TinArt() {
  return (
    <svg className="loaf-svg" viewBox="0 0 240 280" fill="none" aria-hidden="true">
      <rect width="240" height="280" fill="#e8dfcc" />

      {/* tin pan */}
      <path d="M44 148h152l-10 22H54l-10-22Z" fill="#6d6559" stroke="#201c17" strokeWidth="1.5" />
      <path d="M54 170h132" stroke="#201c17" strokeWidth="1" opacity="0.45" />

      {/* loaf body */}
      <rect x="52" y="78" width="136" height="70" rx="4" fill="#8d4d2c" stroke="#201c17" strokeWidth="1.5" />
      <rect x="58" y="84" width="124" height="58" rx="3" fill="#a35730" opacity="0.85" />
      <path d="M60 90h120" stroke="#e5cca3" strokeWidth="1.6" />
      <path d="M72 102h96M72 114h96M72 126h96" stroke="#c97a4a" strokeWidth="1.15" />

      {/* crown bloom with ear */}
      <ellipse cx="120" cy="78" rx="58" ry="16" fill="#a35730" stroke="#201c17" />
      <path d="M70 78c16-14 34-20 50-20s34 6 50 20" stroke="#e5cca3" strokeWidth="2.2" />
      <path d="M88 72c10-6 20-8 32-8s22 2 32 8" stroke="#f2ecdf" strokeWidth="1.3" opacity="0.75" />

      <FlourDust />

      <g transform="translate(18,188)">
        <rect x="0" y="0" width="204" height="72" fill="#f2ecdf" stroke="#201c17" strokeWidth="1" />
        <text x="10" y="16" fill="#a5361f" style={{ fontFamily: "var(--font-mono)", fontSize: 8, letterSpacing: "0.14em" }}>
          CRUMB / EVEN SLICE
        </text>
        <rect x="28" y="28" width="148" height="32" rx="2" fill="#e5cca3" stroke="#201c17" />
        {Array.from({ length: 5 }, (_, row) =>
          Array.from({ length: 10 }, (_, col) => (
            <circle
              key={`${row}-${col}`}
              cx={40 + col * 14}
              cy={36 + row * 5}
              r="1.55"
              fill="#c9a66e"
            />
          )),
        )}
        <path d="M28 44h148" stroke="#8f4a2a" strokeWidth="0.8" opacity="0.4" />
      </g>
    </svg>
  );
}

const artMap = {
  boule: BouleArt,
  batard: BatardArt,
  tin: TinArt,
};

/** Art-directed loaf plates with crust scoring, flour dust, and crumb cross-sections. */
export function LoafPlates() {
  return (
    <div className="plate-grid">
      {loaves.map((loaf, index) => {
        const Art = artMap[loaf.art];
        return (
          <article className="plate" key={loaf.id}>
            <div className="plate__meta">
              <span>NO. {loaf.id}</span>
              <span>{loaf.weight}</span>
            </div>
            <ImageReveal
              className="plate__reveal"
              direction="up"
              duration={1100}
              delay={index * 140}
            >
              <Parallax className="plate__drift" distance={index === 1 ? 28 : 40}>
                <Art />
              </Parallax>
            </ImageReveal>
            <div className="plate__caption">
              <h3>{loaf.name}</h3>
              <p>{loaf.note}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
