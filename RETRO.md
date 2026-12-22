# Retrospective

## 1. Hardest Bug & Debugging Process
The trickiest bug appeared when running the frontend Vitest suite under Node.js v26.14.0. All four React Testing Library tests failed immediately in `beforeEach` with `TypeError: Cannot read properties of undefined (reading 'clear')` on `localStorage`, accompanied by `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided`. Initially I suspected jsdom was misconfigured in `vite.config.ts`. After checking the environment configuration, I realized Node 26 exposes an experimental `localStorage` property on `globalThis` that evaluates to `undefined` without a file flag, shadowing jsdom's `Storage` implementation. I fixed this by adding a clean in-memory `Storage` polyfill in `frontend/src/test/setup.ts` whenever `globalThis.localStorage` is undefined, and all four frontend tests passed immediately.

## 2. Decision Reversed & Why
I originally planned to use **Groq** as the hosted open-weight provider with `llama-3.3-70b-versatile` and `llama-3.1-8b-instant`. When verifying live pricing on official provider pages, I discovered Groq had moved both Llama 3.1 8B and Llama 3.3 70B to Enterprise ("Contact Sales") without public self-serve per-token rates. Rather than guessing or using stale third-party numbers, I reversed the decision and switched the hosted open-weight provider to **Together AI**, which publishes transparent self-serve per-million-token pricing for `Llama-3.3-70B-Instruct-Turbo` ($0.88/$0.88), `Llama-4-Maverick` ($0.27/$0.85), and `Llama-3.1-8B-Instruct-Turbo` ($0.18/$0.18).

## 3. How the Intake Prompt Evolved
An early version of `INTAKE_SYSTEM_PROMPT` only named the six providers and asked the LLM to output a `modelId`. When tested against realistic user descriptions like `"40k chats on GPT-4"`, the model tended to output legacy or uncatalogued identifiers (`"gpt-4"`, `"claude-3-5-sonnet"`), which would fail strict catalog lookup. I updated the prompt to list the exact 18 supported `modelId` strings alongside their tier (`flagship`, `mid`, `small`), added explicit mapping rules (e.g., `"GPT-4-class"` → `"gpt-4o"` with `"modelId"` added to `inferredFields`), and paired it with `normalizeExtractedWorkloads()` on the server as a deterministic safety net.

## 4. How AI Coding Tools Were Used
I used AI coding assistance for scaffolding TypeScript workspaces, generating Tailwind UI layouts, and drafting unit test boilerplate. I did **not** trust it with pricing numbers or benchmark claims—every price and tier was verified via live web search against official provider documentation. One subtle mistake caught during testing: a cost-engine test assumed `gpt-4o` on `chat` (`frontier`) would stay on an OpenAI/Anthropic/Mistral model with caching support, whereas the engine correctly found `llama-3.3-70b-turbo` ($0.88/$0.88) was cheaper for `chat` and had `caching.supported: false`. Catching that sharpened both our test design and our understanding of cross-provider optimization.

## 5. Self-Rating (1–10)
- **Discipline (8/10):** Built the full monorepo, tests, CI, and docs systematically in one focused session, while keeping the build log and pending items 100% honest.
- **Code Quality (9/10):** Strict TypeScript across shared, backend, and frontend with zero duplicated cost logic and clean dependency injection for testing.
- **Design Sense (8/10):** Clean developer-focused dark SaaS UI with clear visual hierarchy, accessible labels, and responsive layouts.
- **Problem-Solving (9/10):** Caught cross-provider tier interactions, Node 26 `localStorage` shadowing, and Groq pricing gaps quickly.
- **Product Thinking (8/10):** Strong focus on trust—visibly badging AI-inferred fields, preventing double-counting, and stripping PII from public reports.
