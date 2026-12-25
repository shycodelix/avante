"use client";

import { ImageReveal } from "@motion-commons/motion";
import { MovementArt } from "./art";

const cards = [
  {
    number: "00",
    kicker: "At the counter",
    title: "Rye & Pear",
    detail: "Rye, poached pear, smoked salt. Served standing before the room sits down.",
    kind: "cocktail",
  },
  {
    number: "01—03",
    kicker: "First / three cold courses",
    title: "Cold Start",
    detail: "Oyster and green apple; beetroot with horseradish; seaweed butter on sourdough.",
    kind: "cold",
  },
  {
    number: "04—08",
    kicker: "Main / five hot courses",
    title: "Heat & Earth",
    detail: "Aged duck, turbot, hay-roasted celeriac, charred leek, then aged cheese with quince.",
    kind: "heat",
  },
  {
    number: "09",
    kicker: "The last course",
    title: "Buckwheat & Cherry",
    detail: "Buckwheat, cultured cream, sour cherry. Nothing follows it but the door.",
    kind: "sweet",
  },
];

export function MenuCards() {
  return (
    <div className="menu__grid">
      {cards.map((card, index) => (
        <article className="card" key={card.number}>
          <div className="card__head">
            <span>{card.kicker}</span>
            <span>{card.number}</span>
          </div>

          <ImageReveal
            className="card__reveal"
            direction={index % 2 === 0 ? "up" : "right"}
            duration={950}
          >
            <div className="card__paper">
              <MovementArt kind={card.kind} className="card__svg" />
              <span className="card__stamp">NINE / SEASONAL</span>
            </div>
          </ImageReveal>

          <div className="card__foot">
            <h3>{card.title}</h3>
            <p>{card.detail}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
