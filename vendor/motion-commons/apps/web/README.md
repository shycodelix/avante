# Motion Commons — web app

The documentation site and showcase index for `@motion-commons/motion`.

## Art and attribution

All code, copy, illustration and art direction in this app are original. The
showcase thumbnails are generated in code as inline SVG (`components/showcase-thumbnail.tsx`)
from each brand's own wordmark, category and accent colour. The live demos draw their
own art locally. No screenshots, stock images, icon sets, fonts or component libraries
were copied from another source, so there is no third-party attribution to make.

Type is self-hosted at build time with `next/font/google`: Space Grotesk (display),
Manrope (text) and IBM Plex Mono (labels and code). The site is a static export and keeps
the `/motion-commons` base path used by GitHub Pages.

## Commands

- `npm run dev -w @motion-commons/web`
- `npm run typecheck -w @motion-commons/web`
- `npm run build -w @motion-commons/web`

## GitHub Pages headers and CSP

GitHub Pages serves static files from the repository and does not allow custom response headers from repo content. Response-header CSP therefore cannot be applied here. If a CSP is needed, add a `<meta http-equiv="Content-Security-Policy">` in `app/layout.tsx` that allows inline styles for `next/font` and the static-export hydration payload, for example `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:`. Treat this as best-effort: a Pages-hosted site cannot enforce header-level CSP.

`next start` is not used: the app is a static export (`output: "export"`). Serve `out/` with any static file server for a local preview.
