"use client";

import { ImageReveal, Parallax, Reveal } from "@motion-commons/motion";

type Material = "walnut" | "plaster" | "limestone";

const PLATES: {
  n: string;
  name: string;
  spec: string;
  note: string;
  material: Material;
  direction: "up" | "left";
}[] = [
  {
    n: "01",
    name: "Oiled walnut",
    spec: "Quarter-sawn / two coats / matte",
    note: "Cut from one board lot so the faces read as a single tree. Oiled, never lacquered — a mark can be rubbed out without stripping the cabinet.",
    material: "walnut",
    direction: "left",
  },
  {
    n: "02",
    name: "Lime plaster",
    spec: "Three coats / sanded / unsealed",
    note: "Applied by hand in thin passes and sanded back to a flat, chalky face. It takes light unevenly, which is the point.",
    material: "plaster",
    direction: "up",
  },
  {
    n: "03",
    name: "Honed limestone",
    spec: "20 mm / honed face / square edge",
    note: "A single threshold stone at the room entrance, honed to a low sheen and set flush with the oak. No trim, no threshold strip.",
    material: "limestone",
    direction: "up",
  },
];

function Swatch({ material }: { material: Material }) {
  if (material === "walnut") {
    return (
      <div className="swatch swatch--walnut" aria-hidden="true">
        {Array.from({ length: 16 }, (_, index) => (
          <span
            className="swatch__grain"
            key={index}
            style={{
              left: `${4 + index * 6}%`,
              opacity: 0.28 + (index % 4) * 0.12,
              width: index % 3 === 0 ? 3 : 2,
            }}
          />
        ))}
      </div>
    );
  }

  if (material === "plaster") {
    return (
      <div className="swatch swatch--plaster" aria-hidden="true">
        {Array.from({ length: 11 }, (_, index) => (
          <span
            className="swatch__trowel"
            key={index}
            style={{
              top: `${6 + index * 8.5}%`,
              width: `${38 + ((index * 23) % 48)}%`,
              left: `${(index * 11) % 28}%`,
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="swatch swatch--limestone" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <span className="swatch__stone-v" key={`v${index}`} style={{ left: `${20 + index * 18}%` }} />
      ))}
      {Array.from({ length: 3 }, (_, index) => (
        <span className="swatch__stone-h" key={`h${index}`} style={{ top: `${24 + index * 24}%` }} />
      ))}
      <span className="swatch__fossil" style={{ left: "28%", top: "22%" }} />
      <span className="swatch__fossil" style={{ left: "62%", top: "48%", width: 9, height: 6 }} />
      <span className="swatch__fossil" style={{ left: "44%", top: "71%", width: 6, height: 4 }} />
      <span className="swatch__fossil" style={{ left: "76%", top: "31%", width: 5, height: 5 }} />
    </div>
  );
}

export function MaterialPlates() {
  return (
    <section className="plates" id="materials">
      <div className="plates__head">
        <div>
          <p className="eyebrow">03 / Material plates</p>
          <Reveal variant="clip">
            <h2>
              Chosen once.
              <br />
              Kept in view.
            </h2>
          </Reveal>
        </div>
        <p>
          Three materials carry most of a room. We sample them at full size,
          fix the specification in week four, and keep the plates on site until
          the snag list is closed.
        </p>
      </div>

      <Parallax distance={36} className="plates__pull">
        <p>Material is not applied at the end. It is the reason the room has a shape.</p>
      </Parallax>

      <div className="plates__grid">
        {PLATES.map((plate, index) => (
          <article className="plate" key={plate.n}>
            <ImageReveal
              className="plate__visual"
              direction={plate.direction}
              duration={1000}
              delay={index * 90}
            >
              <Swatch material={plate.material} />
            </ImageReveal>
            <div className="plate__meta">
              <span className="plate__n">{plate.n}</span>
              <span className="plate__spec">{plate.spec}</span>
            </div>
            <h3 className="plate__name">{plate.name}</h3>
            <p className="plate__note">{plate.note}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
