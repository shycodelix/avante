"use client";

import { ImageReveal, Parallax } from "@motion-commons/motion";
import { DestinationPostcard } from "./art";

const cards = [
  {
    place: "reykjavik",
    stamp: "I / 64°N",
    name: "Reykjavík · February",
    index: "01 / North",
    title: "Ice, water, road.",
    meta: "06—11 Feb 2026 · 6 days · 8 places",
  },
  {
    place: "lisbon",
    stamp: "II / 38°N",
    name: "Lisbon · April",
    index: "02 / West",
    title: "Tiles, river, hills.",
    meta: "17—21 Apr 2026 · 5 days · 8 places",
  },
  {
    place: "kyoto",
    stamp: "III / 35°N",
    name: "Kyoto · November",
    index: "03 / East",
    title: "Gardens, gates, trains.",
    meta: "09—15 Nov 2026 · 7 days · 8 places",
  },
] as const;

/** Three drawn postage plates — art always revealed (scroll + #180 shell fix). */
export function Postcards() {
  return (
    <div className="postcards">
      {cards.map((card, i) => (
        <figure className="postcard-card" key={card.place}>
          <ImageReveal
            className="postcard-card__frame"
            direction="up"
            mode="scroll"
            start="enter"
            end="center"
            duration={950}
            delay={i * 90}
          >
            <Parallax className="postcard-card__move" distance={40} reverse={i === 1}>
              <div className={`postcard postcard--${card.place}`}>
                <DestinationPostcard place={card.place} className="postcard__svg" />
                <span className="postcard__stamp">{card.stamp}</span>
                <span className="postcard__name">{card.name}</span>
              </div>
            </Parallax>
          </ImageReveal>
          <figcaption className="postcard-card__caption">
            <span className="postcard-card__index">{card.index}</span>
            <strong>{card.title}</strong>
            <span>{card.meta}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
