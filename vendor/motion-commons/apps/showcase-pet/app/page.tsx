import { Hero } from "./components/hero";
import { LeashScene } from "./components/leash-scrub";
import { Notes } from "./components/notes";
import { Chapters } from "./components/chapters";
import { Plates } from "./components/plates";
import { Details } from "./components/details";

export default function Page() {
  return (
    <main>
      <Hero />
      <LeashScene />
      <Notes />
      <Chapters />
      <Plates />
      <Details />
      <footer className="footer">
        <div className="wrap footer__inner">
          <div className="footer__brand">
            <span className="wordmark">
              PAW <span className="wordmark__slash">/</span> 03
            </span>
            <span>Walk · Feed · Rest</span>
          </div>
          <span>© 2026 PAW Supply Co.</span>
          <p className="footer__credit">
            Original SVG artwork —{" "}
            <a href="https://ramezhany.github.io/motion-commons/">Motion Commons index</a> ·{" "}
            <a href="https://github.com/ramezhany/motion-commons">GitHub</a> ·{" "}
            <a href="https://github.com/sponsors/ramezhany">Sponsor</a> ·{" "}
            <a href="#top">Back to top ↑</a>
          </p>
        </div>
      </footer>
    </main>
  );
}
