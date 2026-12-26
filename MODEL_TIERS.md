# Model Quality Tiers by Task Type

Every model in `shared/src/pricing.ts` is assigned a baseline tier (`frontier`, `mid`, `small`) and task-specific tier overrides across all six task types (`chat`, `classification`, `summarisation`, `code_generation`, `rag_qa`, `agentic`).

## Quality Requirement Mapping
- `frontier` ("Must stay frontier"): Eligible models must have `taskTiers[taskType] === 'frontier'`. Automatic small-model routing is disabled.
- `good_enough` ("Good enough is fine"): Eligible models have `taskTiers[taskType]` in `['frontier', 'mid']`. 35% of easy requests are routed to the cheapest `small` model.
- `cheapest` ("Cheapest that works"): All tiers (`frontier`, `mid`, `small`) are eligible.

## Evidence & Benchmark Sources
1. **OpenAI (`gpt-4o`, `o3-mini`, `gpt-4o-mini`)**
   - `gpt-4o`: Frontier across all tasks — [LMSYS Chatbot Arena](https://lmarena.ai/) & [OpenAI Model Docs](https://platform.openai.com/docs/models).
   - `o3-mini`: Mid-tier general, promoted to `frontier` for `code_generation` and `agentic` reasoning — [OpenAI o3-mini System Card](https://openai.com/index/openai-o3-mini/).
   - `gpt-4o-mini`: Small tier overall, promoted to `mid` for `classification` and `summarisation` where structured output and short-form synthesis match mid-tier accuracy — [OpenAI GPT-4o mini Announcement](https://openai.com/index/gpt-4o-mini-advancing-cost-efficient-intelligence/).
2. **Anthropic (`claude-opus`, `claude-sonnet`, `claude-haiku`)**
   - `claude-opus`: Frontier across all tasks — [Anthropic Models Overview](https://docs.anthropic.com/en/docs/about-claude/models).
   - `claude-sonnet`: Mid-tier cost, promoted to `frontier` for `code_generation`, `agentic`, and `rag_qa` based on SWE-bench Verified and tool-use benchmarks — [Anthropic Claude Benchmarks](https://www.anthropic.com/news).
   - `claude-haiku`: Small tier overall, promoted to `mid` for `classification` and `summarisation`.
3. **Google Gemini (`gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.5-flash-lite`)**
   - `gemini-2.5-pro`: Frontier across all tasks — [Google Gemini 2.5 Technical Report](https://deepmind.google/technologies/gemini/).
   - `gemini-2.5-flash`: Mid-tier overall, promoted to `frontier` for `classification`, `summarisation`, and `rag_qa` due to 1M context window and strong needle-in-a-haystack retrieval — [Gemini API Docs](https://ai.google.dev/gemini-api/docs/models).
   - `gemini-2.5-flash-lite`: Small tier overall, promoted to `mid` for `classification`.
4. **Mistral (`mistral-large`, `mistral-small`, `ministral-8b`)**
   - `mistral-large`: Frontier across all tasks — [Mistral Documentation](https://docs.mistral.ai/getting-started/models/models_overview/).
   - `mistral-small`: Mid-tier across all tasks.
   - `ministral-8b`: Small tier across all tasks.
5. **DeepSeek (`deepseek-v4-pro`, `deepseek-flash`, `deepseek-flash-offpeak`)**
   - `deepseek-v4-pro`: Frontier across all tasks — [DeepSeek API Docs](https://api-docs.deepseek.com/).
   - `deepseek-flash`: Mid-tier overall, promoted to `frontier` for `classification`.
   - `deepseek-flash-offpeak`: Small cost tier (same weights as Flash, scheduled off-peak), conservative `small` for `chat`/`agentic` due to latency window, `mid` for `classification`/`summarisation`.
6. **Together AI Open-Weight (`llama-3.3-70b-turbo`, `llama-4-maverick`, `llama-3.1-8b-turbo`)**
   - `llama-3.3-70b-turbo`: Mid-tier overall, `frontier` for `chat`, `summarisation`, and `rag_qa` — [Meta Llama 3.3 Model Card](https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct).
   - `llama-4-maverick`: Mid-tier across all tasks — [Meta Llama 4 Release](https://ai.meta.com/blog/llama-4-multimodal-intelligence/).
   - `llama-3.1-8b-turbo`: Small tier across all tasks.

## Engineering Judgment & Uncertainty
- Where head-to-head public benchmarks for newer 2026 variants (e.g., `deepseek-flash` vs `gemini-2.5-flash` on enterprise `agentic` tool-calling) are incomplete, we conservatively keep fast/small models out of the `frontier` tier for `agentic` and `code_generation` so users who select "Must stay frontier" are never silently downgraded to a less reliable tool-caller.

## Evidence status

Tier assignments in this file are product heuristics, not results from a Meterline benchmark or customer interviews. Provider/model generations and model IDs change. The model catalog includes legacy IDs; check `PRICING_SOURCES.md` before presenting any displayed recommendation or savings estimate as current. No benchmark results or model-quality equivalence are claimed.
