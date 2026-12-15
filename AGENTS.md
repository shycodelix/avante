# AGENTS.md — how to work in this repo

Avante is the engine, the world and the room. The site, the esports site and
clipfarm take their copy from here. Read this before you change anything.

## The rules that are not negotiable

- **Free and open source only.** MIT, Apache-2.0, BSD, ISC, Unlicense, CC0,
  CC-BY (with credit) and OFL fonts. No purchase, no subscription, no Pro tier.
  If a licence is unclear, skip the thing and say so.
- **One licence source.** `licenses.json` is the only place a licence is written
  down. `scripts/notices.mjs` generates `THIRD_PARTY_NOTICES.md` from it, and
  `scripts/check-licences.mjs` fails the build on an asset no entry covers.
  A new dependency and its entry go in the same commit.
- **Native resolution.** Never downscale an asset or a capture. Captures are at
  390 and 1440 wide, devicePixelRatio 2.
- **Small commits, clear messages.** Main stays shippable.

## The eight agent skills

They live in `.agents/skills/`, pinned by commit in `.agents/skills/LOCK.json`.
Do not edit a vendored skill's rules: our differences go in `.agents/skills/<name>-shy/`.
A shared design-method pointer is the one local note added to the design skills.

The design skills also read the shared free checklist at
`.agents/skills/design-taste-tobi/CHECKLIST.md` (source: Tobi, "How to Make
Claude Design Like a Real Studio", https://x.com/tobiadonadon_/article/2124269680122638822).

### make-interfaces-feel-better — `jakubkrehel/make-interfaces-feel-better` (MIT)
- For: micro-interactions, spacing, type and hierarchy on screens that already exist.
- Use when: a screen works but feels flat, cramped or unconsidered.
- Rule: every interactive element gets a hover, a focus ring and a press state, or it is not finished.

### better-design — `Moddingflow/better-design` (MIT)
- For: art direction and frontend design; the main "look less default" lever.
- Use when: starting a page or a window, or when a screen reads as a template.
- Rule: pick a direction from the product before you pick a colour; no centred hero on a purple gradient.

### spotkit — `Devesh-Shirsath/spotkit` (MIT)
- For: minimal abstract SVG icons from a feature description.
- Use when: any new icon is needed on the site, the desk or esports.
- Rule: use Spotkit for any new icon; no generic icon font, no emoji as an icon.

### awesome-motion-design — `frankxai/awesome-motion-design-agent-skills` (CC0)
- For: GSAP, Motion, Remotion, Lottie and Rive guidance; the reference for motion tokens.
- Use when: writing a duration, an easing or a stagger, or auditing motion.
- Rule: motion comes from a token (`--dur-*`, `--ease-*`), never a number typed into a component.

### extract-design-system — `arvindrk/extract-design-system` (MIT)
- For: pulling colour, type, spacing, radius and shadow tokens out of a page.
- Use when: proving `DESIGN.md` matches what ships, or studying a reference.
- Rule: run it on our own site to check the tokens; run it on references to learn, never to copy.

### logo-design — `kaankiziltug/logo-design-skill` (MIT)
- For: logo principles, marks and wordmarks.
- Use when: the Avante Esports mark or the Shy wordmark is drawn or revised.
- Rule: a mark must read at 16 px in one colour before it gets a gradient.

### cc-skills — `samber/cc-skills` (MIT)
- For: `frontend-design-deslop` and `skill-progressive-disclosure-design`.
- Use when: a UI reads as AI-generated, or a skill file has grown too long to follow.
- Rule: take the design and frontend skills only; the copywriting and ops skills are not vendored.

### remocn — `Remocn/remocn` (MIT)
- For: Remotion scenes, transitions and backgrounds for the showreel and clips.
- Use when: a video piece is cut, and only after the visual language is settled.
- Rule: Remocn is last; do not animate a look that is about to change.

## Where things are

- `packages/avante-engine/` — the shared engine modules (room physics, licences).
- `licenses.json`, `licences/`, `THIRD_PARTY_NOTICES.md` — the licence record.
- `patches/` — site commits published for the site chat, with a README each.
