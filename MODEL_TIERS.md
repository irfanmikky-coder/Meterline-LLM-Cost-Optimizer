# Model Tiers and Routing Assumptions

## Current catalog

The selectable model IDs and dated prices are defined in `shared/src/pricing.ts` and sourced in `PRICING_SOURCES.md`. Inputs are limited to the context window for which the listed rate was verified. Prices are USD list-price estimates. Missing, unsupported, malformed or more-than-30-day-old prices stop calculation.

## Tier meaning

`frontier`, `mid` and `small` are Meterline routing labels. Per-task overrides are product heuristics only; they are not derived from a Meterline benchmark, do not prove model equivalence, and do not promise equal production quality. The current assignments are:

| Provider | Frontier | Mid | Small |
| --- | --- | --- | --- |
| OpenAI | `gpt-6.3-astra` | `gpt-6.2-sol` | `gpt-6-luna` |
| Anthropic | `claude-opus-5-6` | `claude-sonnet-5-6` | `claude-haiku-5-5` (price through 100k prompts) |
| Google | `gemini-3.1-pro-preview` (price through 200k) | `gemini-3.5-flash-lite` | `gemini-3.1-flash-lite` |
| Mistral | `mistral-large-4` | `mistral-small-4` | `ministral-3-8b` |
| DeepSeek | `deepseek-v4-pro` (peak price) | `deepseek-flash` (peak price) | No separately-priced off-peak model |
| Together | `deepseek-ai/DeepSeek-V4.1-Flash-1214` | `zai-org/GLM-5.3-Flash` | `MiniMaxAI/MiniMax-M3.1-Flash` |

Routing only selects candidates whose declared task tier satisfies the user-selected quality requirement. The tier label remains an assumption. Review capabilities, data policy, latency, context and your own evals before switching a production workload. No benchmark or customer validation is claimed.

## Limitations

DeepSeek’s off-peak rate is time-based, so Meterline uses peak prices and does not treat it as a separate model. Batch savings are disabled. Google caching savings are disabled because storage charges are not represented. All remaining caching estimates simplify repeated-prefix reuse and TTL. See `PRICING_SOURCES.md` for rates, sources, and exclusions.
