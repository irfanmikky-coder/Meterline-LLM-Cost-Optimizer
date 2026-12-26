# Pricing Sources

**Reviewed: 2026-12-26. Currency: USD per 1 million tokens.** All model entries in `shared/src/pricing.ts` carry an exact provider API model ID, source URL, verification date, context limit for the quoted rate and standard input/output rates. Runtime calculations reject unsupported IDs, invalid rates and rates older than 30 days. Recheck the official source before using an estimate for a purchasing decision.

## Shipped standard rates

| Provider | Exact API model ID | Input | Output | Cached input | Context/rate constraint | Official source |
| --- | --- | ---: | ---: | ---: | --- | --- |
| OpenAI | `gpt-6.3-astra` | $8.00 | $40.00 | $0.40 | Short rate through 272k input; cache write $10 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) |
| OpenAI | `gpt-6.2-sol` | $2.00 | $10.00 | $0.10 | Short rate through 272k input; cache write $2.50 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) |
| OpenAI | `gpt-6-luna` | $0.10 | $0.50 | $0.01 | Short rate through 272k input; cache write $0.125 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) |
| Anthropic | `claude-opus-5-6` | $4.00 | $20.00 | $0.20 | Capped at 200k input; 5m cache write $5 | [Anthropic Opus/Sonnet 5.6 pricing](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) |
| Anthropic | `claude-sonnet-5-6` | $2.00 | $10.00 | $0.10 | Capped at 200k input; 5m cache write $2.50 | [Anthropic Opus/Sonnet 5.6 pricing](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) |
| Anthropic | `claude-haiku-5-5` | $0.10 | $0.50 | $0.01 | Applies through 100k prompt; cache write $0.125 | [Anthropic Haiku 5.5 pricing](https://www.anthropic.com/claude-haiku-5-5) |
| Google | `gemini-3.1-pro-preview` | $2.00 | $12.00 | — | Applies through 200k prompt; not on free tier | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Google | `gemini-3.5-flash-lite` | $0.30 | $2.50 | — | Standard paid tier; 1M input context | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Google | `gemini-3.1-flash-lite` | $0.25 | $1.50 | — | Standard paid tier; 1M input context | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Mistral | `mistral-large-4` | $0.70 | $2.10 | $0.07 | 1M input context | [Mistral API pricing](https://docs.mistral.ai/inference/pricing) |
| Mistral | `mistral-small-4` | $0.15 | $0.60 | — | 1M input context | [Mistral API pricing](https://docs.mistral.ai/inference/pricing) |
| Mistral | `ministral-3-8b` | $0.15 | $0.15 | — | 256k input context | [Mistral API pricing](https://docs.mistral.ai/inference/pricing) |
| DeepSeek | `deepseek-v4-pro` | $1.32 peak | $3.96 peak | $0.044 peak | 1M input context; time-varying off-peak prices excluded | [DeepSeek model pricing](https://api-docs.deepseek.com/quick_start/pricing/) |
| DeepSeek | `deepseek-flash` | $0.30 peak | $1.20 peak | $0.006 peak | 1M input context; resolves to V4.1 Flash 1214; off-peak prices excluded | [DeepSeek model pricing](https://api-docs.deepseek.com/quick_start/pricing/) |
| Together | `deepseek-ai/DeepSeek-V4.1-Flash-1214` | $0.24 | $0.96 | $0.0048 | Exact serverless catalog entry; 1M context | [Together serverless catalog](https://docs.together.ai/docs/serverless/models) |
| Together | `zai-org/GLM-5.3-Flash` | $0.15 | $0.50 | $0.03 | Exact serverless catalog entry; 1M context | [Together serverless catalog](https://docs.together.ai/docs/serverless/models) |
| Together | `MiniMaxAI/MiniMax-M3.1-Flash` | $0.15 | $0.60 | $0.015 | Exact serverless catalog entry; 1M context | [Together serverless catalog](https://docs.together.ai/docs/serverless/models) |

## Removed entries

Removed as current catalog choices: OpenAI `gpt-4o`, `o3-mini`, `gpt-4o-mini`; Anthropic generic `claude-opus`, `claude-sonnet`, `claude-haiku`; Google 2.5 model IDs; Mistral generic `mistral-large`, `mistral-small`, `ministral-8b`; DeepSeek pseudo-model `deepseek-flash-offpeak`; Together Llama 3.3 70B, Llama 4 Maverick and Llama 3.1 8B entries. Together confirms Llama 3.3 70B was removed from serverless inference. Exact replacement mappings are listed in `BUILD_LOG.md`.

## Previous-to-current catalog changes

These are catalog replacements only; they do not claim equivalent quality or behavior.

| Removed ID(s) | Current catalog entry/entries |
| --- | --- |
| `gpt-4o`, `o3-mini`, `gpt-4o-mini` | `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6-luna` |
| `claude-opus`, `claude-sonnet`, `claude-haiku` | `claude-opus-5-6`, `claude-sonnet-5-6`, `claude-haiku-5-5` |
| `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.5-flash-lite` | `gemini-3.1-pro-preview`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` |
| `mistral-large`, `mistral-small`, `ministral-8b` | `mistral-large-4`, `mistral-small-4`, `ministral-3-8b` |
| `deepseek-flash-offpeak` | Removed; off-peak is a time schedule for `deepseek-flash`, not a separate API ID. DeepSeek catalog uses peak rates. |
| Together Llama 3.3 70B Turbo, Llama 4 Maverick, Llama 3.1 8B Turbo IDs | `deepseek-ai/DeepSeek-V4.1-Flash-1214`, `zai-org/GLM-5.3-Flash`, `MiniMaxAI/MiniMax-M3.1-Flash` (different models; no equivalence claim) |
## Excluded from savings

- Batch discount is disabled for all entries until exact current model-level batch terms and eligibility are confirmed. `batchEligiblePct` remains part of the intake shape but does not produce savings.
- Google context caching is disabled in the engine because storage fees are separate; those fees are not modeled.
- Cache savings use the official listed cached-input rates and simplified TTL/repeated-prefix assumptions. Anthropic/OpenAI write rates are represented where listed. Mistral, DeepSeek and Together cache writes are conservatively priced at their full standard input rate where the cited table does not state a separate write price. These are estimates, not billing simulations.
- DeepSeek off-peak prices are schedule-dependent and are excluded; catalog rates use peak prices.
- Routing quality tiers are heuristics only. They are not benchmark findings, equivalence guarantees or user-validated recommendations. User review is required.
- Prices exclude taxes, provider-specific tools/grounding, regional premiums, storage and any feature not described above. No API was called and no provider account or bill was accessed.
