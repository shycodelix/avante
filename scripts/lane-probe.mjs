#!/usr/bin/env node
/* ---------------------------------------------------------------------------
   lane-probe — ask each free lane one short question and keep the answer.

   R-017's cause was the budget, so every probe asks for 2000 tokens. A lane is
   "kept" only when it answers with real text: a 200 with empty `content` is a
   lane that spent the budget on planning, and it is reported, not kept.

     node scripts/lane-probe.mjs [--json]

   Reads OPENROUTER_API_KEY from the environment. The key is never printed.
   --------------------------------------------------------------------------- */

const KEY = process.env.OPENROUTER_API_KEY;
const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const BUDGET = 2000;
const PROMPT = "Reply with one short sentence: what is a frame governor?";

export const LANES = [
  "z-ai/glm-5.4",
  "deepseek/deepseek-v4.1-flash-1214",
  "deepseek/deepseek-v4.1-flash-1017",
  "recursive/flint-v1.1:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3.5-lightning:free",
  "openrouter/free",
  "meta/muse-ember-1.1:free",
];

if (!KEY) {
  console.error("lane-probe: OPENROUTER_API_KEY is not set");
  process.exit(2);
}

const one = async (model) => {
  const started = Date.now();
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${KEY}` },
      body: JSON.stringify({ model, max_tokens: BUDGET, messages: [{ role: "user", content: PROMPT }] }),
      signal: AbortSignal.timeout(90_000),
    });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch {}
    const content = String(data?.choices?.[0]?.message?.content || "").trim();
    return {
      model,
      status: res.status,
      ms: Date.now() - started,
      chars: content.length,
      sample: content.slice(0, 60).replace(/\s+/g, " "),
      reasoning: data?.usage?.completion_tokens_details?.reasoning_tokens ?? null,
      finish: data?.choices?.[0]?.finish_reason ?? null,
      kept: res.ok && content.length > 0,
      detail: res.ok ? "" : text.slice(0, 120),
    };
  } catch (error) {
    return { model, status: 0, ms: Date.now() - started, chars: 0, sample: "", reasoning: null, finish: null, kept: false, detail: `${error?.name}: ${error?.message}` };
  }
};

const results = await Promise.all(LANES.map(one));
if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ budget: BUDGET, results }, null, 2));
} else {
  for (const row of results) {
    console.log(`${row.kept ? "keep" : "drop"} ${row.model} — ${row.status} ${row.ms}ms, ${row.chars} chars${row.reasoning !== null ? `, ${row.reasoning} reasoning` : ""}${row.finish ? `, ${row.finish}` : ""}${row.detail ? ` — ${row.detail}` : ""}`);
  }
  console.log(`kept ${results.filter((row) => row.kept).length}/${results.length} at ${BUDGET} tokens`);
}
