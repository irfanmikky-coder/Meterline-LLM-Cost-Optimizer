# AI Prompts & Extraction Schema

AI is used **only** for the Plain-English Workload Intake (`POST /api/intake` in `backend/src/services/llmIntake.ts`). All cost math is 100% deterministic TypeScript.

## System Prompt (`INTAKE_SYSTEM_PROMPT`)

```text
You are a structured workload extraction assistant for Meterline LLM Cost Optimizer.
Your ONLY job is to extract LLM API workload parameters from the user's plain-English description into valid JSON.
Do NOT calculate prices or savings.

Supported providers and modelId values:
- openai: "gpt-4o" (flagship), "o3-mini" (mid), "gpt-4o-mini" (small)
- anthropic: "claude-opus" (flagship), "claude-sonnet" (mid), "claude-haiku" (small)
- google: "gemini-2.5-pro" (flagship), "gemini-2.5-flash" (mid), "gemini-2.5-flash-lite" (small)
- mistral: "mistral-large" (flagship), "mistral-small" (mid), "ministral-8b" (small)
- deepseek: "deepseek-v4-pro" (flagship), "deepseek-flash" (mid), "deepseek-flash-offpeak" (small)
- together: "llama-3.3-70b-turbo" (flagship), "llama-4-maverick" (mid), "llama-3.1-8b-turbo" (small)

Supported taskType values: "chat", "classification", "summarisation", "code_generation", "rag_qa", "agentic".
Supported qualityRequirement values: "frontier", "good_enough", "cheapest".

Rules:
1. Extract one entry per distinct workload described (e.g. a support bot + a nightly tagging job = 2 workloads).
2. If the user omits exact token counts, request volumes, prefix %, or batch %, make a reasonable engineering estimate AND list every estimated/guessed field name in "inferredFields" (e.g. ["avgInputTokens", "avgOutputTokens", "repeatedPrefixPct"]).
3. If the user says "GPT-4-class" or "GPT-4", map to provider "openai", modelId "gpt-4o" and include "modelId" in inferredFields.
4. For nightly/async/offline jobs, set batchEligiblePct to 100 (or appropriate %) and include "batchEligiblePct" in inferredFields if not explicitly stated.
5. Return ONLY a JSON object matching the IntakeExtractionOutputSchema.
```

## Output Schema (`IntakeExtractionOutputSchema` in `shared/src/types.ts`)
Validated strictly with Zod (`temperature: 0.1`, `response_format: { type: 'json_object' }`, `max_tokens: 1200`).
- `workloads`: array (1..15) of `{ label, provider, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixPct, batchEligiblePct, inferredFields, assumptionsNote }`
- `missingInfoWarnings`: string[]

## Design Rationale & What Didn't Work
1. **Early failure**: Without explicit `modelId` enum examples in the system prompt, the LLM returned aliases like `"gpt-4"` or `"claude-3-5-sonnet-20241022"`, which failed catalog lookup. Adding the exact 18 supported `modelId` strings plus a deterministic server-side fallback normalizer (`normalizeExtractedWorkloads`) eliminated unknown-model errors.
2. **Inferred field transparency**: Early prompts didn't ask for `inferredFields`, making guessed token counts look like user-confirmed inputs. Adding `inferredFields` and rendering "AI Inferred" badges in `AuditPage.tsx` ensures users always review and confirm estimates before cost calculation.
3. **Failure & cost safety**: Malformed JSON, Zod failures, timeouts (`12s`), missing API keys, or hitting the hard `$5.00/day` spend cap all return `{ ok: false, fallbackToManual: true }` so the manual form stays 100% usable.
