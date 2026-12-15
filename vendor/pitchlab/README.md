<div align="center">


<img src="docs/logo.png" alt="PitchLab Logo" width="120" />

# PitchLab

### Open-source AI pitch deck generator

Describe your startup in plain English.  
Get a full, investor-ready `.pptx` in seconds.

[![MIT License](https://img.shields.io/badge/License-MIT-22c55e.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-22c55e?logo=node.js&logoColor=white)](https://nodejs.org)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-22c55e.svg)](CONTRIBUTING.md)
[![No Subscriptions](https://img.shields.io/badge/Subscriptions-None-22c55e.svg)]()
[![Open Source](https://img.shields.io/badge/Open%20Source-%E2%9D%A4-22c55e.svg)]()

<!-- Replace with an actual screenshot once you have one -->
<!-- <img src="docs/screenshot.png" alt="PitchLab Screenshot" width="760" /> -->

</div>

---

## What is PitchLab?

PitchLab turns a paragraph about your startup into a **10-slide, designer-quality pitch deck** — as a real `.pptx` file you can open and edit in PowerPoint, Keynote, or Google Slides.

No templates to fill in. No design skills needed. No subscription. It runs **entirely on your machine.**

**Generated slides:**
Cover · Problem · Solution · Market Opportunity · Product · Business Model · Traction · Team · The Ask · Vision

---

## Features

- **Real `.pptx` output** — not a PDF, not an image. A native PowerPoint file, fully editable
- **Designer-quality layouts** — custom shapes, TAM/SAM/SOM circles, metric cards, use-of-funds bars, step cards
- **Multi-provider AI** — Anthropic, Groq (free), Together.ai (free), OpenAI, Ollama (local). Smart fallback if no key
- **3 themes** — Midnight Dark, Executive Light, Ember Bold
- **100% local** — your pitch content never leaves your machine unless you opt into an AI provider
- **Zero lock-in** — MIT licensed, fork it, customise it, build on it

---

## Quickstart

**Prerequisites:** Node.js 18+ ([download](https://nodejs.org))

```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/pitchlab.git
cd pitchlab

# 2. Install dependencies
npm run setup

# 3. Start the server
npm start
```

Then open `client/index.html` in your browser — that's it. No build step.

```
✓ Server running at http://localhost:5000
✓ Open client/index.html in your browser
✓ Describe your startup → click Generate → download your deck
```

---

## AI Provider Setup

PitchLab works **without any API key** — it uses a smart NLP fallback that extracts real data from your prompt (company name, funding amount, traction metrics, industry market sizes).

For AI-generated content, set **one** of these:

### Option 1 — Groq (Recommended · Free Tier)
Fast, generous free tier. Runs Llama 3.

```bash
# Get your free key at: https://console.groq.com
export OPENAI_API_KEY=gsk_your_key_here
export OPENAI_BASE_URL=https://api.groq.com/openai/v1
npm start
```

### Option 2 — Together.ai (Free Tier)

```bash
# Get your free key at: https://api.together.ai
export OPENAI_API_KEY=your_together_key
export OPENAI_BASE_URL=https://api.together.xyz/v1
npm start
```

### Option 3 — Ollama (100% Local · No Internet · No Key)

```bash
# Install Ollama: https://ollama.ai
ollama pull llama3

# Then just start PitchLab — it auto-detects Ollama
npm start
```

### Option 4 — Anthropic Claude (Best Quality)

```bash
# Get key at: https://console.anthropic.com
export ANTHROPIC_API_KEY=sk-ant-your_key_here
npm start
```

### Option 5 — OpenAI

```bash
export OPENAI_API_KEY=sk-your_key_here
npm start
```

**Or use a `.env` file** — copy `.env.example` to `.env` and fill in your values.

---

## Project Structure

```
pitchlab/
├── client/
│   ├── index.html        ← Frontend UI (no build step needed)
│   └── favicon.svg
├── server/
│   ├── index.js          ← Express API server
│   ├── ai.js             ← Multi-provider AI engine
│   ├── engine.js         ← PPTX slide builder
│   ├── output/           ← Temp files (auto-cleaned after download)
│   └── package.json
├── .env.example          ← Copy to .env and fill in your keys
├── .gitignore
└── package.json          ← Root scripts: setup, start, dev
```

---

## Logo Setup (for contributors / fork owners)

> **Want to add the logo to this README?**

1. Generate your logo (see logo design brief below)
2. Save it as `docs/logo.png` (recommended: 512×512px, transparent background)
3. Uncomment the `<img>` tag at the top of this README

**Logo design brief:**  
- Icon concept: stylised "P" or presentation slide with a spark/lightning element  
- Colors: `#22c55e` (green) on `#080c10` (near-black) background  
- Style: minimal, geometric, no gradients  
- Tools: [Figma](https://figma.com) (free), [Canva](https://canva.com), or prompt an image AI with:

```
Minimal tech startup logo for "PitchLab", 
a pitch deck generator. Letter P formed from 
a presentation slide icon. Green #22c55e accent 
on dark background. Flat, geometric, no gradients. 
SVG style. White background for export.
```

---

## API Reference

### `POST /api/generate`

Generates a `.pptx` deck and streams it as a binary download.

**Request body:**
```json
{
  "prompt": "We're building an AI logistics platform...",
  "theme": "dark",
  "apiKeys": {
    "anthropic": "sk-ant-...",
    "openai": "sk-...",
    "openaiBase": "https://api.groq.com/openai/v1",
    "ollama": "http://localhost:11434"
  }
}
```

All `apiKeys` fields are optional. Server-side env vars take precedence.

**Response headers:**
```
Content-Type: application/vnd.openxmlformats-officedocument.presentationml.presentation
Content-Disposition: attachment; filename="company-pitch-deck.pptx"
X-Company-Name: CompanyName
X-Slide-Count: 10
X-Provider: Groq (Llama 3)
```

### `GET /api/health`
```json
{
  "status": "ok",
  "version": "1.0.0",
  "provider": "Groq (Llama 3)",
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

---

## Customising Slides

Each slide type is a standalone function in `server/engine.js`. Add your own:

```js
// 1. Write the function
function addMySlide(pres, slide, data, theme) {
  addSlideBase(pres, slide, theme, data.title, '11');
  // Add your pptxgenjs elements here
}

// 2. Register it
const SLIDE_BUILDERS = {
  // ...existing builders
  mySlide: addMySlide,
};
```

Then add the slide type to the AI prompt in `server/ai.js` to get AI-generated content for it.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Cannot reach server` | Run `npm start` in the project root |
| Deck generates but AI content is generic | Set an API key (see AI Provider Setup above) |
| Port 5000 already in use | `PORT=5001 npm start` |
| Ollama not working | Run `ollama serve` in a separate terminal first |
| CORS error in browser | Check allowed origins in `server/index.js` line ~20 |
| `.pptx` won't open | Ensure you're opening it in PowerPoint, Keynote, or Google Slides |

---

## Roadmap

- [ ] In-browser slide preview before download
- [ ] Custom logo upload per deck
- [ ] More themes
- [ ] Google Slides export via Drive API
- [ ] CLI mode: `pitchlab generate "your prompt" --theme dark`
- [ ] Monetisation layer (Stripe + credit system)

---

## Contributing

PRs are welcome. For major changes, open an issue first.

```bash
git checkout -b feature/my-feature
# make your changes
git commit -m "feat: add my feature"
git push origin feature/my-feature
# open a Pull Request
```

---

## License

MIT — do whatever you want. Attribution appreciated but not required.

---

<div align="center">
  Built with ❤️ and <a href="https://github.com/gitbrent/PptxGenJS">pptxgenjs</a>
  <br><br>
  <sub>If this helped you, a ⭐ on GitHub goes a long way.</sub>
</div>
