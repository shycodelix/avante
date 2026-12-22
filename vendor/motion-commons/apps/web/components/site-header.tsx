import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand" aria-label="Motion Commons home">
          <span className="brand__mark">HF</span>
          <span className="brand__name">MOTION COMMONS</span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/">Showcase</Link>
          <Link href="/docs">Docs</Link>
          <a href="https://github.com/RamezHany/motion-commons" target="_blank" rel="noreferrer">
            Source
          </a>
          <a
            className="site-star"
            href="https://github.com/RamezHany/motion-commons"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star Motion Commons on GitHub"
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
              <path fill="currentColor" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>
            </svg>
            Star on GitHub
          </a>
        </nav>
        <span className="site-header__version">v0.1.2</span>
      </div>
    </header>
  );
}
