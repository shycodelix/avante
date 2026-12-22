import {
  ImageReveal,
  Parallax,
  Reveal,
  TextReveal,
} from "@motion-commons/motion";
import { Turntable } from "./components/turntable";
import {
  ConstructionGrid,
  DropCalendar,
  ShoeDrawing,
} from "./components/shoe-art";

export default function Page() {
  return (
    <main className="site">
      <div className="shell">
        <header className="masthead">
          <a className="masthead__brand" href="#top" aria-label="GROUNDWORK home">
            GROUND<span>WORK</span>
          </a>
          <div className="masthead__meta">
            <span className="eyebrow">GW/01 / Field Runner</span>
            <span className="eyebrow">Portland, OR · Est. 2016</span>
          </div>
        </header>
      </div>

      <section className="hero shell" id="top">
        <div className="hero__top">
          <span className="eyebrow">Release 03 / 14.11.2026</span>
          <span className="eyebrow">300 pairs / individually numbered</span>
        </div>

        <div className="hero__body">
          <div className="hero__copy">
            <TextReveal
              as="h1"
              className="hero__title"
              text="BUILT FROM THE GROUND UP."
              split="words"
              mode="inView"
              stagger={70}
              duration={760}
            />

            <div className="hero__foot">
              <p className="hero__lead">
                The GW/01 Field Runner: a 68% recycled ripstop upper over a 42-lug
                outsole cut for wet pavement. 268 g in US 9. Made in one run of 300,
                with no restock.
              </p>
              <a className="button" href="#turntable">
                Inspect the silhouette <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>

          <div className="hero__figure">
            <div className="hero__figure-top">
              <span>FIG. 01</span>
              <span>GW/01 / LOT 03</span>
            </div>
            <ShoeDrawing />
            <div className="hero__figure-foot">
              <span>68% RIPSTOP</span>
              <span>42 LUGS</span>
              <span>268 G</span>
            </div>
          </div>
        </div>

        <div className="hero__cue">
          <span>Scroll to turn the shoe</span>
          <span className="hero__cue-line" aria-hidden="true" />
        </div>
      </section>

      <div className="band shell">
        <span>RIPSTOP / 68% RECYCLED</span>
        <span>42 LUGS / 4 MM</span>
        <span>268 G / US 9</span>
        <span>RUN OF 300</span>
      </div>

      <Turntable />

      <section className="story" id="material">
        <div className="shell">
          <div className="section-head">
            <span className="eyebrow">03 / Material</span>
            <Reveal as="h2" className="section-title" variant="up" duration={800}>
              No dead weight.
            </Reveal>
            <p className="section-head__note">
              The upper is cut from post-consumer ripstop and doubled at the toe
              where paving wears through. The outsole is one vulcanized block:
              42 lugs, 4 mm deep, placed where the foot loads. Nothing is there
              for decoration.
            </p>
          </div>

          <div className="story__plates">
            <Parallax className="story__ghost" distance={140} axis="y" reverse>
              <span className="story__ghost-mark" aria-hidden="true">
                GW
              </span>
              <ConstructionGrid />
            </Parallax>

            <div className="plate-grid">
              <ImageReveal className="plate-wrap" direction="up" duration={900}>
                <article className="plate plate--upper">
                  <span className="plate__index">01 / Upper</span>
                  <div className="plate__art plate__art--upper" aria-hidden="true">
                    <svg className="plate-svg" viewBox="0 0 280 160">
                      {/* Flat pattern pieces: vamp, quarter, tongue, toe cap */}
                      <path
                        d="M18 118 L18 70 L78 48 L118 48 L118 118 Z"
                        className="plate-svg__piece"
                      />
                      <path
                        d="M126 118 L126 42 L198 28 L230 48 L230 118 Z"
                        className="plate-svg__piece"
                      />
                      <path
                        d="M98 40 L118 18 L168 18 L188 40 L168 58 L118 58 Z"
                        className="plate-svg__piece plate-svg__piece--accent"
                      />
                      <path
                        d="M238 118 L238 62 L262 78 L262 118 Z"
                        className="plate-svg__piece"
                      />
                      {/* Stitch / bond marks */}
                      <path d="M78 48 L78 118 M118 48 L118 118 M198 28 L198 118 M230 48 L230 118" className="plate-svg__dash" />
                      <path d="M28 78 H108 M136 70 H220 M108 30 H178" className="plate-svg__stitch" />
                      {/* Ripstop hatch on quarter */}
                      {[0, 1, 2, 3].map((i) => (
                        <path
                          key={i}
                          d={`M${140 + i * 16} 110 L${156 + i * 16} 52`}
                          className="plate-svg__dash"
                        />
                      ))}
                      <text x="28" y="138" className="plate-svg__label">
                        VAMP
                      </text>
                      <text x="150" y="138" className="plate-svg__label">
                        QUARTER
                      </text>
                      <text x="118" y="14" className="plate-svg__label">
                        TONGUE
                      </text>
                      <text x="236" y="138" className="plate-svg__label">
                        TOE
                      </text>
                      <text x="18" y="154" className="plate-svg__label">
                        4 PANELS / BONDED SEAMS
                      </text>
                    </svg>
                  </div>
                  <div>
                    <p className="plate__spec">
                      68% post-consumer ripstop / bonded seams / doubled toe
                    </p>
                    <p className="plate__note">One pattern. Four panels. No lining foam.</p>
                  </div>
                </article>
              </ImageReveal>

              <ImageReveal
                className="plate-wrap"
                direction="right"
                delay={140}
                duration={900}
              >
                <article className="plate plate--outsole">
                  <span className="plate__index">02 / Outsole</span>
                  <div className="plate__art plate__art--outsole" aria-hidden="true">
                    <svg className="plate-svg" viewBox="0 0 280 160">
                      <path
                        d="M18 70 Q10 90 24 104 L48 116 L232 116 Q268 116 274 98 Q278 84 262 70 Z"
                        className="plate-svg__fill-invert"
                      />
                      <path
                        d="M18 70 Q10 90 24 104 L48 116 L232 116 Q268 116 274 98 Q278 84 262 70 Z"
                        className="plate-svg__line-invert"
                      />
                      {Array.from({ length: 14 }, (_, i) => (
                        <rect
                          key={i}
                          x={30 + i * 16}
                          y="116"
                          width="10"
                          height="8"
                          className="plate-svg__lug"
                        />
                      ))}
                      <path d="M24 78 Q140 92 262 78" className="plate-svg__accent" />
                      <text x="20" y="152" className="plate-svg__label-invert">
                        42 LUGS / 4 MM DEPTH
                      </text>
                    </svg>
                  </div>
                  <div>
                    <p className="plate__spec">
                      42 lugs / 4 mm depth / vulcanized rubber
                    </p>
                    <p className="plate__note">Mapped to heel strike and forefoot push-off.</p>
                  </div>
                </article>
              </ImageReveal>
            </div>
          </div>
        </div>
      </section>

      <section className="bridge" aria-label="Run facts">
        <div className="shell bridge__grid">
          <div className="bridge__item">
            <span className="bridge__num">300</span>
            <span className="bridge__label">Pairs in the run</span>
          </div>
          <div className="bridge__item">
            <span className="bridge__num">268</span>
            <span className="bridge__label">Grams / US 9</span>
          </div>
          <div className="bridge__item">
            <span className="bridge__num">42</span>
            <span className="bridge__label">Lugs on the block</span>
          </div>
          <div className="bridge__item">
            <span className="bridge__num">03</span>
            <span className="bridge__label">Release this season</span>
          </div>
        </div>
      </section>

      <section className="release" id="release">
        <div className="shell release__grid">
          <div className="release__copy">
            <span className="eyebrow">04 / Release dates</span>
            <Reveal as="h2" className="section-title section-title--small" variant="up">
              Three dates.<br />One pair.
            </Reveal>
            <p className="section-head__note">
              001–300 are numbered on the heel tab. Requests open first, then the
              drop, then whatever is left goes to the public list.
            </p>
          </div>
          <div className="release__plate">
            <DropCalendar />
          </div>
        </div>
      </section>

      <section className="close" id="drop">
        <div className="shell">
          <div className="section-head section-head--split">
            <div>
              <span className="eyebrow">05 / Drop</span>
              <Reveal as="h2" className="section-title section-title--small" variant="up">
                14 November. 10:00 PT.
              </Reveal>
            </div>
            <p className="section-head__note">
              Pairs 001–300 are numbered on the heel tab. Requests open 07
              November; unclaimed pairs move to the public list on 21 November.
            </p>
          </div>

          <table className="specs">
            <tbody>
              <tr>
                <th scope="row">Upper</th>
                <td>68% recycled ripstop, bonded seams, doubled toe</td>
              </tr>
              <tr>
                <th scope="row">Outsole</th>
                <td>42-lug vulcanized rubber, 4 mm depth</td>
              </tr>
              <tr>
                <th scope="row">Weight</th>
                <td>268 g / US 9</td>
              </tr>
              <tr>
                <th scope="row">Drop date</th>
                <td>14 November 2026, 10:00 PT — 300 pairs, no restock</td>
              </tr>
            </tbody>
          </table>

          <div className="close__foot">
            <a
              className="button button--accent"
              href="mailto:drops@groundwork.supply?subject=GW%2F01%20release"
            >
              Request a pair <span aria-hidden="true">↗</span>
            </a>
            <span className="eyebrow">GROUNDWORK / GW/01 / BATCH 03</span>
          </div>
        </div>
      </section>

      <footer className="site-footer shell">
        <span>GROUNDWORK · Portland, OR</span>
        <span className="site-footer__credit">
          Original vector drawings —{" "}
          <a href="https://ramezhany.github.io/motion-commons/">
            Motion Commons index
          </a>{" "}
          · <a href="https://github.com/ramezhany/motion-commons">GitHub</a>{" "}
          · <a href="https://github.com/sponsors/ramezhany">Sponsor</a>
        </span>
      </footer>
    </main>
  );
}
