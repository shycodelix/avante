![Motion Commons library banner](.github/assets/banner.svg)

[![License: MIT](https://img.shields.io/badge/license-MIT-ff4b1f?style=flat-square)](https://opensource.org/licenses/MIT) [![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square)](https://nextjs.org/) [![Live demo](https://img.shields.io/badge/live-demo-ff4b1f?style=flat-square)](https://ramezhany.github.io/motion-commons/) [![Star on GitHub](https://img.shields.io/github/stars/RamezHany/motion-commons?style=flat-square&color=ff4b1f)](https://github.com/RamezHany/motion-commons) [![Sponsor](https://img.shields.io/badge/sponsor-support-ff4b1f?style=flat-square)](https://github.com/sponsors/RamezHany)

# Motion Commons

Motion Commons is a set of scroll-native motion primitives for Next.js — hooks and components for reveals, scrubbing, pinning and frame-accurate media, built for developers who want cinematic brand-site motion without a runtime animation library.

It is free and MIT-licensed, written from scratch, and demonstrated across 56 showcase apps. Our techniques were observed on community sites such as Higgsfield and other work we studied; no code, images, or assets are copied wholesale.

**Author:** [Ramez Hany](https://ramez-hany.com) · [GitHub](https://github.com/RamezHany) · [LinkedIn](https://www.linkedin.com/in/rramez-hany)

## Attribution

Any component taken from someone else must include a link to that component's original source, next to the component in the docs and in the code comments.

Version 0.1 contains only original implementations. No component, image, or asset was borrowed. The links under "Techniques studied" point to documentation of ideas and visual patterns; they are not sources of copied code.

## Source catalog

- `references/higgsfield-library-review.csv` — 43 repos of sites and games built with or using Higgsfield.
- `references/higgsfield-kits-and-clones.csv` — 12 kits, skills, and alternatives.
- `references/higgsfield-worthy-repos.csv` — same 43 repos without the library-pick column.

The review file and the worthy file contain the same repo data. The library-pick column is empty. Nothing was marked yet. The kits file lists generators and prompt packs, not sites to imitate.

## Packages

| Path | What it is |
| --- | --- |
| `packages/motion` | `@motion-commons/motion` — reusable hooks, effects, and stylesheet |
| `apps/web` | Live docs at `/docs` and the showcase index at `/` |

## Quick start

```bash
npm install
npm run dev      # http://localhost:3000
npm run typecheck
npm test
npm run build
```

The library is linked into the web app through npm workspaces. It is publishable at version 0.1.2 but has not been published to a registry.

## Use in another Next.js site

When the package is published:

```bash
npm install @motion-commons/motion
```

```tsx
// app/layout.tsx
import "@motion-commons/motion/styles.css";
```

```tsx
// app/page.tsx
import { Reveal, TextReveal, PinnedSection } from "@motion-commons/motion";

<Reveal as="h1" variant="up">Built to move</Reveal>
<TextReveal text="Every frame earns its place" split="chars" stagger={30} />
<PinnedSection length="150vh">
  {(progress) => <h2>{(progress * 100).toFixed(0)}%</h2>}
</PinnedSection>
```

Every effect is a client component. Hooks and effects are SSR-safe and honor `prefers-reduced-motion`.

## API

| API | Kind | What it does |
| --- | --- | --- |
| `useScrollProgress` | hook | 0–1 progress of an element through the viewport |
| `useInView` | hook | viewport entry with threshold and once options |
| `useReducedMotion` | hook | live reduced-motion preference |
| `clamp`, `lerp`, `mapRange`, `progressBetween`, `easeOutCubic` | utilities | numeric helpers used by the effects |
| `ScrollScrub` | component | headless progress via render prop and `--hf-progress` |
| `Reveal` | component | directional, scale, blur, or clip reveal on entry |
| `Parallax` | component | x/y offset driven by scroll |
| `PinnedSection` | component | sticky full-viewport stage with progress |
| `TextReveal` | component | word or character staging, on entry or on scroll |
| `ImageReveal` | component | clip-edge reveal with slight scale |
| `VideoScrub` | component | scroll position drives a video playhead |
| `FrameSequence` | component | canvas image-sequence scrub |

Full props, code samples, and live demos: `/docs`.

## Techniques studied

| Technique | Our implementation | Reference documentation |
| --- | --- | --- |
| Scroll-scrub video with matched first frame and frequent keyframes | `VideoScrub` | [Arko build notes](https://github.com/midudev/mcp-higgsfield-landing), [Flight build notes](https://github.com/Moh4696/How-I-built-Flight-Website), [Comet design notes](https://github.com/ankitstage21/comet-to-the-moon) |
| Canvas frame sequence for the "3D scroll" look | `FrameSequence` | [Comet design notes](https://github.com/ankitstage21/comet-to-the-moon), [gb-website](https://github.com/adi26nova12/gb-website) |
| Pinned cinematic chapters and lift-off handoff | `PinnedSection` | [Ferrow detail sheet](https://sam1983aing.github.io/ferrow-3d-landing/detail-sheet/), [CERAMM](https://github.com/nadergerges/ceramm_website) |
| Scroll reveal and staged copy | `Reveal`, `TextReveal` | [Ferrow detail sheet](https://sam1983aing.github.io/ferrow-3d-landing/detail-sheet/), [Arko](https://github.com/midudev/mcp-higgsfield-landing) |
| Two-layer parallax | `Parallax` | [MontsViet](https://github.com/MichelPogossian/MontsViet) |
| Clip-edge product reveal | `ImageReveal` | [Comet](https://github.com/ankitstage21/comet-to-the-moon), [Shehwaz transport](https://github.com/Shehwaz81/shehwaz-transport) |
| Reduced-motion and poster fallbacks | all effects | [Arko](https://github.com/midudev/mcp-higgsfield-landing), [Comet](https://github.com/ankitstage21/comet-to-the-moon) |

The kits and prompt packs in `references/higgsfield-kits-and-clones.csv` generate sites. They are tooling notes, not design references.

## Visual direction

The showcase index takes its structure from the [GSAP homepage](https://gsap.com/): oversized headline, a tools grid, and a showcase wall. Our treatment uses a near-black canvas, one signal accent, hard rules, and short factual copy. No generic gradients, glow, purple SaaS styling, or filler text.

## Planned showcases (Next.js, Vercel)

This topic is a trend. The brands below are examples, not a limit. Add more showcases freely, especially trending brand and site types.

Examples:

1. Marketing company
2. Pen brand
3. Clothing brand
4. Stickers brand

The current index previews eight featured directions: FIELDWORK (research studio), FORM & SEAM (clothing label), SLOW BURN (hot sauce), SKIN / 04 (skincare), REP / 01 (gym), CARRY / 04 (backpack), COLD / 5 (drinks), and HABITAT (outdoor gear).

Each showcase can be its own repo. Target feel: the GSAP site, scroll-driven cinematic motion, polished and not generic.

## Running the showcases

Every showcase is a Next.js app in this workspace so each one imports the library directly. They can be split into separate repos under RamezHany later without changing their code.

| App | Brand | Run |
| --- | --- | --- |
| `@motion-commons/showcase-marketing` | Marketing studio | `npm run dev -w @motion-commons/showcase-marketing` |
| `@motion-commons/showcase-pen` | Pen brand | `npm run dev -w @motion-commons/showcase-pen` |
| `@motion-commons/showcase-clothing` | Clothing brand | `npm run dev -w @motion-commons/showcase-clothing` |
| `@motion-commons/showcase-stickers` | Sticker brand | `npm run dev -w @motion-commons/showcase-stickers` |
| `@motion-commons/showcase-architecture` | Architecture studio | `npm run dev -w @motion-commons/showcase-architecture` |
| `@motion-commons/showcase-coffee` | Coffee roaster | `npm run dev -w @motion-commons/showcase-coffee` |
| `@motion-commons/showcase-sneaker` | Sneaker label | `npm run dev -w @motion-commons/showcase-sneaker` |
| `@motion-commons/showcase-festival` | Music festival | `npm run dev -w @motion-commons/showcase-festival` |
| `@motion-commons/showcase-realestate` | Real estate studio | `npm run dev -w @motion-commons/showcase-realestate` |
| `@motion-commons/showcase-restaurant` | Restaurant | `npm run dev -w @motion-commons/showcase-restaurant` |
| `@motion-commons/showcase-perfume` | Perfume house | `npm run dev -w @motion-commons/showcase-perfume` |
| `@motion-commons/showcase-skincare` | Skincare lab | `npm run dev -w @motion-commons/showcase-skincare` |
| `@motion-commons/showcase-fintech` | Fintech app | `npm run dev -w @motion-commons/showcase-fintech` |
| `@motion-commons/showcase-travel` | Travel agency | `npm run dev -w @motion-commons/showcase-travel` |
| `@motion-commons/showcase-eyewear` | Eyewear maker | `npm run dev -w @motion-commons/showcase-eyewear` |
| `@motion-commons/showcase-headphones` | Headphones | `npm run dev -w @motion-commons/showcase-headphones` |
| `@motion-commons/showcase-furniture` | Furniture maker | `npm run dev -w @motion-commons/showcase-furniture` |
| `@motion-commons/showcase-skate` | Skate brand | `npm run dev -w @motion-commons/showcase-skate` |
| `@motion-commons/showcase-watch` | Watch brand | `npm run dev -w @motion-commons/showcase-watch` |
| `@motion-commons/showcase-car` | Electric car | `npm run dev -w @motion-commons/showcase-car` |
| `@motion-commons/showcase-bakery` | Bakery | `npm run dev -w @motion-commons/showcase-bakery` |
| `@motion-commons/showcase-jewelry` | Jewelry studio | `npm run dev -w @motion-commons/showcase-jewelry` |
| `@motion-commons/showcase-gaming` | Gaming studio | `npm run dev -w @motion-commons/showcase-gaming` |
| `@motion-commons/showcase-photography` | Photography portfolio | `npm run dev -w @motion-commons/showcase-photography` |
| `@motion-commons/showcase-record` | Record label | `npm run dev -w @motion-commons/showcase-record` |
| `@motion-commons/showcase-fitness` | Fitness gym | `npm run dev -w @motion-commons/showcase-fitness` |
| `@motion-commons/showcase-designstudio` | Design studio | `npm run dev -w @motion-commons/showcase-designstudio` |
| `@motion-commons/showcase-magazine` | Architecture magazine | `npm run dev -w @motion-commons/showcase-magazine` |
| `@motion-commons/showcase-florist` | Florist | `npm run dev -w @motion-commons/showcase-florist` |
| `@motion-commons/showcase-juice` | Juice brand | `npm run dev -w @motion-commons/showcase-juice` |
| `@motion-commons/showcase-tea` | Tea house | `npm run dev -w @motion-commons/showcase-tea` |
| `@motion-commons/showcase-bookstore` | Bookstore | `npm run dev -w @motion-commons/showcase-bookstore` |
| `@motion-commons/showcase-brewery` | Craft brewery | `npm run dev -w @motion-commons/showcase-brewery` |
| `@motion-commons/showcase-spirits` | Distillery | `npm run dev -w @motion-commons/showcase-spirits` |
| `@motion-commons/showcase-backpack` | Backpack maker | `npm run dev -w @motion-commons/showcase-backpack` |
| `@motion-commons/showcase-running` | Running club | `npm run dev -w @motion-commons/showcase-running` |
| `@motion-commons/showcase-interior` | Interior studio | `npm run dev -w @motion-commons/showcase-interior` |
| `@motion-commons/showcase-cybersecurity` | Security company | `npm run dev -w @motion-commons/showcase-cybersecurity` |
| `@motion-commons/showcase-film` | Film studio | `npm run dev -w @motion-commons/showcase-film` |
| `@motion-commons/showcase-makeup` | Makeup brand | `npm run dev -w @motion-commons/showcase-makeup` |
| `@motion-commons/showcase-salon` | Hair salon | `npm run dev -w @motion-commons/showcase-salon` |
| `@motion-commons/showcase-pet` | Pet brand | `npm run dev -w @motion-commons/showcase-pet` |
| `@motion-commons/showcase-baby` | Baby brand | `npm run dev -w @motion-commons/showcase-baby` |
| `@motion-commons/showcase-candle` | Candle studio | `npm run dev -w @motion-commons/showcase-candle` |
| `@motion-commons/showcase-ceramics` | Ceramics studio | `npm run dev -w @motion-commons/showcase-ceramics` |
| `@motion-commons/showcase-plant` | Plant shop | `npm run dev -w @motion-commons/showcase-plant` |
| `@motion-commons/showcase-chocolate` | Chocolate maker | `npm run dev -w @motion-commons/showcase-chocolate` |
| `@motion-commons/showcase-icecream` | Ice cream brand | `npm run dev -w @motion-commons/showcase-icecream` |
| `@motion-commons/showcase-hotsauce` | Hot sauce maker | `npm run dev -w @motion-commons/showcase-hotsauce` |
| `@motion-commons/showcase-camera` | Camera maker | `npm run dev -w @motion-commons/showcase-camera` |
| `@motion-commons/showcase-smarthome` | Smart home | `npm run dev -w @motion-commons/showcase-smarthome` |
| `@motion-commons/showcase-museum` | Design museum | `npm run dev -w @motion-commons/showcase-museum` |
| `@motion-commons/showcase-university` | Design school | `npm run dev -w @motion-commons/showcase-university` |
| `@motion-commons/showcase-bicycle` | Bicycle brand | `npm run dev -w @motion-commons/showcase-bicycle` |
| `@motion-commons/showcase-outdoor` | Outdoor gear | `npm run dev -w @motion-commons/showcase-outdoor` |
| `@motion-commons/showcase-logistics` | Logistics company | `npm run dev -w @motion-commons/showcase-logistics` |

Use `npm run dev:all` to start every app, or `npm run build` to build all workspaces. Every showcase draws its visuals in CSS and SVG. Fonts are self-hosted at build time through next/font/google; no external images or video assets are loaded.

## FAQ

**What is Motion Commons?**
Motion Commons is a set of scroll-native motion primitives for Next.js — hooks and components for reveals, scrubbing, pinning and frame-accurate media, built for developers who want cinematic brand-site motion without a runtime animation library.

**How do I add it to a Next.js app?**
Install `@motion-commons/motion`, import its stylesheet once in your root layout, then use any primitive as a client component. The [live documentation](https://ramezhany.github.io/motion-commons/docs/) has the full setup.

**How do I scroll-scrub a scene?**
Wrap content in `ScrollScrub` and use the progress value passed to your render function, or read the `--hf-progress` CSS variable in your stylesheet.

**How does it handle reduced motion?**
Every primitive exposes a stable static pose under `prefers-reduced-motion`. Content stays visible and in document order; effects are not simply switched off.

**Do I need another animation library?**
No. The engine is IntersectionObserver, requestAnimationFrame and CSS. There is no runtime animation dependency.

## How it compares

| Tool | Strength | Where Motion Commons differs |
| --- | --- | --- |
| GSAP | A mature general-purpose animation engine with a large plugin ecosystem. | Motion Commons is a small set of scroll-specific primitives with no runtime engine; it is not a replacement for timeline authoring. |
| Framer Motion | Excellent component-level gesture and layout animation for React interfaces. | Motion Commons focuses on scroll-linked scenes, pinning and frame-accurate media rather than UI transitions. |

## Workflow

Work in small pull requests, one concern per pull request. Merge each when it is ready so the branch stays clean.
## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for prerequisites, scripts, repo layout, showcase quality bar, and pull request workflow.

## License

MIT. See [LICENSE](./LICENSE). Third-party references are documented in [NOTICE](./NOTICE).