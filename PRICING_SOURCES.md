# Pricing Sources and Catalog Status

## Review date: 2026-12-26

This is a source review, not a claim that every model in the shipped catalog is current. The catalog in `shared/src/pricing.ts` was last marked verified on 2026-12-22. A fresh check found retired IDs and changed model generations. Do not present its existing 18 entries as a fully current provider catalog. The rates below are current official reference points verified on this date; they do not silently replace unverified IDs in the application.

All prices are USD per 1 million tokens, standard tier, excluding optional provider features and taxes.

## Official current reference prices

| Provider/model | Input | Output | Official source and notes |
| --- | ---: | ---: | --- |
| OpenAI `gpt-6.3-astra` | $8.00 | $40.00 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing); short context, standard tier. Cached input $0.40; 30-minute cache write $10. |
| OpenAI `gpt-6.2-sol` | $2.00 | $10.00 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing); short context, standard tier. Cached input $0.10; 30-minute cache write $2.50. |
| OpenAI `gpt-6.1-terra` | $1.00 | $5.00 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing); short context, standard tier. Cached input $0.05; 30-minute cache write $1.25. |
| OpenAI `gpt-6-luna` | $0.10 | $0.50 | [OpenAI API pricing](https://developers.openai.com/api/docs/pricing); short context, standard tier. Cached input $0.01; 30-minute cache write $0.125. |
| Anthropic `claude-opus-5-6` | $4.00 | $20.00 | [Anthropic announcement](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6); same API rates as predecessors. |
| Anthropic `claude-sonnet-5-6` | $2.00 | $10.00 | [Anthropic announcement](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6); API rates. |
| Anthropic Claude Haiku 5.5 | $0.10 | $0.50 | [Anthropic Haiku 5.5 pricing](https://www.anthropic.com/claude-haiku-5-5); these rates apply to prompts up to 100k tokens; over-100k rates differ. |
| Google `gemini-3.1-pro-preview` | $2.00 | $12.00 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing); prompts up to 200k tokens; higher rates above 200k. Not available on free tier. |
| Google `gemini-3.5-flash-lite` | $0.30 | $2.50 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing); paid-tier standard. No grounding/tool charges included. |
| Google `gemini-3.1-flash-lite` | $0.25 | $1.50 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing); paid-tier standard, text/image/video input. |
| Mistral Large 4 | $0.70 | $2.10 | [Mistral API pricing](https://docs.mistral.ai/inference/pricing); cached input $0.07. |
| Mistral Small 4 | $0.15 | $0.60 | [Mistral API pricing](https://docs.mistral.ai/inference/pricing). |
| Ministral 3 8B | $0.15 | $0.15 | [Mistral API pricing](https://docs.mistral.ai/inference/pricing). |
| DeepSeek V4 Pro | $1.32 peak | $3.96 peak | [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing/); off-peak $0.66/$1.98, cache-hit $0.044/$0.022. |
| DeepSeek Flash | $0.30 peak | $1.20 peak | [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing/); off-peak $0.15/$0.60, cache-hit $0.006/$0.003. API model name `deepseek-flash` now serves V4.1 Flash 1214. |
| Together `deepseek-ai/DeepSeek-V4.1-Flash-1214` | $0.24 | $0.96 | [Together serverless catalog](https://docs.together.ai/docs/serverless/models); current exact API model string. |
| Together `zai-org/GLM-5.3-Flash` | $0.15 | $0.50 | [Together serverless catalog](https://docs.together.ai/docs/serverless/models); current exact API model string. |
| Together `MiniMaxAI/MiniMax-M3.1-Flash` | $0.15 | $0.60 | [Together serverless catalog](https://docs.together.ai/docs/serverless/models); current exact API model string. |

## Stale application entries requiring catalog migration

The currently shipped IDs and numbers must not be described as live-current until updated and tested. Examples confirmed in official provider material:

- OpenAI `gpt-4o` and `gpt-4o-mini` are deprecated; the code still lists them and their 2026-12-22 prices.
- The application’s Together `llama-3.3-70b-turbo` and `llama-4-maverick` entries are no longer in the available serverless list; Together lists the Llama 3.3 model as removed on 2026-10-22.
- The code’s DeepSeek `deepseek-flash-offpeak` is not a distinct API model ID. DeepSeek applies peak/off-peak rates by UTC schedule to `deepseek-flash`.
- Google, Anthropic and Mistral entries also use older generic IDs even where a current family price happens to match. Exact model availability and API IDs should be migrated and regression-tested before claiming they are runnable.

Official lifecycle references: [OpenAI API models](https://developers.openai.com/api/docs/models), [Together available serverless models](https://docs.together.ai/docs/serverless/models), [Together deprecations](https://docs.together.ai/docs/deprecations), and [DeepSeek API pricing](https://api-docs.deepseek.com/quick_start/pricing/).

## Scope and limitations

No provider account, API key, API call, price-alert job, or billing configuration was created or exercised. These are published list prices, not an invoice or guarantee of account access. Cache, batch, long-context, regional, search/grounding, audio/image, and other feature prices can change the effective rate. Google’s Gemini 3+ Search grounding has a free monthly allowance and then a per-request charge; it is excluded from the listed token rates. Re-check official pages immediately before presenting estimates.
