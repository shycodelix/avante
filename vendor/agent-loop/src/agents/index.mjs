import { runClaude } from "./claude.mjs";
import { runCodex } from "./codex.mjs";

const ADAPTERS = { claude: runClaude, codex: runCodex };

export async function invokeAgent({ preferred, request, config, processRunner, adapterOverrides = {} }) {
  const fallback = config.agents.fallback;
  const candidates = [preferred, fallback].filter((name, index, all) => name && all.indexOf(name) === index);
  const attempts = [];

  for (const name of candidates) {
    const adapter = adapterOverrides[name] ?? ADAPTERS[name];
    const result = await adapter(request, config.agents[name], processRunner);
    attempts.push({ agent: name, result });
    if (result.ok) return { agent: name, result, attempts };
    if (!result.infrastructureFailure) break;
  }
  return { agent: attempts.at(-1)?.agent ?? preferred, result: attempts.at(-1)?.result, attempts };
}
