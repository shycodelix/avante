import { Reveal, TextReveal } from "@motion-commons/motion";
import { ShelfWalk } from "./components/shelf-walk";
import { CoverPlates } from "./components/cover-plates";
import { RoomArt } from "./components/room-art";

const rooms = [
  {
    number: "01",
    title: "The front table",
    copy:
      "New books go out at 09:00, face up, with a card saying why we bought them. If we would not recommend it to a friend, it does not get the table.",
    detail: "Restocked daily / 09:00",
    art: "front" as const,
  },
  {
    number: "02",
    title: "The long room",
    copy:
      "Poetry and small presses run the length of the wall. The shelves are low enough to see over, and the stools are not decoration — sit with a book before you decide.",
    detail: "780 poetry titles / 12 presses",
    art: "long" as const,
  },
  {
    number: "03",
    title: "The back room",
    copy:
      "Events happen here twice a week: a reading on Thursday at 19:00, a workshop on Saturday at 11:00. Forty chairs, a long table, no stage.",
    detail: "Events twice a week / 40 seats",
    art: "back" as const,
  },
];

const facts = [
  { value: "4,200", label: "TITLES ON THE FLOOR" },
  { value: "2×", label: "EVENTS EACH WEEK" },
  { value: "22:00", label: "OPEN UNTIL" },
  { value: "03", label: "ROOMS" },
];

export default function Page() {
  return (
    <main className="bookshop">
      <section className="hero" id="top">
        <header className="hero__bar">
          <a className="mark" href="#top" aria-label="MARGIN, home">
            <span className="mark__glyph" aria-hidden="true" />
            <span>MARGIN</span>
          </a>
          <span className="hero__meta">Independent booksellers · est. 2009</span>
          <span className="hero__meta">Glasgow · 03 rooms</span>
        </header>

        <div className="hero__body">
          <span className="eyebrow">Books, chosen one at a time</span>
          <h1 className="hero__title">
            <TextReveal as="span" className="hero__line" text="Read" split="chars" stagger={50} />
            <TextReveal as="span" className="hero__line" text="the" split="chars" stagger={50} />
            <TextReveal
              as="span"
              className="hero__line hero__line--accent"
              text="margins."
              split="chars"
              stagger={50}
            />
          </h1>

          <div className="hero__foot">
            <p className="hero__lead">
              An independent bookshop in three rooms. Four thousand two hundred titles,
              bought by people who read them, and a calendar that changes twice a week.
            </p>
            <a className="button" href="#shelf">
              Walk the shelves <span aria-hidden="true">↘</span>
            </a>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll / 01 Fiction → 02 Poetry → 03 Nonfiction</span>
          <span className="hero__cue-rule" aria-hidden="true" />
        </div>
      </section>

      <section className="intro" id="shop">
        <span className="eyebrow">01 / The shop</span>
        <div className="intro__grid">
          <h2>A shop with an opinion.</h2>
          <div className="intro__copy">
            <p>
              MARGIN opened in 2009 with 600 books and a narrow staircase. We now keep
              4,200 titles across three rooms, but the rule has not changed: someone here
              has to have read it before it reaches a shelf.
            </p>
            <p>
              We buy every week, stock small presses alongside the big ones, and put a
              handwritten card on anything worth your evening. Open until 22:00, because
              the best decisions about books happen after work.
            </p>
          </div>
        </div>
      </section>

      <section className="shelf-section" id="shelf">
        <div className="section-head">
          <span className="eyebrow">02 / The shelf</span>
          <h2>Three rooms. Three kinds of attention.</h2>
          <p>Scroll to move the marker from fiction to poetry to nonfiction.</p>
        </div>
        <ShelfWalk />
      </section>

      <section className="covers" id="table">
        <div className="section-head section-head--tight">
          <span className="eyebrow">03 / On the table</span>
          <h2>What we are handing people.</h2>
          <p>Three books from this week&apos;s table. Every one came with an argument.</p>
        </div>
        <CoverPlates />
      </section>

      <section className="rooms" id="rooms">
        <div className="section-head">
          <span className="eyebrow">04 / The rooms</span>
          <h2>Find your shelf.</h2>
          <p>One floor, three rooms, no algorithm. Ask at the desk and we will walk you there.</p>
        </div>

        <div className="rooms__grid">
          {rooms.map((room) => (
            <Reveal as="article" className="room" variant="up" key={room.number}>
              <RoomArt kind={room.art} />
              <span className="room__number">{room.number}</span>
              <h3>{room.title}</h3>
              <p>{room.copy}</p>
              <span className="room__detail">{room.detail}</span>
            </Reveal>
          ))}
        </div>

        <ul className="facts">
          {facts.map((fact) => (
            <Reveal as="li" className="fact" variant="up" key={fact.label}>
              <strong>{fact.value}</strong>
              <span>{fact.label}</span>
            </Reveal>
          ))}
        </ul>

        <div className="endcap">
          <h2>The lights stay on until 22:00.</h2>
          <span className="button button--solid" role="link" aria-disabled="true" data-demo-cta>
            See this week&apos;s events <span aria-hidden="true">↗</span>
          </span><span className="demo-note">Demo — not bookable</span>
        </div>

        <footer className="footer">
          <div className="footer__brand">
            <span>MARGIN / Independent booksellers · Glasgow</span>
            <span>Original illustrations · Built with Motion Commons.</span>
          </div>
          <nav className="footer__links" aria-label="Project links">
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a>
            <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
            <a href="https://github.com/sponsors/RamezHany">Sponsor</a>
          </nav>
        </footer>
      </section>
    </main>
  );
}
