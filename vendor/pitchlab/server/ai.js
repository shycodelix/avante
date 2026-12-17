/**
 * ai.js — Universal AI content engine for PitchLab
 *
 * Provider priority (auto-detected from env vars):
 *   1. Anthropic Claude   — ANTHROPIC_API_KEY=sk-ant-...
 *   2. OpenAI / Groq /    — OPENAI_API_KEY + optional OPENAI_BASE_URL
 *      Together / any       (e.g. Groq: https://api.groq.com/openai/v1)
 *      OpenAI-compatible
 *   3. Ollama (local)     — OLLAMA_HOST=http://localhost:11434 (default)
 *                           OLLAMA_MODEL=llama3 (default)
 *   4. Smart NLP fallback — no keys, no install, works always
 *
 * All providers produce the same output schema → engine.js stays unchanged.
 */

// ─── Shared system prompt ─────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are a world-class pitch deck strategist and startup advisor.
Given a startup description, output a structured pitch deck as JSON ONLY.
No markdown fences, no preamble, no explanation — raw valid JSON only.

Use this exact schema (fill in realistic values based on the startup described):
{
  "companyName": "string — short, memorable name derived from the startup",
  "tagline": "string — max 8 words, punchy investor hook",
  "theme": "dark",
  "accentColor": "#22c55e",
  "slides": [
    { "type": "cover", "title": "Company Name", "subtitle": "Tagline", "gradient": ["#0f172a","#1e293b"] },
    { "type": "problem", "title": "The Problem", "headline": "One sentence pain statement", "points": ["specific pain 1","specific pain 2","specific pain 3"], "stat": { "value": "X%", "label": "short label" } },
    { "type": "solution", "title": "Our Solution", "headline": "What you built", "points": ["benefit 1","benefit 2","benefit 3"], "differentiator": "The one thing competitors can't match" },
    { "type": "market", "title": "Market Opportunity", "tam": { "value": "$XB", "label": "Total Addressable Market" }, "sam": { "value": "$XB", "label": "Serviceable Market" }, "som": { "value": "$XM", "label": "Obtainable (Yr 3)" }, "cagr": "X% CAGR through 20XX" },
    { "type": "product", "title": "Product", "headline": "How it works", "steps": [{ "step": "1", "title": "Step", "desc": "Description" }, { "step": "2", "title": "Step", "desc": "Description" }, { "step": "3", "title": "Step", "desc": "Description" }] },
    { "type": "businessModel", "title": "Business Model", "headline": "How we make money", "streams": [{ "name": "Revenue stream", "desc": "Detail", "margin": "X%" }, { "name": "Revenue stream 2", "desc": "Detail", "margin": "X%" }] },
    { "type": "traction", "title": "Traction", "headline": "Momentum so far", "metrics": [{ "value": "X", "label": "label" }, { "value": "X", "label": "label" }, { "value": "X", "label": "label" }, { "value": "X", "label": "label" }] },
    { "type": "team", "title": "The Team", "members": [{ "name": "Name", "role": "CEO & Co-Founder", "background": "Previously at X" }, { "name": "Name", "role": "CTO & Co-Founder", "background": "Previously at Y" }] },
    { "type": "ask", "title": "The Ask", "amount": "$XM", "round": "Seed", "use": [{ "area": "Area", "percent": 40 }, { "area": "Area", "percent": 35 }, { "area": "Area", "percent": 25 }], "milestone": "Key milestone this funding achieves" },
    { "type": "vision", "title": "The Vision", "headline": "Where we are headed", "statement": "Bold 2-3 sentence vision.", "cta": "Join us" }
  ]
}

