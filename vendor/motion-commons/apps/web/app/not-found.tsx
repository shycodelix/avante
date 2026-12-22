import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <div className="not-found__inner">
        <span className="eyebrow">404 / Off the map</span>
        <h1>This page did not move.</h1>
        <p>
          The URL you followed is not part of Motion Commons. Start from the
          showcase index, the documentation, or the source repository.
        </p>
        <div className="not-found__actions">
          <Link className="button button--solid" href="/">
            Showcase index
          </Link>
          <Link className="button" href="/docs">
            Documentation
          </Link>
          <a
            className="button"
            href="https://github.com/RamezHany/motion-commons"
            rel="noopener noreferrer"
          >
            Source on GitHub
          </a>
        </div>
      </div>
    </main>
  );
}
