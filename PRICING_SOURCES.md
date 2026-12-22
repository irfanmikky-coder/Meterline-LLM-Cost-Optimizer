# Pricing Sources

All per-token, prompt-caching, and batch API prices in `shared/src/pricing.ts` are sourced from official provider pricing documentation and verified on **2026-12-22**.

## OpenAI
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-22
- `o3-mini`: input $1.10 / output $4.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-22
- `gpt-4o-mini`: input $0.15 / output $0.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-22
- Prompt caching: automatic 50% discount on cached input read tokens (min 1,024 tokens, no write surcharge) — https://openai.com/api/pricing/ — checked 2026-12-22
- Batch API: 50% off input and output for 24h async jobs — https://openai.com/api/pricing/ — checked 2026-12-22

## Anthropic
- `claude-opus`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-22
- `claude-sonnet`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-22
- `claude-haiku` (<=100K context): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-22
- Prompt caching: write 1.25x base input (5-min TTL), read $0.20 (Opus), $0.10 (Sonnet), $0.01 (Haiku) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-22
- Message Batches API: 50% off input, output, and cache rates — https://www.anthropic.com/pricing — checked 2026-12-22

## Google Gemini
- `gemini-2.5-pro` (<=200K context): input $1.25 / output $10.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22
- `gemini-2.5-flash`: input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22
- Context caching: 90% off cached input read tokens ($0.125 Pro, $0.03 Flash, $0.01 Flash-Lite per 1M) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22
- Batch API: 50% off standard input and output rates — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-22

## Mistral
- `mistral-large`: input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/technology/#pricing — checked 2026-12-22
- `mistral-small`: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/technology/#pricing — checked 2026-12-22
- `ministral-8b`: input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/technology/#pricing — checked 2026-12-22
- Prompt caching: up to 90% off cached input on Large ($0.07/1M) — https://mistral.ai/technology/#pricing — checked 2026-12-22
- Batch API: 50% off standard input and output rates — https://mistral.ai/technology/#pricing — checked 2026-12-22

## DeepSeek
- `deepseek-v4-pro` (peak): input $1.32 / output $3.96 per 1M tokens, cache hit $0.044/1M — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- `deepseek-flash` (peak): input $0.30 / output $1.20 per 1M tokens, cache hit $0.006/1M — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- `deepseek-flash-offpeak` (off-peak window): input $0.15 / output $0.60 per 1M tokens, cache hit $0.003/1M — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22
- Off-peak scheduling: 50% discount outside peak UTC hours, modeled as 24h async batch equivalent for peak models — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-22

## Together AI (Hosted Open-Weight)
- `llama-3.3-70b-turbo`: input $0.88 / output $0.88 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-22
- `llama-4-maverick`: input $0.27 / output $0.85 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-22
- `llama-3.1-8b-turbo`: input $0.18 / output $0.18 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-22
- Note: Groq moved Llama 3.1 8B and Llama 3.3 70B to Enterprise ("Contact Sales"), so Together AI was selected for transparent public self-serve open-weight pricing.
