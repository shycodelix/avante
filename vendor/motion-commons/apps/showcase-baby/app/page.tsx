import { Hero } from "./components/hero";
import { GrowthStages } from "./components/growth-stages";
import { LayettePlates } from "./components/layette-plates";
import { Details } from "./components/details";

export default function Page() {
  return (
    <main>
      <Hero />
      <GrowthStages />
      <LayettePlates />
      <Details />
      <footer className="footer">
        <div className="wrap footer__inner">
          <span className="wordmark">
            SMALL <span className="wordmark__slash">/</span> 01
          </span>
          <span>Layette · 0-24 months · © 2026 SMALL Studio</span>
          <nav className="footer__links" aria-label="Project links">
            <a href="/motion-commons/">Back to index</a>
            <a href="https://github.com/RamezHany/motion-commons">GitHub</a>
            <a href="#top">Back to top ↑</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
