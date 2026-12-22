# Contributing to Motion Commons

Motion Commons is a Next.js monorepo that contains the `@motion-commons/motion` library, the docs and showcase index in `apps/web`, and the showcase apps in `apps/showcase-*`.

## Prerequisites

- Node.js `>=20.9.0`
- npm workspaces (npm 10 or newer)

## Setup

```bash
npm install
npm run dev
```

The docs and showcase index run at `http://localhost:3000`. Every showcase app runs on its own port:

```bash
npm run dev -w @motion-commons/showcase-pen
```

Run all workspaces with `npm run dev:all`.

## Scripts

- `npm run dev` — docs and showcase index.
- `npm run dev:all` — every workspace app.
- `npm run build` — build all workspaces.
- `npm run typecheck` — TypeScript check all workspaces.
- `npm test` — library tests.
- `npm run dev -w @motion-commons/showcase-<name>` — one showcase app.

## Repo layout

- `packages/motion` — `@motion-commons/motion`: hooks, effects and stylesheet.
- `apps/web` — docs at `/docs` and the showcase index at `/`.
- `apps/showcase-*` — individual Next.js showcase apps.
- `references/` — collected source catalog and technique links.
- `scripts/` — helper scripts.

## Adding or polishing a showcase

Each showcase is its own Next.js app. Keep the art direction distinct: strong typography, one accent, hard rules, no generic gradients, glow, purple SaaS styling, or filler copy. Test every change on desktop 1440×900 and mobile 390×844, with no horizontal scroll and no clipped or overlapping text. Every section must size to its content.

## Borrowed work

Anything borrowed from someone else, including a technique, component, asset, or idea, must include a link to its original source in the docs and in code comments. The library is written from scratch; see the technique links in `README.md`.

## Workflow

- Work in small pull requests, one concern per pull request.
- Branch from `main`, open a PR with `Closes #<n>` in the body when it fixes an issue, and wait for the `verify` check in `.github/workflows/ci.yml` plus a review before merging. CI does not grant merge permission by itself.
- GitHub Pages deploys from `main` through `.github/workflows/deploy-pages.yml`.
- Do not create git tags or GitHub releases.
- Do not publish the package or deploy without saying so in the session explicitly.

## Bugs

Report bugs through GitHub Issues with reproduction steps, expected behaviour, actual behaviour, and screenshots where useful. Security issues follow `SECURITY.md`.

## Dependency updates

Dependabot opens weekly npm update PRs. As of v0.1.2 the direct versions are intentional and audited (0 vulnerabilities); planned follow-ups are `next` 16.5.1, a TypeScript bump and an `@types/node` major refresh. Track them as separate issues rather than mixing them into feature PRs.
