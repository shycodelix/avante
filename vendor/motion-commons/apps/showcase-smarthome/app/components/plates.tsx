"use client";

import { ImageReveal } from "@motion-commons/motion";
import { DeviceArt, type DeviceKind } from "./art";

const PLATES: {
  kind: DeviceKind;
  label: string;
  caption: string;
  title: string;
  detail: string;
}[] = [
  {
    kind: "stat",
    label: "Plate 01 / Thermostat",
    caption: "DEV 01 / HALL / 21°C",
    title: "01 — Holds its schedule without the hub",
    detail: "Dial marked 01–12. A local copy of the evening scene lives behind the face.",
  },
  {
    kind: "lamp",
    label: "Plate 02 / Lamp",
    caption: "DEV 02–05 / FOUR ROOMS",
    title: "02 — Four lamps, one dimming curve each",
    detail: "Shade, stem and dimmer drawn to scale. The beam widens as the scene advances.",
  },
  {
    kind: "lock",
    label: "Plate 03 / Lock",
    caption: "DEV 10–11 / FRONT & BACK",
    title: "03 — Two locks, key kept on the device",
    detail: "Keypad, status lamp and bolt. Entry is local, even when the bridge is asleep.",
  },
];

export function Plates() {
  return (
    <section className="plates" id="devices">
      <div className="plates__head">
        <span className="eyebrow">03 / The devices</span>
        <h2>Three plates from the house.</h2>
        <p>
          A thermostat, a lamp, and a lock. Each one keeps its own schedule if
          the hub is away, and each one answers on the same local mesh.
        </p>
      </div>

      <div className="plates__grid">
        {PLATES.map((plate, index) => (
          <figure className="plate" key={plate.kind}>
            <ImageReveal
              className="plate__reveal"
              direction={index === 0 ? "left" : index === 1 ? "up" : "right"}
              duration={900}
              delay={index * 120}
            >
              <div className="plate__canvas">
                <span className="plate__label">{plate.label}</span>
                <div className={`device device--${plate.kind}`} aria-hidden="false">
                  <DeviceArt kind={plate.kind} />
                </div>
                <span className="plate__caption">{plate.caption}</span>
              </div>
            </ImageReveal>
            <figcaption>
              <strong>{plate.title}</strong>
              <span>{plate.detail}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
