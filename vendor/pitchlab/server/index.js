/**
 * PitchLab Server — Production Express API
 *
 * AI Provider Setup (set ONE of these):
 *
 *   Anthropic Claude (best quality):
 *     ANTHROPIC_API_KEY=sk-ant-...
 *
 *   Groq (fast, generous free tier — recommended if no Anthropic key):
 *     OPENAI_API_KEY=gsk_...
 *     OPENAI_BASE_URL=https://api.groq.com/openai/v1
 *     → Get free key at: https://console.groq.com
 *
 *   Together.ai (free tier available):
 *     OPENAI_API_KEY=...
 *     OPENAI_BASE_URL=https://api.together.xyz/v1
 *     → Get free key at: https://api.together.ai
 *
 *   Mistral (free tier available):
 *     OPENAI_API_KEY=...
 *     OPENAI_BASE_URL=https://api.mistral.ai/v1
 *
 *   OpenAI:
 *     OPENAI_API_KEY=sk-...
 *
 *   Ollama (100% local, no API key):
 *     Install: https://ollama.ai → then: ollama pull llama3
 *     OLLAMA_HOST=http://localhost:11434  (optional, this is default)
 *     OLLAMA_MODEL=llama3                (optional, this is default)
 *
 *   No setup needed:
 *     Smart NLP fallback — always works, extracts real data from your prompt
 */

import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { generateContent } from "./ai.js";
import generateDeck from "./engine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 5000;

// ── Read AI config from environment ──────────────────────────────────────────

const ENV_CONFIG = {
  anthropicKey:  process.env.ANTHROPIC_API_KEY  || null,
  openaiKey:     process.env.OPENAI_API_KEY      || null,
  openaiBaseUrl: process.env.OPENAI_BASE_URL     || null,
  openaiModel:   process.env.OPENAI_MODEL        || null,
  ollamaHost:    process.env.OLLAMA_HOST         || null,
  ollamaModel:   process.env.OLLAMA_MODEL        || null,
};

function detectProvider(cfg) {
  if (cfg.anthropicKey) return "Anthropic Claude";
  if (cfg.openaiKey) {
    const base = cfg.openaiBaseUrl || "";
    if (base.includes("groq"))     return "Groq (Llama 3)";
    if (base.includes("together")) return "Together.ai";
    if (base.includes("mistral"))  return "Mistral";
    return "OpenAI";
  }
  if (cfg.ollamaHost || cfg.ollamaModel) return "Ollama (local)";
  return "Smart fallback (no API needed)";
}

// ─────────────────────────────────────────────────────────────────────────────

const app = express();

app.use(cors({
  origin: "*",   // Allow all origins for local dev; restrict in production
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
}));

app.use(express.json({ limit: "2mb" }));

app.use((req, _res, next) => {
  console.log(`[${new Date().toTimeString().slice(0, 8)}] ${req.method} ${req.path}`);
  next();
});

// ─── Health check ─────────────────────────────────────────────────────────────

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    version: "1.0.0",
    provider: detectProvider(ENV_CONFIG),
    providerConfig: {
      anthropic: !!ENV_CONFIG.anthropicKey,
      openai: !!ENV_CONFIG.openaiKey,
      openaiBaseUrl: ENV_CONFIG.openaiBaseUrl || "https://api.openai.com/v1",
      ollama: !!(ENV_CONFIG.ollamaHost || ENV_CONFIG.ollamaModel),
    },
    timestamp: new Date().toISOString(),
  });
});

// ─── Generate deck ───────────────────────────────────────────────────────────

app.post("/api/generate", async (req, res) => {
  const { prompt, theme, apiKeys } = req.body;

  // Input validation
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "prompt is required" });
  }
  const trimmed = prompt.trim();
  if (trimmed.length < 15) {
    return res.status(400).json({ error: "prompt must be at least 15 characters — describe your startup in detail" });
  }
  if (trimmed.length > 3000) {
    return res.status(400).json({ error: "prompt too long (max 3000 chars)" });
  }

  // Merge env config with request-supplied keys
  // (frontend can optionally pass keys entered in UI)
  const config = {
    ...ENV_CONFIG,
    ...(apiKeys?.anthropic   && { anthropicKey:  apiKeys.anthropic }),
    ...(apiKeys?.openai      && { openaiKey:      apiKeys.openai }),
    ...(apiKeys?.openaiBase  && { openaiBaseUrl:  apiKeys.openaiBase }),
    ...(apiKeys?.ollama      && { ollamaHost:     apiKeys.ollama }),
    ...(apiKeys?.ollamaModel && { ollamaModel:    apiKeys.ollamaModel }),
  };

  try {
    console.log(`[generate] Starting — provider: ${detectProvider(config)}`);
    console.log(`[generate] Prompt: "${trimmed.slice(0, 80)}${trimmed.length > 80 ? "..." : ""}"`);

    const content = await generateContent(trimmed, config);
    console.log(`[generate] Content ready: "${content.companyName}" — ${content.slides?.length} slides`);

    // Apply theme override from request
    if (theme && theme !== "auto") {
      content.theme = theme;
      const themeAccents = {
        dark:  "#22c55e",
        light: "#2563eb",
        coral: "#ef4444",
        amber: "#f59e0b",
        purple: "#a855f7",
      };
      if (themeAccents[theme]) content.accentColor = themeAccents[theme];
    }

    const { filePath, fileName } = await generateDeck(content);
    console.log(`[generate] PPTX built: ${fileName}`);

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    res.setHeader("X-Company-Name", encodeURIComponent(content.companyName || "Company"));
    res.setHeader("X-Slide-Count", String(content.slides?.length || 10));
    res.setHeader("X-Provider", detectProvider(config));

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
    res.on("finish", () => fs.unlink(filePath, () => {}));

  } catch (err) {
    console.error("[generate] Error:", err.message);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Failed to generate deck",
        detail: err.message,
      });
    }
  }
});

// ─── 404 + global error handler ──────────────────────────────────────────────

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, _req, res, _next) => {
  console.error("[unhandled]", err);
  res.status(500).json({ error: "Internal server error" });
});

// ─── Start ────────────────────────────────────────────────────────────────────

const provider = detectProvider(ENV_CONFIG);

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║   PitchLab Server v1.0.0                       ║
║   http://localhost:${PORT}                        ║
╠════════════════════════════════════════════════╣
║   AI Provider: ${provider.padEnd(31)}║
╚════════════════════════════════════════════════╝

  No API key? No problem.
  → Smart NLP fallback always active.
  → For AI content: set ANTHROPIC_API_KEY or OPENAI_API_KEY
  → 100% local & free: install Ollama + run 'ollama pull llama3'
`);
});