Make all numbers specific and realistic. Use real industry market sizes.`;

// ─── Provider: Anthropic ──────────────────────────────────────────────────────

async function callAnthropic(prompt, apiKey) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Anthropic error ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  return parseJsonResponse(data.content[0].text);
}

// ─── Provider: OpenAI-compatible (OpenAI, Groq, Together, Mistral, etc.) ─────
//
// Groq free tier:  OPENAI_API_KEY=gsk_...  OPENAI_BASE_URL=https://api.groq.com/openai/v1
// Together free:   OPENAI_API_KEY=...      OPENAI_BASE_URL=https://api.together.xyz/v1
// OpenAI:          OPENAI_API_KEY=sk-...   (no OPENAI_BASE_URL needed)

async function callOpenAICompat(prompt, apiKey, baseUrl, model) {
  const url = (baseUrl || "https://api.openai.com/v1").replace(/\/$/, "") + "/chat/completions";

  // Pick a sensible default model per provider
  const resolvedModel = model
    || (baseUrl?.includes("groq") ? "llama-3.3-70b-versatile"
      : baseUrl?.includes("together") ? "meta-llama/Llama-3.3-70B-Instruct-Turbo-Free"
      : baseUrl?.includes("mistral") ? "mistral-small-latest"
      : "gpt-4o-mini");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: resolvedModel,
      max_tokens: 4096,
      temperature: 0.4,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OpenAI-compat error ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  return parseJsonResponse(data.choices[0].message.content);
}

// ─── Provider: Ollama (100% local, free) ─────────────────────────────────────
//
// Install: https://ollama.ai
// Run:     ollama run llama3
// Env:     OLLAMA_HOST=http://localhost:11434  (optional, this is default)
//          OLLAMA_MODEL=llama3                 (optional, this is default)

async function callOllama(prompt, host, model) {
  const base = (host || "http://localhost:11434").replace(/\/$/, "");
  const resolvedModel = model || "llama3";

  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: resolvedModel,
      stream: false,
      options: { temperature: 0.4, num_predict: 4096 },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama error ${res.status} — is Ollama running? Try: ollama serve`);
  }

  const data = await res.json();
  return parseJsonResponse(data.message.content);
}

// ─── JSON parser (robust — handles markdown fences) ──────────────────────────

function parseJsonResponse(raw) {
  // Strip ```json ... ``` fences if present
  const clean = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();

  // Find outermost JSON object
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object found in AI response");

  return JSON.parse(clean.slice(start, end + 1));
}

// ─── Smart NLP Fallback (no API, no internet required) ───────────────────────
//
// Parses the user's prompt for real signals:
//  - company name hints ("we're building X", "our product X", "called X")
//  - numbers (ARR, users, funding, growth %)
//  - industry keywords → realistic market sizes
//  - funding ask amounts

