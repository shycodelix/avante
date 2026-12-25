"use client";

import { ImageReveal } from "@motion-commons/motion";

type ArtKind = "crop" | "shag" | "long";

const plates = [
  {
    index: "01",
    type: "PLATE / A",
    title: "The crop.",
    copy:
      "A blunt fringe and a clean edge at the jaw. Cut dry so the line holds when the hair moves. Six weeks later it grows out as a shape, not a mistake.",
    meta: ["45 MIN", "DRY CUT", "6 WEEK SHAPE"],
    art: "crop" as const,
    tag: "BLUNT / JAW LINE",
  },
  {
    index: "02",
    type: "PLATE / B",
    title: "The shag.",
    copy:
      "Weight removed through the crown, length left around the face. It asks for nothing in the morning except a hand through it and a little salt spray.",
    meta: ["45 MIN", "INTERNAL LAYERS", "LOW MAINTENANCE"],
    art: "shag" as const,
    tag: "CROWN / FACE LINE",
  },
  {
    index: "03",
    type: "PLATE / C",
    title: "The long line.",
    copy:
      "One length, ends left heavy, no staircase around the shoulders. The test is whether it moves as one piece when you turn your head.",
    meta: ["75 MIN", "RESET CUT", "ONE LENGTH"],
    art: "long" as const,
    tag: "ONE WEIGHT / NO STAIRS",
  },
];

function PlateSilhouette({ kind, tag }: { kind: ArtKind; tag: string }) {
  return (
    <svg className="silhouette" viewBox="0 0 320 400" aria-hidden="true" focusable="false">
      <rect className="sil__frame" x="1" y="1" width="318" height="398" />
      <path className="sil__guide" d="M28 350 H292 M28 344 V356 M292 344 V356" />
      <text className="sil__tag" x="28" y="336">{tag}</text>

      <path className="sil__shoulders" d="M76 400 Q88 330 160 318 Q232 330 244 400" />
      <path className="sil__neck" d="M138 264 V320 M182 264 V320" />
      <path className="sil__face" d="M160 74 C116 74 100 116 104 166 C108 214 132 262 160 282 C188 262 212 214 216 166 C220 116 204 74 160 74 Z" />
      <path className="sil__ear" d="M104 164 q-14 -4 -12 12 q2 12 14 10 M216 164 q14 -4 12 12 q-2 12 -14 10" />

      {kind === "crop" && (
        <>
          <path className="sil__hair" d="M100 168 C92 94 118 60 160 60 C202 60 228 94 220 168 L216 122 H104 Z" />
          <path className="sil__fringe" d="M104 118 H216 V150 Q160 158 104 150 Z" />
          <path className="sil__edge" d="M104 236 Q160 250 216 236" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path className="sil__strand" key={i} d={`M${110 + i * 15} 72 Q${106 + i * 15} 100 ${108 + i * 15} 122`} />
          ))}
          <path className="sil__accent" d="M104 150 H216" />
        </>
      )}

      {kind === "shag" && (
        <>
          <path className="sil__hair" d="M98 176 C88 90 118 56 160 56 C204 56 234 92 222 178 C214 140 202 116 184 108 C160 98 130 112 112 142 Z" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              className={i === 2 ? "sil__tier sil__tier--accent" : "sil__tier"}
              key={i}
              d={`M${100 + i * 6} ${112 + i * 26} Q160 ${128 + i * 26} ${220 - i * 8} ${110 + i * 26}`}
            />
          ))}
          <path className="sil__piece" d="M118 132 Q106 198 124 252" />
          <path className="sil__piece" d="M204 126 Q216 196 198 248" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path className="sil__strand" key={i} d={`M${122 + i * 15} 74 Q${116 + i * 16} 110 ${120 + i * 15} 138`} />
          ))}
        </>
      )}

      {kind === "long" && (
        <>
          <path className="sil__hair" d="M98 190 C88 96 118 58 160 58 C202 58 232 96 222 190 L232 316 Q160 336 88 316 Z" />
          <path className="sil__part" d="M160 66 V302" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <path className="sil__strand" key={i} d={`M${112 + i * 20} 74 Q${104 + i * 22} 190 ${110 + i * 22} 318`} />
          ))}
          <path className="sil__accent" d="M88 316 Q160 336 232 316" />
          <path className="sil__guide" d="M86 322 H234" />
        </>
      )}
    </svg>
  );
}

/** Three drawn style plates uncovered with a clip reveal. */
export function StylePlates() {
  return (
    <div className="plates">
      {plates.map((plate, index) => {
        const direction: "up" | "left" = index === 2 ? "left" : "up";

        return (
          <article className="plate" key={plate.index}>
            <ImageReveal
              className="plate__reveal"
              direction={direction}
              duration={1000}
              delay={index * 110}
            >
              <div className="plate__card">
                <div className="plate__top">
                  <span>
                    {plate.index} / {plate.type}
                  </span>
                  <span>CUT / 11</span>
                </div>

                <div className="plate__art" aria-hidden="true">
                  <PlateSilhouette kind={plate.art} tag={plate.tag} />
                </div>

                <div className="plate__meta">
                  {plate.meta.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            </ImageReveal>

            <h3 className="plate__title">{plate.title}</h3>
            <p className="plate__copy">{plate.copy}</p>
          </article>
        );
      })}
    </div>
  );
}