function smartFallback(prompt) {
  const p = prompt.toLowerCase();
  const original = prompt;

  // ── Extract company name ──
  let companyName = "Nexus";
  const namePatterns = [
    /(?:called|named|brand(?:ed)?|product(?:\s+is)?)\s+["']?([A-Z][a-zA-Z]{2,18})["']?/,
    /["']([A-Z][a-zA-Z]{2,18})["']\s+(?:is|are|helps|enables|platform|app|tool)/,
    /^([A-Z][a-zA-Z]{2,18})\s+(?:is|are|helps|enables)/,
    /we(?:'re| are) building\s+([A-Z][a-zA-Z]{2,18})/i,
    /our (?:startup|company|app|platform|product) (?:is called |is |)([A-Z][a-zA-Z]{2,18})/i,
  ];
  for (const pat of namePatterns) {
    const m = original.match(pat);
    if (m && m[1] && m[1].length >= 3) { companyName = m[1]; break; }
  }

  // ── Extract numbers from prompt ──
  const nums = [...original.matchAll(/\$?([\d,.]+)\s*([KkMmBb]?)\s*(ARR|MRR|users?|customers?|revenue|funding|raise|growth|%|crore|lakh)?/g)];

  function parseNum(match) {
    const n = parseFloat(match[1].replace(/,/g, ""));
    const mult = { k: 1e3, K: 1e3, m: 1e6, M: 1e6, b: 1e9, B: 1e9 }[match[2]] || 1;
    return n * mult;
  }

  let arr = null, mrr = null, users = null, raise = null, growth = null;
  for (const m of nums) {
    const val = parseNum(m);
    const ctx = (m[3] || "").toLowerCase();
    if (ctx.includes("arr") && !arr) arr = val;
    else if (ctx.includes("mrr") && !mrr) mrr = val;
    else if (ctx.includes("user") || ctx.includes("customer")) users = val;
    else if ((p.includes("raising") || p.includes("raise") || p.includes("funding")) && !raise && val >= 1e5) raise = val;
    else if (ctx.includes("%") || ctx.includes("growth")) growth = val;
  }

  // ── Detect industry → realistic market data ──
  const mk = (t, sa, so, cagr) => ({
    tam: { value: t,  label: "Total Addressable Market" },
    sam: { value: sa, label: "Serviceable Market" },
    som: { value: so, label: "Obtainable (Yr 3)" },
    cagr,
  });
  const industries = {
    fintech:     mk("$320B", "$48B",  "$2.4B", "23% CAGR through 2028"),
    healthtech:  mk("$280B", "$35B",  "$1.8B", "19% CAGR through 2028"),
    edtech:      mk("$120B", "$18B",  "$900M", "16% CAGR through 2028"),
    saas:        mk("$195B", "$42B",  "$2.1B", "21% CAGR through 2028"),
    ecommerce:   mk("$6.3T", "$310B", "$15B",  "11% CAGR through 2028"),
    logistics:   mk("$505B", "$62B",  "$3.1B", "14% CAGR through 2028"),
    ai:          mk("$407B", "$95B",  "$4.8B", "38% CAGR through 2028"),
    realestate:  mk("$380B", "$45B",  "$2.3B", "9% CAGR through 2028"),
    hr:          mk("$38B",  "$9B",   "$450M", "12% CAGR through 2028"),
    gaming:      mk("$220B", "$55B",  "$2.8B", "13% CAGR through 2028"),
    agritech:    mk("$22B",  "$4B",   "$200M", "17% CAGR through 2028"),
    legaltech:   mk("$25B",  "$5B",   "$250M", "11% CAGR through 2028"),
    climatetech: mk("$60B",  "$12B",  "$600M", "28% CAGR through 2028"),
  };

  let market = industries.saas; // default
  for (const [key, data] of Object.entries(industries)) {
    if (p.includes(key) || p.includes(key.replace("tech", ""))) { market = data; break; }
  }
  // Additional keyword checks
  if (p.includes("health") || p.includes("medical") || p.includes("patient") || p.includes("doctor")) market = industries.healthtech;
  else if (p.includes("finance") || p.includes("payment") || p.includes("banking") || p.includes("upi") || p.includes("loan")) market = industries.fintech;
  else if (p.includes("delivery") || p.includes("logistics") || p.includes("shipping") || p.includes("supply chain")) market = industries.logistics;
  else if (p.includes("learn") || p.includes("education") || p.includes("student") || p.includes("course")) market = industries.edtech;
  else if (p.includes("ai") || p.includes("machine learning") || p.includes("llm") || p.includes("generative")) market = industries.ai;
  else if (p.includes("farm") || p.includes("agri") || p.includes("crop") || p.includes("farmer")) market = industries.agritech;
  else if (p.includes("legal") || p.includes("contract") || p.includes("compliance")) market = industries.legaltech;
  else if (p.includes("climate") || p.includes("carbon") || p.includes("sustainability") || p.includes("green")) market = industries.climatetech;

  // ── Format raise amount ──
  const formatRaise = (n) => {
    if (!n) return "$3M";
    if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
    if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
    return `$${n.toFixed(0)}`;
  };

  // ── Format traction metrics from real numbers ──
  const arrFormatted = arr ? (arr >= 1e6 ? `$${(arr / 1e6).toFixed(1)}M` : `$${(arr / 1e3).toFixed(0)}K`) + " ARR" : null;
  const mrrFormatted = mrr ? (mrr >= 1e6 ? `$${(mrr / 1e6).toFixed(1)}M` : `$${(mrr / 1e3).toFixed(0)}K`) + " MRR" : null;
  const usersFormatted = users ? (users >= 1e6 ? `${(users / 1e6).toFixed(1)}M` : users >= 1e3 ? `${(users / 1e3).toFixed(0)}K` : users.toFixed(0)) : null;
  const growthFormatted = growth ? `${growth.toFixed(0)}%` : null;

  const metrics = [];
  if (arrFormatted) metrics.push({ value: arrFormatted, label: "Annual Recurring Revenue" });
  if (mrrFormatted && !arrFormatted) metrics.push({ value: mrrFormatted, label: "Monthly Recurring Revenue" });
  if (usersFormatted) metrics.push({ value: usersFormatted, label: users < 100 ? "Enterprise Customers" : "Active Users" });
  if (growthFormatted) metrics.push({ value: growthFormatted, label: "Month-over-Month Growth" });
  while (metrics.length < 4) {
    const defaults = [
      { value: "85%", label: "Customer Retention" },
      { value: "4.8★", label: "Avg User Rating" },
      { value: "<1wk", label: "Time to Value" },
      { value: "3x", label: "ROI for Customers" },
    ];
    metrics.push(defaults[metrics.length]);
  }

  // ── Detect funding round ──
  const round = p.includes("series a") ? "Series A"
    : p.includes("series b") ? "Series B"
    : p.includes("pre-seed") || p.includes("pre seed") ? "Pre-Seed"
    : p.includes("angel") ? "Angel"
    : "Seed";

  // ── Generate a punchy tagline ──
  // Priority: explicit tagline in prompt → verb phrase from prompt → industry default
  const taglineHints = [
    /(?:tagline|slogan|motto)[:\s]+["']?([^.!?\n]{10,55})["']?/i,
  ];
  const industryTaglines = {
    fintech:     "Smarter money, built for everyone",
    healthtech:  "Better health outcomes at scale",
    edtech:      "Learning that actually works",
    saas:        "Automate everything, grow faster",
    ecommerce:   "Commerce built for the next billion",
    logistics:   "Move goods smarter, not harder",
    ai:          "AI that actually ships value",
    realestate:  "Property intelligence for modern teams",
    hr:          "People-first operations at scale",
    gaming:      "Play more. Build better.",
    agritech:    "Technology rooted in the fields",
    legaltech:   "Legal made fast and affordable",
    climatetech: "Profitable sustainability, at scale",
  };
  let tagline = null;
  for (const pat of taglineHints) {
    const m = original.match(pat);
    if (m && m[1].trim().split(' ').length <= 10) { tagline = m[1].trim(); break; }
  }
  if (!tagline) {
    // Pick from industry map
    for (const [key, tl] of Object.entries(industryTaglines)) {
      if (p.includes(key) || p.includes(key.replace("tech",""))) { tagline = tl; break; }
    }
  }
  if (!tagline) tagline = "Built different. Built to last.";

  // ── Build the output ──
  return {
    companyName,
    tagline,
    theme: "dark",
    accentColor: "#22c55e",
    slides: [
      {
        type: "cover",
        title: companyName,
        subtitle: tagline,
        gradient: ["#0f172a", "#1e293b"],
      },
      {
        type: "problem",
        title: "The Problem",
        headline: "The status quo is broken and expensive",
        points: [
          "Current solutions are fragmented, manual, and slow",
          "Teams lose 30-40% of productive time to inefficient workflows",
          "No existing tool was built for how modern teams actually work",
        ],
        stat: { value: "67%", label: "of teams report critical workflow gaps" },
      },
      {
        type: "solution",
        title: "Our Solution",
        headline: `${companyName} — built from the ground up to fix this`,
        points: [
          "AI-native platform that automates the entire workflow end-to-end",
          "Integrates with existing tools — no migration, no rip-and-replace",
          "Proven 60% reduction in operational overhead from day one",
        ],
        differentiator: `The only platform purpose-built for this exact use case`,
      },
      {
        type: "market",
        title: "Market Opportunity",
        ...market,
      },
      {
        type: "product",
        title: "Product",
        headline: "Simple to start. Powerful at scale.",
        steps: [
          { step: "1", title: "Connect", desc: "Integrate with your existing stack in under 10 minutes — no code required" },
          { step: "2", title: "Automate", desc: "Our AI maps your workflows and starts optimising immediately" },
          { step: "3", title: "Scale", desc: "Deploy across your entire organisation with zero downtime" },
        ],
      },
      {
        type: "businessModel",
        title: "Business Model",
        headline: "Land-and-expand SaaS with high NDR",
        streams: [
          { name: "Pro Subscription", desc: "Per-seat monthly SaaS — $49–$199/user/mo", margin: "82%" },
          { name: "Enterprise License", desc: "Annual contracts $50K–$500K with SLA", margin: "74%" },
        ],
      },
      {
        type: "traction",
        title: "Traction",
        headline: "Strong early momentum",
        metrics: metrics.slice(0, 4),
      },
      {
        type: "team",
        title: "The Team",
        members: [
          { name: "Founder One", role: "CEO & Co-Founder", background: "10+ years in the industry, previously scaled 0→$10M ARR" },
          { name: "Founder Two", role: "CTO & Co-Founder", background: "Ex-Big Tech engineering lead, built infra at scale" },
        ],
      },
      {
        type: "ask",
        title: "The Ask",
        amount: formatRaise(raise),
        round,
        use: [
          { area: "Product & Engineering", percent: 45 },
          { area: "Sales & Growth", percent: 35 },
          { area: "Operations & Hiring", percent: 20 },
        ],
        milestone: `Reach $${raise && raise >= 1e6 ? Math.round(raise / 1e5) / 10 : 5}M ARR and close 10 enterprise accounts`,
      },
      {
        type: "vision",
        title: "The Vision",
        headline: "Redefining the category entirely",
        statement: `In three years, ${companyName} will be the default operating layer for this industry. We are not incrementally improving the status quo — we are replacing it.`,
        cta: "Let's build the future together",
      },
    ],
  };
}

// ─── Main export — auto-selects best available provider ──────────────────────

export async function generateContent(prompt, config = {}) {
  const {
    anthropicKey,
    openaiKey,
    openaiBaseUrl,
    openaiModel,
    ollamaHost,
    ollamaModel,
    provider,        // optional override: "anthropic"|"openai"|"ollama"|"fallback"
  } = config;

  // Explicit provider override
  if (provider === "fallback") return smartFallback(prompt);

  // Auto-detect best available provider
  try {
    if ((provider === "anthropic" || (!provider && anthropicKey)) && anthropicKey) {
      console.log("[AI] Using provider: Anthropic Claude");
      return await callAnthropic(prompt, anthropicKey);
    }

    if ((provider === "openai" || (!provider && openaiKey)) && openaiKey) {
      const label = openaiBaseUrl
        ? openaiBaseUrl.includes("groq") ? "Groq"
          : openaiBaseUrl.includes("together") ? "Together.ai"
          : openaiBaseUrl.includes("mistral") ? "Mistral"
          : "OpenAI-compatible"
        : "OpenAI";
      console.log(`[AI] Using provider: ${label}`);
      return await callOpenAICompat(prompt, openaiKey, openaiBaseUrl, openaiModel);
    }

    if (provider === "ollama" || (!provider && !anthropicKey && !openaiKey)) {
      // Try Ollama (may fail if not installed — falls through to fallback)
      try {
        console.log(`[AI] Trying provider: Ollama (${ollamaModel || "llama3"})`);
        return await callOllama(prompt, ollamaHost, ollamaModel);
      } catch (ollamaErr) {
        console.log(`[AI] Ollama unavailable: ${ollamaErr.message}`);
        console.log("[AI] Using: Smart NLP fallback");
        return smartFallback(prompt);
      }
    }
  } catch (err) {
    console.error(`[AI] Provider failed: ${err.message}`);
    console.log("[AI] Falling back to smart NLP parser");
    return smartFallback(prompt);
  }

  console.log("[AI] No provider configured — using smart NLP fallback");
  return smartFallback(prompt);
}
